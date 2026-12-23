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
pnpm build && pnpm e2e   # needs Chrome, and `pnpm exec playwright install webkit` once
pnpm storybook           # the components, in light and dark
```

## Host it

`dist/` is a static site. `public/_headers` and `public/_redirects` work on Cloudflare Pages and Netlify. On other hosts, send unknown paths to `index.html` and do not cache `sw.js`.

Data belongs to the web address. Moving to another address starts empty, so choose a permanent one before real use.

## Where things are

- `docs/milestones/`: the order version 1 is built in
- `docs/planning/feature-scope.md` and `docs/planning/data-model.md`: the agreed rules and the tables
- `docs/layouts/`: the layout prototype
- `docs/branding/tokens.css`: colours and type, used directly by the app
- `src/db/schema.ts`: tables. Read the warning there before changing one
