# 07: The hosted app

**What to build:** the app lives at one permanent address on Cloudflare Pages, `money-tale.pages.dev` if it is free. Every push to `main` is built and published by the host's Git integration. The user installs it from there on the laptop, and updates arrive there behind the update prompt.

Creating the project is done by the user, in the Cloudflare dashboard. The agent's part is the walkthrough (the `wizard` skill), any fix the first build needs, and the README.

Spec: `../spec.md` (Hosting; Testing Decisions, "Hands-on"; user stories 44 to 47).

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

- [x] A walkthrough takes the user through the Pages project: its name, the repo, production branch `main`, build command `pnpm build`, output folder `dist`, and the Node version of `mise.toml`
- [x] No workflow file is added to the repo
- [ ] The first build passes on the host, and a deep link such as `/settings` opens after a reload
- [ ] **By the user:** the app is installed from the address on the laptop
- [ ] **By the user:** with the network off, the installed app opens and a transaction can be entered
- [ ] **By the user:** after a small change is pushed to `main`, the update prompt shows and the new version loads
- [ ] The address is written into `README.md`, with the note that branch previews have their own, separate data
- [ ] No real data is entered before these boxes are ticked
