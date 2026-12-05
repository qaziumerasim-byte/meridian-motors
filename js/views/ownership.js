import { h, React, Button, Field, NumberInput, Panel, SectionHead, Stat, Tabs, Notice, Badge } from '../ui/components.js';
import { BarBreakdown, LineChart } from '../ui/charts.js';
import { money, moneyShort, pct } from '../core/format.js';
import { onRoadCosts, runningCosts, totalCostOfOwnership, affordability } from '../core/ownership.js';

const DEFAULTS = {
  price: '5000000',
  registration: '120000',
  insurance: '85000',
  inspection: '25000',
  repairs: '60000',
  accessories: '0',
  downPct: '30',
  rate: '14',
  months: '60',
  fuelPrice: '280',
  kmPerMonth: '1200',
  kmPerLitre: '12',
  maintenanceYear: '70000',
  insuranceYear: '85000',
  otherYear: '30000',
  depreciationPct: '12',
  years: '5',
  income: '250000',
  obligations: '50000'
};

function Input(props) {
  return h(Field, { id: props.id, label: props.label },
    h(NumberInput, {
      id: props.id,
      value: props.value,
      min: 0,
      max: props.max,
      step: props.step,
      placeholder: props.placeholder || '0',
      onChange: props.onChange
    })
  );
}

export function OwnershipPage() {
  const [state, setState] = React.useState(DEFAULTS);
  const [tab, setTab] = React.useState('onroad');

  function set(key, value) {
    setState(Object.assign({}, state, { [key]: value }));
  }

  const onRoad = onRoadCosts(state);
  const running = runningCosts(state);
  const years = Math.max(1, Number(state.years) || 5);
  const tco = totalCostOfOwnership(state, years);
  const afford = affordability({ income: state.income, obligations: state.obligations, monthly: tco.monthly });

  const curve = Array.from({ length: years }, (_, index) => {
    const year = index + 1;
    return { label: 'Y' + year, value: totalCostOfOwnership(state, year).total };
  });

  const composition = [
    { label: 'Depreciation', value: Math.max(tco.depreciation, 0) },
    { label: 'Fuel', value: running.fuelMonthly * 12 * years },
    { label: 'Maintenance', value: running.maintenanceYear * years },
    { label: 'Insurance & other', value: (running.insuranceYear + running.otherYear) * years },
    { label: 'On-road extras', value: onRoad.extras }
  ];

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Ownership Lab'),
          h('h1', null, 'What will it really cost?'),
          h('p', null, 'A car is a five-year cash-flow decision. QUA adds the costs sellers do not put on the windscreen, with every assumption visible and editable.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: 'gold' }, 'Deterministic maths'),
          h(Badge, null, 'No market quotes')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'own-kpis' },
          h(Stat, { label: 'On-road total', value: money(onRoad.total), note: 'Price + registration, insurance, inspection, repairs', accent: true }),
          h(Stat, { label: 'Monthly all-in', value: money(tco.monthly), note: 'Five-year average, including depreciation' }),
          h(Stat, { label: years + '-year total', value: money(tco.total), note: 'After estimated resale of ' + money(tco.resale) })
        ),

        h('div', { className: 'own-layout', style: { marginTop: '20px' } },
          h(Panel, { className: 'own-panel' },
            h('div', { className: 'row row--between' },
              h('div', null,
                h('span', { className: 'kicker' }, 'Your numbers'),
                h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'Edit the assumptions')
              ),
              h(Button, { variant: 'quiet', size: 'sm', onClick: () => setState(DEFAULTS) }, 'Reset example')
            ),
            h(Tabs, {
              value: tab,
              onChange: setTab,
              wide: true,
              label: 'Ownership inputs',
              items: [
                { value: 'onroad', label: 'On-road' },
                { value: 'running', label: 'Monthly' },
                { value: 'depreciation', label: 'Depreciation' },
                { value: 'affordability', label: 'Affordability' }
              ]
            }),

            tab === 'onroad' ? h('div', { className: 'own-form-grid' },
              h(Input, { id: 'own-price', label: 'Asking price', value: state.price, onChange: (v) => set('price', v) }),
              h(Input, { id: 'own-registration', label: 'Registration & transfer', value: state.registration, onChange: (v) => set('registration', v) }),
              h(Input, { id: 'own-insurance', label: 'First-year insurance', value: state.insurance, onChange: (v) => set('insurance', v) }),
              h(Input, { id: 'own-inspection', label: 'Inspection / mechanic', value: state.inspection, onChange: (v) => set('inspection', v) }),
              h(Input, { id: 'own-repairs', label: 'Immediate repairs', value: state.repairs, onChange: (v) => set('repairs', v) }),
              h(Input, { id: 'own-accessories', label: 'Accessories / extras', value: state.accessories, onChange: (v) => set('accessories', v) }),
              h(Input, { id: 'own-down', label: 'Down payment (%)', value: state.downPct, max: 100, onChange: (v) => set('downPct', v) }),
              h(Input, { id: 'own-rate', label: 'Annual markup (%)', value: state.rate, onChange: (v) => set('rate', v) }),
              h(Input, { id: 'own-months', label: 'Tenure (months)', value: state.months, onChange: (v) => set('months', v) })
            ) : null,

            tab === 'running' ? h('div', { className: 'own-form-grid' },
              h(Input, { id: 'own-fuel-price', label: 'Fuel price (Rs/litre)', value: state.fuelPrice, onChange: (v) => set('fuelPrice', v) }),
              h(Input, { id: 'own-km', label: 'Km per month', value: state.kmPerMonth, onChange: (v) => set('kmPerMonth', v) }),
              h(Input, { id: 'own-efficiency', label: 'Efficiency (km/litre)', value: state.kmPerLitre, onChange: (v) => set('kmPerLitre', v), step: '0.1' }),
              h(Input, { id: 'own-maintenance', label: 'Maintenance / year', value: state.maintenanceYear, onChange: (v) => set('maintenanceYear', v) }),
              h(Input, { id: 'own-insurance-year', label: 'Insurance / year', value: state.insuranceYear, onChange: (v) => set('insuranceYear', v) }),
              h(Input, { id: 'own-other', label: 'Other / year', value: state.otherYear, onChange: (v) => set('otherYear', v) })
            ) : null,

            tab === 'depreciation' ? h('div', null,
              h('div', { className: 'own-form-grid' },
                h(Input, { id: 'own-depreciation', label: 'Annual depreciation (%)', value: state.depreciationPct, max: 50, onChange: (v) => set('depreciationPct', v) }),
                h(Input, { id: 'own-years', label: 'Planning horizon (years)', value: state.years, max: 15, onChange: (v) => set('years', v) })
              ),
              h('div', { className: 'metric-line', style: { marginTop: '16px' } }, h('span', null, 'Estimated resale after ' + years + ' years'), h('b', null, money(tco.resale))),
              h('div', { className: 'metric-line' }, h('span', null, 'Total depreciation'), h('b', null, money(tco.depreciation))),
              h(Notice, null, 'Depreciation is a planning assumption, not a resale prediction. Change the percentage to match the model, condition and local demand you are seeing.')
            ) : null,

            tab === 'affordability' ? h('div', null,
              h('div', { className: 'own-form-grid' },
                h(Input, { id: 'own-income', label: 'Monthly household income', value: state.income, onChange: (v) => set('income', v) }),
                h(Input, { id: 'own-obligations', label: 'Existing monthly obligations', value: state.obligations, onChange: (v) => set('obligations', v) })
              ),
              h('div', { className: 'affordability', style: { marginTop: '16px' } },
                h('div', { className: 'row row--between' },
                  h('span', { className: 'small muted' }, 'Estimated ownership share'),
                  h('b', { className: 'gold' }, pct(afford.sharePct))
                ),
                h('div', { className: 'affordability__meter' }, h('div', { className: 'affordability__fill', style: { width: afford.sharePct + '%' } })),
                h('div', { className: 'affordability__band' }, h('span', null, 'Comfortable'), h('span', null, 'Manageable'), h('span', null, 'Stretched'), h('span', null, 'High risk')),
                h('p', { className: 'small', style: { margin: '12px 0 0' } }, h('b', null, afford.label + '. '), afford.disposable > 0 ? 'The estimated all-in monthly cost is ' + money(afford.monthly) + ' against ' + money(afford.disposable) + ' of disposable income.' : 'Add income and obligations to see the share.')
              ),
              h(Notice, null, 'Affordability is a personal planning rule, not financial advice. Keep an emergency fund and account for irregular costs such as tyres and major repairs.')
            ) : null,

            h('div', { className: 'row' },
              h(Button, { href: '#compare', variant: 'ghost', icon: 'scale' }, 'Compare cars'),
              h(Button, { href: '#garage', variant: 'quiet', icon: 'garage' }, 'Save to Garage')
            )
          ),

          h('div', { className: 'stack' },
            h(Panel, { className: 'own-chart-card' },
              h('h3', null, 'Cost composition · ' + years + ' years'),
              h(BarBreakdown, { items: composition, label: 'Five-year cost composition' }),
              h('p', { className: 'faint small', style: { marginTop: '14px' } }, 'Depreciation + fuel + maintenance + insurance/other + on-road extras. The total reconciles to ' + money(tco.total) + '.')
            ),
            h(Panel, { className: 'own-chart-card' },
              h('h3', null, 'Cumulative cost by year'),
              h(LineChart, { points: curve, label: 'Cumulative ownership cost by year', height: 210 })
            ),
            h(Panel, { className: 'own-chart-card' },
              h('h3', null, 'Monthly breakdown'),
              h('div', { className: 'metric-line' }, h('span', null, 'Fuel'), h('b', null, money(running.fuelMonthly))),
              h('div', { className: 'metric-line' }, h('span', null, 'Maintenance / month'), h('b', null, money(running.maintenanceYear / 12))),
              h('div', { className: 'metric-line' }, h('span', null, 'Insurance / month'), h('b', null, money(running.insuranceYear / 12))),
              h('div', { className: 'metric-line' }, h('span', null, 'Other / month'), h('b', null, money(running.otherYear / 12))),
              h('div', { className: 'metric-line' }, h('span', null, 'Running subtotal'), h('b', null, money(running.monthly))),
              h('div', { className: 'metric-line' }, h('span', null, 'Finance installment'), h('b', null, onRoad.monthly ? money(onRoad.monthly) : '—')),
              h('div', { className: 'metric-line', style: { borderBottom: 0 } }, h('b', null, 'All-in monthly average'), h('b', { className: 'gold' }, money(tco.monthly)))
            ),
            h(Notice, null, h('b', null, 'Transparent assumptions. '), 'Fuel price, efficiency, maintenance and depreciation are inputs, not market quotes. The financing figure uses the markup and tenure you enter.')
          )
        )
      )
    )
  );
}
