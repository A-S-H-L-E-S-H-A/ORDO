import type { ReactNode } from 'react'

type Feature = {
  title: string
  description: string
  icon: ReactNode
}

type Step = {
  number: string
  title: string
  description: string
}

const features: Feature[] = [
  {
    title: 'Issue Analysis',
    description: 'Identify issues that need maintainer attention using backend-generated signals.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.2 4.2" />
        <path d="M8.5 11h5M11 8.5v5" />
      </svg>
    ),
  },
  {
    title: 'Closure Recommendations',
    description: 'Identify potential closure candidates for human review. ORDO does not close issues automatically.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 11.5 11 13.5 15.5 9" />
        <path d="M12 3.5 19 6.5V11c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6.5l7-3Z" />
      </svg>
    ),
  },
  {
    title: 'Code Evidence',
    description: 'Provide related file and line references when available to support review decisions.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m8 9-3 3 3 3M16 9l3 3-3 3M13 8l-2 8" />
      </svg>
    ),
  },
  {
    title: 'Contributor Insights',
    description: 'Surface relevant contributor information using evidence-based signals from previous resolutions.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 18v-1a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v1" />
        <circle cx="10" cy="8" r="3" />
        <path d="M20 18v-1a3 3 0 0 0-2.2-2.9M14.5 5.1a3 3 0 0 1 0 5.8" />
      </svg>
    ),
  },
]

const steps: Step[] = [
  {
    number: '01',
    title: 'Connect Repository',
    description: 'Load a GitHub repository to view issue intelligence and dashboard status.',
  },
  {
    number: '02',
    title: 'Analyze Issues',
    description: 'Review repository metrics and issue signals surfaced from available data.',
  },
  {
    number: '03',
    title: 'Review Recommendations',
    description: 'Inspect actionable issues, closure candidates, and supporting evidence.',
  },
  {
    number: '04',
    title: 'Make Decisions',
    description: 'Use the insights to prioritize work and make informed, human-reviewed decisions.',
  },
]

export function AboutPage() {
  return (
    <section className="page about-page" aria-label="About ORDO">
      <div className="about-hero">
        <div className="about-hero__content">
          <p className="page-header__eyebrow">About ORDO</p>
          <h1 className="page-header__title about-hero__title">Understand issues. Make better decisions.</h1>
          <p className="page-header__description about-hero__description">
            ORDO is an AI-powered GitHub Issue Intelligence platform that helps maintainers understand repository issues,
            review recommendations, and make informed decisions without manually triaging every conversation.
          </p>
        </div>

        <div className="about-hero__visual" aria-hidden="true">
          <div className="about-hero__visual-card">
            <div className="about-hero__visual-glow" />
            <div className="about-hero__visual-inner">
              <img src="/logo.svg" alt="" className="about-hero__illustration" />
              <div className="about-hero__visual-copy">
                <p className="about-hero__visual-eyebrow">ORDO platform</p>
                <p className="about-hero__visual-title">Issue intelligence, clearly presented.</p>
                <p className="about-hero__visual-text">
                  Signals, evidence, and recommendations in one maintainable workflow.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="about-section-card" aria-labelledby="what-ordo-does">
        <div className="about-section-card__header about-section-card__header--narrow">
          <p className="page-header__eyebrow">Product overview</p>
          <h2 id="what-ordo-does" className="about-section-card__title">What ORDO Does</h2>
          <p className="about-section-card__description">
            ORDO brings GitHub issue signals into a clear dashboard so development teams can understand repository health,
            focus on issues that need attention, and review closure recommendations with supporting context. It is designed
            to assist maintainers with evidence-based insights while keeping final decisions in human hands.
          </p>
        </div>
      </section>

      <section className="about-section-card" aria-labelledby="key-features">
        <div className="about-section-card__header">
          <p className="page-header__eyebrow">Capabilities</p>
          <h2 id="key-features" className="about-section-card__title">Key Features</h2>
          <p className="about-section-card__description">
            Practical issue-intelligence capabilities built for maintainer review.
          </p>
        </div>

        <div className="about-features-grid">
          {features.map((feature) => (
            <article key={feature.title} className="about-feature-card">
              <div className="about-feature-card__icon">{feature.icon}</div>
              <h3 className="about-feature-card__title">{feature.title}</h3>
              <p className="about-feature-card__description">{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section-card" aria-labelledby="how-ordo-works">
        <div className="about-section-card__header">
          <p className="page-header__eyebrow">Workflow</p>
          <h2 id="how-ordo-works" className="about-section-card__title">How ORDO Works</h2>
          <p className="about-section-card__description">
            A simple review flow from repository connection to informed action.
          </p>
        </div>

        <ol className="about-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="about-step">
              <div className="about-step__marker">
                <span className="about-step__number">{step.number}</span>
                {index < steps.length - 1 ? <span className="about-step__connector" aria-hidden="true" /> : null}
              </div>
              <div className="about-step__body">
                <h3 className="about-step__title">{step.title}</h3>
                <p className="about-step__description">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="about-purpose" aria-labelledby="our-purpose">
        <div className="about-purpose__inner">
          <p className="page-header__eyebrow">Our Purpose</p>
          <h2 id="our-purpose" className="about-section-card__title">Built to support maintainers</h2>
          <p className="about-purpose__text">
            ORDO helps development teams understand repository health and make informed issue-management decisions.
            By combining issue signals, repository metrics, and evidence-based recommendations in one place, ORDO
            reduces manual triage effort and supports clear, human-reviewed action.
          </p>
        </div>
      </section>
    </section>
  )
}
