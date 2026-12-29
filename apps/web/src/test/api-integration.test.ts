import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mockApi } from '../mocks/mockApi'

describe('API Integration - Mock Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('getActionableIssues is available', () => {
    expect(typeof mockApi.getActionableIssues).toBe('function')
  })

  it('getClosableIssues is available', () => {
    expect(typeof mockApi.getClosableIssues).toBe('function')
  })

  it('getRepositoryDashboard is available', () => {
    expect(typeof mockApi.getRepositoryDashboard).toBe('function')
  })

  it('getActionableIssueByNumber is available', () => {
    expect(typeof mockApi.getActionableIssueByNumber).toBe('function')
  })

  it('getClosableIssueByNumber is available', () => {
    expect(typeof mockApi.getClosableIssueByNumber).toBe('function')
  })

  it('getRelatedSolvedIssues is available', () => {
    expect(typeof mockApi.getRelatedSolvedIssues).toBe('function')
  })

  it('submitContact is available', () => {
    expect(typeof mockApi.submitContact).toBe('function')
  })
})