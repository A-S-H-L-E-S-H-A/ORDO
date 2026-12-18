import type { RepositoryDashboard } from '../../types/repository'

export const mockRepositoryDashboard: RepositoryDashboard = {
  repository: {
    id: 'repo-1',
    owner: 'example-org',
    name: 'example-repo',
    fullName: 'example-org/example-repo',
    url: 'https://github.com/example-org/example-repo',
    description: 'Mock repository fixture for ORDO frontend development.',
    defaultBranch: 'main',
    lastSyncedAt: '2026-12-07T10:00:00Z',
    syncStatus: 'ready',
  },
  metrics: {
    totalIssues: 128,
    openIssues: 54,
    actionableIssues: 12,
    closableIssues: 7,
    staleIssues: 9,
    highPriorityIssues: 4,
    needsAttentionIssues: 12,
  },
  statusMessage: 'Mock data: repository analysis snapshot is ready.',
  lastUpdatedAt: '2026-12-07T10:00:00Z',
}
