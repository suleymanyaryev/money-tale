import { currencies, type CurrencyCode } from '@/shared/money/currencies'

interface CurrencyOptionsProps {
  value: CurrencyCode | undefined
  onChange: (code: CurrencyCode) => void
  /** Moves the focus to the chosen row when the page opens. */
  autoFocus?: boolean
  disabled?: boolean
}

export function CurrencyOptions({ value, onChange, autoFocus, disabled }: CurrencyOptionsProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-surface">
      {currencies.map(({ code, name }) => (
        <label
          key={code}
          className="flex min-h-11 items-center gap-3 border-b border-edge px-4 last:border-0 hover:bg-tint has-checked:bg-tint has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name="currency"
            className="accent-(--color-action) outline-none"
            checked={value === code}
            autoFocus={autoFocus && value === code}
            disabled={disabled}
            onChange={() => onChange(code)}
          />
          <span className="w-10">{code}</span>
          <span className="font-normal text-muted">{name}</span>
        </label>
      ))}
    </div>
  )
}
