import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEFAULT_SITE_THEME, SITE_THEMES, SITE_THEME_KEY, isLightTheme, parseSiteTheme, type SiteTheme } from '@/lib/site-theme';

const ThemeContext = createContext({ theme: DEFAULT_SITE_THEME, setTheme: (_value: SiteTheme) => {} });
export function SiteThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<SiteTheme>(DEFAULT_SITE_THEME);
  useEffect(() => {
    try { setTheme(parseSiteTheme(localStorage.getItem(SITE_THEME_KEY))); } catch { /* Storage unavailable. */ }
    const sync = (event: StorageEvent) => { if (event.key === SITE_THEME_KEY) setTheme(parseSiteTheme(event.newValue)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    document.documentElement.dataset['theme'] = theme;
    document.documentElement.classList.toggle('dark', !isLightTheme(theme));
  }, [theme]);
  function chooseTheme(value: SiteTheme) {
    setTheme(value);
    try { localStorage.setItem(SITE_THEME_KEY, value); } catch { /* Storage unavailable. */ }
  }
  return <ThemeContext.Provider value={{ theme, setTheme: chooseTheme }}>{children}</ThemeContext.Provider>;
}
export function ThemePicker() {
  const { theme, setTheme } = useContext(ThemeContext);
  return <Popover>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label="Choose theme" title="Choose theme"><Palette className="size-4" /></Button></PopoverTrigger>
    <PopoverContent align="end" className="w-64 space-y-3">
      <p className="text-sm font-medium">Theme</p>
      <Select value={theme} onValueChange={value => setTheme(parseSiteTheme(value))}>
        <SelectTrigger aria-label="Theme"><SelectValue /></SelectTrigger>
        <SelectContent>{SITE_THEMES.map(value => <SelectItem key={value} value={value}><span className="capitalize">{value.replaceAll('-', ' ')}</span></SelectItem>)}</SelectContent>
      </Select>
    </PopoverContent>
  </Popover>;
}