import { cn } from '@/shared/lib/cn'

/** Beside words that say what runs, as it says nothing itself. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-3.5 shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent',
        className,
      )}
    />
  )
}
