import { db } from './database'

/** Every purchase of these items. With money out it is no refund: a refund is money in. */
export const itemPurchasesQuery = (itemIds: string[]) =>
  db
    .selectFrom('transactions as t')
    .leftJoin('products as p', 'p.id', 't.product_id')
    .leftJoin('shops as s', 's.id', 't.shop_id')
    .select([
      't.id',
      't.date',
      't.created_at as createdAt',
      't.wallet_id as walletId',
      't.amount',
      't.rate',
      't.price_before_discount as priceBeforeDiscount',
      't.quantity',
      't.unit_id as unitId',
      't.size_quantity as sizeQuantity',
      't.size_unit_id as sizeUnitId',
      't.item_id as itemId',
      't.product_id as productId',
      'p.name as productName',
      't.shop_id as shopId',
      's.name as shopName',
    ])
    .where('t.item_id', 'in', itemIds)
    .where('t.amount', '<', 0)
    .$narrowType<{ itemId: string }>()
