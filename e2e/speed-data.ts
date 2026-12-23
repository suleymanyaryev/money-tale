import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

const transactionCount = 20_000
const days = 5 * 365

const items =
  'Potato,Tomato,Onion,Carrot,Apple,Banana,Bread,Milk,Cheese,Butter,Eggs,Chicken,Beef,Fish,Rice,Pasta,Flour,Sugar,Salt,Tea,Coffee,Juice,Water,Chocolate,Cookies,Ice cream,Yoghurt,Honey,Nuts,Soap,Shampoo,Washing powder,Toothpaste,Napkins,Sponge,Bulb,Battery,Notebook,Pen,Socks'
const kinds = 'Fresh,Large,Small,Local,Imported'
const notes =
  'for the weekend,paid by card,was cheaper before,Для дома и сада,Для детей,Дорога домой,birthday present,shared with the neighbours,Öý üçin,ask about the discount,Купили на рынке,second time this week'.split(
    ',',
  )

/** The same numbers in every run. */
function randomFrom(seed: number) {
  let state = seed
  return () => {
    state = (state * 48_271) % 2_147_483_647
    return state / 2_147_483_647
  }
}

/**
 * Fills a database file the app has made. The rows go under PowerSync's views, whose triggers
 * exist in the app only. `today` is the date of the newest transactions.
 */
export function fillDatabase(file: string, today: string) {
  const database = new DatabaseSync(file)
  const random = randomFrom(2026)
  const below = (limit: number) => Math.floor(random() * limit)
  const pick = <T>(list: T[]) => list[below(list.length)]!
  const chance = (part: number) => random() < part

  let lastId = 0
  const now = `${today}T00:00:00.000Z`
  function insert(table: string, row: Record<string, SQLInputValue>) {
    const id = `00000000-0000-4000-8000-${String(++lastId).padStart(12, '0')}`
    database
      // The name of a table cannot be a parameter, and these are written below.
      // eslint-disable-next-line unicorn/no-unsafe-sqlite-interpolation
      .prepare(`INSERT INTO ps_data_local__local_${table} (id, data) VALUES (?, ?)`)
      .run(id, JSON.stringify(row))
    return id
  }
  const named = (table: string, names: string[], row: Record<string, SQLInputValue> = {}) =>
    names.map((name) => insert(table, { name, ...row, created_at: now, updated_at: now }))

  database.exec('BEGIN')
  const wallets = (
    [
      ['Cash', 'TMT', 1],
      ['Card', 'TMT', 1],
      ['Savings', 'TMT', 1],
      ['Dollars', 'USD', 19.5],
      ['Roubles', 'RUB', 0.22],
    ] as const
  ).map(([name, currency, rate], position) => {
    if (rate !== 1) {
      insert('rates', {
        currency,
        rate,
        start_date: '2020-01-01',
        created_at: now,
        updated_at: now,
      })
    }
    const wallet = { name, currency, position, opening_balance: 1_000_000, archived: 0 }
    return { id: insert('wallets', { ...wallet, created_at: now, updated_at: now }), rate }
  })
  const plainItems = items.split(',')
  const allItems = [
    ...plainItems,
    ...kinds.split(',').flatMap((kind) => plainItems.map((item) => `${kind} ${item}`)),
  ]
  const itemIds = named('items', allItems)
  const products = itemIds.flatMap((item_id, at) =>
    named('products', [`${allItems[at]} Altyn 500`, `${allItems[at]} Bereket 1000`], {
      item_id,
    }).map((id) => ({ id, item_id })),
  )
  const people = named(
    'people',
    'Aman,Bahar,Guests,Jeren,Kerim,Leyla,Maral,Merdan,Oraz,Selbi'.split(','),
  )
  const tags = named(
    'tags',
    'home-ag,home-mr,work,gift,car,school,garden,health,travel,sale'.split(','),
  )
  const shops = named(
    'shops',
    Array.from({ length: 40 }, (_, at) => `Shop ${at + 1}`),
  )
  const events = named(
    'events',
    Array.from({ length: 20 }, (_, at) => `Trip ${at + 1}`),
  )
  const categoriesOf = (kind: string) =>
    database
      .prepare("SELECT id FROM categories WHERE kind = ? AND id != 'commission'")
      .all(kind)
      .map(({ id }) => id as string)
  const expense = categoriesOf('expense')
  const income = categoriesOf('income')
  const taxi = database.prepare("SELECT id FROM categories WHERE name = 'Taxi'").get()!.id as string

  let written = 0
  function addTransaction(date: string, row: Record<string, SQLInputValue>) {
    const at = new Date(Date.parse(now) + written++).toISOString()
    return insert('transactions', {
      date,
      note: '',
      to_finish: 0,
      ...row,
      created_at: at,
      updated_at: at,
    })
  }
  const walletFields = ({ id, rate } = pick(wallets)) => ({ wallet_id: id, rate })
  const link = (transaction_id: string) => {
    if (chance(0.3)) {
      insert('transaction_tags', { transaction_id, tag_id: pick(tags) })
    }
    if (chance(0.15)) {
      insert('transaction_people', { transaction_id, person_id: pick(people) })
    }
  }
  function addLine(date: string, more: Record<string, SQLInputValue>) {
    const category_id = chance(0.1) ? taxi : pick(expense)
    const product = category_id !== taxi && chance(0.7) ? pick(products) : undefined
    const isUnfinished = chance(0.02)
    link(
      addTransaction(date, {
        ...walletFields(),
        amount: -(100 + below(20_000)),
        category_id: isUnfinished && chance(0.5) ? null : category_id,
        item_id: product?.item_id ?? null,
        product_id: product && chance(0.5) ? product.id : null,
        note: chance(0.5) ? pick(notes) : '',
        to_finish: isUnfinished ? 1 : 0,
        event_id: chance(0.05) ? pick(events) : null,
        ...(product && { quantity: 1000 * (1 + below(5)), unit_id: 'kg' }),
        ...(chance(0.03) && { period_start: date.slice(0, 7), period_end: date.slice(0, 7) }),
        ...more,
      }),
    )
  }
  function addTransfer(date: string) {
    const from = pick(wallets)
    const to = pick(wallets.filter((wallet) => wallet !== from))
    const inMain = 10_000 + below(100_000)
    const shared = { transfer_id: `transfer-${written}`, note: chance(0.3) ? 'to savings' : '' }
    const amounts = [-Math.round(inMain / from.rate), Math.round(inMain / to.rate)] as const
    const half = { ...shared, category_id: 'transfer' }
    addTransaction(date, { ...walletFields(from), ...half, amount: amounts[0] })
    addTransaction(date, { ...walletFields(to), ...half, amount: amounts[1] })
    if (chance(0.3)) {
      addTransaction(date, {
        ...walletFields(from),
        ...shared,
        category_id: 'commission',
        amount: -(10 + below(200)),
      })
    }
  }
  function addReceipt(date: string) {
    const wallet = pick(wallets)
    const shop_id = pick(shops)
    const receipt = {
      date,
      wallet_id: wallet.id,
      shop_id,
      note: '',
      created_at: now,
      updated_at: now,
    }
    const receipt_id = insert('receipts', receipt)
    const lines = 2 + below(9)
    for (let position = 0; position < lines; position++) {
      addLine(date, { ...walletFields(wallet), shop_id, receipt_id, position })
    }
  }

  const dateBefore = (day: number) =>
    new Date(Date.parse(now) - day * 86_400_000).toISOString().slice(0, 10)
  for (let day = days; day >= 0; day--) {
    const date = dateBefore(day)
    const until = (transactionCount * (days - day + 1)) / (days + 1)
    while (written < until) {
      // A receipt has up to ten lines, and a transfer three rows.
      const hasRoom = transactionCount - written >= 10
      if (hasRoom && chance(0.25)) {
        addReceipt(date)
      } else if (hasRoom && chance(0.05)) {
        addTransfer(date)
      } else if (chance(0.05)) {
        addTransaction(date, { ...walletFields(), amount: 200_000, category_id: pick(income) })
      } else {
        addLine(date, {})
      }
    }
  }
  database.exec('COMMIT')
  return database
}
