# 20: The change form and the search chips write a shared category name as a path

**Type:** task

**Category:** enhancement

**Status:** needs-triage

**Blocked by:** None

Split from GitHub #33 on 2026-12-26.

**What happens:** With #33 a category whose name others share is typed as a path in the quick line, a cell of the grid and the details: `/Food/Other`, `/expense/Other`. The form that changes many transactions and the chips of a search still tell them apart in their older words, "Other (Food, expense)" and "Other (expense)". The app has two ways to write the same thing.

**What the code does today**

- The paths are from `withPaths` in `src/features/transactions/logic/told-apart.ts`. They count only active categories, and no built-in one.
- The older words are from `toldApart` in the same file, used by `pickableNames` (`logic/many-fields.ts`) and `valueName` (`logic/filters.ts`). It also counts archived categories for a search, and writes "Debt (built in)" for a built-in category that one of the user shares its name with.

**Wanted**

- The change form offers and reads the paths, and the chips of a search show them.

**Open**

- What a chip shows for an archived category of a shared name, which has no path today.
- What stands for "(built in)".
