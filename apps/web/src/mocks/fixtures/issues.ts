import type { ActionableIssue, ClosableIssue, RelatedSolvedIssuesResponse } from '../../types/issues'

export const mockActionableIssues: ActionableIssue[] = [
  {
    number: 142,
    title: 'Login callback fails when OAuth state expires',
    url: 'https://github.com/example-org/example-repo/issues/142',
    state: 'open',
    author: { login: 'alex-dev', name: 'Alex Dev', avatarUrl: null },
    assignees: [{ login: 'maintainer-1', name: 'Maintainer One', avatarUrl: null }],
    labels: [{ name: 'bug' }, { name: 'auth' }],
    categories: ['Bug', 'Authentication'],
    priority: 'very high',
    createdAt: '2026-11-20T09:15:00Z',
    updatedAt: '2026-12-06T14:30:00Z',
    commentCount: 8,
    needsAttention: true,
    analysis: {
      summary: 'Users can be blocked from sign-in when the OAuth callback receives an expired state parameter.',
      attentionReason: 'High user impact and recent activity indicate this issue needs maintainer attention.',
      confidence: 0.86,
      codeEvidence: [
        {
          filePath: 'src/auth/callback.ts',
          startLine: 42,
          endLine: 78,
          url: 'https://github.com/example-org/example-repo/blob/main/src/auth/callback.ts#L42-L78',
          note: 'Callback validation rejects expired state without a recovery path.',
        },
      ],
    },
  },
  {
    number: 137,
    title: 'Issue list pagination resets selected filters',
    url: 'https://github.com/example-org/example-repo/issues/137',
    state: 'open',
    author: { login: 'sam-ui', name: 'Sam UI', avatarUrl: null },
    assignees: [],
    labels: [{ name: 'frontend' }],
    categories: ['UI', 'Bug'],
    priority: 'medium',
    createdAt: '2026-11-18T08:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
    commentCount: 3,
    needsAttention: true,
    analysis: {
      summary: 'Filter state is lost after page navigation, making triage slower.',
      attentionReason: 'Affects maintainer workflow and has a clear reproduction pattern.',
      confidence: 0.74,
      codeEvidence: [],
    },
  },
]

export const mockClosableIssues: ClosableIssue[] = [
  {
    number: 98,
    title: 'Update README typo in setup section',
    url: 'https://github.com/example-org/example-repo/issues/98',
    state: 'open',
    author: { login: 'docs-bot', name: 'Docs Bot', avatarUrl: null },
    assignees: [],
    labels: [{ name: 'docs' }],
    categories: ['Documentation'],
    priority: 'low',
    createdAt: '2026-10-01T12:00:00Z',
    updatedAt: '2026-11-15T12:00:00Z',
    commentCount: 2,
    isClosableRecommendation: true,
    analysis: {
      summary: 'The reported README typo appears to be fixed in the current main branch.',
      closureReason: 'Referenced documentation text no longer matches the reported issue; human confirmation is still required.',
      confidence: 0.81,
      codeEvidence: [
        {
          filePath: 'README.md',
          startLine: 20,
          endLine: 28,
          url: 'https://github.com/example-org/example-repo/blob/main/README.md#L20-L28',
          note: 'Setup section text already contains the corrected wording.',
        },
      ],
    },
  },
]

export const mockRelatedSolvedIssues: Record<number, RelatedSolvedIssuesResponse> = {
  142: {
    issueNumber: 142,
    relatedIssues: [
      {
        number: 101,
        title: 'OAuth callback error handling regression',
        url: 'https://github.com/example-org/example-repo/issues/101',
        summary: 'Previous fix added fallback handling for invalid OAuth state.',
        similarityScore: 0.82,
        resolvedAt: '2026-09-10T00:00:00Z',
        state: 'closed',
      },
    ],
    contributors: [
      {
        user: { login: 'maintainer-1', name: 'Maintainer One', avatarUrl: null },
        score: 0.91,
        evidence: 'Contributed to the previous OAuth callback fix and related auth code.',
        signals: ['merged PR', 'touched auth callback code'],
      },
      {
        user: { login: 'alex-dev', name: 'Alex Dev', avatarUrl: null },
        score: 0.63,
        evidence: 'Reported detailed reproduction steps and affected flow.',
        signals: ['issue author', 'reproduction details'],
      },
    ],
  },
}
