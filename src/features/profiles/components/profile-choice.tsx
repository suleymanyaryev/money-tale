import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useCommands, useShortcutListener, type Command } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { keepTabInside } from '@/shared/panes/keep-tab-inside'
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
  const [openField, setOpenField] = useState<{ id: string; kind: 'password' | 'name' }>()
  const [lastFocused, setLastFocused] = useState(lastOpened)
  const current = profiles.find(({ id }) => id === lastFocused) ?? profiles[0]!
  // Kept as they were: the list no longer has the profile by the time the dialog closes.
  const [toDelete, setToDelete] = useState<{ profile: Profile; after?: string }>()

  // Another tab may have deleted the profile whose field was open.
  const hasOpenField = profiles.some(({ id }) => id === openField?.id)
  const closeField = () => setOpenField(undefined)
  const rename = ({ id }: Profile) => setOpenField({ id, kind: 'name' })
  function askToDelete(profile: Profile) {
    closeField()
    setToDelete({ profile, after: rowAfter(profiles, profile.id)?.id })
  }

  const commands: Command[] = [
    { id: 'new-profile', title: 'New profile', shortcut: 'prefix n', run: onNew },
    {
      id: 'rename-profile',
      title: 'Rename profile',
      shortcut: 'prefix e',
      run: () => rename(current),
    },
    {
      id: 'delete-profile',
      title: 'Delete profile',
      shortcut: 'prefix x',
      run: () => askToDelete(current),
    },
  ]
  // A new list on a render is fine here: registering it renders only the pills.
  useCommands(commands)
  useShortcutListener()

  return (
    <>
      <ProfileScreen
        title="Choose a profile"
        onEmptySpot={() => !hasOpenField && row(current.id)?.focus({ preventScroll: true })}
        onKeyDown={keepTabInside}
      >
        <ul aria-label="Profiles" className="rounded-xl border border-edge bg-surface">
          {profiles.map((profile, index) => (
            <ProfileRow
              key={profile.id}
              profile={profile}
              isCurrent={profile === current}
              openField={openField?.id === profile.id ? openField.kind : undefined}
              onFocus={() => setLastFocused(profile.id)}
              onOpen={() => {
                // WebKit gives a clicked button no focus.
                setLastFocused(profile.id)
                if (profile.password) {
                  setOpenField({ id: profile.id, kind: 'password' })
                } else {
                  onOpen(profile.id)
                }
              }}
              onPassword={(password) => onPassword(profile, password)}
              onCloseField={closeField}
              takenNames={otherNames(profiles, profile.id)}
              onStartRename={() => rename(profile)}
              onRename={(name) => {
                onRename(profile.id, name)
                closeField()
              }}
              onDelete={() => askToDelete(profile)}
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
          <KeyPill command="new-profile" />
        </Button>
      </ProfileScreen>
      {/* Outside the screen, which would take its Tab key. */}
      {toDelete && (
        <DeleteProfileDialog
          name={toDelete.profile.name}
          onDelete={() => onDelete(toDelete.profile.id)}
          onClose={() => setToDelete(undefined)}
          finalFocus={() => row(toDelete.profile.id) ?? row(toDelete.after)}
        />
      )}
    </>
  )
}
