import { LogOut } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { useProfileName } from '../hooks/use-profile-name'
import { exitProfile } from '../utils/exit-profile'

/** Where the phone, which has no sidebar, names the open profile and leaves it. */
export function ProfileSettings() {
  const name = useProfileName()
  return (
    <SettingGroup title="Profile">
      <div className="flex items-center gap-3 border-b border-edge pb-2">
        <span
          aria-hidden
          className="grid size-6 shrink-0 place-content-center rounded-full bg-(--color-cat-teal) text-xs font-bold text-(--color-cat-on)"
        >
          {[...name][0]?.toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{name}</span>
        <Button onClick={exitProfile}>
          <LogOut aria-hidden className="size-4" />
          Exit
        </Button>
      </div>
    </SettingGroup>
  )
}
