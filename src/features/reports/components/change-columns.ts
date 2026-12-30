import { cn } from '@/shared/lib/cn'

/**
 * The columns of the lists. A narrow list has two lines a row: the name with its amount and change,
 * then the bar with the usual.
 */
export const changeColumns = (isCompared: boolean) =>
  cn(
    'grid items-center gap-x-2 pr-3 pl-8 @xl:gap-x-4 @xl:pr-4 @xl:pl-9',
    isCompared
      ? 'grid-cols-[minmax(0,1fr)_minmax(3.5rem,auto)_minmax(4rem,auto)] @xl:grid-cols-[minmax(8rem,1.1fr)_minmax(4rem,2fr)_minmax(5.5rem,auto)_minmax(5.5rem,auto)_minmax(5rem,auto)]'
      : 'grid-cols-[minmax(0,1fr)_auto] @xl:grid-cols-[minmax(8rem,1.1fr)_minmax(4rem,2fr)_minmax(5.5rem,auto)]',
  )
