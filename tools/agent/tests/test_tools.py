import os
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

BASE = Path(__file__).resolve().parents[3]
VARIANT = os.environ.get('AGENT_VARIANT','original')
assert VARIANT in ('original','candidate'), 'AGENT_VARIANT must be original or candidate'
SOURCE = BASE / 'tools' / 'agent'


def command(cwd, *cmd, env=None):
    return subprocess.run(cmd, cwd=cwd, env=env, text=True,
                          capture_output=True)


def make_repo():
    tmp = tempfile.TemporaryDirectory()
    root = Path(tmp.name)
    shutil.copytree(SOURCE, root / 'tools' / 'agent')
    (root/'src').mkdir()
    (root/'docs').mkdir()
    (root/'src/testing.ts').write_text("export const RELEASE = '0.70.0';\n")
    (root/'src/sample.ts').write_text('export const previous = 1;\n')
    (root/'docs/ROADMAP.md').write_text('S68 checkpoint: pending\n')
    (root/'docs/STATUS.md').write_text('S68 checkpoint: pending\n')
    (root/'PLAN.md').write_text('S68 checkpoint: pending\n')
    (root/'AGENTS.md').write_text('Use small source reads.\n')
    (root/'package.json').write_text(json.dumps({'name':'adhdmaxx','version':'0.70.0','scripts':{'test':'mock','typecheck':'mock','check':'mock'}})+'\n')
    (root/'app.json').write_text(json.dumps({'expo':{'version':'0.70.0'}})+'\n')
    (root/'package-lock.json').write_text(json.dumps({'version':'0.70.0','packages':{'':{'version':'0.70.0'}}})+'\n')
    bin_dir=root/'bin'; bin_dir.mkdir()
    npm=bin_dir/'npm'
    npm.write_text("""#!/bin/sh
printf '%s\\n' "$2" >> "$MOCK_RUNS"
echo "# tests 1"
if [ "$MOCK_FAIL" = "$2" ]; then
  echo "Error: simulated failure"
  echo "Error: simulated failure"
  echo "Error: second failure"
  echo "# fail 1"
  exit 9
fi
echo "# pass 1"
echo "Validation passed"
""")
    npm.chmod(0o755)
    for cmd in [('git','init','-q'),('git','config','user.email','test@example.invalid'),
                ('git','config','user.name','Agent Tool Test'),('git','add','-A'),
                ('git','commit','-qm','fixture baseline')]:
        res=command(root,*cmd)
        if res.returncode: raise RuntimeError(res.stderr)
    env=os.environ.copy()
    env['PATH']=f'{bin_dir}'+os.pathsep+env.get('PATH','')
    env['MOCK_RUNS']=str(root/'runs.txt')
    env['MOCK_FAIL']=''
    return tmp,root,env


class AgentCheckTests(unittest.TestCase):
    def setUp(self):
        self.tmp,self.root,self.env=make_repo()
        self.tool=self.root/'tools/agent/agent-check.py'
    def tearDown(self): self.tmp.cleanup()
    def run_check(self,*args,fail=''):
        env=self.env.copy();env['MOCK_FAIL']=fail
        res=command(self.root,sys.executable,str(self.tool),*args,env=env)
        runs=(self.root/'runs.txt').read_text().splitlines() if (self.root/'runs.txt').exists() else []
        return res,runs
    def test_default_runs_test_and_typecheck(self):
        res,runs=self.run_check()
        self.assertEqual(res.returncode,0,res.stderr+res.stdout)
        self.assertEqual(runs,['test','typecheck'])
    def test_single_check(self):
        for choice in ('test','typecheck','check'):
            (self.root/'runs.txt').unlink(missing_ok=True)
            res,runs=self.run_check(choice)
            self.assertEqual(res.returncode,0,res.stderr)
            self.assertEqual(runs,[choice])
    def test_invalid_check_returns_usage_error_without_executing(self):
        res,runs=self.run_check('bogus')
        self.assertEqual(res.returncode,2)
        self.assertEqual(runs,[])
    def test_duplicates_execute_once(self):
        res,runs=self.run_check('test','test','typecheck')
        self.assertEqual(res.returncode,0,res.stderr)
        self.assertEqual(runs,['test','typecheck'])
    def test_failed_check_returns_nonzero_and_full_log(self):
        res,runs=self.run_check('test',fail='test')
        self.assertEqual(res.returncode,1,res.stderr)
        self.assertEqual(runs,['test'])
        self.assertIn('FAIL',res.stdout)
        log=self.root/'.agent/logs/test.log'
        self.assertIn('simulated failure',log.read_text())
    def test_failure_does_not_skip_next_check(self):
        res,runs=self.run_check('test','typecheck',fail='test')
        self.assertEqual(res.returncode,1)
        self.assertEqual(runs,['test','typecheck'])
    def test_max_errors_deduplicates_output_not_log(self):
        res,_=self.run_check('test','--max-errors','1',fail='test')
        self.assertEqual(res.returncode,1)
        self.assertEqual(res.stdout.count('Error: simulated failure'),1)
        self.assertIn('additional matching lines',res.stdout)
        self.assertEqual((self.root/'.agent/logs/test.log').read_text().count('Error: simulated failure'),2)


class AgentPatchTests(unittest.TestCase):
    def setUp(self):
        self.tmp,self.root,self.env=make_repo()
        self.tool=self.root/'tools/agent/agent-patch.py'
        (self.root/'package.json').write_text(json.dumps({'name':'adhdmaxx','version':'0.70.1','scripts':{}})+'\n')
        (self.root/'app.json').write_text(json.dumps({'expo':{'version':'0.70.1'}})+'\n')
        (self.root/'package-lock.json').write_text(json.dumps({'version':'0.70.1','packages':{'':{'version':'0.70.1'}}})+'\n')
        (self.root/'src/testing.ts').write_text("export const RELEASE = '0.70.1';\n")
        (self.root/'src/sample.ts').write_text('export const previous = 2;\n')
    def tearDown(self): self.tmp.cleanup()
    def test_dry_run_can_find_installer_and_changes(self):
        res=command(self.root,sys.executable,str(self.tool),'--dry-run')
        self.assertEqual(res.returncode,0,res.stdout+res.stderr)
        self.assertIn('DRY RUN',res.stdout)
    def test_patch_builds_verifiable_zip(self):
        res=command(self.root,sys.executable,str(self.tool))
        self.assertEqual(res.returncode,0,res.stdout+res.stderr)
        dest=self.root/'.agent/artifacts/adhdmaxx-0.70.1-patch.zip'
        self.assertTrue(dest.is_file())
        with zipfile.ZipFile(dest) as z:
            self.assertIsNone(z.testzip())
            self.assertIn('apply.mjs',z.namelist())
            self.assertIn('manifest.json',z.namelist())
            m=json.loads(z.read('manifest.json'))
            self.assertEqual(m['baseVersion'],'0.70.0')
            self.assertEqual(m['version'],'0.70.1')
            self.assertIn('src/sample.ts',[x['path'] for x in m['files']])


class OtherToolsSmokeTests(unittest.TestCase):
    def setUp(self): self.tmp,self.root,self.env=make_repo()
    def tearDown(self): self.tmp.cleanup()
    def tool(self,name,*args):
        return command(self.root,sys.executable,str(self.root/'tools/agent'/name),*args,env=self.env)
    def test_init(self):
        res=self.tool('agent-init.py')
        self.assertEqual(res.returncode,0,res.stderr)
        self.assertIn('0.70.0',res.stdout)
    def test_context(self):
        res=self.tool('agent-context.py','previous','--scope','src')
        self.assertEqual(res.returncode,0,res.stderr)
        self.assertIn('src/sample.ts',res.stdout)
    def test_version_dry_run_does_not_modify(self):
        res=self.tool('agent-version.py','--fix','--dry-run')
        self.assertEqual(res.returncode,0,res.stderr)
        self.assertIn('0.70.1',res.stdout)
        self.assertEqual(json.loads((self.root/'package.json').read_text())['version'],'0.70.0')
    def test_checkpoint(self):
        res=self.tool('agent-checkpoint.py','update','S68',
                      '--status','partial','--summary','Test implementation',
                      '--validation','deferred','--next','Device testing')
        self.assertEqual(res.returncode,0,res.stderr)
        self.assertEqual(json.loads((self.root/'.agent/checkpoints.json').read_text())['S68']['status'],'partial')


if __name__=='__main__':
    unittest.main(verbosity=2)
