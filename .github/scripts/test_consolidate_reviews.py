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
            report = root / "analysis/guru/123-1/findings.json"
            mod.write(report, {"schema_version": 1, "complete": True, "findings": [
                {"file": "src/core.ts", "description": "Bug A", "severity": "P2", "fix": "Fix A"}]})
            mod.write(root / "analysis/guru/latest.md", "Run: 123-1\n")
            rows, sources = mod.source_records(root)
            self.assertEqual((len(rows), len(sources)), (1, 1))
            mod.write(root / "analysis/consolidated/statuses.json",
                      {"records": {rows[0]["id"]: {"state": "fixed", "note": "verified"}}})
            old = os.environ.get("REVIEW_AI")
            os.environ["REVIEW_AI"] = "false"
            try:
                mod.consolidate(root)
                result = mod.read(root / "analysis/consolidated/statuses.json")
                self.assertEqual(result["records"][rows[0]["id"]]["note"], "verified")
                self.assertIn("Bug A", next((root / "analysis/consolidated/batches").glob("*.md")).read_text())
            finally:
                if old is None:
                    os.environ.pop("REVIEW_AI", None)
                else:
                    os.environ["REVIEW_AI"] = old

    def test_discovery_and_deduplication(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for tool in ("guru", "future-tool"):
                mod.write(root / "analysis" / tool / "findings.json", {"schema_version": 1,
                    "complete": True, "findings": [{"file": "src/a.ts", "line": 1,
                    "description": "Same finding", "severity": "HIGH"}]})
            mod.write(root / "analysis/consolidated/findings.json", {"schema_version": 1, "findings": []})
            rows, sources = mod.source_records(root)
            self.assertEqual((len(rows), len(sources), len(rows[0]["origins"])), (1, 2, 2))

    def test_extract_wrapped_json(self):
        self.assertEqual(mod.extract_clusters('Here is JSON:\n' + chr(96)*3 + 'json\n{"clusters":[["1"]]}\n' + chr(96)*3), [["1"]])
        with self.assertRaises(ValueError):
            mod.extract_clusters("not JSON")

    def test_validate_duplicate_and_missing(self):
        rows = [{"id": str(i), "file": "src/a", "priority": "P2", "line": ""} for i in range(3)]
        with self.assertRaises(ValueError):
            mod.validate_clusters([["0", "0"]], rows, 4)
        with self.assertRaises(ValueError):
            mod.validate_clusters([["unknown"]], rows, 4)
        groups, missing = mod.validate_clusters([["0"]], rows, 4)
        self.assertEqual(missing, 2)
        self.assertEqual(sorted(x for g in groups for x in g), ["0", "1", "2"])

    def test_schema_retry(self):
        import json
        from unittest.mock import patch, MagicMock
        rows = [{"id": "G-a", "file": "src/a", "priority": "P2", "line": "", "title": "A", "description": "A"}]
        responses = []
        for content in ("invalid", '{"clusters":[["1"]]}'):
            response = MagicMock()
            response.__enter__.return_value.read.return_value = json.dumps(
                {"choices": [{"finish_reason": "stop", "message": {"content": content}}]}).encode()
            responses.append(response)
        with patch.object(mod.urllib.request, "build_opener") as factory:
            opener = factory.return_value
            opener.open.side_effect = responses
            self.assertEqual(mod.model_groups(rows, "vercel", "test", "fake", 4), ([["G-a"]], 0))
            self.assertEqual(opener.open.call_count, 2)
            first, second = [json.loads(c.args[0].data) for c in opener.open.call_args_list]
            self.assertEqual(first["response_format"]["type"], "json_schema")
            self.assertNotIn("response_format", second)

    def test_github_numeric_batch_size(self):
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            mod.write(root / "analysis/guru/123-1/findings.json", {
                "schema_version": 1, "complete": False,
                "findings": [{"file": "src/core.ts", "description": "One issue", "severity": "P2"}]
            })
            for raw in ("4", "4.0", "5.00"):
                with self.subTest(raw=raw), patch.dict(os.environ, {"BATCH_SIZE": raw, "REVIEW_AI": "false", "REVIEW_REFRESH": "true"}):
                    mod.consolidate(root)
                    self.assertTrue((root / "analysis/consolidated/BACKLOG.md").is_file())
            for raw in ("4.5", "nan", "", "1e2"):
                with self.subTest(raw=raw), patch.dict(os.environ, {"BATCH_SIZE": raw, "REVIEW_AI": "false"}):
                    with self.assertRaisesRegex(ValueError, "BATCH_SIZE must be a whole number"):
                        mod.consolidate(root)

    def test_write_refuses_symlinks_and_read_wants_objects(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            target = root / "target.txt"
            target.write_text("keep", encoding="utf-8")
            (root / "link.json").symlink_to(target)
            with self.assertRaisesRegex(ValueError, "symlink"):
                mod.write(root / "link.json", {})
            self.assertEqual(target.read_text(encoding="utf-8"), "keep")
            (root / "list.json").write_text("[]", encoding="utf-8")
            self.assertEqual(mod.read(root / "list.json"), {})

    def test_empty_reports_skip(self):
        with tempfile.TemporaryDirectory() as directory:
            self.assertIsNone(mod.consolidate(Path(directory)))
            self.assertFalse((Path(directory) / "analysis/consolidated").exists())


if __name__ == "__main__":
    unittest.main()
