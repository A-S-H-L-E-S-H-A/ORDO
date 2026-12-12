"""GraphQL query documents for GitHub API enrichment.

All queries use variable binding (no string interpolation of user values)
and respect GitHub's GraphQL schema constraints.

Do NOT embed unbounded nested connections (comments, events, commits)
in a single query for every issue — keep requests bounded.
"""

from __future__ import annotations

REPOSITORY_METADATA_QUERY = """query RepositoryMetadataQuery($owner: String!, $repository: String!) {
  repository(owner: $owner, name: $repository) {
    id
    name
    description
    defaultBranchRef {
      name
    }
    isPrivate
    url
    visibility
    pushedAt
    createdAt
  }
}
"""

# Minimal batched lookup for issue node IDs and associated PR relationships.
# This query fetches a list of issues by their GitHub node IDs — useful
# when enriching a small set of first-page issues without N+1 requests.
# The caller must ensure the number of node IDs is bounded (e.g., first page only).

ISSUE_NODE_LOOKUP_QUERY = """query IssueNodeLookupQuery($nodeIds: [ID!]!) {
  nodes(id: $nodeIds) {
    ... on Issue {
      id
      number
      title
      state
      author {
        login
        id
      }
      number
      closedAt
      createdAt
      updatedAt
      pullRequest {
        ... on PullRequest {
          id
          number
          title
          merged
          headRefName
          baseRefName
        }
      }
    }
    ... on PullRequest {
      id
      number
      title
      state
      author {
        login
        id
      }
      merged
      headRefName
      baseRefName
    }
  }
}
"""

# Single-issue enrichment: verify linked PR via GraphQL relationship.
# This is optional and only used when the REST response does not contain
# sufficient cross-reference data. Keep the query bounded to the fields
# needed by the ingestion scope.

ISSUE_PR_RELATIONSHIP_QUERY = """query IssuePRRelationshipQuery($issueNodeId: ID!) {
  issue(node: $issueNodeId) {
    id
    title
    number
    ... on PullRequest {
      # Pull requests don't have this field, but the query must be valid.
    }
    # The following fields are only available on the Issue type.
    linkedPullRequests(first: 1) {
      edges {
        node {
          id
          number
          title
          merged
          headRefName
          baseRefName
        }
      }
    }
  }
}
"""

# Repository metadata via REST is preferred for the initial fields,
# but GraphQL can supplement when the REST endpoint does not expose them.
# Keep this query minimal; do not request comment/review/commit connections
# in a single bulk request.