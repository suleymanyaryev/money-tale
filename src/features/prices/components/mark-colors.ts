import { chartColors } from '@/shared/charts/chart-look'

/** Of the last, the lowest and the highest price: the class of a dot, and the same colour on the chart. */
export const markColors = {
  last: { dot: 'bg-ink', chart: chartColors.ink },
  lowest: { dot: 'bg-good', chart: 'var(--color-success-text)' },
  highest: { dot: 'bg-danger', chart: 'var(--color-error-text)' },
}
