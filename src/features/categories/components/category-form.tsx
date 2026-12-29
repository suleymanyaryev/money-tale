import { useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { CategoryIcon } from '@/shared/category/category-icon'
import { checkResolver } from '@/shared/form/check-resolver'
import { saveForm } from '@/shared/form/save-form'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkCategoryForm, type CategoryDraft, type CategoryValues } from '../logic/category-form'
import {
  categoryKinds,
  kindTitles,
  type CategoryKind,
  type CategoryRow,
  type CategoryUses,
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
  /** Of the category, undefined until the database has answered. */
  uses: CategoryUses | undefined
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
  uses,
  onArchive,
  onSave,
  onMerge,
  onDelete,
}: CategoryFormProps) {
  const stored: CategoryValues = {
    name: category?.name ?? '',
    parentId: category ? (category.parentId ?? '') : parentId,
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
    formState: { errors, isSubmitting },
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
    category !== undefined && categories.some(({ parentId }) => parentId === category.id)
  const reasonId = useId()
  // A child is shown in its parent's colour.
  const shownColor = parent?.color ?? color

  const submit = handleSubmit(async (draft) => {
    if (await saveForm(() => onSave(draft), 'The category could not be saved.', setError)) {
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    }
  })

  return (
    <div className="grid max-w-md gap-5">
      <form
        className="grid gap-5"
        onChange={() => clearErrors()}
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
            {!category?.parentId && (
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
        {errors.root && <FieldError>{errors.root.message}</FieldError>}
        <div>
          <Button primary type="submit" busy={isSubmitting}>
            {category ? 'Save' : 'Add category'}
          </Button>
        </div>
      </form>
      {category && (
        <CategoryActionBar
          category={category}
          categories={categories}
          uses={uses}
          onArchive={onArchive}
          onMerge={onMerge}
          onDelete={onDelete}
        />
      )}
    </div>
  )
}
