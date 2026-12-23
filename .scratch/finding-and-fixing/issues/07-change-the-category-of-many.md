# 07: Change the category of many

**What to build:** With transactions selected, `prefix e` leads into a form where the user picks a category and changes all of them in one action, with one undo. When some rows cannot take it, nothing changes and the form says why.

Spec: `../spec.md` (The change form; Database functions: Change many, What refuses, Undo; user stories 55, 59, 60, 64).

**Blocked by:** 06 (Select many and delete them)

**Status:** ready-for-agent

- [x] Fifty selected transactions get a category in one action and one undo
- [x] The change is one write under the rules of changing one transaction; a category of the other kind flips the sign
- [x] When any row refuses, nothing is written, and the result gives each refusing row with its reason
- [x] Transfers, fees and debt transactions refuse a category; corrections, refunds and archived categories follow the existing rules
- [x] The form shows one line per reason with its number of rows when the action is pressed, and one button deselects those rows
- [x] Rows that already have the category are not written and do not refuse
- [x] Undo puts back rows and links exactly as they were, rate and sign included, and the selection; it is refused whole when any of the rows has changed or gone since
- [x] Only existing categories can be picked; Esc returns to the list with the selection kept
- [x] The form takes the right pane by the order in the spec, before the details and after the advanced search
- [x] Stories: the change form ready and refused
