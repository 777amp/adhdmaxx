import importlib.util, pathlib, tempfile, os, json, unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("renderer", pathlib.Path(__file__).with_name("render-report.py"))
mod=importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
class ReportTests(unittest.TestCase):
    def check(self, data, outcome, expected, preview=False, recovered=None, primary=None):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            if data is not None:
                (root/"review.json").write_text(json.dumps(data) if isinstance(data,dict) else data)
            if primary is not None:
                (root/"primary.json").write_text(json.dumps(primary))
            env={"SCAN_OUTCOME":outcome, "SCAN_EXIT_CODE":"0" if outcome=="success" else "1", "OCR_HOME":tmp, "FALLBACK_ATTEMPTED":"true" if primary else ""}
            with patch.dict(os.environ,env), patch.object(mod,"recover_comments",return_value=recovered or []):
                result=mod.finalize(root,preview)
            self.assertEqual(result["workflow"]["status"],expected)
            self.assertEqual(json.loads((root/"review.json").read_text()),result)
            return result
    def test_success(self):
        self.check({"status":"success","comments":[]},"success","complete")
    def test_empty_failure(self):
        self.check(None,"failure","failed")
    def test_install_failure(self):
        self.check(None,"skipped","failed")
    def test_invalid_json(self):
        self.check("{","failure","failed")
    def test_recovery(self):
        finding={"path":"src/a.ts","content":"Issue"}
        result=self.check(None,"failure","partial",recovered=[finding,finding])
        self.assertEqual(result["comments"],[finding])
        self.assertEqual(result["workflow"]["recovered_findings"],1)
    def test_budget(self):
        self.check({"status":"success","summary":{"budget_exceeded":True,"files_reviewed":1}},"success","partial")
    def test_preview(self):
        self.check({"files":[],"reviewable_count":0},"success","preview",preview=True)
    def test_fallback_failure(self):
        finding={"path":"src/a.ts","content":"Issue"}
        result=self.check(None,"failure","partial",primary={"status":"partial","comments":[finding]})
        self.assertEqual(result["comments"],[finding])
    def test_fallback_success(self):
        self.check({"status":"success","comments":[]},"success","complete",primary={"status":"partial"})
if __name__=="__main__":
    unittest.main()
