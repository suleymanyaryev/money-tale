/** One printed line of goods. Every amount, price and quantity is a text as printed. */
export interface PrintedLine {
  printed_text: string
  quantity: string | null
  unit: string | null
  size: string | null
  unit_price: string | null
  /** The amount printed on the line, before a discount printed under it. */
  amount: string
  /** A discount printed for this line alone. Paid is `amount` less this. */
  discount: string | null
  price_before_discount: string | null
  /** Names of the fields above that the reader could not read with confidence. */
  unsure: string[]
  suggestion: { item: string | null; product: string | null; category: string | null } | null
}

/** What the reader read on one receipt. The names of the fields are those the prompt asks for. */
export interface Reading {
  /** One of the user's shops, spelled as sent, or the printed name. */
  shop: string | null
  /** `2026-12-20` */
  date: string | null
  total: string | null
  lines: PrintedLine[]
  /** A discount on the whole receipt, which is spread over no line. */
  receipt_discount: string | null
  /** Printed lines the reader could not place, word for word. */
  unplaced: string[]
  /** "shop", "date" or "total" when the reader was not sure of it. */
  unsure: string[]
}
