import { useState } from 'react'
import { THEME, applyTheme, readStoredTheme } from '../state/theme'
import type { Theme } from '../state/theme'

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readStoredTheme)
  const isDark = theme === THEME.DARK

  const toggle = () => {
    const next = isDark ? THEME.LIGHT : THEME.DARK
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {isDark ? '☀️ 라이트' : '🌙 다크'}
    </button>
  )
}
