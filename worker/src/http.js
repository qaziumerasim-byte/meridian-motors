import { ApiError } from './errors.js';

const NO_STORE = 'no-store, max-age=0';

export function corsHeaders(origin, allowedOrigins, requestOrigin) {
  const headers = { Vary: 'Origin' };
  if (!origin) return headers;
  const allowed = allowedOrigins.indexOf(origin) !== -1 || origin === requestOrigin;
  if (allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'content-type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

export function originAllowed(origin, allowedOrigins, requestOrigin) {
  if (!origin) return true;
  return allowedOrigins.indexOf(origin) !== -1 || origin === requestOrigin;
}

export function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': NO_STORE,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    }, headers || {})
  });
}

export async function readJson(request, maxBytes) {
  const contentType = String(request.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.indexOf('application/json') === -1) {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send a JSON body with Content-Type: application/json.');
  }
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new ApiError(413, 'BODY_TOO_LARGE', 'The request is larger than this endpoint accepts.');
  }
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    throw new ApiError(413, 'BODY_TOO_LARGE', 'The request is larger than this endpoint accepts.');
  }
  let text;
  try {
    text = new TextDecoder().decode(buffer);
  } catch (error) {
    throw new ApiError(400, 'BAD_ENCODING', 'The request body must be UTF-8.');
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch (error) {
    throw new ApiError(400, 'BAD_JSON', 'The request body is not valid JSON.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'BAD_BODY', 'The request body must be a JSON object.');
  }
  return body;
}

export function clientIp(request) {
  return String(request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown')
    .split(',')[0]
    .trim()
    .slice(0, 64);
}

export async function sha256Hex(value) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function requestId(request) {
  const supplied = request.headers.get('X-Request-Id');
  if (supplied && /^[a-zA-Z0-9_-]{8,64}$/.test(supplied)) return supplied;
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'req-' + Date.now().toString(36);
}

export function secondsToUtcMidnight(now) {
  const date = now || new Date();
  const next = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0);
  return Math.max(1, Math.ceil((next - date.getTime()) / 1000));
}

export function dayKey(now) {
  return (now || new Date()).toISOString().slice(0, 10);
}
