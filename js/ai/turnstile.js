/* Cloudflare Turnstile widget for the AI forms.
   The site key is public. Verification always happens again on the Worker with
   the secret key: nothing here is trusted by the server. Tokens are single-use
   and short-lived, so each submit resets the widget for a fresh token. */

import { React, h } from '../ui/components.js';
import { AI_CONFIG } from '../config.js';

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let loader = null;

export function turnstileSiteKey() {
  return String(AI_CONFIG.turnstileSiteKey || '').trim();
}

export function isTurnstileConfigured() {
  return turnstileSiteKey().length > 0;
}

export function loadTurnstile() {
  if (typeof window.turnstile !== 'undefined') return Promise.resolve(window.turnstile);
  if (loader) return loader;

  loader = new Promise((resolve) => {
    let settled = false;
    function finish(value) {
      if (settled) return;
      settled = true;
      resolve(value || null);
    }

    const existing = document.querySelector('script[data-qua-turnstile]');
    if (existing) {
      if (window.turnstile) { finish(window.turnstile); return; }
      existing.addEventListener('load', () => finish(window.turnstile));
      existing.addEventListener('error', () => finish(null));
      return;
    }

    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-qua-turnstile', '');
    script.addEventListener('load', () => finish(window.turnstile));
    script.addEventListener('error', () => finish(null));
    document.head.appendChild(script);
  }).then((turnstile) => {
    /* A failed load is retried on the next mount instead of staying broken. */
    if (!turnstile) loader = null;
    return turnstile;
  });

  return loader;
}

/* Renders the widget in place. `action` binds the token to one Worker route,
   `resetSignal` (a counter the parent bumps after each request) asks for a fresh
   token. Status is 'disabled' | 'ready' | 'unavailable'. */
export function TurnstileCheck(props) {
  const slot = React.useRef(null);
  const widgetId = React.useRef(null);
  const tokenHandler = React.useRef(props.onToken);
  const statusHandler = React.useRef(props.onStatus);
  tokenHandler.current = props.onToken;
  statusHandler.current = props.onStatus;

  const configured = isTurnstileConfigured();
  const action = props.action;

  React.useEffect(() => {
    if (!configured) {
      if (statusHandler.current) statusHandler.current('disabled');
      return undefined;
    }
    let alive = true;
    loadTurnstile().then((turnstile) => {
      if (!alive) return;
      if (!turnstile || !slot.current) {
        if (statusHandler.current) statusHandler.current('unavailable');
        return;
      }
      if (widgetId.current !== null) return;
      try {
        widgetId.current = turnstile.render(slot.current, {
          sitekey: turnstileSiteKey(),
          action: action || undefined,
          theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
          callback: (token) => { if (alive && tokenHandler.current) tokenHandler.current(token || ''); },
          'expired-callback': () => { if (tokenHandler.current) tokenHandler.current(''); },
          'timeout-callback': () => { if (tokenHandler.current) tokenHandler.current(''); },
          'error-callback': () => {
            if (tokenHandler.current) tokenHandler.current('');
            if (statusHandler.current) statusHandler.current('unavailable');
          }
        });
      } catch (error) {
        if (statusHandler.current) statusHandler.current('unavailable');
        return;
      }
      if (statusHandler.current) statusHandler.current('ready');
    });
    return () => { alive = false; };
  }, [configured, action]);

  const resetSignal = props.resetSignal || 0;
  React.useEffect(() => {
    if (!resetSignal || widgetId.current === null || !window.turnstile) return;
    try { window.turnstile.reset(widgetId.current); } catch (error) { /* widget detached */ }
    if (tokenHandler.current) tokenHandler.current('');
  }, [resetSignal]);

  React.useEffect(() => () => {
    if (widgetId.current === null || !window.turnstile) return;
    try { window.turnstile.remove(widgetId.current); } catch (error) { /* already gone */ }
    widgetId.current = null;
  }, []);

  if (!configured) return null;
  return h('div', {
    className: 'turnstile-slot',
    ref: slot,
    style: { margin: '12px 0 4px', minHeight: '65px' }
  });
}

/* One hook per AI form: holds the token, renders the widget and reports why a
   submit is blocked. `problem()` returns '' when the form may be sent. */
export function useTurnstileGate(action) {
  const [token, setToken] = React.useState('');
  const [resetSignal, setResetSignal] = React.useState(0);
  const [status, setStatus] = React.useState(isTurnstileConfigured() ? 'loading' : 'disabled');

  function reset() {
    setToken('');
    setResetSignal((value) => value + 1);
  }

  function problem() {
    if (!isTurnstileConfigured() || token) return '';
    return status === 'unavailable'
      ? 'The human check could not load. Reload the page to retry. The deterministic tools below still work.'
      : 'Complete the short human check, then try again.';
  }

  const widget = h(TurnstileCheck, {
    action,
    resetSignal,
    onToken: setToken,
    onStatus: setStatus
  });

  return { token, reset, problem, widget };
}
