import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

import run


class Diagnostics(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        out = patch.object(run, "OUT", self.root)
        out.start()
        self.addCleanup(out.stop)
        env = patch.dict(os.environ, {"GITHUB_OUTPUT":str(self.root/"outputs"), "GITHUB_STEP_SUMMARY":""})
        env.start()
        self.addCleanup(env.stop)

    def test_partial_xctest(self):
        log = self.root/"log"
        log.write_text("".join(f"Test Case '-[Module.NativeTests test{i}]' {state}.\n"
                               for i, state in enumerate(["passed", "failed", "skipped", "started"])))
        cases, phase = run.native_cases(log, [f"test{i}" for i in range(5)], "timed-out")
        self.assertEqual(list(cases.values()), ["passed", "failed", "skipped", "timed-out", "skipped"])
        run.report({"native":phase}, {"native":cases})
        self.assertEqual((self.root/"outputs").read_text().strip(), "slug=timed-out-1-1-2-1")
        self.assertEqual(ET.parse(self.root/"junit.xml").find(".//error").get("type"), "timed-out")

    def test_empty_log_never_passes(self):
        log = self.root/"log"
        log.touch()
        self.assertEqual(run.native_cases(log, ["testOne"], "passed")[1], "incomplete")
        self.assertIn("failed", run.report({"native":"failed"}, {"native":{"testOne":"skipped"}}))

    def test_partial_node(self):
        log = self.root/"host.xml"
        log.write_text('<testsuites><testcase name="A"><failure/></testcase><testcase name="B"><skipped/></testcase><testcase')
        self.assertEqual(list(run.node_cases(log).values()), ["failed", "skipped"])

    def test_timeout(self):
        outcome = run.execute([sys.executable, "-c", "import time; time.sleep(30)"],
                              self.root/"log", time.monotonic()+0.1)
        self.assertEqual(outcome, "timed-out")

    def test_selection(self):
        phone = dict(name="iPhone 16", state="Booted", udid="old", isAvailable=True)
        data = {"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-18-0":[phone],
                           "com.apple.CoreSimulator.SimRuntime.iOS-26-0":[dict(phone, state="Shutdown", udid="new")]}}
        self.assertEqual(run.device(data, None)["udid"], "old")
        self.assertEqual(run.device(data, "new")["udid"], "new")
        self.assertIsNone(run.device(data, "missing"))

    def test_skip_modes_and_reserve(self):
        for mode, start, expected in [("off", "", "disabled"), ("all", "1", "release-reserve")]:
            (self.root/"Native.xcresult.zip").touch()
            with patch.dict(os.environ, IOS_DIAGNOSTICS=mode, DIAG_START=start), patch.object(run, "execute") as execute:
                run.main()
                execute.assert_not_called()
                self.assertFalse((self.root/"Native.xcresult.zip").exists())
                self.assertEqual(json.loads((self.root/"results.json").read_text())["phases"]["native"], expected)

    def test_simulator_error_is_advisory(self):
        with patch.dict(os.environ, IOS_DIAGNOSTICS="native", DIAG_START=""), patch.object(run, "simulator", side_effect=OSError):
            run.main()
            self.assertIn("Diagnostics failed", (self.root/"summary.txt").read_text())

    def test_staged_package(self):
        run.stage(self.root)
        self.assertEqual(len(list((self.root/"Sources").glob("*.swift"))), 9)
        self.assertTrue((self.root/"Tests/NativeTests.swift").exists())

    def test_release_boundary(self):
        for name, flag in [("codemagic.yaml", "ignore_failure"), (".github/workflows/build-ios.yml", "continue-on-error")]:
            text = (run.ROOT/name).read_text()
            before, rest = text.split("- name: Optional iOS diagnostics")
            optional, packaging = rest.split("- name: ", 1)
            self.assertIn("xcodebuild", before)
            self.assertIn(flag+": true", optional)
            self.assertIn("python3 tools/ios-diagnostics/run.py ||", optional)
            self.assertIn("Package and verify", packaging)
            self.assertIn("set -e", packaging)

    @unittest.skipUnless(sys.platform == "linux" and run.shutil.which("jq"), "Ubuntu publisher")
    def test_publisher_only_accepts_current_counts(self):
        source = (run.ROOT/".github/workflows/publish-ios.yml").read_text()
        block = source[source.index('          prefix="ios-diagnostics'):source.index("          artifact=$(jq")]
        for value, accepted in [("1-2-timed-out-1-2-3-4", True), ("1-1-failed-1-2-3-4", False),
                                ("1-2-failed-1-2-3-4 extra", False), ("", False)]:
            data = {"artifacts":[{"name":"ios-diagnostics-"+value, "expired":False}]}
            file = self.root/"outputs"
            file.write_text("")
            subprocess.run(["bash","-eu","-c",block], check=True,
                           env=dict(os.environ, artifacts=json.dumps(data), RUN_ID="1", attempt="2"))
            self.assertEqual(bool(file.read_text()), accepted)
