import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CategoryDialog({ open, onOpenChange, initialName = '', onSave, onDelete }: {
  open: boolean; onOpenChange: (open: boolean) => void; initialName?: string;
  onSave: (name: string) => Promise<unknown>; onDelete?: () => Promise<unknown>;
}) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    try { await action(); onOpenChange(false); } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not save category.'); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
    <DialogTitle>{initialName ? 'Edit category' : 'New category'}</DialogTitle>
    <DialogDescription>{confirm ? 'Delete this category? Its bookmarks will move to Reading.' : 'Name your bookmark category.'}</DialogDescription>
    {confirm ? <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => { if (onDelete) void act(onDelete); }}>Delete category</Button></div> :
    <form onSubmit={e => { e.preventDefault(); void act(() => onSave(name)); }} className="space-y-4">
      <label className="block text-sm">Category name<Input autoFocus value={name} maxLength={60} onChange={e => setName(e.target.value)} className="mt-2" /></label>
      <div className="flex justify-between gap-2">{onDelete ? <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />Delete</Button> : <span />}
      <Button type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : 'Save category'}</Button></div>
    </form>}
  </DialogContent></Dialog>;
}
