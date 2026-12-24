interface MatchedTextProps {
  text: string
  match: string
}

export function MatchedText({ text, match }: MatchedTextProps) {
  const at = match ? text.toLowerCase().indexOf(match.toLowerCase()) : -1
  if (at === -1) {
    return text
  }
  const end = at + match.length
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-bold text-inherit underline decoration-accent underline-offset-3">
        {text.slice(at, end)}
      </mark>
      {text.slice(end)}
    </>
  )
}
