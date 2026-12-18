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
