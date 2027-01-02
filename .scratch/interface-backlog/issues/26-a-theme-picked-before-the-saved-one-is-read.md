# 26: A theme picked before the saved one is read

**Type:** task

**Category:** bug

**Status:** parked

Parked on 2027-01-02, in GitHub #131: only tests have hit it, twice. Back when `e2e/profiles.test.ts` or `e2e/app-shell.test.ts` is flaky on the theme again.

**Blocked by:** None

Found by the retro of `.scratch/code-consistency-p3/spec.md` on 2026-12-29. `e2e/profiles.test.ts`, "stays in a profile over a refresh, and asks which one in a new tab", failed once in Chrome: the new tab had no `data-theme`, where it should be dark. It passed in every run after that. The cause below was read from the code and not reproduced.

**What may happen**

Settings shows the theme's radios before the saved theme has been read. When Dark is picked in that moment:

- The first answer of the database is still the old theme, and `useApplyTheme` puts it back on the page and in `localStorage`.
- `useThemeChoice` takes that answer for the end of the save, so `aria-busy` goes to false while the save still runs. A page left then may lose the choice.

The test picks Dark right after it opens Settings and waits for `aria-busy`, so it can hit both.

**First step**

Reproduce it with a test that holds the first answer of the query, picks Dark, then lets the old theme arrive. If it does not go wrong, look for another cause of the failed run.

## Comments

Seen again on 2026-12-29, in the retro of code consistency, piece 4: `e2e/app-shell.test.ts`, "opens and saves with no connection", failed 1 of 5 repeats in WebKit, with Chrome running beside it. The test clicked Dark right after Settings opened, and Playwright reported "Clicking the checkbox did not change its state": the choice was put back at once. That fits the cause above, but it is still not reproduced on purpose. The test is left as it is, so that it does not hide the fault.
