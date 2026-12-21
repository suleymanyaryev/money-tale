import { create } from 'zustand'

/** What the add pane gives to every line. Undefined means today, and the first active wallet. */
export const useAddPane = create<{ date: string | undefined; walletId: string | undefined }>(
  () => ({ date: undefined, walletId: undefined }),
)
