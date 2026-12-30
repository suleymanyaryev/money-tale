import { column, Schema, Table, type TableOptions } from '@powersync/web'
import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import type { CurrencyCode } from '@/shared/money/currencies'

/**
 * Every table is local-only and stored under a `local_` name, while queries use the plain view name.
 *
 * When sync arrives, add a separate synced table and copy the rows across in one transaction.
 * Never rename or remove a table here, and never drop its `localOnly` flag: PowerSync then deletes
 * the table together with its data. Adding columns and tables is safe.
 * https://docs.powersync.com/client-sdks/advanced/local-only-usage
 */
const local = <T extends ConstructorParameters<typeof Table>[0]>(
  viewName: string,
  columns: T,
  indexes?: TableOptions['indexes'],
) => new Table(columns, { localOnly: true, viewName, indexes })

export const appSchema = new Schema({
  /** Facts about this database, such as its version. The id is the key. */
  local_app_meta: local('app_meta', { value: column.text }),
  /** The user's preferences. The id is the key. */
  local_settings: local('settings', { value: column.text }),
  /** Settings that belong to the money data and travel with a backup, such as the main currency. The id is the key. */
  local_data_settings: local('data_settings', { value: column.text }),
  /** Money is whole minor units. Times are ISO text. `archived` is 1 or 0. */
  local_wallets: local('wallets', {
    name: column.text,
    currency: column.text,
    opening_balance: column.integer,
    position: column.integer,
    archived: column.integer,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** `rate` is main currency per one unit of `currency`, the only real number. `start_date` is a calendar day. */
  local_rates: local('rates', {
    currency: column.text,
    rate: column.real,
    start_date: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /**
   * `kind` is expense or income, and empty for the built-in Transfer, Debt and Correction. `parent_id` is empty on a top-level category. `color` is filled
   * on top-level categories only; a child is shown in its parent's colour.
   */
  local_categories: local('categories', {
    name: column.text,
    kind: column.text,
    parent_id: column.text,
    icon: column.text,
    color: column.text,
    archived: column.integer,
    created_at: column.text,
    updated_at: column.text,
  }),
  /**
   * `amount` is signed whole minor units of the wallet's currency: plus for an income category,
   * minus for an expense one or none. `rate` is the main currency per one unit of that currency,
   * copied when the line was saved, `1` in the main currency. `date` is a calendar day.
   * `rate_typed` is 1 when the user typed `rate`, and 0 or empty when it came from the rate list.
   * `position` is the line's place in its receipt. Both it and `receipt_id` are empty outside one.
   * `price_before_discount` has the sign of `amount` and is further from zero.
   * `original_amount` has it too, and is minor units of `original_currency`. Both are filled or empty.
   * `quantity` and `size_quantity` are whole thousandths. A size is what is inside one counted unit.
   * `period_start` and `period_end` are months as `2026-10`: both or neither, and equal for one month.
   * `transfer_id` is shared by the rows of one transfer. No table is behind it.
   * `printed_text` is what the paper prints for the line, only when a scan read it.
   */
  local_transactions: local(
    'transactions',
    {
      date: column.text,
      wallet_id: column.text,
      amount: column.integer,
      rate: column.real,
      category_id: column.text,
      item_id: column.text,
      product_id: column.text,
      note: column.text,
      to_finish: column.integer,
      created_at: column.text,
      updated_at: column.text,
      event_id: column.text,
      shop_id: column.text,
      receipt_id: column.text,
      position: column.integer,
      price_before_discount: column.integer,
      quantity: column.integer,
      unit_id: column.text,
      size_quantity: column.integer,
      size_unit_id: column.text,
      period_start: column.text,
      period_end: column.text,
      original_amount: column.integer,
      original_currency: column.text,
      transfer_id: column.text,
      rate_typed: column.integer,
      printed_text: column.text,
    },
    {
      date: ['date'],
      wallet_id: ['wallet_id'],
      category_id: ['category_id'],
      item_id: ['item_id'],
      product_id: ['product_id'],
      event_id: ['event_id'],
      shop_id: ['shop_id'],
      receipt_id: ['receipt_id'],
      transfer_id: ['transfer_id'],
    },
  ),
  /** `parent_id` is empty on a top-level item. An item has one parent at most, one level deep. */
  local_items: local('items', {
    name: column.text,
    parent_id: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** An exact thing under one item. Its unit and size are what the next entry starts from. */
  local_products: local(
    'products',
    {
      name: column.text,
      item_id: column.text,
      unit_id: column.text,
      size_quantity: column.integer,
      size_unit_id: column.text,
      created_at: column.text,
      updated_at: column.text,
    },
    { item_id: ['item_id'] },
  ),
  /** The six built-in measures, whose id is their name, and the counted units the user made. */
  local_units: local('units', {
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** A person, a group such as Guests, or an organisation. */
  local_people: local('people', {
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** One row per transaction and person, with its own id so that sync keeps each link apart (ADR 0003). */
  local_transaction_people: local(
    'transaction_people',
    { transaction_id: column.text, person_id: column.text },
    { transaction_id: ['transaction_id'], person_id: ['person_id'] },
  ),
  /** `start_date` and `end_date` are calendar days, each empty on its own. */
  local_events: local('events', {
    name: column.text,
    start_date: column.text,
    end_date: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** A name only. */
  local_shops: local('shops', {
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** A flat label for what no other field says, such as `home-ag`. */
  local_tags: local('tags', {
    name: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** One row per transaction and tag, with its own id so that sync keeps each link apart (ADR 0003). */
  local_transaction_tags: local(
    'transaction_tags',
    { transaction_id: column.text, tag_id: column.text },
    { transaction_id: ['transaction_id'], tag_id: ['tag_id'] },
  ),
  /**
   * What the lines of a receipt share. A row exists only while the receipt has lines.
   * `printed_total` is minor units of the header wallet's currency.
   */
  local_receipts: local('receipts', {
    date: column.text,
    wallet_id: column.text,
    shop_id: column.text,
    event_id: column.text,
    printed_total: column.integer,
    note: column.text,
    created_at: column.text,
    updated_at: column.text,
  }),
  /** One row per receipt and person, with its own id so that sync keeps each link apart (ADR 0003). */
  local_receipt_people: local(
    'receipt_people',
    { receipt_id: column.text, person_id: column.text },
    { receipt_id: ['receipt_id'], person_id: ['person_id'] },
  ),
  /** One row per receipt and tag, with its own id so that sync keeps each link apart (ADR 0003). */
  local_receipt_tags: local(
    'receipt_tags',
    { receipt_id: column.text, tag_id: column.text },
    { receipt_id: ['receipt_id'], tag_id: ['tag_id'] },
  ),
})

interface KeyValueRow {
  id: string
  value: string
}

/** Table types for Kysely, by view name. */
export interface Database {
  app_meta: KeyValueRow
  settings: KeyValueRow
  data_settings: KeyValueRow
  wallets: {
    id: string
    name: string
    currency: CurrencyCode
    opening_balance: number
    position: number
    archived: number
    created_at: string
    updated_at: string
  }
  rates: {
    id: string
    currency: CurrencyCode
    rate: number
    start_date: string
    created_at: string
    updated_at: string
  }
  categories: {
    id: string
    name: string
    /** Null only for the built-in Transfer, Debt and Correction. */
    kind: 'expense' | 'income' | null
    parent_id: string | null
    icon: CategoryIconName
    color: CategoryColor | null
    archived: number
    created_at: string
    updated_at: string
  }
  transactions: {
    id: string
    date: string
    wallet_id: string
    amount: number
    rate: number
    category_id: string | null
    item_id: string | null
    /** Always a product of the item. */
    product_id: string | null
    note: string
    to_finish: number
    created_at: string
    updated_at: string
    event_id: string | null
    shop_id: string | null
    receipt_id: string | null
    position: number | null
    price_before_discount: number | null
    quantity: number | null
    unit_id: string | null
    size_quantity: number | null
    size_unit_id: string | null
    period_start: string | null
    period_end: string | null
    original_amount: number | null
    original_currency: CurrencyCode | null
    transfer_id: string | null
    rate_typed: number | null
    printed_text: string | null
  }
  items: {
    id: string
    name: string
    parent_id: string | null
    created_at: string
    updated_at: string
  }
  products: {
    id: string
    name: string
    item_id: string
    unit_id: string | null
    size_quantity: number | null
    size_unit_id: string | null
    created_at: string
    updated_at: string
  }
  units: {
    id: string
    name: string
    created_at: string
    updated_at: string
  }
  people: {
    id: string
    name: string
    created_at: string
    updated_at: string
  }
  transaction_people: {
    id: string
    transaction_id: string
    person_id: string
  }
  events: {
    id: string
    name: string
    start_date: string | null
    end_date: string | null
    created_at: string
    updated_at: string
  }
  shops: {
    id: string
    name: string
    created_at: string
    updated_at: string
  }
  tags: {
    id: string
    name: string
    created_at: string
    updated_at: string
  }
  transaction_tags: {
    id: string
    transaction_id: string
    tag_id: string
  }
  receipts: {
    id: string
    date: string
    wallet_id: string
    shop_id: string | null
    event_id: string | null
    printed_total: number | null
    note: string | null
    created_at: string
    updated_at: string
  }
  receipt_people: {
    id: string
    receipt_id: string
    person_id: string
  }
  receipt_tags: {
    id: string
    receipt_id: string
    tag_id: string
  }
}
