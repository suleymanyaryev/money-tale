import { debtCategory } from '@/shared/category/built-in-categories'
import type { GridColumn, GridField, GridRow } from './cell-value'
import { transferCells } from './transfer-cells'

const debtColumns = new Set<GridField>(['amount', 'wallet', 'people', 'tags', 'note', 'more'])

/** Those the keys walk over. */
export function editableColumns(row: GridRow, columns: GridColumn[]) {
  if (row.transfer) {
    return columns.filter(({ field }) => transferCells[field])
  }
  return row.categoryId === debtCategory.id
    ? columns.filter(({ field }) => debtColumns.has(field))
    : columns
}
