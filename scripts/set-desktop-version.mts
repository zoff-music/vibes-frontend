import { readFile, writeFile } from 'node:fs/promises';

const version = process.argv[2];
if (!version || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  throw new Error('Usage: pnpm --filter @vibes/desktop version:set X.Y.Z');
}
for (const file of [
  'apps/desktop/package.json',
  'apps/desktop/src-tauri/tauri.conf.json',
  'apps/raycast/package.json',
]) {
  const contents = JSON.parse(await readFile(file, 'utf8')) as {
    version: string;
  };
  contents.version = version;
  await writeFile(file, `${JSON.stringify(contents, null, 2)}\n`);
}
const cargo = await readFile('apps/desktop/src-tauri/Cargo.toml', 'utf8');
await writeFile(
  'apps/desktop/src-tauri/Cargo.toml',
  cargo.replace(/^version = "[^"]+"/m, `version = "${version}"`),
);
const lock = await readFile('apps/desktop/src-tauri/Cargo.lock', 'utf8');
await writeFile(
  'apps/desktop/src-tauri/Cargo.lock',
  lock.replace(/(name = "zoff-desktop"\r?\nversion = ")[^"]+/, `$1${version}`),
);
console.log(`Desktop version set to ${version}`);
