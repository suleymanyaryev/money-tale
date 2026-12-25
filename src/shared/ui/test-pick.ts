import { screen, waitFor, within } from '@testing-library/react'

interface User {
  click: (element: Element) => Promise<void>
}

const closed = () =>
  waitFor(() => {
    if (screen.queryByRole('listbox')) {
      throw new Error('The list is still open.')
    }
  })

export async function pick(user: User, control: HTMLElement, option: string | RegExp) {
  await user.click(control)
  await user.click(await screen.findByRole('option', { name: option }))
  await closed()
}

export async function offered(
  user: User & { keyboard: (keys: string) => Promise<void> },
  control: HTMLElement,
) {
  await user.click(control)
  // The page may have the options of a browser's select too.
  const options = within(await screen.findByRole('listbox')).getAllByRole('option')
  const texts = options.map(({ textContent }) => textContent)
  await user.keyboard('{Escape}')
  await closed()
  return texts
}

export const shownIn = (control: HTMLElement) =>
  control instanceof HTMLInputElement ? control.value : control.textContent
