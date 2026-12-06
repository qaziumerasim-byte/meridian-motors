/* Versioned local-first storage helpers. No data leaves the browser. */

export const KEYS = {
  theme: 'qua_theme',
  saved: 'qua_saved_searches',
  compare: 'qua_compare',
  checklist: 'qua_checklist',
  garage: 'qua_garage_v2',
  plan: 'qua_plan_v2'
};

export function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

export function removeKey(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    /* private mode */
  }
}

export function downloadJSON(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseExport(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Not a QUA export');
  return parsed;
}

export function normalizeSaved(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).filter((item) => item && typeof item === 'object' && !Array.isArray(item));
}

export function normalizeCompare(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 4).map((item) => (item && typeof item === 'object' && !Array.isArray(item) ? item : {}));
}

export function normalizeChecks(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  Object.keys(value).slice(0, 200).forEach((key) => {
    if (value[key] === true) out[String(key).slice(0, 80)] = true;
  });
  return out;
}
