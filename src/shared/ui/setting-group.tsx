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
      <h2 className="mb-2 flex items-center gap-1.5 font-semibold">
        {title}
        {tip && <InfoTip name={tip.name} text={tip.text} />}
      </h2>
      {/* The rows follow the width of the card, not of the screen. */}
      <div className="@container divide-y divide-edge rounded-xl border border-edge bg-surface">
        {children}
      </div>
    </section>
  )
}
