import { describe, expect, it } from 'vitest';
import { itemCountLabel } from './plural';
describe('itemCountLabel', () => {
  it('uses singular only for one', () => {
    expect(itemCountLabel(1)).toBe('1 item');
    expect(itemCountLabel(2)).toBe('2 items');
    expect(itemCountLabel(0)).toBe('0 items');
  });
});
