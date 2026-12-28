import { useEffect, useRef, useState } from 'react'
import type { ManyChange, Refusal } from '@/db/many-transactions'
import type { WithNewNames } from '@/db/new-names'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { countText } from '@/shared/lib/count-text'
import { Button } from '@/shared/ui/button'
import { DateField } from '@/shared/ui/date-field'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { emptyFieldKey } from '../logic/form-keys'
import {
  manyFields,
  pickableNames,
  readManyChange,
  type ManyField,
  type ManyLists,
  type TypedValue,
} from '../logic/many-fields'
import { matchCount } from '../logic/matches-total'
import { useSelection } from '../stores/selection'
import { changeSelection } from '../utils/change-selection'
import { deselect } from '../utils/select-rows'
import { ManyName } from './many-name'
import { RefusedChange } from './refused-change'

interface ChangeFormProps {
  rows: { id: string; transferId: string | null }[]
  lists: ManyLists
}

export function ChangeForm({ rows, lists }: ChangeFormProps) {
  const valueRef = useRef<HTMLInputElement>(null)
  const [field, setField] = useState<ManyField>('category')
  const [value, setValue] = useState<TypedValue>({ text: '' })
  // A date or a period is not refused while it is still being typed.
  const [isLeft, setIsLeft] = useState(false)
  const [refusals, setRefusals] = useState<Refusal[]>([])
  const [isBusy, setIsBusy] = useState(false)
  const changeAsked = useSelection((state) => state.changeAsked)
  const { label, named, empty, ...texts } = manyFields[field]
  const read = readManyChange(field, value, lists)
  const emptyRef = useButtonCommand<HTMLButtonElement>(emptyFieldKey, Boolean(empty) && !isBusy)
  const refusedNow = refusals.filter((refusal) => rows.some(({ id }) => id === refusal.id))

  useEffect(() => {
    // The form may be drawn only after it was asked for.
    if (!changeAsked) {
      return
    }
    valueRef.current!.focus()
    useSelection.setState({ changeAsked: false })
  }, [changeAsked])

  function write(text: string, pickedId?: string) {
    setValue({ text, pickedId })
    setIsLeft(false)
    setRefusals([])
  }

  async function change(given: ManyChange & WithNewNames, messages: typeof texts) {
    setIsBusy(true)
    const refused = await changeSelection(
      rows.map(({ id }) => id),
      given,
      messages,
    )
    setIsBusy(false)
    if (refused.length > 0) {
      setRefusals(refused)
    } else {
      write('')
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (read?.change) {
          void change(read.change, texts)
        } else {
          setIsLeft(true)
        }
      }}
      className="grid max-w-[420px] gap-2"
    >
      <Select
        label="Field"
        value={field}
        options={Object.entries(manyFields).map(([key, offered]) => ({
          value: key,
          label: offered.label,
        }))}
        onChange={(chosen) => {
          setField(chosen as ManyField)
          write('')
        }}
      />
      {named && (
        <ManyName
          key={field}
          ref={valueRef}
          label={label}
          noun={named.list}
          names={pickableNames(named.list, lists)}
          text={value.text}
          isRead={read?.change !== undefined}
          reason={read?.reason}
          onText={write}
        />
      )}
      {field === 'finish' && (
        <Select
          ref={valueRef}
          label={label}
          value={value.text}
          placeholder="Choose"
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ]}
          onChange={write}
        />
      )}
      {field === 'date' && (
        <DateField
          ref={valueRef}
          label={label}
          error={isLeft ? read?.reason : undefined}
          value={value.text}
          onChange={write}
          onBlur={() => setIsLeft(true)}
        />
      )}
      {(field === 'period' || field === 'note') && (
        <TextField
          key={field}
          ref={valueRef}
          label={label}
          placeholder={field === 'period' ? '2026-06..2026-11' : undefined}
          autoComplete="off"
          error={isLeft ? read?.reason : undefined}
          value={value.text}
          onChange={(event) => write(event.target.value)}
          onBlur={() => setIsLeft(true)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button primary type="submit" disabled={!read || isBusy}>
          Change {countText(matchCount(rows))}
        </Button>
        {empty && (
          <Button ref={emptyRef} disabled={isBusy} onClick={() => void change(empty.change, empty)}>
            {empty.label} <KeyPill command={emptyFieldKey.id} />
          </Button>
        )}
      </div>
      {refusedNow.length > 0 && (
        <RefusedChange
          rows={rows}
          refusals={refusedNow}
          onDeselect={() => {
            valueRef.current!.focus()
            deselect(refusedNow.map(({ id }) => id))
          }}
        />
      )}
    </form>
  )
}
