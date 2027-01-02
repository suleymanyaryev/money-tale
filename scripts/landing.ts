/**
 * Builds the landing page into landing/dist, and with --serve shows it at http://localhost:4174.
 *
 *   pnpm landing:build
 *   pnpm landing:preview
 *
 * The page is plain files in landing/. The build copies them, and adds what the page shares with
 * the app: the brand's tokens, mark and favicon from docs/branding, and the font from its package.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')

/** What the page takes from outside landing/, by the folder it comes from. */
const shared: [folder: string, files: string[]][] = [
  [
    'docs/branding',
    ['tokens.css', 'favicon.svg', 'favicon-32.png', 'mark-color.svg', 'mark-on-dark.svg'],
  ],
  ['node_modules/@fontsource-variable/onest/files', ['onest-latin-wght-normal.woff2']],
]

export function buildLanding(out: string) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const name of ['index.html', '404.html', 'style.css', 'shots']) {
    cpSync(path.join(root, 'landing', name), path.join(out, name), { recursive: true })
  }
  for (const [folder, files] of shared) {
    for (const file of files) {
      cpSync(path.join(root, folder, file), path.join(out, file))
    }
  }
}

const types: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** Serves the built page the way Cloudflare Pages does: an unknown address gets 404.html. */
function serve(folder: string, port: number) {
  createServer((request, response) => {
    const address = path.normalize(new URL(request.url ?? '/', 'http://localhost').pathname)
    const file = path.join(folder, address.endsWith('/') ? `${address}index.html` : address)
    const found = existsSync(file) && path.extname(file) !== ''
    const served = found ? file : path.join(folder, '404.html')
    response
      .writeHead(found ? 200 : 404, { 'content-type': types[path.extname(served)] ?? 'text/plain' })
      .end(readFileSync(served))
  }).listen(port, '127.0.0.1', () => {
    console.log(`The landing page is at http://localhost:${port}`)
  })
}

if (import.meta.main) {
  const out = path.join(root, 'landing/dist')
  buildLanding(out)
  console.log(`Built ${path.relative(root, out)}`)
  if (process.argv.includes('--serve')) {
    serve(out, 4174)
  }
}
