import { saveRate } from '@/db/rates'
import { attempt } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { RateList } from '@/shared/money/list-rate'
import { rateOffer, type Exchange } from '../logic/rate-offer'

/** `said` is what the message on screen says about the same exchange, which the offer replaces. */
export function offerRate(exchange: Exchange, rates: RateList, said?: string) {
  const offer = rateOffer(exchange, rates)
  if (!offer) {
    return
  }
  const { text, currency, rate, startDate } = offer
  showMessage(
    said ? `${said} ${text}` : text,
    () =>
      attempt('Could not save the rate', async () => {
        await saveRate({ currency, rate, startDate })
      }),
    'Make current',
  )
}
