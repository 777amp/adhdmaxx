"""Offline tests: grouping, parsing, preservation and empty-input failure."""
import importlib.util
import os
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("consolidator", Path(__file__).with_name("consolidate-reviews.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class ConsolidationTests(unittest.TestCase):
    def test_priority(self):
        self.assertEqual([mod.severity(x) for x in ("CRITICAL", "HIGH", "MEDIUM", "LOW", "P2")],
                         ["P0", "P1", "P2", "P3", "P2"])

    def test_fallback_never_drops_ids(self):
        rows = [{"id": str(i), "file": "src/file" + str(i % 3), "priority": "P2", "line": ""}
                for i in range(15)]
        groups = mod.fallback(rows, 4)
        self.assertEqual(sorted(x for group in groups for x in group), sorted(x["id"] for x in rows))
        self.assertTrue(all(len(group) <= 4 for group in groups))

    def test_status_is_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            report = root / ".reviews/code-review/123-1/review.json"
            mod.write(report, {"complete": True, "parsed": {"findings": [
                {"file": "src/core.ts", "description": "Bug A", "severity": "P2", "suggestion": "Fix A"}]}})
            mod.write(root / ".reviews/code-review/latest.md", "Run: 123-1\n")
            rows, sources = mod.source_records(root)
            self.assertEqual((len(rows), len(sources)), (1, 1))
            mod.write(root / ".reviews/remediation/statuses.json",
                      {"records": {rows[0]["id"]: {"state": "fixed", "note": "verified"}}})
            old = os.environ.get("REVIEW_AI")
            os.environ["REVIEW_AI"] = "false"
            try:
                mod.consolidate(root)
                result = mod.read(root / ".reviews/remediation/statuses.json")
                self.assertEqual(result["records"][rows[0]["id"]]["note"], "verified")
                self.assertIn("Bug A", next((root / ".reviews/remediation/batches").glob("*.md")).read_text())
            finally:
                if old is None:
                    os.environ.pop("REVIEW_AI", None)
                else:
                    os.environ["REVIEW_AI"] = old

    def test_empty_reports_fail(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(ValueError):
                mod.consolidate(Path(directory))


if __name__ == "__main__":
    unittest.main()
