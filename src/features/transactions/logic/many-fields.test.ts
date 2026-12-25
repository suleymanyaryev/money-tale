import { describe, expect, it } from 'vitest'
import { whyNotDate } from '@/shared/date/calendar-date'
import { pickableNames, readManyChange, type ManyField, type ManyLists } from './many-fields'

const category = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  kind: 'expense' as const,
  parent_id: null,
  archived: 0,
  ...extra,
})

const lists: ManyLists = {
  category: [
    category('food', 'Food'),
    category('gym', 'Gym', { archived: 1 }),
    category('transfer', 'Transfer'),
    category('debt', 'Debt'),
    category('correction', 'Correction'),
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
    expect(readManyChange(field, { text }, lists)).toEqual({ change })
  })

  it.each<[ManyField, string, string, object]>([
    ['item', 'Pota', 'item', { itemId: 'new:item:pota' }],
    ['event', 'Eid', 'event', { eventId: 'new:event:eid' }],
    ['shop', 'Bereket', 'shop', { shopId: 'new:shop:bereket' }],
    ['add tag', 'Work', 'tag', { addTagId: 'new:tag:work' }],
    ['add person', 'Ali', 'person', { addPersonId: 'new:person:ali' }],
  ])('makes a new name for %s “%s”', (field, text, list, change) => {
    const made = { list, name: text, id: `new:${list}:${text.toLowerCase()}` }
    expect(readManyChange(field, { text }, lists)).toEqual({
      change: { ...change, newNames: [made] },
    })
  })

  it.each<[ManyField, string, string]>([
    ['item', '5', 'An item name needs a letter.'],
    ['item', 'olive_oil', 'An item name cannot have _ in it. Use a space.'],
    ['add tag', '-', 'A tag name needs a letter or a digit.'],
    ['add person', '?', 'A person name needs a letter or a digit.'],
    ['event', '-eid', 'No event “-eid”, and a new event name cannot start with -.'],
    ['shop', '-bereket', 'No shop “-bereket”, and a new shop name cannot start with -.'],
  ])('makes no name for %s “%s”, and says why', (field, text, reason) => {
    expect(readManyChange(field, { text }, lists)).toEqual({ reason })
  })

  it('finds a category and a wallet by a start of the name', () => {
    expect(readManyChange('category', { text: 'foo' }, lists)).toEqual({
      change: { categoryId: 'food' },
    })
    expect(readManyChange('wallet', { text: 'ca' }, lists)).toEqual({
      change: { walletId: 'cash' },
    })
  })

  it('takes a known item by its whole name only', () => {
    expect(readManyChange('item', { text: 'te' }, lists)).toMatchObject({
      change: { itemId: 'new:item:te' },
    })
  })

  it.each<[ManyField, string]>([
    ['category', 'fun'],
    ['category', 'gym'],
    ['wallet', 'bank'],
    ['remove tag', 'work'],
    ['remove person', 'ali'],
    ['category', 'transfer'],
    ['wallet', 'old card'],
    ['date', ''],
    ['note', '  '],
    ['finish', ''],
    ['period', ''],
  ])('has nothing to give for %s “%s”', (field, text) => {
    expect(readManyChange(field, { text }, lists)).toBeUndefined()
  })

  it.each(['2026-02-30', '20260-12-18', '18.12.2026'])('says why %s is no date', (text) => {
    expect(readManyChange('date', { text }, lists)).toEqual({ reason: whyNotDate(text) })
  })

  it('says why a period cannot be read', () => {
    expect(readManyChange('period', { text: '2026-11..2026-06' }, lists)).toEqual({
      reason: expect.stringContaining('The last month is before the first') as string,
    })
  })

  it('offers no archived name and no category that only the app gives', () => {
    expect(pickableNames('category', lists)).toEqual([{ id: 'food', name: 'Food' }])
    expect(pickableNames('wallet', lists)).toEqual([{ id: 'cash', name: 'Cash' }])
  })
})

describe('categories of the same name', () => {
  const others: ManyLists = {
    ...lists,
    category: [
      category('food', 'Food'),
      category('other-out', 'Other'),
      category('other-in', 'other', { kind: 'income' }),
      category('other-food', 'Other', { parent_id: 'food' }),
      category('commission', 'Commission'),
      category('own-commission', 'Commission'),
      category('gym', 'Food', { archived: 1 }),
    ],
  }

  it('say what tells them apart, and only they do', () => {
    expect(pickableNames('category', others)).toEqual([
      { id: 'food', name: 'Food' },
      { id: 'other-out', name: 'Other (expense)' },
      { id: 'other-in', name: 'other (income)' },
      { id: 'other-food', name: 'Other (Food, expense)' },
      { id: 'commission', name: 'Commission (built in)' },
      { id: 'own-commission', name: 'Commission (expense)' },
    ])
  })

  it('are never chosen by the bare name, which is refused with their names', () => {
    expect(readManyChange('category', { text: 'Other' }, others)).toEqual({
      reason: 'Other is Other (expense), other (income) or Other (Food, expense).',
    })
    expect(readManyChange('category', { text: 'Commission' }, others)).toEqual({
      reason: 'Commission is Commission (built in) or Commission (expense).',
    })
  })

  it('are read by the one that was picked, whatever its text', () => {
    expect(
      readManyChange('category', { text: 'other (income)', pickedId: 'other-in' }, others),
    ).toEqual({ change: { categoryId: 'other-in' } })
    expect(readManyChange('category', { text: 'Other', pickedId: 'other-food' }, others)).toEqual({
      change: { categoryId: 'other-food' },
    })
  })
})
