import { useState } from 'react'
import { itemPurchasesQuery } from '@/db/prices'
import { useLiveAnswer } from '@/db/use-live-query'
import { purchasesOf, type familyOf } from '../logic/item-family'

/** Undefined until the database has answered for this item. */
export function useFamilyPurchases(family: ReturnType<typeof familyOf>) {
  const itemId = family?.item.id
  const { rows, isCurrent } = useLiveAnswer(
    family && itemPurchasesQuery(family.members.map(({ id }) => id)),
  )
  const [answeredFor, setAnsweredFor] = useState<string>()
  if (isCurrent && answeredFor !== itemId) {
    setAnsweredFor(itemId)
  }
  // When only its children change, the rows of before stay, so that the page keeps the keyboard.
  return family && rows && (isCurrent || answeredFor === itemId)
    ? purchasesOf(rows, family.members)
    : undefined
}
