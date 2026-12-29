// The rules are explained in docs/architecture.md.

// Folders inside a feature, in the order they may import one another: a file imports its own folder or one further right.
const featureFolders = ['pages', 'components', 'hooks', 'utils', 'stores', 'logic']

// main.tsx, routeTree.gen.ts and the other files directly in src: the top layer.
const srcRootFiles = '^src/[^/]+$'

const testFiles = String.raw`\.test\.tsx?$`
const mainFile = String.raw`^src/main\.tsx$`
const featureIndexFiles = String.raw`^src/features/[^/]+/index\.ts$`

// The folder order, one rule for each folder that has folders to its left.
const featureOrderRules = featureFolders.slice(1).map((folder, index) => ({
  name: `feature-order-${folder}`,
  severity: 'error',
  comment: `A file in features/<name>/${folder} imports from ${featureFolders.slice(0, index + 1).join(', ')} of its own feature, and that is the wrong way round. Inside a feature imports go one way: ${featureFolders.join(' -> ')}, and a file may import its own folder or a folder to the right of it. Fix it by moving the code both files need into a folder to the right (usually utils or logic), or pass the value in as a parameter. Do not go through the feature's index.ts to get around this.`,
  from: { path: `^src/features/([^/]+)/${folder}/` },
  to: { path: `^src/features/$1/(${featureFolders.slice(0, index + 1).join('|')})/` },
}))

/** @type {import('dependency-cruiser').IConfiguration} */
export default {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'This import closes a cycle; the modules on it are listed after the arrow. A cycle can work in dev and in tests and still throw "Cannot access X before initialization" in the production bundle. Fix it at the root: move what both modules need into a new module that imports neither of them, or pass the value in as a parameter. Do not hide the cycle behind a dynamic import. Type-only imports are erased at compile time, so they never count.',
      from: {},
      to: {
        circular: true,
        dependencyTypesNot: ['type-only'],
        viaOnly: { dependencyTypesNot: ['type-only'] },
      },
    },

    {
      name: 'layer-shared',
      severity: 'error',
      comment:
        'src/shared sits at the bottom and imports nothing above it: not db, features, app, routes or the files directly in src (main.tsx, routeTree.gen.ts). Fix it by moving what shared needs into shared, or pass it in as a parameter. If only one feature uses the code, move the code into that feature instead of shared. Type-only imports count too.',
      from: { path: '^src/shared/' },
      to: { path: ['^src/(db|features|app|routes)/', srcRootFiles] },
    },
    {
      name: 'layer-db',
      severity: 'error',
      comment:
        'src/db imports only src/shared. It may not import features, app, routes or the files directly in src. Fix it by moving the shared piece into src/shared, or pass the value in as a parameter. Type-only imports count too.',
      from: { path: '^src/db/' },
      to: { path: ['^src/(features|app|routes)/', srcRootFiles] },
    },
    {
      name: 'layer-features',
      severity: 'error',
      comment:
        'A feature may not import src/app, src/routes or the files directly in src (main.tsx, routeTree.gen.ts): they sit above the features. Fix it by passing what the feature needs in as a prop or parameter, or by moving the code the feature needs into the feature or into src/shared. Type-only imports count too.',
      from: { path: '^src/features/' },
      to: { path: ['^src/(app|routes)/', srcRootFiles] },
    },
    {
      name: 'layer-main',
      severity: 'error',
      comment:
        'src/main.tsx is the top layer and starts the app, so nothing imports it. Fix it by moving whatever you wanted from main.tsx into a module of its own in the layer that needs it, and import that module from main.tsx as well.',
      from: { pathNot: mainFile },
      to: { path: mainFile },
    },
    {
      name: 'feature-border',
      severity: 'error',
      comment:
        'Code outside a feature imports it only through the feature\'s index.ts, as in import { X } from "@/features/<name>". Importing a file inside the feature breaks its border. Fix it by exporting what you need from features/<name>/index.ts (a named re-export), and import it from there. If the thing is not meant to be public, move it to src/shared or ask whether the code belongs in that feature.',
      from: { pathNot: '^src/features/' },
      to: { path: '^src/features/[^/]+/', pathNot: featureIndexFiles },
    },
    {
      name: 'feature-border-between-features',
      severity: 'error',
      comment:
        'A feature imports another feature only through its index.ts, as in import { X } from "@/features/<name>". Importing a file inside the other feature breaks its border. Fix it by exporting what you need from features/<name>/index.ts (a named re-export), and import it from there. If both features need the code and it knows nothing about either, move it to src/shared.',
      from: { path: '^src/features/([^/]+)/' },
      to: {
        path: '^src/features/[^/]+/',
        pathNot: ['^src/features/$1/', featureIndexFiles],
      },
    },
    {
      name: 'feature-own-index',
      severity: 'error',
      comment:
        "A file inside a feature may not import its own feature's index.ts: index.ts is the border for code outside, and importing it from inside gets around the folder order. Fix it by importing the file you need directly by its relative path, as in import { X } from '../utils/x'. Test files are not exempt; tests inside a feature import files directly too.",
      from: { path: '^src/features/([^/]+)/' },
      to: { path: String.raw`^src/features/$1/index\.ts$` },
    },
    ...featureOrderRules,
    {
      name: 'logic-purity',
      severity: 'error',
      comment:
        "A logic folder holds pure functions, so it imports no react, react-dom, zustand or @/db. Fix it by keeping only the rule itself in logic and taking what it needs as parameters; the code that reads the database, touches a store or renders goes into the feature's utils, hooks or components and calls the logic. Test files are exempt.",
      from: { path: '^src/features/[^/]+/logic/', pathNot: testFiles },
      to: {
        path: [
          '^src/db/',
          // A package may resolve to a file under node_modules, or stay unresolved and keep its name.
          '(^|node_modules/)(@types/)?(react|react-dom|zustand)(/|$)',
        ],
      },
    },
    {
      name: 'logic-imports-shared-only',
      severity: 'error',
      comment:
        "A logic folder imports only src/shared and its own logic folder, so it may not import another feature, another folder of its own feature, or @/db. Fix it by taking what it needs as a parameter, or by moving the code both sides need into src/shared (or into the feature's logic if only this feature uses it). Test files are exempt.",
      from: { path: '^src/features/([^/]+)/logic/', pathNot: testFiles },
      to: { path: '^src/(features|db)/', pathNot: '^src/features/$1/logic/' },
    },
    {
      name: 'stores-no-db',
      severity: 'error',
      comment:
        "A store file holds only the store: interface state, never database rows, so it does not import @/db. Fix it by moving the code that talks to the database into the feature's utils (or a hook), and have it change the store through setState. Test files are exempt.",
      from: { path: '^src/features/[^/]+/stores/', pathNot: testFiles },
      to: { path: '^src/db/' },
    },
    {
      name: 'powersync-only-in-db',
      severity: 'error',
      comment:
        'Only src/db talks to PowerSync and Kysely. Fix it by adding a function or a query to the matching file in src/db (one file per entity), and import that function instead. Type-only imports count too.',
      from: { pathNot: '^src/db/' },
      // A package may resolve to a file under node_modules, or stay unresolved and keep its name.
      to: { path: '(^|node_modules/)(@powersync/|kysely(/|$))' },
    },
    {
      name: 'no-db-before-a-profile',
      severity: 'error',
      comment:
        'main.tsx loads the profiles and pwa features before a profile is open, and src/db/database.ts opens the database of the open one. So nothing that their index.ts reaches may import it, however long the way. Fix it by reading the value where a profile is open, and passing it in as a prop or a parameter, as the settings page does for PwaSettings.',
      from: { path: String.raw`^src/features/(profiles|pwa)/index\.ts$` },
      to: { path: String.raw`^src/db/database\.ts$`, reachable: true },
    },
    {
      name: 'tauri-only-in-desktop',
      severity: 'error',
      comment:
        'Only src/shared/desktop talks to Tauri. Fix it by adding a function there, named for what the app needs, and import that function instead. Type-only imports count too.',
      from: { pathNot: '^src/shared/desktop/' },
      // A package may resolve to a file under node_modules, or stay unresolved and keep its name.
      to: { path: '(^|node_modules/)@tauri-apps/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Read the imports before TypeScript compiles them away, so that `import type` is seen as type-only.
    tsPreCompilationDeps: true,
    // Resolves the `@/` alias.
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.js'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
}
