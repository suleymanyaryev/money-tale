interface Rate {
  startDate: string
  rate: number
}

export function ratesAround<T extends Rate>(rates: T[], today: string) {
  const byDate = rates.toSorted((a, b) => a.startDate.localeCompare(b.startDate))
  return {
    current: byDate.findLast((rate) => rate.startDate <= today),
    next: byDate.find((rate) => rate.startDate > today),
  }
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${months[month! - 1]} ${year}`
}
