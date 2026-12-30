import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  emptyEndpoint,
  isReadyToScan,
  type SavedEndpoint,
} from '@/shared/receipt-reading/scanning-endpoint'
import { useUndoStore } from '@/shared/undo/undo-store'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { offered, pick, shownIn } from '@/shared/ui/test-pick'
import type { AskFetch } from '../utils/ask-endpoint'
import { ScanningSettings } from './scanning-settings'

// The one setting, as every tab sees it. The writes and the rules of `@/db/scanning-endpoint` are real.
const setting = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = {
    rows: [] as { value: string }[] | undefined,
    fails: false,
    listeners,
    set(rows: { value: string }[] | undefined) {
      state.rows = rows
      for (const listener of listeners) {
        listener()
      }
    },
  }
  return state
})
vi.mock('@/db/settings', () => ({
  settingQuery: () => ({}),
  changeSetting: async (_key: string, change: (old: string | undefined) => string) => {
    await Promise.resolve()
    if (setting.fails) {
      throw new Error('disk full')
    }
    setting.set([{ value: change(setting.rows?.[0]?.value) }])
  },
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () =>
    useSyncExternalStore(
      (listener) => {
        setting.listeners.add(listener)
        return () => setting.listeners.delete(listener)
      },
      () => setting.rows,
    ),
}))
const scanningFetch = vi.hoisted(() => vi.fn<AskFetch>())
vi.mock('../utils/scanning-fetch', () => ({ scanningFetch }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))

const passed = { ok: true } as const
const filled = { baseUrl: 'https://ai.example/v1', key: 'sk-1' }
const connected = { ...filled, connectionTest: passed }
const ready = { ...connected, model: 'reader-2', imageTest: passed }

const listOf = (...models: string[]) => Response.json({ data: models.map((id) => ({ id })) })
const withLevels = (levels: Record<string, string[] | undefined>) =>
  Response.json({
    data: Object.entries(levels).map(([id, efforts]) => ({ id, reasoning_efforts: efforts })),
  })
const replyOf = (content: string) =>
  new Response(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`)
const readsTheImage = () => replyOf('7394')

/** What the endpoint answers for its list of models and for a question. */
const answers = { list: () => listOf('reader-2', 'small-1'), chat: readsTheImage } as {
  list: () => Response | Promise<Response>
  chat: () => Response | Promise<Response>
}

/** Also waits for what follows from it. */
const actLater = (work: () => void) =>
  act(() => {
    work()
    return Promise.resolve()
  })

/** An answer that comes when the test says so. */
function late() {
  const { promise, resolve } = Promise.withResolvers<Response>()
  return { answer: () => promise, give: (response: Response) => actLater(() => resolve(response)) }
}

const asked = (path: string) => scanningFetch.mock.calls.filter(([url]) => url.endsWith(path))

beforeEach(() => {
  setting.rows = []
  setting.fails = false
  answers.list = () => listOf('reader-2', 'small-1')
  answers.chat = readsTheImage
  scanningFetch
    .mockReset()
    .mockImplementation((url) =>
      Promise.resolve(url.endsWith('/models') ? answers.list() : answers.chat()),
    )
  useUndoStore.setState({ message: undefined })
})
afterEach(() => {
  cleanup()
  build.isDesktopApp = false
  vi.restoreAllMocks()
})

const saved = () => JSON.parse(setting.rows![0]!.value) as SavedEndpoint
const save = (fields: Partial<SavedEndpoint>) =>
  setting.set([{ value: JSON.stringify({ ...emptyEndpoint, ...fields }) }])
const inOtherTab = (fields: Partial<SavedEndpoint>) =>
  actLater(() => save({ ...saved(), ...fields }))

const show = () =>
  render(
    <Panes entry={1}>
      <Pane start={() => {}}>
        <ScanningSettings />
      </Pane>
    </Panes>,
  )
/** The words of the row, also behind the dialog. */
const rowSays = () => screen.getAllByRole('status', { hidden: true })[0]!.textContent
const dialog = () => screen.getByRole('dialog')
const url = () => screen.getByLabelText<HTMLInputElement>('Base URL')
const key = () => screen.getByLabelText<HTMLInputElement>('Key')
const model = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Model' })
const typedModel = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Model' })
const effort = () => screen.getByRole('combobox', { name: 'Effort level' })
const cap = () => screen.getByLabelText<HTMLInputElement>('Cap on reply tokens')
const headers = () => screen.getByLabelText<HTMLTextAreaElement>('Extra headers')
const isUnfolded = () => cap().matches('details[open] *')
const button = (name: string) => screen.getByRole('button', { name })
const step = (title: string) => screen.getByRole('heading', { name: new RegExp(`^${title}`) })
const isLocked = (title: string) => step(title).textContent.includes('after')
const focused = (find: () => HTMLElement) =>
  waitFor(() => expect(find().matches(':focus')).toBe(true))

async function open(fields?: Partial<SavedEndpoint>) {
  if (fields) {
    save(fields)
  }
  const user = userEvent.setup()
  show()
  await user.click(screen.getByRole('button'))
  await screen.findByRole('dialog')
  return user
}

describe('the row', () => {
  it.each<[string, Partial<SavedEndpoint>]>([
    ['Not set up', {}],
    ['Set up but not tested · ai.example', filled],
    ['No model chosen · ai.example', connected],
    ['Ready to scan · ai.example · reader-2', ready],
    [
      'Image test failed: This model does not read images.',
      { ...ready, imageTest: { ok: false, reason: 'This model does not read images.' } },
    ],
  ])('says "%s", and the sign of the dialog says the same', async (words, fields) => {
    await open(fields)
    expect(rowSays()).toBe(words)
    const state = words.split(/ · |: /, 1)[0]!
    expect(within(dialog()).getByRole('heading', { level: 2 }).textContent).toBe(
      `Scanning endpoint${state}`,
    )
  })

  it('says nothing until the database has answered', async () => {
    setting.rows = undefined
    show()
    expect(screen.getByText('Scanning endpoint')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    await actLater(() => save(ready))
    expect(rowSays()).toContain('Ready to scan')
  })
})

describe('the steps by keyboard', () => {
  it('go from the base URL to a model that is ready to scan', async () => {
    const user = await open()
    await focused(url)
    expect(['Connection test', 'Model', 'Image test'].map((title) => isLocked(title))).toEqual([
      true,
      true,
      true,
    ])

    await user.keyboard('https://ai.example/v1')
    await user.tab()
    await focused(key)
    await user.keyboard('sk-1')
    expect(saved()).toMatchObject(filled)
    expect(isLocked('Connection test')).toBe(false)
    expect(isLocked('Model')).toBe(true)
    expect(scanningFetch).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    await focused(model)
    expect(screen.getByText('The endpoint answers and did not refuse the key.')).toBeTruthy()
    expect(await offered(user, model())).toEqual(['reader-2', 'small-1'])
    expect(asked('/chat/completions')).toHaveLength(0)

    await pick(user, model(), 'reader-2')
    expect(await screen.findByText('reader-2 reads images.')).toBeTruthy()
    expect(isReadyToScan(saved())).toBe(true)
    expect(asked('/models')).toHaveLength(1)
    expect(asked('/chat/completions')).toHaveLength(1)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(rowSays()).toContain('Ready to scan')
  })

  it('test with Enter in the base URL too, and on the button', async () => {
    const user = await open({ ...filled, connectionTest: { ok: false, reason: 'No.' } })
    await focused(url)
    await user.keyboard('{Enter}')
    await focused(model)
    await user.click(button('Test'))
    await waitFor(() => expect(asked('/models')).toHaveLength(2))
    await focused(model)
  })

  it('test the key as it was just typed', async () => {
    const user = await open(filled)
    await user.click(key())
    await user.keyboard('2{Enter}')
    await focused(model)
    expect(asked('/models')[0]![1].headers).toMatchObject({ authorization: 'Bearer sk-12' })
  })

  it.each<[string, Partial<SavedEndpoint>, () => HTMLElement]>([
    ['the base URL when nothing is set', {}, url],
    [
      'the base URL after a failed connection test',
      { ...filled, connectionTest: { ok: false, reason: 'No.' } },
      url,
    ],
    ['Test when it has not run', filled, () => button('Test')],
    ['the model when none is chosen', connected, model],
    [
      'the image test when it has not run',
      { ...ready, imageTest: null },
      () => button('Test again'),
    ],
    ['Close when all is done', ready, () => button('Close')],
  ])('start at %s', async (_place, fields, place) => {
    await open(fields)
    await focused(place)
  })

  it('leave the keyboard where it was moved to while the test ran', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open(filled)
    await user.click(key())
    await user.keyboard('{Enter}')
    await screen.findByText('Asking the endpoint…')
    await user.click(url())
    await give(listOf('reader-2'))
    await screen.findByRole('combobox', { name: 'Model' })
    expect(url().matches(':focus')).toBe(true)
  })
})

it('an endpoint of the Anthropic style passes both tests', async () => {
  const delta = { type: 'text_delta', text: '7394' }
  answers.chat = () =>
    new Response(`data: ${JSON.stringify({ type: 'content_block_delta', index: 0, delta })}\n\n`)
  const user = await open({ ...filled, style: 'anthropic' })
  await user.click(button('Test'))
  await focused(model)
  await pick(user, model(), 'reader-2')
  expect(await screen.findByText('reader-2 reads images.')).toBeTruthy()
  expect(isReadyToScan(saved())).toBe(true)
  expect(asked('/messages')).toHaveLength(1)
})

describe('the connection test', () => {
  it.each<[string, () => Response | Promise<Response>, string]>([
    [
      'a wrong key',
      () => new Response('', { status: 401 }),
      'The endpoint did not accept the key (401).',
    ],
    [
      'no answer',
      () => Promise.reject(new TypeError('Failed to fetch')),
      'The endpoint did not answer. Check the connection and the base URL.',
    ],
    [
      'another error',
      () => new Response('{"error":{"message":"Not found"}}', { status: 404 }),
      'The endpoint answered with an error (404): Not found.',
    ],
  ])('says %s, and step 1 is not done', async (_what, list, sentence) => {
    answers.list = list
    const user = await open(filled)
    await user.click(button('Test'))
    expect(await within(dialog()).findByText(sentence)).toBeTruthy()
    expect(step('The endpoint').textContent).not.toContain('done')
    expect(step('Connection test').textContent).toContain('failed')
    expect(isLocked('Model')).toBe(true)
    expect(rowSays()).toContain(`Connection test failed: ${sentence}`)
  })

  it('runs once for two presses', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open(filled)
    await user.click(key())
    await user.keyboard('{Enter}')
    await screen.findByText('Asking the endpoint…')
    await user.keyboard('{Enter}')
    await user.click(button('Test'))
    await give(listOf('reader-2'))
    await screen.findByRole('combobox', { name: 'Model' })
    expect(asked('/models')).toHaveLength(1)
  })
})

describe('the model', () => {
  it('is typed where the endpoint lists none, and tested on Enter and not while it is typed', async () => {
    answers.list = () => listOf()
    const user = await open(connected)
    await focused(typedModel)
    await user.keyboard('reader-9')
    expect(saved().model).toBe('reader-9')
    expect(asked('/chat/completions')).toHaveLength(0)
    await user.tab()
    expect(asked('/chat/completions')).toHaveLength(0)

    await user.click(typedModel())
    await user.keyboard('{Enter}')
    expect(await screen.findByText('reader-9 reads images.')).toBeTruthy()
    expect(asked('/chat/completions')).toHaveLength(1)

    await user.click(typedModel())
    await user.keyboard('0')
    expect(saved()).toMatchObject({ model: 'reader-90', imageTest: null, connectionTest: passed })
    await user.click(button('Test again'))
    expect(await screen.findByText('reader-90 reads images.')).toBeTruthy()
  })

  it('that does not read images says so, and another one is tested', async () => {
    answers.chat = () => replyOf('I see no image.')
    const user = await open(connected)
    await screen.findByRole('combobox', { name: 'Model' })
    await pick(user, model(), 'small-1')
    expect(await within(dialog()).findByText('This model does not read images.')).toBeTruthy()

    const { answer, give } = late()
    answers.chat = answer
    await pick(user, model(), 'reader-2')
    expect(await screen.findByText('Sending a small image to reader-2…')).toBeTruthy()
    expect(within(dialog()).queryByText('This model does not read images.')).toBeNull()
    await give(readsTheImage())
    expect(await screen.findByText('reader-2 reads images.')).toBeTruthy()
  })
})

describe('the effort level', () => {
  it('offers the usual three where the list says nothing, and is saved with no test cleared', async () => {
    const user = await open(ready)
    await screen.findByRole('combobox', { name: 'Model' })
    expect(shownIn(effort())).toBe('Provider default')
    expect(await offered(user, effort())).toEqual(['Provider default', 'low', 'medium', 'high'])
    await pick(user, effort(), 'low')
    expect(saved()).toEqual({ ...emptyEndpoint, ...ready, effort: 'low' })
    expect(shownIn(effort())).toBe('low')
    expect(asked('/chat/completions')).toHaveLength(0)
    await user.click(button('Test again'))
    await waitFor(() => expect(asked('/chat/completions')).toHaveLength(1))
    expect(asked('/chat/completions')[0]![1].body).toContain('"reasoning_effort":"low"')

    await pick(user, effort(), 'Provider default')
    expect(saved().effort).toBeNull()
  })

  it('offers only the levels that the list gives the model', async () => {
    answers.list = () => withLevels({ 'reader-2': ['max', 'low'], 'small-1': [] })
    const user = await open(connected)
    await screen.findByRole('combobox', { name: 'Model' })
    await pick(user, model(), 'reader-2')
    expect(await offered(user, effort())).toEqual(['Provider default', 'low', 'max'])
    await pick(user, model(), 'small-1')
    expect(await offered(user, effort())).toEqual(['Provider default'])
  })

  it('stays for a model that has it, and goes back to the default for one that has not', async () => {
    answers.list = () => withLevels({ a: ['low', 'max'], b: ['max'], c: undefined })
    const user = await open({ ...ready, model: 'a', effort: 'max' })
    await screen.findByRole('combobox', { name: 'Model' })
    await pick(user, model(), 'b')
    expect(saved()).toMatchObject({ model: 'b', effort: 'max' })
    await pick(user, model(), 'c')
    expect(saved()).toMatchObject({ model: 'c', effort: null })
    expect(shownIn(effort())).toBe('Provider default')
    await waitFor(() => expect(asked('/chat/completions')).toHaveLength(2))
    expect(asked('/chat/completions')[1]![1].body).not.toContain('effort')
  })

  it('goes back to the default for a typed model that is not known to have it', async () => {
    answers.list = () => listOf()
    const user = await open({ ...connected, effort: 'max' })
    await focused(typedModel)
    await user.keyboard('r')
    expect(saved()).toMatchObject({ model: 'r', effort: null })
    await pick(user, effort(), 'high')
    await user.click(typedModel())
    await user.keyboard('2')
    expect(saved()).toMatchObject({ model: 'r2', effort: 'high' })
  })

  it('that is saved shows while the list loads, and when it does not come or no longer has it', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open({ ...ready, effort: 'xhigh' })
    expect(shownIn(effort())).toBe('xhigh')
    expect(effort().matches(':disabled, [data-disabled]')).toBe(true)
    await give(withLevels({ 'reader-2': ['low'] }))
    expect(await offered(user, effort())).toEqual(['Provider default', 'low', 'xhigh'])
    expect(saved().effort).toBe('xhigh')
  })

  it('can be chosen when the list does not come', async () => {
    answers.list = () => Promise.reject(new TypeError('Failed to fetch'))
    const user = await open({ ...ready, effort: 'xhigh' })
    await screen.findByText(/^The list of models did not load/)
    await pick(user, effort(), 'medium')
    expect(saved().effort).toBe('medium')
  })

  it('that the endpoint refuses fails the image test with its error', async () => {
    answers.chat = () =>
      new Response('{"error":{"message":"Unsupported value: high"}}', { status: 400 })
    const user = await open({ ...ready, effort: 'high' })
    await user.click(button('Test again'))
    const sentence = 'The endpoint answered with an error (400): Unsupported value: high.'
    expect(await within(dialog()).findByText(sentence)).toBeTruthy()
    expect(saved().imageTest).toEqual({ ok: false, reason: sentence })
  })
})

it('saves no key with the result of a test whose error repeats it', async () => {
  answers.chat = () =>
    new Response(`{"error":{"message":"No rights for ${ready.key}"}}`, { status: 400 })
  const user = await open(ready)
  await user.click(button('Test again'))
  const sentence = 'The endpoint answered with an error (400): No rights for …'
  expect(await within(dialog()).findByText(sentence)).toBeTruthy()
  expect(saved().imageTest).toEqual({ ok: false, reason: sentence })
})

/** Said as a status, since it shows while the user types. */
function expectRefused(control: HTMLElement, reason: string) {
  const line = within(dialog()).getByText(reason)
  expect(line.getAttribute('role')).toBe('status')
  expect(control.getAttribute('aria-describedby')?.split(' ')).toContain(line.id)
}

describe('the advanced settings', () => {
  it.each<[string, Partial<SavedEndpoint>, boolean]>([
    ['folded with the defaults', {}, false],
    ['open with another cap', { maxTokens: 8000 }, true],
    ['open with an extra header', { extraHeaders: { 'x-a': '1' } }, true],
  ])('are %s', async (_how, fields, isOpen) => {
    const user = await open({ ...ready, ...fields })
    expect(isUnfolded()).toBe(isOpen)
    await user.click(screen.getByText('Advanced settings'))
    expect(isUnfolded()).toBe(!isOpen)
  })

  it('stay open when the last of them goes back to its default', async () => {
    const user = await open({ ...ready, maxTokens: 8000 })
    expect(cap().value).toBe('8000')
    await user.clear(cap())
    await user.keyboard('16000')
    expect(saved()).toEqual({ ...emptyEndpoint, ...ready })
    expect(isUnfolded()).toBe(true)
  })

  it('save the cap as it is typed, and clear no test', async () => {
    const user = await open(ready)
    await user.click(screen.getByText('Advanced settings'))
    expect(cap().value).toBe('16000')
    await user.clear(cap())
    await user.keyboard('8000')
    expect(saved()).toEqual({ ...emptyEndpoint, ...ready, maxTokens: 8000 })
  })

  it('refuse a cap that is no whole number, and keep what was typed with the reason', async () => {
    const user = await open({ ...ready, maxTokens: 8000 })
    const reason = 'Type a whole number above zero, in digits only.'
    await user.click(cap())
    await user.keyboard('{End}.5')
    expectRefused(cap(), reason)
    expect(cap().getAttribute('aria-invalid')).toBe('true')
    await user.tab()
    expect(cap().value).toBe('8000.5')
    expectRefused(cap(), reason)
    expect(saved().maxTokens).toBe(8000)

    await user.click(cap())
    await user.keyboard('{End}{Backspace}{Backspace}')
    expect(cap().getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByText(/^Type a whole number/)).toBeNull()
  })

  it('show a refused value no more when the dialog is opened again', async () => {
    const user = await open({ ...ready, maxTokens: 8000 })
    await user.clear(cap())
    await user.click(button('Close'))
    await user.click(button('Change'))
    expect(cap().value).toBe('8000')
    expect(cap().getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByText(/^Type a whole number/)).toBeNull()
  })

  it('save the extra headers, and refuse a wrong line by its number', async () => {
    const user = await open(ready)
    await user.click(screen.getByText('Advanced settings'))
    await user.click(headers())
    await user.keyboard('x-session: a{Enter}')
    expect(headers().matches(':focus')).toBe(true)
    expect(saved()).toEqual({ ...emptyEndpoint, ...ready, extraHeaders: { 'x-session': 'a' } })
    await user.keyboard('user agent')
    const reason =
      'Line 2 is not “name: value” in plain Latin characters, with no space in the name.'
    expectRefused(headers(), reason)
    expect(headers().getAttribute('aria-invalid')).toBe('true')
    await user.tab()
    expect(headers().value).toBe('x-session: a\nuser agent')
    expect(saved().extraHeaders).toEqual({ 'x-session': 'a' })
  })

  it('reach the list of models and the image test', async () => {
    const user = await open({ ...filled, maxTokens: 8000 })
    await user.click(headers())
    await user.keyboard('X-Session: a')
    await user.click(button('Test'))
    await focused(model)
    await pick(user, model(), 'reader-2')
    await screen.findByText('reader-2 reads images.')
    expect(asked('/models')[0]![1].headers).toMatchObject({ 'x-session': 'a' })
    const [, question] = asked('/chat/completions')[0]!
    expect(question.headers).toMatchObject({ 'x-session': 'a' })
    expect(question.body).toContain('"max_tokens":8000')
  })

  it('ask for the list of models only once when they are typed while it loads', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open({ ...ready, maxTokens: 8000 })
    await user.click(cap())
    await user.keyboard('{End}00')
    await give(listOf('reader-2'))
    await screen.findByRole('combobox', { name: 'Model' })
    expect(asked('/models')).toHaveLength(1)
  })

  it('show the change of another tab, but not in the field that has the keyboard', async () => {
    const user = await open({ ...ready, maxTokens: 8000 })
    await user.click(cap())
    await inOtherTab({ maxTokens: 9000, extraHeaders: { 'x-a': '1' } })
    expect(cap().value).toBe('8000')
    expect(headers().value).toBe('x-a: 1')
    await user.tab()
    expect(cap().value).toBe('9000')
  })
})

describe('a ready endpoint that is opened again', () => {
  it('is still ready and has the list of models again, with one more request', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open(ready)
    expect(screen.getByText('Loading the list of models…')).toBeTruthy()
    await give(listOf('reader-2', 'small-1'))
    expect(model().value).toBe('reader-2')
    expect(await offered(user, model())).toEqual(['reader-2', 'small-1'])
    expect(saved()).toEqual({ ...emptyEndpoint, ...ready })

    await user.click(button('Close'))
    await user.click(button('Change'))
    await screen.findByRole('combobox', { name: 'Model' })
    expect(asked('/models')).toHaveLength(1)
  })

  it('stays ready when the list does not come', async () => {
    answers.list = () => Promise.reject(new TypeError('Failed to fetch'))
    await open(ready)
    expect(await screen.findByText(/^The list of models did not load/)).toBeTruthy()
    expect(isReadyToScan(saved())).toBe(true)
  })
})

describe('a change', () => {
  it.each([
    ['base URL', url],
    ['key', key],
  ])('of the %s clears the model and both tests', async (name, field) => {
    const user = await open(ready)
    await user.click(field())
    await user.keyboard('{End}x')
    expect(saved()).toMatchObject({ model: '', connectionTest: null, imageTest: null })
    expect(
      screen.getByText(`The ${name} changed, so the model and both tests were cleared.`),
    ).toBeTruthy()
    expect(isLocked('Model')).toBe(true)
    expect(isLocked('Image test')).toBe(true)
  })

  it('of the API style clears the model and both tests, and shows the example of the style', async () => {
    const user = await open(ready)
    await user.click(screen.getByRole('radio', { name: 'Anthropic style' }))
    expect(saved()).toEqual({ ...emptyEndpoint, ...filled, style: 'anthropic' })
    expect(
      screen.getByText('The API style changed, so the model and both tests were cleared.'),
    ).toBeTruthy()
    expect(isLocked('Model')).toBe(true)
    expect(isLocked('Image test')).toBe(true)
    expect(dialog().textContent).toContain(
      'as in https://api.anthropic.com/v1. The app adds /models and /messages.',
    )
    expect(url().placeholder).toBe('https://api.anthropic.com/v1')

    await user.click(screen.getByRole('radio', { name: 'OpenAI style' }))
    expect(saved().style).toBe('openai')
  })

  it('is saved without the spaces around it', async () => {
    const user = await open()
    await user.click(key())
    await user.paste(' sk-1\n')
    expect(saved().key).toBe('sk-1')
  })

  it('that cannot be saved says so', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = await open()
    setting.fails = true
    await user.click(key())
    await user.keyboard('s')
    await waitFor(() =>
      expect(useUndoStore.getState().message?.text).toBe('Could not save the scanning endpoint.'),
    )
  })
})

describe('a late answer', () => {
  it('is kept after the dialog was closed, and takes no keyboard', async () => {
    const { answer, give } = late()
    answers.chat = answer
    const user = await open(connected)
    await screen.findByRole('combobox', { name: 'Model' })
    await pick(user, model(), 'reader-2')
    await user.click(button('Close'))
    expect(rowSays()).toContain('Set up but not tested')
    await give(readsTheImage())
    await waitFor(() => expect(rowSays()).toContain('Ready to scan'))
    expect(button('Change').matches(':focus')).toBe(true)
  })

  it('changes nothing once the key is another one', async () => {
    const { answer, give } = late()
    answers.list = answer
    const user = await open(filled)
    await user.click(key())
    await user.keyboard('{Enter}')
    await screen.findByText('Asking the endpoint…')
    await user.keyboard('2')
    expect(screen.queryByText('Asking the endpoint…')).toBeNull()
    await give(listOf('reader-2'))
    expect(saved()).toEqual({ ...emptyEndpoint, ...filled, key: 'sk-12' })
    expect(isLocked('Model')).toBe(true)
    expect(key().matches(':focus')).toBe(true)
  })

  it('of the image changes nothing once the model is another one', async () => {
    const first = late()
    answers.chat = first.answer
    const user = await open(connected)
    await screen.findByRole('combobox', { name: 'Model' })
    await pick(user, model(), 'reader-2')
    await screen.findByText('Sending a small image to reader-2…')
    const second = late()
    answers.chat = second.answer
    await pick(user, model(), 'small-1')
    await screen.findByText('Sending a small image to small-1…')
    await first.give(readsTheImage())
    expect(saved()).toMatchObject({ model: 'small-1', imageTest: null })
    expect(screen.getByText('Sending a small image to small-1…')).toBeTruthy()
    await second.give(replyOf('no'))
    await waitFor(() => expect(saved().imageTest?.ok).toBe(false))
  })
})

describe('another tab', () => {
  it('shows its change here, but not in the field that has the keyboard', async () => {
    const user = await open(filled)
    await user.click(key())
    await inOtherTab({ baseUrl: 'https://other.example/v1', key: 'sk-other' })
    expect(url().value).toBe('https://other.example/v1')
    expect(key().value).toBe('sk-1')
    await user.tab()
    expect(key().value).toBe('sk-other')
  })

  it('leaves the field alone also while the whole tab has lost the keyboard', async () => {
    await open(filled)
    act(() => key().focus())
    // As the browser does it: the event comes, and the field is still the active element.
    act(() => {
      key().dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    })
    await inOtherTab({ key: 'sk-other' })
    expect(key().value).toBe('sk-1')
  })

  it('shows the results of its tests here, and here no test runs', async () => {
    const { answer, give } = late()
    answers.list = answer
    await open(filled)
    await inOtherTab({ connectionTest: passed })
    expect(screen.queryByText('Asking the endpoint…')).toBeNull()
    expect(screen.getByText('The endpoint answers and did not refuse the key.')).toBeTruthy()
    await give(listOf('reader-2'))
    await inOtherTab({ model: 'reader-2' })
    expect(model().value).toBe('reader-2')
    expect(asked('/chat/completions')).toHaveLength(0)
  })
})

it('says what a scan sends and advises a low spend limit', async () => {
  await open()
  expect(dialog().textContent).toContain(
    'A scan sends the photo and the names of your items, products, categories and shops. No amount, person or note is sent.',
  )
  expect(dialog().textContent).toContain('Use a key with a low spend limit.')
  expect(dialog().textContent).toContain('The app adds /models and /chat/completions.')
  expect(url().placeholder).toBe('https://openrouter.ai/api/v1')
  expect(key().type).toBe('password')
})

it('names the HEIC decoder and its licence in the web app only', async () => {
  await open()
  expect(dialog().textContent).toContain(
    'Photos in HEIC are opened with libheif, under the licence LGPL-3.0.',
  )
  const link = within(dialog()).getByRole('link', { name: 'LGPL-3.0' })
  expect(link.getAttribute('href')).toBe('/libheif-licence.txt')
  cleanup()

  build.isDesktopApp = true
  await open()
  expect(dialog().textContent).toContain('Use a key with a low spend limit.')
  expect(dialog().textContent).not.toContain('HEIC')
})
