// PROTOTYPE (receipt scanning, milestone 12.1): throwaway. The floating bar that switches the
// variant and the faked state of a prototype. Delete this folder with the prototype.
import { useEffect } from 'react'
import { create } from 'zustand'

interface ProtoState {
  /** Undefined while the address names no variant: the prototype is off. */
  variant: string | undefined
  state: string | undefined
  flags: Record<string, boolean>
  hidden: boolean
}

const params = new URLSearchParams(location.search)

/** Read once from the address, since the router may drop search words it does not know. */
export const useProto = create<ProtoState>(() => ({
  variant: params.get('variant')?.toUpperCase() ?? undefined,
  state: params.get('state') ?? undefined,
  flags: Object.fromEntries((params.get('flags') ?? '').split(',').map((flag) => [flag, true])),
  hidden: params.get('bar') === '0',
}))

function show(next: Partial<ProtoState>) {
  useProto.setState(next)
  const { variant, state, flags } = useProto.getState()
  const search = new URLSearchParams(location.search)
  search.set('variant', variant ?? 'A')
  if (state) {
    search.set('state', state)
  }
  const on = Object.keys(flags).filter((flag) => flag && flags[flag])
  if (on.length > 0) {
    search.set('flags', on.join(','))
  } else {
    search.delete('flags')
  }
  history.replaceState(history.state, '', `${location.pathname}?${search.toString()}`)
}

export const showProtoState = (state: string) => show({ state })

interface PrototypeBarProps {
  variants: { key: string; name: string }[]
  states: { key: string; name: string }[]
  flags?: { key: string; name: string }[]
}

export function PrototypeBar({ variants, states, flags = [] }: PrototypeBarProps) {
  const { variant, state, flags: on, hidden } = useProto()
  const index = Math.max(
    0,
    variants.findIndex(({ key }) => key === variant),
  )
  const current = variants[index]!
  const step = (by: number) =>
    show({ variant: variants[(index + by + variants.length) % variants.length]!.key })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target.closest('input, textarea, select, [contenteditable], [role="grid"], [role="dialog"]')
      ) {
        return
      }
      if (event.key === 'ArrowLeft') {
        step(-1)
      } else if (event.key === 'ArrowRight') {
        step(1)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  if (import.meta.env.PROD || hidden) {
    return null
  }
  const button = 'rounded-full px-2 py-1 hover:bg-white/20'
  return (
    <div
      role="toolbar"
      aria-label="Prototype"
      className="fixed bottom-2 left-1/2 z-60 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 rounded-2xl bg-[#2B1530] px-2 py-1 text-xs text-[#FFFBF2] shadow-xl ring-2 ring-[#EC5C12]"
    >
      <button type="button" aria-label="Previous variant" className={button} onClick={() => step(-1)}>
        ←
      </button>
      <b className="px-1 whitespace-nowrap">
        {current.key} ({current.name})
      </b>
      <button type="button" aria-label="Next variant" className={button} onClick={() => step(1)}>
        →
      </button>
      <select
        aria-label="State"
        value={state ?? states[0]!.key}
        onChange={(event) => show({ state: event.target.value })}
        className="rounded-full bg-white/15 px-2 py-1 text-[#FFFBF2] [&>option]:text-black"
      >
        {states.map(({ key, name }) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      {flags.map(({ key, name }) => (
        <label key={key} className="flex items-center gap-1 px-1 whitespace-nowrap">
          <input
            type="checkbox"
            checked={on[key] ?? false}
            onChange={(event) => show({ flags: { ...on, [key]: event.target.checked } })}
          />
          {name}
        </label>
      ))}
      <button type="button" className={button} onClick={() => useProto.setState({ hidden: true })}>
        hide
      </button>
    </div>
  )
}
