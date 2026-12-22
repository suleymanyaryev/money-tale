export function ProductCount({ count }: { count: number }) {
  return (
    count > 0 && (
      <span className="ml-2 shrink-0 rounded-full bg-tint px-2 text-xs font-normal text-muted">
        {count} {count === 1 ? 'product' : 'products'}
      </span>
    )
  )
}
