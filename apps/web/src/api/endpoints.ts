// Proposed/unverified endpoint paths from frontend blueprint.
// Do NOT treat these as confirmed backend contracts until verified against FastAPI/OpenAPI.
export const endpoints = {
  repositoryDashboard: '/api/repository/dashboard',
  actionableIssues: '/api/issues/attention',
  actionableIssueDetail: (issueNumber: number | string) => `/api/issues/${issueNumber}/attention`,
  closableIssues: '/api/issues/closable',
  closableIssueDetail: (issueNumber: number | string) => `/api/issues/${issueNumber}/closure`,
  relatedSolvedIssues: (issueNumber: number | string) => `/api/issues/${issueNumber}/related-solved`,
  contact: '/api/contact',
} as const

export type EndpointKey = keyof typeof endpoints
