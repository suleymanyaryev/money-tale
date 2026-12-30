import type { ComponentProps, Ref } from 'react'
import { Combobox } from '@/shared/ui/combobox'
import { TextField } from '@/shared/ui/text-field'
import type { EndpointTests } from '../hooks/use-endpoint-tests'

interface ModelFieldProps {
  model: string
  list: EndpointTests['list']
  ref: Ref<HTMLElement>
  onChoose: (model: string) => void
  /** Of the field for an endpoint that lists no models. */
  typed: ComponentProps<'input'>
  onTypedEnter: () => void
}

/** The model from the endpoint's list, or typed where the endpoint lists none. */
export function ModelField({ model, list, ref, onChoose, typed, onTypedEnter }: ModelFieldProps) {
  if (!list?.models) {
    return (
      <p role="status" className="wrap-anywhere">
        {model && <>{model} · </>}
        <span className="text-muted">
          {list
            ? 'The list of models did not load. Test the connection again.'
            : 'Loading the list of models…'}
        </span>
      </p>
    )
  }
  if (list.models.length === 0) {
    return (
      <div className="grid gap-1">
        <TextField
          {...typed}
          ref={ref as Ref<HTMLInputElement>}
          label="Model"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="model-hint"
          onKeyDown={(event) => event.key === 'Enter' && onTypedEnter()}
        />
        <p id="model-hint" className="text-xs text-muted">
          This endpoint lists no models, so type the name of one. Enter tests it.
        </p>
      </div>
    )
  }
  // The chosen one may have gone from the list.
  const ids = list.models.map(({ id }) => id)
  const names = !model || ids.includes(model) ? ids : [model, ...ids]
  return (
    <Combobox
      ref={ref}
      label="Model"
      placeholder="Choose a model"
      value={model}
      onChange={onChoose}
      options={names.map((name) => ({ value: name, label: name }))}
    />
  )
}
