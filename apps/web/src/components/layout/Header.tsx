import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ThemeToggle } from '../../theme/ThemeToggle'

const primaryNavClass = ({ isActive }: { isActive: boolean }) =>
  `site-nav__link${isActive ? ' site-nav__link--active' : ''}`

export function Header() {
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isIssuesMenuOpen, setIsIssuesMenuOpen] = useState(false)
  const issuesMenuRef = useRef<HTMLLIElement | null>(null)

  const isIssuesRoute = location.pathname.startsWith('/issues')

  useEffect(() => {
    setIsMobileMenuOpen(false)
    setIsIssuesMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!isIssuesMenuOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!issuesMenuRef.current?.contains(event.target as Node)) {
        setIsIssuesMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsIssuesMenuOpen(false)
        const button = issuesMenuRef.current?.querySelector<HTMLButtonElement>('button')
        button?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isIssuesMenuOpen])

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link className="site-brand" to="/" aria-label="ORDO home">
          <img 
            src="/logo.svg" 
            alt="" 
            className="site-brand__logo" 
            aria-hidden="true"
            width="32"
            height="32"
          />
          <span className="site-brand__name">ORDO</span>
        </Link>

        <button
          type="button"
          className="site-header__menu-toggle"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="site-primary-nav"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{isMobileMenuOpen ? 'Close' : 'Menu'}</span>
        </button>

        <nav
          id="site-primary-nav"
          className={`site-nav${isMobileMenuOpen ? ' site-nav--open' : ''}`}
          aria-label="Primary"
        >
          <ul className="site-nav__list">
            <li className="site-nav__item">
              <NavLink to="/" end className={primaryNavClass}>
                Home
              </NavLink>
            </li>

            <li className="site-nav__item site-nav__item--dropdown" ref={issuesMenuRef}>
              <button
                type="button"
                className={`site-nav__link site-nav__dropdown-trigger${isIssuesRoute ? ' site-nav__link--active' : ''}`}
                aria-haspopup="true"
                aria-expanded={isIssuesMenuOpen}
                aria-controls="issues-menu"
                onClick={() => setIsIssuesMenuOpen((open) => !open)}
              >
                Issues
                <span className="site-nav__caret" aria-hidden="true">
                  {isIssuesMenuOpen ? '▴' : '▾'}
                </span>
              </button>
              <ul
                id="issues-menu"
                className={`site-nav__dropdown${isIssuesMenuOpen ? ' site-nav__dropdown--open' : ''}`}
                aria-label="Issues pages"
              >
                <li>
                  <NavLink to="/issues/attention" className={primaryNavClass}>
                    Actionable Issues
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/issues/closable" className={primaryNavClass}>
                    Closable Issues
                  </NavLink>
                </li>
              </ul>
            </li>

            <li className="site-nav__item">
              <NavLink to="/about" className={primaryNavClass}>
                About
              </NavLink>
            </li>
            <li className="site-nav__item">
              <NavLink to="/contact" className={primaryNavClass}>
                Contact
              </NavLink>
            </li>
          </ul>

          <div className="site-nav__actions">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  )
}
