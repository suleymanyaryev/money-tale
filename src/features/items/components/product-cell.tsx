import { useId, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'

/** The reason alone, or with a button that makes what is missing and saves again. */
export type CellRefusal = string | { reason: string; label: string; fix: () => CellAnswer }

/** Undefined when it is saved. */
export type CellAnswer = Promise<CellRefusal | undefined>

interface ProductCellProps {
  label: string
  stored: string
  placeholder?: string
  onSave: (text: string) => CellAnswer
  className?: string
}

/** Saved when it is left, or with Enter. A refused text stays in it with the reason. */
export function ProductCell({ label, stored, placeholder, onSave, className }: ProductCellProps) {
  const id = useId()
  const [typed, setTyped] = useState<string>()
  const [refusal, setRefusal] = useState<CellRefusal>()
  const [fixing, setFixing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const fixRef = useRef<HTMLButtonElement>(null)
  const offer = typeof refusal === 'object' ? refusal : undefined

  function show(text: string, answer: CellRefusal | undefined) {
    // Letters typed while it was being saved stay, and the answer is not about them.
    if (inputRef.current?.value !== text) {
      return
    }
    setRefusal(answer)
    if (!answer) {
      setTyped(undefined)
    }
  }

  async function save() {
    if (typed !== undefined) {
      show(typed, typed.trim() === stored ? undefined : await onSave(typed))
    }
  }

  async function takeOffer(text: string, fix: () => CellAnswer) {
    setFixing(true)
    const answer = await fix()
    setFixing(false)
    // The button goes unless there is another offer, and must not take the keyboard with it.
    if (typeof answer !== 'object' && document.activeElement === fixRef.current) {
      inputRef.current?.focus()
    }
    show(text, answer)
  }

  return (
    <>
      <input
        ref={inputRef}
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
          {typeof refusal === 'object' ? refusal.reason : refusal}
        </FieldError>
      )}
      {offer && typed !== undefined && (
        <Button
          ref={fixRef}
          busy={fixing}
          className="max-w-full px-2 text-left wrap-anywhere whitespace-normal"
          onClick={() => void takeOffer(typed, offer.fix)}
        >
          {offer.label}
        </Button>
      )}
    </>
  )
}
