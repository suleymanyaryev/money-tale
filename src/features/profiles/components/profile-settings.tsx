import { LogOut } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { useProfileName } from '../hooks/use-profile-name'
import { exitProfile } from '../utils/exit-profile'

export function ProfileSettings() {
  const name = useProfileName()
  return (
    <SettingGroup title="Profile">
      <SettingRow
        name={
          <span className="flex items-center gap-3 text-ink">
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-content-center rounded-full bg-(--color-cat-teal) text-xs font-bold text-(--color-cat-on)"
            >
              {[...name][0]?.toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{name}</span>
          </span>
        }
        action={
          <Button onClick={exitProfile}>
            <LogOut aria-hidden className="size-4" />
            Exit
          </Button>
        }
      />
    </SettingGroup>
  )
}
