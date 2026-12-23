import { describe, expect, it } from 'vitest'
import { pickableNames, readManyChange, type ManyField, type ManyLists } from './many-fields'

const lists: ManyLists = {
  category: [
    { id: 'food', name: 'Food', archived: 0 },
    { id: 'gym', name: 'Gym', archived: 1 },
    { id: 'transfer', name: 'Transfer', archived: 0 },
    { id: 'debt', name: 'Debt', archived: 0 },
    { id: 'correction', name: 'Correction', archived: 0 },
  ],
  wallet: [
    { id: 'cash', name: 'Cash', archived: 0 },
    { id: 'old', name: 'Old card', archived: 1 },
  ],
  item: [{ id: 'tea', name: 'Tea' }],
  person: [{ id: 'son', name: 'Son' }],
  tag: [{ id: 'home', name: 'home-ag' }],
  event: [{ id: 'trip', name: 'Trip to Mary' }],
  shop: [{ id: 'bazaar', name: 'Bazaar' }],
}

describe('reading the change of many', () => {
  it.each<[ManyField, string, object]>([
    ['category', 'food', { categoryId: 'food' }],
    ['wallet', 'Cash', { walletId: 'cash' }],
    ['item', ' tea ', { itemId: 'tea' }],
    ['date', '2026-12-03', { date: '2026-12-03' }],
    ['event', 'trip to mary', { eventId: 'trip' }],
    ['shop', 'bazaar', { shopId: 'bazaar' }],
    ['period', '2026-10', { periodStart: '2026-10', periodEnd: '2026-10' }],
    ['period', '2026-06..2026-11', { periodStart: '2026-06', periodEnd: '2026-11' }],
    ['note', ' for guests ', { note: 'for guests' }],
    ['finish', 'yes', { toFinish: true }],
    ['finish', 'no', { toFinish: false }],
    ['add tag', 'home-ag', { addTagId: 'home' }],
    ['remove tag', 'home-ag', { removeTagId: 'home' }],
    ['add person', 'son', { addPersonId: 'son' }],
    ['remove person', 'son', { removePersonId: 'son' }],
  ])('reads %s from “%s”', (field, text, change) => {
    expect(readManyChange(field, text, lists)).toEqual({ change })
  })

  it.each<[ManyField, string]>([
    ['category', 'foo'],
    ['category', 'gym'],
    ['category', 'transfer'],
    ['wallet', 'old card'],
    ['date', '2026-02-30'],
    ['note', '  '],
    ['finish', ''],
    ['period', ''],
  ])('has nothing to give for %s “%s”', (field, text) => {
    expect(readManyChange(field, text, lists)).toBeUndefined()
  })

  it('says why a period cannot be read', () => {
    expect(readManyChange('period', '2026-11..2026-06', lists)).toEqual({
      reason: expect.stringContaining('The last month is before the first') as string,
    })
  })

  it('offers no archived name and no category that only the app gives', () => {
    expect(pickableNames('category', lists)).toEqual([lists.category[0]])
    expect(pickableNames('wallet', lists)).toEqual([lists.wallet[0]])
  })
})
