import eslintReact from '@eslint-react/eslint-plugin'
import js from '@eslint/js'
import tanstackRouter from '@tanstack/eslint-plugin-router'
import prettier from 'eslint-config-prettier'
import tailwindcss from 'eslint-plugin-better-tailwindcss'
import playwright from 'eslint-plugin-playwright'
import reactHooks from 'eslint-plugin-react-hooks'
import unneededEffect from 'eslint-plugin-react-you-might-not-need-an-effect'
import sonarjs from 'eslint-plugin-sonarjs'
import storybook from 'eslint-plugin-storybook'
import testingLibrary from 'eslint-plugin-testing-library'
import unicorn from 'eslint-plugin-unicorn'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

/** Some presets warn. Here every rule is an error or off. */
const warningsAsErrors = (config) =>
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
    : config

/** What the app draws itself, for every block that sets no-restricted-syntax. */
const browserControls = [
  {
    selector: "JSXOpeningElement[name.name='select']",
    message: 'Use Select or Combobox from @/shared/ui, not the select of the browser.',
  },
  {
    selector: "JSXAttribute[name.name='type'] Literal[value='date']",
    message: 'Use DateField from @/shared/ui, not the date input of the browser.',
  },
  {
    selector: String.raw`:matches(Literal[value=/\boverflow-([xy]-)?(auto|scroll)\b/], TemplateElement[value.raw=/\boverflow-([xy]-)?(auto|scroll)\b/])`,
    message: 'Use ScrollArea from @/shared/ui, which hides the scrollbar of the browser.',
  },
]

/** Dates, counts and the order of names, which only shared writes (see docs/architecture.md). */
const writtenInShared = [
  {
    selector: "CallExpression[callee.property.name='toLocaleDateString']",
    message: 'Write a date with a function of @/shared/date/calendar-date. Add a new format there.',
  },
  {
    selector: "CallExpression[callee.property.name='toLocaleString']",
    message:
      'Use countText from @/shared/lib/count-text for a count, and @/shared/money/amount-text for an amount.',
  },
  {
    selector: "NewExpression[callee.object.name='Intl'][callee.property.name='Collator']",
    message: 'Sort names with compareNames from @/shared/names/compare-names.',
  },
]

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
    'src-tauri/target',
    'old-data',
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
    files: ['**/*.{ts,tsx}'],
    extends: [
      warningsAsErrors(eslintReact.configs['recommended-type-checked']),
      warningsAsErrors(unneededEffect.configs.recommended),
      tanstackRouter.configs['flat/recommended'].map((config) => warningsAsErrors(config)),
    ],
    rules: {
      // eslint-plugin-react-hooks already checks these, and its rules come from React Compiler itself
      '@eslint-react/error-boundaries': 'off',
      '@eslint-react/exhaustive-deps': 'off',
      '@eslint-react/purity': 'off',
      '@eslint-react/rules-of-hooks': 'off',
      '@eslint-react/set-state-in-effect': 'off',
      '@eslint-react/set-state-in-render': 'off',
      '@eslint-react/static-components': 'off',
      '@eslint-react/unsupported-syntax': 'off',
      '@eslint-react/use-memo': 'off',
    },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [tailwindcss.configs['correctness-error']],
    settings: { 'better-tailwindcss': { entryPoint: 'src/styles.css' } },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      // The app draws its own controls from the desktop width up (see docs/architecture.md)
      'no-restricted-syntax': ['error', ...browserControls],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/**', '**/*.test.{ts,tsx}'],
    rules: {
      // This block replaces the options of the one above, so it repeats its list.
      'no-restricted-syntax': ['error', ...browserControls, ...writtenInShared],
    },
  },
  {
    files: ['src/{features,app,routes}/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      // A failed write is reported in one of three ways (see "Failed writes" in docs/architecture.md).
      // This block replaces the options of the two above, so it repeats their lists.
      'no-restricted-syntax': [
        'error',
        ...browserControls,
        ...writtenInShared,
        {
          selector:
            "BinaryExpression[operator='instanceof'][right.name=/^(IntegrityError|NameTakenError)$/]",
          message:
            'Report a failed write with attempt from @/shared/undo/undo-actions, saveForm from @/shared/form/save-form, or refusalOf from @/shared/errors/refusal-of.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}'],
    extends: [warningsAsErrors(testingLibrary.configs['flat/react'])],
    rules: {
      // Testing Library only cleans up by itself when Vitest globals are on, and they are off here
      'testing-library/no-manual-cleanup': 'off',
      // A file where every test needs the same component may render it once in beforeEach
      'testing-library/no-render-in-lifecycle': [
        'error',
        { allowTestingFrameworkSetupHook: 'beforeEach' },
      ],
    },
  },
  {
    rules: {
      // Useful rules that the presets leave off
      'sonarjs/no-commented-code': 'error',
      'sonarjs/nested-control-flow': 'error',
      'unicorn/no-async-promise-finally': 'error',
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
      ...warningsAsErrors(playwright.configs['flat/recommended']).rules,
      // test.skip(condition, reason) is how the private Safari test runs on WebKit only
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      // Conditional test.skip with a reason is deliberate here, and the Playwright rules cover skips
      'sonarjs/no-skipped-tests': 'off',
    },
  },
  // Rules for *.stories.tsx and .storybook/main.ts
  ...storybook.configs['flat/recommended'].map((config) => warningsAsErrors(config)),
  prettier,
  // Prettier turns this rule off, so it comes after it
  { rules: { curly: ['error', 'all'] } },
])
