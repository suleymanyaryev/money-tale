import type { ReactNode } from 'react'
import { InfoTip } from './info-tip'

interface SettingGroupProps {
  /** For a link to the group, such as `/settings#rates`. */
  id?: string
  title: string
  /** What explains the whole group, behind an info button beside the title. */
  tip?: { name: string; text: string }
  children: ReactNode
}

/** A title above one card. What is not a `SettingRow` gives itself the card's `px-4`. */
export function SettingGroup({ id, title, tip, children }: SettingGroupProps) {
  return (
    <section id={id}>
      <h2 className="mr-1.5 mb-2 inline-block font-semibold">{title}</h2>
      {/* Beside the title and not in it, or a screen reader reads its name as part of the title. */}
      {tip && (
        <span className="inline-block align-middle">
          <InfoTip name={tip.name} text={tip.text} />
        </span>
      )}
      {/* The rows follow the width of the card, not of the screen. No card shows while nothing is read yet. */}
      <div className="@container divide-y divide-edge rounded-xl border border-edge bg-surface empty:hidden">
        {children}
      </div>
    </section>
  )
}
