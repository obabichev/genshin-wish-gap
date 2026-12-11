import { describe, expect, it } from 'vitest';
import { poissonTail } from './poisson';

describe('poissonTail (P[X >= k])', () => {
  it('is 1 for k <= 0', () => {
    expect(poissonTail(0.3, 0)).toBe(1);
    expect(poissonTail(0, -2)).toBe(1);
  });

  it('is 0 for lambda = 0 and k >= 1', () => {
    expect(poissonTail(0, 1)).toBe(0);
  });

  it('is 1 - e^-lambda for k = 1', () => {
    expect(poissonTail(1, 1)).toBeCloseTo(1 - Math.exp(-1), 12);
  });

  it('keeps relative precision for tiny tails', () => {
    const lambda = 0.01;
    const expected = (Math.exp(-lambda) * lambda ** 7) / 5040; // dominant term
    expect(poissonTail(lambda, 7) / expected).toBeCloseTo(1, 2);
  });

  it('approaches 1 for a large lambda', () => {
    expect(poissonTail(50, 3)).toBeCloseTo(1, 12);
  });
});
