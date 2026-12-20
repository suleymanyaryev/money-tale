# 09: Split the long components and always use braces

**What to build:** The components of this milestone are split into smaller, well-named ones, so that each reads easily and holds only its own state. Every block has braces, and ESLint checks it. Nothing changes for the user.

Spec: `../spec.md`. Decided by the user on 2026-12-20, from their review of tickets 01 to 08.

**Blocked by:** 08 (Use react-hook-form for the wallet and rate forms)

**Status:** ready-for-agent

Components, each in its own file in the feature's `components`:

- [ ] `rate-card.tsx`: the form and the list of all rates are their own components. The form's state lives in the form, which is there only while it is open, so Cancel needs no reset
- [ ] `wallet-list.tsx`: one wallet in the list is its own component. The list keeps the arrow keys
- [ ] `wallets-page.tsx`: the empty state, the message about missing rates and the archived section are their own components. There is no loading component, since the data is local
- [ ] The other components this milestone added or changed (`git diff 88545f9`) are checked for the same: a long conditional block, a repeated item written inline, or state that only one part uses. `wallet-pane.tsx` is the first to look at. Split where it reads better, and leave short ones alone
- [ ] Stories and tests stay beside what they cover. No new component gets a story only because it is new

Other:

- [ ] `src/shared/date/today.ts` is two files: the pure calendar date, and the hook. Other files of this milestone that mix a hook with a pure function are split the same way
- [ ] ESLint's `curly` rule is on for every block ("all"), placed after the Prettier config, which turns it off. The existing places are fixed, in a commit of their own
- [ ] `docs/architecture.md` names the files that exist now
- [ ] The expectations of the existing tests and stories are unchanged
- [ ] `pnpm check` passes, and `pnpm build && pnpm e2e` passes

Stay as they are, decided by the user: `useSaveMainCurrency`, the `chosen-wallet` store, and `src/shared` grouped by topic.
