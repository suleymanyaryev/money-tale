import { useId, useRef } from 'react'
import { dateTimeText, dayText } from '@/shared/date/calendar-date'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { cn } from '@/shared/lib/cn'
import { countText } from '@/shared/lib/count-text'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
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
  restoring?: boolean
  onCancel: () => void
  onRestore: () => void
  onPassword: (password: string) => Promise<boolean>
}

/** Mount it while a chosen file waits for an answer. */
export function RestoreDialog({
  check,
  savesCopy,
  restoring,
  onCancel,
  onRestore,
  onPassword,
}: RestoreDialogProps) {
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
    <Dialog
      title={titleOf(check)}
      description={descriptionOf(check, savesCopy)}
      // With no summary yet, the first field: the password.
      initialFocus={check && cancelRef}
      onClose={onCancel}
      footer={
        <>
          {/* `busy`: the keyboard stays on the button it is on, and so in the dialog. */}
          <Button ref={cancelRef} busy={restoring} onClick={onCancel}>
            {check?.ok === false ? 'Close' : 'Cancel'}
          </Button>
          {!check && (
            <Button primary type="submit" form={passwordFormId}>
              Open
            </Button>
          )}
          {check?.ok && (
            <Button primary busy={restoring} onClick={onRestore}>
              {restoring ? 'Restoring…' : 'Restore'}
            </Button>
          )}
        </>
      }
    >
      {!check && <BackupPassword id={passwordFormId} onSubmit={answer} />}
      {check?.ok && <Summary summary={check.summary} />}
    </Dialog>
  )
}

function titleOf(check: RestoreCheck | undefined) {
  if (!check) {
    return 'Protected backup'
  }
  return check.ok ? 'Restore this backup?' : 'Can’t restore this file'
}

/** None for the password step. */
function descriptionOf(check: RestoreCheck | undefined, savesCopy: boolean) {
  if (!check) {
    return undefined
  }
  if (!check.ok) {
    return `${refusals[check.refusal]} Nothing was changed.`
  }
  const replaces = 'Restore replaces everything in Money Tale with this file.'
  const copy = `A safety copy of the data you have now is ${isDesktopApp ? 'saved in Downloads' : 'downloaded'} first.`
  return savesCopy ? `${replaces} ${copy}` : replaces
}

function Summary({ summary }: { summary: Extract<RestoreCheck, { ok: true }>['summary'] }) {
  const { madeAt, transactions, wallets, lastTransaction } = summary
  return (
    <>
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
