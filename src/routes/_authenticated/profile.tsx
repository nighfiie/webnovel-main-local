import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { BookOpen, Bookmark, Save, KeyRound, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CatalogShell, CatalogError } from '@/components/catalog/CatalogShell';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { profileOptions } from '@/lib/profile-query';
import { validateProfile, validatePassword } from '@/lib/account-validation';
import { supabase } from '@/integrations/supabase/client';

const readingOptions = (userId: string) => queryOptions({
  queryKey: ['profile-reading', userId],
  queryFn: async () => {
    const [bookmarks, progress] = await Promise.all([
      supabase.from('bookmarks').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      supabase.from('reading_progress').select('chapter_number, novels(title, slug)', { count: 'exact' }).eq('user_id', userId).order('updated_at', { ascending: false }).limit(5),
    ]);
    if (bookmarks.error) throw bookmarks.error;
    if (progress.error) throw progress.error;
    return { bookmarks: bookmarks.count ?? 0, reading: progress.count ?? 0, recent: progress.data ?? [] };
  },
});

export const Route = createFileRoute('/_authenticated/profile')({
  head: () => ({ meta: [
    { title: 'Profile Settings — ReadNovel' },
    { name: 'description', content: 'Manage your ReadNovel profile, avatar, and account security.' },
    { property: 'og:title', content: 'Profile Settings — ReadNovel' },
    { property: 'og:description', content: 'Manage your ReadNovel profile, avatar, and account security.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(profileOptions(context.user.id)), context.queryClient.ensureQueryData(readingOptions(context.user.id))]); },
  errorComponent: CatalogError,
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileOptions(user.id));
  const { data: reading } = useSuspenseQuery(readingOptions(user.id));
  return <CatalogShell><div className="mx-auto max-w-3xl">
    <h1 className="text-3xl font-semibold">Profile Settings</h1>
    <p className="mt-2 text-sm text-muted-foreground break-all">{user.email}</p>
    <p className="mt-1 text-xs text-muted-foreground">Joined {new Date(profile?.created_at ?? user.created_at).toLocaleDateString()}</p>
    <ProfileForm key={user.id} userId={user.id} name={profile?.display_name ?? 'Reader'} avatar={profile?.avatar_url ?? ''} />
    <PasswordForm email={user.email ?? ''} hasPassword={Boolean(user.identities?.some(i => i.provider === 'email'))} />
    <section className="mt-8 border-t border-border py-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Your reading</h2><Button asChild variant="outline" size="sm"><Link to="/library"><BookOpen />My Library</Link></Button></div>
      <div className="my-4 flex flex-wrap gap-6 text-sm"><span className="flex gap-2 items-center"><Bookmark className="size-4 text-primary" />{reading.bookmarks} bookmarks</span><span>{reading.reading} novels started</span></div>
      {reading.recent.length ? <div className="divide-y divide-border">{reading.recent.map((p, i) => p.novels && <Link key={i} to="/novel/$slug/chapter/$number" params={{ slug: p.novels.slug, number: String(p.chapter_number) }} className="flex items-center justify-between gap-4 py-3 text-sm hover:text-primary"><span className="min-w-0 truncate">{p.novels.title}</span><span className="shrink-0 text-muted-foreground">Chapter {p.chapter_number}</span></Link>)}</div> : <p className="text-sm text-muted-foreground">No reading history yet.</p>}
    </section>
  </div></CatalogShell>;
}

function ProfileForm({ userId, name, avatar }: { userId: string; name: string; avatar: string }) {
  const [displayName, setDisplayName] = useState(name);
  const [avatarUrl, setAvatarUrl] = useState(avatar);
  const [saved, setSaved] = useState({ name, avatar });
  const qc = useQueryClient();
  let validation = '';
  try { validateProfile(displayName, avatarUrl); } catch (err) { validation = err instanceof Error ? err.message : 'Invalid profile'; }
  const save = useMutation({ mutationFn: async () => {
    const values = validateProfile(displayName, avatarUrl);
    const { data, error } = await supabase.from('profiles').upsert({ id: userId, ...values, updated_at: new Date().toISOString() }).select('display_name, avatar_url').single();
    if (error) throw error;
    return data;
  }, onSuccess: async data => {
    setSaved({ name: data.display_name, avatar: data.avatar_url ?? '' });
    setDisplayName(data.display_name); setAvatarUrl(data.avatar_url ?? '');
    await Promise.all([qc.invalidateQueries({ queryKey: ['profile', userId] }), qc.invalidateQueries({ queryKey: ['reviews'] }), qc.invalidateQueries({ queryKey: ['comments'] })]);
    toast.success('Profile saved');
  }, onError: err => toast.error(err.message) });
  return <form className="mt-8 border-t border-border py-6 space-y-5" onSubmit={e => { e.preventDefault(); save.mutate(); }}>
    <h2 className="text-xl font-semibold">Public profile</h2>
    <Avatar className="size-20"><AvatarImage src={!validation && avatarUrl ? avatarUrl : undefined} alt="Avatar preview" referrerPolicy="no-referrer" /><AvatarFallback className="text-2xl">{displayName.slice(0, 1).toUpperCase() || 'R'}</AvatarFallback></Avatar>
    <div><Label htmlFor="display-name">Display name</Label><Input id="display-name" autoComplete="nickname" className="mt-2" value={displayName} maxLength={60} onChange={e => setDisplayName(e.target.value)} disabled={save.isPending} required /></div>
    <div><Label htmlFor="avatar-url">Avatar URL</Label><div className="mt-2 flex gap-2"><Input id="avatar-url" type="url" placeholder="https://…" value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} disabled={save.isPending} /><Button type="button" variant="outline" size="icon" aria-label="Remove avatar" title="Remove avatar" disabled={!avatarUrl || save.isPending} onClick={() => setAvatarUrl('')}><Trash2 /></Button></div></div>
    {validation && <p role="alert" className="text-sm text-destructive">{validation}</p>}
    <Button type="submit" disabled={Boolean(validation) || save.isPending || (displayName === saved.name && avatarUrl === saved.avatar)}><Save />{save.isPending ? 'Saving…' : 'Save profile'}</Button>
  </form>;
}

function PasswordForm({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [current, setCurrent] = useState(''); const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const change = useMutation({ mutationFn: async () => {
    if (!hasPassword) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw error; return;
    }
    validatePassword(current, password, confirmation);
    const { error } = await supabase.auth.updateUser({ password, current_password: current });
    if (error) throw error;
  }, onSuccess: () => { setCurrent(''); setPassword(''); setConfirmation(''); toast.success(hasPassword ? 'Password updated' : 'Check your email for a password setup link'); }, onError: err => toast.error(err.message) });
  return <form className="border-t border-border py-6 space-y-4" onSubmit={e => { e.preventDefault(); change.mutate(); }}><h2 className="text-xl font-semibold">Account security</h2>
    {hasPassword && <>{([['current-password', 'Current password', current, setCurrent], ['new-password', 'New password', password, setPassword], ['confirm-password', 'Confirm new password', confirmation, setConfirmation]] as const).map(([id, label, value, setter]) => <div key={id}><Label htmlFor={id}>{label}</Label><Input id={id} className="mt-2" type="password" autoComplete={id === 'current-password' ? 'current-password' : 'new-password'} value={value} onChange={e => setter(e.target.value)} disabled={change.isPending} required minLength={id === 'current-password' ? 1 : 6} /></div>)}</>}
    <Button type="submit" variant="outline" disabled={change.isPending || !email}><KeyRound />{change.isPending ? 'Please wait…' : hasPassword ? 'Update password' : 'Send password setup link'}</Button>
  </form>;
}