/* Market Intelligence maths. Only the comparables the user provides. */

import { nonNegative, num } from './format.js';

export function cleanComparables(rows = []) {
  return rows
    .map((row) => ({
      price: nonNegative(row.price),
      year: row.year === '' ? null : num(row.year),
      mileage: row.mileage === '' ? null : num(row.mileage),
      source: String(row.source || '').slice(0, 80)
    }))
    .filter((row) => row.price > 0);
}

export function median(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function analyzeMarket(input = {}) {
  const asking = nonNegative(input.asking);
  const comps = cleanComparables(input.comparables);
  const prices = comps.map((c) => c.price);
  const count = prices.length;

  if (!asking) {
    return {
      status: 'insufficient',
      count,
      asking,
      reason: 'Enter the asking price to compare it with your comparables.'
    };
  }

  if (count < 3) {
    return {
      status: 'insufficient',
      count,
      asking,
      reason: 'At least three comparables are needed before QUA will describe a range.',
      comps
    };
  }

  const med = median(prices);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const mean = prices.reduce((sum, p) => sum + p, 0) / count;
  const spreadPct = med > 0 ? ((max - min) / med) * 100 : 0;
  const positionPct = med > 0 ? ((asking - med) / med) * 100 : 0;

  let status = 'fair';
  let label = 'In line with your comparables';
  if (positionPct > 8) { status = 'high'; label = 'Above your comparable range'; }
  else if (positionPct < -8) { status = 'low'; label = 'Below your comparable range'; }

  let confidence = 'medium';
  if (count >= 6) confidence = 'high';
  else if (count === 3) confidence = 'low';

  const sorted = prices.slice().sort((a, b) => a - b);
  const q1 = median(sorted.slice(0, Math.ceil(count / 2)));
  const q3 = median(sorted.slice(Math.floor(count / 2)));

  return {
    status, label, count, asking,
    median: med, mean, min, max, q1, q3,
    spreadPct, positionPct, confidence,
    comps,
    note: count < 6
      ? 'This range is based on a small sample you entered. Add more genuine comparables before treating it as a market view.'
      : 'This range is based only on the comparables you entered. It is not a live market index.'
  };
}

export function marketFlags(result) {
  if (!result || result.status === 'insufficient') return [];
  const flags = [];
  if (result.status === 'high') {
    flags.push({
      tone: 'warn',
      text: 'The asking price is ' + result.positionPct.toFixed(0) + '% above the median of your comparables. Ask what justifies the difference, or negotiate.'
    });
  }
  if (result.status === 'low') {
    flags.push({
      tone: 'bad',
      text: 'The asking price is ' + Math.abs(result.positionPct).toFixed(0) + '% below the median of your comparables. A price this far below the others deserves extra document and inspection checks.'
    });
  }
  if (result.spreadPct > 35) {
    flags.push({
      tone: 'warn',
      text: 'Your comparables are widely spread (' + result.spreadPct.toFixed(0) + '% from lowest to highest). Match year, mileage and variant before drawing a conclusion.'
    });
  }
  if (result.count < 5) {
    flags.push({
      tone: 'warn',
      text: 'Small sample. Three or four cars can be a starting point, not a market.'
    });
  }
  return flags;
}
