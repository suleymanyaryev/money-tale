import { column, Schema, Table } from '@powersync/web'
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
const local = <T extends ConstructorParameters<typeof Table>[0]>(viewName: string, columns: T) =>
  new Table(columns, { localOnly: true, viewName })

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
   * `kind` is expense or income. `parent_id` is empty on a top-level category. `color` is filled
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
    kind: 'expense' | 'income'
    parent_id: string | null
    icon: CategoryIconName
    color: CategoryColor | null
    archived: number
    created_at: string
    updated_at: string
  }
}
