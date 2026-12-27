/** `pnpm desktop` and `pnpm desktop:build` run Vite in this mode. Every other build is the web app. */
export const isDesktopApp = import.meta.env.MODE === 'desktop'

export const isDevWindow = isDesktopApp && import.meta.env.DEV
