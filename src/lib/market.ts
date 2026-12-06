export type Language = 'ar' | 'fr' | 'en'
export type Currency = 'XAF' | 'EUR' | 'USD'

export const COUNTRY_MARKETS: Record<string, { language: Language; currency: Currency }> = {
  TD: { language: 'ar', currency: 'XAF' },
  FR: { language: 'fr', currency: 'EUR' },
  US: { language: 'en', currency: 'USD' },
  GB: { language: 'en', currency: 'USD' },
  AE: { language: 'ar', currency: 'USD' },
}

export function detectInitialMarket() {
  const savedLanguage = localStorage.getItem('motorverse-language') as Language | null
  const savedCurrency = localStorage.getItem('motorverse-currency') as Currency | null
  const savedCountry = localStorage.getItem('motorverse-country')
  if (savedLanguage && savedCurrency && savedCountry) return { country: savedCountry, language: savedLanguage, currency: savedCurrency }
  return { country: 'TD', language: 'ar' as Language, currency: 'XAF' as Currency }
}

export async function detectCountryApproximate(): Promise<string | null> {
  if (localStorage.getItem('motorverse-country')) return localStorage.getItem('motorverse-country')
  try {
    const response = await fetch('https://ipapi.co/json/', { headers: { Accept: 'application/json' } })
    if (!response.ok) return null
    const data = await response.json()
    return typeof data.country_code === 'string' ? data.country_code : null
  } catch {
    return null
  }
}

export async function getExchangeRate(from: Currency, to: Currency): Promise<{ rate: number; timestamp: string } | null> {
  if (from === to) return { rate: 1, timestamp: new Date().toISOString() }
  const cacheKey = `motorverse-rates-${from}-${to}`
  const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null')
  if (cached?.timestamp && cached?.rate && Date.now() - Date.parse(cached.timestamp) < 30 * 60 * 1000) return cached
  try {
    const response = await fetch(`https://open.er-api.com/v6/latest/${from}`)
    if (!response.ok) throw new Error('Exchange-rate service unavailable')
    const data = await response.json()
    const rate = Number(data?.result === 'success' ? data?.rates?.[to] : data?.rates?.[to])
    if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid exchange-rate response')
    const result = { rate, timestamp: new Date().toISOString() }
    localStorage.setItem(cacheKey, JSON.stringify(result))
    return result
  } catch {
    return null
  }
}

export function formatMoney(amount: number, currency: Currency) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: currency === 'XAF' ? 0 : 2 }).format(amount)
}
