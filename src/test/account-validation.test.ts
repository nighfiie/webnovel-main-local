import { describe, expect, it } from 'vitest';
import { authDestination, isLovableManagedHost, validatePassword, validateProfile } from '../lib/account-validation';

describe('reader authentication destinations', () => {
  it('defaults sign-in to Home', () => expect(authDestination(undefined)).toBe('/'));
  it('never sends a reader to admin', () => expect(authDestination('/admin')).toBe('/'));
  it('allows an admin explicitly returning to admin', () => expect(authDestination('/admin', true)).toBe('/admin'));
  it('preserves reader return destinations', () => expect(authDestination('/novel/test/chapter/2')).toBe('/novel/test/chapter/2'));
  it('rejects unsafe redirects', () => {
    for (const path of ['//example.com', '/\\example.com', 'https://example.com', '/auth']) expect(authDestination(path)).toBe('/');
  });
});
describe('sign-in transport', () => {
  it('uses the managed broker on Lovable hosts', () => {
    expect(isLovableManagedHost('id-preview--21c41240.lovable.app')).toBe(true);
    expect(isLovableManagedHost('lovable.dev')).toBe(true);
  });
  it('uses the auth backend directly on a mirrored domain', () => {
    expect(isLovableManagedHost('site1.webnovelmtl.xyz')).toBe(false);
    expect(isLovableManagedHost('localhost')).toBe(false);
    expect(isLovableManagedHost('lovable.app.example.com')).toBe(false);
  });
});

describe('profile editing', () => {
  it('normalizes a name and empty avatar', () => expect(validateProfile(' Reader ', '')).toEqual({ display_name: 'Reader', avatar_url: null }));
  it('rejects blank names', () => expect(() => validateProfile(' ', '')).toThrow());
  it('rejects unsafe avatar URLs', () => expect(() => validateProfile('Reader', 'javascript:alert(1)')).toThrow());
  it('requires the current password', () => expect(() => validatePassword('', 'newsecret', 'newsecret')).toThrow());
  it('requires matching passwords', () => expect(() => validatePassword('oldsecret', 'newsecret', 'different')).toThrow());
});