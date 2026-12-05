import { ApiError } from './errors.js';

export function text(value, maxLength = 500) {
  if (value == null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function number(value, min = 0, max = 1000000000) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(Math.max(n, min), max);
}

export function oneOf(value, allowed, fallback) {
  return allowed.indexOf(value) === -1 ? fallback : value;
}

export function array(value, max) {
  return Array.isArray(value) ? value.slice(0, max) : [];
}

export function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

const MAX_IMAGE_BASE64 = 2000000;

function magic(bytes) {
  if (bytes.length < 12) return '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return '';
}

export function imagePart(raw) {
  const mimeType = text(raw && raw.mimeType, 40).toLowerCase();
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.indexOf(mimeType) === -1) {
    throw new ApiError(415, 'UNSUPPORTED_IMAGE', 'Photos must be JPEG, PNG or WebP.');
  }
  let data = text(raw && raw.data, MAX_IMAGE_BASE64 + 100);
  if (!data) throw new ApiError(400, 'EMPTY_IMAGE', 'One of the photos was empty.');
  if (data.length > MAX_IMAGE_BASE64) {
    throw new ApiError(413, 'IMAGE_TOO_LARGE', 'Each photo must be 1.5 MB or smaller after compression.');
  }
  if (!/^[A-Za-z0-9+/]+=*$/.test(data)) {
    throw new ApiError(400, 'BAD_IMAGE_DATA', 'A photo was not valid base64 data.');
  }
  let bytes;
  try {
    /* Decode only the header for type checking. The full base64 string goes to the
       provider without a second allocation, which keeps CPU inside the free tier. */
    const binary = atob(data.slice(0, 32));
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  } catch (error) {
    throw new ApiError(400, 'BAD_IMAGE_DATA', 'A photo was not valid base64 data.');
  }
  const detected = magic(bytes);
  if (detected !== mimeType) {
    throw new ApiError(400, 'BAD_IMAGE_TYPE', 'The photo data does not match its declared image type.');
  }
  return { mimeType, data };
}
