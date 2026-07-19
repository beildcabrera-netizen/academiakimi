import { AntiquityDiscountStrategy, DiscountContext } from './discount.strategy';

describe('AntiquityDiscountStrategy', () => {
  const strategy = new AntiquityDiscountStrategy();

  it('returns 0 discount for less than 3 months', () => {
    const result = strategy.calculate(new Date(), 100);
    expect(result.amount).toBe(0);
    expect(result.percentage).toBe(0);
    expect(result.reason).toBe('');
  });

  it('returns 5% discount for 3-5 months', () => {
    const date = new Date();
    date.setMonth(date.getMonth() - 4);
    const result = strategy.calculate(date, 200);
    expect(result.amount).toBe(10);
    expect(result.percentage).toBe(5);
    expect(result.reason).toContain('(-5%)');
  });

  it('returns 10% discount for 6-11 months', () => {
    const date = new Date();
    date.setMonth(date.getMonth() - 8);
    const result = strategy.calculate(date, 200);
    expect(result.amount).toBe(20);
    expect(result.percentage).toBe(10);
  });

  it('returns 15% discount for 12+ months', () => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 2);
    const result = strategy.calculate(date, 200);
    expect(result.amount).toBe(30);
    expect(result.percentage).toBe(15);
  });
});

describe('DiscountContext', () => {
  it('aggregates multiple strategies', () => {
    const ctx = new DiscountContext();
    const twoYearAgo = new Date();
    twoYearAgo.setFullYear(twoYearAgo.getFullYear() - 2);
    ctx.addStrategy(new AntiquityDiscountStrategy());
    const result = ctx.applyAll(twoYearAgo, 200);
    expect(result.amount).toBeGreaterThan(0);
    expect(result.reason).toBeTruthy();
  });

  it('caps discount at base amount', () => {
    const ctx = new DiscountContext();
    for (let i = 0; i < 10; i++) ctx.addStrategy(new AntiquityDiscountStrategy());
    const tenYearAgo = new Date();
    tenYearAgo.setFullYear(tenYearAgo.getFullYear() - 10);
    const result = ctx.applyAll(tenYearAgo, 100);
    expect(result.amount).toBeLessThanOrEqual(100);
  });
});
