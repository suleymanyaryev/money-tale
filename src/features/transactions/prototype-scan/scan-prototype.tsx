// PROTOTYPE (receipt scanning, milestone 12.1): throwaway, to pick the look. Three variants of the
// scan in the entering place, on the transactions page, switched by `?variant=A|B|C` and
// `&state=`, with the floating bar. Only made-up data, no request, nothing stored.
// Hook: `AddPane` wraps what it draws in this. Delete the folder and that wrap.
import type { ReactNode } from 'react'
import { PrototypeBar, useProto } from '@/shared/prototype-scan/prototype-bar'
import { states } from './fake'
import { VariantA } from './variant-a'
import { VariantB } from './variant-b'
import { VariantC } from './variant-c'

const variants = [
  { key: 'A', name: 'Photo column', Variant: VariantA },
  { key: 'B', name: 'Lens and checklist', Variant: VariantB },
  { key: 'C', name: 'Photo takes the list', Variant: VariantC },
]

interface ScanPrototypeProps {
  /** The name of the wallet used last. */
  wallet: string
  children: ReactNode
}

export function ScanPrototype({ wallet, children }: ScanPrototypeProps) {
  const { variant, state = 'proposal', flags } = useProto()
  if (!variant) {
    return children
  }
  const { key, Variant } = variants.find((found) => found.key === variant) ?? variants[0]!
  return (
    <>
      {state === 'off' ? (
        children
      ) : (
        <Variant key={key + state} state={state} wallet={wallet} newShop={flags.shop ?? false} real={children} />
      )}
      <PrototypeBar variants={variants} states={states} flags={[
          { key: 'shop', name: 'new shop' },
          { key: 'photo', name: 'B: whole photo' },
        ]} />
    </>
  )
}
