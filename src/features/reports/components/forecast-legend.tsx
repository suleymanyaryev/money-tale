/** The lines are told apart by their stroke too: thick, dashed and thin. */
export function ForecastLegend() {
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted *:flex *:items-center *:gap-1">
      <span>
        <span className="w-4 border-t-[2.5px] border-accent" /> this month
      </span>
      <span>
        <span className="w-4 border-t-2 border-dashed border-accent" /> forecast
      </span>
      <span>
        <span className="w-4 border-t-[1.5px] border-muted/60" /> usual month
      </span>
    </p>
  )
}
