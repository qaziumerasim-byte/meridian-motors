import { h, Button, Badge, Notice } from '../ui/components.js';
import { useApp } from '../core/context.js';

const Q = window.QUA;

export function ChecklistPage() {
  const app = useApp();
  const all = [];
  Q.checklist.forEach((group) => group.items.forEach((item) => all.push(item.id)));
  const done = all.filter((id) => app.checks[id]).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;

  function toggle(id) {
    const next = Object.assign({}, app.checks);
    if (next[id]) delete next[id];
    else next[id] = true;
    app.setChecks(next);
  }

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Inspection & buying checklist'),
          h('h1', null, 'Walk up with a plan.'),
          h('p', null, 'Forty-one checks across documents, exterior, interior, engine, test drive and paperwork. Ticks are saved in this browser so you can close the tab and return at the viewing.')
        ),
        h('div', { className: 'row' },
          h(Badge, { tone: 'gold' }, done + ' / ' + all.length + ' done'),
          h(Button, { variant: 'ghost', size: 'sm', onClick: () => { app.setChecks({}); app.notify('Checklist reset'); } }, 'Reset all')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'panel', style: { marginBottom: '20px' } },
          h('div', { className: 'progress' },
            h('div', { className: 'row row--between' }, h('b', null, done + ' of ' + all.length + ' checks done'), h('span', { className: 'muted small' }, pct + '%')),
            h('div', { className: 'progress__track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
              h('div', { className: 'progress__fill', style: { width: pct + '%' } })
            )
          )
        ),
        h('div', { className: 'stack' }, Q.checklist.map((group) => {
          const groupDone = group.items.filter((item) => app.checks[item.id]).length;
          return h('section', { key: group.id, className: 'check-group' },
            h('h3', null, group.title, h('span', null, groupDone + '/' + group.items.length)),
            group.items.map((item) => {
              const checked = Boolean(app.checks[item.id]);
              return h('label', { key: item.id, className: 'check-item' + (checked ? ' is-done' : '') },
                h('input', { type: 'checkbox', checked, onChange: () => toggle(item.id) }),
                h('span', null, item.text)
              );
            })
          );
        })),
        h(Notice, { tone: 'warn' },
          h('b', null, 'A checklist is not a warranty. '),
          'It helps you look in the right places. For an expensive car, pay a qualified mechanic or a professional inspection service before you commit.'
        ),
        h('div', { className: 'row', style: { marginTop: '18px' } },
          h(Button, { href: '#truth', variant: 'ghost', icon: 'shield' }, 'Test the seller’s claims'),
          h(Button, { href: '#vision', variant: 'ghost', icon: 'eye' }, 'Photo observations')
        )
      )
    )
  );
}
