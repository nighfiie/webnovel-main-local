import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, LogOut, Shield, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { useSessionUser } from '@/hooks/use-session-user';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { profileOptions } from '@/lib/profile-query';
import { supabase } from '@/integrations/supabase/client';

export function AccountMenu() {
  const user = useSessionUser();
  const admin = useIsAdmin();
  const { data: profile } = useQuery({ ...profileOptions(user?.id ?? ''), enabled: Boolean(user) });
  const name = profile?.display_name || 'Reader';
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error(error.message); return; }
    await navigate({ to: '/auth', search: { redirect: '/' }, replace: true });
  }
  if (!user) return <Button asChild size="sm"><Link to="/auth" search={{ redirect: '/' }}>Sign in</Link></Button>;
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" aria-label="Account menu" className="gap-2">
    <Avatar className="size-6"><AvatarImage src={profile?.avatar_url ?? undefined} alt="" referrerPolicy="no-referrer" /><AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar><span className="hidden max-w-24 truncate sm:inline">{name}</span>
  </Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56">
    <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel><DropdownMenuSeparator />
    <DropdownMenuItem asChild><Link to="/profile"><UserRound />Profile Settings</Link></DropdownMenuItem>
    <DropdownMenuItem asChild><Link to="/library"><BookOpen />My Library</Link></DropdownMenuItem>
    {admin && <DropdownMenuItem asChild><Link to="/admin"><Shield />Admin Studio</Link></DropdownMenuItem>}
    <DropdownMenuSeparator /><DropdownMenuItem onSelect={() => { void signOut(); }}><LogOut />Sign out</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>;
}