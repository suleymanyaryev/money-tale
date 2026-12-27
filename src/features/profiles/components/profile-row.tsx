import { useState, type KeyboardEvent } from 'react'
import type { Profile } from '../logic/profile-list'
import { ProfileMenu } from './profile-menu'
import { RenameProfile } from './rename-profile'

interface ProfileRowProps {
  profile: Profile
  autoFocus: boolean
  /** The names of the other profiles, which this one cannot be renamed to. */
  takenNames: string[]
  onOpen: () => void
  onRename: (name: string) => void
  onKeyDown: (event: KeyboardEvent) => void
}

export const profileRowId = (id: string) => `profile-${id}`

export function ProfileRow({
  profile,
  autoFocus,
  takenNames,
  onOpen,
  onRename,
  onKeyDown,
}: ProfileRowProps) {
  // False once the field has been closed: the row then takes the focus back.
  const [renaming, setRenaming] = useState<boolean>()

  return (
    <li className="flex items-center border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0">
      {renaming ? (
        <RenameProfile
          name={profile.name}
          takenNames={takenNames}
          onRename={onRename}
          onClose={() => setRenaming(false)}
        />
      ) : (
        <>
          <button
            id={profileRowId(profile.id)}
            type="button"
            autoFocus={autoFocus || renaming === false}
            onClick={onOpen}
            onKeyDown={onKeyDown}
            className="flex min-h-11 min-w-0 flex-1 items-center rounded-l-[inherit] px-3 text-left -outline-offset-2 hover:bg-tint"
          >
            <span className="min-w-0 truncate font-semibold">{profile.name}</span>
          </button>
          <ProfileMenu name={profile.name} onRename={() => setRenaming(true)} />
        </>
      )}
    </li>
  )
}
