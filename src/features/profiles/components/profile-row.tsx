import { Lock } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import type { Profile } from '../logic/profile-list'
import { PasswordForm } from './password-form'
import { ProfileMenu } from './profile-menu'
import { RenameProfile } from './rename-profile'

interface ProfileRowProps {
  profile: Profile
  autoFocus: boolean
  asksPassword: boolean
  /** The names of the other profiles, which this one cannot be renamed to. */
  takenNames: string[]
  onOpen: () => void
  onRename: (name: string) => void
  onDelete: () => void
  onKeyDown: (event: KeyboardEvent) => void
  onPassword: (password: string) => Promise<boolean>
  onClosePassword: () => void
}

export const profileRowId = (id: string) => `profile-${id}`

export function ProfileRow({
  profile,
  autoFocus,
  asksPassword,
  takenNames,
  onOpen,
  onRename,
  onDelete,
  onKeyDown,
  onPassword,
  onClosePassword,
}: ProfileRowProps) {
  const [renaming, setRenaming] = useState<'not yet' | 'now' | 'done'>('not yet')
  const passwordId = `password-${profile.id}`

  return (
    <li className="border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0">
      <div className="flex items-center rounded-[inherit]">
        {renaming === 'now' ? (
          <RenameProfile
            name={profile.name}
            takenNames={takenNames}
            onRename={onRename}
            onClose={() => setRenaming('done')}
          />
        ) : (
          <>
            <button
              id={profileRowId(profile.id)}
              type="button"
              autoFocus={autoFocus || renaming === 'done'}
              onClick={() => {
                onOpen()
                // There when it is asked for already.
                document.querySelector<HTMLElement>(`#${passwordId}`)?.focus()
              }}
              onKeyDown={onKeyDown}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-l-[inherit] px-3 text-left -outline-offset-2 hover:bg-tint"
            >
              <span className="min-w-0 truncate font-semibold">{profile.name}</span>
              {profile.password && (
                <Lock
                  role="img"
                  aria-label="Has a password"
                  className="size-4 shrink-0 text-muted"
                />
              )}
            </button>
            <ProfileMenu
              name={profile.name}
              onRename={() => {
                onClosePassword()
                setRenaming('now')
              }}
              onDelete={() => {
                onClosePassword()
                onDelete()
              }}
            />
          </>
        )}
      </div>
      {asksPassword && (
        <PasswordForm
          fieldId={passwordId}
          onSubmit={onPassword}
          onClose={() => {
            document.querySelector<HTMLElement>(`#${profileRowId(profile.id)}`)?.focus()
            onClosePassword()
          }}
        />
      )}
    </li>
  )
}
