import { describe, it, expect } from 'vitest';
import { categoryName, readingPosition } from '@/lib/bookmark-categories';
describe('bookmark categories', () => {
  it.each(['Finished', 'Dropped', 'Plan to Read'])('supports %s', name => expect(categoryName(name)).toBe(name));
  it('supports custom names', () => expect(categoryName('  My   Favorites ')).toBe('My Favorites'));
  it('rejects duplicates without case sensitivity', () => expect(() => categoryName('finished', ['Finished'])).toThrow());
  it('allows renaming a category without changing its name', () => expect(categoryName('Finished', ['Finished'], 'Finished')).toBe('Finished'));
  it('rejects empty and oversized names', () => { expect(() => categoryName(' ')).toThrow(); expect(() => categoryName('a'.repeat(61))).toThrow(); });
  it('measures progress by chapter position, not chapter numbers', () => expect(readingPosition([1, 5, 10, 20], 5)).toEqual({ available: true, percent: 50 }));
  it('does not resume a removed chapter', () => expect(readingPosition([1, 5], 3)).toEqual({ available: false, percent: 0 }));
});
