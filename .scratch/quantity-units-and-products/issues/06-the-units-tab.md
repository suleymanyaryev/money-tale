# 06: The Units tab

**What to build:** The Lists page gets a fifth tab, Units, made like the Tags tab. It lists the six measures first, marked "Built in", and then the counted units, each with the number of times it is used. A counted unit can be renamed, merged into another counted unit, and deleted when nothing uses it, with Undo. A measure offers nothing.

Spec: `../spec.md` (Database functions: Units; The Units tab; Keys and commands; user stories 92 to 100).

**Blocked by:** 02

**Status:** resolved

- [x] The Units tab is on the Lists page with its own key in the page's commands
- [x] Each unit shows its number of uses: a transaction's unit, a transaction's size unit, a product's usual unit and a product's usual size unit (the last two count once ticket 07 adds products; the query is written against the columns that exist)
- [x] Renaming a counted unit changes it on every transaction; a name that exists, without regard to capitals, or a name of two words is refused
- [x] Merging a counted unit into another rewrites every use to the kept unit and removes the merged one; Undo puts every use back
- [x] Deleting a counted unit is refused while any use exists, with the reason; a delete can be undone
- [x] Rename, merge and delete of a measure are refused by the database, and a merge into a measure is refused too (a done-when line)
- [x] A measure's pane shows the name read-only, says it is built in, and offers no action; a measure cannot be picked as either side of a merge
- [x] The tab works by keyboard and at phone width like the Tags tab
- [x] The Units pane has stories for a measure and for a counted unit

## Comments

- The key of the tab is prefix `n`, because `u` is Undo and `t`, `i` and `s` open other pages. `n` starts a new wallet, category or transaction elsewhere, and nothing is made on the Lists page.
- The measures are in the order of their names, as the counted units are.
- The pane also shows the latest transactions, as the Tags tab does: those that count in the unit and those with a size in it.
- A transaction with the same unit as its unit and as its size counts as two uses, as the spec counts them.
- An underscore is allowed in a unit name, as the database already allows it, so the form checks a unit's name by a rule of its own.
- The uses by a product come with ticket 07: `uses` in `src/db/units.ts` lists the columns.
