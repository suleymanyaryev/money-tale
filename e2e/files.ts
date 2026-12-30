import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { FileChooser, Page, TestInfo } from '@playwright/test'

export async function command(page: Page, title: string) {
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type(title)
  await page.keyboard.press('Enter')
}

export async function download(page: Page, info: TestInfo, act: () => Promise<unknown>) {
  const started = page.waitForEvent('download')
  await act()
  const file = await started
  // A folder of its own, as two backups of one day have the same name.
  const path = info.outputPath(randomUUID(), file.suggestedFilename())
  await file.saveAs(path)
  return { name: file.suggestedFilename(), path, text: await readFile(path, 'utf8') }
}

export async function choose(
  page: Page,
  file: Parameters<FileChooser['setFiles']>[0],
  open: () => Promise<unknown>,
) {
  const chooser = page.waitForEvent('filechooser')
  await open()
  const field = await chooser
  await field.setFiles(file)
}
