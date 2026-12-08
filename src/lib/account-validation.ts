const LOVABLE_MANAGED_HOSTS = [
  'lovable.app',
  'lovableproject.com',
  'lovableproject-dev.com',
  'lovable.dev',
  'gptengineer.app',
  'gptengineer.run',
  'gpt-eng.com',
];

// Lovable's hosting serves the managed OAuth broker at /~oauth/initiate. Anywhere
// else (a Vercel mirror, a custom domain) that route does not exist, so sign-in
// must go straight to the auth backend instead.
export function isLovableManagedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return LOVABLE_MANAGED_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function authDestination(value: unknown, isAdmin = false): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\s\u0000-\u001f]/.test(value)) return '/';
  const path = value.split(/[?#]/)[0] ?? '/';
  if (path === '/auth' || path === '/reset-password' || (!isAdmin && /^\/admin(?:\/|$)/.test(path))) return '/';
  return value;
}

export function validateProfile(displayName: string, avatarUrl: string) {
  const display_name = displayName.trim();
  if (!display_name || display_name.length > 60) throw new Error('Display name must be between 1 and 60 characters.');
  const avatar_url = avatarUrl.trim() || null;
  if (avatar_url) {
    let url: URL;
    try { url = new URL(avatar_url); } catch { throw new Error('Enter a valid HTTPS avatar URL.'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Enter a valid HTTPS avatar URL.');
  }
  return { display_name, avatar_url };
}

export function validatePassword(current: string, password: string, confirmation: string) {
  if (!current) throw new Error('Enter your current password.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (password !== confirmation) throw new Error('New passwords do not match.');
  if (password === current) throw new Error('Choose a different new password.');
}