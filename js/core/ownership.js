/* Ownership Lab maths. Pure functions, no DOM, no AI. */

import { clamp, nonNegative, num } from './format.js';

export function onRoadCosts(input = {}) {
  const price = nonNegative(input.price);
  const registration = nonNegative(input.registration);
  const insurance = nonNegative(input.insurance);
  const inspection = nonNegative(input.inspection);
  const repairs = nonNegative(input.repairs);
  const accessories = nonNegative(input.accessories);
  const extras = registration + insurance + inspection + repairs + accessories;
  const total = price + extras;

  const downPct = clamp(nonNegative(input.downPct), 0, 100);
  const down = (total * downPct) / 100;
  const financed = Math.max(total - down, 0);
  const rate = nonNegative(input.rate);
  const months = Math.round(nonNegative(input.months));

  let monthly = 0;
  if (financed > 0 && months > 0) {
    const r = rate / 1200;
    monthly = r > 0 ? (financed * r) / (1 - Math.pow(1 + r, -months)) : financed / months;
    if (!Number.isFinite(monthly)) monthly = 0;
  }
  const totalPaid = down + monthly * months;
  const markup = totalPaid > 0 ? Math.max(totalPaid - total, 0) : 0;

  return {
    price, registration, insurance, inspection, repairs, accessories,
    extras, total, downPct, down, financed, rate, months, monthly, totalPaid, markup
  };
}

export function runningCosts(input = {}) {
  const fuelPrice = nonNegative(input.fuelPrice);
  const kmPerMonth = nonNegative(input.kmPerMonth);
  const kmPerLitre = Math.max(nonNegative(input.kmPerLitre), 0.1);
  const maintenanceYear = nonNegative(input.maintenanceYear);
  const insuranceYear = nonNegative(input.insuranceYear);
  const otherYear = nonNegative(input.otherYear);

  const fuelMonthly = (kmPerMonth / kmPerLitre) * fuelPrice;
  const monthly = fuelMonthly + maintenanceYear / 12 + insuranceYear / 12 + otherYear / 12;
  const annual = monthly * 12 - (maintenanceYear + insuranceYear + otherYear) + (maintenanceYear + insuranceYear + otherYear);
  const annualRunning = fuelMonthly * 12 + maintenanceYear + insuranceYear + otherYear;

  return {
    fuelPrice, kmPerMonth, kmPerLitre, maintenanceYear, insuranceYear, otherYear,
    fuelMonthly, monthly, annual: annualRunning, annualRunning
  };
}

export function resaleValue(price, annualDepreciationPct, years) {
  const p = nonNegative(price);
  const rate = clamp(nonNegative(annualDepreciationPct), 0, 50) / 100;
  const y = clamp(nonNegative(years), 0, 30);
  return p * Math.pow(1 - rate, y);
}

export function totalCostOfOwnership(input = {}, years = 5) {
  const onRoad = onRoadCosts(input);
  const running = runningCosts(input);
  const y = clamp(nonNegative(years), 1, 20);
  const resale = resaleValue(onRoad.price, input.depreciationPct, y);
  const runningTotal = running.annualRunning * y;
  const total = onRoad.total + runningTotal - resale;
  return {
    years: y,
    onRoad,
    running,
    resale,
    runningTotal,
    depreciation: Math.max(onRoad.price - resale, 0),
    total: Math.max(total, 0),
    monthly: Math.max(total, 0) / (y * 12)
  };
}

export function affordability(input = {}) {
  const income = nonNegative(input.income);
  const obligations = nonNegative(input.obligations);
  const monthly = nonNegative(input.monthly);
  const disposable = Math.max(income - obligations, 0);
  const ratio = disposable > 0 ? monthly / disposable : monthly > 0 ? 1 : 0;

  let band = 'comfortable';
  let label = 'Comfortable';
  let tone = 'ok';
  if (ratio > 0.4) { band = 'risky'; label = 'High risk'; tone = 'bad'; }
  else if (ratio > 0.3) { band = 'stretched'; label = 'Stretched'; tone = 'warn'; }
  else if (ratio > 0.2) { band = 'manageable'; label = 'Manageable'; tone = 'gold'; }

  return {
    income, obligations, monthly, disposable, ratio, band, label, tone,
    sharePct: clamp(ratio * 100, 0, 100)
  };
}

export function planProgress(input = {}) {
  const target = nonNegative(input.target);
  const saved = nonNegative(input.saved);
  const monthly = nonNegative(input.monthly);
  const remaining = Math.max(target - saved, 0);
  const months = monthly > 0 ? Math.ceil(remaining / monthly) : null;
  const progressPct = target > 0 ? clamp((saved / target) * 100, 0, 100) : 0;
  return { target, saved, monthly, remaining, months, progressPct };
}

export function isPositive(value) {
  const n = num(value);
  return n !== null && n > 0;
}
