import { Lock } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { Profile } from '../logic/profile-list'
import { PasswordForm } from './password-form'
import { ProfileMenu } from './profile-menu'
import { RenameProfile } from './rename-profile'

interface ProfileRowProps {
  profile: Profile
  /** The last profile that had the focus, which the prefix keys act on. */
  isCurrent: boolean
  openField?: 'password' | 'name'
  /** The names of the other profiles, which this one cannot be renamed to. */
  takenNames: string[]
  onFocus: () => void
  onOpen: () => void
  onStartRename: () => void
  onRename: (name: string) => void
  onDelete: () => void
  onKeyDown: (event: KeyboardEvent) => void
  onPassword: (password: string) => Promise<boolean>
  onCloseField: () => void
}

export const profileRowId = (id: string) => `profile-${id}`

export function ProfileRow({
  profile,
  isCurrent,
  openField,
  takenNames,
  onFocus,
  onOpen,
  onStartRename,
  onRename,
  onDelete,
  onKeyDown,
  onPassword,
  onCloseField,
}: ProfileRowProps) {
  const passwordId = `password-${profile.id}`
  const nameButton = () => document.querySelector<HTMLElement>(`#${profileRowId(profile.id)}`)

  return (
    <li
      onFocus={onFocus}
      className="border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0"
    >
      <div className="flex items-center rounded-[inherit]">
        {openField === 'name' ? (
          <RenameProfile
            name={profile.name}
            takenNames={takenNames}
            onRename={onRename}
            onClose={onCloseField}
          />
        ) : (
          <>
            <button
              id={profileRowId(profile.id)}
              type="button"
              // Also when it comes back in place of the name field.
              autoFocus={isCurrent}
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
            {isCurrent && (
              <>
                <span className="relative right-7">
                  <KeyPill command="rename-profile" place="left" />
                </span>
                <span className="relative right-2">
                  <KeyPill command="delete-profile" place="left" />
                </span>
              </>
            )}
            <ProfileMenu
              name={profile.name}
              onRename={onStartRename}
              onDelete={onDelete}
              finalFocus={nameButton}
            />
          </>
        )}
      </div>
      {openField === 'password' && (
        <PasswordForm
          fieldId={passwordId}
          onSubmit={onPassword}
          onClose={() => {
            nameButton()?.focus()
            onCloseField()
          }}
        />
      )}
    </li>
  )
}
