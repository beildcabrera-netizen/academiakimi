export interface DiscountResult {
  amount: number;
  percentage: number;
  reason: string;
}

export interface DiscountStrategy {
  calculate(enrollmentDate: Date, baseAmount: number): DiscountResult;
}

export class AntiquityDiscountStrategy implements DiscountStrategy {
  calculate(enrollmentDate: Date, baseAmount: number): DiscountResult {
    const now = new Date();
    const months = (now.getFullYear() - enrollmentDate.getFullYear()) * 12 + now.getMonth() - enrollmentDate.getMonth();

    if (months >= 12) {
      return { amount: baseAmount * 0.15, percentage: 15, reason: `Antigüedad ${months} meses (-15%)` };
    }
    if (months >= 6) {
      return { amount: baseAmount * 0.10, percentage: 10, reason: `Antigüedad ${months} meses (-10%)` };
    }
    if (months >= 3) {
      return { amount: baseAmount * 0.05, percentage: 5, reason: `Antigüedad ${months} meses (-5%)` };
    }
    return { amount: 0, percentage: 0, reason: '' };
  }
}

export class DiscountContext {
  private strategies: DiscountStrategy[] = [];

  addStrategy(strategy: DiscountStrategy) {
    this.strategies.push(strategy);
  }

  applyAll(enrollmentDate: Date, baseAmount: number): DiscountResult {
    let totalDiscount = 0;
    const reasons: string[] = [];

    for (const strategy of this.strategies) {
      const result = strategy.calculate(enrollmentDate, baseAmount);
      totalDiscount += result.amount;
      if (result.reason) reasons.push(result.reason);
    }

    return {
      amount: Math.min(totalDiscount, baseAmount),
      percentage: Math.round((totalDiscount / baseAmount) * 100),
      reason: reasons.join(' + '),
    };
  }
}
