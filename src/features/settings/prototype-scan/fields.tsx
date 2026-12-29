// PROTOTYPE (receipt scanning settings): the single controls. Each variant lays them out itself.
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextInput } from '@/shared/ui/text-input'
import {
  added,
  efforts,
  imageFailure,
  models,
  styleNames,
  testFailures,
  urlExamples,
  type Fake,
  type Style,
} from './fake-endpoint'

export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-3.5 shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent align-[-2px]"
    />
  )
}

export function StyleChoice({ fake }: { fake: Fake }) {
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">API style</legend>
      {(Object.keys(styleNames) as Style[]).map((style) => (
        <label
          key={style}
          className="flex min-h-11 items-center gap-2 rounded-ui border border-field bg-surface px-3 has-checked:border-accent has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent lg:min-h-9"
        >
          <input
            type="radio"
            name="proto-api-style"
            className="accent-(--color-action) outline-none"
            checked={fake.endpoint.style === style}
            onChange={() => fake.setStyle(style)}
          />
          {styleNames[style]}
        </label>
      ))}
    </fieldset>
  )
}

export function UrlField({ fake }: { fake: Fake }) {
  const { style, url } = fake.endpoint
  return (
    <span className="grid gap-1">
      <TextInput
        aria-label="Base URL"
        type="url"
        value={url}
        placeholder={urlExamples[style]}
        onChange={(event) => fake.setUrl(event.target.value)}
      />
      <span className="text-xs text-muted">
        Up to and including the version, as in <code>{urlExamples[style]}</code>. The app adds{' '}
        {added[style]}.
      </span>
    </span>
  )
}

export function KeyField({ fake }: { fake: Fake }) {
  return (
    <TextInput
      aria-label="Key"
      type="password"
      autoComplete="off"
      className="w-full"
      value={fake.endpoint.key}
      onChange={(event) => fake.setKey(event.target.value)}
    />
  )
}

/** The button and what the last test said, as the state of the storage says it in Settings. */
export function ConnectionTest({ fake }: { fake: Fake }) {
  const { test } = fake.endpoint
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button busy={!fake.canTest || test === 'checking'} onClick={fake.test}>
        Test
      </Button>
      <span role="status" className="min-w-0 flex-1">
        {test === 'none' && (
          <span className="text-muted">
            {fake.canTest ? 'Not tested yet' : 'Fill in the base URL and the key first'}
          </span>
        )}
        {test === 'checking' && (
          <span>
            <Spinner /> Checking…
          </span>
        )}
        {test === 'passed' && <span className="text-good">The key is valid and the endpoint answers</span>}
        {(test === 'wrong-key' || test === 'no-answer') && (
          <span className="text-danger">{testFailures[test]}</span>
        )}
      </span>
    </span>
  )
}

export function ModelField({ fake }: { fake: Fake }) {
  const { listed, model } = fake.endpoint
  return listed ? (
    <Select
      label="Model"
      hideLabel
      placeholder="Choose a model"
      value={model}
      onChange={fake.setModel}
      options={models.map((name) => ({ value: name, label: name }))}
    />
  ) : (
    <span className="grid gap-1">
      <TextInput
        aria-label="Model"
        value={model}
        placeholder="The name of the model"
        onChange={(event) => fake.set({ model: event.target.value, image: 'none' })}
        onBlur={() => model && fake.testImage()}
      />
      <span className="text-xs text-muted">This endpoint has no list of models, so the name is typed.</span>
    </span>
  )
}

export function EffortField({ fake }: { fake: Fake }) {
  return (
    <Select
      label="Effort level"
      hideLabel
      value={fake.endpoint.effort}
      onChange={(effort) => fake.set({ effort })}
      options={efforts.map((name) => ({ value: name, label: name }))}
    />
  )
}

export function ImageTest({ fake }: { fake: Fake }) {
  const { image, model } = fake.endpoint
  return (
    <span role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="min-w-0 flex-1">
        {image === 'none' && <span className="text-muted">Runs when a model is chosen</span>}
        {image === 'running' && (
          <span>
            <Spinner /> Sending a small image to {model}…
          </span>
        )}
        {image === 'passed' && <span className="text-good">{model} reads images</span>}
        {image === 'failed' && <span className="text-danger">{imageFailure}</span>}
      </span>
      {(image === 'passed' || image === 'failed') && <Button onClick={fake.testImage}>Test again</Button>}
    </span>
  )
}

export function AdvancedToggle({ fake }: { fake: Fake }) {
  const { advanced } = fake.endpoint
  const Icon = advanced ? ChevronDown : ChevronRight
  return (
    <button
      type="button"
      aria-expanded={advanced}
      onClick={() => fake.set({ advanced: !advanced })}
      className="flex min-h-11 items-center gap-1 text-anchor underline lg:min-h-8"
    >
      <Icon size={14} aria-hidden /> Advanced settings
    </button>
  )
}

export function TokenCap({ fake }: { fake: Fake }) {
  return (
    <TextInput
      aria-label="Cap on reply tokens"
      inputMode="numeric"
      className="w-28 text-right tabular-nums"
      value={fake.endpoint.maxTokens}
      onChange={(event) => fake.set({ maxTokens: event.target.value })}
    />
  )
}

export function ExtraHeaders({ fake }: { fake: Fake }) {
  return (
    <span className="grid gap-1">
      <textarea
        aria-label="Extra headers"
        rows={3}
        spellCheck={false}
        placeholder="x-opencode-session: anything"
        className="min-w-0 rounded-ui border border-field bg-surface px-3 py-1.5 font-mono text-[13px]"
        value={fake.endpoint.headers}
        onChange={(event) => fake.set({ headers: event.target.value })}
      />
      <span className="text-xs text-muted">One “name: value” per line, sent with every request.</span>
    </span>
  )
}

export function Cleared({ fake, className }: { fake: Fake; className?: string }) {
  const { cleared } = fake.endpoint
  return (
    cleared && (
      <p role="status" className={cn('rounded-ui bg-caution-soft px-3 py-1.5 text-sm text-caution', className)}>
        The {cleared} changed, so the model and both tests were cleared. Test the connection again.
      </p>
    )
  )
}

export function Notes() {
  return (
    <div className="grid gap-1 text-sm text-muted">
      <p>
        A scan sends the photo and the names of your items, products, categories and shops. No amount,
        person or note is sent.
      </p>
      <p>
        The key is kept on this device, where a script of the page could read it. Use a key with a low
        spend limit.
      </p>
      <p>
        Photos in HEIC are opened with libheif, under the licence LGPL-3.0.{' '}
        <span className="rounded-sm bg-tint px-1 text-xs">web build only</span>
      </p>
    </div>
  )
}
