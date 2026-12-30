// PROTOTYPE. Throwaway code for the ten-receipt test of milestone 12.1.
//
// This file is the part that could move into the app: it builds the request
// of each API style, checks the reply, and turns printed amounts into minor
// units. It uses no Node or Bun API, only the `fetch` it is handed, so the
// web app can hand it the browser's fetch and the desktop app one that goes
// out through the Rust core.

export type Style = 'openai-chat' | 'anthropic'

export type Endpoint = {
  style: Style
  /** Up to and including the version part, e.g. https://api.openai.com/v1 */
  baseUrl: string
  key: string
  /** How the key is sent. The Anthropic API wants x-api-key; most others Bearer. */
  auth: 'bearer' | 'x-api-key'
  model: string
  /** Undefined is "Provider default": no effort field is sent. */
  effort?: string
  extraHeaders?: Record<string, string>
  /**
   * OpenAI style only: the most tokens the answer may take, thinking included. Left out, the
   * endpoint's own limit holds. OpenRouter refuses a request (402) when the credit left does
   * not cover the model's full limit, so a small credit needs this. Sent as "max_tokens";
   * OpenAI's own endpoint wants "max_completion_tokens" for its newer models (not tried).
   */
  maxTokens?: number
}

export type Photo = { mediaType: string; base64: string }
export type Names = { items: string[]; products: string[]; categories: string[] }

export type Line = {
  printed_text: string
  quantity: string | null
  unit: string | null
  size: string | null
  unit_price: string | null
  /** The amount printed on the line, before a discount printed under it. */
  amount: string
  /** A discount printed for this line alone, as printed ("-3,90"). Paid = amount minus this. */
  discount: string | null
  price_before_discount: string | null
  /** Names of the fields above that the reader could not read with confidence. */
  unsure: string[]
  suggestion: { item: string | null; product: string | null; category: string | null } | null
}

export type Reading = {
  shop: string | null
  date: string | null
  total: string | null
  lines: Line[]
  /** A discount on the whole receipt, as printed. Not spread over lines. */
  receipt_discount: string | null
  /** Printed lines the reader could not place, word for word. */
  unplaced: string[]
  /** Header fields (shop, date, total) the reader was unsure of. */
  unsure: string[]
}

export type Attempt = {
  ms: number
  /** Until the first byte of the answer. The rest of `ms` is the model thinking and writing. */
  firstByteMs: number | null
  status: number
  text: string
  /** Letters of thinking that came before the text. Tells a model that thinks long from one that is dead. */
  thinkingChars: number
  /** Why the model stopped, as the endpoint names it ("stop", "end_turn", "length", "max_tokens"). */
  stop: string | null
  error: string | null
  usage: unknown
}
export type Result = { reading: Reading | null; attempts: Attempt[] }

export const PROMPT = (
  names: Names,
) => `You read a photo of a shop receipt and return its content as JSON.
The receipt is from Turkmenistan and is printed in Turkmen or Russian. Several photos are parts of ONE long receipt, in order; a line that shows in two photos is one line.

Return ONE JSON object and nothing else: no markdown, no code fence, no comment.

{
  "shop": string | null,              // the shop's name as printed
  "date": string | null,              // YYYY-MM-DD
  "total": string | null,             // the printed total to pay, as printed, e.g. "1 234,50"
  "lines": [
    {
      "printed_text": string,          // the whole text of the goods exactly as printed, same letters, not translated, not tidied, not shortened
      "quantity": string | null,       // as printed, e.g. "2" or "0,456"
      "unit": string | null,           // as printed, e.g. "kg", "şt", "шт", "л"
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
- "printed_text" is the whole text of the goods as printed, in the script it is printed in (Latin stays Latin, Cyrillic stays Cyrillic). A pack size, weight or unit word printed inside it ("... 50.5 GR", "... KG", "... 500 ml") stays in it, and is also copied to "size" or "unit". A text that runs over two rows is one text, joined with one space. Only the columns of quantity, price and amount are left out of it.
- A discount printed under or beside one line belongs to that line: put it in that line's "discount". It is not a line of its own, and "amount" stays the amount printed, not reduced by you.
- A discount on the whole receipt goes in "receipt_discount".
- Lines for tax, cash given, change, card slips and loyalty points are not goods: leave them out.
- "suggestion" names only from the lists below, spelled exactly as there, or null when nothing fits. Do not make up a name.

Items: ${JSON.stringify(names.items)}
Products: ${JSON.stringify(names.products)}
Categories: ${JSON.stringify(names.categories)}`

// ---------- the reply check ----------

const isStr = (v: unknown): v is string => typeof v === 'string'
const isStrOrNull = (v: unknown) => v === null || isStr(v)
const isStrList = (v: unknown) => Array.isArray(v) && v.every(isStr)

/** Returns the reading, or the reason the reply is not one. */
export function checkReply(text: string): { reading: Reading } | { error: string } {
  let raw = text.trim()
  const fence = raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
  if (fence) raw = fence[1]
  if (raw === '') return { error: 'The reply is empty.' }
  let v: any
  try {
    v = JSON.parse(raw)
  } catch (e) {
    return { error: `The reply is not JSON: ${(e as Error).message}` }
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v))
    return { error: 'The reply is not a JSON object.' }
  for (const f of ['shop', 'date', 'total', 'receipt_discount']) {
    if (!isStrOrNull(v[f])) return { error: `"${f}" must be a string or null.` }
  }
  if (v.date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(v.date))
    return { error: `"date" must be YYYY-MM-DD or null.` }
  for (const f of ['unplaced', 'unsure']) {
    if (!isStrList(v[f])) return { error: `"${f}" must be a list of strings.` }
  }
  if (!Array.isArray(v.lines)) return { error: `"lines" must be a list.` }
  for (const [i, l] of v.lines.entries()) {
    const at = `lines[${i}]`
    if (typeof l !== 'object' || l === null) return { error: `${at} must be an object.` }
    if (!isStr(l.printed_text) || l.printed_text === '')
      return { error: `${at}.printed_text must be a string.` }
    if (!isStr(l.amount)) return { error: `${at}.amount must be a string, as printed.` }
    for (const f of [
      'quantity',
      'unit',
      'size',
      'unit_price',
      'discount',
      'price_before_discount',
    ]) {
      if (!isStrOrNull(l[f])) return { error: `${at}.${f} must be a string or null, not a number.` }
    }
    if (!isStrList(l.unsure)) return { error: `${at}.unsure must be a list of strings.` }
    const s = l.suggestion
    if (
      s !== null &&
      (typeof s !== 'object' ||
        !isStrOrNull(s.item) ||
        !isStrOrNull(s.product) ||
        !isStrOrNull(s.category))
    ) {
      return { error: `${at}.suggestion must be null or {item, product, category}.` }
    }
    for (const f of ['amount', 'unit_price', 'discount', 'price_before_discount']) {
      if (l[f] !== null && toMinorUnits(l[f]) === null)
        return { error: `${at}.${f} "${l[f]}" is not an amount.` }
    }
  }
  for (const f of ['total', 'receipt_discount']) {
    if (v[f] !== null && toMinorUnits(v[f]) === null)
      return { error: `"${f}" "${v[f]}" is not an amount.` }
  }
  return { reading: v as Reading }
}

// ---------- printed text to numbers ----------

/** "1 234,50" or "1,234.50" or "12" to 123450, 123450, 1200. Null when it is no amount. */
export function toMinorUnits(printed: string): number | null {
  const n = parse(printed, true)
  return n === null ? null : Math.round(n * 100)
}

/** A printed quantity as a number: "0,456" is 0.456 and "1,234" is 1.234. */
export function toNumber(printed: string): number | null {
  return parse(printed, false)
}

function parse(printed: string, money: boolean): number | null {
  // Receipts also print a minus as "−" or "–".
  // Receipts also print a minus as "−" or "–", and a currency after the number ("70.80 m.").
  const s = printed
    .replace(/[−–]/g, '-')
    .replace(/[^\d.,-]/g, '')
    .replace(/[.,]+$/, '')
  if (!/\d/.test(s)) return null
  const sign = s.startsWith('-') || s.endsWith('-') ? -1 : 1
  const d = s.replace(/-/g, '')
  const last = Math.max(d.lastIndexOf(','), d.lastIndexOf('.'))
  if (last === -1) return sign * Number(d)
  const decimals = d.length - last - 1
  // The last separator is the decimal one, unless it repeats ("1.234.567").
  // A lone separator with three digits after it ("1,234") is ambiguous: in a
  // quantity it is a decimal (a weight, "0,456"); in money it is read as
  // thousands, since money is printed with two decimals or none.
  // OPEN: not seen on a real receipt yet. Check in the ten-receipt run.
  const thousands = money && decimals === 3 && !d.startsWith('0')
  if (decimals === 0 || d.split(d[last]).length > 2 || thousands)
    return sign * Number(d.replace(/[.,]/g, ''))
  const whole = d.slice(0, last).replace(/[.,]/g, '')
  const n = Number(`${whole || '0'}.${d.slice(last + 1)}`)
  return Number.isFinite(n) ? sign * n : null
}

// ---------- the requests ----------

type Message = { role: 'user' | 'assistant'; text: string; photos?: Photo[] }

function headers(e: Endpoint): Record<string, string> {
  const h: Record<string, string> = { 'content-type': 'application/json', ...e.extraHeaders }
  if (e.auth === 'bearer') h.authorization = `Bearer ${e.key}`
  else h['x-api-key'] = e.key
  if (e.style === 'anthropic') h['anthropic-version'] ??= '2023-06-01'
  return h
}

function body(e: Endpoint, messages: Message[]): unknown {
  if (e.style === 'anthropic') {
    return {
      model: e.model,
      max_tokens: 16000,
      stream: true,
      ...(e.effort ? { output_config: { effort: e.effort } } : {}),
      messages: messages.map((m) => ({
        role: m.role,
        content: [
          ...(m.photos ?? []).map((p) => ({
            type: 'image',
            source: { type: 'base64', media_type: p.mediaType, data: p.base64 },
          })),
          { type: 'text', text: m.text },
        ],
      })),
    }
  }
  return {
    model: e.model,
    stream: true,
    stream_options: { include_usage: true },
    ...(e.maxTokens ? { max_tokens: e.maxTokens } : {}),
    ...(e.effort ? { reasoning_effort: e.effort } : {}),
    messages: messages.map((m) => ({
      role: m.role,
      content: m.photos?.length
        ? [
            ...m.photos.map((p) => ({
              type: 'image_url',
              image_url: { url: `data:${p.mediaType};base64,${p.base64}` },
            })),
            { type: 'text', text: m.text },
          ]
        : m.text,
    })),
  }
}

type Answer = { text: string; thinkingChars: number; stop: string | null; usage: unknown }

/**
 * Reads the answer as it is sent, piece by piece (server-sent events).
 * A model may think for minutes; without streaming no byte comes in that
 * time and the connection is dropped (seen: reset after 130 s).
 */
/** Fills `a` as the pieces come, so a stream that breaks off still leaves what came. */
async function readStream(
  e: Endpoint,
  res: Response,
  a: Answer,
  onFirstByte: () => void,
): Promise<void> {
  const take = (data: string) => {
    if (data === '' || data === '[DONE]') return
    const j = JSON.parse(data)
    if (j.error)
      throw new Error(`The endpoint stopped the answer: ${JSON.stringify(j.error).slice(0, 300)}`)
    if (e.style === 'anthropic') {
      if (j.type === 'message_start') a.usage = j.message?.usage ?? null
      if (j.type === 'message_delta') {
        a.usage = { ...(a.usage as object), ...j.usage }
        a.stop = j.delta?.stop_reason ?? a.stop
      }
      if (j.type === 'content_block_delta') {
        a.text += j.delta?.text ?? ''
        a.thinkingChars += (j.delta?.thinking ?? '').length
      }
      return
    }
    if (j.usage) a.usage = j.usage
    const c = j.choices?.[0]
    if (!c) return
    a.stop = c.finish_reason ?? a.stop
    a.text += c.delta?.content ?? ''
    a.thinkingChars += (c.delta?.reasoning_content ?? c.delta?.reasoning ?? '').length
  }
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let rest = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (value) onFirstByte()
    rest += decoder.decode(value, { stream: !done })
    const lines = rest.split('\n')
    rest = done ? '' : lines.pop()!
    for (const line of lines) if (line.startsWith('data:')) take(line.slice(5).trim())
    if (done) return
  }
}

/** One receipt: one request with all its photos, and up to `retries` more when the reply fails the check. */
export async function readReceipt(
  fetchFn: typeof fetch,
  e: Endpoint,
  photos: Photo[],
  names: Names,
  opts: { retries: number; timeoutMs: number },
): Promise<Result> {
  const url = `${e.baseUrl.replace(/\/$/, '')}/${e.style === 'anthropic' ? 'messages' : 'chat/completions'}`
  const messages: Message[] = [{ role: 'user', text: PROMPT(names), photos }]
  const attempts: Attempt[] = []
  for (let i = 0; i <= opts.retries; i++) {
    const started = Date.now()
    let firstByteMs: number | null = null
    let status = 0
    const answer: Answer = { text: '', thinkingChars: 0, stop: null, usage: null }
    const attempt = (error: string | null, text = answer.text): Attempt => ({
      ms: Date.now() - started,
      firstByteMs,
      status,
      text,
      thinkingChars: answer.thinkingChars,
      stop: answer.stop,
      error,
      usage: answer.usage,
    })
    try {
      const res = await fetchFn(url, {
        method: 'POST',
        headers: headers(e),
        body: JSON.stringify(body(e, messages)),
        signal: AbortSignal.timeout(opts.timeoutMs), // from the request to the last byte
      })
      status = res.status
      if (!res.ok) {
        attempts.push(attempt(`HTTP ${status}`, await res.text()))
        return { reading: null, attempts } // an HTTP error is not a wrong format: no retry
      }
      await readStream(e, res, answer, () => (firstByteMs ??= Date.now() - started))
    } catch (err) {
      attempts.push(attempt(`No answer: ${(err as Error).message}`))
      return { reading: null, attempts }
    }
    const { text } = answer
    const checked = checkReply(text)
    if ('reading' in checked) {
      attempts.push(attempt(null))
      return { reading: checked.reading, attempts }
    }
    // An answer cut off at the token limit cannot be fixed by asking again in the same way.
    const cut = answer.stop === 'length' || answer.stop === 'max_tokens'
    const error = cut ? `The answer was cut off (${answer.stop}). ${checked.error}` : checked.error
    attempts.push(attempt(error))
    if (cut) return { reading: null, attempts }
    messages.push({ role: 'assistant', text: text || '(empty)' })
    messages.push({
      role: 'user',
      text: `Your reply failed the check: ${error} Send the whole corrected JSON object and nothing else.`,
    })
  }
  return { reading: null, attempts }
}
