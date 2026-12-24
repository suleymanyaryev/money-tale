import { useId, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { TextField } from '@/shared/ui/text-field'
import { checkItemForm, type ItemDraft, type ItemValues } from '../logic/item-form'
import { parentChoices, type ItemRow } from '../logic/item-tree'
import { ItemActionBar } from './item-action-bar'

interface ItemPaneProps {
  item: ItemRow
  items: ItemRow[]
  onSave: (draft: ItemDraft) => Promise<void>
  onMerge: (keepId: string) => void
  onDelete: () => void
  /** Between its fields and its actions. */
  children?: ReactNode
}

/** Give it a new `key` for each item, so that the fields start again. */
export function ItemPane({ item, items, onSave, onMerge, onDelete, children }: ItemPaneProps) {
  const stored: ItemValues = { name: item.name, parentId: item.parentId ?? '' }
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ItemValues, unknown, ItemDraft>({
    // A field the user has not touched follows the stored item, which another tab may change.
    values: stored,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkItemForm),
    reValidateMode: 'onSubmit',
  })

  const hasChildren = items.some(({ parentId }) => parentId === item.id)
  const reasonId = useId()

  const submit = handleSubmit(async (draft) => {
    try {
      await onSave(draft)
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    } catch (error) {
      if (error instanceof NameTakenError) {
        setError('name', { message: error.message })
      } else if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error('Could not save the item', error)
        setError('root', { message: 'The item could not be saved. Try again.' })
      }
    }
  })

  return (
    <div className="grid max-w-3xl gap-8">
      <form
        className="grid max-w-md gap-5"
        onChange={() => clearErrors(['name'])}
        onSubmit={(event) => void submit(event)}
      >
        <h2 className="text-lg font-bold">{item.name}</h2>
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <div className="grid gap-1">
          <Controller
            control={control}
            name="parentId"
            render={({ field: { onChange, ...field } }) => (
              <Combobox
                label="Parent"
                options={[
                  { value: '', label: 'None (top level)' },
                  ...parentChoices(items, item.id).map(({ id, name }) => ({
                    value: id,
                    label: name,
                  })),
                ]}
                onChange={(parentId) => {
                  onChange(parentId)
                  // Ours sends no change event, which the form around it listens to.
                  clearErrors(['name'])
                }}
                {...field}
                disabled={hasChildren}
                aria-describedby={hasChildren ? reasonId : undefined}
              />
            )}
          />
          {hasChildren && (
            <p id={reasonId} className="text-sm text-muted">
              {item.name} has items under it, so it cannot go under another one.
            </p>
          )}
        </div>
        {errors.root && (
          <p role="alert" className="text-danger">
            {errors.root.message}
          </p>
        )}
        <div>
          <Button primary type="submit">
            Save
          </Button>
        </div>
      </form>
      {children}
      <ItemActionBar item={item} items={items} onMerge={onMerge} onDelete={onDelete} />
    </div>
  )
}
