import hashlib
import importlib.util
import io
import json
import os
import re
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = importlib.util.spec_from_file_location("pr_validate", HERE / "pr-validate.py")
pv = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pv)


def plan(*files, native_manifest=False):
    return pv.classify(list(files), lambda _: native_manifest)


class ClassifyTest(unittest.TestCase):
    def test_documentation_only_skips_install(self):
        result = plan("README.md", "docs/DESIGN.md", "References/a.webp", "analysis/x/report.md")
        self.assertEqual((result["kind"], result["install"]), (pv.DOCS_ONLY, False))

    def test_documents_read_by_tests_are_validated(self):
        for path in ("docs/SDK.md", "docs/ROADMAP.md", "docs/Roadmaps/Roadmap-7.md",
                     "docs/claude/skills/adhdmaxx-sdk/SKILL.md"):
            self.assertTrue(plan(path)["install"], path)

    def test_every_document_named_by_a_host_test_is_validated(self):
        for test in (ROOT / "tests").glob("*.test.ts"):
            for path in re.findall(r"['`](?:\.\./)?(docs/[^'`$]+\.md)", test.read_text(encoding="utf-8")):
                self.assertFalse(pv.is_documentation(path), f"{test.name} reads {path}")

    def test_native_paths(self):
        for path in ("modules/adhd-ssh/rust/src/lib.rs", "plugins/withShortcuts.js", "assets/icon.png",
                     "codemagic.yaml", ".github/workflows/build-ios.yml"):
            self.assertEqual(plan(path)["kind"], pv.NATIVE, path)

    def test_javascript_only(self):
        self.assertEqual(plan("src/core.ts", "tests/ui.test.ts")["kind"], pv.JS_ONLY)

    def test_manifest_version_bump_is_not_native(self):
        for path in ("app.json", "package.json", "package-lock.json"):
            self.assertEqual(plan(path)["kind"], pv.JS_ONLY)
            self.assertEqual(plan(path, native_manifest=True)["kind"], pv.NATIVE)
        before = {"expo": {"version": "1", "name": "a"}}
        after = {"expo": {"version": "2", "name": "a"}}
        self.assertEqual(pv.native_part("app.json", before), pv.native_part("app.json", after))

    def test_dev_dependencies_are_not_native(self):
        lock = {"packages": {"": {}, "node_modules/a": {"version": "1"}, "node_modules/b": {"dev": True}}}
        self.assertEqual(list(pv.native_part("package-lock.json", lock)), ["node_modules/a"])

    def test_unknown_changes_run_everything(self):
        result = pv.classify(None)
        self.assertEqual((result["install"], result["sdk"], result["lint"]), (True, True, "all"))
        self.assertTrue(all(c[2] for c in pv.planned_checks(result)))

    def test_cache_key_ignores_the_release_version_only(self):
        def lock(version, dep):
            return json.dumps({"version": version, "packages": {"": {"version": version}, "node_modules/a": {"v": dep}}})
        self.assertEqual(pv.dependency_hash(lock("1", "x")), pv.dependency_hash(lock("2", "x")))
        self.assertNotEqual(pv.dependency_hash(lock("1", "x")), pv.dependency_hash(lock("1", "y")))

    def test_hostile_file_names_are_neutralised(self):
        self.assertNotRegex(pv.safe("a`|\n::error::$(x).ts"), r"[`|\n:$]")

    def test_only_required_failures_fail_the_run(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"RUNNER_TEMP": tmp}):
            def boom():
                raise OSError("unavailable")
            self.assertEqual(pv.run_checks([("optional", False, lambda: False, "")]), 0)
            self.assertEqual(pv.run_checks([("skipped", True, None, "why")]), 0)
            self.assertEqual(pv.run_checks([("required", True, lambda: False, "")]), 1)
            self.assertEqual(pv.run_checks([("cannot run", True, boom, "")]), 1)


class IntegrationTest(unittest.TestCase):
    def test_actionlint_targets_for_config_changes_and_deleted_workflows(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(pv, "ROOT", Path(tmp)):
            workflow = Path(tmp) / ".github/workflows/present.yml"
            workflow.parent.mkdir(parents=True)
            workflow.touch()
            cases = [
                ([".github/actionlint.yaml"], []),
                ([".github/actionlint.yml"], []),
                ([".github/workflows/deleted.yml"], []),
                ([".github/workflows/present.yml", ".github/workflows/deleted.yml"], []),
                ([".github/workflows/present.yml"], [".github/workflows/present.yml"]),
            ]
            for paths, targets in cases:
                with self.subTest(paths=paths), mock.patch.object(pv, "check_workflows", return_value=True) as check:
                    task = next(c for c in pv.planned_checks(plan(*paths)) if c[0] == "actionlint")
                    self.assertTrue(task[2]())
                    check.assert_called_once_with(targets)
            task = next(c for c in pv.planned_checks(plan("README.md")) if c[0] == "actionlint")
            self.assertIsNone(task[2])

    def test_actionlint_download_url(self):
        valid = "https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint.tar.gz"
        self.assertTrue(pv.valid_actionlint_url(valid))
        for url in (valid.replace("https:", "http:"),
                    valid.replace("github.com", "github.com.evil.test"),
                    valid.replace("github.com", "evil.test@github.com"),
                    valid.replace("/rhysd/", "/other/"), valid + "?x=1"):
            self.assertFalse(pv.valid_actionlint_url(url), url)

    def test_actionlint_checksum_and_invocation(self):
        archive = io.BytesIO()
        with tarfile.open(fileobj=archive, mode="w:gz") as tar:
            executable = b"fixture executable"
            member = tarfile.TarInfo("actionlint")
            member.size = len(executable)
            tar.addfile(member, io.BytesIO(executable))
        payload = archive.getvalue()
        digest = hashlib.sha256(payload).hexdigest()
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"RUNNER_TEMP": tmp}), \
                mock.patch.object(pv.platform, "machine", return_value="fixture"), \
                mock.patch.object(pv, "ACTIONLINT_SHA256", {"fixture": ("amd64", digest)}), \
                mock.patch.object(pv.urllib.request, "urlopen", side_effect=lambda *a, **k: io.BytesIO(payload)), \
                mock.patch.object(pv, "run_logged", return_value=True) as run:
            self.assertTrue(pv.check_workflows([]))
            self.assertEqual((Path(tmp) / "actionlint").read_bytes(), executable)
            run.assert_called_once_with("actionlint", [str(Path(tmp) / "actionlint"), "-no-color", "-shellcheck=", "-pyflakes="])
            run.reset_mock()
            with mock.patch.object(pv, "ACTIONLINT_SHA256", {"fixture": ("amd64", "bad")}):
                self.assertFalse(pv.check_workflows([]))
                run.assert_not_called()

    def test_sdk_drift_and_report(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"RUNNER_TEMP": tmp}), \
                mock.patch.object(pv, "run_logged", return_value=True) as run, \
                mock.patch.object(pv, "git", return_value=b" M docs/claude/llms-full.txt"):
            self.assertFalse(pv.check_sdk())
            run.assert_called_once_with("sdk-generate", ["npm", "run", "sdk"])
            self.assertTrue((pv.report_dir() / "sdk-drift.log").is_file())
            (pv.report_dir() / "plan.json").write_text(json.dumps(plan("sdk/host.d.ts")))
            self.assertEqual(pv.run_checks([("SDK", True, lambda: False, "")]), 1)
            self.assertEqual(pv.cmd_report(), 0)
            self.assertIn("| SDK | failed |", (pv.report_dir() / "report.md").read_text())

    def test_programming_errors_are_not_swallowed(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"RUNNER_TEMP": tmp}):
            def bug():
                raise AssertionError("unexpected bug")
            with self.assertRaises(AssertionError):
                pv.run_checks([("unexpected", True, bug, "")])


class ChangeDetectionTest(unittest.TestCase):
    def test_shallow_merge_commit_lists_exactly_the_pr_changes(self):
        with tempfile.TemporaryDirectory() as tmp:
            origin, clone = Path(tmp) / "origin", Path(tmp) / "clone"
            origin.mkdir()

            def git(*args, cwd=origin):
                subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", *args],
                               cwd=cwd, check=True, capture_output=True)

            def commit(name):
                (origin / name).write_text(name)
                git("add", "-A")
                git("commit", "-qm", name)

            git("init", "-q", "-b", "main")
            commit("root")
            git("checkout", "-qb", "pr")
            commit("from-pr.ts")
            git("checkout", "-q", "main")
            commit("moved-on-main.ts")
            git("merge", "-q", "--no-ff", "pr", "-m", "merge")
            git("clone", "-q", "--depth", "2", f"file://{origin}", str(clone), cwd=tmp)
            with mock.patch.object(pv, "ROOT", clone), \
                    mock.patch.dict(os.environ, {"GITHUB_EVENT_NAME": "pull_request"}):
                self.assertEqual(pv.changed_files(), ["from-pr.ts"])


class WorkflowTest(unittest.TestCase):
    def test_security_and_runner_invariants(self):
        text = (ROOT / ".github/workflows/pr-validation.yml").read_text(encoding="utf-8")
        self.assertNotIn("pull_request_target", text)
        self.assertNotIn("secrets.", text)
        self.assertNotIn("github.event.pull_request.title", text)
        self.assertNotIn("github.head_ref", text)
        self.assertIn("permissions:\n  contents: read\n", text)
        self.assertIn("persist-credentials: false", text)
        self.assertIn("name: PR validation", text)
        self.assertIn("runs-on: ubuntu-slim", text)
        self.assertIn("RUNNER_LABEL: ubuntu-slim", text)
        self.assertNotIn("inputs.runner", text)
        self.assertIn("ready_for_review, edited]", text)
        self.assertNotRegex(text, r"macos|windows|self-hosted|xcode")
        for ref in re.findall(r"uses: \S+@(\S+)", text):
            self.assertRegex(ref, r"^[0-9a-f]{40}$")


if __name__ == "__main__":
    unittest.main()
