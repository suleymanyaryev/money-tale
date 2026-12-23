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
    <input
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
      className="min-h-11 w-full min-w-0 flex-1 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-9"
    />
  )
}
