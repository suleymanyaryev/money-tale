# 03: Keep my own rates in Settings

**What to build:** Settings has a Rates section with a card per currency. A card says what one unit is worth today, since when, and what it changes to next. I add a **Rate** with a start date, also one that starts later, and unfold the list of all rates of that currency. Once a rate is saved, the main currency is locked and Settings says why.

Spec: `../spec.md` (Screens, Database functions, Today). The look is the rates of variant C on the prototype branch.

**Blocked by:** 02 (Add and edit wallets, and see their balances)

**Status:** ready-for-agent

- [ ] Every currency that has a rate or is used by a wallet has a card. The others are buttons that open one
- [ ] The main currency has no card, and a rate for it is refused in the database code too
- [ ] The start date is today already, by the device's calendar and not UTC
- [ ] A currency with no rate valid today says so and shows its fields open, also when a later rate exists
- [ ] A rate with a later start date is shown as the next one and is valid from that date, not before
- [ ] Saving a rate for a date that already has one replaces it, and one row is left
- [ ] Zero, a negative number and text are refused with a reason
- [ ] The main currency cannot be changed while a rate is saved. Settings says to delete the rates first, and the database code refuses it too
- [ ] "Today" is passed into the queries and functions, never read inside them
- [ ] Tests on real SQLite cover the rate valid on a date: before the first, the day before a start, on the start, between two, and with only a later one
- [ ] The rate card has stories: current, current with a next one, only a later one, none
- [ ] The section works by keyboard, is readable at phone width and right in light and dark
- [ ] `pnpm check` passes

Deleting a rate comes with ticket 06.
