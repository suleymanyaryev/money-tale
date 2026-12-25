import { DesktopCombobox, type ComboboxProps } from './desktop-combobox'
import { NativeSelect } from './native-select'
import { useDesktop } from './use-desktop'

export function Combobox(props: ComboboxProps) {
  return useDesktop() ? <DesktopCombobox {...props} /> : <NativeSelect {...props} />
}
