# Kinds of labels: tags, places, people, events

Type: grilling
Status: resolved

## Question

The old notes use hashtags for at least five different things: place (`#home-ag`, `#home-dz`), person (`#wife`, `#father`, `#guests`), event (`#ramadan-2026`, `#renovation-2026`, `#trip`), item from general to specific (`#tomato #cherry`), and source (`#salary #ykjam`).

- Are these all plain tags, or do some become their own thing (person, place, product)? Events as a feature are a later version: do event hashtags stay plain tags until then?
- Do tags have a parent (`#cheese` > `#labneh-cheese`) or is order in the note enough?
- How are spelling variants avoided and fixed (`#master-fee` / `#masters-fee`, `#beaf`): autocomplete, rename, merge?
- Categories such as `Family > Father` repeat what `#father` says. Which one carries the meaning?

## Answer

Resolved with the user on 2026-12-19. Terms are in `GLOSSARY.md`.

Every kind of information has its own field on a transaction. The note is free text only and never carries structure.

| Field | Per transaction | Replaces in the old notes |
|---|---|---|
| Category | exactly one | the category; says only what kind of spending or income it is |
| Item | at most one | `#potato`, `#milk`, `#poultry #chicken-breast` |
| Person | any number | `#wife`, `#father`, `#guests`; also `#ykjam`, `#belentlik`, `#edu-bilimnokady` |
| Event | at most one | `#ramadan-2026`, `#renovation-2026`, `#trip` |
| Tag | any number | what no other field says: `home-ag`, `refund`, `allowance`, `bribe`, `cashback`, `health-check` |
| Shop | one per receipt | the free text after `;` such as `Ak gaya` |
| Note | free text | comments and itemised lists |

Rules:

- **Item** is a separate list from categories. The category list stays short; the item list grows as the user types. An item may have one optional parent item, one level only (Cheese > Labneh cheese). The user types the specific item and reports can group by the parent. How an item relates to an exact product and a brand is for "Products, quantity and price history".
- **Person** is one list shared by "for whom" on an expense, "from whom" on an income, and debts. An entry may be a single person, a group (Guests, Friends, Sisters) or an organisation (an employer or client).
- No category is named after a person. Father's medicine is category Pharmacy, person Father. The categories Father, Mother, Wifey and Sisters go away; the new list is for "Categories".
- **Event** moves partly into version 1: a list of events (name, optional start and end date), one optional event per transaction, and filtering by event. Event budgets and an event page with totals stay in a later version.
- **Home** (`home-ag`, `home-dz`) is a plain tag, typed once for a whole receipt and applied to every line.
- **Tags** are flat, with no parent. A tag never repeats the category, item, person, event or shop, so `#salary` under Salary and `#takeaway` under Takeaway are dropped.
- Item, person, event, tag and shop are all picked through autocomplete. A new one is created only by an explicit confirm. Each kind can be renamed and merged; a merge moves every transaction to the kept one.
- Separate fields moved through with the keyboard are the base way of entering. The one-line form is a shorthand over those fields with its own syntax, in the way the CSS `border` property is a shorthand for the separate border properties. Its grammar is for "One-line entry syntax".
- Pulling items, people and events out of old MoneyLover notes belongs to the import, which stays the last thing in version 1.
