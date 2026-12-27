import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { holdProfile, profileOfTab, ProfilesPage } from '@/features/profiles'
import { registerServiceWorker, requestPersistentStorage } from '@/features/pwa'
import { listenForWindowClose } from '@/shared/desktop/before-window-closes'
import { clearTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import './styles.css'

const root = createRoot(document.querySelector('#root')!)
const show = (screen: ReactNode) => root.render(<StrictMode>{screen}</StrictMode>)

function showChoice() {
  // Kept by a tab that missed an exit, or whose profile is gone: its key goes, and it starts where
  // an exit would have taken it.
  if (tabProfile()) {
    clearTabProfile()
    history.replaceState(null, '', '/')
  }
  show(<ProfilesPage />)
}

const profile = profileOfTab()
if (profile) {
  // Held before the database is there, so that no page makes the file of a deleted profile again.
  void holdProfile(profile.id).then(async () => {
    // It can have been deleted or exited while this page waited.
    if (!profileOfTab()) {
      showChoice()
      return
    }
    const { App } = await import('./open-app')
    show(<App />)
  })
} else {
  showChoice()
}

if (isDesktopApp) {
  listenForWindowClose()
} else {
  void requestPersistentStorage()
  if (import.meta.env.PROD) {
    registerServiceWorker().catch((error) =>
      console.error('Offline support failed to start', error),
    )
  }
}
