import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

it('staples the app before creating the DMG and aborts on Apple rejection', () => {
  const script = fileURLToPath(
    new URL('../release/package-macos.py', import.meta.url),
  );
  // Exercise the packaging orchestration without Linux HFS tools or credentials.
  const result = spawnSync(
    'python3',
    [
      '-c',
      `
import argparse, ast, pathlib, subprocess, sys, tempfile, unittest
source = pathlib.Path(sys.argv[1])
tree = ast.parse(source.read_text())
tree.body = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in ('sign_and_notarize', 'main')]
events = []
def run(command):
    events.append(command)
def assemble(*args):
    events.append('assemble')
    return 'Zoff'
def build(**kwargs):
    events.append('dmg')
scope = dict(argparse=argparse, Path=pathlib.Path, run=run, assemble_app=assemble, build_dmg=build)
exec(compile(tree, str(source), 'exec'), scope)
with tempfile.TemporaryDirectory() as directory:
    secret_dir = pathlib.Path(directory)
    sys.argv = ['package', '--desktop-dir', directory, '--binary', 'binary', '--app-out', 'Zoff.app', '--dmg-out', 'Zoff.dmg', '--secrets-dir', directory]
    # No packaging or signing may start with missing credentials.
    with unittest.TestCase().assertRaises(ValueError):
        scope['main']()
    assert events == []
    for name in ('APPLE_SIGNING_P12', 'APPLE_SIGNING_P12_PASSWORD', 'APPLE_NOTARY_API_KEY'):
        (secret_dir / name).write_text('PRIVATE_VALUE')
    scope['main']()
    assert events[0] == 'assemble'
    assert events[1][1] == 'sign' and '--for-notarization' in events[1]
    assert events[2][1] == 'notary-submit' and '--staple' in events[2] and events[2][-1] == 'Zoff.app'
    assert events[3] == 'dmg'
    assert events[4][1] == 'sign' and events[4][-1] == 'Zoff.dmg'
    assert events[5][1] == 'notary-submit' and '--staple' in events[5]
    assert 'PRIVATE_VALUE' not in str(events)
    events.clear()
    def reject(command):
        events.append(command)
        if command[1] == 'notary-submit':
            raise subprocess.CalledProcessError(1, command)
    scope['run'] = reject
    with unittest.TestCase().assertRaises(subprocess.CalledProcessError):
        scope['main']()
    assert 'dmg' not in events
`,
      script,
    ],
    { encoding: 'utf8' },
  );
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
