# Releasing and hosting

## Release it

What the version numbers mean, and how to keep the changelog, is at the top of `CHANGELOG.md`. On an up-to-date `main` with no uncommitted changes:

```sh
pnpm check                   # and the e2e tests: nothing tests the app after this
pnpm release minor --dry-run # shows the version and its changes
pnpm release minor           # or patch, or major: commits and tags, and prints the push command
git push --atomic origin main v0.2.0   # publishes it
```

Before the push, `git tag -d v0.2.0 && git reset --hard HEAD~1` takes the release back. After it, fix a bad release with a new patch. Do not publish an older version again: the newer one may already have changed the data on a device.

The desktop app takes the same version. A build of it by hand writes into `dist/` too, so run `pnpm build` again before you publish the web app from the same folder.

## Host it

The host is Cloudflare Pages, project `money-tale`. A pushed `v*` tag publishes the app: `.github/workflows/deploy.yml` checks that the tag is on `main` and matches `package.json`, builds, and uploads `dist/`. Then it creates the GitHub release of that tag, with its part of `CHANGELOG.md` as the notes. It runs no tests. A push to `main` publishes nothing.

Last, the job `desktop-app` builds the desktop app on a macOS runner and adds three files to the release: `Money-Tale-<version>.dmg` to install by hand, `Money-Tale-<version>.app.tar.gz` as the update, and `latest.json`, which installed apps read from the latest release to find it. Nothing waits for it: when it fails, the web app and the release are out, and "Re-run failed jobs" on the run in GitHub Actions builds it again.

It needs this set up once:

- On GitHub, the Actions secrets `CLOUDFLARE_API_TOKEN` (a token with only the permission Account, Cloudflare Pages, Edit) and `CLOUDFLARE_ACCOUNT_ID`.
- On GitHub, the Actions secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: the key that signs the desktop app's updates, made with `pnpm tauri signer generate`, and its password. Its public half is in `src-tauri/tauri.conf.json`. Keep a copy of the key: installed apps take no update signed with another.
- In the Pages project, automatic production branch deployments turned off, under Settings, Build, Branch control.

Cloudflare may still build previews of other branches by itself, with the variables `NODE_VERSION`, `BUN_VERSION` and, if needed, `PNPM_VERSION` from its dashboard. Keep them in step with `mise.toml` and `package.json`.

Data belongs to the web address. Moving to another address starts empty, so choose a permanent one before real use. Branch previews have their own addresses and so their own, separate data.

`dist/` is a static site. `public/_headers` works on Cloudflare Pages and Netlify. `public/_redirects` is for Netlify: Pages ignores its rule, with a warning in the build log, and sends unknown paths to `index.html` by itself as long as the build has no `404.html`. On other hosts, send unknown paths to `index.html` and do not cache `sw.js`.
