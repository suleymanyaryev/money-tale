import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import {
  cellText,
  nameToCreate,
  rejectionKey,
  type CellField,
  type GridRow,
} from '../logic/cell-value'
import { useGrid } from '../stores/grid'
import { editProposalHeader } from '../utils/edit-proposal-header'
import { editSlip } from '../utils/edit-slip'
import { CellEditor } from './cell-editor'

interface SlipFieldProps {
  field: CellField
  id: string
  label: string
  placeholder?: string
  /** The header as a row. */
  row: GridRow
  lists: Parameters<typeof cellText>[2]
  editorLists: Parameters<typeof CellEditor>[0]['lists']
  /** Enter stays on the last field, as nothing plain leads out of the slip but Tab. */
  last: boolean
  onMove: (by: -1 | 1) => void
  className?: string
}

/** Edited from the moment it has the keyboard until it is left, which keeps the value. */
export function SlipField({
  field,
  id,
  label,
  placeholder,
  row,
  lists,
  editorLists,
  last,
  onMove,
  className,
}: SlipFieldProps) {
  const rejection = useGrid((state) => state.rejected[rejectionKey(row.id, field)])
  const text = rejection?.text ?? cellText(row, field, lists)
  const toCreate =
    field === 'shop name' && !rejection ? nameToCreate(row, row.shopId, lists.shops) : undefined
  const [editing, setEditing] = useState<{ text: string; times: number }>()
  const edit = (from: string) =>
    setEditing((before) => ({ text: from, times: (before?.times ?? 0) + 1 }))

  // Alt+[ steps the date also while its field is edited, which then goes on from the new day.
  const [shown, setShown] = useState(text)
  if (text !== shown) {
    setShown(text)
    if (editing?.text === shown) {
      edit(text)
    }
  }

  const onEnd: Parameters<typeof CellEditor>[0]['onEnd'] = (end, key) => {
    if (key?.key === 'Escape') {
      edit(text)
      return
    }
    // An untouched text may be older than a save that came through since, so it is not kept.
    if (end.text !== editing?.text || (rejection && key?.key === 'Enter')) {
      const save = row.proposed ? editProposalHeader : editSlip
      void save(row, field, end, lists)
    }
    if (last && key?.key === 'Enter') {
      edit(end.text)
      return
    }
    setEditing(undefined)
    if (key) {
      onMove(key.key === 'Tab' && key.shiftKey ? -1 : 1)
    }
  }

  return (
    // The keyboard comes back to this element, as the editor in it goes each time it is left.
    <div
      id={id}
      tabIndex={-1}
      onFocus={() => !editing && edit(text)}
      onMouseDown={(event) => {
        if (editing) {
          return
        }
        event.preventDefault()
        edit(text)
      }}
      className={cn(
        'min-w-0 text-ink outline-none [&_input]:rounded-ui [&_input]:px-2 [&_input]:py-1',
        className,
      )}
    >
      {editing ? (
        <CellEditor
          key={editing.times}
          field={field}
          initial={editing.text}
          lists={editorLists}
          keepsWhenLeft
          onEnd={onEnd}
        />
      ) : (
        <input
          readOnly
          aria-label={label}
          aria-invalid={rejection ? true : undefined}
          title={rejection?.reason}
          placeholder={placeholder}
          value={toCreate === undefined ? text : `Create “${toCreate}”`}
          className={cn(
            'w-full min-w-0 border placeholder:font-normal placeholder:text-muted/60',
            rejection ? 'border-danger-edge bg-danger-soft text-danger' : 'border-field bg-surface',
          )}
        />
      )}
    </div>
  )
}
