import { useQuery } from '@tanstack/react-query';
import { DEFAULT_SITE_SETTINGS, siteSettingsOptions } from '@/lib/site-settings';

/** Site branding; falls back to defaults while loading so SSR and first paint stay stable. */
export function useSiteSettings() {
  const { data } = useQuery(siteSettingsOptions);
  return data ?? DEFAULT_SITE_SETTINGS;
}
