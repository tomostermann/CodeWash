// Entry point, kept tiny on purpose: React and the game (390 kB) are loaded only once the loading
// screen of index.html is on screen. Imported here, they would block the page before its first paint.
import './index.css'
import { createLoadingScreen } from './services/loadingScreen.js'
import { runStartup } from './services/startup.js'

runStartup({
  screen: createLoadingScreen(),
  loadEngine: () => import('react-dom/client'),
  loadGame: () => import('./start.jsx'),
})
