import { useState } from 'react'
import { DataNotOpened } from '@/shared/ui/data-not-opened'
import { NewProfile } from '../components/new-profile'
import { ProfileChoice } from '../components/profile-choice'
import { useProfileList } from '../hooks/use-profile-list'
import { deleteProfile } from '../utils/delete-profile'
import { createProfile, openProfile, openWithPassword } from '../utils/open-profile'
import { renameProfile } from '../utils/rename-profile'

/** What a tab with no open profile shows. */
export function ProfilesPage() {
  const { loading, error, list } = useProfileList()
  const [adding, setAdding] = useState(false)
  if (error !== undefined) {
    return <DataNotOpened message={error} />
  }
  if (loading) {
    return null
  }
  if (!list?.profiles.length) {
    return <NewProfile takenNames={[]} onCreate={createProfile} />
  }
  if (adding) {
    return (
      <NewProfile
        takenNames={list.profiles.map((profile) => profile.name)}
        onCreate={createProfile}
        onCancel={() => setAdding(false)}
      />
    )
  }
  return (
    <ProfileChoice
      profiles={list.profiles}
      lastOpened={list.lastOpened}
      onOpen={openProfile}
      onPassword={openWithPassword}
      onRename={renameProfile}
      onNew={() => setAdding(true)}
      onDelete={deleteProfile}
    />
  )
}
