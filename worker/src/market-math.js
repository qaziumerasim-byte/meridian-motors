import { number } from './validate.js';

export function median(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function cleanComparables(rows) {
  return (Array.isArray(rows) ? rows.slice(0, 10) : [])
    .map((row) => ({
      price: number(row && row.price, 1, 1000000000),
      year: number(row && row.year, 1980, 2100),
      mileage: number(row && row.mileage, 0, 2000000),
      source: String(row && row.source || '').slice(0, 80)
    }))
    .filter((row) => row.price);
}

export function compareStats(asking, comparables) {
  const comps = cleanComparables(comparables);
  const prices = comps.map((row) => row.price);
  if (!asking || prices.length < 3) return { comps, count: prices.length, sufficient: false };
  const med = median(prices);
  const sorted = prices.slice().sort((a, b) => a - b);
  const count = prices.length;
  return {
    comps,
    count,
    sufficient: true,
    median: med,
    min: sorted[0],
    max: sorted[count - 1],
    q1: median(sorted.slice(0, Math.ceil(count / 2))),
    q3: median(sorted.slice(Math.floor(count / 2))),
    spreadPct: med > 0 ? ((sorted[count - 1] - sorted[0]) / med) * 100 : 0,
    positionPct: med > 0 ? ((asking - med) / med) * 100 : 0
  };
}
