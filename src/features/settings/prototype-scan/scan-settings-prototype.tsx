// PROTOTYPE (receipt scanning, milestone 12.1): throwaway, to pick the look. Three variants of the
// group "Receipt scanning" in Settings, switched by `?variant=A|B|C` and `&state=`, with the
// floating bar. The endpoint is faked: no request, nothing stored.
// Hook: `SettingsPage` mounts this once. Delete the folder and that line.
import { PrototypeBar, useProto } from '@/shared/prototype-scan/prototype-bar'
import { settingStates, useFakeEndpoint } from './fake-endpoint'
import { VariantA } from './variant-a'
import { VariantB } from './variant-b'
import { VariantC } from './variant-c'
import { VariantD } from './variant-d'

const variants = [
  { key: 'A', name: 'Rows' },
  { key: 'B', name: 'Steps' },
  { key: 'C', name: 'One row and a dialog' },
  { key: 'D', name: 'One row, steps in a dialog' },
]

function Variants({ variant, state }: { variant: string; state: string }) {
  const fake = useFakeEndpoint(state)
  if (variant === 'B') {
    return <VariantB fake={fake} />
  }
  if (variant === 'C') {
    return <VariantC fake={fake} startOpen={!['empty', 'ready'].includes(state)} />
  }
  if (variant === 'D') {
    return <VariantD fake={fake} />
  }
  return <VariantA fake={fake} />
}

export function ScanSettingsPrototype() {
  const { variant, state = 'empty' } = useProto()
  if (!variant) {
    return null
  }
  return (
    <div id="proto-scan-settings" className="scroll-mt-4">
      <Variants key={variant + state} variant={variant} state={state} />
      <PrototypeBar
        variants={variants}
        states={settingStates}
        flags={[{ key: 'closed', name: 'D: dialog closed' }]}
      />
    </div>
  )
}
