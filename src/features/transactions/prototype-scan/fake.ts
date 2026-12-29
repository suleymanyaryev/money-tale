// PROTOTYPE (receipt scanning): made-up data only. Nothing here is real or stored.
import photo1 from './fake-yupek.png'
import photo2 from './fake-part-2.svg'

export type Reason = 'unsure' | 'no-match' | 'near-match' | 'sum'

export const reasonNames: Record<Reason, string> = {
  unsure: 'unsure number',
  'no-match': 'no earlier match',
  'near-match': 'near match',
  sum: 'qty × price',
}

export interface FakeRow {
  id: string
  printed: string
  item: string
  /** The name is proposed as a new item. */
  create?: boolean
  qty: string
  unit: string
  amount: string
  /** The price before a line discount. */
  before?: string
  category: string
  color: string
  reasons: Reason[]
  /** The cell the mark is about. */
  doubted?: 'item' | 'qty' | 'amount'
  why?: string
  photo: 0 | 1
  /** From and to, in pixels of that photo. */
  y: [number, number]
}

const green = 'var(--color-cat-green)'
const teal = 'var(--color-cat-teal)'
const blue = 'var(--color-cat-blue)'
const second = (index: number): [number, number] => [20 + 70 * index, 94 + 70 * index]

export const fakeRows: FakeRow[] = [
  { id: 'r1', printed: 'Çörek ak 400g', item: 'çörek', qty: '2', unit: 'pc', amount: '6.00', category: 'Groceries', color: green, reasons: [], photo: 0, y: [200, 272] },
  { id: 'r2', printed: 'Молоко 3.2% 1л', item: 'süýt', qty: '1', unit: 'pc', amount: '14.50', category: 'Groceries', color: green, reasons: [], photo: 0, y: [272, 342] },
  { id: 'r3', printed: 'Pomidor', item: 'pomidor', qty: '0.456', unit: 'kg', amount: '11.40', category: 'Groceries', color: green, reasons: [], photo: 0, y: [342, 412] },
  { id: 'r4', printed: 'Сыр Российский 200г', item: 'peýnir', qty: '1', unit: 'pc', amount: '35.00', before: '38.90', category: 'Groceries', color: green, reasons: [], photo: 0, y: [412, 518] },
  { id: 'r5', printed: 'Suw "Arçalyk" 1.5l', item: 'suw', qty: '3', unit: 'pc', amount: '13.50', category: 'Drinks', color: teal, reasons: [], photo: 0, y: [518, 590] },
  { id: 'r6', printed: 'Гречка "Мистраль" 800г', item: 'greçka', qty: '1', unit: 'pc', amount: '12.00', category: 'Groceries', color: green, reasons: ['no-match'], doubted: 'item', why: 'No earlier line at this shop reads like this. The item and the category are the reader’s guess.', photo: 1, y: second(0) },
  { id: 'r7', printed: 'Ýumurtga 10 sany', item: 'ýumurtga', qty: '1', unit: 'pc', amount: '18.00', category: 'Groceries', color: green, reasons: ['near-match'], doubted: 'item', why: 'Only a near match: an earlier line at this shop reads “Ýumurtga 10 sani”.', photo: 1, y: second(1) },
  { id: 'r8', printed: 'Banan', item: 'banan', qty: '1.240', unit: 'kg', amount: '19.48', category: 'Groceries', color: green, reasons: ['sum'], doubted: 'amount', why: '1.240 × 16.00 is 19.84, and the receipt prints 19.48.', photo: 1, y: second(2) },
  { id: 'r9', printed: 'Şeker 1kg', item: 'şeker', qty: '2', unit: 'pc', amount: '19.00', category: 'Groceries', color: green, reasons: [], photo: 1, y: second(3) },
  { id: 'r10', printed: 'Чай "Беседа" 100 пак', item: 'çaý', qty: '1', unit: 'pc', amount: '27.00', category: 'Drinks', color: teal, reasons: ['unsure'], doubted: 'amount', why: 'The reader was unsure of the amount: 27,00 or 21,00.', photo: 1, y: second(4) },
  { id: 'r11', printed: 'Sabyn "Duru" 90g', item: 'Sabyn Duru', create: true, qty: '1', unit: 'pc', amount: '7.50', category: 'Household', color: blue, reasons: ['no-match'], doubted: 'item', why: 'No earlier line at this shop reads like this, and no item fits: a new item is proposed.', photo: 1, y: second(5) },
  { id: 'r12', printed: 'Paket', item: 'paket', qty: '1', unit: 'pc', amount: '0.50', category: 'Household', color: blue, reasons: [], photo: 1, y: second(6) },
]

export const photos = [
  { src: photo1, width: 880, height: 596, fullHeight: 1040 },
  { src: photo2, width: 880, height: 880, fullHeight: 880 },
]

export const receipt = {
  shop: 'Ýüpek Ýoly',
  date: '2026-12-27',
  printedTotal: '178.88',
  lines: '183.88',
  discount: '5.00',
}

export const unplaced = ['KDV 15% girizilen   23,33', 'Bonus: 12 bal']

export const fakeFiles = [
  { name: 'IMG_2290.jpg', size: '2.1 MB' },
  { name: 'IMG_2291.heic', size: '3.4 MB' },
  { name: 'IMG_2292.jpg', size: '1.8 MB' },
]

export const queue = [
  { name: 'Ýüpek Ýoly · 27 Dec', file: 'IMG_2290.jpg', status: 'shown' as const, detail: '5 to check' },
  { name: 'IMG_2291.heic', file: 'IMG_2291.heic', status: 'running' as const, detail: 'reading · 0:48' },
  { name: 'IMG_2292.jpg', file: 'IMG_2292.jpg', status: 'failed' as const, detail: 'The reply was cut off at the limit on reply tokens.' },
]

export const failures = {
  failed: 'The endpoint did not answer. Check the connection and the base URL.',
  nokey: 'No key is set for the scanning endpoint, so nothing was sent.',
}

export const toCheck = fakeRows.filter(({ reasons }) => reasons.length > 0)

export const states = [
  { key: 'files', name: 'Choosing files' },
  { key: 'running', name: 'Scan running' },
  { key: 'proposal', name: 'Proposal' },
  { key: 'warnings', name: 'Proposal + warnings' },
  { key: 'queue', name: 'Queue of three' },
  { key: 'discard', name: 'Discard asks' },
  { key: 'failed', name: 'Failed: no answer' },
  { key: 'nokey', name: 'Failed: no key' },
  { key: 'off', name: '(the real pane)' },
]
