import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getExchangeRate } from './market'

const storage = new Map<string, string>()

beforeEach(() => {
  storage.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
})

describe('currency market adapter', () => {
  it('returns a unit rate without a network call for identical currencies', async () => {
    const result = await getExchangeRate('XAF', 'XAF')
    expect(result?.rate).toBe(1)
  })

  it('uses returned provider rates and records a timestamp', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: 'success', rates: { EUR: 0.0015 } }),
    }))
    const result = await getExchangeRate('XAF', 'EUR')
    expect(result?.rate).toBe(0.0015)
    expect(result?.timestamp).toBeTruthy()
  })

  it('returns null when the exchange-rate service fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(await getExchangeRate('USD', 'EUR')).toBeNull()
  })
})
