const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const isWithinTimeWindow = (current: string, start: string, end: string, tolerance: number): boolean => {
  const curr = toMinutes(current);
  const s = toMinutes(start) - tolerance;
  let e = toMinutes(end) + tolerance;

  if (e <= s) {
    return (curr >= s && curr <= 1440 + e) || (curr >= 0 && curr <= e);
  }

  return curr >= s && curr <= e;
};
