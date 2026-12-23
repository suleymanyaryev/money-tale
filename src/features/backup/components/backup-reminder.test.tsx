import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { BackupReminder } from './backup-reminder'

afterEach(cleanup)

it.each([
  [8, 'Last backup 8 days ago'],
  [1, 'Last backup 1 day ago'],
  [1200, 'Last backup 1,200 days ago'],
  [null, 'No backup yet'],
])('says how old a backup of %s days is', (days, text) => {
  render(<BackupReminder days={days} onBackUp={vi.fn()} />)
  expect(screen.getByText(text)).toBeTruthy()
})

it('offers to back up and nothing else, so it cannot be dismissed', async () => {
  const user = userEvent.setup()
  const onBackUp = vi.fn()
  render(<BackupReminder days={8} onBackUp={onBackUp} />)

  expect(screen.getAllByRole('button')).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Back up now' }))
  expect(onBackUp).toHaveBeenCalledOnce()
})
