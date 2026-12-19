/** Indian currency, rounded down so the UI never promises more than the rules engine does. */
export const fmtINR = (n) => {
  if (n == null || Number.isNaN(Number(n))) return "–";
  n = Number(n);
  if (n >= 1e7) return `₹${Math.floor(n / 1e5) / 100} Cr`;
  if (n >= 1e5) return `₹${Math.floor(n / 1e3) / 100} L`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
};

export const calcEmi = (principal, rate, years) => {
  const n = Math.max(1, Math.round(years * 12)), r = rate / 1200;
  return r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
};

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (t) => t * t * (3 - 2 * t);
export const prefersReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
