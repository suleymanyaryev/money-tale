import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { Logo } from '@/shared/ui/logo'
import { ScrollArea } from '@/shared/ui/scroll-area'

interface ProfileScreenProps {
  title: string
  /** For a click beside every control. The focus stays where it is unless this moves it. */
  onEmptySpot?: () => void
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  children: ReactNode
}

export function ProfileScreen({ title, onEmptySpot, onKeyDown, children }: ProfileScreenProps) {
  function keepFocus(event: MouseEvent<HTMLElement>) {
    const target = event.target as Element
    // A menu is drawn outside, but its clicks come here too.
    if (!event.currentTarget.contains(target) || target.closest('button, input, label')) {
      return
    }
    event.preventDefault()
    onEmptySpot?.()
  }

  return (
    <ScrollArea className="h-full" onMouseDown={keepFocus}>
      <main
        className="mx-auto grid w-full max-w-sm grid-cols-1 gap-4 p-6 lg:mt-[10vh]"
        onKeyDown={onKeyDown}
      >
        <div className="-mx-1.5">
          <Logo markOnly={false} />
        </div>
        <h1 className="text-xl font-bold">{title}</h1>
        {children}
      </main>
    </ScrollArea>
  )
}
