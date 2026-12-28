"""Offline regression tests for the codebase review input boundary."""
import importlib.util
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("review", Path(__file__).with_name("codebase-review.py"))
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.root = self.base / "repo"
        self.root.mkdir()
        self.git("init", "-q")
        for name, data in {
            "src/main.ts": "committed",
            "fixtures/input.txt": "fixture",
            ".github/workflows/test.yml": "workflow",
            ".github/actions/catalogue/duplicate.yml": "duplicate",
            ".env": "secret",
            "package-lock.json": "{}",
            "src/binary.dat": "x\0y",
        }.items():
            p = self.root / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(data)
        (self.root / "link").symlink_to("src/main.ts")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                 "-c", "commit.gpgsign=false", "commit", "-qm", "fixture")
        self.sha = self.git("rev-parse", "HEAD").strip()

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], text=True)

    def test_exact_commit_and_filtering(self):
        (self.root / "src/main.ts").write_text("dirty")
        (self.root / "src/new.ts").write_text("staged")
        self.git("add", "src/new.ts")
        dest = self.base / "snapshot"
        with patch.dict(os.environ, {"GITHUB_SHA": self.sha}):
            selected = review.snapshot(self.root, dest, ".")
        self.assertEqual(set(selected), {"src/main.ts", "fixtures/input.txt", ".github/workflows/test.yml"})
        self.assertEqual((dest / "src/main.ts").read_text(), "committed")
        self.assertFalse((dest / "src/new.ts").exists())

    def test_explicit_scope(self):
        with patch.dict(os.environ, {"GITHUB_SHA": self.sha}):
            self.assertEqual(review.snapshot(self.root, self.base / "snapshot", ".github/actions"),
                             [".github/actions/catalogue/duplicate.yml"])

    def test_wrong_commit_and_scope_rejected(self):
        with patch.dict(os.environ, {"GITHUB_SHA": "0" * 40}):
            with self.assertRaises(ValueError):
                review.snapshot(self.root, self.base / "snapshot", ".")
        with patch.dict(os.environ, {"GITHUB_SHA": self.sha}):
            for folder in ("../repo", "/tmp", "missing"):
                with self.assertRaises(ValueError):
                    review.snapshot(self.root, self.base / "snapshot", folder)

    def test_resume_requires_both_budget_and_progress(self):
        record = {"record_id": "a" * 32, "requests": 80, "parts": {"complete": [1, 2]}}
        self.assertEqual(review.continuation(record, 2, 80, 0), ("a" * 32, 2))
        self.assertEqual(review.continuation(record, 2, 80, 2), (None, 2))
        self.assertEqual(review.continuation(record, 1, 80, 0), (None, 0))
        self.assertEqual(review.continuation(dict(record, requests=10), 2, 80, 0), (None, 0))

    def test_dispatch_integer_input(self):
        for raw, expected in (("80", 80), ("80.0", 80), ("2.00", 2)):
            with patch.dict(os.environ, {"TEST_NUMBER": raw}):
                self.assertEqual(review.integer_input("TEST_NUMBER", 1), expected)
        for raw in ("2.5", "nan", "inf", "1e2", ""):
            with patch.dict(os.environ, {"TEST_NUMBER": raw}):
                with self.assertRaises(ValueError):
                    review.integer_input("TEST_NUMBER", 1)

    def test_environment_allowlist(self):
        with patch.dict(os.environ, {"GITHUB_TOKEN": "token", "REVIEW_API_KEY": "secret",
                                     "BARK_KEY": "secret", "AWS_SECRET_ACCESS_KEY": "secret"}):
            env = review.env_without_keys()
        for name in ("GITHUB_TOKEN", "REVIEW_API_KEY", "BARK_KEY", "AWS_SECRET_ACCESS_KEY"):
            self.assertNotIn(name, env)
        self.assertEqual(env["GIT_CONFIG_GLOBAL"], "/dev/null")


if __name__ == "__main__":
    unittest.main()
