import { column, Schema, Table } from '@powersync/web'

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
}
