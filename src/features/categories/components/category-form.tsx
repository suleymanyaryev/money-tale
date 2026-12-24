import { useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { CategoryIcon } from '@/shared/category/category-icon'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkCategoryForm, type CategoryDraft, type CategoryValues } from '../logic/category-form'
import {
  categoryKinds,
  kindTitles,
  type CategoryKind,
  type CategoryRow,
  type TreeRow,
} from '../logic/category-tree'
import { parentChoices } from '../logic/parents'
import { CategoryActionBar } from './category-action-bar'
import { ColorPicker } from './color-picker'
import { IconPicker } from './icon-picker'

export interface CategoryFormProps {
  /** Missing for a new category. */
  category?: TreeRow
  categories: CategoryRow[]
  /** The kind of a new top-level category: the open tab's. */
  kind: CategoryKind
  /** The group a new category starts in. */
  parentId?: string
  onArchive: () => void
  onSave: (draft: CategoryDraft) => Promise<void>
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function CategoryForm({
  category,
  categories,
  kind,
  parentId = '',
  onArchive,
  onSave,
  onMerge,
  onDelete,
}: CategoryFormProps) {
  const stored: CategoryValues = {
    name: category?.name ?? '',
    parentId: category ? (category.parent_id ?? '') : parentId,
    kind: category?.kind ?? kind,
    icon: category?.icon ?? 'tag',
    color: category?.color ?? 'slate',
  }
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CategoryValues, unknown, CategoryDraft>({
    // A field the user has not touched follows the stored category, which another tab may change.
    values: stored,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkCategoryForm),
    reValidateMode: 'onSubmit',
  })
  const [chosenParentId, icon, color] = useWatch({ control, name: ['parentId', 'icon', 'color'] })

  const parent = categories.find(({ id }) => id === chosenParentId)
  const hasChildren =
    category !== undefined && categories.some(({ parent_id }) => parent_id === category.id)
  const reasonId = useId()
  // A child is shown in its parent's colour.
  const shownColor = parent?.color ?? color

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
        console.error('Could not save the category', error)
        setError('root', { message: 'The category could not be saved. Try again.' })
      }
    }
  })

  return (
    <form
      className="grid max-w-md gap-5"
      onChange={() => clearErrors(['name'])}
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <CategoryIcon icon={icon} color={shownColor} size={40} />
        {category?.name ?? 'New category'}
      </h2>
      <TextField
        label="Name"
        autoFocus={!category}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid gap-1">
        <Controller
          control={control}
          name="parentId"
          render={({ field: { onChange, ...field } }) => (
            <Select
              label="Parent"
              options={[
                { value: '', label: 'None (top level)' },
                ...parentChoices(categories, {
                  kind: category?.kind,
                  exceptId: category?.id,
                }).map(({ kind: groupKind, parents }) => ({
                  label: kindTitles[groupKind],
                  options: parents.map(({ id, name }) => ({ value: id, label: name })),
                })),
              ]}
              onChange={(chosenId) => {
                onChange(chosenId)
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
            {category?.name} has categories under it, so it cannot go under another one.
          </p>
        )}
      </div>
      {parent ? (
        <p className="text-sm text-muted">
          {kindTitles[parent.kind]} and the colour come from {parent.name}.
        </p>
      ) : (
        <>
          {!category?.parent_id && (
            <fieldset className="flex gap-5">
              <legend className="mb-1">Kind</legend>
              {categoryKinds.map((groupKind) => (
                <label key={groupKind} className="flex items-center gap-2">
                  <input type="radio" value={groupKind} {...register('kind')} />
                  {kindTitles[groupKind]}
                </label>
              ))}
            </fieldset>
          )}
          <Controller
            control={control}
            name="color"
            render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
          />
        </>
      )}
      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <IconPicker value={field.value} color={shownColor} onChange={field.onChange} />
        )}
      />
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <div>
        <Button primary type="submit">
          {category ? 'Save' : 'Add category'}
        </Button>
      </div>
      {category && (
        <CategoryActionBar
          category={category}
          categories={categories}
          onArchive={onArchive}
          onMerge={onMerge}
          onDelete={onDelete}
        />
      )}
    </form>
  )
}
