interface Rate {
  startDate: string
  rate: number
}

/** The rate valid on `today` and the first one that starts after it. */
export function ratesAround<T extends Rate>(rates: T[], today: string) {
  const byDate = rates.toSorted((a, b) => a.startDate.localeCompare(b.startDate))
  return {
    current: byDate.findLast((rate) => rate.startDate <= today),
    next: byDate.find((rate) => rate.startDate > today),
  }
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** `2026-11-01` as `1 Nov 2026`. */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${months[month! - 1]} ${year}`
}
