import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import sonarjs from 'eslint-plugin-sonarjs'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'release', 'coverage']),
  // Processus principal d'Electron : Node, CommonJS (DEBT-P-03).
  {
    files: ['electron/**/*.cjs'],
    extends: [js.configs.recommended, sonarjs.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  // Analyse statique (code smells, complexité, bugs probables) avec les règles SonarJS.
  // Sur le code legacy elles sont en avertissement : le CI bloque si leur nombre augmente
  // (cliquet --max-warnings dans le script lint:ci, voir README « Quality gates »).
  {
    files: ['src/**/*.{js,jsx}'],
    rules: { 'no-console': ['error', { allow: ['warn', 'error'] }] },
  },
  // Hasard (ADR-0003, DEBT-G-12) : le jeu tire dans le random injecté, une graine rejoue une partie.
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/services/random.js'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Draw from the injected random (src/services/random.js, ADR-0003).',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [sonarjs.configs.recommended],
    rules: Object.fromEntries(
      Object.keys(sonarjs.configs.recommended.rules).map((rule) => [rule, 'warn']),
    ),
  },
  // Code nouveau (dossiers créés pendant le refactoring) et tests : SonarJS en erreur.
  {
    files: ['src/{services,hooks,platform,i18n,games,themes}/**/*.{js,jsx}', 'tests/**/*.{js,jsx}'],
    extends: [sonarjs.configs.recommended],
  },
  // Règles SonarJS de pure forme, en conflit avec Prettier ou sans lien avec la dette : désactivées.
  {
    files: ['src/**/*.{js,jsx}', 'tests/**/*.{js,jsx}'],
    rules: {
      'sonarjs/arrow-function-convention': 'off',
      'sonarjs/file-header': 'off',
    },
  },
  {
    files: ['tests/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      // Déjà couvert par no-unused-vars ; les tests nomment exprès des variables ignorées en _x.
      'sonarjs/no-unused-vars': 'off',
      // Les tests peuvent tirer du hasard pour générer des cas ; seul le jeu doit l'injecter.
      'sonarjs/pseudo-random': 'off',
      // Faux positifs dans les assertions : la règle signale toHaveBeenCalledTimes(2) (un entier)
      // et des valeurs relues telles qu'écrites (volume = 0.4 puis lu 0.4), sans calcul flottant.
      // Dans le code du jeu, la règle reste active.
      'sonarjs/no-floating-point-equality': 'off',
    },
  },
  // Traduction (ADR-0006) : dans les fichiers déjà traduits, un texte montré au joueur passe
  // par t(). Un texte écrit en dur dans le JSX ou dans alt/title/placeholder/aria-label est une
  // erreur. Ajouter un fichier à cette liste quand ses textes sont traduits.
  {
    files: [
      'src/App.jsx',
      'src/components/drawers/{CosmeticsDrawer,MenuDrawer,SettingsDrawer}.jsx',
      'src/components/modals/*.jsx',
      'src/components/profile/*.jsx',
      'src/components/ui/*.jsx',
      'src/components/PhantomEvent.jsx',
      'src/games/reading/*.jsx',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXText[value=/[A-Za-z]{2,}/]',
          message: 'Text shown to the player goes through t() (ADR-0006).',
        },
        {
          selector:
            'JSXAttribute[name.name=/^(alt|title|placeholder|aria-label)$/] > Literal[value=/[A-Za-z]{2,}/]',
          message: 'Text shown to the player goes through t() (ADR-0006).',
        },
        {
          // `{unlocked ? 'Unlocked' : 'Locked'}` between tags: shown as is.
          selector:
            ':matches(JSXElement, JSXFragment) > JSXExpressionContainer > :matches(ConditionalExpression, LogicalExpression) > Literal[value=/[A-Za-z]{2,}/]',
          message: 'Text shown to the player goes through t() (ADR-0006).',
        },
        {
          // `title={full ? 'Exit fullscreen' : 'Enter fullscreen'}`: same text, in a ternary.
          selector:
            'JSXAttribute[name.name=/^(alt|title|placeholder|aria-label)$/] > JSXExpressionContainer > :matches(ConditionalExpression, LogicalExpression) > Literal[value=/[A-Za-z]{2,}/]',
          message: 'Text shown to the player goes through t() (ADR-0006).',
        },
        {
          // `title={`${x} - Level ${y}`}`: a template literal is text too.
          selector:
            'JSXAttribute[name.name=/^(alt|title|placeholder|aria-label)$/] > JSXExpressionContainer > TemplateLiteral > TemplateElement[value.raw=/[A-Za-z]{2,}/]',
          message: 'Text shown to the player goes through t() (ADR-0006).',
        },
      ],
    },
  },
])
