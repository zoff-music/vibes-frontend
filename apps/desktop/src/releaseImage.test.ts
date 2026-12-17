import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

function stagingRepo() {
  const root = mkdtempSync(join(tmpdir(), 'zoff-release-'));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const write = (name: string, contents: string) => {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  };
  const script = 'apps/desktop/release/prepare-image.py';
  write('apps/desktop/release/Dockerfile', 'FROM ubuntu');
  copyFileSync(
    join(import.meta.dirname, '../release/prepare-image.py'),
    join(root, script),
  );
  for (const file of [
    'pnpm-workspace.yaml',
    'pnpm-lock.yaml',
    'patches/example.patch',
    'package.json',
    'packages/models/package.json',
    'packages/shared/package.json',
    'packages/tailwind/package.json',
  ]) {
    write(file, '{}');
  }
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  return { root, write };
}

function output(root: string, type: 'dependencies' | 'payload', name: string) {
  return execFileSync(
    'python3',
    ['apps/desktop/release/prepare-image.py', type, name],
    { cwd: root, encoding: 'utf8' },
  ).trim();
}

it('reuses the compiler across releases and keeps the real versions and tested UI in the release layer', () => {
  const { root, write } = stagingRepo();
  const release = (version: string) => {
    for (const app of ['desktop', 'raycast']) {
      write(`apps/${app}/package.json`, JSON.stringify({ version }));
    }
    for (const name of ['Cargo.toml', 'Cargo.lock']) {
      write(
        `apps/desktop/src-tauri/${name}`,
        `name = "zoff-desktop"\nversion = "${version}"\n`,
      );
    }
    write(
      'apps/desktop/src-tauri/tauri.conf.json',
      JSON.stringify({ version }),
    );
  };
  release('1.0.0');
  const first = output(root, 'dependencies', 'base');
  release('1.0.1');
  write('apps/desktop/macos/ZoffIntents.swift', 'changed');
  execFileSync('git', ['add', 'apps'], { cwd: root });
  write('apps/desktop/src-tauri/target/debug/zoff-desktop', 'local build');
  write('apps/desktop/release/macos/signing-key', 'private');
  for (const file of [
    'native.rs',
    'bridge.js',
    'tray.js',
    'frontend/index.html',
    'frontend/tray.html',
    'frontend/client-abc.js',
  ]) {
    write(`apps/desktop/dist/${file}`, 'tested');
  }
  expect(output(root, 'dependencies', 'patch')).toBe(first);
  expect(first).toMatch(/^[0-9a-f]{64}$/);
  output(root, 'payload', 'release');
  const read = (file: string) =>
    readFileSync(join(root, 'release', 'apps', file), 'utf8');
  for (const file of [
    'desktop/package.json',
    'raycast/package.json',
    'desktop/src-tauri/Cargo.toml',
    'desktop/src-tauri/Cargo.lock',
    'desktop/src-tauri/tauri.conf.json',
  ]) {
    expect(read(file)).toContain('1.0.1');
  }
  expect(read('desktop/macos/ZoffIntents.swift')).toBe('changed');
  expect(read('desktop/dist/frontend/client-abc.js')).toBe('tested');
  expect(existsSync(join(root, 'release/apps/desktop/src-tauri/target'))).toBe(
    false,
  );
  expect(existsSync(join(root, 'release/apps/desktop/release/macos'))).toBe(
    false,
  );
  write('pnpm-lock.yaml', 'changed');
  expect(output(root, 'dependencies', 'lock')).not.toBe(first);
  write('pnpm-lock.yaml', '{}');
  write('apps/desktop/release/Dockerfile', 'FROM ubuntu:24.04');
  expect(output(root, 'dependencies', 'compiler')).not.toBe(first);
});

it('rejects a release missing the tested desktop UI', () => {
  const { root } = stagingRepo();
  const stage = spawnSync(
    'python3',
    ['apps/desktop/release/prepare-image.py', 'payload', 'release'],
    { cwd: root, encoding: 'utf8' },
  );
  expect(stage.status).not.toBe(0);
  expect(stage.stderr).toContain('dist/native.rs');
});
