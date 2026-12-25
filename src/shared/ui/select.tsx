import { DesktopSelect } from './desktop-select'
import { NativeSelect } from './native-select'
import type { SelectProps } from './options'
import { useDesktop } from './use-desktop'

export function Select(props: SelectProps) {
  return useDesktop() ? <DesktopSelect {...props} /> : <NativeSelect {...props} />
}
