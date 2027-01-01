import { refusalOf } from './refusal-of'

/** What was made, or why it was not. */
export type CreatedOrRefused<Row = { id: string }> = Row | { refusal: string }

/** For a name made while typing, which goes on with the new row. */
export async function createdOrRefused<Row>(
  add: () => Promise<Row>,
  fallback: string,
): Promise<CreatedOrRefused<Row>> {
  let created: Row
  const refusal = await refusalOf(async () => {
    created = await add()
  }, fallback)
  return refusal === undefined ? created! : { refusal }
}
