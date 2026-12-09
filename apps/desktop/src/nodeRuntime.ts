import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { safeWrapAsync } from '@vibes/shared/wrap';

interface RuntimePin {
  version: string;
  artifacts: Record<string, string>;
}

/** Vendor an official, checksum-pinned Node binary, never a Homebrew-linked executable. */
export async function bundleNodeRuntime(
  destination: string,
  platform: string = process.env.ZOFF_NODE_PLATFORM || process.platform,
  arch: string = process.env.ZOFF_NODE_ARCH || process.arch,
) {
  const pin = JSON.parse(
    await readFile(
      new URL('../resources/node-runtime.json', import.meta.url),
      'utf8',
    ),
  ) as RuntimePin;
  const archive = `node-v${pin.version}-${platform}-${arch}`;
  const filename =
    platform === 'win32' ? `win-${arch}/node.exe` : `${archive}.tar.gz`;
  const expected = pin.artifacts[filename];
  if (!expected)
    throw new Error(`No approved Node runtime for ${platform}/${arch}`);
  const cache = path.resolve('.cache/node', pin.version);
  await mkdir(cache, { recursive: true });
  const download = path.join(cache, path.basename(filename));
  const [readError, bytes] = await safeWrapAsync(readFile(download));
  const valid =
    !readError &&
    bytes &&
    createHash('sha256').update(bytes).digest('hex') === expected;
  if (!valid) {
    execFileSync(
      process.platform === 'win32' ? 'curl.exe' : 'curl',
      [
        '--fail',
        '--location',
        '--retry',
        '3',
        '--proto',
        '=https',
        '--output',
        download,
        `https://nodejs.org/dist/v${pin.version}/${filename}`,
      ],
      { stdio: 'inherit' },
    );
  }
  const actual = createHash('sha256')
    .update(await readFile(download))
    .digest('hex');
  if (actual !== expected) throw new Error('Node runtime checksum mismatch');
  let executable = download;
  if (platform !== 'win32') {
    execFileSync('tar', ['-xzf', download, '-C', cache]);
    executable = path.join(cache, archive, 'bin/node');
  }
  if (!existsSync(executable))
    throw new Error('Node executable missing from archive');
  const target = path.join(
    destination,
    platform === 'win32' ? 'node.exe' : 'node',
  );
  await copyFile(executable, target);
  await chmod(target, 0o755);
  await copyFile(
    new URL('../resources/node-LICENSE', import.meta.url),
    path.join(destination, 'node-LICENSE'),
  );
}
