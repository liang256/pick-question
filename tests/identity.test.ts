import { describe, it, expect, beforeEach } from 'vitest'
import { getIdentity, setIdentity } from '@/lib/identity'

describe('identity', () => {
  beforeEach(() => {
    localStorage.clear()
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
