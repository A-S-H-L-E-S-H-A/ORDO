export type IssuePriority = 'very high' | 'high' | 'medium' | 'low' | 'very low' | 'unknown'

export type IssueState = 'open' | 'closed' | 'unknown' | string

export type IssueUser = {
  id?: string | number | null
  login?: string | null
  name?: string | null
  avatarUrl?: string | null
  profileUrl?: string | null
}

export type IssueLabel = {
  id?: string | number | null
  name: string
  color?: string | null
}

export type CodeEvidence = {
  filePath?: string | null
  startLine?: number | null
  endLine?: number | null
  url?: string | null
  note?: string | null
  snippet?: string | null
}

export type IssueSummary = {
  number: number
  title: string
  url?: string | null
  state?: IssueState | null
  author?: IssueUser | null
  assignees?: IssueUser[]
  labels?: IssueLabel[]
  categories?: string[]
  priority?: IssuePriority | null
  createdAt?: string | null
  updatedAt?: string | null
  commentCount?: number | null
}

export type IssueAnalysis = {
  summary?: string | null
  attentionReason?: string | null
  closureReason?: string | null
  recommendationStatus?: string | null
  confidence?: number | null
  codeEvidence?: CodeEvidence[]
}

export type ActionableIssue = IssueSummary & {
  analysis?: IssueAnalysis | null
  needsAttention?: boolean | null
}

export type ClosableIssue = IssueSummary & {
  analysis?: IssueAnalysis | null
  isClosableRecommendation?: boolean | null
}

export type RelatedSolvedIssue = {
  number: number
  title: string
  url?: string | null
  summary?: string | null
  similarityScore?: number | null
  resolvedAt?: string | null
  state?: IssueState | null
}

export type ContributorRecommendation = {
  user?: IssueUser | null
  score?: number | null
  evidence?: string | null
  signals?: string[]
}

export type RelatedSolvedIssuesResponse = {
  issueNumber: number
  relatedIssues?: RelatedSolvedIssue[]
  contributors?: ContributorRecommendation[]
}

export type IssueListFilters = {
  search?: string
  category?: string
  priority?: IssuePriority | ''
  sort?: string
  page?: number
  pageSize?: number
}
