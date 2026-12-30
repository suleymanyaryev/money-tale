import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CellField } from '../logic/cell-value'
import { doubtText } from '../logic/row-reasons'
import type { slipFields } from '../logic/slip'
import { SlipField } from './slip-field'

interface SlipRowProps extends Pick<
  ComponentProps<typeof SlipField>,
  'row' | 'lists' | 'editorLists' | 'last' | 'onMove'
> {
  slipField: (typeof slipFields)[number]
  /** The reader of a scan was not sure of it. */
  unsure: boolean
}

const looks: Partial<Record<CellField, { placeholder: string; className?: string }>> = {
  'shop name': {
    placeholder: 'Shop',
    className:
      'text-lg font-bold @max-md:[&_input]:py-1.5 @max-md:[&_input]:text-center @md:text-[13px]',
  },
  tags: { placeholder: '#home-ag', className: 'text-(--color-cat-amber)' },
  people: { placeholder: '@wife', className: 'text-(--color-cat-teal)' },
  event: { placeholder: '^Ramadan_2026', className: 'text-(--color-cat-purple)' },
  discount: { placeholder: '10% or total' },
}

export function SlipRow({ slipField, unsure, ...fieldProps }: SlipRowProps) {
  const { field, id, label } = slipField
  const inCheck = 'inCheck' in slipField
  const isShop = field === 'shop name'
  return (
    <div
      className={cn(
        'grid items-center gap-x-2 gap-y-0.5 text-[13px] text-muted',
        // The field beside it may have a doubt under it.
        fieldProps.row.proposed && 'content-start',
        inCheck ? 'grid-cols-[84px_minmax(0,1fr)]' : '@md:grid-cols-[46px_minmax(0,1fr)]',
        !inCheck && !isShop && '@max-md:grid-cols-[62px_minmax(0,1fr)]',
        '@md:[&_input]:py-0.5',
        field === 'note' && '@md:col-span-full',
      )}
    >
      <span aria-hidden className={cn(isShop && '@max-md:hidden')}>
        {label}
      </span>
      <SlipField
        {...fieldProps}
        field={field}
        id={id}
        label={label}
        placeholder={looks[field]?.placeholder}
        className={cn(looks[field]?.className, inCheck && 'tabular-nums [&_input]:text-right')}
      />
      {unsure && (
        <p
          className={cn(
            'col-start-2 text-xs leading-tight text-caution',
            isShop && '@max-md:col-start-1',
          )}
        >
          {doubtText(label.toLowerCase())}
        </p>
      )}
    </div>
  )
}
