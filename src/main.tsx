import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { profileOfTab, ProfilesPage } from '@/features/profiles'
import { registerServiceWorker, requestPersistentStorage } from '@/features/pwa'
import './styles.css'

const root = createRoot(document.querySelector('#root')!)
const show = (screen: ReactNode) => root.render(<StrictMode>{screen}</StrictMode>)

if (profileOfTab()) {
  void import('./open-app').then(({ App }) => show(<App />))
} else {
  show(<ProfilesPage />)
}

void requestPersistentStorage()
if (import.meta.env.PROD) {
  registerServiceWorker().catch((error) => console.error('Offline support failed to start', error))
}
