import { h, React, Button, Panel, Badge, Chip, Notice, Field, TextInput, Empty, Icon } from '../ui/components.js';
import { FinderForm } from './finder-form.js';
import { blankCriteria, resultsFor, criteriaSummary, criteriaBrief } from '../core/finder.js';
import { copyText } from '../core/clipboard.js';
import { useApp } from '../core/context.js';
import { uid } from '../core/format.js';

const Q = window.QUA;

export function FinderExperience(props) {
  const app = useApp();
  const [criteria, setCriteria] = React.useState(() => Object.assign({}, blankCriteria()));
  const [submitted, setSubmitted] = React.useState(null);
  const [savedName, setSavedName] = React.useState('');

  React.useEffect(() => {
    if (!app.finderSeed) return;
    setCriteria(Object.assign({}, blankCriteria(), app.finderSeed.criteria));
    setSubmitted(Object.assign({}, blankCriteria(), app.finderSeed.criteria));
    app.setFinderSeed(null);
    window.setTimeout(() => {
      const node = document.getElementById('finder-results');
      if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, [app.finderSeed]);

  function submit(next) {
    setSubmitted(next);
    window.setTimeout(() => {
      const node = document.getElementById('finder-results');
      if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  function reset() {
    setSubmitted(null);
    setSavedName('');
  }

  function save() {
    const name = savedName.trim();
    if (!name) {
      app.notify('Give this search a name first');
      return;
    }
    const entry = {
      id: uid('search'),
      name: name.slice(0, 60),
      criteria: Object.assign({}, submitted),
      createdAt: new Date().toISOString()
    };
    app.setSaved([entry].concat(app.saved).slice(0, 12));
    setSavedName('');
    app.notify('Search saved to this browser');
  }

  const results = submitted ? resultsFor(submitted) : [];
  const brief = submitted ? criteriaBrief(submitted) : '';

  return h('div', null,
    h('div', { className: props.mode === 'home' ? 'finder-band' : '' },
      h('div', { className: props.mode === 'home' ? 'wrap' : '' },
        h(Panel, { className: 'finder-band__panel' },
          h('div', { className: 'row row--between', style: { marginBottom: '18px' } },
            h('div', null,
              h('span', { className: 'kicker' }, props.mode === 'home' ? 'Smart Car Finder' : 'Search builder'),
              h('h2', { style: { fontSize: 'var(--step-2)', marginTop: '6px' } }, 'Tell QUA what you need.'),
              h('p', { className: 'muted small', style: { marginTop: '6px', marginBottom: 0 } }, 'Six fields are usually enough. QUA prepares the marketplace search; you stay in control of the deal.')
            ),
            h(Badge, { tone: 'gold' }, 'Free · no account')
          ),
          h(FinderForm, { criteria, setCriteria, onSubmit: submit, onReset: reset })
        )
      )
    ),

    submitted ? h('div', { className: 'results', id: 'finder-results' },
      h('div', { className: 'section-head', style: { marginBottom: '20px' } },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Prepared searches'),
          h('h2', null, 'Your search, ready to open.'),
          h('p', null, criteriaSummary(submitted))
        ),
        h('div', { className: 'row' },
          h(Button, {
            variant: 'ghost', size: 'sm', icon: 'copy',
            onClick: () => copyText(brief, (ok) => app.notify(ok ? 'Search brief copied' : 'Copy failed — select the text instead'))
          }, 'Copy brief')
        )
      ),
      h('div', { className: 'result-grid' }, results.map((result) => h('div', { key: result.id, className: 'card market-card' },
        h('div', { className: 'market-card__head' },
          h('b', null, result.name),
          h('span', null, result.id === 'olx' ? 'Classifieds' : 'Marketplace')
        ),
        h('p', { className: 'muted small', style: { margin: 0 } }, result.tag),
        h('div', { className: 'chips' },
          result.carried.length
            ? result.carried.map((label) => h(Chip, { key: label, on: true }, label))
            : h(Chip, null, 'No filters in the link')
        ),
        h('div', { className: 'url-box', title: result.url }, result.url),
        h('div', { className: 'row' },
          h(Button, { href: result.url, external: true, icon: 'external' }, 'Open on ' + result.name),
          h(Button, {
            variant: 'ghost', size: 'sm', icon: 'copy',
            onClick: () => copyText(result.url, (ok) => app.notify(ok ? result.name + ' link copied' : 'Copy failed — copy the URL above'))
          }, 'Copy link')
        ),
        result.pending.length
          ? h('div', null,
              h('div', { className: 'field__label', style: { marginBottom: '7px' } }, 'Set these on the site'),
              h('ul', { className: 'result-list' }, result.pending.map((item) => h('li', { key: item }, item)))
            )
          : h('p', { className: 'muted small', style: { margin: 0 } }, 'Everything you chose is carried in this link.')
      ))),
      h(Notice, null,
        h('b', null, 'How these links work. '),
        'QUA passes your filters in each marketplace’s own search format. PakWheels accepts city, make, model, budget, year and mileage. OLX accepts city, make, model, budget, year, mileage and transmission; fuel and body type stay in the list above for you to set on OLX. QUA cannot guarantee how a marketplace applies a filter — check the filter bar when the page opens.'
      ),
      h(Panel, { className: 'results__save', style: { marginTop: '18px' } },
        h('div', { className: 'row row--between' },
          h('div', null,
            h('h3', { style: { fontFamily: 'var(--font-ui)', fontSize: '0.95rem', marginBottom: '4px' } }, 'Save this search'),
            h('p', { className: 'muted small', style: { margin: 0 } }, 'Saved in this browser only. No account, no email.')
          ),
          h('div', { className: 'save-row' },
            h(Field, { id: 'save-name', label: 'Search name' },
              h(TextInput, {
                id: 'save-name', value: savedName, placeholder: 'e.g. Family SUV, Lahore',
                onChange: setSavedName
              })
            ),
            h(Button, { onClick: save }, 'Save search')
          )
        )
      )
    ) : null
  );
}

export function FinderPage() {
  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Marketplace discovery'),
          h('h1', null, 'Find the right search.'),
          h('p', null, 'QUA turns your requirements into filtered PakWheels and OLX searches. It hosts no cars, sellers or prices — the marketplace does.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: 'gold' }, 'PakWheels + OLX'),
          h(Badge, null, 'No scraping')
        )
      )
    ),
    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' }, h(FinderExperience, { mode: 'page' }))
    )
  );
}
