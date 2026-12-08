import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Bookmark, BookmarkCheck, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { useReaderLibrary } from '@/hooks/use-reader-library';
import { CategoryDialog } from './CategoryDialog';
import { SUGGESTED_CATEGORIES } from '@/lib/bookmark-categories';

export function BookmarkButton({ novelId }: { novelId: string }) {
  const library = useReaderLibrary();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = library.data?.bookmarks.find(b => b.novel_id === novelId);
  const categories = library.data?.categories ?? [];
  const label = saved ? categories.find(c => c.id === saved.category_id)?.name ?? 'Reading' : 'Add to Library';
  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    try { await action(); } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not update bookmark.'); }
    finally { setBusy(false); }
  }
  if (!library.user) return <Button asChild variant="outline"><Link to="/auth" search={{ redirect: typeof window !== 'undefined' ? window.location.pathname : '/' }}><Bookmark className="h-4 w-4" />Sign in to bookmark</Link></Button>;
  return <>
    <div className="inline-flex min-w-0 max-w-full">
      <Button variant="outline" className="min-w-0 rounded-r-none" disabled={busy || library.isPending || library.isError} onClick={() => void act(() => saved ? library.removeBookmark(novelId) : library.saveBookmark(novelId, null))} title={saved ? 'Remove from library' : 'Add to library'}>
        {saved ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}<span className="max-w-40 truncate">{label}</span>
      </Button>
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="shrink-0 rounded-l-none border-l-0" aria-label="Choose bookmark category" disabled={busy || library.isPending || library.isError}><ChevronDown className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-w-72"><DropdownMenuLabel>Bookmark category</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => void act(() => library.saveBookmark(novelId, null))}>Reading</DropdownMenuItem>
          {categories.map(c => <DropdownMenuItem key={c.id} onSelect={() => void act(() => library.saveBookmark(novelId, c.id))}><span className="truncate">{c.name}</span></DropdownMenuItem>)}
          {SUGGESTED_CATEGORIES.filter(name => !categories.some(c => c.name.toLowerCase() === name.toLowerCase())).map(name => <DropdownMenuItem key={name} onSelect={() => void act(async () => { const id = await library.createCategory(name); await library.saveBookmark(novelId, id); })}>{name}</DropdownMenuItem>)}
          <DropdownMenuSeparator /><DropdownMenuItem onSelect={() => setDialog(true)}><Plus className="h-4 w-4" />New category</DropdownMenuItem>
          {saved && <DropdownMenuItem onSelect={() => void act(() => library.removeBookmark(novelId))}><Trash2 className="h-4 w-4" />Remove from library</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    {library.isError && <Button variant="ghost" size="sm" onClick={() => void library.refetch()}>Retry library</Button>}
    {dialog && <CategoryDialog open onOpenChange={setDialog} onSave={async name => { const id = await library.createCategory(name); await library.saveBookmark(novelId, id); }} />}
  </>;
}
