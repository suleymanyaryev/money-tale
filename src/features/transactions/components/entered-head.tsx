import { cn } from '@/shared/lib/cn'
import type { GridColumn, GridField } from '../logic/cell-value'
import type { Folded } from '../logic/folded'
import { columnLook, marksLook } from '../logic/column-looks'

const titles: Record<GridField, string> = {
  item: 'Item',
  qty: 'Qty',
  unit: 'Unit',
  size: 'Size',
  amount: 'Amount',
  category: 'Category',
  people: 'People',
  tags: 'Tags',
  event: 'Event',
  note: 'Note',
  more: 'More',
}

interface EnteredHeadProps {
  /** Those the grid has room for. */
  columns: GridColumn[]
  folded: Folded
}

export function EnteredHead({ columns, folded }: EnteredHeadProps) {
  return (
    <thead className="sticky top-0 z-10 bg-page text-xs text-muted">
      <tr className="h-8">
        {columns.map(({ field }) => (
          <th
            key={field}
            scope="col"
            className={cn('truncate px-1 py-1.5 font-normal', columnLook(field, folded))}
          >
            <span className={cn(field === 'category' && 'lg:@max-[520px]:sr-only')}>
              {titles[field]}
            </span>
          </th>
        ))}
        <td className={marksLook} />
      </tr>
    </thead>
  )
}
