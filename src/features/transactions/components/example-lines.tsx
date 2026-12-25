const examples = [
  ['potato 11.64', 'Item and amount'],
  ['/taxi 20+15+20', 'Taxi, with the sum 55 stored'],
  ['$card 30 ; paid at the door', 'Wallet Card for this line, with a note'],
  ['bread 6 ? date:12-17', 'To finish, on another day'],
  ['@wife chocolate 20', 'For the person Wife'],
  ['#home-ag paint 85', 'Tagged home-ag'],
]

/** A popover over the quick line. */
export function ExampleLines() {
  return (
    <ul
      aria-label="Example lines"
      className="absolute bottom-full left-0 z-30 mb-1 grid w-max max-w-[90vw] gap-1 rounded-xl border border-edge bg-surface p-3 text-[13px] shadow-lg"
    >
      {examples.map(([line, shows]) => (
        <li key={line} className="flex items-baseline gap-3">
          <code className="w-52 shrink-0 rounded-sm bg-tint px-1.5 py-0.5">{line}</code>
          <span className="text-muted">{shows}</span>
        </li>
      ))}
    </ul>
  )
}
