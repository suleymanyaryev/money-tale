import { debtCategory } from '@/shared/category/built-in-categories'

export const isDebt = ({ categoryId }: { categoryId: string | null }) =>
  categoryId === debtCategory.id
