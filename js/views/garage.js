import { h, React, Button, Field, TextInput, NumberInput, Select, Textarea, Panel, Badge, Empty, Notice, Tabs, Icon } from '../ui/components.js';
import { useApp } from '../core/context.js';
import { SavedSearches } from './saved-searches.js';
import { blankCar, normalizeCar, carTitle, STATUSES, planSummary } from '../core/garage.js';
import { KEYS, readJSON, writeJSON, downloadJSON, parseExport } from '../core/storage.js';
import { money, num, todayISO, dateLabel } from '../core/format.js';
import { planProgress } from '../core/ownership.js';

function emptyPlan() {
  return { target: '', saved: '', monthly: '', date: '' };
}

export function GaragePage() {
  const app = useApp();
  const [tab, setTab] = React.useState('cars');
  const [draft, setDraft] = React.useState(null);
  const [inspectionNote, setInspectionNote] = React.useState('');
  const [plan, setPlan] = React.useState(() => Object.assign(emptyPlan(), readJSON(KEYS.plan, {})));
  const [importError, setImportError] = React.useState('');

  React.useEffect(() => {
    writeJSON(KEYS.plan, plan);
  }, [plan]);

  const cars = app.garage;
  const full = app.compare.length >= 4;

  function startAdd() {
    setDraft(blankCar());
    setInspectionNote('');
  }

  function startEdit(car) {
    setDraft(Object.assign({}, car, { inspections: (car.inspections || []).slice() }));
    setInspectionNote('');
  }

  function setField(key, value) {
    if (['year', 'price', 'mileage'].indexOf(key) !== -1 && value !== '') {
      const n = Number(value);
      if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) return;
    }
    setDraft(Object.assign({}, draft, { [key]: value }));
  }

  function save() {
    if (!draft.make.trim() && !draft.model.trim()) {
      app.notify('Add at least a make or a model');
      return;
    }
    const numeric = ['year', 'price', 'mileage'];
    for (let i = 0; i < numeric.length; i += 1) {
      const value = draft[numeric[i]];
      if (value !== '' && value != null) {
        const n = Number(value);
        if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) {
          app.notify('Numeric fields must be positive numbers');
          return;
        }
      }
    }
    const entry = normalizeCar(Object.assign({}, draft, { updatedAt: new Date().toISOString() }));
    const exists = cars.some((car) => car.id === entry.id);
    app.setGarage(exists ? cars.map((car) => (car.id === entry.id ? entry : car)) : [entry].concat(cars));
    setDraft(null);
    app.notify(exists ? 'Vehicle updated' : 'Vehicle added to Garage');
  }

  function remove(car) {
    app.setGarage(cars.filter((item) => item.id !== car.id));
    app.notify('Vehicle removed');
  }

  function compare(car) {
    if (full) {
      app.notify('You can compare up to four cars');
      return;
    }
    const entry = {
      id: 'cmp-' + car.id,
      make: car.make, model: car.model, year: car.year, price: car.price,
      mileage: car.mileage, fuel: '', transmission: '', engine: '', power: '',
      body: '', notes: car.notes
    };
    app.setCompare(app.compare.concat([entry]));
    app.notify('Added to comparison');
  }

  function addInspection() {
    const note = inspectionNote.trim();
    if (!note) return;
    const inspections = (draft.inspections || []).concat([{ id: 'i' + Date.now(), date: todayISO(), note }]);
    setDraft(Object.assign({}, draft, { inspections }));
    setInspectionNote('');
  }

  function removeInspection(id) {
    setDraft(Object.assign({}, draft, { inspections: (draft.inspections || []).filter((item) => item.id !== id) }));
  }

  function runSaved(item) {
    app.setFinderSeed({ criteria: Object.assign({}, item.criteria), at: Date.now() });
    app.go('find');
  }

  function exportAll() {
    downloadJSON('qua-garage-' + todayISO() + '.json', {
      version: 2,
      exportedAt: new Date().toISOString(),
      garage: cars,
      plan,
      saved: app.saved,
      compare: app.compare,
      checklist: app.checks
    });
  }

  function importAll(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = parseExport(String(reader.result));
        if (Array.isArray(data.garage)) app.setGarage(data.garage.map(normalizeCar).slice(0, 50));
        if (data.plan) setPlan(Object.assign(emptyPlan(), data.plan));
        if (Array.isArray(data.saved)) app.setSaved(data.saved.slice(0, 12));
        if (Array.isArray(data.compare)) app.setCompare(data.compare.slice(0, 4));
        if (data.checklist && typeof data.checklist === 'object') app.setChecks(data.checklist);
        setImportError('');
        app.notify('Garage restored from backup');
      } catch (error) {
        setImportError('That file is not a valid QUA Garage export.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  const summary = planSummary(plan);
  const progress = planProgress({ target: plan.target, saved: plan.saved, monthly: plan.monthly });

  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Personal Garage'),
          h('h1', null, 'Your shortlist, in one place.'),
          h('p', null, 'Cars, comparisons, saved searches, inspections and a purchase plan. Everything stays in this browser — no account, no server copy.')
        ),
        h('div', { className: 'row' },
          h(Button, { onClick: startAdd, icon: 'plus' }, 'Add a car'),
          h(Button, { variant: 'ghost', onClick: exportAll, icon: 'file' }, 'Export')
        )
      )
    ),

    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h(Tabs, {
          value: tab,
          onChange: setTab,
          label: 'Garage sections',
          items: [
            { value: 'cars', label: 'Vehicles (' + cars.length + ')' },
            { value: 'compare', label: 'Comparisons (' + app.compare.length + ')' },
            { value: 'searches', label: 'Searches (' + app.saved.length + ')' },
            { value: 'plan', label: 'Purchase plan' }
          ]
        }),

        draft ? h(Panel, { className: 'garage-form', style: { marginTop: '18px' } },
          h('div', { className: 'row row--between' },
            h('div', null,
              h('span', { className: 'kicker' }, draft.id ? 'Edit vehicle' : 'New vehicle'),
              h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, draft.id ? carTitle(draft) : 'Add a car you are considering')
            ),
            h(Button, { variant: 'quiet', size: 'sm', onClick: () => setDraft(null) }, 'Close')
          ),
          h('div', { className: 'field-row' },
            h(Field, { id: 'g-make', label: 'Make' }, h(TextInput, { id: 'g-make', value: draft.make, placeholder: 'Toyota', onChange: (v) => setField('make', v) })),
            h(Field, { id: 'g-model', label: 'Model' }, h(TextInput, { id: 'g-model', value: draft.model, placeholder: 'Corolla Altis', onChange: (v) => setField('model', v) })),
            h(Field, { id: 'g-year', label: 'Model year' }, h(NumberInput, { id: 'g-year', value: draft.year, min: 1980, max: 2100, placeholder: '2019', onChange: (v) => setField('year', v) }))
          ),
          h('div', { className: 'field-row field-row--3' },
            h(Field, { id: 'g-price', label: 'Asking price (PKR)' }, h(NumberInput, { id: 'g-price', value: draft.price, placeholder: 'as asked', onChange: (v) => setField('price', v) })),
            h(Field, { id: 'g-mileage', label: 'Mileage (km)' }, h(NumberInput, { id: 'g-mileage', value: draft.mileage, placeholder: '48000', onChange: (v) => setField('mileage', v) })),
            h(Field, { id: 'g-status', label: 'Status' }, h(Select, { id: 'g-status', value: draft.status, options: STATUSES, onChange: (v) => setField('status', v) }))
          ),
          h(Field, { id: 'g-link', label: 'Advert link (optional)' },
            h(TextInput, { id: 'g-link', value: draft.link, placeholder: 'https://…', onChange: (v) => setField('link', v) })
          ),
          h(Field, { id: 'g-notes', label: 'Notes' },
            h(Textarea, { id: 'g-notes', value: draft.notes, rows: 4, placeholder: 'Condition, seller claims, what your mechanic found…', onChange: (v) => setField('notes', v) })
          ),

          h('div', null,
            h('span', { className: 'field__label' }, 'Inspection history'),
            (draft.inspections || []).length
              ? h('div', { className: 'inspection-list' }, draft.inspections.map((item) => h('div', { key: item.id, className: 'inspection' },
                  h('b', null, dateLabel(item.date)),
                  h('span', null, item.note),
                  h('button', { type: 'button', className: 'button button--quiet button--sm', style: { marginTop: '6px' }, onClick: () => removeInspection(item.id) }, 'Remove')
                )))
              : h('p', { className: 'muted small', style: { marginTop: '6px' } }, 'No inspections logged yet.'),
            h('div', { className: 'row', style: { marginTop: '8px', alignItems: 'flex-end' } },
              h('div', { style: { flex: '1 1 240px' } },
                h(Field, { id: 'g-inspection', label: 'Add inspection note' },
                  h(TextInput, { id: 'g-inspection', value: inspectionNote, placeholder: 'e.g. Cold start checked, minor oil seep', onChange: setInspectionNote })
                )
              ),
              h(Button, { variant: 'ghost', size: 'sm', onClick: addInspection }, 'Add note')
            )
          ),

          h('div', { className: 'row', style: { marginTop: '4px' } },
            h(Button, { onClick: save }, draft.id ? 'Save changes' : 'Add to Garage'),
            h(Button, { variant: 'ghost', onClick: () => setDraft(null) }, 'Cancel'),
            h('span', { className: 'faint small' }, 'Stored in this browser only')
          )
        ) : null,

        tab === 'cars' ? h('div', { style: { marginTop: '18px' } },
          cars.length ? h('div', { className: 'garage-grid' }, cars.map((car) => h('div', { key: car.id, className: 'card vehicle-card' },
            h('div', { className: 'vehicle-card__top' },
              h('div', null,
                h('h3', null, carTitle(car)),
                h('span', { className: 'vehicle-card__sub' }, [car.year, car.mileage ? Number(car.mileage).toLocaleString('en-US') + ' km' : ''].filter(Boolean).join(' · ') || 'No year or mileage')
              ),
              h(Badge, { tone: car.status === 'Bought' ? 'ok' : car.status === 'Passed' ? 'bad' : 'gold' }, car.status)
            ),
            h('div', { className: 'vehicle-card__metrics' },
              h('div', { className: 'vehicle-card__metric' }, h('span', null, 'Asking'), h('b', null, car.price ? money(car.price) : '—')),
              h('div', { className: 'vehicle-card__metric' }, h('span', null, 'Inspections'), h('b', null, String((car.inspections || []).length)))
            ),
            car.notes ? h('p', { className: 'muted small', style: { margin: 0 } }, car.notes.slice(0, 160) + (car.notes.length > 160 ? '…' : '')) : null,
            (car.inspections || []).length ? h('div', { className: 'inspection-list' },
              h('div', { className: 'inspection' }, h('b', null, dateLabel(car.inspections[0].date)), h('span', null, car.inspections[0].note))
            ) : null,
            h('div', { className: 'vehicle-card__actions' },
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => startEdit(car) }, 'Edit'),
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => compare(car), disabled: full }, 'Compare'),
              car.link ? h(Button, { size: 'sm', variant: 'quiet', href: car.link, external: true, icon: 'external' }, 'Advert') : null,
              h(Button, { size: 'sm', variant: 'danger', onClick: () => remove(car) }, 'Remove')
            )
          ))) : h(Empty, {
            icon: 'garage',
            title: 'Your Garage is empty',
            text: 'Add the cars you are actually considering. They stay private in this browser.',
            action: h(Button, { onClick: startAdd, icon: 'plus' }, 'Add your first car')
          })
        ) : null,

        tab === 'compare' ? h('div', { style: { marginTop: '18px' } },
          app.compare.length
            ? h('div', { className: 'stack' },
                h('div', { className: 'garage-grid' }, app.compare.map((car) => h('div', { key: car.id, className: 'card vehicle-card' },
                  h('div', { className: 'vehicle-card__top' },
                    h('div', null, h('h3', null, [car.make, car.model].filter(Boolean).join(' ') || 'Unnamed car'), h('span', { className: 'vehicle-card__sub' }, car.year || 'No year')),
                    h(Badge, null, 'In comparison')
                  ),
                  h('div', { className: 'vehicle-card__metrics' },
                    h('div', { className: 'vehicle-card__metric' }, h('span', null, 'Price'), h('b', null, car.price ? money(car.price) : '—')),
                    h('div', { className: 'vehicle-card__metric' }, h('span', null, 'Mileage'), h('b', null, car.mileage ? Number(car.mileage).toLocaleString('en-US') + ' km' : '—'))
                  ),
                  h('div', { className: 'vehicle-card__actions' },
                    h(Button, { href: '#compare', size: 'sm', variant: 'ghost' }, 'Open table'),
                    h(Button, { size: 'sm', variant: 'danger', onClick: () => app.setCompare(app.compare.filter((item) => item.id !== car.id)) }, 'Remove')
                  )
                ))),
                h(Button, { href: '#compare', icon: 'scale' }, 'Open full comparison')
              )
            : h(Empty, {
                icon: 'scale',
                title: 'No cars in comparison',
                text: 'Add up to four cars from your Garage or from the Compare page.',
                action: h(Button, { href: '#compare' }, 'Open Compare')
              })
        ) : null,

        tab === 'searches' ? h('div', { style: { marginTop: '18px' } },
          h(SavedSearches, {
            saved: app.saved,
            onRun: runSaved,
            onDelete: (id) => app.setSaved(app.saved.filter((item) => item.id !== id)),
            notify: app.notify,
            action: h(Button, { href: '#find' }, 'Prepare a search')
          })
        ) : null,

        tab === 'plan' ? h('div', { className: 'own-layout', style: { marginTop: '18px' } },
          h(Panel, { className: 'own-panel' },
            h('div', null,
              h('span', { className: 'kicker' }, 'Purchase plan'),
              h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '4px' } }, 'Turn the target into a monthly number.')
            ),
            h('div', { className: 'own-form-grid' },
              h(Field, { id: 'p-target', label: 'Target budget (PKR)' }, h(NumberInput, { id: 'p-target', value: plan.target, onChange: (v) => setPlan(Object.assign({}, plan, { target: v })) })),
              h(Field, { id: 'p-saved', label: 'Saved so far (PKR)' }, h(NumberInput, { id: 'p-saved', value: plan.saved, onChange: (v) => setPlan(Object.assign({}, plan, { saved: v })) })),
              h(Field, { id: 'p-monthly', label: 'Monthly saving (PKR)' }, h(NumberInput, { id: 'p-monthly', value: plan.monthly, onChange: (v) => setPlan(Object.assign({}, plan, { monthly: v })) })),
              h(Field, { id: 'p-date', label: 'Target date (optional)' }, h(TextInput, { id: 'p-date', value: plan.date, placeholder: '2027-06', onChange: (v) => setPlan(Object.assign({}, plan, { date: v })) }))
            ),
            h('div', { className: 'progress', style: { marginTop: '18px' } },
              h('div', { className: 'row row--between' }, h('span', { className: 'small muted' }, 'Saved toward target'), h('b', { className: 'small' }, progress.progressPct.toFixed(0) + '%')),
              h('div', { className: 'progress__track' }, h('div', { className: 'progress__fill', style: { width: progress.progressPct + '%' } }))
            ),
            h(Notice, null, 'Saving is a plan, not a guarantee. Keep the purchase budget separate from your emergency fund.')
          ),
          h('div', { className: 'stack' },
            h('div', { className: 'own-kpis' },
              h('div', { className: 'stat stat--accent' }, h('span', { className: 'stat__label' }, 'Remaining'), h('b', { className: 'stat__value stat__value--mono' }, money(summary.remaining))),
              h('div', { className: 'stat' }, h('span', { className: 'stat__label' }, 'Months to target'), h('b', { className: 'stat__value' }, summary.months === null ? '—' : summary.months)),
              h('div', { className: 'stat' }, h('span', { className: 'stat__label' }, 'Monthly saving'), h('b', { className: 'stat__value stat__value--mono' }, money(summary.monthly)))
            ),
            h(Panel, null,
              h('h3', { style: { fontFamily: 'var(--font-ui)', fontSize: '0.85rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)' } }, 'Backup and restore'),
              h('p', { className: 'muted small', style: { marginTop: '8px' } }, 'Export a JSON backup of your Garage, comparisons, searches, checklist and plan. Keep it somewhere safe.'),
              h('div', { className: 'row', style: { marginTop: '12px' } },
                h(Button, { variant: 'ghost', onClick: exportAll, icon: 'file' }, 'Export JSON'),
                h('label', { className: 'button button--ghost', style: { cursor: 'pointer' } },
                  'Import JSON',
                  h('input', { type: 'file', accept: 'application/json', onChange: importAll, style: { display: 'none' } })
                ),
                h(Button, { variant: 'danger', onClick: () => {
                  if (window.confirm('Clear all Garage vehicles, comparisons, searches and checklist ticks? This cannot be undone.')) {
                    app.setGarage([]);
                    app.setCompare([]);
                    app.setSaved([]);
                    app.setChecks({});
                    app.notify('Garage cleared');
                  }
                } }, 'Clear all')
              ),
              importError ? h('p', { className: 'field__error' }, importError) : null
            )
          )
        ) : null
      )
    )
  );
}
