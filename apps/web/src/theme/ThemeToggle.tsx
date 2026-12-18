import { useTheme } from './useTheme'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <span className="theme-toggle__indicator" aria-hidden="true">
        {isDark ? 'Dark' : 'Light'}
      </span>
      <span className="theme-toggle__label">{isDark ? 'Theme: Dark' : 'Theme: Light'}</span>
    </button>
  )
}
