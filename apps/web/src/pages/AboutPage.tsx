import { PageHeader } from '../components/layout/PageHeader'

export function AboutPage() {
  return (
    <section className="page" aria-label="About ORDO">
      <PageHeader
        eyebrow="About"
        title="About ORDO"
        description="AI-powered GitHub Issue Intelligence platform for maintainers."
      />

      <section className="about-section">
        <div className="about-grid">
          <div className="about-card">
            <h2 className="about-card__title" aria-label="ORDO logo">ORDO</h2>
            <p className="about-card__subtitle">AI-powered GitHub Issue Intelligence</p>
            <p className="about-card__description">
              ORDO helps development teams understand GitHub issues and review
              recommendations without manually triaging every conversation.
            </p>
          </div>

          <div className="about-card">
            <h3 className="about-card__heading" id="how-ordo-helps">How ORDO helps</h3>
            <ul className="about-card__list">
              <li className="about-card__item">
                <strong>Issue analysis:</strong>
                Backend-generated signals identify issues needing maintainer attention.
              </li>
              <li className="about-card__item">
                <strong>Closure recommendations:</strong>
                Potential closure candidates are flagged for human review only.
              </li>
              <li className="about-card__item">
                <strong>Code evidence:</strong>
                Related file and line references are provided when available.
              </li>
              <li className="about-card__item">
                <strong>Contributor insights:</strong>
                Evidence-based signals surface relevant contributor information.
              </li>
            </ul>
          </div>
        </div>

        <div className="about-divider" />
        <div className="about-section__content">
          <h3 className="about-section__heading" id="product">Product</h3>
          <ul className="about-section__list">
            <li className="about-section__item">
              <strong>Repository metrics:</strong>
              Dashboard shows issue counts, priority distribution, and ingestion status.
            </li>
            <li className="about-section__item">
              <strong>Actionable issues:</strong>
              Prioritized list of issues that may need maintainer attention.
            </li>
            <li className="about-section__item">
              <strong>Closure reviews:</strong>
              Recommendations for human review; ORDO does not close issues automatically.
            </li>
            <li className="about-section__item">
              <strong>Related solved issues:</strong>
              Similar issues and contributor evidence from previous resolutions.
            </li>
          </ul>
        </div>
      </section>
    </section>
  )
}
