import { correctionCategory } from '@/shared/category/built-in-categories'
import { isDebt } from './is-debt'

/** Whether a transaction can become a line of a receipt. */
export const isAddable = (
  row: { receiptId: string | null; transferId?: string | null } & Parameters<typeof isDebt>[0],
) => !row.receiptId && !row.transferId && !isDebt(row) && row.categoryId !== correctionCategory.id
