import { h, React, Field, TextInput, NumberInput, Select, Button, Chip } from '../ui/components.js';
import { PRESETS, ADVANCED_DEFAULTS } from '../core/finder.js';
import { num } from '../core/format.js';

const Q = window.QUA;

export function FinderForm(props) {
  const criteria = props.criteria;
  const [advanced, setAdvanced] = React.useState(false);
  const [error, setError] = React.useState('');

  function set(key, value) {
    props.setCriteria(Object.assign({}, criteria, { [key]: value }));
    if (error) setError('');
  }

  function submit(event) {
    event.preventDefault();
    const min = num(criteria.budgetMin);
    const max = num(criteria.budgetMax);
    if ((min !== null && min < 0) || (max !== null && max < 0)) {
      setError('Budgets cannot be negative. Enter zero or a positive amount.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      setError('Minimum budget cannot be greater than maximum budget. Please correct the values and try again.');
      return;
    }
    const from = num(criteria.yearFrom);
    const to = num(criteria.yearTo);
    if (from !== null && to !== null && from > to) {
      setError('The “year from” value cannot be later than the “year to” value.');
      return;
    }
    setError('');
    props.onSubmit(Object.assign({}, criteria));
  }

  function reset() {
    props.setCriteria(Object.assign({}, Q.empty, ADVANCED_DEFAULTS));
    props.onReset();
    setError('');
  }

  return h('form', { className: 'finder-form', onSubmit: submit, noValidate: true },
    h('div', { className: 'field' },
      h('span', { className: 'field__label' }, 'Budget'),
      h('div', { className: 'finder-form__budget' },
        h(NumberInput, {
          id: 'budget-min', value: criteria.budgetMin, min: 0, placeholder: 'Minimum (PKR)',
          ariaLabel: 'Minimum budget in PKR',
          onChange: (value) => set('budgetMin', value)
        }),
        h(NumberInput, {
          id: 'budget-max', value: criteria.budgetMax, min: 0, placeholder: 'Maximum (PKR)',
          ariaLabel: 'Maximum budget in PKR',
          onChange: (value) => set('budgetMax', value)
        })
      ),
      h('div', { className: 'presets' }, PRESETS.map((preset) => h('button', {
        key: preset[1],
        type: 'button',
        className: 'preset',
        onClick: () => set('budgetMax', String(preset[1]))
      }, preset[0]))),
      error ? h('p', { className: 'field__error', role: 'alert' }, error) : null
    ),

    h('div', { className: 'field-row' },
      h(Field, { id: 'finder-make', label: 'Make' },
        h(TextInput, {
          id: 'finder-make', value: criteria.make, placeholder: 'Toyota, Honda, Suzuki…',
          onChange: (value) => set('make', value)
        })
      ),
      h(Field, { id: 'finder-model', label: 'Model (optional)' },
        h(TextInput, {
          id: 'finder-model', value: criteria.model, placeholder: 'Corolla, City, Alto…',
          onChange: (value) => set('model', value)
        })
      )
    ),

    h('div', { className: 'field-row' },
      h(Field, { id: 'finder-city', label: 'City' },
        h(Select, {
          id: 'finder-city', value: criteria.city,
          options: Q.cities.map((city) => [city.slug, city.name]),
          onChange: (value) => set('city', value)
        })
      ),
      h(Field, { id: 'finder-mileage', label: 'Maximum mileage' },
        h(NumberInput, {
          id: 'finder-mileage', value: criteria.mileageMax, min: 0, placeholder: 'e.g. 90000',
          onChange: (value) => set('mileageMax', value)
        })
      )
    ),

    h('button', {
      type: 'button',
      className: 'button button--quiet button--sm',
      onClick: () => setAdvanced(!advanced),
      'aria-expanded': advanced
    }, advanced ? 'Hide advanced filters' : 'Advanced filters', h('span', { style: { transform: advanced ? 'rotate(180deg)' : 'none', transition: 'transform 160ms' } }, '⌄')),

    advanced ? h('div', { className: 'finder-form__section' },
      h('div', { className: 'field-row' },
        h(Field, { id: 'finder-year-from', label: 'Model year from' },
          h(NumberInput, {
            id: 'finder-year-from', value: criteria.yearFrom, min: 1980, max: 2100, placeholder: 'e.g. 2015',
            onChange: (value) => set('yearFrom', value)
          })
        ),
        h(Field, { id: 'finder-year-to', label: 'Model year to' },
          h(NumberInput, {
            id: 'finder-year-to', value: criteria.yearTo, min: 1980, max: 2100, placeholder: 'e.g. 2023',
            onChange: (value) => set('yearTo', value)
          })
        )
      ),
      h('div', { className: 'field-row field-row--3' },
        h(Field, { id: 'finder-fuel', label: 'Fuel' },
          h(Select, { id: 'finder-fuel', value: criteria.fuel, options: Q.fuels, onChange: (value) => set('fuel', value) })
        ),
        h(Field, { id: 'finder-trans', label: 'Transmission' },
          h(Select, { id: 'finder-trans', value: criteria.transmission, options: Q.transmissions, onChange: (value) => set('transmission', value) })
        ),
        h(Field, { id: 'finder-body', label: 'Body type' },
          h(Select, { id: 'finder-body', value: criteria.body, options: Q.bodies, onChange: (value) => set('body', value) })
        )
      )
    ) : null,

    h('div', { className: 'row', style: { marginTop: '4px' } },
      h(Button, { type: 'submit', icon: 'search' }, 'Prepare my searches'),
      h(Button, { variant: 'ghost', onClick: reset }, 'Reset')
    ),
    h('div', { className: 'row' },
      h(Chip, null, 'No listings hosted'),
      h(Chip, null, 'Links open PakWheels / OLX'),
      h(Chip, null, 'Your filters stay in this browser')
    )
  );
}
