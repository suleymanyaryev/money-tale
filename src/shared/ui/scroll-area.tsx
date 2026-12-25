import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area'
import { useRef, useState, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface ScrollAreaProps extends Omit<ComponentProps<'div'>, 'style' | 'onScroll'> {
  /** Of the box in its place on the page: its size, border and background. */
  className?: string
  /** Of the content inside: its padding and layout. */
  contentClassName?: string
}

/** The ref and every other prop go to the element that scrolls. */
export function ScrollArea({
  className,
  contentClassName,
  onKeyDown,
  children,
  ...props
}: ScrollAreaProps) {
  const [isHovered, setIsHovered] = useState(false)
  const barsRef = useRef<HTMLDivElement>(null)
  const fadeRef = useRef<Animation>(undefined)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Base UI marks only the scrolling that the user does, and the bar also shows when code scrolls.
  // An animation needs no render, so a list that scrolls stays fast. It is paused while the bar
  // shows: one that runs makes every key wait for the next frame of the screen.
  function showBars() {
    fadeRef.current ??= barsRef.current!.animate([{ opacity: 1, offset: 0 }], 200)
    fadeRef.current.pause()
    fadeRef.current.currentTime = 0
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => fadeRef.current!.play(), 600)
  }

  return (
    <BaseScrollArea.Root
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      className={cn('flex min-h-0 min-w-0 flex-col', className)}
    >
      <BaseScrollArea.Viewport
        // Base UI would make the area a Tab stop.
        tabIndex={undefined}
        {...props}
        // Base UI sets `scroll`, which keeps a bar below the desktop width when the content fits.
        style={{ overflow: undefined }}
        onScroll={showBars}
        // Leaves out the class of Base UI, which hides the browser's bar on a phone too, and its key
        // handler, which would render the area twice for every scroll by keyboard, for a mark not
        // used here.
        render={(baseProps) => (
          <div
            {...baseProps}
            onKeyDown={onKeyDown}
            data-scroll-viewport
            className="peer relative min-h-0 flex-auto overflow-auto rounded-[inherit] -outline-offset-2 lg:scrollbar-none"
          />
        )}
      >
        <div className={cn('relative', contentClassName)}>
          {children}
          {/* Base UI draws the bar again when this changes its size. Around the content it would do
              so for a hidden bar too, and slow the keys that change what a pane shows. */}
          {isHovered && (
            <BaseScrollArea.Content className="pointer-events-none invisible absolute inset-0" />
          )}
        </div>
      </BaseScrollArea.Viewport>
      <div
        ref={barsRef}
        className="pointer-events-none absolute inset-0 z-10 hidden opacity-0 transition-opacity peer-hover:opacity-100 hover:opacity-100 lg:block"
      >
        <BaseScrollArea.Scrollbar className="w-2.5 p-0.5">
          <BaseScrollArea.Thumb className="pointer-events-auto rounded-full bg-muted/55" />
        </BaseScrollArea.Scrollbar>
        <BaseScrollArea.Scrollbar orientation="horizontal" className="h-2.5 p-0.5">
          <BaseScrollArea.Thumb className="pointer-events-auto h-full rounded-full bg-muted/55" />
        </BaseScrollArea.Scrollbar>
        <BaseScrollArea.Corner />
      </div>
    </BaseScrollArea.Root>
  )
}
