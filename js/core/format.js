/* Shared number, money and formatting helpers. */

export function num(value) {
  if (value === '' || value === null || typeof value === 'undefined') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function nonNegative(value) {
  const n = num(value);
  return n === null ? 0 : Math.max(0, n);
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function money(value) {
  const n = num(value);
  if (n === null) return '—';
  return 'Rs ' + Math.round(n).toLocaleString('en-US');
}

export function moneyShort(value) {
  const n = num(value);
  if (n === null) return '—';
  if (n >= 10000000) return 'Rs ' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' crore';
  if (n >= 100000) return 'Rs ' + (n / 100000).toFixed(2).replace(/\.?0+$/, '') + ' lakh';
  return 'Rs ' + Math.round(n).toLocaleString('en-US');
}

export function pct(value, digits = 0) {
  const n = num(value);
  if (n === null) return '—';
  return n.toFixed(digits) + '%';
}

export function km(value) {
  const n = num(value);
  if (n === null) return '—';
  return Math.round(n).toLocaleString('en-US') + ' km';
}

export function uid(prefix = 'id') {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

export function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function dateLabel(value) {
  if (!value) return '';
  const normalized = typeof value === 'string' && !/[Tt ]/.test(value) ? value + 'T00:00:00' : value;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function titleCase(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return '';
  if (!/^[a-z0-9\s-]+$/.test(text)) return text;
  return text.replace(/(^|[\s-])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase());
}

export function splitParagraphs(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}
