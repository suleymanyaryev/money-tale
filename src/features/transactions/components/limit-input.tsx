import { TextInput } from '@/shared/ui/text-input'

interface LimitInputProps {
  label: string
  placeholder: string
  text: string
  isDecimal: boolean
  /** The text is there, and is no value. */
  isUnread: boolean
  /** Set once it is refused. */
  reasonId: string | undefined
  onType: (text: string) => void
  onRefuse: () => void
}

export function LimitInput({
  label,
  placeholder,
  text,
  isDecimal,
  isUnread,
  reasonId,
  onType,
  onRefuse,
}: LimitInputProps) {
  return (
    <TextInput
      type="text"
      aria-label={label}
      aria-invalid={reasonId ? true : undefined}
      aria-describedby={reasonId}
      inputMode={isDecimal ? 'decimal' : undefined}
      autoComplete="off"
      placeholder={placeholder}
      value={text}
      onChange={(event) => onType(event.target.value)}
      onKeyDown={(event) => {
        if (!isUnread || event.key !== 'Enter') {
          return
        }
        event.preventDefault()
        onRefuse()
      }}
      onBlur={() => isUnread && onRefuse()}
      className="w-full flex-1"
    />
  )
}
