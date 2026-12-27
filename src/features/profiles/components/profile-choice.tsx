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
  /** Opens the profile if this is its password, and says whether it was. */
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
  const [asking, setAsking] = useState<string>()
  const focused = profiles.find(({ id }) => id === lastOpened) ?? profiles[0]
  // Kept as they were when asked: the list no longer has the profile by the time the dialog closes.
  const [asked, setAsked] = useState<{ profile: Profile; after?: string }>()

  return (
    <ProfileScreen title="Choose a profile">
      <ul aria-label="Profiles" className="rounded-xl border border-edge bg-surface">
        {profiles.map((profile, index) => (
          <ProfileRow
            key={profile.id}
            profile={profile}
            autoFocus={profile === focused}
            asking={profile.id === asking}
            onOpen={() => (profile.password ? setAsking(profile.id) : onOpen(profile.id))}
            onPassword={(password) => onPassword(profile, password)}
            onClose={() => setAsking(undefined)}
            takenNames={otherNames(profiles, profile.id)}
            onRename={(name) => onRename(profile.id, name)}
            onDelete={() => setAsked({ profile, after: rowAfter(profiles, profile.id)?.id })}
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
      {asked && (
        <DeleteProfileDialog
          name={asked.profile.name}
          onDelete={() => onDelete(asked.profile.id)}
          onClose={() => setAsked(undefined)}
          finalFocus={() => row(asked.profile.id) ?? row(asked.after)}
        />
      )}
    </ProfileScreen>
  )
}
