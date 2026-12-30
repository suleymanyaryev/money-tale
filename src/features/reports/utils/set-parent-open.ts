import { useOpenParents } from '../stores/open-parents'

export const setParentOpen = (key: string, isOpen: boolean) =>
  useOpenParents.setState(({ open }) => ({
    open: new Set(isOpen ? [...open, key] : [...open].filter((other) => other !== key)),
  }))
