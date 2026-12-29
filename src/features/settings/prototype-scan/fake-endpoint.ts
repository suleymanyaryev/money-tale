// PROTOTYPE (receipt scanning settings): a faked endpoint. No request is made and nothing is stored.
import { useEffect, useState } from 'react'

export type Style = 'anthropic' | 'openai'

export interface Endpoint {
  style: Style
  url: string
  key: string
  test: 'none' | 'checking' | 'passed' | 'wrong-key' | 'no-answer'
  /** The endpoint has a list of models. */
  listed: boolean
  model: string
  effort: string
  image: 'none' | 'running' | 'passed' | 'failed'
  advanced: boolean
  maxTokens: string
  headers: string
  /** What was changed last, when that cleared the model and the tests. */
  cleared?: string
}

export const styleNames: Record<Style, string> = {
  anthropic: 'Anthropic style',
  openai: 'OpenAI style',
}
export const urlExamples: Record<Style, string> = {
  anthropic: 'https://api.anthropic.com/v1',
  openai: 'https://openrouter.ai/api/v1',
}
export const added: Record<Style, string> = {
  anthropic: '/models and /messages',
  openai: '/models and /chat/completions',
}
export const models = ['vision-small', 'vision-large', 'text-only-large']
export const efforts = ['Provider default', 'low', 'medium', 'high']
export const testFailures = {
  'wrong-key': 'The endpoint refused the key.',
  'no-answer': 'The endpoint did not answer. Check the connection and the base URL.',
}
export const imageFailure = 'This model does not read images. Choose another model.'

const blank: Endpoint = {
  style: 'openai',
  url: '',
  key: '',
  test: 'none',
  listed: true,
  model: '',
  effort: efforts[0]!,
  image: 'none',
  advanced: false,
  maxTokens: '16000',
  headers: '',
}
const filled: Endpoint = { ...blank, url: urlExamples.openai, key: 'sk-made-up-0000000000000000' }
const passed: Endpoint = { ...filled, test: 'passed' }
const chosen: Endpoint = { ...passed, model: 'vision-small' }

const presets: Record<string, Endpoint> = {
  empty: blank,
  filled,
  checking: { ...filled, test: 'checking' },
  'wrong-key': { ...filled, test: 'wrong-key' },
  'no-answer': { ...filled, url: 'https://api.example.test/v1', test: 'no-answer' },
  passed,
  typed: { ...passed, url: 'https://opencode.example.test/zen/go/v1', listed: false, model: 'qwen-vision' , image: 'passed' },
  'image-running': { ...chosen, image: 'running' },
  'image-failed': { ...chosen, model: 'text-only-large', image: 'failed' },
  ready: { ...chosen, image: 'passed' },
  advanced: {
    ...chosen,
    image: 'passed',
    effort: 'low',
    advanced: true,
    headers: 'x-opencode-session: anything\nuser-agent: money-tale',
  },
  changed: { ...filled, key: 'sk-made-up-1111', cleared: 'key' },
}

export const settingStates = [
  { key: 'empty', name: 'Nothing set' },
  { key: 'filled', name: 'Filled, not tested' },
  { key: 'checking', name: 'Test: checking' },
  { key: 'wrong-key', name: 'Test failed: wrong key' },
  { key: 'no-answer', name: 'Test failed: no answer' },
  { key: 'passed', name: 'Test passed, choose a model' },
  { key: 'typed', name: 'No list: model typed' },
  { key: 'image-running', name: 'Image test: running' },
  { key: 'image-failed', name: 'Image test: failed' },
  { key: 'ready', name: 'Ready' },
  { key: 'advanced', name: 'Ready, advanced open' },
  { key: 'changed', name: 'Key changed: cleared' },
]

/** The settled rules: a change of style, URL or key clears the model and both tests; a change of the model only the image test. */
export function useFakeEndpoint(state: string) {
  const [endpoint, setEndpoint] = useState(presets[state] ?? blank)
  const set = (change: Partial<Endpoint>) => setEndpoint((now) => ({ ...now, ...change }))
  useEffect(() => {
    if (endpoint.test !== 'checking' || state === 'checking') {
      return
    }
    const timer = setTimeout(
      () =>
        set({
          test: endpoint.key.includes('bad')
            ? 'wrong-key'
            : endpoint.url.includes('example')
              ? 'no-answer'
              : 'passed',
          listed: !endpoint.url.includes('opencode'),
        }),
      1200,
    )
    return () => clearTimeout(timer)
  }, [endpoint.test, endpoint.key, endpoint.url, state])
  useEffect(() => {
    if (endpoint.image !== 'running' || state === 'image-running') {
      return
    }
    const timer = setTimeout(
      () => set({ image: endpoint.model.includes('text') ? 'failed' : 'passed' }),
      1500,
    )
    return () => clearTimeout(timer)
  }, [endpoint.image, endpoint.model, state])

  const clearing = (cleared: string, change: Partial<Endpoint>) => {
    const had = endpoint.test !== 'none' || endpoint.model !== ''
    set({ ...change, test: 'none', model: '', image: 'none', cleared: had ? cleared : undefined })
  }
  return {
    endpoint,
    set,
    setStyle: (style: Style) => clearing('API style', { style }),
    setUrl: (url: string) => clearing('base URL', { url }),
    setKey: (key: string) => clearing('key', { key }),
    test: () => set({ test: 'checking', cleared: undefined }),
    setModel: (model: string) => set({ model, image: model ? 'running' : 'none' }),
    testImage: () => set({ image: 'running' }),
    canTest: endpoint.url !== '' && endpoint.key !== '',
  }
}

export type Fake = ReturnType<typeof useFakeEndpoint>
