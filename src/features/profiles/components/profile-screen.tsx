import type { ReactNode } from 'react'
import { Logo } from '@/shared/ui/logo'
import { ScrollArea } from '@/shared/ui/scroll-area'

/** The frame of the screens that come before a profile is open. */
export function ProfileScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ScrollArea className="h-full">
      <main className="mx-auto grid w-full max-w-sm grid-cols-1 gap-4 p-6 lg:mt-[10vh]">
        <div className="-mx-1.5">
          <Logo markOnly={false} />
        </div>
        <h1 className="text-xl font-bold">{title}</h1>
        {children}
      </main>
    </ScrollArea>
  )
}
