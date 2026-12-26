import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

spec = importlib.util.spec_from_file_location("progress", Path(__file__).with_name("progress.py"))
progress = importlib.util.module_from_spec(spec)
spec.loader.exec_module(progress)


class ProgressTests(unittest.TestCase):
    def test_checkpoint_counts_and_selected_from_preview(self):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp)
            (home / "selection.json").write_text('{"reviewable_count": 20}')
            (home / "sessions" / "repo").mkdir(parents=True)
            (home / "sessions" / "repo" / "test.jsonl").touch()
            summary = {"selected_files": 0, "completed_files": 7, "reused_files": 2,
                       "failed_files": 1, "total_comments": 4}
            with patch.object(progress.subprocess, "run", return_value=Mock(
                stdout=json.dumps({"summary": summary, "items": [{"secret": "not sent"}]}))):
                result = progress.snapshot(home)
            self.assertEqual(result["selected"], 20)
            self.assertIn("7/20 files reviewed", progress.describe(result))
            self.assertIn("4 saved findings", progress.describe(result))
            self.assertNotIn("secret", json.dumps(result))

    def test_missing_checkpoint_is_not_fake_zero(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(progress.describe(progress.snapshot(Path(tmp))), "Awaiting OCR checkpoints")

    def test_key_removed_and_push_uses_counters(self):
        with patch.dict(os.environ, {"BARK_KEY": "example-key"}):
            self.assertNotIn("BARK_KEY", progress.child_env())
            with patch.object(progress.urllib.request, "urlopen") as request:
                request.return_value.__enter__.return_value.read.return_value = b'{"code":200}'
                progress.notify("Progress", "3 files reviewed")
                req = request.call_args.args[0]
                self.assertIn(b"3+files+reviewed", req.data)
                self.assertNotIn(b"example-key", req.data)

    def test_final_billing_and_partial(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "review.json").write_text(json.dumps({"workflow":{"status":"partial"},"comments":[{}]}))
            (folder / "scan.log").write_text("HTTP 402 payment required")
            with patch.object(progress, "notify") as notify:
                progress.final(folder, "success", "failure")
                body = notify.call_args.args[1]
                self.assertIn("partial", body)
                self.assertIn("Billing/credit error detected", body)
                self.assertIn("Report artifact uploaded", body)

    def test_watch_preserves_exit_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(progress, "notify"):
                self.assertEqual(progress.watch(Path(tmp), Path(tmp), "Scan",
                    [sys.executable, "-c", "raise SystemExit(7)"]), 7)


if __name__ == "__main__":
    unittest.main()
