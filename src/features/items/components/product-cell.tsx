import { useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { isLeavingPage } from '@/shared/ui/leaving-page'
import { showMessage } from '@/shared/undo/undo-store'
import { useShownRefusal } from '../hooks/use-shown-refusal'
import { pressEnd } from '../utils/press-end'
import { CellInput } from './cell-input'

/**
 * A sentence, or a reason that only reads beside the cell, with the sentence for when the cell is
 * gone. The button of an offer makes what is missing and saves again.
 */
export type CellRefusal =
  string | { reason: string; gone: string; offer?: { label: string; fix: () => CellAnswer } }

const sentence = (refusal: CellRefusal) => (typeof refusal === 'object' ? refusal.gone : refusal)

/** Undefined when it is saved. */
export type CellAnswer = Promise<CellRefusal | undefined>

interface ProductCellProps {
  /** For a cell that takes the keyboard from elsewhere. */
  id?: string
  label: string
  stored: string
  placeholder?: string
  onSave: (text: string) => CellAnswer
  className?: string
}

/**
 * Saved when it is left, or with Enter. A refused text stays in it with the reason, which is a message
 * once the cell is gone.
 */
export function ProductCell({
  id,
  label,
  stored,
  placeholder,
  onSave,
  className,
}: ProductCellProps) {
  const [typed, setTyped] = useState<string>()
  const [refusal, setRefusal] = useState<CellRefusal>()
  const shownRefusalRef = useShownRefusal()
  const [fixing, setFixing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const fixRef = useRef<HTMLButtonElement>(null)
  const offer = typeof refusal === 'object' ? refusal.offer : undefined

  function show(text: string, answer: CellRefusal | undefined) {
    const input = inputRef.current
    // The cell goes with its page, or went meanwhile, and the refused text with it.
    if (answer && (!input || isLeavingPage())) {
      showMessage(sentence(answer))
      return
    }
    // Letters typed while it was being saved stay, and the answer is not about them.
    if (input?.value !== text) {
      return
    }
    setRefusal(answer)
    shownRefusalRef.current = answer && sentence(answer)
    if (!answer) {
      setTyped(undefined)
    }
  }

  async function save() {
    if (typed === undefined) {
      return
    }
    shownRefusalRef.current = undefined
    const answer = typed.trim() === stored ? undefined : await onSave(typed)
    // Only a reason that is not there yet moves what is below. With one shown, the press may be on the
    // button beside it, whose answer must come last.
    if (answer && !refusal) {
      await pressEnd()
    }
    show(typed, answer)
  }

  async function takeOffer(text: string, fix: () => CellAnswer) {
    setFixing(true)
    shownRefusalRef.current = undefined
    const answer = await fix()
    setFixing(false)
    // The button goes unless there is another offer, and must not take the keyboard with it.
    if (
      !(typeof answer === 'object' && answer.offer) &&
      document.activeElement === fixRef.current
    ) {
      inputRef.current?.focus()
    }
    show(text, answer)
  }

  return (
    <>
      <CellInput
        ref={inputRef}
        id={id}
        aria-label={label}
        placeholder={placeholder}
        value={typed ?? stored}
        reason={typeof refusal === 'object' ? refusal.reason : refusal}
        onChange={(event) => {
          setTyped(event.target.value)
          setRefusal(undefined)
          shownRefusalRef.current = undefined
        }}
        onBlur={() => void save()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            void save()
          } else if (event.key === 'Escape') {
            setTyped(undefined)
            setRefusal(undefined)
            shownRefusalRef.current = undefined
          }
        }}
        className={className}
      />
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
