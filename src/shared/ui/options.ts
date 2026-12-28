import type { Ref } from 'react'

export interface SelectOption {
  value: string
  label: string
  /** Muted, on the right, such as the balance of a wallet. Phones do not show it. */
  detail?: string
}

interface SelectGroup {
  label: string
  options: SelectOption[]
}

/** What a select has in both of its forms, and what a `Controller` of react-hook-form gives it. */
export interface SelectControl {
  label: string
  value: string
  onChange: (value: string) => void
  /** Shown while no option is chosen, and cannot be chosen itself. */
  placeholder?: string
  name?: string
  onBlur?: () => void
  disabled?: boolean
  /** Why the choice was refused. Shown under the control. */
  error?: string
  'aria-describedby'?: string
  ref?: Ref<HTMLElement>
}

export interface SelectProps extends SelectControl {
  id?: string
  /** The label then only names the control. */
  hideLabel?: boolean
  options: (SelectOption | SelectGroup)[]
}
