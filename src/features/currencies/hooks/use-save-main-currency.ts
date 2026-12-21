import { useState } from 'react'
import { setMainCurrency } from '@/db/data-settings'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { CurrencyCode } from '@/shared/money/currencies'

export function useSaveMainCurrency() {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState<string>()

  const save = async (code: CurrencyCode) => {
    setSaving(true)
    setFailed(false)
    setMessage(undefined)
    try {
      await setMainCurrency(code)
      return true
    } catch (error) {
      if (error instanceof IntegrityError) {
        setMessage(error.message)
      } else {
        console.error('Could not save the main currency', error)
      }
      setFailed(true)
      return false
    } finally {
      setSaving(false)
    }
  }
  return { saving, failed, message, save }
}
