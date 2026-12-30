import { useRef, type KeyboardEvent, type Ref } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import type { Suggestion } from '@/shared/suggestions/suggestions'
import { useSuggestionField } from '@/shared/suggestions/use-suggestion-field'
import type { Named } from '@/shared/names/named'
import { isAppEnter } from '../logic/is-app-enter'
import type { Product } from '../logic/read-pieces'
import { suggestionsFor } from '../logic/suggestions'
import { createListName, createProduct } from '../utils/create-list-name'

interface CreateProductProps {
  name: string
  lists: Omit<Parameters<typeof suggestionsFor>[2], 'items'> & {
    items: Named[]
  }
  onCreated: (product: Product) => void
  /** Nothing is created. The focus goes back to the text, unless it went elsewhere already. */
  onCancel: (focusMoved: boolean) => void
  ref?: Ref<HTMLDivElement>
  className: string
}

/** The row "Create product … of [item]" once it is taken, with the keyboard in its item field. */
export function CreateProduct({
  name,
  lists,
  onCreated,
  onCancel,
  ref,
  className,
}: CreateProductProps) {
  const creatingRef = useRef(false)
  const { suggestions, highlight, refusal, setRefusal, inputProps } = useSuggestionField({
    suggestionsFor: (text) => suggestionsFor('item', text, lists),
    onTake: (suggestion, text) => void create(suggestion, text),
    onCancel: () => onCancel(false),
    onLeave: () => onCancel(true),
  })

  async function create(suggestion: Suggestion | undefined, text: string) {
    if (!suggestion) {
      setRefusal(text.trim() ? 'no item' : 'needs an item')
      return
    }
    if (creatingRef.current) {
      return
    }
    creatingRef.current = true
    const item = suggestion.create
      ? await createListName('item', suggestion.name)
      : lists.items.find((known) => known.name === suggestion.name)!
    const created = 'refusal' in item ? item : await createProduct(name, item.id)
    creatingRef.current = false
    if ('refusal' in item) {
      setRefusal(item.refusal)
    } else if ('refusal' in created) {
      setRefusal(created.refusal)
    } else {
      onCreated({
        id: created.id,
        name,
        itemId: item.id,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
      })
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    // As in a cell of the grid, where this may stand: only the app's shortcuts leave the field.
    if (!event.altKey && !event.metaKey && !event.ctrlKey) {
      event.stopPropagation()
    }
    if (isAppEnter(event)) {
      return
    }
    if (event.key === 'Tab' && suggestions.length === 0 && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void create(undefined, inputProps.value)
    } else {
      inputProps.onKeyDown(event)
    }
  }

  return (
    <SuggestionPopover
      ref={ref}
      suggestions={suggestions}
      highlight={highlight}
      onPick={(suggestion) => void create(suggestion, inputProps.value)}
      className={className}
      keys="↑ ↓ choose the item · Enter creates the product · Tab creates the item too · Esc goes back"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-1 border-t border-edge px-3 py-2 first:border-t-0">
        <label className="flex items-baseline gap-2">
          <span className="truncate">Create product “{name}” of</span>
          <input
            {...inputProps}
            aria-label={`Item of “${name}”`}
            placeholder="item"
            // The popover keeps the focus where it is, and here a click must place the cursor.
            onMouseDown={(event) => event.stopPropagation()}
            onKeyDown={onKeyDown}
            className="w-48 min-w-32 flex-1 rounded-ui border border-field bg-surface px-2 py-0.5 font-semibold"
          />
        </label>
        {refusal && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {refusal}
          </p>
        )}
      </div>
    </SuggestionPopover>
  )
}
