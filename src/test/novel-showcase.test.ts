import { describe, expect, it } from 'vitest';
import { selectShowcaseNovels } from '@/lib/novel-showcase';

describe('homepage novel showcase', () => {
  const novels = Array.from({ length: 7 }, (_, i) => ({
    id: String(i + 1), created_at: `2026-11-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
    weekly_views: 1000 - i * 100,
  }));
  it('shows only five novels', () => {
    expect(selectShowcaseNovels(novels)).toHaveLength(5);
  });
  it('selects the newest novels first rather than traffic leaders', () => {
    expect(selectShowcaseNovels(novels).map(n => n.id)).toEqual(['7', '6', '5', '4', '3']);
    expect(novels.map(n => n.id)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
  it('handles catalogs with fewer than five novels or none', () => {
    expect(selectShowcaseNovels(novels.slice(0, 2)).map(n => n.id)).toEqual(['2', '1']);
    expect(selectShowcaseNovels([])).toEqual([]);
  });
});