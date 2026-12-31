import importlib.util
import json
import os
import re
import subprocess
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
        self.assertNotRegex(text, r"macos|windows|self-hosted|xcode")
        for ref in re.findall(r"uses: \S+@(\S+)", text):
            self.assertRegex(ref, r"^[0-9a-f]{40}$")


if __name__ == "__main__":
    unittest.main()
