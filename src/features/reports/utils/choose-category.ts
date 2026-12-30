import type { useNavigate } from '@tanstack/react-router'
import { changeReport } from './change-report'

/** By the key of its line, or none. It is the same report, so the history gets no new entry. */
export const chooseCategory = (
  navigate: ReturnType<typeof useNavigate>,
  chosen: string | undefined,
) => void changeReport(navigate, (search) => ({ ...search, chosen }), { replace: true })
