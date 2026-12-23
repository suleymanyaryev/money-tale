import type { ReactNode } from 'react'

export function SettingRow({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-h-9 items-center gap-x-4 border-b border-edge pb-2 sm:grid-cols-[260px_minmax(0,1fr)]">
      <span className="text-muted">{name}</span>
      <span>{children}</span>
    </div>
  )
}
