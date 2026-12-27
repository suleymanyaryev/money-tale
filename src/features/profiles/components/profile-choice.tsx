import { Plus } from 'lucide-react'
import { useState } from 'react'
import { arrowRow } from '@/shared/panes/list-panes'
import { Button } from '@/shared/ui/button'
import { otherNames, rowAfter, type Profile } from '../logic/profile-list'
import { DeleteProfileDialog } from './delete-profile-dialog'
import { ProfileRow, profileRowId } from './profile-row'
import { ProfileScreen } from './profile-screen'

interface ProfileChoiceProps {
  profiles: Profile[]
  lastOpened?: string
  /** For a profile without a password. */
  onOpen: (id: string) => void
  onPassword: (profile: Profile, password: string) => Promise<boolean>
  onRename: (id: string, name: string) => void
  onNew: () => void
  onDelete: (id: string) => Promise<boolean>
}

const row = (id = '') => document.querySelector<HTMLElement>(`#${profileRowId(id)}`)

export function ProfileChoice({
  profiles,
  lastOpened,
  onOpen,
  onRename,
  onPassword,
  onNew,
  onDelete,
}: ProfileChoiceProps) {
  const [passwordFor, setPasswordFor] = useState<string>()
  const focused = profiles.find(({ id }) => id === lastOpened) ?? profiles[0]
  // Kept as they were: the list no longer has the profile by the time the dialog closes.
  const [toDelete, setToDelete] = useState<{ profile: Profile; after?: string }>()

  return (
    <ProfileScreen title="Choose a profile">
      <ul aria-label="Profiles" className="rounded-xl border border-edge bg-surface">
        {profiles.map((profile, index) => (
          <ProfileRow
            key={profile.id}
            profile={profile}
            autoFocus={profile === focused}
            asksPassword={profile.id === passwordFor}
            onOpen={() => (profile.password ? setPasswordFor(profile.id) : onOpen(profile.id))}
            onPassword={(password) => onPassword(profile, password)}
            onClosePassword={() => setPasswordFor(undefined)}
            takenNames={otherNames(profiles, profile.id)}
            onRename={(name) => onRename(profile.id, name)}
            onDelete={() => setToDelete({ profile, after: rowAfter(profiles, profile.id)?.id })}
            onKeyDown={(event) => {
              const next = arrowRow(event, profiles, index)
              if (next) {
                row(next.id)?.focus()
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
      {toDelete && (
        <DeleteProfileDialog
          name={toDelete.profile.name}
          onDelete={() => onDelete(toDelete.profile.id)}
          onClose={() => setToDelete(undefined)}
          finalFocus={() => row(toDelete.profile.id) ?? row(toDelete.after)}
        />
      )}
    </ProfileScreen>
  )
}
