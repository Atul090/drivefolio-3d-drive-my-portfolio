/** Day / night for the world. Kept free of three.js so the main chunk can read it. */
export type ThemeName = 'day' | 'night'

const KEY = 'ads:theme'

/** `?theme=day|night` wins, then the saved toggle, then the OS colour scheme. */
export function readInitialTheme(): ThemeName {
  try {
    const q = new URLSearchParams(window.location.search).get('theme')
    if (q === 'day' || q === 'night') return q
    const v = localStorage.getItem(KEY)
    if (v === 'day' || v === 'night') return v
  } catch {
    /* private mode etc. */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'
}

export function writeTheme(theme: ThemeName) {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* ignore */
  }
}
