import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const profileOptions = (userId: string) => queryOptions({
  queryKey: ['profile', userId],
  queryFn: async () => {
    const { data, error } = await supabase.from('profiles').select('display_name, avatar_url, created_at').eq('id', userId).maybeSingle();
    if (error) throw error;
    return data;
  },
});