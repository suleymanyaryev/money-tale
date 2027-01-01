import { useId, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { saveForm } from '@/shared/form/save-form'
import { Button } from '@/shared/ui/button'
import { Combobox } from '@/shared/ui/combobox'
import { FieldError } from '@/shared/ui/field-error'
import { TextField } from '@/shared/ui/text-field'
import { checkItemForm, type ItemDraft, type ItemValues } from '../logic/item-form'
import { parentChoices, type ItemRow, type ItemUses } from '../logic/item-tree'
import { ItemActionBar } from './item-action-bar'

interface ItemPaneProps {
  /** Missing for a new item. */
  item?: ItemRow
  /** The parent a new item starts with. */
  newParent?: string
  items: ItemRow[]
  /** Undefined until the database has answered. */
  uses: ItemUses | undefined
  onSave: (draft: ItemDraft) => Promise<void>
  onOpenPrices: () => void
  onMerge: (keepId: string) => void
  onDelete: () => void
  /** Between its fields and its actions. */
  children?: ReactNode
}

/**
 * Give it a new `key` for each item, so that the fields start again. A new item keeps its key when the
 * list has it, so that the keyboard stays where it is.
 */
export function ItemPane({
  item,
  newParent,
  items,
  uses,
  onSave,
  onOpenPrices,
  onMerge,
  onDelete,
  children,
}: ItemPaneProps) {
  const stored: ItemValues = {
    name: item?.name ?? '',
    parentId: (item ? item.parentId : newParent) ?? '',
  }
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ItemValues, unknown, ItemDraft>({
    // A field the user has not touched follows the stored item, which another tab may change.
    values: stored,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkItemForm),
    reValidateMode: 'onSubmit',
  })

  const hasChildren = item !== undefined && items.some(({ parentId }) => parentId === item.id)
  const reasonId = useId()

  const submit = handleSubmit(async (draft) => {
    if (await saveForm(() => onSave(draft), 'The item could not be saved.', setError)) {
      // To what was saved, as the live query has it only later. `resetOptions` apply here too, so
      // the typed text is dropped on purpose. The compiler keeps each field's `register` result, so
      // the fields have to keep their refs.
      reset(
        { name: draft.name, parentId: draft.parentId ?? '' },
        { keepDirtyValues: false, keepFieldsRef: true },
      )
    }
  })

  return (
    <div className="grid max-w-3xl gap-8">
      <form
        className="grid max-w-md gap-5"
        onChange={() => clearErrors()}
        onSubmit={(event) => void submit(event)}
      >
        <h2 className="text-lg font-bold">{item?.name ?? 'New item'}</h2>
        <TextField
          label="Name"
          autoFocus={!item}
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
                  ...parentChoices(items, item?.id).map(({ id, name }) => ({
                    value: id,
                    label: name,
                  })),
                ]}
                onChange={(parentId) => {
                  onChange(parentId)
                  clearErrors()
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
        {errors.root && <FieldError>{errors.root.message}</FieldError>}
        <div>
          <Button primary type="submit" busy={isSubmitting}>
            {item ? 'Save' : 'Add item'}
          </Button>
        </div>
      </form>
      {item && (
        <>
          {children}
          <ItemActionBar
            item={item}
            items={items}
            uses={uses}
            onOpenPrices={onOpenPrices}
            onMerge={onMerge}
            onDelete={onDelete}
          />
        </>
      )}
    </div>
  )
}
