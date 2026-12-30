import { showMessage } from '@/shared/undo/undo-store'
import type { CellChange, GridRow } from '../logic/cell-value'
import { followHeader, type LineValues } from '../logic/grid-rows'
import { changesLines } from '../logic/slip'
import type { Wallet } from '../logic/wallet'
import { useEntered } from '../stores/entered'
import { useReceiptSwitch } from '../stores/receipt-switch'

/** How long after its write a receipt or its header may take to show, in milliseconds. */
export const showLimit = 1000

/** Holds lines until the screen shows the change. `row` is the header on the screen, for what a line can have its own of. */
export function trackHeaderChange(
  kept: Promise<CellChange | undefined>,
  row: LineValues = {},
  wallets: Wallet[] = [],
) {
  const key = Symbol('header change')
  const done = settle(key, kept, row, wallets)
  useReceiptSwitch.setState(({ header }) => ({ header: [...header, { key, done }] }))
}

/** A rate is of one currency, so the rows that follow the header to a wallet of another lose theirs. */
export function withRateOfWallet(
  change: CellChange,
  oldWalletId: string | undefined,
  wallets: Wallet[],
): CellChange {
  const currencyOf = (walletId: string | undefined) =>
    wallets.find(({ id }) => id === walletId)?.currency
  const isOtherCurrency =
    change.walletId !== undefined && currencyOf(change.walletId) !== currencyOf(oldWalletId)
  return { ...change, ...(isOtherCurrency && { rate: null }) }
}

async function settle(
  key: symbol,
  kept: Promise<CellChange | undefined>,
  row: LineValues,
  wallets: Wallet[],
) {
  const stored = await kept
  if (!stored || !changesLines(stored)) {
    useReceiptSwitch.setState(({ header }) => ({
      header: header.filter((other) => other.key !== key),
    }))
    return
  }
  const { header } = useReceiptSwitch.getState()
  // The screen may not show the changes before this one yet either.
  const old = { ...row }
  for (const earlier of header) {
    Object.assign(old, earlier.change)
  }
  const change = withRateOfWallet(stored, old.walletId, wallets)
  useEntered.setState(({ empty }) => ({
    empty: Object.fromEntries(
      Object.entries(empty).map(([id, unsaved]) => [
        id,
        unsaved.onReceipt ? followHeader(unsaved, old, change) : unsaved,
      ]),
    ),
  }))
  useReceiptSwitch.setState({
    header: header.map((other) => (other.key === key ? { ...other, change } : other)),
  })
  setTimeout(() => giveUp(key), showLimit)
  return { old, change }
}

function giveUp(key: symbol) {
  const { header, enterWaits } = useReceiptSwitch.getState()
  if (header.every((other) => other.key !== key)) {
    return
  }
  useReceiptSwitch.setState({ header: [], enterWaits: false })
  if (enterWaits) {
    showMessage(
      'Nothing saved. The change of the receipt did not show. It may have been changed in another tab.',
    )
  }
}

/** The row as the changes of the header under way leave it, which the screen may not show yet. */
export async function afterHeaderChanges(row: GridRow) {
  let after = row
  for (const { done } of useReceiptSwitch.getState().header) {
    const stored = await done
    after = stored ? followHeader(after, stored.old, stored.change) : after
  }
  return after
}
