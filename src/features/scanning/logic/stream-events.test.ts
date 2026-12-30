import { expect, it } from 'vitest'
import { takeEvents } from './stream-events'

/** The events of a stream that arrives in these chunks. */
function eventsOf(chunks: string[]) {
  const all: string[] = []
  let rest = ''
  for (const chunk of chunks) {
    const taken = takeEvents(rest + chunk)
    all.push(...taken.events)
    rest = taken.rest
  }
  return { all, rest }
}

const stream =
  'data: {"a":1}\n\n: still thinking\n\nevent: x\ndata: {"b":"data: 2"}\n\ndata:[DONE]\n\n'
const events = ['{"a":1}', '{"b":"data: 2"}', '[DONE]']

it('takes the data of each event and leaves out comments and names', () => {
  expect(eventsOf([stream])).toEqual({ all: events, rest: '' })
})

it('takes the same events wherever the stream is cut', () => {
  for (let at = 0; at <= stream.length; at += 1) {
    expect(eventsOf([stream.slice(0, at), stream.slice(at)])).toEqual({ all: events, rest: '' })
  }
  expect(eventsOf([...stream])).toEqual({ all: events, rest: '' })
})

it('reads lines that end as on Windows, also cut between the two marks', () => {
  expect(eventsOf(['data: 1\r', '\n\r\ndata: 2\r\n'])).toEqual({ all: ['1', '2'], rest: '' })
})

it('keeps an event that is not whole yet', () => {
  expect(eventsOf(['data: 1\n\ndata: {"a"'])).toEqual({ all: ['1'], rest: 'data: {"a"' })
})
