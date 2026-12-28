# Money Tale

A personal finance tracker for the web, and for macOS as a desktop app. It works offline and keeps its data on your device.

## Run it

Needs Node 24, pnpm, and Bun 1.5 for type checks, formatting and quick tests. `mise install` gets Node, Bun, and Gitleaks for the commit hook, in the versions from `mise.toml`.

```sh
pnpm install
git config core.hooksPath .githooks   # once per clone: refuses commits that hold a secret
pnpm dev        # development, without offline support
pnpm build      # production build in dist/
pnpm preview    # serves the build, with offline support
```

## The desktop app

The same app in a window of its own, for macOS. It needs Rust, which `mise install` gets in the version from `mise.toml`, and Xcode's command line tools (`xcode-select --install`).

```sh
pnpm desktop:build   # builds "src-tauri/target/release/bundle/macos/Money Tale.app"
open "src-tauri/target/release/bundle/macos/Money Tale.app"
pnpm desktop         # the dev window, with its own data
```

The app is not signed and does not update itself. To keep it, copy it to Applications. For a new version, build it again and replace the old app: the data stays, as it belongs to the identifier `com.suleymanyaryev.moneytale`, which must not change. The build writes into `dist/` too, so run `pnpm build` again before you publish the web app from this folder.

- Its data is in `~/Library/WebKit/com.suleymanyaryev.moneytale`, apart from the data of the web app. A backup file moves data from one to the other. The dev window keeps its own in `~/Library/WebKit/money-tale`.
- Its automatic backups are in a folder for each profile, such as `Documents/MoneyTale/Main`, or in such a folder inside the one that the profile chose in Settings. Each holds one file for each day, the newest 30 of them, protected with the password when the profile has one. They are written for the open profile: ten minutes after the last change, on Exit and when the window closes. The dev window writes into `Documents/MoneyTale-dev`.
- The safety copy that a restore makes first is in Downloads.

## Check it

```sh
pnpm test:fast           # unit tests in Bun, for quick feedback
pnpm check               # import cycles, unused code, types, tests, lint and story tests
pnpm build && pnpm e2e   # needs Chrome
pnpm build && pnpm e2e:webkit   # needs `pnpm exec playwright install webkit` once
pnpm storybook           # the components, in light and dark
```

## Host it

The host is Cloudflare Pages. Its Git integration builds and publishes every push to `main`: build command `pnpm build`, output folder `dist`, and the variables `NODE_VERSION` and `BUN_VERSION`. Pages does not read `mise.toml`, so change the variables in the dashboard when the versions there change. The pnpm version comes from `packageManager` in `package.json`. If the build log still shows another pnpm, set the variable `PNPM_VERSION` to the same version: an older pnpm stops with `packages field missing or empty`.

Data belongs to the web address. Moving to another address starts empty, so choose a permanent one before real use. Branch previews have their own addresses and so their own, separate data.

`dist/` is a static site. `public/_headers` works on Cloudflare Pages and Netlify. `public/_redirects` is for Netlify: Pages ignores its rule, with a warning in the build log, and sends unknown paths to `index.html` by itself as long as the build has no `404.html`. On other hosts, send unknown paths to `index.html` and do not cache `sw.js`.

## Where things are

- `docs/milestones/`: the order version 1 is built in
- `docs/planning/feature-scope.md` and `docs/planning/data-model.md`: the agreed rules and the tables
- `docs/layouts/`: the layout prototype
- `docs/branding/tokens.css`: colours and type, used directly by the app
- `src/db/schema.ts`: tables. Read the warning there before changing one
