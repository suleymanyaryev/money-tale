import { describe, expect, it } from 'vitest'
import { categoryIconNames } from '@/shared/category/category-icons'
import { searchIcons } from './icon-search'

describe('searching the icons', () => {
  it('gives every icon for an empty search', () => {
    expect(searchIcons('')).toEqual(categoryIconNames)
    expect(searchIcons(' ')).toEqual(categoryIconNames)
  })

  it('finds an icon by a part of its name, in any case', () => {
    expect(searchIcons('TAXI')).toContain('car-taxi-front')
    expect(searchIcons(' basket ')).toContain('shopping-basket')
  })

  it('finds an icon by its readable name, not by its id', () => {
    expect(searchIcons('fork and')).toEqual(['utensils'])
    expect(searchIcons('car-taxi')).toEqual([])
  })

  it('finds an icon by one of its words', () => {
    expect(searchIcons('haircut')).toEqual(['scissors'])
  })

  it('finds nothing for a word no icon has', () => {
    expect(searchIcons('zzzz')).toEqual([])
  })

  it('does not list an icon twice when its name and a word both match', () => {
    const found = searchIcons('food')
    expect(found).toContain('utensils')
    expect(new Set(found).size).toBe(found.length)
  })
})
