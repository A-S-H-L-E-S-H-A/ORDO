import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext } from './ThemeContext'
import {
  applyTheme,
  getStoredTheme,
  getSystemTheme,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from './theme'

type ThemeProviderProps = {
  children: ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => resolveInitialTheme())
  const [hasStoredPreference, setHasStoredPreference] = useState<boolean>(() => getStoredTheme() !== null)

  useEffect(() => {
    applyTheme(theme)

    if (hasStoredPreference) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme)
      } catch {
        // Ignore storage write failures (e.g. restricted storage). Theme still applies for this session.
      }
    }
  }, [theme, hasStoredPreference])

  useEffect(() => {
    if (hasStoredPreference || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      setThemeState(event.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [hasStoredPreference])

  const value = useMemo(
    () => ({
      theme,
      setTheme: (nextTheme: Theme) => {
        setHasStoredPreference(true)
        setThemeState(nextTheme)
      },
      toggleTheme: () => {
        setHasStoredPreference(true)
        setThemeState((currentTheme) => {
          const nextTheme = currentTheme === 'dark' ? 'light' : 'dark'
          // Ensure manual toggles are persisted even if an effect is interrupted.
          try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
          } catch {
            // Ignore storage write failures.
          }
          return nextTheme
        })
      },
    }),
    [theme],
  )

  // If storage is cleared while app is open, future theme changes should still persist.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return
      if (event.newValue === 'light' || event.newValue === 'dark') {
        setHasStoredPreference(true)
        setThemeState(event.newValue)
      } else if (event.newValue === null) {
        setHasStoredPreference(false)
        setThemeState(getSystemTheme() ?? 'light')
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
