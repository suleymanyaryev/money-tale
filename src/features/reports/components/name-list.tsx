/** "Food, Home and Taxi", each as strong as the ink around it is muted. */
export function NameList({ names }: { names: string[] }) {
  return names.map((name, index) => (
    <span key={name}>
      {index > 0 && (index === names.length - 1 ? ' and ' : ', ')}
      <span className="text-ink">{name}</span>
    </span>
  ))
}
