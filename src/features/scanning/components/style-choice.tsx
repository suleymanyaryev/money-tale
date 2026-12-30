import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { styleTexts } from '../logic/style-texts'

type Style = ScanningEndpoint['style']

interface StyleChoiceProps {
  value: Style
  onChange: (style: Style) => void
}

export function StyleChoice({ value, onChange }: StyleChoiceProps) {
  return (
    <fieldset>
      <legend className="mb-1">API style</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(styleTexts) as Style[]).map((style) => (
          <label
            key={style}
            className="flex min-h-11 items-center gap-2 rounded-ui border border-field bg-surface px-3 has-checked:border-accent has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent lg:min-h-9"
          >
            <input
              type="radio"
              name="api-style"
              className="accent-(--color-action) outline-none"
              checked={value === style}
              onChange={() => onChange(style)}
            />
            {styleTexts[style].name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
