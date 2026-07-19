import { isWithinTimeWindow } from './time-window.util';

describe('isWithinTimeWindow', () => {
  it('returns true when current is within normal hours', () => {
    expect(isWithinTimeWindow('10:00', '08:00', '18:00', 0)).toBe(true);
  });

  it('returns false when current is before opening', () => {
    expect(isWithinTimeWindow('07:00', '08:00', '18:00', 0)).toBe(false);
  });

  it('returns false when current is after closing', () => {
    expect(isWithinTimeWindow('19:00', '08:00', '18:00', 0)).toBe(false);
  });

  it('respects tolerance minutes at opening', () => {
    expect(isWithinTimeWindow('07:45', '08:00', '18:00', 15)).toBe(true);
  });

  it('respects tolerance minutes at closing', () => {
    expect(isWithinTimeWindow('18:10', '08:00', '18:00', 15)).toBe(true);
  });

  it('handles midnight crossover (end <= start)', () => {
    // Shift 22:00 - 06:00, current is 23:00
    expect(isWithinTimeWindow('23:00', '22:00', '06:00', 0)).toBe(true);
  });

  it('handles midnight crossover - early morning', () => {
    // Shift 22:00 - 06:00, current is 05:00
    expect(isWithinTimeWindow('05:00', '22:00', '06:00', 0)).toBe(true);
  });

  it('handles midnight crossover - outside window', () => {
    // Shift 22:00 - 06:00, current is 14:00
    expect(isWithinTimeWindow('14:00', '22:00', '06:00', 0)).toBe(false);
  });

  it('handles midnight crossover with tolerance', () => {
    // Shift 22:00 - 06:00 with 30min tolerance, current is 21:35
    expect(isWithinTimeWindow('21:35', '22:00', '06:00', 30)).toBe(true);
  });
});
