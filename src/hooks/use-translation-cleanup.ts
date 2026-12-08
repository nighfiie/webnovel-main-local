import { useEffect, useState } from "react";
import { DEFAULT_TRANSLATION_CLEANUP, type TranslationCleanup } from "@/lib/translation-job";

export function useTranslationCleanup(slug: string) {
  const [cleanup, setCleanup] = useState<TranslationCleanup>(DEFAULT_TRANSLATION_CLEANUP);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  useEffect(() => {
    let next = DEFAULT_TRANSLATION_CLEANUP;
    try {
      const raw = localStorage.getItem(`readnovel_translation_cleanup:${slug}`);
      const saved = raw ? JSON.parse(raw) as Partial<TranslationCleanup> : null;
      if (saved && typeof saved.exclusions === "string" && (saved.exclusionMode === "lines" || saved.exclusionMode === "phrases")) next = { exclusions: saved.exclusions, exclusionMode: saved.exclusionMode };
    } catch { /* unavailable storage uses defaults */ }
    setCleanup(next);
    setLoadedSlug(slug);
  }, [slug]);
  useEffect(() => {
    if (loadedSlug !== slug) return;
    try { localStorage.setItem(`readnovel_translation_cleanup:${slug}`, JSON.stringify(cleanup)); } catch { /* session-only settings */ }
  }, [cleanup, loadedSlug, slug]);
  return { cleanup, setCleanup };
}