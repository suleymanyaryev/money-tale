/* What `evaluate` takes runs in the page, which has the globals of a browser. */
/* eslint-disable unicorn/isolated-functions */
import { readFile, writeFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { continueWithTmt } from './server'
import { fillDatabase } from './speed-data'

interface ProfileList {
  profiles: { file: string }[]
}

/** The database is a plain file, and no page of the app may have it open. */
async function fill(page: Page, url: string, path: string) {
  await page.goto(`${url}/icons/app-icon-rounded-192.png`)
  const file = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('profiles')!) as ProfileList).profiles[0]!.file,
  )
  const made = await page.evaluate(async (name) => {
    const root = await navigator.storage.getDirectory()
    const handle = await root.getFileHandle(name)
    const stored = await handle.getFile()
    return [...new Uint8Array(await stored.arrayBuffer())]
  }, file)
  await writeFile(path, Buffer.from(made))
  const database = fillDatabase(path, new Date().toLocaleDateString('en-CA'))
  database.close()
  const filled = await readFile(path, 'base64')
  await page.evaluate(
    async ({ name, filled }) => {
      const root = await navigator.storage.getDirectory()
      const handle = await root.getFileHandle(name)
      const content = await fetch(`data:;base64,${filled}`)
      await content.body!.pipeTo(await handle.createWritable())
    },
    { name: file, filled },
  )
}

/** Opens the built app on a first profile that holds 20,000 transactions. `path` is a file it may write. */
export async function openFilledApp(page: Page, url: string, path: string) {
  await page.goto(url)
  await continueWithTmt(page)
  await fill(page, url, path)
  await page.goto(url)
}
