import { SettingGroup } from '@/shared/ui/setting-group'
import { useMainCurrency } from '../hooks/use-main-currency'
import { MainCurrencySettings } from './main-currency-settings'
import { RatesSettings } from './rates-settings'

export function CurrenciesSettings() {
  const main = useMainCurrency()
  return (
    <SettingGroup
      id="rates"
      title="Currencies"
      tip={
        main
          ? {
              name: 'About rates',
              text: `What one unit of a currency is worth in ${main.code}, from the day the rate starts. Totals use the rate valid today.`,
            }
          : undefined
      }
    >
      <MainCurrencySettings />
      <RatesSettings />
    </SettingGroup>
  )
}
