import type { Purchase } from './purchase'

interface Item {
  id: string
  name: string
  parentId: string | null
}

/** An item with its children. A parent has no parent itself. */
export function familyOf(items: Item[], id: string | undefined) {
  const item = items.find((one) => one.id === id)
  return (
    item && {
      item,
      parentName: items.find((one) => one.id === item.parentId)?.name,
      members: [item, ...items.filter(({ parentId }) => parentId === item.id)],
    }
  )
}

/** The purchases of these items. Those of several items say which one each is. */
export function purchasesOf(purchases: Purchase[], members: Item[]): Purchase[] {
  const names = new Map(members.map(({ id, name }) => [id, name]))
  return purchases
    .filter(({ itemId }) => names.has(itemId))
    .map((purchase) =>
      members.length > 1 ? { ...purchase, itemName: names.get(purchase.itemId) } : purchase,
    )
}
