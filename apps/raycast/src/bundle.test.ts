import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

it.skipIf(process.platform === 'win32')(
  'bundles every command and the icon for the same release as Desktop',
  () => {
    const directory = mkdtempSync(join(tmpdir(), 'zoff-raycast-'));
    onTestFinished(() => rmSync(directory, { recursive: true, force: true }));
    const root = resolve(import.meta.dirname, '..');
    const output = join(directory, 'Zoff-Raycast.rayext');
    execFileSync('pnpm', ['bundle', '--output', output], { cwd: root });
    const read = (file: string) => execFileSync('unzip', ['-p', output, file]);
    const manifest = JSON.parse(read('package.json').toString()) as {
      commands: { name: string; mode: string }[];
      version: string;
      icon: string;
    };
    const desktop = JSON.parse(
      readFileSync(join(root, '../desktop/src-tauri/tauri.conf.json'), 'utf8'),
    ) as { version: string };
    expect(manifest.version).toBe(desktop.version);
    const project = join(directory, 'Zoff-Raycast-Import.zip');
    execFileSync('python3', [
      join(root, '../desktop/release/package-raycast.py'),
      output,
      project,
      desktop.version,
    ]);
    const imported = (file: string) =>
      execFileSync('unzip', ['-p', project, `Zoff/${file}`]);
    expect(imported('package.json').toString()).not.toContain('workspace:');
    expect(imported(`assets/${manifest.icon}`)).toEqual(
      read(`assets/${manifest.icon}`),
    );
    expect(manifest.commands).toMatchObject([
      { name: 'search', mode: 'view' },
      { name: 'add-link', mode: 'no-view' },
      { name: 'skip', mode: 'no-view' },
    ]);
    for (const command of manifest.commands) {
      const script = read(`${command.name}.js`).toString();
      expect(imported(`src/${command.name}.js`).toString()).toEqual(script);
      expect(script).toContain('me.zoff.desktop/cli/zoff.sock');
      expect(script).not.toContain('require("@vibes/');
    }
    expect(read(`assets/${manifest.icon}`)).toEqual(
      readFileSync(join(root, 'assets', manifest.icon)),
    );
  },
);
