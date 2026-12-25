import { expect, type Page } from '@playwright/test'

export async function prefix(page: Page, key: string) {
  await page.keyboard.press('Control+b')
  await page.keyboard.press(key)
}

/** Each wallet with its balance, as in the open list of the wallet shown. */
export async function expectWallets(page: Page, wallets: string[]) {
  await prefix(page, 'v')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('listbox').getByRole('option')).toHaveText([
    'All wallets',
    ...wallets,
  ])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  // From the first stop of the list pane to its last, so that the pane goes on from a row.
  await page.keyboard.press('Shift+Tab')
}
