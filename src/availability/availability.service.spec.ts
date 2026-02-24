import { doRangesOverlap } from './availability.service';

describe('doRangesOverlap', () => {
  const base = new Date('2025-03-01T10:00:00.000Z');

  it('returns true when ranges overlap (no buffer)', () => {
    const startA = new Date(base.getTime());
    const endA = new Date(base.getTime() + 30 * 60 * 1000);
    const startB = new Date(base.getTime() + 15 * 60 * 1000);
    const endB = new Date(base.getTime() + 45 * 60 * 1000);
    expect(doRangesOverlap(startA, endA, startB, endB, 0)).toBe(true);
  });

  it('returns false when ranges do not touch (no buffer)', () => {
    const startA = new Date(base.getTime());
    const endA = new Date(base.getTime() + 30 * 60 * 1000);
    const startB = new Date(base.getTime() + 60 * 60 * 1000);
    const endB = new Date(base.getTime() + 90 * 60 * 1000);
    expect(doRangesOverlap(startA, endA, startB, endB, 0)).toBe(false);
  });

  it('returns true when buffer creates overlap', () => {
    const startA = new Date(base.getTime());
    const endA = new Date(base.getTime() + 30 * 60 * 1000);
    const startB = new Date(base.getTime() + 35 * 60 * 1000);
    const endB = new Date(base.getTime() + 65 * 60 * 1000);
    expect(doRangesOverlap(startA, endA, startB, endB, 0)).toBe(false);
    expect(doRangesOverlap(startA, endA, startB, endB, 10)).toBe(true);
  });

  it('returns false when B is entirely before A (no buffer)', () => {
    const startA = new Date(base.getTime() + 60 * 60 * 1000);
    const endA = new Date(base.getTime() + 90 * 60 * 1000);
    const startB = new Date(base.getTime());
    const endB = new Date(base.getTime() + 30 * 60 * 1000);
    expect(doRangesOverlap(startA, endA, startB, endB, 0)).toBe(false);
  });

  it('returns true when ranges are exactly adjacent with buffer', () => {
    const startA = new Date(base.getTime());
    const endA = new Date(base.getTime() + 30 * 60 * 1000);
    const startB = new Date(base.getTime() + 30 * 60 * 1000);
    const endB = new Date(base.getTime() + 60 * 60 * 1000);
    expect(doRangesOverlap(startA, endA, startB, endB, 0)).toBe(false);
    expect(doRangesOverlap(startA, endA, startB, endB, 5)).toBe(true);
  });
});
