import process from 'node:process'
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
      // 20 s au lieu de 5 s : les tests qui affichent tout le jeu (<App />) prennent ~0,1 s en
      // local mais dépassent 5 s sur le runner self-hosted partagé quand il est chargé (PR #70,
      // 10 timeouts dans des fichiers que la PR ne touchait pas). Un vrai blocage échoue quand même.
      testTimeout: 20000,
      // CI : 2 workers au lieu d'un par cœur. Le runner self-hosted annonce beaucoup de cœurs
      // mais n'a pas la mémoire pour autant de jsdom + couverture v8 en parallèle : il sature,
      // perd la connexion avec GitHub (« The self-hosted runner lost communication ») et le job
      // tourne ~12 min avant d'être tué. 23/11 : dev, feat/i18n-fr et feat/trivia touchés.
      maxWorkers: process.env.CI ? 2 : undefined,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/main.jsx'],
        // text : résumé dans le terminal ; lcov/html : rapport lisible et exploitable par la CI.
        reporter: ['text', 'html', 'lcov', 'json-summary'],
        reportsDirectory: './coverage',
        // Quality gate : la CI échoue si la couverture passe sous ces seuils.
        thresholds: {
          // 1) Cliquet global : la couverture mesurée, arrondie à l'entier inférieur. On ne recule
          //    jamais ; on remonte ces valeurs dans la PR qui les fait progresser (ADR-0001).
          //    16/11 matin : 23 / 23 / 16 / 17. 16/11 soir, après les tests de caractérisation
          //    plateforme : lignes 62,44 %, instructions 61,15 %, fonctions 57,28 %, branches 55,82 %.
          //    18/11, après renommage, reset, progression et contrôle parental : lignes 77,82 %,
          //    instructions 76,98 %, fonctions 72,11 %, branches 70,69 %.
          //    18/11, adapters horloge, hasard, stockage : lignes 78,5 %, instructions 77,66 %,
          //    fonctions 74,12 %, branches 71,07 %.
          //    20/11, après la PR #32 (speech) et les tests du micro : lignes 82,37 %,
          //    instructions 81,31 %, fonctions 76,87 %, branches 74,52 %.
          //    20/11, profileSave, useProfiles et P-10 : lignes 83,46 %, instructions 82,3 %,
          //    fonctions 78,22 %, branches 75,29 %.
          //    20/11, useCarousel et useAchievements : lignes 85,92 %, instructions 85,05 %,
          //    fonctions 82,62 %, branches 77,51 %. Puis les tests de caractérisation
          //    espionnent 3 sons (vi.mock de soundManager) : instructions 84,94 %, d'où 84.
          //    20/11, usePersistence : lignes 86,95 %, instructions 85,88 %, fonctions 82,83 %,
          //    branches 78,24 %.
          //    23/11, cœur i18n : lignes 87,42 %, instructions 86,4 %, fonctions 83,5 %,
          //    branches 78,77 %.
          //    23/11, derniers textes Plateforme (le Phantom est enfin testé) : lignes 89,1 %,
          //    instructions 88,06 %, fonctions 85,11 %, branches 80,61 %.
          //    24/11, gain de la PR #75 (Trivia, testé) pas encore pris : lignes 90,21 %,
          //    instructions 89,22 %, fonctions 86,69 %, branches 82,58 %.
          //    24/11, tiroirs et police : lignes 90,29 %, instructions 89,7 %, fonctions 87,61 %,
          //    branches 82,37 %.
          //    24/11, écran de chargement : lignes 90,69 %, instructions 90,14 %, fonctions 88,22 %,
          //    branches 82,79 %.
          //    25/11, combat sorti d'App.jsx (useBattle) : lignes 93,77 %, instructions 93,29 %,
          //    fonctions 91,77 %, branches 86,19 %.
          //    25/11, code mort supprimé (DEBT-P-16) : lignes 94,9 %, instructions 94,47 %,
          //    fonctions 93,73 %, branches 88,34 %.
          //    25/11, traces de console retirées : lignes 95,25 %.
          //    25/11, hasard injecté (DEBT-G-12) : instructions 95,01 %, branches 89,13 %.
          //    25/11, PhantomEvent testé (DEBT-G-15) : fonctions 94,13 %.
          //    25/11, dernière fonction morte de gameUtils supprimée : lignes 96,53 %,
          //    instructions 96,12 %, branches 90,58 %.
          lines: 96,
          statements: 96,
          //    25/11, pannes du micro testées (DEBT-G-03) : fonctions 95,26 %, branches 91,1 %.
          functions: 95,
          branches: 91,
          // 2) Code nouveau : le sujet exige une couverture complète de tout code ajouté.
          //    Les dossiers créés pendant le refactoring doivent tenir 80 % chacun.
          'src/platform/**': { lines: 80, statements: 80, functions: 80, branches: 80 },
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
