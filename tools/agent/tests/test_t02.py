import json, os, shutil, sys, tempfile, unittest, zipfile
from pathlib import Path
os.environ.setdefault('AGENT_VARIANT', 'original')
import test_tools as base

base.SOURCE = base.BASE / 'tools' / 'agent'


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp, self.root, self.env = base.make_repo()

    def tearDown(self):
        self.tmp.cleanup()

    def tool(self, name, *args):
        return base.command(self.root, sys.executable,
                            str(self.root/'tools/agent'/name), *args, env=self.env)

    def git(self, *args, cwd=None):
        res = base.command(cwd or self.root, 'git', *args)
        self.assertEqual(res.returncode, 0, res.stderr)
        return res.stdout.strip()

    def bump(self, old, new):
        for name in ('package.json', 'app.json', 'package-lock.json', 'src/testing.ts'):
            p = self.root/name
            p.write_text(p.read_text().replace(old, new))

    def commit(self, message):
        self.git('add', '-A')
        self.git('commit', '-qm', message)
        return self.git('rev-parse', 'HEAD')

    def test_check_reports_tap_failures_and_verdict(self):
        npm = self.root/'bin/npm'
        npm.write_text('#!/bin/sh\necho "ok 1 - handles errors"\necho "not ok 2 - picker"\nexit 1\n')
        res = self.tool('agent-check.py', 'test')
        self.assertIn('not ok 2 - picker', res.stdout)
        self.assertNotIn('ok 1 - handles', res.stdout)
        self.assertEqual(res.stdout.strip().splitlines()[-1], 'RESULT: FAIL (test)')

    def test_check_stops_without_dependencies(self):
        p = self.root/'package.json'
        data = json.loads(p.read_text())
        data['dependencies'] = {'x': '1.0.0'}
        p.write_text(json.dumps(data))
        res = self.tool('agent-check.py')
        self.assertIn('run npm ci', res.stderr)
        self.assertFalse((self.root/'runs.txt').exists())

    def test_context_piped_to_head_is_quiet(self):
        (self.root/'src/big.ts').write_text('export const a = 1;\n' * 20000)
        res = base.command(self.root, 'sh', '-c',
                           f'{sys.executable} tools/agent/agent-context.py '
                           '--outline src/big.ts --max-chars 900000 | head -1')
        self.assertNotIn('Traceback', res.stderr)

    def test_version_accepts_already_bumped_release(self):
        p = self.root/'src/testing.ts'
        p.write_text(p.read_text().replace('0.70.0', '0.70.1'))
        res = self.tool('agent-version.py', '--fix')
        self.assertEqual(res.returncode, 0, res.stderr)
        self.assertIn('0.70.1', (self.root/'package.json').read_text())

    def test_checkpoint_found_in_phase_roadmap(self):
        (self.root/'docs/Roadmaps').mkdir()
        (self.root/'docs/Roadmaps/Roadmap-7.md').write_text('- [ ] N-D06 Bluetooth\n')
        res = self.tool('agent-checkpoint.py', 'update', 'N-D06',
                        '--status', 'partial', '--summary', 'x')
        self.assertEqual(res.returncode, 0, res.stderr)
        self.assertIn('Roadmap-7.md: 1 open', self.tool('agent-init.py').stdout)

    def test_context_outline_and_mts(self):
        (self.root/'tools/x.mts').write_text('export function alpha() {}\n  const hidden = 1;\n')
        out = self.tool('agent-context.py', '--outline', 'tools/x.mts').stdout
        self.assertIn('alpha', out)
        self.assertNotIn('hidden', out)
        self.assertIn('tools/x.mts', self.tool('agent-context.py', 'alpha').stdout)

    def test_patch_refuses_version_disagreement(self):
        p = self.root/'package.json'
        p.write_text(p.read_text().replace('0.70.0', '0.70.1'))
        self.assertIn('says 0.70.0', self.tool('agent-patch.py', '--dry-run').stderr)

    def test_apply_command_comes_from_agents_md(self):
        (self.root/'AGENTS.md').write_text('git pull --ff-only origin main && p=X.Y.Z && cexport\n')
        self.bump('0.70.0', '0.70.1')
        res = self.tool('agent-patch.py')
        self.assertIn('p=0.70.1 && cexport', res.stdout, res.stderr)

    @unittest.skipUnless(shutil.which('node'), 'Node required')
    def test_one_patch_applies_over_two_bases_and_reruns(self):
        first = self.git('rev-parse', 'HEAD')
        self.bump('0.70.0', '0.70.1')
        (self.root/'gone.ts').write_text('x\n')
        second = self.commit('0.70.1')
        self.bump('0.70.1', '0.70.2')
        (self.root/'gone.ts').unlink()
        (self.root/'src/sample.ts').write_text('export const previous = 3;\n')
        res = self.tool('agent-patch.py', '--base', first, '--base', second)
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        with tempfile.TemporaryDirectory() as work:
            work = Path(work)
            with zipfile.ZipFile(self.root/'.agent/artifacts/adhdmaxx-0.70.2-patch.zip') as z:
                z.extractall(work/'stage')
            for rev in (first, second):
                clone = work/rev[:8]
                self.git('clone', '-q', str(self.root), str(clone))
                self.git('checkout', '-q', rev, cwd=clone)
                for _ in range(2):
                    run = base.command(clone, 'node', str(work/'stage/apply.mjs'))
                    self.assertEqual(run.returncode, 0, run.stderr)
                self.assertIn('= 3', (clone/'src/sample.ts').read_text())
                self.assertFalse((clone/'gone.ts').exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
