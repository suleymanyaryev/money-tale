interface RowReasonsProps {
  /** Each a sentence. */
  reasons: string[]
  /** The columns of the grid. */
  span: number
}

/** The line under a proposed row that needs a look. */
export function RowReasons({ reasons, span }: RowReasonsProps) {
  return (
    <tr className="border-b border-edge">
      <td colSpan={span} className="max-w-0 px-1 pb-1.5 text-xs leading-tight text-caution">
        <b className="mr-1.5 rounded-sm bg-(--color-attention) px-1 text-[11px] text-(--color-on-attention)">
          check this
        </b>{' '}
        {reasons.join(' ')}
      </td>
    </tr>
  )
}
