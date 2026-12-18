import { apiClient } from '../api/client'
import { endpoints } from '../api/endpoints'
import { env } from '../config/env'
import { mockApi } from '../mocks/mockApi'
import type { ActionableIssue, ClosableIssue, RelatedSolvedIssuesResponse } from '../types/issues'

function normalizeList<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (value && typeof value === 'object' && Array.isArray((value as { items?: unknown[] }).items)) {
    return (value as { items: T[] }).items
  }
  return []
}

export async function getActionableIssues(): Promise<ActionableIssue[]> {
  if (env.useMockData) return mockApi.getActionableIssues()
  const data = await apiClient.get<unknown>(endpoints.actionableIssues)
  return normalizeList<ActionableIssue>(data)
}

export async function getActionableIssueByNumber(issueNumber: number): Promise<ActionableIssue | null> {
  if (env.useMockData) return mockApi.getActionableIssueByNumber(issueNumber)
  return apiClient.get<ActionableIssue>(endpoints.actionableIssueDetail(issueNumber))
}

export async function getClosableIssues(): Promise<ClosableIssue[]> {
  if (env.useMockData) return mockApi.getClosableIssues()
  const data = await apiClient.get<unknown>(endpoints.closableIssues)
  return normalizeList<ClosableIssue>(data)
}

export async function getClosableIssueByNumber(issueNumber: number): Promise<ClosableIssue | null> {
  if (env.useMockData) return mockApi.getClosableIssueByNumber(issueNumber)
  return apiClient.get<ClosableIssue>(endpoints.closableIssueDetail(issueNumber))
}

export async function getRelatedSolvedIssues(issueNumber: number): Promise<RelatedSolvedIssuesResponse> {
  if (env.useMockData) return mockApi.getRelatedSolvedIssues(issueNumber)
  return apiClient.get<RelatedSolvedIssuesResponse>(endpoints.relatedSolvedIssues(issueNumber))
}
