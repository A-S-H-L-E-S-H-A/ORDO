import { Avatar } from '../common/Avatar'
import { Card } from '../common/Card'

export type ContributorEvidence = {
  name?: string | null
  login?: string | null
  avatarUrl?: string | null
  score?: number | null
  evidence?: string | null
}

type ContributorRankingProps = {
  contributors?: ContributorEvidence[]
}

export function ContributorRanking({ contributors = [] }: ContributorRankingProps) {
  return (
    <Card title="Contributor recommendations" description="Evidence-based signals only; not ownership or assignment guarantees.">
      {contributors.length === 0 ? (
        <p className="ui-muted">No contributor recommendations available.</p>
      ) : (
        <ul className="analysis-list">
          {contributors.map((contributor, index) => (
            <li key={`${contributor.login ?? contributor.name ?? 'contributor'}-${index}`} className="analysis-list__item">
              <div className="contributor-row">
                <Avatar src={contributor.avatarUrl} alt={contributor.name || contributor.login || 'Contributor'} name={contributor.name || contributor.login} size="sm" />
                <div>
                  <p className="analysis-list__title">{contributor.name || contributor.login || 'Unknown contributor'}</p>
                  <p className="analysis-list__meta">
                    {typeof contributor.score === 'number' ? `Evidence score: ${contributor.score}` : 'Score not available'}
                  </p>
                </div>
              </div>
              {contributor.evidence ? <p className="analysis-text">{contributor.evidence}</p> : <p className="ui-muted">No evidence details available.</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
