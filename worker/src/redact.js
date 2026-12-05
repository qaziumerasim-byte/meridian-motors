/* Best-effort redaction before text leaves the Worker.
   Photos are never logged or stored; plate numbers and faces cannot be detected here,
   so the client warns users to blur them before upload. */

const RULES = [
  { re: /\b\d{5}[- ]?\d{7}[- ]?\d\b/g, replacement: '[CNIC]' },
  { re: /(?:\+92|0092|0)?3\d{2}[- ]?\d{7}\b/g, replacement: '[PHONE]' },
  { re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[EMAIL]' },
  { re: /\b(?:IBAN|PK\d{2}[A-Z0-9]{10,30})\b/gi, replacement: '[ACCOUNT]' }
];

export function redactText(value, maxLength = 6000) {
  let text = String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ')
    .trim();
  RULES.forEach((rule) => {
    text = text.replace(rule.re, rule.replacement);
  });
  return text.slice(0, maxLength);
}

export function redactDeep(value, depth = 0) {
  if (depth > 4) return '';
  if (typeof value === 'string') return redactText(value, 2000);
  if (typeof value === 'number' || typeof value === 'boolean' || value == null) return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redactDeep(item, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    Object.keys(value).slice(0, 30).forEach((key) => {
      out[key] = redactDeep(value[key], depth + 1);
    });
    return out;
  }
  return '';
}
