import { startProductionDesktopServer } from './server';

const root = process.argv[2];
if (!root) throw new Error('Runtime directory is required');
const smoke = process.env.ZOFF_DESKTOP_SMOKE_TEST === '1';
const server = await startProductionDesktopServer(root, smoke ? 0 : 3018);
if (!server || (!smoke && server.origin !== 'http://localhost:3018')) {
  await server?.close();
  throw new Error('Cannot start Zoff: build Platform and free port 3018');
}
console.log(`ZOFF_READY ${server.origin}`);
process.stdin.resume();
// Parent closes the pipe on exit/crash; do not leave a server orphan behind.
process.stdin.on('end', () => void server.close().then(() => process.exit(0)));
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => void server.close().then(() => process.exit(0)));
}
