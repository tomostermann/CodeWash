// Starts the Vite dev server, then opens Electron on it.
// Any change in src/ is hot-reloaded in the Electron window, no rebuild needed.
// Usage: npm run electron:watch
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const electronBinary = require('electron');

const server = await createServer();
await server.listen();

const url = server.resolvedUrls.local[0];
console.log(`Vite dev server ready on ${url}, starting Electron...`);

const electron = spawn(electronBinary, ['.', `--dev-server=${url}`], { stdio: 'inherit' });

electron.on('close', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
