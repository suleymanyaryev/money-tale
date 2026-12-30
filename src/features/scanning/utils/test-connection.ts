import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { ListedModel } from '../logic/api-style'
import { apiStyles, headersOf, urlOf } from '../logic/chat-request'
import { endpointError, messageIn, noAnswer } from '../logic/endpoint-error'
import { parsed } from '../logic/parsed'
import type { AskFetch } from './ask-endpoint'

/**
 * Asks for the list of models, to the end of its pages, which needs no model yet. No models means
 * that the endpoint lists none. A failure has the sentence the user reads, also when `signal` ended the request.
 */
export async function testConnection(
  fetch: AskFetch,
  endpoint: ScanningEndpoint,
  signal: AbortSignal,
): Promise<{ ok: true; models: ListedModel[] } | { ok: false; reason: string }> {
  // An endpoint that gives the same page again must not add its models twice.
  const models = new Map<string, ListedModel>()
  let page: string | undefined = 'models'
  try {
    while (page) {
      // Throws for an address with no `https://`, which the browser would ask of the app's own site.
      const { href } = new URL(urlOf(endpoint, page))
      const response = await fetch(href, { method: 'GET', headers: headersOf(endpoint), signal })
      const body = await response.text()
      if (response.status === 401 || response.status === 403) {
        return { ok: false, reason: `The endpoint did not accept the key (${response.status}).` }
      }
      if (!response.ok) {
        return { ok: false, reason: endpointError(messageIn(body), endpoint.key, response.status) }
      }
      const { models: listed, nextPage } = apiStyles[endpoint.style].readModels(parsed(body))
      for (const model of listed) {
        models.set(model.id, model)
      }
      page = nextPage === page ? undefined : nextPage
    }
    return { ok: true, models: [...models.values()] }
  } catch {
    return { ok: false, reason: noAnswer }
  }
}
