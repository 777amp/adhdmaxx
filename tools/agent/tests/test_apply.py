import json, os, shutil, sys, tempfile, unittest, zipfile
from pathlib import Path
os.environ.setdefault('AGENT_VARIANT', 'original')
import test_tools as base

base.SOURCE = base.BASE / 'tools' / 'agent'
VERSIONED = ('package.json', 'app.json', 'package-lock.json', 'src/testing.ts')


@unittest.skipUnless(shutil.which('node'), 'Node required')
class ApplyTests(unittest.TestCase):
    def setUp(self):
        self.tmp, self.root, self.env = base.make_repo()
        (self.root/'was_file').write_text('a\n')
        (self.root/'was_dir').mkdir()
        (self.root/'was_dir/old.ts').write_text('b\n')
        self.git(self.root, 'add', '-A')
        self.git(self.root, 'commit', '-qm', 'shapes')
        self.work = tempfile.TemporaryDirectory()
        self.clone = Path(self.work.name)/'clone'
        self.git(self.root, 'clone', '-q', str(self.root), str(self.clone))

    def tearDown(self):
        self.tmp.cleanup()
        self.work.cleanup()

    def git(self, cwd, *args):
        res = base.command(cwd, 'git', *args)
        self.assertEqual(res.returncode, 0, res.stderr)
        return res.stdout

    def change(self):
        r = self.root
        for name in VERSIONED:
            (r/name).write_text((r/name).read_text().replace('0.70.0', '0.70.1'))
        (r/'was_file').unlink()
        (r/'was_file').mkdir()
        (r/'was_file/new.ts').write_text('c\n')
        shutil.rmtree(r/'was_dir')
        (r/'was_dir').write_text('d\n')
        (r/'run.sh').write_text('#!/bin/sh\n')
        (r/'run.sh').chmod(0o755)
        (r/'src/sample.ts').chmod(0o755)  # mode-only change

    def build(self):
        return base.command(self.root, sys.executable,
                            str(self.root/'tools/agent/agent-patch.py'))

    def apply(self, *node_args):
        res = self.build()
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        stage = Path(self.work.name)/'stage'
        with zipfile.ZipFile(self.root/'.agent/artifacts/adhdmaxx-0.70.1-patch.zip') as z:
            z.extractall(stage)
        return base.command(self.clone, 'node', *node_args, str(stage/'apply.mjs'))

    def test_modes_and_file_directory_swaps(self):
        self.change()
        res = self.apply()
        self.assertEqual(res.returncode, 0, res.stderr)
        self.assertEqual((self.clone/'was_file/new.ts').read_text(), 'c\n')
        self.assertEqual((self.clone/'was_dir').read_text(), 'd\n')
        for name in ('run.sh', 'src/sample.ts'):
            self.assertTrue((self.clone/name).stat().st_mode & 0o100, name)

    def test_failed_apply_rolls_back(self):
        self.change()
        hook = Path(self.work.name)/'hook.cjs'
        hook.write_text("const fs=require('fs');const w=fs.writeFileSync;let n=0;\n"
                        "fs.writeFileSync=(...a)=>{if(++n===7)throw new Error('boom');return w(...a)};\n")
        res = self.apply('--require', str(hook))
        self.assertEqual(res.returncode, 1, res.stdout)
        self.assertNotIn('ROLLBACK FAILED', res.stderr)
        self.assertEqual(self.git(self.clone, 'status', '--porcelain'), '')

    def test_untracked_file_blocks_directory_replacement(self):
        self.change()
        (self.clone/'was_dir/mine.txt').write_text('keep\n')
        res = self.apply()
        self.assertEqual(res.returncode, 1)
        self.assertEqual((self.clone/'was_dir/old.ts').read_text(), 'b\n')
        self.assertEqual((self.clone/'was_dir/mine.txt').read_text(), 'keep\n')

    def test_npmrc_is_blocked(self):
        self.change()
        (self.root/'.npmrc').write_text('x\n')
        self.assertIn('Excluded or sensitive', self.build().stderr)

    def test_only_the_skill_zip_is_allowed(self):
        self.change()
        (self.root/'other.zip').write_bytes(b'x')
        self.assertIn('Excluded or sensitive', self.build().stderr)


class MoreToolTests(unittest.TestCase):
    def setUp(self):
        self.tmp, self.root, self.env = base.make_repo()

    def tearDown(self):
        self.tmp.cleanup()

    def tool(self, name, *args, env=None):
        return base.command(self.root, sys.executable,
                            str(self.root/'tools/agent'/name), *args, env=env or self.env)

    def test_device_confirmation_does_not_carry_over(self):
        args = ('update', 'S68', '--status', 'complete', '--summary', 'x',
                '--validation', 'passed', '--evidence', 'log')
        first = self.tool('agent-checkpoint.py', *args, '--device-confirmed', 'iPhone ok')
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertNotEqual(self.tool('agent-checkpoint.py', *args).returncode, 0)

    def test_errors_have_no_traceback(self):
        no_npm = dict(self.env, PATH=str(self.root/'nothing'))
        results = [self.tool('agent-check.py', env=no_npm),
                   self.tool('agent-patch.py', '--base', 'nope')]
        (self.root/'package.json').unlink()
        results.append(self.tool('agent-init.py'))
        for res in results:
            self.assertEqual(res.returncode, 1, res.stderr)
            self.assertNotIn('Traceback', res.stderr)


if __name__ == '__main__':
    unittest.main(verbosity=2)
