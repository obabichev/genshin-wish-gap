/** P[X >= k] for X ~ Poisson(lambda), accurate for tiny tails. */
export function poissonTail(lambda: number, k: number): number {
  if (k <= 0) return 1;
  if (lambda <= 0) return 0;
  // Sum the tail directly in log space: no cancellation for tiny tails.
  const upper = Math.max(k, Math.ceil(lambda + 12 * Math.sqrt(lambda) + 30));
  let logPmf = -lambda + k * Math.log(lambda) - logFactorial(k);
  let sum = 0;
  for (let i = k; i <= upper; i++) {
    sum += Math.exp(logPmf);
    logPmf += Math.log(lambda) - Math.log(i + 1);
  }
  return Math.min(1, sum);
}

function logFactorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}
