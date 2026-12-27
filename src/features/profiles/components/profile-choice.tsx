import { Plus } from 'lucide-react'
import { arrowRow } from '@/shared/panes/list-panes'
import { Button } from '@/shared/ui/button'
import { otherNames, type Profile } from '../logic/profile-list'
import { ProfileRow, profileRowId } from './profile-row'
import { ProfileScreen } from './profile-screen'

interface ProfileChoiceProps {
  profiles: Profile[]
  lastOpened?: string
  onOpen: (id: string) => void
  onRename: (id: string, name: string) => void
  onNew: () => void
}

export function ProfileChoice({
  profiles,
  lastOpened,
  onOpen,
  onRename,
  onNew,
}: ProfileChoiceProps) {
  const focused = profiles.find(({ id }) => id === lastOpened) ?? profiles[0]

  return (
    <ProfileScreen title="Choose a profile">
      <ul aria-label="Profiles" className="rounded-xl border border-edge bg-surface">
        {profiles.map((profile, index) => (
          <ProfileRow
            key={profile.id}
            profile={profile}
            autoFocus={profile === focused}
            onOpen={() => onOpen(profile.id)}
            takenNames={otherNames(profiles, profile.id)}
            onRename={(name) => onRename(profile.id, name)}
            onKeyDown={(event) => {
              const next = arrowRow(event, profiles, index)
              if (next) {
                document.querySelector<HTMLElement>(`#${profileRowId(next.id)}`)?.focus()
              }
            }}
          />
        ))}
      </ul>
      <Button
        onClick={onNew}
        className="justify-self-start border-transparent bg-transparent px-1 text-anchor"
      >
        <Plus aria-hidden className="size-4" />
        New profile
      </Button>
    </ProfileScreen>
  )
}
