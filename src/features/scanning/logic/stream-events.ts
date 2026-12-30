/** The data of the whole events in a piece of a streamed reply, and what is left for the next piece. */
export function takeEvents(received: string) {
  const lines = received.split('\n')
  const rest = lines.pop()!
  const events = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice('data:'.length).trim())
  return { events, rest }
}
