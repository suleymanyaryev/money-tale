import { useState } from 'react'
import { FirstStartRestore } from '@/features/backup'
import { exitProfile, useExitKey } from '@/features/profiles'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { useSaveMainCurrency } from '../hooks/use-save-main-currency'
import { CurrencyOptions } from './currency-options'

export function FirstStart({ onStarted }: { onStarted: () => void }) {
  const [choice, setChoice] = useState<CurrencyCode>('TMT')
  useExitKey()
  const { saving, failed, save } = useSaveMainCurrency()

  return (
    <ScrollArea className="h-full">
      <form
        className="mx-auto grid w-full max-w-sm gap-5 p-6 lg:my-[10vh]"
        onSubmit={(event) => {
          event.preventDefault()
          void save(choice).then((saved) => saved && onStarted())
        }}
      >
        <div>
          <h1 className="text-xl font-bold">Choose your main currency</h1>
          <p className="mt-1 text-muted">
            All totals are shown in it. It is locked after your first transaction, so choose with
            care.
          </p>
        </div>
        <CurrencyOptions value={choice} onChange={setChoice} autoFocus />
        {failed && (
          <p role="alert" className="text-danger">
            Your choice could not be saved. Try again.
          </p>
        )}
        <Button primary type="submit" disabled={saving} className="justify-center">
          Continue with {choice}
        </Button>
        <FirstStartRestore />
        <Button onClick={exitProfile} className="justify-center">
          Exit profile
          <KeyPill command="exit-profile" />
        </Button>
      </form>
    </ScrollArea>
  )
}
