import { Fragment } from 'react'
import { cn } from '@/shared/lib/cn'
import type { GridColumn, GridField } from '../logic/cell-value'
import { columnLook, lastLook, storedLook } from '../logic/column-looks'

const titles: Record<GridField, string> = {
  item: 'Item',
  qty: 'Qty',
  unit: 'Unit',
  size: 'Size',
  'per unit': 'Per unit',
  amount: 'Amount',
  category: 'Category',
  wallet: 'Wallet',
  people: 'People',
  tags: 'Tags',
  event: 'Event',
  note: 'Note',
  more: 'More',
}

interface EnteredHeadProps {
  /** Those the grid has room for. */
  columns: GridColumn[]
  folded: boolean
}

export function EnteredHead({ columns, folded }: EnteredHeadProps) {
  return (
    <thead className="sticky top-0 z-10 bg-page text-xs text-muted">
      <tr className="h-8">
        {columns.map(({ field, beforeLast }) => (
          <Fragment key={field}>
            <th
              scope="col"
              className={cn('truncate px-1 py-1.5 font-normal', columnLook(field, folded))}
            >
              {titles[field]}
            </th>
            {beforeLast && (
              <th scope="col" className={cn('truncate py-1.5 font-normal', lastLook)}>
                Last
              </th>
            )}
          </Fragment>
        ))}
        <th scope="col" className={cn('px-1 py-1.5 font-normal', storedLook)}>
          Stored
        </th>
      </tr>
    </thead>
  )
}
