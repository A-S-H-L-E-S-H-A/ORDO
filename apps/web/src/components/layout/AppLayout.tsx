import { Outlet } from 'react-router-dom'
import { Footer } from './Footer'
import { Header } from './Header'

export function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <main id="main-content" className="app-main" tabIndex={-1}>
        <div className="container app-main__inner">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}
