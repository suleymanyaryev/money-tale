import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerServiceWorker, requestPersistentStorage } from '@/features/pwa'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { routeTree } from './routeTree.gen'
import './styles.css'

const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.querySelector('#root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)

if (!isDesktopApp) {
  void requestPersistentStorage()
  if (import.meta.env.PROD) {
    registerServiceWorker().catch((error) =>
      console.error('Offline support failed to start', error),
    )
  }
}
