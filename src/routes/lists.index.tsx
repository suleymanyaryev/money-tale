import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/lists/')({
  beforeLoad: () => {
    // The router asks for a thrown redirect, which is not an Error.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/lists/people', replace: true })
  },
})
