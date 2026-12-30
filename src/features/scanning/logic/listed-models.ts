/** The entries with an id in a reply of `/models`. None when it is no list. */
export function listedModels<T extends object>(reply: unknown) {
  const list = (reply as { data?: unknown } | null | undefined)?.data
  return Array.isArray(list)
    ? (list as (T & { id?: unknown })[]).filter(
        (model): model is T & { id: string } => typeof model?.id === 'string',
      )
    : []
}
