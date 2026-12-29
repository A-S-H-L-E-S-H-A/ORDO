const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
const rawUseMockData = (import.meta.env.VITE_USE_MOCK_DATA as string | undefined)?.trim().toLowerCase()

export const env = {
  apiBaseUrl: rawApiBaseUrl && rawApiBaseUrl.length > 0 ? rawApiBaseUrl.replace(/\/$/, '') : 'http://localhost:8000',
  useMockData: rawUseMockData !== 'false',
  apiTimeoutMs: 15000,
} as const

export const isMockDataEnabled = (): boolean => env.useMockData
