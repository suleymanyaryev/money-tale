import { useOpenForm, type OpenForm } from '../stores/open-form'

export const openDebtForm = (open: OpenForm) =>
  useOpenForm.setState(({ requests }) => ({ open, requests: requests + 1 }))

export const closeDebtForm = () => useOpenForm.setState({ open: undefined })
