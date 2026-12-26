import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CellField } from '../logic/cell-value'
import type { slipFields } from '../logic/slip'
import { SlipField } from './slip-field'

interface SlipRowProps extends Pick<
  ComponentProps<typeof SlipField>,
  'row' | 'lists' | 'editorLists' | 'last' | 'onMove'
> {
  slipField: (typeof slipFields)[number]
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

export function SlipRow({ slipField, ...fieldProps }: SlipRowProps) {
  const { field, id, label } = slipField
  const inCheck = 'inCheck' in slipField
  const isShop = field === 'shop name'
  return (
    <div
      className={cn(
        'grid items-center gap-2 text-[13px] text-muted',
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
    </div>
  )
}
