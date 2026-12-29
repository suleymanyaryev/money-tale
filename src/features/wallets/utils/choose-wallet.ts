import { useChosenWallet } from '../stores/chosen-wallet'

/** The id of a wallet, "new" for the empty form, or nothing. */
export const chooseWallet = (id: string | undefined) => useChosenWallet.setState({ chosen: id })
