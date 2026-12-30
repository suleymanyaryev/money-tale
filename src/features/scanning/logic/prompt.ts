/** The names a reading may suggest, as plain texts. Nothing else of the user's data is sent. */
export interface Names {
  items: string[]
  products: string[]
  categories: string[]
  shops: string[]
}

/** The question of a scan. The shape it asks for is `Reading`, which `checkReply` checks. */
export const scanPrompt = (
  names: Names,
) => `You read a photo of a shop receipt and return its content as JSON.
The receipt is from Turkmenistan and is printed in Turkmen or Russian. Several photos are parts of ONE long receipt, in order; a line that shows in two photos is one line.

Return ONE JSON object and nothing else: no markdown, no code fence, no comment.

{
  "shop": string | null,              // the shop's name: spelled as in the list of shops below when it is one of them, else as printed
  "date": string | null,              // YYYY-MM-DD
  "total": string | null,             // the printed total to pay, as printed, e.g. "1 234,50"
  "lines": [
    {
      "printed_text": string,          // the whole text of the goods exactly as printed, same letters, not translated, not tidied, not shortened
      "quantity": string | null,       // as printed, e.g. "2" or "0,456"
      "unit": string | null,           // what "quantity" counts, as printed, e.g. "kg", "şt", "шт", "л"
      "size": string | null,           // a pack size inside the text, e.g. "1.5 л", "200 г"
      "unit_price": string | null,     // price of one unit, as printed
      "amount": string,                // the amount printed for the line, as printed
      "discount": string | null,       // a discount printed for this line alone, as printed, e.g. "-3,90"
      "price_before_discount": string | null, // only when the receipt prints a crossed-out or "before" price for this line
      "unsure": string[],              // names of the fields of this line you could not read with confidence
      "suggestion": { "item": string | null, "product": string | null, "category": string | null } | null
    }
  ],
  "receipt_discount": string | null,  // a discount on the whole receipt, as printed. Do not spread it over lines
  "unplaced": string[],               // printed lines that look like goods or money but that you cannot place, word for word
  "unsure": string[]                  // "shop", "date" or "total" when you could not read it with confidence
}

Rules:
- Every amount, price and quantity is a string with exactly the digits and separators printed. Do not calculate, round or convert.
- Never invent a line or a number. What you cannot read is null, with the field named in "unsure".
- "printed_text" is the whole text of the goods as printed, in the script it is printed in (Latin stays Latin, Cyrillic stays Cyrillic). A pack size, weight or unit word printed inside it ("... 50.5 GR", "... KG", "... 500 ml") stays in it, and is also copied to "size" when it is a pack size. A text that runs over two rows is one text, joined with one space. Only the columns of quantity, price and amount are left out of it.
- "unit" belongs to "quantity", never to a pack size: 2 packs of "500 ml" have the quantity "2", the size "500 ml" and the unit null. Goods sold by weight, such as "0,456" of "... KG", have the unit "KG".
- A discount printed under or beside one line belongs to that line: put it in that line's "discount". It is not a line of its own, and "amount" stays the amount printed, not reduced by you.
- A discount on the whole receipt goes in "receipt_discount".
- Lines for tax, cash given, change, card slips and loyalty points are not goods: leave them out.
- "suggestion" names only from the lists below, spelled exactly as there, or null when nothing fits. Do not make up a name.
- The suggested item is what the goods are, not what they are made of or taste of: tomato paste is not tomatoes, and chicken soup is not chicken. A brand or a kind of an item is that item: oat cookies are cookies. When only a near name is in the list, the item is null.

Items: ${JSON.stringify(names.items)}
Products: ${JSON.stringify(names.products)}
Categories: ${JSON.stringify(names.categories)}
Shops: ${JSON.stringify(names.shops)}`

/** Sent after a reply that failed the check, in the same conversation. */
export const correctionPrompt = (fault: string) =>
  `Your reply failed the check: ${fault} Send the whole corrected JSON object and nothing else.`
