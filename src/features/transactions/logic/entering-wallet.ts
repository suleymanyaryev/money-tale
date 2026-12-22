/** A remembered wallet that is archived or gone falls back to the first active one. */
export const enteringWalletId = (active: { id: string }[], rememberedId: string | undefined) =>
  (active.find(({ id }) => id === rememberedId) ?? active[0])?.id
