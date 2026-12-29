/// <reference types="vitest" />
import { vi } from 'vitest'

// Global setup for Vitest test environment
vi.stubGlobal('localStorage', {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
})