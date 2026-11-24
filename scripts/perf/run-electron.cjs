// Un lancement mesuré du jeu. Lancé par scripts/perf.mjs :
//   electron scripts/perf/run-electron.cjs '{"gameDir","output","userData","cpu","offline"}'
//
// Il charge le vrai electron/main.cjs du dossier (le code livré) et observe de l'extérieur :
// le même script mesure donc legacy-baseline et dev sans rien changer au jeu.
const { app, screen } = require('electron');
const { realpathSync, statSync, writeFileSync } = require('node:fs');
const { join, relative, sep } = require('node:path');
const { fileURLToPath } = require('node:url');

const { output, userData, cpu, offline, ...options } = JSON.parse(process.argv.at(-1));
const gameDir = realpathSync(options.gameDir); // sur macOS, /var est un lien vers /private/var
const SETTLE_MS = 1500; // laisse finir les chargements lancés juste après le menu
const IDLE_MS = 3000;
const STEPS = 8;
const STEP_MS = 700; // l'animation d'une carte dure 500 ms
const TIMEOUT_MS = 60000;

// Profil vide à chaque lancement : ni cache ni sauvegarde, comme une première ouverture. perf.mjs
// l'efface après la sortie d'Electron : avant, Chromium s'en sert encore.
app.setPath('userData', userData);
app.commandLine.appendSwitch('mute-audio');
// Sans cela, macOS ralentit une fenêtre passée derrière une autre et fausse les FPS.
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(error) {
  console.error(error);
  app.exit(1);
}
process.on('uncaughtException', fail); // sinon Electron ouvre une boîte d'erreur et attend

// Menu prêt = le jeu a affiché au moins un bouton, rien ne le couvre (écran de chargement), et chaque
// image visible est chargée.
// Ne dépend d'aucune classe ni d'aucun texte du jeu : valable avant et après le refactoring.
const WAIT_FOR_MENU = `new Promise((resolve) => {
  const visible = (image) => {
    const box = image.getBoundingClientRect();
    return box.width > 0 && box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight;
  };
  const check = () => {
    const inFront = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    const shown = document.querySelector('#root button') && inFront?.closest('#root');
    if (shown && [...document.images].every((image) => image.complete || !visible(image))) {
      // Deux images plus tard, le menu est vraiment dessiné, pas seulement présent dans la page.
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.timeOrigin + performance.now())));
    } else {
      setTimeout(check, 16);
    }
  };
  check();
})`;

// Attend l'entrée : elle peut arriver un peu après le moment où le menu est prêt.
const FIRST_PAINT = `new Promise((resolve) => {
  const check = () => {
    const paint = performance.getEntriesByName('first-contentful-paint')[0];
    if (paint) resolve(performance.timeOrigin + paint.startTime);
    else setTimeout(check, 16);
  };
  check();
})`;

const COUNT = `({
  domNodes: document.querySelectorAll('*').length,
  images: document.images.length,
  visibility: document.visibilityState,
})`;

// Compte les déplacements animés (transitions CSS de transform) : sert à vérifier les clics.
const COUNT_MOVES = `document.addEventListener('transitionrun', (event) => {
  if (event.propertyName === 'transform') window.perfMoves = (window.perfMoves ?? 0) + 1;
}); 0`;
const MOVES = 'window.perfMoves ?? 0';

// Une boucle de durée connue : prouve dans le rapport que le ralentissement est bien actif.
const REFERENCE_LOOP = `(() => {
  const start = performance.now();
  let x = 0;
  for (let i = 0; i < 2e7; i++) x = (x * 31 + i) | 0;
  return x === 1 ? 0 : performance.now() - start;
})()`;

const recordFrames = (ms) => `new Promise((resolve) => {
  const frames = [];
  const start = performance.now();
  const next = (time) => {
    frames.push(time);
    if (performance.now() - start < ${ms}) requestAnimationFrame(next);
    else resolve(frames);
  };
  requestAnimationFrame(next);
})`;

// Clique sur la carte de droite : un clic = une carte, sur toutes les versions. Pas de glissement
// à la souris : relâché sur la carte, il s'annule lui-même (voir DEBT-P-28).
async function nextCard(window) {
  const [width, height] = window.getContentSize();
  const x = Math.round(width / 2) + 320; // les cartes sont espacées de 320 px
  const y = Math.round(height * 0.78);
  for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) {
    window.webContents.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 });
    await wait(30);
  }
}

function watchRequests(session) {
  const files = new Map();
  const external = new Set();
  session.webRequest.onBeforeRequest((details, callback) => {
    if (details.url.startsWith('file:')) {
      const path = fileURLToPath(details.url.split(/[?#]/)[0]);
      try {
        files.set(relative(join(gameDir, 'dist'), path).split(sep).join('/'), statSync(path).size);
      } catch {
        // fichier demandé mais absent : rien à peser
      }
    } else if (/^https?:/.test(details.url)) {
      external.add(details.url);
      if (offline) return callback({ cancel: true });
    }
    callback({});
  });
  return { files, external };
}

// Le ralentisseur des DevTools : un Mac récent est bien plus rapide que le PC d'un enfant.
async function slowDown(page, rate) {
  if (cpu === 1) return;
  if (!page.debugger.isAttached()) page.debugger.attach('1.3');
  await page.debugger.sendCommand('Emulation.setCPUThrottlingRate', { rate });
}

// Temps processeur déjà dépensé, en secondes : la page (avec sa mise en page) et le processus qui dessine.
// Vu du système, pas de la page : compte aussi le travail que les FPS ne montrent pas (flou, ombres).
function cpuTime() {
  const time = {};
  for (const { type, cpu: used } of app.getAppMetrics()) {
    const name = { Tab: 'page', GPU: 'drawing' }[type];
    if (name) time[name] = (time[name] ?? 0) + used.cumulativeCPUUsage;
  }
  return time;
}

// Processeur à pleine vitesse : pour ralentir, Chromium occupe le processeur à attendre, et la page
// semblerait toujours utiliser presque un cœur. Sans rien demander à la page non plus : compter les images
// l'obligerait à travailler à chacune.
async function recordCpu(page) {
  await slowDown(page, 1);
  await wait(200);
  const before = cpuTime();
  const started = performance.now();
  await wait(IDLE_MS);
  const result = { ms: performance.now() - started, before, after: cpuTime() };
  await slowDown(page, cpu);
  await wait(200);
  return result;
}

async function measure(window, requests, shownAt) {
  const page = window.webContents;
  await new Promise((resolve) => page.once('dom-ready', resolve));
  const menuReady = await page.executeJavaScript(WAIT_FOR_MENU);
  const firstPaint = await page.executeJavaScript(FIRST_PAINT);
  await wait(SETTLE_MS);
  const counts = await page.executeJavaScript(COUNT);
  if (counts.visibility !== 'visible') throw new Error('window hidden: frame rates would be wrong');

  // Poids relevé avant le premier geste : ensuite la musique démarre.
  const files = [...requests.files];
  const externalRequests = requests.external.size;

  const idleCpu = await recordCpu(page);
  // Après recordCpu : prouve que le ralentissement est bien revenu pour les images.
  const referenceLoop = await page.executeJavaScript(REFERENCE_LOOP);
  await wait(200);
  const idleFrames = await page.executeJavaScript(recordFrames(IDLE_MS));
  await page.executeJavaScript(COUNT_MOVES);
  const recording = page.executeJavaScript(recordFrames(STEPS * STEP_MS));
  for (let i = 0; i < STEPS; i++) {
    const started = Date.now();
    const before = await page.executeJavaScript(MOVES);
    await nextCard(window);
    await wait(STEP_MS - (Date.now() - started));
    // Un pas déplace au moins 5 des 7 cartes ; un simple survol, une au plus.
    const moved = (await page.executeJavaScript(MOVES)) - before;
    if (moved < 5) throw new Error(`click ${i + 1}: the carousel did not move (${moved})`);
  }
  const carouselFrames = await recording;

  return {
    processStart: process.getCreationTime(),
    windowShown: shownAt(),
    firstPaint,
    menuReady,
    files,
    externalRequests,
    referenceLoop,
    domNodes: counts.domNodes,
    images: counts.images,
    refreshRate: screen.getDisplayMatching(window.getBounds()).displayFrequency || 60,
    idleCpu,
    idleFrames,
    carouselFrames,
  };
}

app.once('browser-window-created', (_event, window) => {
  // Devant les autres fenêtres : sur macOS, une fenêtre couverte n'est jamais déclarée visible.
  window.setAlwaysOnTop(true);
  let shown = null;
  const watchShown = () => {
    if (window.isDestroyed()) return;
    if (window.isVisible()) shown = Date.now();
    else setTimeout(watchShown, 4);
  };
  watchShown();
  const requests = watchRequests(window.webContents.session);
  Promise.all([slowDown(window.webContents, cpu), measure(window, requests, () => shown)])
    .then(([, raw]) => {
      writeFileSync(output, JSON.stringify(raw));
      app.exit(0);
    })
    .catch(fail);
});
setTimeout(() => fail(new Error(`no result after ${TIMEOUT_MS} ms`)), TIMEOUT_MS);

require(join(gameDir, 'electron', 'main.cjs'));
