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

## Demo data

`demo/seed.json` is four months of a made-up family's money, as a backup file. To get it with today's dates:

```sh
pnpm demo:seed
```

This writes `demo/money-tale-demo.json`. Make a new profile and load it with "Restore a backup". You get three full months plus this month up to today.

The dates move by whole months, so pay stays on the 5th and rent on the 1st, but weekdays and seasons don't line up. To change the data, edit `demo/seed.json` by hand.

## Scan receipts

A photo of a receipt becomes rows to check. An AI model reads it, at an endpoint and with a key of your own: the app has neither, and no server of ours is in between.

Set the endpoint up in Settings, under "Receipt scanning": its API style (Anthropic's, or OpenAI's Chat Completions), its base URL and the key, then a model that reads images. Then "Scan a receipt" on the Transactions page asks for the photos. The web app reaches only an endpoint that answers calls from a browser; the desktop app also reaches the others.

- A scan sends the photo and the names of your items, products, categories and shops. It sends no amount, person or note.
- The key stays on the device and is in no backup. Only a profile with a password has it encrypted, so use a key with a low spend limit.
- The photo is not kept once the scan is accepted or discarded.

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
- Scanning sends its requests from the app's core, to any HTTPS address and by plain HTTP to this computer, since the user types the address.

## Check it

```sh
pnpm test:fast           # unit tests in Bun, for quick feedback
pnpm check               # import cycles, unused code, types, tests, lint and story tests
pnpm build && pnpm e2e   # needs Chrome
pnpm build && pnpm e2e:webkit   # needs `pnpm exec playwright install webkit` once
pnpm storybook           # the components, in light and dark
```

## Release it

What the version numbers mean, and how to keep the changelog, is at the top of `CHANGELOG.md`. On an up-to-date `main` with no uncommitted changes:

```sh
pnpm check                   # and the e2e tests: nothing tests the app after this
pnpm release minor --dry-run # shows the version and its changes
pnpm release minor           # or patch, or major: commits and tags, and prints the push command
git push --atomic origin main v0.2.0   # publishes it
```

Before the push, `git tag -d v0.2.0 && git reset --hard HEAD~1` takes the release back. After it, fix a bad release with a new patch. Do not publish an older version again: the newer one may already have changed the data on a device.

The desktop app takes the same version, but is still built by hand.

## Host it

The host is Cloudflare Pages, project `money-tale`. A pushed `v*` tag publishes the app: `.github/workflows/deploy.yml` checks that the tag is on `main` and matches `package.json`, builds, and uploads `dist/`. Then it creates the GitHub release of that tag, with its part of `CHANGELOG.md` as the notes. It runs no tests. A push to `main` publishes nothing.

It needs this set up once:

- On GitHub, the Actions secrets `CLOUDFLARE_API_TOKEN` (a token with only the permission Account, Cloudflare Pages, Edit) and `CLOUDFLARE_ACCOUNT_ID`.
- In the Pages project, automatic production branch deployments turned off, under Settings, Build, Branch control.

Cloudflare may still build previews of other branches by itself, with the variables `NODE_VERSION`, `BUN_VERSION` and, if needed, `PNPM_VERSION` from its dashboard. Keep them in step with `mise.toml` and `package.json`.

Data belongs to the web address. Moving to another address starts empty, so choose a permanent one before real use. Branch previews have their own addresses and so their own, separate data.

`dist/` is a static site. `public/_headers` works on Cloudflare Pages and Netlify. `public/_redirects` is for Netlify: Pages ignores its rule, with a warning in the build log, and sends unknown paths to `index.html` by itself as long as the build has no `404.html`. On other hosts, send unknown paths to `index.html` and do not cache `sw.js`.

## Where things are

- `docs/milestones/`: the order version 1 is built in
- `docs/planning/feature-scope.md` and `docs/planning/data-model.md`: the agreed rules and the tables
- `docs/layouts/`: the layout prototype
- `docs/branding/tokens.css`: colours and type, used directly by the app
- `src/db/schema.ts`: tables. Read the warning there before changing one
