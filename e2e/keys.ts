import type { Page } from '@playwright/test'

export async function prefix(page: Page, key: string) {
  await page.keyboard.press('Control+b')
  await page.keyboard.press(key)
}
