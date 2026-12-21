import { dateOf } from './days'

export function shiftMonth(month: string, by: number) {
  const [year, number] = month.split('-').map(Number) as [number, number]
  const moved = new Date(year, number - 1 + by, 1)
  return `${moved.getFullYear()}-${String(moved.getMonth() + 1).padStart(2, '0')}`
}

export function monthTabs(today: string) {
  const month = today.slice(0, 7)
  return [
    {
      month: shiftMonth(month, -2),
      title: dateOf(`${shiftMonth(month, -2)}-01`).toLocaleDateString('en-GB', { month: 'long' }),
    },
    { month: shiftMonth(month, -1), title: 'Last month' },
    { month, title: 'This month' },
  ]
}
