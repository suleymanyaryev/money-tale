// PROTOTYPE. Throwaway code for the ten-receipt test of milestone 12.1.
//
// THE QUESTION: which model reads real receipts in Turkmen and Russian well
// enough to scan with, and on the way: does the JSON shape of reader.ts hold
// what the rules need, how small can the photo be, how often does a reply
// fail the check, and how long does a scan take.
//
// Run:   bun .scratch/receipt-scanning/prototype/run.ts <folder of receipts> [options]
//
// The folder:
//   one image file              = one receipt of one photo (jpg, png, heic, webp)
//   4.1.heic, 4.2.heic          = one long receipt "4", photos in name order
//   one subfolder of images     = one long receipt, photos in name order
//   names.json     (optional)   = { "items": [], "products": [], "categories": [] }
//   expected.json  (optional)   = { "<receipt name>": { "total": "123,45", "lines": 12 } }
//
// Options:
//   --size 1568         longest side of the sent photo in pixels; several: --size 1024,1568
//                       (a photo that is already smaller is sent at its own size)
//   --models a,b        only the models whose name contains one of these
//   --only 4,10         only the receipts with these names
//   --retries 2         extra requests after a reply in a wrong format
//   --timeout 180       seconds per request, from sending it to the last byte of the answer
//   --serial            one model after another, not side by side. Needed with a small OpenRouter
//                       credit: it refuses (402) requests that together could cost more than is left
//   --keep-photos       also write the photos as they were sent into ./out, to look at them
//   --missing-from a,b  folders of earlier runs (under ./out): a receipt and model that has a reading
//                       there at the same size and effort is not asked again. To fill in after
//                       the network or the credit failed, without paying twice
//   --effort low        the effort level sent to every model; left out = provider default
//
// A model runs only when the environment variable of its key is set:
//   OPENCODE_GO_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_API_KEY
// Needs macOS (sips makes the photos smaller) and Bun. Nothing to install.
// Replies are written to ./out beside this file (not committed: receipts are personal).
// A model that fails shows as FAILED in the table; the others go on.

import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
  existsSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join } from 'node:path'
import {
  type Endpoint,
  type Names,
  type Photo,
  type Reading,
  readReceipt,
  toMinorUnits,
  toNumber,
} from './reader.ts'

// ---------- the models to compare ----------

type Model = Omit<Endpoint, 'key'> & { name: string; keyEnv: string }

const session = crypto.randomUUID()
const go = { 'x-opencode-session': session, 'user-agent': 'receipt-reader-prototype/0' }
const GO = 'https://opencode.ai/inference/go'

const MODELS: Model[] = [
  // OpenCode Go. Not reachable from a browser, only from a script or the desktop app's Rust core.
  {
    name: 'go/deepseek-v4.1-flash',
    style: 'openai-chat',
    baseUrl: `${GO}/openai/v1`,
    auth: 'bearer',
    keyEnv: 'OPENCODE_GO_API_KEY',
    model: 'deepseek-v4.1-flash',
    extraHeaders: go,
  },
  {
    name: 'go/kimi-k3.2-flash',
    style: 'openai-chat',
    baseUrl: `${GO}/openai/v1`,
    auth: 'bearer',
    keyEnv: 'OPENCODE_GO_API_KEY',
    model: 'kimi-k3.2-flash',
    extraHeaders: go,
  },
  {
    name: 'go/glm-5.4',
    style: 'openai-chat',
    baseUrl: `${GO}/openai/v1`,
    auth: 'bearer',
    keyEnv: 'OPENCODE_GO_API_KEY',
    model: 'glm-5.4',
    extraHeaders: go,
  },
  {
    name: 'go/qwen3.8-flash',
    style: 'anthropic',
    baseUrl: `${GO}/anthropic/v1`,
    auth: 'bearer',
    keyEnv: 'OPENCODE_GO_API_KEY',
    model: 'qwen3.8-flash',
    extraHeaders: go,
  },
  // Endpoints a browser can reach. Each runs only when its key is set.
  // Both ids are in GET /v1/models (2026-12-29) and read images.
  {
    name: 'anthropic/claude-haiku-5-5',
    style: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    auth: 'x-api-key',
    keyEnv: 'ANTHROPIC_API_KEY',
    model: 'claude-haiku-5-5',
  },
  {
    name: 'anthropic/claude-sonnet-5-6',
    style: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    auth: 'x-api-key',
    keyEnv: 'ANTHROPIC_API_KEY',
    model: 'claude-sonnet-5-6',
  },
  // OpenRouter: image input, cheap. Prices per 1M tokens in/out as listed on 2026-12-29.
  ...[
    'deepseek/deepseek-v4.1-flash-1214', // $0.015 / $0.06. The same model as Go's deepseek-v4.1-flash
    'google/gemini-3.8-flash', //            $0.825 / $4.125
    'google/gemini-3.5-flash-lite', //       $0.30  / $2.50
    'openai/gpt-6-luna', //                  $0.10  / $0.50
    'mistralai/mistral-5-flash', //          $0.084 / $0.24
  ].map((model): Model => ({
    name: `openrouter/${model}`,
    style: 'openai-chat',
    baseUrl: 'https://openrouter.ai/api/v1',
    auth: 'bearer',
    keyEnv: 'OPENROUTER_API_KEY',
    model,
    maxTokens: 8000,
  })),
  // Others, when wanted:
  // { name: "openai/...", style: "openai-chat", baseUrl: "https://api.openai.com/v1", auth: "bearer", keyEnv: "OPENAI_API_KEY", model: "..." },
  // { name: "gemini/...", style: "openai-chat", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", auth: "bearer", keyEnv: "GEMINI_API_KEY", model: "..." },
]

// ---------- arguments ----------

const args = process.argv.slice(2)
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? fallback : args[i + 1]
}
const folder = args.find(
  (a, i) =>
    !a.startsWith('--') &&
    (!args[i - 1]?.startsWith('--') || ['--serial', '--keep-photos'].includes(args[i - 1])),
)
if (!folder) {
  console.error('Give the folder of receipts. See the top of this file.')
  process.exit(1)
}
const sizes = opt('size', '1568').split(',').map(Number)
const modelFilter = opt('models', '').split(',').filter(Boolean)
const only = opt('only', '').split(',').filter(Boolean)
const retries = Number(opt('retries', '2'))
const timeoutMs = Number(opt('timeout', '180')) * 1000
const effort = opt('effort', '') || undefined
const serial = args.includes('--serial')
const keepPhotos = args.includes('--keep-photos')
const fileName = (receipt: string, model: string, size: number) =>
  `${receipt}--${model.replace(/\//g, '_')}--${size}${effort ? `--${effort}` : ''}.json`
const earlier = opt('missing-from', '').split(',').filter(Boolean)
const isDone = (receipt: string, model: string, size: number) =>
  earlier.some((dir) => {
    const p = join(dir, fileName(receipt, model, size))
    return existsSync(p) && JSON.parse(readFileSync(p, 'utf8')).reading !== null
  })

// ---------- the receipts ----------

const IMAGE = /\.(jpe?g|png|heic|webp)$/i
const byName = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })
const groups = new Map<string, string[]>()
for (const n of readdirSync(folder)
  .filter((n) => !n.startsWith('.'))
  .sort(byName)) {
  const p = join(folder, n)
  if (statSync(p).isDirectory()) {
    const files = readdirSync(p)
      .filter((f) => IMAGE.test(f))
      .sort(byName)
      .map((f) => join(p, f))
    if (files.length) groups.set(n, files)
  } else if (IMAGE.test(n)) {
    // "4.1" and "4.2" are photos of the one receipt "4".
    const name = basename(n, extname(n)).replace(/\.\d+$/, '')
    groups.set(name, [...(groups.get(name) ?? []), p])
  }
}
const receipts = [...groups]
  .map(([name, files]) => ({ name, files }))
  .filter((r) => only.length === 0 || only.includes(r.name))

const readJson = (file: string, fallback: unknown) => {
  const p = join(folder, file)
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback
}
const names: Names = readJson('names.json', { items: [], products: [], categories: [] })
const expected: Record<string, { total?: string; lines?: number }> = readJson('expected.json', {})

const models = MODELS.filter((m) => process.env[m.keyEnv]).filter(
  (m) => modelFilter.length === 0 || modelFilter.some((f) => m.name.includes(f)),
)
if (receipts.length === 0 || models.length === 0) {
  console.error(`Nothing to run: ${receipts.length} receipts, ${models.length} models with a key.`)
  process.exit(1)
}

// ---------- making a photo smaller (macOS sips) ----------

const work = mkdtempSync(join(tmpdir(), 'receipt-prototype-'))
function shrink(file: string, size: number): Photo & { bytes: number; px: number } {
  // sips -Z also enlarges, so a photo that is already smaller keeps its size.
  const dims = Bun.spawnSync([
    'sips',
    '-g',
    'pixelWidth',
    '-g',
    'pixelHeight',
    file,
  ]).stdout.toString()
  const longest = Math.max(
    ...[...dims.matchAll(/pixel(?:Width|Height): (\d+)/g)].map((m) => Number(m[1])),
  )
  if (longest > 0) size = Math.min(size, longest)
  const out = join(
    work,
    `${size}-${basename(file, extname(file))}-${Math.random().toString(36).slice(2, 8)}.jpg`,
  )
  const sips = (...a: string[]) => {
    const r = Bun.spawnSync(['sips', ...a, '--out', out])
    if (r.exitCode !== 0) throw new Error(`sips failed on ${file}: ${r.stderr.toString()}`)
  }
  sips('-Z', String(size), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', file)
  // A phone photo lies on its side in the file and carries a flag that says how to turn it.
  // sips keeps both, and not every model follows the flag. So turn the pixels and drop the flag.
  const turn = { 3: '180', 6: '90', 8: '270' }[exifOrientation(readFileSync(out))]
  if (turn) sips('-r', turn, out)
  const bytes = withoutExif(readFileSync(out))
  return {
    mediaType: 'image/jpeg',
    base64: bytes.toString('base64'),
    bytes: bytes.length,
    px: size,
  }
}

/** The segments of a JPEG before its picture data: [marker, start, end]. */
function segments(jpeg: Buffer): [number, number, number][] {
  const list: [number, number, number][] = []
  for (let i = 2; i + 4 <= jpeg.length && jpeg[i] === 0xff && jpeg[i + 1] !== 0xda;) {
    const end = i + 2 + jpeg.readUInt16BE(i + 2)
    list.push([jpeg[i + 1], i, end])
    i = end
  }
  return list
}
const isExif = (jpeg: Buffer, [marker, start]: [number, number, number]) =>
  marker === 0xe1 && jpeg.toString('latin1', start + 4, start + 8) === 'Exif'

function exifOrientation(jpeg: Buffer): number {
  const seg = segments(jpeg).find((s) => isExif(jpeg, s))
  if (!seg) return 1
  const t = jpeg.subarray(seg[1] + 10, seg[2])
  const le = t.toString('latin1', 0, 2) === 'II'
  const u16 = (o: number) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o))
  const ifd = le ? t.readUInt32LE(4) : t.readUInt32BE(4)
  for (let k = 0; k < u16(ifd); k++)
    if (u16(ifd + 2 + 12 * k) === 0x112) return u16(ifd + 2 + 12 * k + 8)
  return 1
}

/** Drops the EXIF block: the turn flag, and with it the phone's place and time. */
function withoutExif(jpeg: Buffer): Buffer {
  const drop = segments(jpeg).filter((s) => isExif(jpeg, s))
  let at = 0
  const parts: Buffer[] = []
  for (const [, start, end] of drop) {
    parts.push(jpeg.subarray(at, start))
    at = end
  }
  return Buffer.concat([...parts, jpeg.subarray(at)])
}

// ---------- what the app would check on a reading ----------

function judge(r: Reading, want?: { total?: string; lines?: number }) {
  // What was paid for a line is its amount minus its own discount.
  const sum = r.lines.reduce(
    (s, l) =>
      s +
      (toMinorUnits(l.amount) ?? 0) -
      Math.abs(l.discount ? (toMinorUnits(l.discount) ?? 0) : 0),
    0,
  )
  const total = r.total === null ? null : toMinorUnits(r.total)
  const discount = r.receipt_discount === null ? 0 : Math.abs(toMinorUnits(r.receipt_discount) ?? 0)
  const mismatch = r.lines.filter((l) => {
    if (l.quantity === null || l.unit_price === null) return false
    const q = toNumber(l.quantity)
    const p = toMinorUnits(l.unit_price)
    const a = toMinorUnits(l.amount)
    return q === null || p === null || a === null || Math.abs(Math.round(q * p) - a) > 1
  }).length
  return {
    lines: r.lines.length,
    linesOk:
      want?.lines === undefined ? '' : r.lines.length === want.lines ? 'yes' : `want ${want.lines}`,
    total: r.total ?? 'none',
    totalOk:
      want?.total === undefined
        ? ''
        : total === toMinorUnits(want.total)
          ? 'yes'
          : `want ${want.total}`,
    sumIsTotal:
      total === null
        ? 'no total'
        : sum - discount === total || sum === total
          ? 'yes'
          : `off ${(sum - total) / 100}`,
    qtyPriceMismatch: mismatch,
    lineDiscounts: r.lines.filter((l) => l.discount).length,
    receiptDiscount: r.receipt_discount ?? '',
    unsure: r.unsure.length + r.lines.filter((l) => l.unsure.length > 0).length,
    unplaced: r.unplaced.length,
    suggested: r.lines.filter((l) => l.suggestion?.item || l.suggestion?.category).length,
  }
}

// ---------- the run ----------

const outDir = join(import.meta.dir, 'out', new Date().toISOString().replace(/[:.]/g, '-'))
mkdirSync(outDir, { recursive: true })
console.log(
  `${receipts.length} receipts, ${models.length} models, sizes ${sizes.join(', ')}, up to ${retries} retries, effort ${effort ?? 'provider default'}`,
)
console.log(
  `names sent: ${names.items.length} items, ${names.products.length} products, ${names.categories.length} categories\n`,
)

const rows: Record<string, unknown>[] = []
for (const size of sizes) {
  for (const receipt of receipts) {
    let photos: ReturnType<typeof shrink>[]
    try {
      photos = receipt.files.map((f) => shrink(f, size))
    } catch (err) {
      console.log(`SKIPPED: ${receipt.name}: ${(err as Error).message}`)
      continue
    }
    if (keepPhotos)
      photos.forEach((p, i) =>
        writeFileSync(
          join(outDir, `${receipt.name}--${size}--${i + 1}.jpg`),
          Buffer.from(p.base64, 'base64'),
        ),
      )
    const kb = Math.round(photos.reduce((s, p) => s + p.bytes, 0) / 1024)
    const px = Math.max(...photos.map((p) => p.px))
    // The models of one receipt run side by side (with --serial one by one); receipts run one after another.
    const todo = models.filter((m) => !isDone(receipt.name, m.name, size))
    if (todo.length === 0) continue
    const one = async (m: Model) => {
      const endpoint: Endpoint = { ...m, key: process.env[m.keyEnv]!, effort }
      const result = await readReceipt(fetch, endpoint, photos, names, {
        retries,
        timeoutMs,
      }).catch((err): Awaited<ReturnType<typeof readReceipt>> => ({
        reading: null,
        attempts: [
          {
            ms: 0,
            firstByteMs: null,
            status: 0,
            text: '',
            thinkingChars: 0,
            stop: null,
            error: `Script error: ${err}`,
            usage: null,
          },
        ],
      }))
      return { m, result }
    }
    const results: Awaited<ReturnType<typeof one>>[] = []
    if (serial) for (const m of todo) results.push(await one(m))
    else results.push(...(await Promise.all(todo.map(one))))
    for (const { m, result } of results) {
      const last = result.attempts.at(-1)!
      const seconds = (result.attempts.reduce((s, a) => s + a.ms, 0) / 1000).toFixed(1)
      writeFileSync(
        join(outDir, fileName(receipt.name, m.name, size)),
        JSON.stringify(
          { receipt: receipt.name, model: m.name, size, effort: effort ?? null, ...result },
          null,
          2,
        ),
      )
      rows.push({
        receipt: receipt.name,
        photos: photos.length,
        px,
        kB: kb,
        model: m.name,
        s: seconds,
        firstByte: last.firstByteMs === null ? '' : (last.firstByteMs / 1000).toFixed(1),
        requests: result.attempts.length,
        ...(result.reading
          ? { result: 'read', ...judge(result.reading, expected[receipt.name]) }
          : {
              result: `FAILED: ${last.error}${last.status >= 400 ? ` ${last.text.slice(0, 160)}` : ''}`,
            }),
        usage: JSON.stringify(last.usage ?? ''),
      })
    }
    console.log(`done: ${receipt.name} at ${size}px`)
  }
}

console.log()
console.table(rows.map(({ usage: _usage, ...r }) => r))
console.log('\nTokens and cost of the last request of each scan, as the endpoint reports them:')
for (const r of rows) console.log(`  ${r.receipt}  ${r.model}  ${r.px}px  ${r.usage}`)
console.log(`\nFull replies, with every attempt: ${outDir}`)
