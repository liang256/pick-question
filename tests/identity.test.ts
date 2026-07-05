import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getIdentity, setIdentity } from '@/lib/identity'

describe('identity', () => {
  beforeEach(() => {
    const store: Record<string, string> = {}
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = v },
      removeItem: (k: string) => { delete store[k] },
      clear: () => { Object.keys(store).forEach(k => delete store[k]) },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns null when no identity set', () => {
    expect(getIdentity()).toBeNull()
  })

  it('returns kani after setting', () => {
    setIdentity('kani')
    expect(getIdentity()).toBe('kani')
  })

  it('returns ellen after setting', () => {
    setIdentity('ellen')
    expect(getIdentity()).toBe('ellen')
  })

  it('overwrites previous identity', () => {
    setIdentity('kani')
    setIdentity('ellen')
    expect(getIdentity()).toBe('ellen')
  })
})
