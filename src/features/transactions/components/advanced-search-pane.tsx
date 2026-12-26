import { useEffect, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { moveToPane } from '@/shared/panes/pane-moves'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { AdvancedSearch } from './advanced-search'
import { BackToList } from './back-to-list'

export function AdvancedSearchPane(props: ComponentProps<typeof AdvancedSearch>) {
  const paneOpen = useList((state) => state.paneOpen)
  useEffect(() => {
    // The line may have opened the page, with the form still open from before.
    const { focus, toList } = useSearchLine.getState()
    if (!focus && !toList) {
      moveToPane(2)
    }
  }, [])

  return (
    <Pane
      number={2}
      name="advanced search"
      start={(pane) => pane.querySelector<HTMLElement>(':scope form input')?.focus()}
      className={cn('grid min-h-0 min-w-0', !paneOpen && 'hidden lg:grid')}
    >
      <ScrollArea role="region" aria-label="Advanced search">
        <BackToList />
        {/* On a phone the last fields can be scrolled out from under the message at the bottom. */}
        <div className="px-5 pt-4 pb-36 lg:pb-5">
          <AdvancedSearch {...props} />
        </div>
      </ScrollArea>
    </Pane>
  )
}
