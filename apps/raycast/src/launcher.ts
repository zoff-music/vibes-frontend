import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  type DesktopLauncherReply,
  desktopLauncherReplySchema,
  type SourceType,
} from '@vibes/models';
import { safeWrap } from '@vibes/shared/wrap';
import { safeParse } from 'valibot';

export type LauncherArguments =
  ['status'] | ['search', string, SourceType] | ['add', string] | ['skip'];

const socketPath = join(
  homedir(),
  'Library/Application Support/me.zoff.desktop/cli/zoff.sock',
);
const unavailable = 'Open the latest Zoff Desktop and join a room first.';
const invalid = 'Zoff sent an unexpected response. Check for updates.';
const timeout = 'Zoff did not respond. Check the room before trying again.';

// Speak the same one-command protocol as --launcher. No shell interpolation,
// persistent connection, session cookies, or dependency on the app's location.
export function request(
  args: LauncherArguments,
  path = socketPath,
): Promise<DesktopLauncherReply> {
  return new Promise((resolve) => {
    const client = createConnection(path);
    let payload = '';
    const finish = (reply: DesktopLauncherReply) => {
      client.destroy();
      resolve(reply);
    };
    client.setEncoding('utf8');
    client.setTimeout(18_000, () => finish({ error: timeout }));
    client.on('error', () => finish({ error: unavailable }));
    client.once('connect', () => client.write(`${JSON.stringify(args)}\n`));
    client.on('data', (chunk: string) => {
      payload += chunk;
      if (payload.length > 128 * 1024) finish({ error: invalid });
    });
    client.once('end', () => {
      const [, reply] = safeWrap(() => JSON.parse(payload) as unknown);
      const parsed = safeParse(desktopLauncherReplySchema, reply);
      finish(parsed.success ? parsed.output : { error: invalid });
    });
  });
}
