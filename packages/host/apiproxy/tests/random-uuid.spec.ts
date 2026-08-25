import { afterEach, describe, expect, it, vi } from 'vitest'
import { randomUuid } from '../src/fetch/random-uuid.ts'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('randomUuid', () => {
  it('uses crypto.randomUUID when the runtime provides it', () => {
    vi.stubGlobal('crypto', {
      randomUUID: () => '11111111-2222-4333-8444-555555555555',
      getRandomValues() {
        throw new Error('getRandomValues must not run when randomUUID exists')
      },
    })
    expect(randomUuid()).toBe('11111111-2222-4333-8444-555555555555')
  })

  it('builds a v4 UUID from getRandomValues when randomUUID is absent', () => {
    vi.stubGlobal('crypto', {
      getRandomValues(bytes: Uint8Array) {
        bytes.fill(0x11)
        return bytes
      },
    })
    expect(randomUuid()).toMatch(UUID_V4)
    expect(randomUuid()).toBe('11111111-1111-4111-9111-111111111111')
  })
})
