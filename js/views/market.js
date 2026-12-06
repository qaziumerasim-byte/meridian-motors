import { h, React, Button, Field, TextInput, NumberInput, Panel, Badge, Stat, Notice, Icon } from '../ui/components.js';
import { RangeStrip } from '../ui/charts.js';
import { useApp } from '../core/context.js';
import { analyzeMarket, marketFlags } from '../core/market.js';
import { askMarket, aiConfigured, isRateLimited, isAiDisabled, isTurnstileProblem } from '../ai/client.js';
import { useTurnstileGate } from '../ai/turnstile.js';
import { money, moneyShort, pct } from '../core/format.js';

const EMPTY_ROW = { price: '', year: '', mileage: '', source: '' };

function blankComparables() {
  return [Object.assign({}, EMPTY_ROW), Object.assign({}, EMPTY_ROW), Object.assign({}, EMPTY_ROW)];
}

export function MarketPage() {
  const app = useApp();
  const gate = useTurnstileGate('market');
  const [form, setForm] = React.useState({ asking: '', make: '', model: '', year: '', mileage: '' });
  const [comps, setComps] = React.useState(blankComparables);
  const [result, setResult] = React.useState(null);
  const [narrative, setNarrative] = React.useState('');
  const [mode, setMode] = React.useState('deterministic');
  const [notice, setNotice] = React.useState('');

  function set(key, value) {
    setForm(Object.assign({}, form, { [key]: value }));
  }

  function setComp(index, key, value) {
    setComps(comps.map((row, i) => (i === index ? Object.assign({}, row, { [key]: value }) : row)));
  }

  function addRow() {
    if (comps.length >= 10) return;
    setComps(comps.concat([Object.assign({}, EMPTY_ROW)]));
  }

  function removeRow(index) {
    setComps(comps.filter((row, i) => i !== index));
  }

  async function analyze(event) {
    event.preventDefault();
    setNotice('');
    setNarrative('');
    const base = analyzeMarket({ asking: form.asking, comparables: comps });
    setResult(base);
    setMode('deterministic');
    if (base.status === 'insufficient') return;

    if (!aiConfigured()) {
      setNotice('AI is not connected. The range and position above are deterministic, based only on your comparables.');
      return;
    }
    const blocked = gate.problem();
    if (blocked) {
      setNotice(blocked + ' The range and position above are deterministic.');
      return;
    }
    try {
      const response = await askMarket({
        turnstileToken: gate.token,
        /* /api/market reads the asking price at the top level; details is context only. */
        asking: form.asking,
        details: form,
        comparables: comps,
        analysis: {
          count: base.count, median: base.median, min: base.min, max: base.max,
          positionPct: base.positionPct, status: base.status
        }
      });
      setNarrative(String((response.data && response.data.narrative) || '').slice(0, 4000));
      setMode(response.mode || 'gemini');
      if (response.data && Array.isArray(response.data.flags) && response.data.flags.length) {
        setResult(Object.assign({}, base, { aiFlags: response.data.flags }));
      }
    } catch (error) {
      setNotice(isRateLimited(error)
        ? 'Daily AI allowance reached. The deterministic analysis remains available.'
        : isAiDisabled(error)
          ? 'The AI gateway is switched off. The deterministic analysis remains available.'
          : isTurnstileProblem(error)
            ? 'The human check did not pass. Reload the page and try again. The deterministic analysis remains available.'
            : 'The AI narrative is unavailable. The deterministic analysis remains available.');
    } finally {
      gate.reset();
    }
  }

  const flags = result ? marketFlags(result) : [];
  const aiFlags = result && Array.isArray(result.aiFlags) ? result.aiFlags : [];

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Market Intelligence'),
          h('h1', null, 'Put the price in context.'),
          h('p', null, 'Enter the asking price and at least three real comparables you have seen. QUA describes the range your own evidence supports — never a live market price or a resale prediction.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: 'gold' }, 'Your comparables'),
          h(Badge, null, 'No scraping')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'market-layout' },
          h(Panel, null,
            h('form', { className: 'market-form', onSubmit: analyze },
              h('div', null,
                h('span', { className: 'kicker' }, 'The car'),
                h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'What is being asked?')
              ),
              h('div', { className: 'field-row field-row--3' },
                h(Field, { id: 'm-make', label: 'Make' }, h(TextInput, { id: 'm-make', value: form.make, placeholder: 'Honda', onChange: (v) => set('make', v) })),
                h(Field, { id: 'm-model', label: 'Model' }, h(TextInput, { id: 'm-model', value: form.model, placeholder: 'City', onChange: (v) => set('model', v) })),
                h(Field, { id: 'm-year', label: 'Year' }, h(NumberInput, { id: 'm-year', value: form.year, placeholder: '2019', onChange: (v) => set('year', v) }))
              ),
              h('div', { className: 'field-row' },
                h(Field, { id: 'm-asking', label: 'Asking price (PKR)' }, h(NumberInput, { id: 'm-asking', value: form.asking, placeholder: 'e.g. 4500000', onChange: (v) => set('asking', v) })),
                h(Field, { id: 'm-mileage', label: 'Mileage (km)' }, h(NumberInput, { id: 'm-mileage', value: form.mileage, placeholder: 'e.g. 48000', onChange: (v) => set('mileage', v) }))
              ),

              h('div', null,
                h('div', { className: 'row row--between', style: { marginBottom: '8px' } },
                  h('span', { className: 'field__label' }, 'Comparables you have seen'),
                  h(Button, { type: 'button', size: 'sm', variant: 'ghost', icon: 'plus', onClick: addRow, disabled: comps.length >= 10 }, 'Add row')
                ),
                h('div', { className: 'table-wrap' },
                  h('table', { className: 'data-table comp-table' },
                    h('thead', null, h('tr', null,
                      h('th', null, 'Price (PKR)'), h('th', null, 'Year'), h('th', null, 'Mileage'), h('th', null, 'Source note'), h('th', null, h('span', { className: 'sr-only' }, 'Remove'))
                    )),
                    h('tbody', null, comps.map((row, index) => h('tr', { key: index },
                      h('td', null, h(NumberInput, { id: 'comp-price-' + index, ariaLabel: 'Comparable ' + (index + 1) + ' price', value: row.price, placeholder: '4200000', onChange: (v) => setComp(index, 'price', v) })),
                      h('td', null, h(NumberInput, { id: 'comp-year-' + index, ariaLabel: 'Comparable ' + (index + 1) + ' year', value: row.year, placeholder: '2019', onChange: (v) => setComp(index, 'year', v) })),
                      h('td', null, h(NumberInput, { id: 'comp-mileage-' + index, ariaLabel: 'Comparable ' + (index + 1) + ' mileage', value: row.mileage, placeholder: '48000', onChange: (v) => setComp(index, 'mileage', v) })),
                      h('td', null, h(TextInput, { id: 'comp-source-' + index, ariaLabel: 'Comparable ' + (index + 1) + ' source', value: row.source, placeholder: 'PakWheels ad, date', onChange: (v) => setComp(index, 'source', v) })),
                      h('td', null, h('button', {
                        type: 'button', className: 'button button--quiet button--sm',
                        'aria-label': 'Remove comparable ' + (index + 1),
                        onClick: () => removeRow(index)
                      }, h(Icon, { name: 'trash', size: 15 })))
                    )))
                  )
                ),
                h('p', { className: 'faint small', style: { marginTop: '8px' } }, 'Use cars you have actually seen, matched on year, variant and mileage. Do not paste a live feed — QUA does not fetch listings.')
              ),

              gate.widget,
              h('div', { className: 'row' },
                h(Button, { type: 'submit', icon: 'chart' }, 'Analyze my comparables'),
                h(Button, { variant: 'ghost', onClick: () => { setForm({ asking: '', make: '', model: '', year: '', mileage: '' }); setComps(blankComparables()); setResult(null); setNarrative(''); setNotice(''); } }, 'Clear')
              )
            )
          ),

          h('div', { className: 'stack' },
            notice ? h(Notice, { tone: 'warn' }, notice) : null,
            result && result.status === 'insufficient'
              ? h(Panel, { className: 'center', style: { padding: '48px 24px' } },
                  h('div', { className: 'card__icon', style: { margin: '0 auto 16px' } }, h(Icon, { name: 'chart', size: 22 })),
                  h('h3', null, 'Not enough evidence yet.'),
                  h('p', { className: 'muted', style: { maxWidth: '44ch', margin: '8px auto 0' } }, result.reason),
                  h('div', { className: 'row', style: { justifyContent: 'center', marginTop: '16px' } },
                    h(Badge, null, '3 comparables minimum'),
                    h(Badge, null, 'Same year / variant'),
                    h(Badge, null, 'Your own evidence')
                  )
                )
              : null,
            result && result.status !== 'insufficient'
              ? h('div', { className: 'stack' },
                  h('div', { className: 'row row--between' },
                    h('div', null,
                      h('span', { className: 'kicker' }, 'Evidence summary'),
                      h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, result.label)
                    ),
                    h(Badge, { tone: result.status === 'high' ? 'warn' : result.status === 'low' ? 'bad' : 'ok' }, 'Confidence: ' + result.confidence)
                  ),
                  h('div', { className: 'own-kpis' },
                    h(Stat, { label: 'Your median', value: moneyShort(result.median), note: result.count + ' comparables' }),
                    h(Stat, { label: 'Asking price', value: moneyShort(result.asking), note: pct(result.positionPct, 1) + ' vs median', accent: true }),
                    h(Stat, { label: 'Observed spread', value: pct(result.spreadPct), note: moneyShort(result.min) + ' – ' + moneyShort(result.max) })
                  ),
                  h(Panel, null,
                    h('span', { className: 'field__label' }, 'Where the asking price sits'),
                    h('div', { style: { marginTop: '10px' } }, h(RangeStrip, {
                      min: result.min, max: result.max, marker: result.asking, q1: result.q1, q3: result.q3
                    })),
                    h('p', { className: 'faint small', style: { marginTop: '12px' } }, result.note)
                  ),
                  flags.length ? h('div', { className: 'risk-list' }, flags.map((flag) => h('div', { key: flag.text, className: 'risk' + (flag.tone === 'warn' ? ' risk--warn' : '') }, flag.text))) : null,
                  aiFlags.length ? h('div', { className: 'risk-list' }, aiFlags.map((flag, index) => h('div', { key: index, className: 'risk risk--warn' }, typeof flag === 'string' ? flag : flag.text || ''))) : null,
                  narrative ? h(Panel, { accent: true },
                    h('div', { className: 'ai-meta' }, h(Badge, { tone: 'ai' }, mode === 'workers-ai' ? 'Workers AI narrative' : 'AI narrative'), h('span', { className: 'usage' }, 'Explains your numbers; does not add data')),
                    h('p', { style: { whiteSpace: 'pre-wrap' } }, narrative)
                  ) : null,
                  h(Notice, { tone: 'warn' },
                    h('b', null, 'What this is not. '), 'This is not a valuation, a live market index or a resale prediction. It is a description of the comparables you entered. Add more matched examples before making a decision.'
                  )
                )
              : h(Panel, { className: 'center', style: { padding: '56px 24px' } },
                  h('div', { className: 'card__icon', style: { margin: '0 auto 16px' } }, h(Icon, { name: 'chart', size: 22 })),
                  h('h3', null, 'Evidence first. Range second.'),
                  h('p', { className: 'muted', style: { maxWidth: '46ch', margin: '8px auto 0' } }, 'Enter an asking price and three or more real comparables. QUA will show the spread, the median and where the asking price sits — with the sample limits stated.')
                )
          )
        )
      )
    )
  );
}
