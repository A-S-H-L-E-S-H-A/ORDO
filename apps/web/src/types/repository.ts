export type RepositorySyncStatus = 'idle' | 'queued' | 'syncing' | 'ready' | 'failed' | 'unknown'

export type RepositoryInfo = {
  id?: string | number | null
  owner?: string | null
  name?: string | null
  fullName?: string | null
  url?: string | null
  description?: string | null
  defaultBranch?: string | null
  lastSyncedAt?: string | null
  syncStatus?: RepositorySyncStatus | null
}

export type DashboardMetrics = {
  totalIssues?: number | null
  openIssues?: number | null
  actionableIssues?: number | null
  closableIssues?: number | null
  staleIssues?: number | null
  highPriorityIssues?: number | null
  needsAttentionIssues?: number | null
}

export type RepositoryDashboard = {
  repository?: RepositoryInfo | null
  metrics?: DashboardMetrics | null
  statusMessage?: string | null
  lastUpdatedAt?: string | null
}
