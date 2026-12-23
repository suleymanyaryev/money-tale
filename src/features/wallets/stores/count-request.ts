import { create } from 'zustand'

/** Raised each time Count is asked for, so that it opens, or takes the focus again when it is open. */
export const useCountRequest = create<{ requests: number }>(() => ({ requests: 0 }))
