import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import playwright from 'eslint-plugin-playwright'
import reactHooks from 'eslint-plugin-react-hooks'
import sonarjs from 'eslint-plugin-sonarjs'
import storybook from 'eslint-plugin-storybook'
import unicorn from 'eslint-plugin-unicorn'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

/** The Playwright preset warns about many things. Here every rule is an error or off. */
const playwrightRules = Object.fromEntries(
  Object.entries(playwright.configs['flat/recommended'].rules).map(([name, setting]) => [
    name,
    setting === 'warn' ? 'error' : setting,
  ]),
)

/** The Storybook preset warns about naming. Here every rule is an error or off. */
const storybookConfigs = storybook.configs['flat/recommended'].map((config) =>
  config.rules
    ? {
        ...config,
        rules: Object.fromEntries(
          Object.entries(config.rules).map(([name, setting]) => [
            name,
            setting === 'warn' ? 'error' : setting,
          ]),
        ),
      }
    : config,
)

export default defineConfig([
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  globalIgnores([
    'dist',
    'dev-dist',
    'docs',
    'src/routeTree.gen.ts',
    'playwright-report',
    'test-results',
    'storybook-static',
  ]),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  // tsconfig does not compile .js files, so there is no type information for them
  { files: ['**/*.js'], extends: [tseslint.configs.disableTypeChecked] },
  sonarjs.configs.recommended,
  unicorn.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    rules: {
      // SQL and React use null, and the code follows them
      'unicorn/no-null': 'off',
      // props, ref, params and db are the names React and the libraries use
      'unicorn/name-replacements': 'off',
      // Fields such as open and saving read better than isOpen, and renaming store state changes its API
      'unicorn/consistent-boolean-name': 'off',
      // Promise chains are the way to run async work in React effects and event handlers
      'unicorn/prefer-await': 'off',
      'unicorn/prefer-then-catch': 'off',
      // Top-level await would change how the app starts
      'unicorn/prefer-top-level-await': 'off',
      // Module-level singletons (the database, the service worker registration) are set up on first use
      'unicorn/no-top-level-assignment-in-function': 'off',
      // Iterator helpers are missing in older Safari and in the ES2023 TypeScript lib
      'unicorn/prefer-iterator-to-array': 'off',
      // Named imports from node:path are the style used everywhere
      'unicorn/import-style': 'off',
      // The key handler is an else-if chain that ends in a bare return, which a switch would only make longer
      'unicorn/prefer-switch': 'off',
      // A top-level type next to the component using it is the usual layout
      'unicorn/prefer-smaller-scope': 'off',
      // React components return null, strings or elements by design
      'sonarjs/function-return-type': 'off',
      // Readonly<> around every props type adds noise, since React props are never mutated
      'sonarjs/prefer-read-only-props': 'off',
      // Shortcut names what the string means
      'sonarjs/redundant-type-aliases': 'off',
      // Doc comments are written as /** ... */ so editors show them on hover
      'unicorn/single-line-block-comment-style': 'off',
      'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
    },
  },
  {
    files: ['src/features/*/logic/**'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      // logic holds pure functions, so it must not reach for the browser. Move the code that does into the
      // feature's utils and pass what logic needs in as parameters (see docs/architecture.md).
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage'].map((name) => ({
          name,
          message:
            "Logic must be pure, so it may not use browser globals. Do the side effect in the feature's utils and pass the value in as a parameter.",
        })),
      ],
    },
  },
  {
    files: ['e2e/**'],
    languageOptions: {
      // Functions passed to page.evaluate run in the browser
      globals: { document: 'readonly', navigator: 'readonly' },
    },
    plugins: { playwright },
    rules: {
      ...playwrightRules,
      // test.skip(condition, reason) is how the private Safari test runs on WebKit only
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      // Conditional test.skip with a reason is deliberate here, and the Playwright rules cover skips
      'sonarjs/no-skipped-tests': 'off',
    },
  },
  // Rules for *.stories.tsx and .storybook/main.ts
  ...storybookConfigs,
  prettier,
])
