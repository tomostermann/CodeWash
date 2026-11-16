import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// Réutilise la config Vite (plugin React) pour que les tests compilent le JSX
// exactement comme l'application.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // jsdom : un faux navigateur (DOM, localStorage) pour tester les composants React.
      environment: 'jsdom',
      setupFiles: ['./tests/setup.js'],
      include: ['tests/**/*.test.{js,jsx}'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/main.jsx'],
        // text : résumé dans le terminal ; lcov/html : rapport lisible et exploitable par la CI.
        reporter: ['text', 'html', 'lcov', 'json-summary'],
        reportsDirectory: './coverage',
      },
    },
  }),
)
