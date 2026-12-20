import { Link } from '@tanstack/react-router'

export function MissingRates({ currencies }: { currencies: string[] }) {
  return (
    <p className="text-sm text-caution">
      {currencies.join(', ')} not included, no rate.{' '}
      <Link to="/settings" hash="rates" className="text-anchor underline">
        Add a rate
      </Link>
    </p>
  )
}
