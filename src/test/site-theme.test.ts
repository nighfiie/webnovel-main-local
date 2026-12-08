import { describe, expect, it } from 'vitest';
import { parseSiteTheme, isLightTheme, SITE_THEMES } from '@/lib/site-theme';
describe('site themes', () => {
  it('retains each supported saved theme', () => {
    for (const theme of SITE_THEMES) expect(parseSiteTheme(theme)).toBe(theme);
  });
  it('falls back to moonlit pavilion for missing or unsupported values', () => {
    expect(parseSiteTheme(null)).toBe('moonlit-pavilion');
    expect(parseSiteTheme('unknown')).toBe('moonlit-pavilion');
  });
  it('classifies the three light palettes without treating dark palettes as light', () => {
    expect(SITE_THEMES.filter(isLightTheme)).toEqual(['classic-light', 'rice-paper', 'morning-mist']);
  });
});