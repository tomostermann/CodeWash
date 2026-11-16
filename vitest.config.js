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
        // Quality gate : la CI échoue si la couverture passe sous ces seuils.
        thresholds: {
          // 1) Cliquet global : la couverture mesurée au 16/11 (lignes 23,44 %, branches 17,37 %…),
          //    arrondie à l'entier inférieur. On ne recule jamais ; on remonte ces valeurs
          //    à chaque palier franchi (voir README, « Quality gates »).
          lines: 23,
          statements: 23,
          functions: 16,
          branches: 17,
          // 2) Code nouveau : le sujet exige une couverture complète de tout code ajouté.
          //    Les dossiers créés pendant le refactoring doivent tenir 80 % chacun.
          'src/services/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
          'src/hooks/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
          'src/i18n/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
          'src/games/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
          'src/themes/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
        },
      },
    },
  }),
)
