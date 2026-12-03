// 테마는 html.dark 클래스로 적용하고, 선택값은 localStorage에 저장한다 (기본: 다크).
export const THEME = { DARK: 'dark', LIGHT: 'light' } as const
export type Theme = (typeof THEME)[keyof typeof THEME]

const STORAGE_KEY = 'egg-lot-simulator:theme'

export function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === THEME.LIGHT ? THEME.LIGHT : THEME.DARK
  } catch {
    return THEME.DARK
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle(THEME.DARK, theme === THEME.DARK)
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // 프라이빗 모드 등 저장소를 쓸 수 없으면 이번 세션에만 적용한다
  }
}
