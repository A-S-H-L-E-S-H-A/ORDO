export const queryKeys = {
  repository: {
    all: ['repository'] as const,
    dashboard: () => [...queryKeys.repository.all, 'dashboard'] as const,
  },
  issues: {
    all: ['issues'] as const,
    actionable: () => [...queryKeys.issues.all, 'actionable'] as const,
    actionableDetail: (issueNumber: number) => [...queryKeys.issues.actionable(), 'detail', issueNumber] as const,
    closable: () => [...queryKeys.issues.all, 'closable'] as const,
    closableDetail: (issueNumber: number) => [...queryKeys.issues.closable(), 'detail', issueNumber] as const,
    relatedSolved: (issueNumber: number) => [...queryKeys.issues.all, 'related-solved', issueNumber] as const,
  },
  contact: {
    all: ['contact'] as const,
  },
} as const
