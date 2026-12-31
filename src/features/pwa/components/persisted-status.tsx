import { InfoTip } from '@/shared/ui/info-tip'

export function PersistedStatus({ persisted }: { persisted: boolean | undefined }) {
  if (persisted === undefined) {
    return 'Checking…'
  }
  if (persisted) {
    return <span className="text-good">Yes</span>
  }
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-caution">No, the browser may clear it</span>
      <InfoTip
        name="About protection"
        text="Browsers usually agree after you install Money Tale or use it regularly."
      />
    </span>
  )
}
