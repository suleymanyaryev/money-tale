import { describe, expect, it } from 'vitest'
import {
  bareTextSuggestions,
  highlighted,
  moveHighlight,
  suggestionKey,
  suggestionsFor,
  takenText,
} from './suggestions'

const lists = {
  items: [{ name: 'Potato' }, { name: 'Sweet potato' }, { name: 'Pot' }, { name: 'Bread' }],
  categories: [{ name: 'Taxi' }, { name: 'Fruits' }, { name: 'Fruits & veggies' }],
  wallets: [{ name: 'Cash' }, { name: 'Dollars' }],
  people: [{ name: 'Wife' }, { name: 'Son' }, { name: 'My wife' }],
  tags: [{ name: 'home-ag' }, { name: 'gift' }, { name: 'Home dz' }],
  events: [{ name: 'Ramadan 2026' }, { name: 'Renovation' }],
  shops: [{ name: 'Ak gaya' }, { name: 'Bereket bazaar' }],
  units: [{ name: 'kg' }, { name: 'pack' }, { name: 'six-pack' }],
}

const names = (list: Parameters<typeof suggestionsFor>[0], text: string) =>
  suggestionsFor(list, text, lists).map(({ name, create }) => (create ? `+${name}` : name))

describe('suggestions for a name', () => {
  it('offers the items that hold the typed text, whatever its letter case', () => {
    expect(names('item', 'BRE')).toEqual(['Bread', '+BRE'])
  })

  it('puts the name that equals the text first, then those that start with it', () => {
    expect(names('item', 'pot')).toEqual(['Pot', 'Potato', 'Sweet potato'])
  })

  it('offers "Create …" for an item that is not known yet, last', () => {
    expect(names('item', 'mango')).toEqual(['+mango'])
    expect(names('item', 'potat')).toEqual(['Potato', 'Sweet potato', '+potat'])
  })

  it('does not offer "Create …" when an item has that name', () => {
    expect(names('item', 'POTATO')).toEqual(['Potato', 'Sweet potato'])
  })

  it('offers "Create …" with the typed text trimmed, and only when there is some', () => {
    expect(names('item', 'mango ')).toEqual(['+mango'])
    expect(names('item', '')).toEqual([])
  })

  it('offers measures and counted units together, whatever the letter case, and creates one', () => {
    expect(names('unit', 'K')).toEqual(['kg', 'pack', 'six-pack', '+K'])
    expect(names('unit', 'PACK')).toEqual(['pack', 'six-pack'])
    expect(names('unit', 'bottle')).toEqual(['+bottle'])
  })

  it('offers only the names given for it, with no "Create …"', () => {
    const only = [{ name: 'home-ag' }]
    const offered = (text: string) => suggestionsFor('tag', text, lists, only)
    expect(offered('')).toEqual([{ name: 'home-ag' }])
    expect(offered('ho')).toEqual([{ name: 'home-ag' }])
    expect(offered('gift')).toEqual([])
  })

  it('offers categories and wallets from their own list and never creates them', () => {
    expect(names('category', 'fru')).toEqual(['Fruits', 'Fruits & veggies'])
    expect(names('wallet', 'doll')).toEqual(['Dollars'])
    expect(names('category', 'groceries')).toEqual([])
    expect(names('wallet', 'bank')).toEqual([])
  })

  it('lists every category or wallet right after the marker, up to six', () => {
    expect(names('category', '')).toEqual(['Taxi', 'Fruits', 'Fruits & veggies'])
    const many = Array.from({ length: 9 }, (_, index) => ({ name: `Item ${index}` }))
    expect(suggestionsFor('item', 'item', { ...lists, items: many })).toHaveLength(7)
  })
})

describe('suggestions for a person', () => {
  it('offers the people that hold the typed text, whatever its letter case', () => {
    expect(names('person', 'WI')).toEqual(['Wife', 'My wife', '+WI'])
  })

  it('offers "Create …" for an unknown person, keeping the letter case typed', () => {
    expect(names('person', 'Ali')).toEqual(['+Ali'])
    expect(names('person', 'my cousin')).toEqual(['+my cousin'])
  })

  it('does not offer "Create …" when a person has that name', () => {
    expect(names('person', 'wife')).toEqual(['Wife', 'My wife'])
  })

  it('lists every person right after the @, without "Create …"', () => {
    expect(names('person', '')).toEqual(['Wife', 'Son', 'My wife'])
  })
})

describe('suggestions for a tag', () => {
  it('offers the tags that hold the typed text, whatever its letter case', () => {
    expect(names('tag', 'HOME')).toEqual(['home-ag', 'Home dz', '+HOME'])
  })

  it('offers "Create …" for an unknown tag, keeping the letter case typed', () => {
    expect(names('tag', 'Bribe')).toEqual(['+Bribe'])
  })

  it('does not offer "Create …" when a tag has that name', () => {
    expect(names('tag', 'GIFT')).toEqual(['gift'])
  })

  it('lists every tag right after the #, without "Create …"', () => {
    expect(names('tag', '')).toEqual(['home-ag', 'gift', 'Home dz'])
  })
})

describe('suggestions for an event and a shop', () => {
  it('offers the events and the shops that hold the typed text', () => {
    expect(names('event', 'REN')).toEqual(['Renovation', '+REN'])
    expect(names('shop', 'baz')).toEqual(['Bereket bazaar', '+baz'])
  })

  it('offers "Create …" for an unknown event or shop, keeping the letter case typed', () => {
    expect(names('event', 'Eid 2027')).toEqual(['+Eid 2027'])
    expect(names('shop', 'Gül bazaar')).toEqual(['+Gül bazaar'])
  })

  it('does not offer "Create …" when the event or shop has that name', () => {
    expect(names('event', 'renovation')).toEqual(['Renovation'])
    expect(names('shop', 'ak gaya')).toEqual(['Ak gaya'])
  })

  it('lists every event or shop right after the marker, without "Create …"', () => {
    expect(names('event', '')).toEqual(['Ramadan 2026', 'Renovation'])
    expect(names('shop', '')).toEqual(['Ak gaya', 'Bereket bazaar'])
  })
})

const usual = { unitId: null, sizeQuantity: null, sizeUnitId: null }
const bareLists = {
  items: [
    { id: 'powder', name: 'Washing powder' },
    { id: 'potato', name: 'Potato' },
  ],
  products: [
    {
      id: 'persil',
      name: 'Persil powder 3kg',
      itemId: 'powder',
      unitId: 'pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
    },
    { id: 'ariel', name: 'Ariel powder', itemId: 'powder', ...usual },
    { id: 'chips', name: 'Lays potato chips', itemId: 'potato', ...usual },
  ],
  units: [
    { id: 'kg', name: 'kg' },
    { id: 'pack', name: 'pack' },
  ],
  lastUnits: { potato: 'kg' },
}

describe('suggestions for the bare text', () => {
  it('groups the products, the items and what can be created', () => {
    expect(bareTextSuggestions('pow', bareLists)).toEqual([
      { group: 'Products', name: 'Persil powder 3kg', of: 'Washing powder', usual: 'pack (3 kg)' },
      { group: 'Products', name: 'Ariel powder', of: 'Washing powder', usual: '' },
      { group: 'Items', name: 'Washing powder', usual: undefined },
      { group: 'Create', name: 'pow', create: 'item' },
      { group: 'Create', name: 'pow', create: 'product' },
    ])
  })

  it('says the unit last used with an item', () => {
    expect(bareTextSuggestions('potato', bareLists)).toContainEqual({
      group: 'Items',
      name: 'Potato',
      usual: 'kg',
    })
  })

  it('creates nothing for a name that an item or a product has, and suggests nothing for none', () => {
    const creates = (text: string) =>
      bareTextSuggestions(text, bareLists).filter(({ create }) => create)
    expect(creates('POTATO')).toEqual([])
    expect(creates('ariel POWDER ')).toEqual([])
    expect(bareTextSuggestions(' ', bareLists)).toEqual([])
  })

  it('chooses the best match first, whichever group it is in, and a product before an item', () => {
    const chosen = (text: string) => {
      const found = bareTextSuggestions(text, bareLists)
      return found[highlighted(found, undefined, text)!]!.name
    }
    expect(chosen('potato')).toBe('Potato')
    expect(chosen('was')).toBe('Washing powder')
    expect(chosen('powder')).toBe('Persil powder 3kg')
  })

  it('takes "Create item …" with Tab when nothing is found', () => {
    const found = bareTextSuggestions('mango', bareLists)
    expect(suggestionKey('Tab', found, highlighted(found, undefined, 'mango'))).toEqual({
      kind: 'take',
      suggestion: { group: 'Create', name: 'mango', create: 'item' },
    })
  })
})

describe('the chosen suggestion', () => {
  const list = suggestionsFor('item', 'pot', lists)
  const onlyCreate = suggestionsFor('item', 'mango', lists)

  it('is the first one that is not "Create …" until an arrow moves it', () => {
    expect(highlighted(list)).toBe(0)
    expect(highlighted(suggestionsFor('item', 'potat', lists))).toBe(0)
  })

  it('is none when "Create …" is all there is, until an arrow moves onto it', () => {
    expect(highlighted(onlyCreate)).toBeUndefined()
    expect(highlighted(onlyCreate, 0)).toBe(0)
  })

  it('follows the arrows, around the ends', () => {
    expect(moveHighlight(4, 0, 'ArrowDown')).toBe(1)
    expect(moveHighlight(4, 3, 'ArrowDown')).toBe(0)
    expect(moveHighlight(4, 0, 'ArrowUp')).toBe(3)
    expect(moveHighlight(1, undefined, 'ArrowDown')).toBe(0)
    expect(moveHighlight(3, undefined, 'ArrowUp')).toBe(2)
  })
})

describe('the keys of the suggestions', () => {
  const list = suggestionsFor('item', 'pot', lists)
  const withCreate = suggestionsFor('item', 'potat', lists)

  it('moves the choice with the arrows', () => {
    expect(suggestionKey('ArrowDown', list, 0)).toEqual({ kind: 'move', to: 1 })
    expect(suggestionKey('ArrowUp', list, undefined)).toEqual({ kind: 'move', to: 2 })
  })

  it('takes the chosen one with Tab, or the last, "Create …" if nothing is chosen', () => {
    expect(suggestionKey('Tab', list, 1)).toEqual({ kind: 'take', suggestion: { name: 'Potato' } })
    expect(suggestionKey('Tab', withCreate, 0)).toEqual({
      kind: 'take',
      suggestion: { name: 'Potato' },
    })
    expect(suggestionKey('Tab', suggestionsFor('item', 'mango', lists), undefined)).toEqual({
      kind: 'take',
      suggestion: { name: 'mango', create: 'item' },
    })
  })

  it('leaves every other key, and every key when nothing is suggested', () => {
    expect(suggestionKey('Enter', list, 0)).toBeUndefined()
    expect(suggestionKey('Tab', [], undefined)).toBeUndefined()
    expect(suggestionKey('ArrowDown', [], undefined)).toBeUndefined()
  })
})

describe('the text a taken suggestion writes', () => {
  it('writes a category or wallet name as one word, with _ for a space', () => {
    expect(takenText('category', 'Fruits & veggies')).toBe('Fruits_&_veggies')
    expect(takenText('wallet', 'Home safe')).toBe('Home_safe')
  })

  it('writes a person name as one word', () => {
    expect(takenText('person', 'My wife')).toBe('My_wife')
  })

  it('writes an event or shop name as one word', () => {
    expect(takenText('event', 'Ramadan 2026')).toBe('Ramadan_2026')
    expect(takenText('shop', 'Ak gaya')).toBe('Ak_gaya')
  })

  it('writes a tag name as one word', () => {
    expect(takenText('tag', 'Home dz')).toBe('Home_dz')
  })

  it('writes an item name as it is, because an item runs over spaces', () => {
    expect(takenText('item', 'Sweet potato')).toBe('Sweet potato')
  })
})
