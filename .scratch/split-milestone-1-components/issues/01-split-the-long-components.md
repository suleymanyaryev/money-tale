# 01: Split the long components of milestone 1

**What to build:** The long components from milestone 1 are split into smaller, well-named ones where that reads better, as ticket 09 of `../../wallets-currencies-and-rates/` did for milestone 2. Nothing changes for the user.

Decided by the user on 2026-12-21. Rules: the code rule about small components in `AGENTS.md`, and `docs/architecture.md`.

**Blocked by:** the branch `feat/m2-wallets-currencies-and-rates` being merged into `main`. Build this on a branch of its own.

**Status:** ready-for-agent

- [ ] `src/features/settings/pages/settings-page.tsx`: the theme choices, now written inline, are their own component. The "Your data" group is looked at too
- [ ] `src/shared/commands/command-palette.tsx` and `src/app/app-shell.tsx` are read and split only where it reads better. They were named for their length alone
- [ ] The expectations of the existing tests and stories are unchanged
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes
