/** What every chart of the report shares, coloured from the tokens, which follow the theme. */
export const chartColors = {
  accent: 'var(--color-action)',
  ink: 'var(--color-text)',
  wallets: 'var(--color-success)',
  muted: 'var(--color-text-muted)',
  line: 'var(--color-line)',
  card: 'var(--color-card)',
}

const tick = { fill: chartColors.muted, fontSize: 11 }

export const gridLook = { vertical: false, stroke: chartColors.line }
export const xAxisLook = {
  tick,
  tickLine: false,
  axisLine: { stroke: chartColors.line },
  height: 20,
}
export const yAxisLook = { tick, tickLine: false, axisLine: false, tickCount: 4 }

/** The dot of the chosen point, with a ring of the card around it. */
export const activeDotLook = { r: 4, stroke: chartColors.card, strokeWidth: 2 }
