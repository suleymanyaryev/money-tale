import { Link } from '@tanstack/react-router'

export function ItemGone() {
  return (
    <div className="grid justify-items-center gap-2 py-10">
      <h1 className="text-lg font-bold">This item is gone</h1>
      <Link to="/items" className="text-anchor underline">
        Go to Items
      </Link>
    </div>
  )
}
