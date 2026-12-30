import { monthName, shiftMonth } from '@/shared/date/calendar-date'

export function monthTabs(today: string) {
  const month = today.slice(0, 7)
  return [
    {
      month: shiftMonth(month, -2),
      title: monthName(`${shiftMonth(month, -2)}-01`),
    },
    { month: shiftMonth(month, -1), title: 'Last month' },
    { month, title: 'This month' },
  ]
}
