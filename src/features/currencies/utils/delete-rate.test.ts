import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { useUndoStore } from '@/shared/undo/undo-store'
import { deleteRateWithUndo } from './delete-rate'

const deleteRate = vi.hoisted(() => vi.fn<(id: string) => Promise<unknown>>())
const restoreRate = vi.hoisted(() => vi.fn<(row: unknown) => Promise<void>>())
vi.mock('@/db/rates', () => ({ deleteRate, restoreRate }))

const row = { id: 'r1', currency: 'USD', rate: 19.5 }
const message = () => useUndoStore.getState().message

beforeEach(() => {
  deleteRate.mockReset().mockResolvedValue(row)
  restoreRate.mockReset().mockResolvedValue()
  useUndoStore.setState({ message: undefined })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('deleting a rate', () => {
  it('deletes it at once and offers Undo, which puts the same row back', async () => {
    await deleteRateWithUndo('r1')
    expect(deleteRate).toHaveBeenCalledWith('r1')
    expect(message()?.text).toBe('Rate deleted.')

    await message()?.action?.()
    expect(restoreRate).toHaveBeenCalledWith(row)
  })

  it('says why Undo was refused', async () => {
    restoreRate.mockRejectedValueOnce(
      new IntegrityError('There is a rate for the same currency and date again.'),
    )
    await deleteRateWithUndo('r1')
    await message()?.action?.()
    expect(message()?.text).toBe(
      'Not undone. There is a rate for the same currency and date again.',
    )
    expect(message()?.action).toBeUndefined()
  })

  it('lets the shared message report a failure that is not a refusal', async () => {
    restoreRate.mockRejectedValueOnce(new Error('disk full'))
    await deleteRateWithUndo('r1')
    await expect(message()?.action?.()).rejects.toThrow('disk full')
  })

  it('says so when the rate cannot be deleted', async () => {
    deleteRate.mockRejectedValueOnce(new Error('disk full'))
    await deleteRateWithUndo('r1')
    expect(message()).toEqual({ text: 'Could not delete the rate.', action: undefined })
  })
})
