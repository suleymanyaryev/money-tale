import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { ComponentProps } from 'react'
import { useDetailsFields } from '../hooks/use-details-fields'
import { rejectionKey, type CellEnd } from '../logic/cell-value'
import { detailDate, signedAmount } from '../logic/details'
import type { RateList } from '../logic/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import {
  shownTransferValue,
  transferAsQuickLine,
  transferFields,
  transferStoredAs,
  typedAs,
  walletsOf,
  type Transfer,
  type TransferField,
  type TypedTransferField,
} from '../logic/transfer-details'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { editTransfer, transferEditStart } from '../utils/edit-transfer'
import { CellEditor } from './cell-editor'
import { DetailsFrame } from './details-frame'
import { FieldRow } from './field-row'

const titles: Record<TransferField, string> = {
  from: 'From',
  to: 'To',
  'amount out': 'Amount out',
  'amount in': 'Amount in',
  'transfer rate': 'Rate',
  fee: 'Fee',
  tags: 'Tags',
  date: 'Date',
  note: 'Note',
}

interface TransferDetailsProps {
  transfer: Transfer
  today: string
  names: MarkerNames
  /** Every one, archived ones too, because a transfer may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  rates: RateList
}

export function TransferDetails({ transfer, today, names, wallets, rates }: TransferDetailsProps) {
  const { out, into } = transfer
  const { from, to, isExchange } = walletsOf(transfer, wallets)
  const fields = transferFields.filter(
    (field) => isExchange || (field !== 'amount in' && field !== 'transfer rate'),
  )
  const { current, editing, focusRef, onKeyDown, endEdit } = useDetailsFields(
    transferFields,
    fields,
  )
  const rejected = useGrid((state) => state.rejected)
  const lists = {
    currency: from.currency,
    rates,
    today,
    ...names,
    wallets,
    // A transfer has neither.
    items: [],
    categories: [],
  }

  function onEnd(
    field: TypedTransferField,
    end: CellEnd,
    key: Parameters<ComponentProps<typeof CellEditor>['onEnd']>[1],
  ) {
    if (endEdit(key)) {
      void editTransfer(transfer, field, end, lists)
    }
  }

  const editorOf = (field: TransferField, initial: string) =>
    field !== 'transfer rate' && (
      <CellEditor
        field={typedAs[field]}
        name={field}
        initial={initial}
        lists={{ ...lists, wallets: wallets.filter(({ archived }) => !archived) }}
        onEnd={(end, key) => onEnd(field, end, key)}
      />
    )

  return (
    <DetailsFrame
      title="Transfer"
      about={`${detailDate(out.date)} · ${from.name} → ${to.name}`}
      amount={
        isExchange ? (
          <>
            <span className="text-danger">{signedAmount(out.amount, from.currency)}</span>{' '}
            <span className="text-good">{signedAmount(into.amount, to.currency)}</span>
          </>
        ) : (
          `${formatAmount(into.amount, to.currency)} ${to.currency}`
        )
      }
      onKeyDown={(event) =>
        onKeyDown(event, () =>
          useDetails.setState({
            editing: transferEditStart(transfer, current as TypedTransferField, lists),
          }),
        )
      }
      quickLine={transferAsQuickLine(transfer, lists)}
    >
      {fields.map((field) => (
        <FieldRow
          key={field}
          field={field}
          title={titles[field]}
          current={field === current}
          rejection={rejected[rejectionKey(out.id, field)]}
          focusRef={focusRef}
          editor={field === current && editing !== undefined && editorOf(field, editing)}
          storedAs={transferStoredAs(transfer, field, wallets)}
        >
          <span className="block truncate">
            {shownTransferValue(transfer, field, { ...lists, mainCurrency: rates.main }) || (
              <span className="text-muted">none</span>
            )}
          </span>
        </FieldRow>
      ))}
    </DetailsFrame>
  )
}
