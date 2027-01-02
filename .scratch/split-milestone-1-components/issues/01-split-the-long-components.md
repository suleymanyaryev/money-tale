# 01: Split the long components of milestone 1

**What to build:** The long components from milestone 1 are split into smaller, well-named ones where that reads better, as ticket 09 of `../../wallets-currencies-and-rates/` did for milestone 2. Nothing changes for the user.

Decided by the user on 2026-12-21. Rules: the code rule about small components in `AGENTS.md`, and `docs/architecture.md`.

**Blocked by:** the branch `feat/m2-wallets-currencies-and-rates` being merged into `main`. Build this on a branch of its own.

**Status:** resolved

- [x] `src/features/settings/pages/settings-page.tsx`: the theme choices, now written inline, are their own component. The "Your data" group is looked at too
- [ ] `src/shared/commands/command-palette.tsx` and `src/app/app-shell.tsx` are read and split only where it reads better. They were named for their length alone
- [ ] The expectations of the existing tests and stories are unchanged
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes

## Answer

Closed on 2027-01-02 as overtaken: later work did it, and no branch was built for this ticket.

- The theme choices are `ThemeSettings` in `src/features/theme` (commit `33df7c05`), and "Your data" is `BackupSettings` in `src/features/backup`. `settings-page.tsx` is 57 lines and only mounts the groups.
- `command-palette.tsx` is 122 lines and `app-shell.tsx` 133. They were named for their length alone, and neither was read again for a split, so that box stays unticked.
- The last two boxes were for a branch of this ticket, which never existed.
