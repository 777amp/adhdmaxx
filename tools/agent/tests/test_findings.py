import json, os, sys, unittest
from pathlib import Path
os.environ.setdefault('AGENT_VARIANT', 'original')
import test_tools as base

base.SOURCE = base.BASE / 'tools' / 'agent'


class FindingTests(unittest.TestCase):
    def setUp(self):
        self.tmp, self.root, self.env = base.make_repo()

    def tearDown(self):
        self.tmp.cleanup()

    def tool(self, name, *args):
        return base.command(self.root, sys.executable,
                            str(self.root/'tools/agent'/name), *args, env=self.env)

    def test_patch_after_check_ignores_tool_logs(self):
        self.assertEqual(self.tool('agent-check.py', 'test').returncode, 0)
        for name in ('package.json', 'app.json', 'package-lock.json', 'src/testing.ts'):
            path = self.root/name
            path.write_text(path.read_text().replace('0.70.0', '0.70.1'))
        res = self.tool('agent-patch.py', '--dry-run')
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        self.assertNotIn('.agent/', res.stdout)

    def test_version_refuses_to_edit_nested_field(self):
        text = '{"config":{"version":"0.70.0"},"version":"0.70.0"}\n'
        (self.root/'package.json').write_text(text)
        self.assertNotEqual(self.tool('agent-version.py', '--fix').returncode, 0)
        self.assertEqual((self.root/'package.json').read_text(), text)

    def complete(self, *extra):
        return self.tool('agent-checkpoint.py', 'update', 'S68', '--status', 'complete',
                         '--summary', 'x', '--validation', 'passed', *extra)

    def test_blank_evidence_is_rejected(self):
        self.assertNotEqual(self.complete('--evidence', '  ').returncode, 0)

    def test_blank_device_confirmation_is_rejected(self):
        res = self.complete('--evidence', 'log', '--device-required',
                            '--device-confirmed', ' ')
        self.assertNotEqual(res.returncode, 0)

    def test_negative_max_errors_is_usage_error(self):
        self.assertEqual(self.tool('agent-check.py', '--max-errors', '-1').returncode, 2)

    def test_bad_regex_has_no_traceback(self):
        res = self.tool('agent-context.py', '(', '--regex')
        self.assertEqual(res.returncode, 2)
        self.assertNotIn('Traceback', res.stderr)


if __name__ == '__main__':
    unittest.main(verbosity=2)
