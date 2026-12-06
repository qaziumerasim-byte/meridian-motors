/* Personal Garage data. Local only; nothing is sent to a server. */

import { num, nonNegative, todayISO, uid } from './format.js';
import { planProgress } from './ownership.js';

export const STATUSES = ['Shortlist', 'Contacted', 'Inspected', 'Negotiating', 'Bought', 'Passed'];

const BLANK = {
  make: '', model: '', year: '', price: '', mileage: '', status: 'Shortlist',
  link: '', notes: '', inspections: []
};

export function blankCar() {
  return Object.assign({}, BLANK, { inspections: [] });
}

export function normalizeInspection(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    id: source.id || uid('insp'),
    date: source.date || todayISO(),
    note: String(source.note || '').slice(0, 500)
  };
}

function safeHttpUrl(value) {
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return raw.slice(0, 500);
    }
  } catch (error) {
    return '';
  }
  return '';
}

export function normalizeCar(raw = {}) {
  return {
    id: raw.id || uid('car'),
    make: String(raw.make || '').trim().slice(0, 60),
    model: String(raw.model || '').trim().slice(0, 60),
    year: raw.year === '' || raw.year == null ? '' : String(raw.year).slice(0, 4),
    price: raw.price === '' || raw.price == null ? '' : String(raw.price).slice(0, 14),
    mileage: raw.mileage === '' || raw.mileage == null ? '' : String(raw.mileage).slice(0, 12),
    status: STATUSES.indexOf(raw.status) === -1 ? 'Shortlist' : raw.status,
    link: safeHttpUrl(raw.link),
    notes: String(raw.notes || '').slice(0, 2000),
    inspections: Array.isArray(raw.inspections)
      ? raw.inspections.filter((item) => item && typeof item === 'object').map(normalizeInspection).slice(0, 30)
      : [],
    updatedAt: raw.updatedAt || new Date().toISOString()
  };
}

export function normalizeGarage(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 50).map(normalizeCar);
}

export function carTitle(car) {
  const name = [car.make, car.model].filter(Boolean).join(' ');
  return name || 'Unnamed car';
}

export function carNumeric(car) {
  return {
    year: num(car.year),
    price: nonNegative(car.price),
    mileage: nonNegative(car.mileage)
  };
}

export function planSummary(plan = {}) {
  return planProgress({
    target: plan.target,
    saved: plan.saved,
    monthly: plan.monthly
  });
}

export function statusIndex(status) {
  return Math.max(0, STATUSES.indexOf(status));
}
