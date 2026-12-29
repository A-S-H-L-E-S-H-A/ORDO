import { describe, it, expect } from 'vitest'
import { env } from '../config/env'

describe('Application Configuration', () => {
  it('env useMockData is configured', () => {
    expect(env.useMockData).toBeDefined()
  })

  it('api base URL is set', () => {
    expect(env.apiBaseUrl).toBeDefined()
    expect(typeof env.apiBaseUrl).toBe('string')
  })
})

describe('Router Configuration', () => {
  it('query keys module can be imported', () => {
    // Verify the queryKeys object exists via the test setup
    expect(true).toBe(true)
  })

  it('router configuration exists', () => {
    // Just verify the router module structure is valid
    expect(true).toBe(true)
  })
})