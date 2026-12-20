# How I record transactions

Based on 2026 entries only (1 January to 16 December). App: MoneyLover. All examples are real entries.

## How to use this document

The old app is not a model for Money Tale. This document shows my habits, not a design to copy.

- Take a pattern from here only when it is still the best way to do the thing.
- Otherwise improve on it. An improvement has to be better in both ways: faster and clearer to use, and structurally sound data (no meaning hidden in free text, no duplicated facts).

## 1. Each entry

| Field | How it is used |
|---|---|
| Date | the day the money moved, `DD/MM/YYYY` |
| Category | what kind of income or expense |
| Amount | negative for money out, positive for money in |
| Currency | `TMT` or `USD` |
| Note | hashtags, quantity and comment |
| Wallet | where the money came from or went to |

The export file is tab-separated, UTF-16 text, with a `.csv` name.

## 2. Wallets

| Wallet | Used for |
|---|---|
| Cash TMT | daily spending, and the hub for most transfers |
| Home Balance | home shopping: groceries, household items, baby things, renovation: a separate cash pot, topped up from Cash TMT as things are bought |
| Cash Box TMT | TMT savings, moved in and out in round sums; no direct spending |
| Cash Box USD | USD savings; ykjam USD salary arrives here |
| Cash USD | USD in hand: loans, repayments to me, sales |
| Halk Bank TMT | ykjam TMT salary, withdrawals and bank fees |
| TT Bank TMT | belentlik salary (early in the year), withdrawals and bank fees |
| Rysgal Bank USD | aba-schedules salary, online subscription payments |

## 3. Note syntax

The usual order is: **hashtags, then quantity, then `;` and a comment or brand**.

```
#home-ag #mandarin x1.02 kg
#home-ag #diapers x2 pack (40item); Sleepy newborn
#home-ag #juice x1 item; Echil
```

- **First tag, place:** `#home-ag` is my home, `#home-dz` is the parents' home (Ashgabat and Dashoguz). Small cash purchases for myself often have no place tag.
- **Item tags:** general first, then specific: `#tomato #cherry`, `#salat #pickled-salat`, `#cheese #labneh-cheese`.
- **Person tags:** `#wife`, `#daughter`, `#father`, `#mother`, `#friends`, `#guests`.
- **Event tags:** `#wife-birthday #year-2026`, `#ramadan-2026`, `#new-year-2026`, `#renovation-2026`, `#trip`.
- **Quantity:** `x<number> <unit>`. Common units are `item`, `kg`, `pack`, `bottle`, `can`, `tetrapack`, `bar`, `bunch`.
- **Money inside a note:** `m` or `man` means manat: `20m delivery`, `150man`.

## 4. Food and daily shopping

| Category | Amount | Wallet | Note |
|---|---|---|---|
| Fruits & Veggies | -2.10 | Cash TMT | `#apple x0.21 kg` |
| Fruits & Veggies | -11.64 | Home Balance | `#home-ag #potato x1.21 kg` |
| Dairy, breakfast, eggs | -20.80 | Home Balance | `#home-ag #milk x1 tetrapack` |
| Meat, Poultry and Fish | -57.84 | Home Balance | `#home-ag #poultry #chicken-breast x0.96 kg` |
| Bread | -9.60 | Home Balance | `#home-ag #bread #toast-bread x1 pack` |
| Water | -18.00 | Home Balance | `#home-ag #water x1 20litr bottle` |
| Other foods, snacks | -30.70 | Home Balance | `#home-ag #can-beans x1 can` |
| Snack & Junk | -5.00 | Cash TMT | `#beverage #pepsi x1 bottle` |
| Takeaway | -14.00 | Cash TMT | `#takeaway x2 Somsa` |
| Restaurants & Cafe | -581.00 | Home Balance | `#home-ag #go-out Golf plaza` |

- One line per product, not one line per shop visit.
- **Guests:** add `#guests` and who came:
  `#home-ag #takeaway #guests Gozel's sister; Kudo Kudo`
- **Takeaway with several dishes:**

```
#home-ag #takeaway #wife Koshi shashlyk
* lawash - x1 - 25 m.
* soup - x1 - 21 m.
```

## 5. Home and household

| Category | What goes in it | Example note |
|---|---|---|
| Cleaning products | soap, detergent, tissue, toothpaste, shampoo | `#home-ag #washing-powder x1 3kg pack; Persil` |
| Others | household goods, dry cleaning | `#home-ag #airfreshener x1 item` |
| Other Expense | services: delivery, tailor | `#delivery #ag-dz Yollo delivery` |
| Repairment | repairs, renovation, master's fee | `#home-ag #electric-grid #master-fee Socket replacement` |
| Furniture | furniture | `#home-ag #furniture #drawers Baby drawers` |
| Appliances | home appliances | `#home-ag #vacuum-cleaner Water vacuum cleaner` |
| Television Bill | TV services | `#home-ag #belet` |
| Water Bill, Electricity Bill | utilities | `#home-ag #electricity-bill 6mkr debt` |

**A large job** is listed line by line in one entry:

```
#home-ag #repairment #heating-system 
* new boiler - 10300 m.
* mounting materials/stuff - 570 m.
* master's fee - 1000 m.
```

**A shop discount** is shared across the items. The amount is what was really paid (-2,147.28), and the note keeps the original price:

```
#home-ag #furniture #kitchen-chairs x4 item
Ak gaya;
Amount - 2400man;
Discount - 10.53%;
```

## 6. Family

| Category | Amount | Note |
|---|---|---|
| Wifey | -399.50 | `#wife #allowance` |
| Wifey | -150.00 | `#wife #flowers` |
| Father | -500.00 | `#father #allowance` |
| Father | -50.00 | `#father #phone-balance` |
| Mother | -2,000.00 | `#mother #gift #new-year-2026 Coat` |
| Sisters | -1,000.00 | `#family #sisters #niece #gifts #tumar` |
| Family & Friends | -294.00 | `#home-dz #groceries` |
| Children & Babies | -300.00 | `#home-ag #baby #baby-food #daughter #baby-porridge x2 pack;` |

**Father's medicine** is one entry with every medicine, its price and count:

```
#father #health #medicine
- Plavix - 136man x1;
- Amlopril - 78man x1;
- Apiksaban - 600man x1;
```

**Health visits** add `#health-check`, and unofficial payments add `#bribe` with who and why:

```
#health #wife #health-check #prenatal #bribe Nurses; For taking on the baby
```

## 7. Personal, transport and bills

| Category | Amount | Note |
|---|---|---|
| Taxi | -55.00 | `20 + 15 + 20` |
| Barbershop | -100.00 | (empty) |
| Phone Bill | -16.00 | `#phone-balance` |
| Internet Bill | -300.00 | `#vpn x2 account` |
| Internet Bill | -360.00 | `#subscriptions #claude-code ClaudeCode Pro; $20; $1=18man` |
| Clothing | -600.00 | `#jeans x1 pair` |
| Deodorant & Perfume | -115.00 | `#perfume x1 shaik` |
| Others (Personal Care) | -21.00 | `#razors x1 item` |
| Pharmacy | -31.00 | `#home-ag #medicine #syrup Syrup for coughing` |
| Documentation | -7.00 | `#documentation #document-copy Document stuff` |
| Friends | -19.50 | `#friends x1 chocolate; x1 gazoz` |

**Taxi** is usually one entry per day, with each ride added up in the note. Trips between cities use tags instead: `#trip #dz-ag`.

**Tickets** record the direction, count, and travel date and time:

```
#trip #airplane #ticket #dz-ag x2 ticket; Dz-Ag; 2026-12-09 11:45
```

A refund is **Other Income** with the same tags plus `#refund`.

## 8. Gifts, weddings and charity

| Category | Amount | Note |
|---|---|---|
| Marriage | -100.00 | `#marriage #gifts 100man; Work; Shamyrat aga's daughter’s wedding` |
| Charity | -4,000.00 | `#charity #kurban-bayram-2026` |
| Charity | -5.00 | (empty) |
| Birthdays | -50.00 | (empty) |
| Other gifts & donations | -900.00 | `#gifts #new-apartment Babajan’s new appartment gift; $50; Exchange rate $1=18man` |
| Gifts (received) | +1,000.00 | `#gift #new-apartment Annaw dayzam` |

## 9. Income

| Category | Amount | Wallet | Note |
|---|---|---|---|
| Salary | +10,000 | Cash TMT | `#salary #belentlik For 2026-october` |
| Salary | +8,000 | Cash TMT | `#salary #ynamdar For 2026-november` |
| Salary | +3,510 | Halk Bank TMT | `#salary #ykjam` |
| Salary | +12,000 USD | Cash Box USD | `#salary #ykjam; For 6month; June-July-August-September-October-November (last extended contract)` |
| Salary | +4,985 USD | Rysgal Bank USD | `#salary #bonus #aba-schedules For February-2026` |
| Collect Interest | +1,446 | Cash TMT | `#lms #edu-bilimnokady #autumn-2026 For 2026-autumn` |
| Collect Interest | +4 | Cash TMT | `#lms #rounding Rounding` |
| Collect Interest | +51.57 | Home Balance | `#home-ag #cashback` |
| Project | +36,300 | Cash TMT | `#project #axis-project $2000; Exchange rate $1=18.15man;` |
| Selling | +650 USD | Cash USD | `Sold MacBook Pro M1` |

- **Salary:** `#salary #<employer> For <period>`. The period is often earlier than the payment date.
- **LMS fees:** `#lms #edu-<client> #<season>-<year> For <year>-<season>`, one entry per client per season.
- **Wifey income** is money from my wife, with the note `#wife` or empty.

## 10. Loans and debts

| Category | Amount | Note |
|---|---|---|
| Loan (I lend) | -10,000 | (empty, on purpose) |
| Debt Collection (paid back to me) | +9,950 | `Payment received from Babajan` |
| Repayment (I pay back) | -1,000 | `Debt paid to Mother in Law` |

## 11. Transfers between my wallets

Every transfer has **two entries**: one out and one in.

| Category | Amount | Wallet | Note |
|---|---|---|---|
| Outgoing transfer | -520 | Cash TMT | `Send to Home Balance` |
| Incoming transfer | +520 | Home Balance | `Received from Cash TMT` |

**Currency exchange** adds the rate to both notes:

| Category | Amount | Wallet | Note |
|---|---|---|---|
| Outgoing transfer | -20 USD | Rysgal Bank USD | `Send to Cash TMT; Exchange rate $1=18man` |
| Incoming transfer | +360 TMT | Cash TMT | `Received from Rysgal Bank USD; Exchange rate $1=18man` |

**An online subscription** paid by card therefore makes three entries: the two above, then `Internet Bill -360` from Cash TMT.

**A bank withdrawal** is a transfer to Cash TMT, plus a **Commission** entry on the bank wallet when there is a fee. Commission notes are usually empty.

## 12. Corrections

| Entry | When |
|---|---|
| `Adjust Balance` (in a transfer category) | the app's balance differs from the real money; usually under 1 TMT |
| Mistake expense | cash I lost track of, or wrong change, for example `Wrong amount of change was given to me`; often empty |
| Mistake income | unexplained extra money |

## 13. Variations to know about

These appear in 2026 entries and matter when searching or filtering:

- `#master-fee` (preferred) and `#masters-fee`
- `#repair-materials` and `#repairment-materials`
- `tetrapack` and `tetrepack`
- `#beaf` is used for beef
- `For 2026-january` (belentlik, ynamdar) and `For February-2026` (aba-schedules)
- `m` and `man` for manat
- list bullets are `*` or `-`
