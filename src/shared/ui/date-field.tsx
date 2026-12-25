import { DesktopDateField, type DateFieldProps } from './desktop-date-field'
import { TextField } from './text-field'
import { useDesktop } from './use-desktop'

export function DateField({ earliest, ...props }: DateFieldProps) {
  return useDesktop() ? (
    <DesktopDateField earliest={earliest} {...props} />
  ) : (
    <TextField type="date" {...props} onChange={(event) => props.onChange(event.target.value)} />
  )
}
