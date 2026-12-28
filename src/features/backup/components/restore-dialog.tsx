import { Dialog } from '@base-ui/react/dialog'
import { useId, useRef } from 'react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { dateTimeText, dayText } from '@/shared/date/calendar-date'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { cn } from '@/shared/lib/cn'
import { countText } from '@/shared/lib/count-text'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { RestoreCheck } from '../logic/restore-check'
import { BackupPassword } from './backup-password'

const refusals = {
  'not-backup': 'This is not a Money Tale backup.',
  damaged: 'This backup is damaged.',
  newer: 'This backup is from a newer version of Money Tale. Update the app first.',
}

interface RestoreDialogProps {
  /** None yet for a protected file, whose password is asked first. */
  check: RestoreCheck | undefined
  /** False when the app is empty, as there is nothing to keep a copy of. */
  savesCopy: boolean
  onCancel: () => void
  onRestore: () => void
  onPassword: (password: string) => Promise<boolean>
}

/** Mount it while a chosen file waits for an answer. */
export function RestoreDialog({
  check,
  savesCopy,
  onCancel,
  onRestore,
  onPassword,
}: RestoreDialogProps) {
  useHoldShortcuts()
  const passwordFormId = useId()
  // The keyboard starts here, so that Enter alone never replaces the data.
  const cancelRef = useRef<HTMLButtonElement>(null)
  // And here once the password gives way to what the file holds, as its field goes away.
  const answer = async (password: string) => {
    const opened = await onPassword(password)
    if (opened) {
      cancelRef.current?.focus()
    }
    return opened
  }

  return (
    <Dialog.Root open onOpenChange={onCancel}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup
          // With no summary yet, the first field: the password.
          initialFocus={check && cancelRef}
          className="fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-md flex-col overflow-hidden rounded-xl border border-field bg-page"
        >
          <ScrollArea>
            <div className="grid gap-3 p-4">
              <Dialog.Title className="text-lg font-bold">{titleOf(check)}</Dialog.Title>
              {!check && <BackupPassword id={passwordFormId} onSubmit={answer} />}
              {check?.ok && <Summary summary={check.summary} savesCopy={savesCopy} />}
              {check?.ok === false && (
                <Dialog.Description>
                  {refusals[check.refusal]} Nothing was changed.
                </Dialog.Description>
              )}
            </div>
            <div className="sticky bottom-0 flex justify-end gap-2 border-t border-edge bg-page p-3">
              <Button ref={cancelRef} onClick={onCancel}>
                {check?.ok === false ? 'Close' : 'Cancel'}
              </Button>
              {!check && (
                <Button primary type="submit" form={passwordFormId}>
                  Open
                </Button>
              )}
              {check?.ok && (
                <Button primary onClick={onRestore}>
                  Restore
                </Button>
              )}
            </div>
          </ScrollArea>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function titleOf(check: RestoreCheck | undefined) {
  if (!check) {
    return 'Protected backup'
  }
  return check.ok ? 'Restore this backup?' : 'Can’t restore this file'
}

type SummaryProps = Pick<RestoreDialogProps, 'savesCopy'> & {
  summary: Extract<RestoreCheck, { ok: true }>['summary']
}

function Summary({ summary, savesCopy }: SummaryProps) {
  const { madeAt, transactions, wallets, lastTransaction } = summary
  return (
    <>
      <Dialog.Description>
        Restore replaces everything in Money Tale with this file.
        {savesCopy &&
          ` A safety copy of the data you have now is ${isDesktopApp ? 'saved in Downloads' : 'downloaded'} first.`}
      </Dialog.Description>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
        <dt className="text-muted">Made on</dt>
        <dd className="text-right">{dateTimeText(madeAt)}</dd>
        <dt className="text-muted">Transactions</dt>
        <dd className="text-right tabular-nums">{countText(transactions)}</dd>
        <dt className="text-muted">Last transaction</dt>
        <dd className="text-right">{lastTransaction ? dayText(lastTransaction) : 'None'}</dd>
      </dl>
      {wallets.length > 0 && (
        <div>
          <h3 className="font-semibold">Wallets</h3>
          <ul>
            {wallets.map(({ id, name, balance, currency }) => (
              <li key={id} className="flex justify-between gap-4 border-b border-edge py-1.5">
                <span className="min-w-0 wrap-break-word">{name}</span>
                <span
                  className={cn('whitespace-nowrap tabular-nums', balance < 0 && 'text-danger')}
                >
                  {minusOnlyAmount(balance, currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
