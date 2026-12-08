import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TranslationCleanup } from "@/lib/translation-job";

export function TranslationCleanupFields({ value, onChange, disabled = false }: { value: TranslationCleanup; onChange: (value: TranslationCleanup) => void; disabled?: boolean }) {
  return <div className="space-y-2">
    <Label htmlFor="translation-exclusion-mode">Exclude from chapter text</Label>
    <Select value={value.exclusionMode} disabled={disabled} onValueChange={mode => onChange({ ...value, exclusionMode: mode === "phrases" ? "phrases" : "lines" })}>
      <SelectTrigger id="translation-exclusion-mode"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="lines">Remove whole lines containing a phrase</SelectItem><SelectItem value="phrases">Remove matching words / phrases only</SelectItem></SelectContent>
    </Select>
    <Label htmlFor="translation-exclusions">Excluded phrases (one per line)</Label>
    <Textarea id="translation-exclusions" value={value.exclusions} onChange={e => onChange({ ...value, exclusions: e.target.value })} disabled={disabled} rows={3} placeholder={"Read more at\nVisit our website"} />
  </div>;
}