import { describe, expect, it } from 'vitest';
import { brandTitle, donationLinks, normalizeCreatorHandle, validateLogoFile, validateSiteSettings } from '@/lib/site-settings';

const base = { site_name: 'My Novels', tagline: '', logo_url: '', kofi_username: '', patreon_username: '' };
describe('site settings', () => {
  it('requires a website name of at most 60 characters', () => {
    expect(validateSiteSettings({ ...base, site_name: '  ' }).ok).toBe(false);
    expect(validateSiteSettings({ ...base, site_name: 'x'.repeat(61) }).ok).toBe(false);
    const r = validateSiteSettings({ ...base, site_name: '  Web  Novel MTL ' });
    expect(r.ok && r.value.site_name).toBe('Web Novel MTL');
  });
  it('only accepts https logo links', () => {
    expect(validateSiteSettings({ ...base, logo_url: 'http://x.com/a.png' }).ok).toBe(false);
    const r = validateSiteSettings({ ...base, logo_url: 'https://x.com/a.png' });
    expect(r.ok && r.value.logo_url).toBe('https://x.com/a.png');
  });
  it('extracts creator usernames from links and rejects invalid ones', () => {
    expect(normalizeCreatorHandle('https://ko-fi.com/xienjie', 'ko-fi.com')).toBe('xienjie');
    expect(normalizeCreatorHandle('www.patreon.com/c/xien_jie?x=1', 'patreon.com')).toBe('xien_jie');
    expect(validateSiteSettings({ ...base, kofi_username: 'bad name' }).ok).toBe(false);
  });
  it('limits logo uploads to images up to 2 MB', () => {
    expect(validateLogoFile({ size: 1000, type: 'image/png' })).toBeNull();
    expect(validateLogoFile({ size: 1000, type: 'application/pdf' })).not.toBeNull();
    expect(validateLogoFile({ size: 3 * 1024 * 1024, type: 'image/png' })).not.toBeNull();
  });
  it('builds donation links only for set usernames', () => {
    expect(donationLinks({ kofi_username: 'a', patreon_username: null })).toEqual([{ label: 'Ko-fi', href: 'https://ko-fi.com/a' }]);
  });
  it('rebrands page titles', () => {
    expect(brandTitle('Browse | ReadNovel', 'WebNovelMTL')).toBe('Browse | WebNovelMTL');
  });
});
