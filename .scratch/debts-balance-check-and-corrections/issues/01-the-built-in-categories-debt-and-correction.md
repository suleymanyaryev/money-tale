# 01: The built-in categories Debt and Correction

**What to build:** Debt and Correction exist in every database, new and old, as **Built-in categories** the user can see and cannot break. Nothing can be put in them yet: `/debt` reads as a category that later tickets give its meaning, and `/correction` is refused with a hint.

Spec: `../spec.md` (Tables; Database functions: categories; The quick-line reader: `/correction`; Suggestions; The Categories page; Settled with variant B, 10 for the icons; user stories 22 and 109 to 113).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] One new migration inserts `debt` (Debt) and `correction` (Correction) with an empty kind, the handshake and coins icons and a colour from the app's set; it runs on an empty database and on one at the previous version, and changes no stored transaction
- [x] The shared list of built-in categories holds all four
- [x] Save, move, merge, archive and delete are refused for both ids
- [x] A user category is refused the names Debt and Correction, without regard to capitals; a database that already has one keeps it, and the built-in one wins where a name is looked up
- [x] The "Built in" group of the Categories page shows four rows, each with its icon and one line saying what makes it; neither new one is offered as a parent or as a side of a merge
- [x] The category suggestions never offer Correction
- [x] `/correction` on a quick line is unreadable, with a hint to count the wallet on the Wallets page
- [x] Until ticket 02, `/debt` on a line is refused with a reason and nothing is saved in Debt; the ordinary add and change refuse `debt` and `correction` as a category
- [x] The released list in the schema test is unchanged
- [x] Story: the "Built in" group with four rows
