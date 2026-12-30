import { describe, expect, it } from 'vitest'
import {
  changeEndpoint,
  emptyEndpoint,
  isReadyToScan,
  type SavedEndpoint,
  type ScanningEndpoint,
} from './scanning-endpoint'

const ready: SavedEndpoint = {
  style: 'openai',
  baseUrl: 'https://ai.example/v1',
  key: 'sk-1',
  model: 'reader-2',
  effort: 'low',
  maxTokens: 8000,
  extraHeaders: { 'x-session': 'a' },
  connectionTest: { ok: true },
  imageTest: { ok: true },
}

describe('a change of the scanning endpoint', () => {
  it.each<[string, Partial<ScanningEndpoint>]>([
    ['API style', { style: 'anthropic' }],
    ['base URL', { baseUrl: 'https://other.example/v1' }],
    ['key', { key: 'sk-2' }],
  ])('of the %s clears the model and both tests, and nothing else', (_field, change) => {
    expect(changeEndpoint(ready, change)).toEqual({
      ...ready,
      ...change,
      model: '',
      connectionTest: null,
      imageTest: null,
    })
  })

  it('of the model clears the image test only', () => {
    expect(changeEndpoint(ready, { model: 'reader-3' })).toEqual({
      ...ready,
      model: 'reader-3',
      imageTest: null,
    })
  })

  it.each<[string, Partial<ScanningEndpoint>]>([
    ['effort level', { effort: null }],
    ['cap on reply tokens', { maxTokens: null }],
    ['extra headers', { extraHeaders: {} }],
  ])('of the %s clears nothing', (_field, change) => {
    expect(changeEndpoint(ready, change)).toEqual({ ...ready, ...change })
  })

  it('to the values it has clears nothing', () => {
    const { baseUrl, key, model } = ready
    expect(changeEndpoint(ready, { baseUrl, key, model })).toEqual(ready)
  })
})

describe('the scanning endpoint', () => {
  it('is ready with a model and both tests passed', () => {
    expect(isReadyToScan(ready)).toBe(true)
  })

  it.each<[string, SavedEndpoint]>([
    ['when nothing is set', emptyEndpoint],
    ['without a model', { ...ready, model: '' }],
    ['before the connection test', { ...ready, connectionTest: null }],
    ['before the image test', { ...ready, imageTest: null }],
    ['after a failed connection test', { ...ready, connectionTest: { ok: false, reason: 'No.' } }],
    ['after a failed image test', { ...ready, imageTest: { ok: false, reason: 'No.' } }],
  ])('is not ready %s', (_when, endpoint) => {
    expect(isReadyToScan(endpoint)).toBe(false)
  })
})
