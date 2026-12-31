import type { Unit } from '@/shared/quantity/quantity'
import { PillChoice } from '@/shared/ui/pill-choice'
import type { PriceHistory } from '../logic/price-history'
import { perInAddress } from '../logic/purchase-groups'
import { groupText } from '../logic/purchase-texts'

interface GroupSwitchProps {
  history: Pick<PriceHistory, 'groups' | 'comparableUnitId'>
  units: Unit[]
  /** Gets what the address holds as `per`. */
  onChoose: (per: string) => void
}

/** Not there with fewer than two comparable units. */
export function GroupSwitch({
  history: { groups, comparableUnitId },
  units,
  onChoose,
}: GroupSwitchProps) {
  return (
    groups.length > 1 && (
      <PillChoice
        label="Comparable unit"
        options={groups.map((unitId) => ({
          value: perInAddress(unitId),
          title: groupText(unitId, units),
        }))}
        value={perInAddress(comparableUnitId)}
        onChange={onChoose}
        optionClassName="max-lg:py-2"
      />
    )
  )
}
