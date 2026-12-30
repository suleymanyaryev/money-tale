import type { ComponentProps } from 'react'
import { sameReceiptQuery } from '@/db/proposals'
import { useLiveAnswer } from '@/db/use-live-query'
import { Pane } from '@/shared/panes/pane'
import { proposalGridRows, proposalHeaderRow } from '../logic/proposal'
import { linesOfProposal, type Proposal } from '../logic/proposal-warnings'
import { totalCheck } from '../logic/total-check'
import { focusEntered } from '../utils/grid-selection'
import { showRowsTab } from '../utils/photo-tab'
import { EnteredGrid } from './entered-grid'
import { ProposalBar } from './proposal-bar'
import { SameReceipt } from './same-receipt'
import { SlipFields } from './slip-fields'

interface ProposalPaneProps extends Omit<
  ComponentProps<typeof EnteredGrid>,
  'date' | 'walletId' | 'rows' | 'onReceipt' | 'proposed' | 'categories'
> {
  proposal: Proposal
  categories: { id: string; name: string; kind: 'expense' | 'income' | null; archived: number }[]
  /** False while the details of a transaction show in its place. */
  adding: boolean
}

/** In the place of the add pane while a proposal is open. It has no quick line, which saves. */
export function ProposalPane({ proposal, categories, adding, ...gridProps }: ProposalPaneProps) {
  const { header, rows, warnings } = proposal
  const { today, wallets, names, rates, items } = gridProps
  const toCheck = rows.filter(({ reasons }) => reasons.length > 0).length
  const { shopId, date, printedTotal } = header
  // No receipt has a shop that waits for Accept.
  const compared =
    shopId === null || printedTotal === null || header.newNames
      ? undefined
      : { shopId, date, printedTotal }
  const same = useLiveAnswer(compared && sameReceiptQuery(compared))
  const shop = names.shops.find(({ id }) => id === shopId)?.name
  return (
    // eslint-disable-next-line no-restricted-syntax -- It scrolls only on a phone, with the bar of the browser.
    <div className="@container/pane grid h-full content-start overflow-y-auto sm:grid-rows-[minmax(0,1fr)] sm:overflow-visible">
      <Pane
        number={2}
        name="add"
        usable={adding}
        start={focusEntered}
        open={showRowsTab}
        className="grid content-start sm:min-h-0 sm:grid-rows-[auto_minmax(0,1fr)_auto]"
      >
        <div
          role="complementary"
          aria-label="Proposed receipt"
          className="@container border-b border-edge bg-surface"
        >
          {/* The answer about what the header had before stays for a moment. */}
          {compared && shop !== undefined && same.isCurrent && same.rows?.length ? (
            <SameReceipt shop={shop} date={date} printedTotal={compared.printedTotal} />
          ) : null}
          <div className="grid gap-2 p-4 @md:gap-1 @md:py-2 @xl:grid-cols-[minmax(0,1fr)_230px] @xl:gap-x-4">
            <SlipFields
              row={proposalHeaderRow(header)}
              check={totalCheck(linesOfProposal(header, rows, categories), header, wallets)}
              today={today}
              wallets={wallets}
              names={names}
              rowLists={{ items, categories }}
              rates={rates}
              doubts={warnings.doubts}
            />
          </div>
        </div>
        <div className="m-2 grid min-h-0 rounded-ui border-2 border-dashed border-(--color-warning-border)">
          <EnteredGrid
            {...gridProps}
            categories={categories}
            date={header.date}
            walletId={header.walletId}
            rows={proposalGridRows(header, rows)}
            onReceipt
            proposed={warnings}
          />
        </div>
        <ProposalBar rowCount={rows.length} toCheck={toCheck} adding={adding} />
      </Pane>
    </div>
  )
}
