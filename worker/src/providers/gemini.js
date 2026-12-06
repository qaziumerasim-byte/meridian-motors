import { ProviderError } from '../errors.js';

function failure(status) {
  if (status === 429) return new ProviderError('gemini', 'RATE_LIMIT', 'Gemini rate limit reached.', status);
  if (status === 400 || status === 401 || status === 403) {
    return new ProviderError('gemini', 'CONFIGURATION', 'Gemini rejected the configured key or request.', status);
  }
  return new ProviderError('gemini', 'HTTP_ERROR', 'Gemini returned an error.', status);
}

export async function callGemini(config, input, deps = {}) {
  if (!config.geminiKey) {
    throw new ProviderError('gemini', 'NOT_CONFIGURED', 'Gemini is not configured.');
  }
  const fetchImpl = deps.fetchImpl || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const parts = [];
  (input.images || []).forEach((image) => {
    parts.push({
      inline_data: {
        mime_type: image.mimeType,
        data: image.data
      }
    });
  });
  parts.push({ text: input.user });

  const body = {
    system_instruction: { parts: [{ text: input.system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: input.temperature == null ? 0.35 : input.temperature,
      maxOutputTokens: input.maxTokens || 1400,
      responseMimeType: 'application/json'
    }
  };

  try {
    const response = await fetchImpl(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(config.geminiModel) +
        ':generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiKey
        },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );
    if (!response.ok) throw failure(response.status);
    const payload = await response.json();
    if (payload && payload.promptFeedback && payload.promptFeedback.blockReason) {
      throw new ProviderError('gemini', 'BLOCKED', 'Gemini blocked this request.');
    }
    const candidate = payload && payload.candidates && payload.candidates[0];
    const text = candidate && candidate.content && Array.isArray(candidate.content.parts)
      ? candidate.content.parts.map((part) => part.text || '').join('').trim()
      : '';
    if (!text) throw new ProviderError('gemini', 'EMPTY_RESPONSE', 'Gemini returned no text.');
    return text;
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    if (error && error.name === 'AbortError') {
      throw new ProviderError('gemini', 'TIMEOUT', 'Gemini timed out.');
    }
    throw new ProviderError('gemini', 'NETWORK', 'Gemini could not be reached.');
  } finally {
    clearTimeout(timer);
  }
}
