import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area'
import { useRef, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface ScrollAreaProps extends Omit<ComponentProps<'div'>, 'style' | 'onScroll' | 'onKeyDown'> {
  /** Of the box in its place on the page: its size, border and background. */
  className?: string
  /** Of the content inside: its padding and layout. */
  contentClassName?: string
}

/** The ref and every other prop go to the element that scrolls. */
export function ScrollArea({ className, contentClassName, children, ...props }: ScrollAreaProps) {
  const barsRef = useRef<HTMLDivElement>(null)
  const shownRef = useRef<Animation>(undefined)

  // Base UI marks only the scrolling that the user does, and the bar also shows when code scrolls.
  // An animation needs no render, so a list that scrolls stays fast.
  function showBars() {
    shownRef.current?.cancel()
    shownRef.current = barsRef.current!.animate(
      [
        { opacity: 1, offset: 0 },
        { opacity: 1, offset: 0.75 },
      ],
      800,
    )
  }

  return (
    <BaseScrollArea.Root className={cn('flex min-h-0 min-w-0 flex-col', className)}>
      <BaseScrollArea.Viewport
        // Base UI would make the area a Tab stop.
        tabIndex={undefined}
        {...props}
        // Base UI sets `scroll`, which keeps a bar below the desktop width when the content fits.
        style={{ overflow: undefined }}
        onScroll={showBars}
        // Base UI would render the area twice for every scroll by keyboard, for a mark not used here.
        onKeyDown={(event) => event.preventBaseUIHandler()}
        // Leaves out the class of Base UI, which hides the browser's bar on a phone too.
        render={(baseProps) => (
          <div
            {...baseProps}
            data-scroll-viewport
            className="peer relative min-h-0 flex-auto overflow-auto rounded-[inherit] -outline-offset-2 lg:scrollbar-none"
          />
        )}
      >
        <BaseScrollArea.Content style={{ minWidth: undefined }} className={contentClassName}>
          {children}
        </BaseScrollArea.Content>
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
