<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/branding/logo-horizontal-on-dark.svg">
    <img src="docs/branding/logo-horizontal-color.svg" alt="Money Tale" width="320">
  </picture>
</p>

A personal finance tracker for the web, and for macOS as a desktop app. It works offline and keeps its data on your device.

## Features

- **Offline first.** Your data is on your device, with no account and no server.
- **Made for the keyboard.** Every page and action has a key behind a prefix, like in tmux or herdr: `Ctrl+B` arms the app, and the next key opens a page, moves to a pane or starts an action, then disarms it. While it's armed, each button shows its key, and `Ctrl+B`, then `?` lists them all. The mouse and touch work too.
- **Fast entry.** Type single lines or long receipts, with shops, people, events, tags, quantities and products.
- **Wallets in several currencies**, with your own rates, transfers with fees, refunds and debts.
- **Receipt scanning.** A photo becomes rows to check, read by an AI model with your own key.
- **Price history.** What you paid for an item per kg, litre or piece, over time and by shop.
- **Reports.** What you spent, earned and have left in a month or a year, compared with your usual.
- **Search and filters**, and changing many transactions at once.
- **Backup and restore**, CSV export, and profiles that can have a password.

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

The same app in a window of its own, for macOS on Apple Silicon.

### Install it

1. Download `Money-Tale-<version>.dmg` from the [latest release](https://github.com/suleymanyaryev/money-tale/releases/latest).
2. Open it and drag Money Tale to Applications.
3. Open Money Tale. The app has no Apple signature, so macOS says it can't check it and doesn't open it. Press Done.
4. Open System Settings, Privacy & Security, scroll down to "Money Tale was blocked" and press Open Anyway. macOS asks once more, then remembers.

After that the app updates itself: when a new version is out it says so at the start, and "Install and restart" gets it. Settings has "Check for updates" too. Your data stays. macOS may ask again for access to Documents, where the automatic backups go.

### Build it

It needs Rust, which `mise install` gets in the version from `mise.toml`, and Xcode's command line tools (`xcode-select --install`).

```sh
pnpm desktop:build   # builds "src-tauri/target/release/bundle/macos/Money Tale.app"
open "src-tauri/target/release/bundle/macos/Money Tale.app"
pnpm desktop         # the dev window, with its own data
```

To keep that app, copy it to Applications.

### What it adds

- **Automatic backups.** Ten minutes after the last change, on Exit and when the window closes, it writes a backup of the open profile. It keeps one file for each day, the newest 30, protected with the profile's password if it has one.
- **A backup before an update.** When a new version has to change your stored data, it first saves the profile as it was, as `money-tale-before-update-<version>.json` beside the automatic backups.
- **Scanning with any endpoint.** It also reaches the services that refuse calls from a browser.

Where it keeps things:

| What | Where |
| --- | --- |
| Data | `~/Library/WebKit/com.suleymanyaryev.moneytale` |
| Automatic backups | A folder for each profile, such as `Documents/MoneyTale/Main`, or inside the folder chosen in Settings |
| The safety copy a restore makes first | Downloads |
| The dev window's data and backups | `~/Library/WebKit/money-tale` and `Documents/MoneyTale-dev` |

The data is apart from the web app's. A backup file moves it from one to the other. It belongs to the identifier `com.suleymanyaryev.moneytale`, so a build with another identifier starts empty.

## The landing page

A one-page site that says what Money Tale is, at https://money-tale-landing.pages.dev. It's plain HTML and CSS in `landing/`, apart from the app: it isn't in the app's build or its offline files.

```sh
pnpm landing:preview   # builds landing/dist and shows it at http://localhost:4174
pnpm landing:build     # only builds
```

The build adds the brand's colours, mark and favicon from `docs/branding/` and the font from its package, so a change to `tokens.css` reaches the page. The pictures in `landing/shots/` are cropped screenshots of the app with the demo data.

To publish, push to `main`. A push that changes `landing/`, `docs/branding/tokens.css`, `scripts/landing.ts` or the workflow runs `.github/workflows/deploy-landing.yml`, which uploads `landing/dist/`. You can also start "Deploy the landing page" by hand under Actions on GitHub. A release of the app doesn't publish the page, and the page never publishes the app.

Set up once:

- In Cloudflare, a Pages project named `money-tale-landing`, made for direct upload and not connected to a Git repository: `npx wrangler pages project create money-tale-landing --production-branch=main`.
- On GitHub, the same two Actions secrets the app uses, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (see [`docs/releasing.md`](docs/releasing.md)).

## Check it

```sh
pnpm test:fast           # unit tests in Bun, for quick feedback
pnpm check               # import cycles, unused code, types, tests, lint and story tests
pnpm build && pnpm e2e   # needs Chrome
pnpm build && pnpm e2e:webkit   # needs `pnpm exec playwright install webkit` once
pnpm storybook           # the components, in light and dark
```

## More

- How to release and host it: [`docs/releasing.md`](docs/releasing.md)
- How the code is laid out: [`docs/architecture.md`](docs/architecture.md)
- What changed in each version: [`CHANGELOG.md`](CHANGELOG.md)

## Contributing

This is a personal project, made public for anyone who might find it useful. It doesn't take contributions, so pull requests won't be merged. You're welcome to fork it and make it your own.

## License

The code is under the [MIT License](LICENSE). The name "Money Tale" and the logo and icons in `docs/branding/` and `public/` are not: a fork needs its own name and icon.

What the app ships from others is in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
