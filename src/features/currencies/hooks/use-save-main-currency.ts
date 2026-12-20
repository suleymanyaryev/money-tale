import { useState } from 'react'
import { setMainCurrency } from '@/db/data-settings'
import type { CurrencyCode } from '@/shared/money/currencies'

export function useSaveMainCurrency() {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  const save = async (code: CurrencyCode) => {
    setSaving(true)
    setFailed(false)
    try {
      await setMainCurrency(code)
      return true
    } catch (error) {
      console.error('Could not save the main currency', error)
      setFailed(true)
      return false
    } finally {
      setSaving(false)
    }
  }
  return { saving, failed, save }
}
