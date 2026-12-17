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

it('bundles the App Intents library and metadata before signing on the VM', () => {
  const result = spawnSync(
    'python3',
    [
      '-c',
      `
import ast, json, os, pathlib, plistlib, shutil, sys, tempfile
from pathlib import Path
source = Path(sys.argv[1])
tree = ast.parse(source.read_text())
tree.body = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in ('build_info_plist', 'assemble_app')]
scope = dict(Path=Path, json=json, os=os, plistlib=plistlib, shutil=shutil, CATEGORY_MAP={})
exec(compile(tree, str(source), 'exec'), scope)
with tempfile.TemporaryDirectory() as directory:
    desktop = Path(directory)
    app = desktop / 'Zoff.app'
    binary = desktop / 'zoff-desktop'
    binary.write_text('test executable')
    binary.chmod(0o755)
    (desktop / 'src-tauri/icons').mkdir(parents=True)
    (desktop / 'src-tauri/icons/icon.icns').write_text('icon')
    shutil.copy2(source.parent.parent / 'src-tauri/tauri.conf.json', desktop / 'src-tauri')
    intents = desktop / 'release/macos/intents'
    (intents / 'Metadata.appintents').mkdir(parents=True)
    (intents / 'Metadata.appintents/extract.actionsdata').write_text('actions')
    (intents / 'Metadata.appintents/version.json').write_text('{}')
    (intents / 'libZoffIntents.dylib').write_text('library')
    scope['assemble_app'](desktop, binary, app)
    library = app / 'Contents/Frameworks/libZoffIntents.dylib'
    assert library.read_text() == 'library' and os.access(library, os.X_OK)
    resources = app / 'Contents/Resources/Metadata.appintents'
    assert (resources / 'extract.actionsdata').read_text() == 'actions'
    assert (resources / 'version.json').read_text() == '{}'
`,
      fileURLToPath(new URL('../release/package-macos.py', import.meta.url)),
    ],
    { encoding: 'utf8' },
  );
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
