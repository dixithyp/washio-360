// After a new deploy, an open page reloads once to get the new files — but never loops.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isOutdatedFilesError, reloadForNewVersion } from '../src/utils/reloadForNewVersion'

const originalLocation = window.location

beforeEach(() => {
  sessionStorage.clear()
  Object.defineProperty(window, 'location', { configurable: true, value: { ...originalLocation, reload: vi.fn() } })
})

afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation })
  vi.useRealTimers()
})

describe('reloadForNewVersion', () => {
  it('recognises a missing page file after a deploy', () => {
    expect(isOutdatedFilesError(new TypeError('Failed to fetch dynamically imported module: /assets/x.js'))).toBe(true)
    expect(isOutdatedFilesError(new TypeError('Importing a module script failed.'))).toBe(true)
  })

  it('does not treat ordinary network errors as a new version', () => {
    expect(isOutdatedFilesError(new TypeError('Failed to fetch'))).toBe(false)
    expect(isOutdatedFilesError(new Error('permission-denied'))).toBe(false)
  })

  it('reloads once, then stops (no reload loop when the files are really gone)', () => {
    vi.useFakeTimers()
    expect(reloadForNewVersion()).toBe(true)
    expect(window.location.reload).toHaveBeenCalledTimes(1)
    // the reloaded page fails again straight away: show the message instead of reloading again
    vi.advanceTimersByTime(2000)
    expect(reloadForNewVersion()).toBe(false)
    expect(window.location.reload).toHaveBeenCalledTimes(1)
  })

  it('may reload again for a later deploy', () => {
    vi.useFakeTimers()
    reloadForNewVersion()
    vi.advanceTimersByTime(60_000)
    expect(reloadForNewVersion()).toBe(true)
    expect(window.location.reload).toHaveBeenCalledTimes(2)
  })
})
