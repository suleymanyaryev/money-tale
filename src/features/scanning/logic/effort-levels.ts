import type { ListedModel } from './api-style'

const fromLowToHigh = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
const usual = ['low', 'medium', 'high']

/** A level that the app does not know comes last. */
const rank = (level: string) =>
  fromLowToHigh.includes(level) ? fromLowToHigh.indexOf(level) : fromLowToHigh.length

/** The levels to offer beside "Provider default". */
export function effortsOf(models: ListedModel[] | undefined, model: string) {
  const efforts = models?.find(({ id }) => id === model)?.efforts ?? usual
  return efforts.toSorted((a, b) => rank(a) - rank(b))
}

/** What choosing `model` changes. A level that it has not goes back to "Provider default". */
export const forModel = (
  models: ListedModel[] | undefined,
  model: string,
  effort: string | null,
) =>
  effort === null || effortsOf(models, model).includes(effort) ? { model } : { model, effort: null }
