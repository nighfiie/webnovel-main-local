export const SUGGESTED_CATEGORIES = ['Plan to Read', 'Finished', 'On Hold', 'Dropped'];
export function categoryName(value: string, existing: string[] = [], previous?: string): string {
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 60) throw new Error('Use a category name between 1 and 60 characters.');
  if (name.toLowerCase() === 'reading' || name.toLowerCase() === 'all') throw new Error('That name is reserved.');
  if (existing.some(n => n.toLowerCase() === name.toLowerCase() && n !== previous)) throw new Error('You already have a category with that name.');
  return name;
}
export function readingPosition(numbers: number[], last: number) {
  const index = numbers.indexOf(last);
  return { available: index >= 0, percent: index < 0 || !numbers.length ? 0 : Math.round((index + 1) / numbers.length * 100) };
}
