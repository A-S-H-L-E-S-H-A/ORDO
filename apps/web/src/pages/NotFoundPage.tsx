import { Link } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'

export function NotFoundPage() {
  return (
    <section className="page">
      <PageHeader
        eyebrow="404"
        title="Page not found"
        description="The page you requested does not exist or may have moved."
      />
      <div className="page-card">
        <p className="page-card__text">Check the URL, or return to the dashboard.</p>
        <div className="page-card__actions">
          <Link className="button-link" to="/">
            Go to dashboard
          </Link>
        </div>
      </div>
    </section>
  )
}
