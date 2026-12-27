# Money Tale

A personal finance tracker for the web. It works offline and keeps its data on your device.

## Run it

Needs Node 24, pnpm, and Bun 1.5 for type checks, formatting and quick tests. `mise install` gets Node, Bun, and Gitleaks for the commit hook, in the versions from `mise.toml`.

```sh
pnpm install
git config core.hooksPath .githooks   # once per clone: refuses commits that hold a secret
pnpm dev        # development, without offline support
pnpm build      # production build in dist/
pnpm preview    # serves the build, with offline support
```

## Check it

```sh
pnpm test:fast           # unit tests in Bun, for quick feedback
pnpm check               # import cycles, unused code, types, tests, lint and story tests
pnpm build && pnpm e2e   # needs Chrome
pnpm build && pnpm e2e:webkit   # needs `pnpm exec playwright install webkit` once
pnpm storybook           # the components, in light and dark
```

## Host it

The host is Cloudflare Pages. Its Git integration builds and publishes every push to `main`: build command `pnpm build`, output folder `dist`, and the variables `NODE_VERSION` and `BUN_VERSION`. Pages does not read `mise.toml`, so change the variables in the dashboard when the versions there change.

Data belongs to the web address. Moving to another address starts empty, so choose a permanent one before real use. Branch previews have their own addresses and so their own, separate data.

`dist/` is a static site. `public/_headers` works on Cloudflare Pages and Netlify. `public/_redirects` is for Netlify: Pages ignores its rule, with a warning in the build log, and sends unknown paths to `index.html` by itself as long as the build has no `404.html`. On other hosts, send unknown paths to `index.html` and do not cache `sw.js`.

## Where things are

- `docs/milestones/`: the order version 1 is built in
- `docs/planning/feature-scope.md` and `docs/planning/data-model.md`: the agreed rules and the tables
- `docs/layouts/`: the layout prototype
- `docs/branding/tokens.css`: colours and type, used directly by the app
- `src/db/schema.ts`: tables. Read the warning there before changing one
