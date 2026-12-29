import type { ContactFormInput, ContactSubmissionResponse } from '../types/contact'
import type { ActionableIssue, ClosableIssue, RelatedSolvedIssuesResponse } from '../types/issues'
import type { RepositoryDashboard } from '../types/repository'
import { mockRepositoryDashboard } from './fixtures/dashboard'
import { mockActionableIssues, mockClosableIssues, mockRelatedSolvedIssues } from './fixtures/issues'
import { mockDelay } from './fixtures/utils'

export type MockScenario = 'success' | 'empty' | 'error'

type ListOptions = { scenario?: MockScenario; delayMs?: number }

export const mockApi = {
  async getRepositoryDashboard(options?: ListOptions): Promise<RepositoryDashboard> {
    await mockDelay(options?.delayMs ?? 250)
    if (options?.scenario === 'error') throw new Error('Mock error: unable to load dashboard.')
    if (options?.scenario === 'empty') {
      return {
        repository: mockRepositoryDashboard.repository,
        metrics: {
          totalIssues: 0,
          openIssues: 0,
          actionableIssues: 0,
          closableIssues: 0,
          staleIssues: 0,
          highPriorityIssues: 0,
          needsAttentionIssues: 0,
        },
        statusMessage: 'Mock data: no repository metrics available.',
        lastUpdatedAt: mockRepositoryDashboard.lastUpdatedAt,
      }
    }
    return structuredClone(mockRepositoryDashboard)
  },

  async getActionableIssues(options?: ListOptions): Promise<ActionableIssue[]> {
    await mockDelay(options?.delayMs ?? 250)
    if (options?.scenario === 'error') throw new Error('Mock error: unable to load actionable issues.')
    if (options?.scenario === 'empty') return []
    return structuredClone(mockActionableIssues)
  },

  async getActionableIssueByNumber(issueNumber: number): Promise<ActionableIssue | null> {
    await mockDelay(200)
    const found = mockActionableIssues.find((item) => item.number === issueNumber)
    return found ? structuredClone(found) : null
  },

  async getClosableIssues(options?: ListOptions): Promise<ClosableIssue[]> {
    await mockDelay(options?.delayMs ?? 250)
    if (options?.scenario === 'error') throw new Error('Mock error: unable to load closable issues.')
    if (options?.scenario === 'empty') return []
    return structuredClone(mockClosableIssues)
  },

  async getClosableIssueByNumber(issueNumber: number): Promise<ClosableIssue | null> {
    await mockDelay(200)
    const found = mockClosableIssues.find((item) => item.number === issueNumber)
    return found ? structuredClone(found) : null
  },

  async getRelatedSolvedIssues(issueNumber: number): Promise<RelatedSolvedIssuesResponse> {
    await mockDelay(250)
    return structuredClone(
      mockRelatedSolvedIssues[issueNumber] ?? {
        issueNumber,
        relatedIssues: [],
        contributors: [],
      },
    )
  },

  async submitContact(input: ContactFormInput): Promise<ContactSubmissionResponse> {
    await mockDelay(300)
    if (!input.email.includes('@')) {
      throw new Error('Mock validation error: invalid email address.')
    }
    return {
      success: true,
      message: 'Mock submission: message received (no real backend call was made).',
      requestId: 'mock-contact-001',
    }
  },
}
