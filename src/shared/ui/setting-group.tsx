import type { ReactNode } from 'react'

export function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid gap-2">{children}</div>
    </section>
  )
}
