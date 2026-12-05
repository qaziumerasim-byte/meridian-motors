import { moneyShort } from '../core/format.js';

const React = window.React;
const h = React.createElement;

export function BarBreakdown(props) {
  const items = (props.items || []).filter((item) => Number(item.value) > 0);
  const total = items.reduce((sum, item) => sum + Number(item.value), 0);
  if (!total) return h('p', { className: 'muted small' }, 'Enter costs to see the composition.');
  return h('div', null,
    h('div', {
      style: { display: 'flex', height: '14px', borderRadius: '999px', overflow: 'hidden', background: 'var(--surface-4)' },
      role: 'img',
      'aria-label': props.label || 'Cost composition'
    }, items.map((item, index) => h('span', {
      key: item.label,
      title: item.label + ': ' + moneyShort(item.value),
      style: {
        width: (Number(item.value) / total) * 100 + '%',
        background: item.color || ['var(--gold)', 'var(--gold-3)', 'var(--faint)', 'var(--line-2)', 'var(--surface-4)'][index % 5]
      }
    }))),
    h('div', { className: 'chart__legend', style: { marginTop: '14px' } },
      items.map((item, index) => h('span', { key: item.label },
        h('i', { style: { background: item.color || ['var(--gold)', 'var(--gold-3)', 'var(--faint)', 'var(--line-2)', 'var(--surface-4)'][index % 5] } }),
        item.label + ' · ' + moneyShort(item.value)
      ))
    )
  );
}

export function LineChart(props) {
  const points = props.points || [];
  if (points.length < 2) return h('p', { className: 'muted small' }, 'Add at least two years to see the curve.');
  const width = 620;
  const height = props.height || 220;
  const pad = { top: 18, right: 16, bottom: 28, left: 54 };
  const values = points.map((point) => Number(point.value) || 0);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const x = (index) => pad.left + (index / (points.length - 1)) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - (value - min) / span) * (height - pad.top - pad.bottom);
  const line = points.map((point, index) => (index ? 'L' : 'M') + x(index).toFixed(1) + ' ' + y(Number(point.value) || 0).toFixed(1)).join(' ');
  const area = line + ' L ' + x(points.length - 1).toFixed(1) + ' ' + (height - pad.bottom) + ' L ' + x(0).toFixed(1) + ' ' + (height - pad.bottom) + ' Z';
  const gridValues = [0, 0.5, 1].map((fraction) => min + span * fraction);

  return h('div', null,
    h('svg', {
      className: 'chart',
      viewBox: '0 0 ' + width + ' ' + height,
      role: 'img',
      'aria-label': props.label || 'Line chart'
    },
    gridValues.map((value) => h('g', { key: value },
      h('line', { className: 'chart__grid', x1: pad.left, x2: width - pad.right, y1: y(value), y2: y(value) }),
      h('text', { x: pad.left - 8, y: y(value) + 3, textAnchor: 'end' }, moneyShort(value))
    )),
    h('path', { d: area, fill: 'var(--gold-soft)' }),
    h('path', { d: line, fill: 'none', stroke: 'var(--gold)', strokeWidth: 2 }),
    points.map((point, index) => h('g', { key: point.label },
      h('circle', { cx: x(index), cy: y(Number(point.value) || 0), r: 3.5, fill: 'var(--gold-2)' }),
      h('text', { x: x(index), y: height - 8, textAnchor: 'middle' }, point.label)
    ))
    ),
    h('details', { className: 'chart-table' },
      h('summary', { className: 'small muted' }, 'View chart data'),
      h('div', { className: 'table-wrap', style: { marginTop: '8px' } },
        h('table', { className: 'data-table' },
          h('thead', null, h('tr', null, h('th', null, 'Period'), h('th', null, 'Value'))),
          h('tbody', null, points.map((point) => h('tr', { key: point.label },
            h('th', null, point.label),
            h('td', { className: 'num' }, moneyShort(point.value))
          )))
        )
      )
    )
  );
}

export function RangeStrip(props) {
  const min = Number(props.min) || 0;
  const max = Number(props.max) || 0;
  const marker = Number(props.marker) || 0;
  const span = Math.max(max - min, 1);
  const markerPct = Math.min(100, Math.max(0, ((marker - min) / span) * 100));
  const q1 = typeof props.q1 === 'number' ? props.q1 : min;
  const q3 = typeof props.q3 === 'number' ? props.q3 : max;
  const left = Math.max(0, ((q1 - min) / span) * 100);
  const width = Math.max(2, Math.min(100 - left, ((q3 - q1) / span) * 100));
  return h('div', { className: 'range-visual' },
    h('div', { className: 'range-track' },
      h('span', { className: 'range-span', style: { left: left + '%', width: width + '%' } }),
      h('span', { className: 'range-marker', style: { left: markerPct + '%' }, 'data-label': 'Asking' })
    ),
    h('div', { className: 'range-labels' },
      h('span', null, moneyShort(min)),
      h('span', null, 'Comparable range'),
      h('span', null, moneyShort(max))
    )
  );
}
