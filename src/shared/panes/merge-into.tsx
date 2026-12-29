import { useEffect, useRef, useState, type RefObject } from 'react'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { useMergeRequest } from './merge-request'

interface MergeIntoProps {
  /** The row that is merged into the picked one. */
  rowId: string
  placeholder: string
  options: { value: string; label: string }[]
  onMerge: (keepId: string) => void
  /** Takes the focus back when "Merge into" is closed. */
  mergeButton: RefObject<HTMLButtonElement | null>
}

/** The "Merge into" of the chosen row, shown from a `requestMerge` for it until it is cancelled. */
export function MergeInto({ rowId, mergeButton, ...props }: MergeIntoProps) {
  const requests = useMergeRequest((state) => state.requests)
  const isForRow = useMergeRequest((state) => state.rowId === rowId)
  // The requests made before this row was shown are not for it.
  const [earlier] = useState(requests)
  const [closedAt, setClosedAt] = useState(earlier)

  if (!isForRow || requests === closedAt) {
    return null
  }
  return (
    <MergeChoice
      {...props}
      focusRequest={requests}
      onClose={() => {
        setClosedAt(requests)
        mergeButton.current!.focus()
      }}
    />
  )
}

interface MergeChoiceProps extends Pick<MergeIntoProps, 'placeholder' | 'options' | 'onMerge'> {
  /** A new number puts the keyboard in the field again. */
  focusRequest: number
  onClose: () => void
}

function MergeChoice({ placeholder, options, onMerge, focusRequest, onClose }: MergeChoiceProps) {
  const [keepId, setKeepId] = useState('')
  const fieldRef = useRef<HTMLElement>(null)
  const kept = options.find(({ value }) => value === keepId)

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => fieldRef.current?.focus(), [focusRequest])

  return (
    <div
      className="flex flex-wrap items-end gap-2"
      onKeyDown={(event) => {
        // With its popup open, the combobox keeps Escape to itself, so this one is for all of it.
        // While an input method composes, it does not, and the Escape is the input method's.
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          onClose()
        }
      }}
    >
      <Combobox
        ref={fieldRef}
        label="Merge into"
        placeholder={placeholder}
        options={options}
        value={keepId}
        onChange={setKeepId}
      />
      {kept && <Button onClick={() => onMerge(kept.value)}>Merge into {kept.label}</Button>}
      <Button onClick={onClose}>Cancel</Button>
    </div>
  )
}
