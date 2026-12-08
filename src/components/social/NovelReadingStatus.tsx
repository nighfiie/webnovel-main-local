import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReaderLibrary } from '@/hooks/use-reader-library';
import { PROGRESS_KEY, type ProgressEntry } from '@/lib/catalog';
import { readingPosition } from '@/lib/bookmark-categories';

export function NovelReadingStatus({ novelId, slug, numbers, loading }: { novelId: string; slug: string; numbers: number[]; loading: boolean }) {
  const library = useReaderLibrary();
  const [guest, setGuest] = useState<ProgressEntry | null>(null);
  useEffect(() => { try { const data: unknown = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]'); if (Array.isArray(data)) setGuest(data.find(p => p?.slug === slug && Number.isFinite(p.chapter)) ?? null); } catch { /* optional guest history */ } }, [slug]);
  const p = library.data?.progress.find(p => p.novel_id === novelId);
  const chapter = library.user ? p?.chapter_number : guest?.chapter;
  const date = p?.updated_at ?? (guest ? new Date(guest.at).toISOString() : null);
  if (library.user && library.isPending) return <p className="text-sm text-muted-foreground">Loading reading status…</p>;
  if (library.user && library.isError) return <div className="text-sm">Reading status unavailable.<Button variant="ghost" onClick={() => void library.refetch()}>Retry</Button></div>;
  if (chapter == null) return <p className="text-sm text-muted-foreground">Not started</p>;
  const position = readingPosition(numbers, chapter);
  return <div className="space-y-2 border-l-2 border-primary pl-3">
    <p className="text-sm font-medium">Last read: Chapter {chapter}{!loading && position.available ? ` · ${position.percent}% of available chapters` : ''}</p>
    {date && <p className="text-xs text-muted-foreground">Last opened {new Date(date).toLocaleDateString()}</p>}
    {position.available ? <Button asChild><Link to="/novel/$slug/chapter/$number" params={{ slug, number: String(chapter) }}><BookOpen className="h-4 w-4" />Continue Reading (Ch. {chapter})</Link></Button> : !loading && <p className="text-xs text-muted-foreground">Your last-read chapter is no longer available.</p>}
  </div>;
}
