import { h, React, Button, Field, TextInput, NumberInput, Select, Textarea, Panel, Badge, Empty, Notice } from '../ui/components.js';
import { useApp } from '../core/context.js';
import { money, num } from '../core/format.js';

const BLANK = {
  make: '', model: '', year: '', price: '', mileage: '',
  fuel: '', transmission: '', engine: '', power: '', body: '', notes: ''
};

const ROWS = [
  ['Model year', 'year'],
  ['Price (as asked)', 'price'],
  ['Mileage', 'mileage'],
  ['Fuel', 'fuel'],
  ['Transmission', 'transmission'],
  ['Engine', 'engine'],
  ['Power', 'power'],
  ['Body type', 'body'],
  ['Notes', 'notes']
];

function display(key, value) {
  if (value === '' || value === null || typeof value === 'undefined') return '—';
  if (key === 'price') {
    const n = num(value);
    return n === null ? value : money(n);
  }
  if (key === 'mileage') {
    const n = num(value);
    return n === null ? value : n.toLocaleString('en-US') + ' km';
  }
  if (key === 'engine') {
    const n = num(value);
    return n === null ? value : n.toLocaleString('en-US') + ' cc';
  }
  if (key === 'power') {
    const n = num(value);
    return n === null ? value : n + ' hp';
  }
  return value;
}

export function ComparePage() {
  const app = useApp();
  const [draft, setDraft] = React.useState(null);
  const [error, setError] = React.useState('');
  const full = app.compare.length >= 4;

  function startAdd() {
    if (full) { app.notify('You can compare up to four cars'); return; }
    setError('');
    setDraft(Object.assign({}, BLANK));
  }

  function setField(key, value) {
    const numeric = ['year', 'price', 'mileage', 'engine', 'power'];
    if (numeric.indexOf(key) !== -1 && value !== '') {
      const n = Number(value);
      if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) return;
    }
    setDraft(Object.assign({}, draft, { [key]: value }));
  }

  function save() {
    if (!draft.make.trim() && !draft.model.trim()) {
      setError('Add at least a make or a model so you can tell the cars apart.');
      return;
    }
    const numeric = ['year', 'price', 'mileage', 'engine', 'power'];
    for (let i = 0; i < numeric.length; i += 1) {
      const value = draft[numeric[i]];
      if (value !== '' && value != null) {
        const n = Number(value);
        if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) {
          setError('Please enter valid, non-negative values for numeric fields.');
          return;
        }
      }
    }
    if (!draft.id && app.compare.length >= 4) {
      setError('You can compare up to four cars. Remove one first.');
      return;
    }
    const entry = Object.assign({}, draft, { id: draft.id || 'cmp-' + Date.now() });
    app.setCompare(draft.id ? app.compare.map((car) => (car.id === entry.id ? entry : car)) : app.compare.concat([entry]));
    setDraft(null);
    setError('');
    app.notify(draft.id ? 'Car updated' : 'Car added to comparison');
  }

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Manual comparison'),
          h('h1', null, 'Four cars. One table.'),
          h('p', null, 'Enter the details yourself — from the advert, the documents or a test drive. QUA does not look anything up and does not verify it. Rows that differ are highlighted.')
        ),
        h('div', { className: 'row' },
          h(Button, { onClick: startAdd, disabled: full || Boolean(draft), icon: 'plus' }, full ? 'Four cars is the limit' : 'Add a car'),
          app.compare.length ? h(Button, { variant: 'danger', onClick: () => { app.setCompare([]); app.notify('Comparison cleared'); } }, 'Clear all') : null
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        draft ? h(Panel, { className: 'compare-form' },
          h('div', { className: 'row row--between' },
            h('div', null,
              h('span', { className: 'kicker' }, draft.id ? 'Edit car' : 'New car'),
              h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, draft.id ? 'Update the details' : 'Add a car to compare')
            ),
            h(Button, { variant: 'quiet', size: 'sm', onClick: () => { setDraft(null); setError(''); } }, 'Close')
          ),
          h('div', { className: 'grid' },
            h(Field, { id: 'c-make', label: 'Make' }, h(TextInput, { id: 'c-make', value: draft.make, placeholder: 'Toyota', onChange: (v) => setField('make', v) })),
            h(Field, { id: 'c-model', label: 'Model' }, h(TextInput, { id: 'c-model', value: draft.model, placeholder: 'Corolla Altis', onChange: (v) => setField('model', v) })),
            h(Field, { id: 'c-year', label: 'Model year' }, h(NumberInput, { id: 'c-year', value: draft.year, min: 1980, max: 2100, placeholder: '2019', onChange: (v) => setField('year', v) })),
            h(Field, { id: 'c-price', label: 'Price (PKR)' }, h(NumberInput, { id: 'c-price', value: draft.price, placeholder: 'as asked', onChange: (v) => setField('price', v) })),
            h(Field, { id: 'c-mileage', label: 'Mileage (km)' }, h(NumberInput, { id: 'c-mileage', value: draft.mileage, placeholder: '48000', onChange: (v) => setField('mileage', v) })),
            h(Field, { id: 'c-engine', label: 'Engine (cc)' }, h(NumberInput, { id: 'c-engine', value: draft.engine, placeholder: '1500', onChange: (v) => setField('engine', v) })),
            h(Field, { id: 'c-power', label: 'Power (hp)' }, h(NumberInput, { id: 'c-power', value: draft.power, placeholder: '121', onChange: (v) => setField('power', v) })),
            h(Field, { id: 'c-fuel', label: 'Fuel' }, h(Select, { id: 'c-fuel', value: draft.fuel, options: [['', '—'], 'Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG', 'LPG'], onChange: (v) => setField('fuel', v) })),
            h(Field, { id: 'c-trans', label: 'Transmission' }, h(Select, { id: 'c-trans', value: draft.transmission, options: [['', '—'], 'Automatic', 'Manual'], onChange: (v) => setField('transmission', v) })),
            h(Field, { id: 'c-body', label: 'Body type' }, h(Select, { id: 'c-body', value: draft.body, options: [['', '—'], 'Sedan', 'Hatchback', 'SUV', 'Van', 'Pickup', 'Coupe'], onChange: (v) => setField('body', v) }))
          ),
          h('div', { className: 'compare-notes' },
            h(Field, { id: 'c-notes', label: 'Notes' },
              h(Textarea, { id: 'c-notes', value: draft.notes, rows: 4, placeholder: 'Condition, seller claims, what your mechanic found…', onChange: (v) => setField('notes', v) })
            )
          ),
          error ? h('p', { className: 'field__error', role: 'alert' }, error) : null,
          h('div', { className: 'row', style: { marginTop: '16px' } },
            h(Button, { onClick: save }, draft.id ? 'Save changes' : 'Add to comparison'),
            h(Button, { variant: 'ghost', onClick: () => { setDraft(null); setError(''); } }, 'Cancel')
          )
        ) : null,

        app.compare.length < 2
          ? h(Empty, {
              icon: 'scale',
              title: app.compare.length ? 'One more car to compare' : 'Add two cars to start comparing',
              text: 'QUA keeps no car database. Add the cars you are actually considering, and the table shows where they differ.',
              action: h(Button, { onClick: startAdd, disabled: full || Boolean(draft), icon: 'plus' }, 'Add a car')
            })
          : h('div', { className: 'table-wrap' },
              h('table', { className: 'data-table' },
                h('thead', null, h('tr', null,
                  h('th', { scope: 'col' }, h('span', { className: 'sr-only' }, 'Attribute')),
                  app.compare.map((car) => h('th', { key: car.id, scope: 'col' },
                    h('div', { className: 'col-head' },
                      h('b', null, [car.make, car.model].filter(Boolean).join(' ') || 'Unnamed car'),
                      h('span', { className: 'muted' }, car.year ? 'Model year ' + car.year : 'No year'),
                      h('div', { className: 'row', style: { gap: '5px' } },
                        h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setError(''); setDraft(Object.assign({}, car)); } }, 'Edit'),
                        h(Button, { size: 'sm', variant: 'danger', onClick: () => { app.setCompare(app.compare.filter((item) => item.id !== car.id)); app.notify('Removed from comparison'); } }, 'Remove')
                      )
                    )
                  ))
                )),
                h('tbody', null, ROWS.map((row) => {
                  const key = row[1];
                  const values = app.compare.map((car) => display(key, car[key]));
                  const differs = new Set(values.map(String)).size > 1;
                  return h('tr', { key, className: differs ? 'is-diff' : '' },
                    h('th', { scope: 'row' }, row[0]),
                    values.map((value, index) => h('td', { key: app.compare[index].id, className: key === 'notes' ? 'notes' : '' }, value))
                  );
                }))
              )
            ),
        h(Notice, { tone: 'warn' },
          h('b', null, 'Your data stays here. '),
          'Comparison rows are stored only in this browser. QUA cannot verify them. Check every detail against the car’s documents and a mechanic’s inspection before you pay.'
        ),
        h('div', { className: 'row', style: { marginTop: '18px' } },
          h(Button, { href: '#ownership', variant: 'ghost', icon: 'calc' }, 'Work out ownership cost'),
          h(Button, { href: '#checklist', variant: 'ghost', icon: 'check' }, 'Open inspection checklist')
        )
      )
    )
  );
}
