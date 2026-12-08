export const SITE_THEMES = ['moonlit-pavilion', 'jade-night', 'classic-light', 'rice-paper', 'morning-mist', 'midnight-ink'] as const;
export type SiteTheme = typeof SITE_THEMES[number];
export const DEFAULT_SITE_THEME: SiteTheme = 'moonlit-pavilion';
export const SITE_THEME_KEY = 'wuxia-theme';
export function parseSiteTheme(value: unknown): SiteTheme {
  return SITE_THEMES.find(theme => theme === value) ?? DEFAULT_SITE_THEME;
}
export function isLightTheme(theme: SiteTheme): boolean {
  return theme === 'classic-light' || theme === 'rice-paper' || theme === 'morning-mist';
}