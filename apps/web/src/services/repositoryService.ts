import { apiClient } from '../api/client'
import { endpoints } from '../api/endpoints'
import { env } from '../config/env'
import { mockApi } from '../mocks/mockApi'
import type { RepositoryDashboard } from '../types/repository'

export async function getRepositoryDashboard(): Promise<RepositoryDashboard> {
  if (env.useMockData) return mockApi.getRepositoryDashboard()
  return apiClient.get<RepositoryDashboard>(endpoints.repositoryDashboard)
}
