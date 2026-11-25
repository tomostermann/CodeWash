// Checks whether the Web Speech API works inside Electron (DEBT-G-03).
//
//   npx electron scripts/check-electron-speech.cjs
//
// Opens a hidden window, starts webkitSpeechRecognition and prints every event
// for 12 seconds. Result on Electron 39 (2026-11-16): onstart, onaudiostart, then
// onerror=network and onend. Electron does not ship the Google speech service
// keys that Chrome uses, so recognition cannot work in the desktop app.
const { app, BrowserWindow } = require('electron');
const { writeFileSync, mkdtempSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

const PAGE = `<!doctype html><meta charset="utf-8"><script>
const Recognition = window.webkitSpeechRecognition;
console.log('available=' + typeof Recognition);
if (Recognition) {
  const r = new Recognition();
  r.lang = 'en-US';
  r.continuous = true;
  for (const name of ['start', 'audiostart', 'end']) r['on' + name] = () => console.log('on' + name);
  r.onerror = (e) => console.log('onerror=' + e.error);
  r.onresult = (e) => console.log('onresult=' + e.results[e.results.length - 1][0].transcript);
  try { r.start(); } catch (err) { console.log('start threw ' + err); }
}
</script>`;

app.whenReady().then(() => {
  const win = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, nodeIntegration: false } });
  win.webContents.on('console-message', (event) => {
    const message = event.message ?? event;
    if (/^(available|on|start)/.test(message)) console.log('[speech]', message);
  });
  // A real file, like the app: a data: URL has an opaque origin and gets "not-allowed".
  const file = join(mkdtempSync(join(tmpdir(), 'speech-check-')), 'index.html');
  writeFileSync(file, PAGE);
  win.loadFile(file);
  setTimeout(() => app.quit(), 12000);
});
