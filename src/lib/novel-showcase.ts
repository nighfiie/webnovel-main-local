export function selectShowcaseNovels<T extends { id: string; created_at: string }>(novels: T[]): T[] {
  return [...novels]
    .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0) || a.id.localeCompare(b.id))
    .slice(0, 5);
}