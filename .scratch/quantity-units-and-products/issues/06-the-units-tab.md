# 06: The Units tab

**What to build:** The Lists page gets a fifth tab, Units, made like the Tags tab. It lists the six measures first, marked "Built in", and then the counted units, each with the number of times it is used. A counted unit can be renamed, merged into another counted unit, and deleted when nothing uses it, with Undo. A measure offers nothing.

Spec: `../spec.md` (Database functions: Units; The Units tab; Keys and commands; user stories 92 to 100).

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The Units tab is on the Lists page with its own key in the page's commands
- [ ] Each unit shows its number of uses: a transaction's unit, a transaction's size unit, a product's usual unit and a product's usual size unit (the last two count once ticket 07 adds products; the query is written against the columns that exist)
- [ ] Renaming a counted unit changes it on every transaction; a name that exists, without regard to capitals, or a name of two words is refused
- [ ] Merging a counted unit into another rewrites every use to the kept unit and removes the merged one; Undo puts every use back
- [ ] Deleting a counted unit is refused while any use exists, with the reason; a delete can be undone
- [ ] Rename, merge and delete of a measure are refused by the database, and a merge into a measure is refused too (a done-when line)
- [ ] A measure's pane shows the name read-only, says it is built in, and offers no action; a measure cannot be picked as either side of a merge
- [ ] The tab works by keyboard and at phone width like the Tags tab
- [ ] The Units pane has stories for a measure and for a counted unit
