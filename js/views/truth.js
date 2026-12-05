import { h, React, Button, Field, TextInput, NumberInput, Textarea, Panel, Badge, Notice, Icon } from '../ui/components.js';
import { useApp } from '../core/context.js';
import { analyzeTruth } from '../core/truth.js';
import { askTruth, aiConfigured, isRateLimited, isAiDisabled } from '../ai/client.js';
import { copyText } from '../core/clipboard.js';
import { money } from '../core/format.js';

const BLANK = { make: '', model: '', year: '', price: '', mileage: '', text: '', inspection: '' };

const CODE_RANK = { INSUFFICIENT: 0, BUY: 1, NEGOTIATE: 2, 'WALK AWAY': 3 };
const CODE_LABEL = { BUY: 'Buy — after inspection', NEGOTIATE: 'Negotiate', 'WALK AWAY': 'Walk away', INSUFFICIENT: 'Not enough to assess' };
const CODE_TONE = { BUY: 'buy', NEGOTIATE: 'negotiate', 'WALK AWAY': 'walk', INSUFFICIENT: 'insufficient' };

function mergeUnique(baseList, remoteList, keyOf, max) {
  const seen = {};
  return (baseList || []).concat(Array.isArray(remoteList) ? remoteList : []).filter((item) => {
    const key = keyOf(item);
    if (!key || seen[key]) return false;
    seen[key] = true;
    return true;
  }).slice(0, max);
}

/* AI may add context, but it must never weaken the deterministic warning level
   or discard a locally detected critical flag. */
function mergeResult(base, remote, mode) {
  if (!remote || typeof remote !== 'object') return Object.assign({}, base, { mode });
  const remoteCode = CODE_RANK[remote.code] == null ? base.code : remote.code;
  const code = CODE_RANK[remoteCode] > CODE_RANK[base.code] ? remoteCode : base.code;
  return Object.assign({}, base, {
    code,
    label: code === base.code ? base.label : (remote.label || CODE_LABEL[code]),
    tone: CODE_TONE[code],
    summary: remote.code === code && remote.summary ? remote.summary : base.summary,
    confidence: code === base.code ? base.confidence : (remote.confidence || base.confidence),
    claims: mergeUnique(base.claims, remote.claims, (item) => String(item && item.claim || '').toLowerCase(), 16),
    flags: mergeUnique(base.flags, remote.flags, (item) => String(item && item.label || '').toLowerCase(), 14),
    questions: mergeUnique(base.questions, remote.questions, (item) => String(item).toLowerCase(), 12),
    negotiation: mergeUnique(base.negotiation, remote.negotiation, (item) => String(item).toLowerCase(), 10),
    limitations: mergeUnique(base.limitations, remote.limitations, (item) => String(item).toLowerCase(), 12),
    mode
  });
}

export function TruthPage() {
  const app = useApp();
  const [form, setForm] = React.useState(BLANK);
  const [result, setResult] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState('');

  function set(key, value) {
    if (['year', 'price', 'mileage'].indexOf(key) !== -1 && value !== '') {
      const n = Number(value);
      if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) return;
    }
    setForm(Object.assign({}, form, { [key]: value }));
  }

  async function analyze(event) {
    event.preventDefault();
    setNotice('');
    const base = analyzeTruth(form);
    setResult(base);
    if (!aiConfigured()) {
      setNotice('AI is not connected. This is QUA’s deterministic claim analysis.');
      return;
    }
    setLoading(true);
    try {
      const response = await askTruth({ details: form, claims: form.text, inspection: form.inspection });
      setResult(mergeResult(base, response.data, response.mode || 'gemini'));
    } catch (error) {
      setNotice(isRateLimited(error)
        ? 'Daily AI allowance reached. Showing the deterministic analysis.'
        : isAiDisabled(error)
          ? 'The AI gateway is switched off. Showing the deterministic analysis.'
          : 'AI enrichment is unavailable. Showing the deterministic analysis.');
    } finally {
      setLoading(false);
    }
  }

  function copyReport() {
    if (!result) return;
    const lines = [
      'QUA Truth Test — ' + result.label,
      result.summary,
      '',
      'Seller claims:',
      ...result.claims.map((claim) => '• ' + claim.claim + ' — verify: ' + claim.verify),
      '',
      'Warning signs:',
      ...(result.flags.length ? result.flags.map((flag) => '• ' + flag.label + ' — ' + flag.advice) : ['• None found in the text provided.']),
      '',
      'Questions to ask:',
      ...result.questions.map((question) => '• ' + question),
      '',
      'Limits: ' + result.limitations.join(' ')
    ];
    copyText(lines.join('\n'), (ok) => app.notify(ok ? 'Truth Test report copied' : 'Copy failed'));
  }

  const tone = result ? result.tone : 'insufficient';

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'QUA Truth Test'),
          h('h1', null, 'Test the seller’s story.'),
          h('p', null, 'Paste the claims and the car’s details. QUA turns them into verification questions, inspection priorities and a cautious BUY / NEGOTIATE / WALK AWAY view — with its limits stated.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: 'gold' }, 'Text analysis'),
          h(Badge, null, 'Not an inspection')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'truth-layout' },
          h(Panel, null,
            h('form', { className: 'truth-form', onSubmit: analyze },
              h('div', null,
                h('span', { className: 'kicker' }, 'The advert'),
                h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'What is the seller claiming?')
              ),
              h('div', { className: 'field-row field-row--3' },
                h(Field, { id: 't-make', label: 'Make' }, h(TextInput, { id: 't-make', value: form.make, placeholder: 'Honda', onChange: (v) => set('make', v) })),
                h(Field, { id: 't-model', label: 'Model' }, h(TextInput, { id: 't-model', value: form.model, placeholder: 'City', onChange: (v) => set('model', v) })),
                h(Field, { id: 't-year', label: 'Year' }, h(NumberInput, { id: 't-year', value: form.year, min: 1980, max: 2100, placeholder: '2019', onChange: (v) => set('year', v) }))
              ),
              h('div', { className: 'field-row' },
                h(Field, { id: 't-price', label: 'Asking price (PKR)' }, h(NumberInput, { id: 't-price', value: form.price, placeholder: 'e.g. 4200000', onChange: (v) => set('price', v) })),
                h(Field, { id: 't-mileage', label: 'Mileage (km)' }, h(NumberInput, { id: 't-mileage', value: form.mileage, placeholder: 'e.g. 48000', onChange: (v) => set('mileage', v) }))
              ),
              h(Field, { id: 't-text', label: 'Seller claims / advert text' },
                h(Textarea, {
                  id: 't-text', value: form.text, rows: 6, maxLength: 6000,
                  placeholder: 'Paste the advert or type what the seller told you, e.g. “accident-free, genuine mileage, first owner, token required…”',
                  onChange: (v) => set('text', v)
                })
              ),
              h(Field, { id: 't-inspection', label: 'Inspection notes (optional)' },
                h(Textarea, {
                  id: 't-inspection', value: form.inspection, rows: 3, maxLength: 3000,
                  placeholder: 'What your mechanic or you noticed…',
                  onChange: (v) => set('inspection', v)
                })
              ),
              h('div', { className: 'row' },
                h(Button, { type: 'submit', icon: 'shield', disabled: loading }, loading ? 'Analyzing…' : 'Analyze claims'),
                h(Button, { variant: 'ghost', onClick: () => { setForm(BLANK); setResult(null); setNotice(''); } }, 'Clear')
              ),
              h('p', { className: 'faint small' }, 'Do not paste CNICs, phone numbers or number plates. Analysis is guidance, not a fraud determination.')
            )
          ),

          h('div', { className: 'stack' },
            notice ? h(Notice, { tone: 'warn' }, notice) : null,
            result ? h('div', null,
              h('div', { className: 'verdict verdict--' + tone },
                h('div', null,
                  h('span', { className: 'kicker' }, 'Assessment'),
                  h('div', { className: 'verdict__label' }, result.label),
                  h('p', { className: 'muted small', style: { margin: '6px 0 0' } }, result.summary)
                ),
                h('div', { className: 'stack--sm', style: { textAlign: 'right' } },
                  h(Badge, { tone: result.confidence === 'high' ? 'ok' : result.confidence === 'medium' ? 'warn' : 'bad' }, 'Confidence: ' + result.confidence),
                  h(Badge, null, result.mode === 'deterministic' ? 'Rules only' : 'AI-assisted'),
                  h(Button, { size: 'sm', variant: 'ghost', icon: 'copy', onClick: copyReport }, 'Copy report')
                )
              ),

              result.flags.length ? h('div', null,
                h('span', { className: 'field__label' }, 'Warning signs'),
                h('div', { className: 'risk-list', style: { marginTop: '8px' } }, result.flags.map((flag) => h('div', { key: flag.label, className: 'risk' + (flag.severity === 'medium' ? ' risk--warn' : '') },
                  h('b', null, flag.label + '. '), flag.advice
                )))
              ) : h(Notice, { tone: 'ok' }, h('b', null, 'No major warning pattern found. '), 'That is not a verification — the absence of a red flag is not evidence of a good car.'),

              h('div', null,
                h('span', { className: 'field__label' }, 'Claims and verification'),
                h('div', { className: 'claim-list', style: { marginTop: '8px' } }, result.claims.length
                  ? result.claims.map((claim, index) => h('div', { key: index, className: 'claim' },
                      h('div', { className: 'claim__head' },
                        h('b', null, claim.claim),
                        h(Badge, { tone: claim.risk === 'high' ? 'warn' : 'gold' }, claim.risk === 'high' ? 'High attention' : 'Verify')
                      ),
                      h('p', { className: 'claim__verify' }, claim.verify)
                    ))
                  : h('p', { className: 'muted small' }, 'No individual claims were detected. Add the seller’s wording for a claim-by-claim list.')
                )
              ),

              h('div', { className: 'grid grid--2' },
                h('div', null,
                  h('span', { className: 'field__label' }, 'Questions for the seller'),
                  h('ul', { className: 'question-list' }, result.questions.map((question) => h('li', { key: question }, question)))
                ),
                h('div', null,
                  h('span', { className: 'field__label' }, 'Negotiation points'),
                  h('ul', { className: 'question-list' }, result.negotiation.map((item) => h('li', { key: item }, item)))
                )
              ),

              h(Notice, { tone: 'bad' },
                h('b', null, 'Limits. '), result.limitations.join(' ')
              ),

              h('div', { className: 'row' },
                h(Button, { href: '#checklist', variant: 'ghost', icon: 'check' }, 'Open the inspection checklist'),
                h(Button, { href: '#market', variant: 'ghost', icon: 'chart' }, 'Study comparables'),
                h(Button, { href: '#garage', variant: 'quiet', icon: 'garage' }, 'Save this car')
              )
            ) : h(Panel, { className: 'center', style: { padding: '56px 24px' } },
              h('div', { className: 'card__icon', style: { margin: '0 auto 16px' } }, h(Icon, { name: 'shield', size: 22 })),
              h('h3', null, 'A verdict with the reasoning shown.'),
              h('p', { className: 'muted', style: { maxWidth: '42ch', margin: '8px auto 0' } }, 'Paste the advert and the car’s details. QUA will separate verifiable claims from assumptions and give you the questions to ask.'),
              h('div', { className: 'row', style: { justifyContent: 'center', marginTop: '16px' } },
                h(Badge, null, 'No money requests'),
                h(Badge, null, 'No accident-free verdict'),
                h(Badge, null, 'No seller accusations')
              )
            )
          )
        )
      )
    )
  );
}
