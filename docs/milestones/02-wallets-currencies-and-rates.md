# 2. Wallets, currencies and rates

**Goal:** see what I have, in each wallet and in total.

## Stories

- I choose the **Main currency** when I first start the app.
- I can add a wallet with a name, a currency and an opening balance.
- I can see each wallet's balance and the total of all wallets in the main currency.
- I can order the wallets in the list.
- I can archive a wallet I no longer use and bring it back later.
- I can keep my own **Rate** for each other currency, each with a start date.

## Rules

[Wallets](../planning/feature-scope.md#wallets), [Currencies and rates](../planning/feature-scope.md#currencies-and-rates), [Settings](../planning/feature-scope.md#settings).

## Not included

- Transactions. Until milestone 4 a wallet's balance is its opening balance
- Paying in another currency, the original amount and changing the rate on one transaction (milestone 8)
- Transfers (milestone 8)
- The totals "owed to you" and "owed by you" beside the wallets (milestone 9)
- Wallet kinds and fetched rates (later versions)

## Done when

- [x] The first start asks for the main currency before anything else
- [x] Wallets in the main currency and in another currency show correct balances and a correct total
- [x] The total uses the rate valid today
- [x] A rate with a later start date takes over on that date and not before
- [x] A wallet with a balance other than zero cannot be archived
- [x] The order of the wallets survives a restart

## Tables released

| Table | Columns |
|---|---|
| `wallets` | `name`, `currency`, `opening_balance`, `position`, `archived`, `created_at`, `updated_at` |
| `rates` | `currency`, `rate`, `start_date`, `created_at`, `updated_at` |
| `data_settings` | `value` (key `main_currency`) |
