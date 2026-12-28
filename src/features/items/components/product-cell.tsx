import { useId, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { FieldError } from '@/shared/ui/field-error'

interface ProductCellProps {
  label: string
  stored: string
  placeholder?: string
  /** Gives the reason when the text is refused. */
  onSave: (text: string) => Promise<string | undefined>
  className?: string
}

/** Saved when it is left, or with Enter. A refused text stays in it with the reason. */
export function ProductCell({ label, stored, placeholder, onSave, className }: ProductCellProps) {
  const id = useId()
  const [typed, setTyped] = useState<string>()
  const [refusal, setRefusal] = useState<string>()

  async function save() {
    if (typed === undefined) {
      return
    }
    const reason = typed.trim() === stored ? undefined : await onSave(typed)
    setRefusal(reason)
    if (!reason) {
      // Letters typed while it was being saved stay.
      setTyped((now) => (now === typed ? undefined : now))
    }
  }

  return (
    <>
      <input
        aria-label={label}
        aria-invalid={refusal ? true : undefined}
        aria-describedby={refusal ? id : undefined}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        value={typed ?? stored}
        onChange={(event) => {
          setTyped(event.target.value)
          setRefusal(undefined)
        }}
        onBlur={() => void save()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            void save()
          } else if (event.key === 'Escape') {
            setTyped(undefined)
            setRefusal(undefined)
          }
        }}
        className={cn(
          'min-h-11 w-full min-w-0 rounded-sm border border-field bg-surface px-2 placeholder:text-muted aria-invalid:border-danger lg:min-h-8 lg:border-transparent lg:bg-transparent lg:hover:border-field lg:focus:border-field lg:focus:bg-surface',
          className,
        )}
      />
      {refusal && (
        <FieldError id={id} className="px-2 pb-1">
          {refusal}
        </FieldError>
      )}
    </>
  )
}
