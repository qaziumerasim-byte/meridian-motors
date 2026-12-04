/* ==========================================================================
   QUA — Your journey to the right car starts here.

   QUA hosts no vehicle listings. It takes the reader's requirements, builds
   matching searches for PakWheels and OLX Pakistan, and gets out of the way.
   Everything the reader enters (saved searches, comparison rows, checklist
   ticks) stays in this browser's localStorage. There is no backend.
   ========================================================================== */
(function () {
  'use strict';

  var React = window.React;
  var ReactDOM = window.ReactDOM;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;
  var h = React.createElement;
  var Q = window.QUA;

  /* ------------------------------------------------------------------ utils */

  function useLS(key, initial) {
    var state = useState(function () {
      try {
        var raw = window.localStorage.getItem(key);
        return raw === null ? initial : JSON.parse(raw);
      } catch (e) {
        return initial;
      }
    });
    var value = state[0];
    var setValue = state[1];
    useEffect(function () {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
    }, [key, value]);
    return [value, setValue];
  }

  function scrollToId(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function copyText(text, done) {
    function fallback() {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        done(ok);
      } catch (e) {
        done(false);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  function num(value) {
    if (value === '' || value == null) return null;
    var n = Number(value);
    if (isNaN(n) || !isFinite(n)) return null;
    return n;
  }

  function Icon(props) {
    return h('svg', {
      width: props.size || 18,
      height: props.size || 18,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': 'true'
    }, h('path', { d: props.d }));
  }

  var D = {
    sun: 'M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M17.7 6.3l1.4-1.4M4.9 19.1l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    moon: 'M21 14.5A8.5 8.5 0 0 1 9.5 3a8.5 8.5 0 1 0 11.5 11.5Z',
    menu: 'M3 6h18M3 12h18M3 18h18',
    close: 'M18 6 6 18M6 6l12 12',
    copy: 'M9 9h10v10H9zM5 15V5h10',
    check: 'm20 6-11 11-5-5',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    external: 'M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.3-4.3'
  };

  /* --------------------------------------------------------------- shared UI */

  function Field(props) {
    var id = props.id || ('f-' + props.label.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase());
    return h('div', { className: 'field' },
      h('label', { htmlFor: id }, props.label),
      props.children({ id: id })
    );
  }

  function TextInput(props) {
    return h('input', {
      id: props.id,
      type: props.type || 'text',
      inputMode: props.inputMode,
      value: props.value,
      placeholder: props.placeholder,
      min: props.min,
      max: props.max,
      step: props.step,
      'aria-label': props.ariaLabel,
      onChange: function (e) { props.onChange(e.target.value); }
    });
  }

  function SelectInput(props) {
    return h('select', {
      id: props.id,
      value: props.value,
      onChange: function (e) { props.onChange(e.target.value); }
    }, props.options.map(function (opt) {
      var value = Array.isArray(opt) ? opt[0] : opt;
      var label = Array.isArray(opt) ? opt[1] : opt;
      return h('option', { key: value, value: value }, label);
    }));
  }

  /* ------------------------------------------------------------------- app */

  function App() {
    var routeState = useState(function () {
      return window.location.hash.replace(/^#\/?/, '');
    });
    var route = routeState[0];
    var setRoute = routeState[1];

    var themeState = useState(function () {
      return document.documentElement.getAttribute('data-theme') || 'light';
    });
    var theme = themeState[0];
    var setTheme = themeState[1];

    var menuState = useState(false);
    var menuOpen = menuState[0];
    var setMenuOpen = menuState[1];

    var criteriaState = useState(function () { return Object.assign({}, Q.empty); });
    var criteria = criteriaState[0];
    var setCriteria = criteriaState[1];

    var submittedState = useState(null);
    var submitted = submittedState[0];
    var setSubmitted = submittedState[1];

    var savedState = useLS('qua_saved_searches', []);
    var saved = savedState[0];
    var setSaved = savedState[1];

    var compareState = useLS('qua_compare', []);
    var compare = compareState[0];
    var setCompare = compareState[1];

    var checksState = useLS('qua_checklist', {});
    var checks = checksState[0];
    var setChecks = checksState[1];

    var toastState = useState('');
    var toast = toastState[0];
    var setToast = toastState[1];
    var toastTimer = useRef(null);

    function notify(message) {
      setToast(message);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(function () { setToast(''); }, 2600);
    }

    useEffect(function () {
      document.documentElement.setAttribute('data-theme', theme);
      try { window.localStorage.setItem('qua_theme', theme); } catch (e) { /* ignore */ }
    }, [theme]);

    useEffect(function () {
      function onHash() {
        setRoute(window.location.hash.replace(/^#\/?/, ''));
        setMenuOpen(false);
        window.scrollTo(0, 0);
      }
      window.addEventListener('hashchange', onHash);
      return function () { window.removeEventListener('hashchange', onHash); };
    }, []);

    useEffect(function () {
      return function () {
        if (toastTimer.current) window.clearTimeout(toastTimer.current);
      };
    }, []);

    var go = function (next) {
      window.location.hash = next || '';
    };

    function runSaved(item) {
      setCriteria(Object.assign({}, Q.empty, item.criteria));
      setSubmitted(Object.assign({}, Q.empty, item.criteria));
      go('');
    }

    var page;
    if (route === 'compare') {
      page = h(Compare, { compare: compare, setCompare: setCompare, notify: notify, go: go });
    } else if (route === 'budget') {
      page = h(Budget);
    } else if (route === 'checklist') {
      page = h(Checklist, { checks: checks, setChecks: setChecks, notify: notify });
    } else if (route === 'safety') {
      page = h(Safety);
    } else if (route === 'about') {
      page = h(About);
    } else {
      page = h(Home, {
        criteria: criteria,
        setCriteria: setCriteria,
        submitted: submitted,
        setSubmitted: setSubmitted,
        saved: saved,
        setSaved: setSaved,
        runSaved: runSaved,
        notify: notify,
        go: go
      });
    }

    var navItems = [
      ['', 'Find a car'],
      ['compare', 'Compare'],
      ['budget', 'Budget'],
      ['checklist', 'Checklist'],
      ['safety', 'Safety'],
      ['about', 'About']
    ];

    return h('div', null,
      h('header', { className: 'hd' },
        h('div', { className: 'wrap hd-in' },
          h('a', { href: '#', className: 'brand', 'aria-label': 'QUA home' },
            h('b', null, 'QUA'),
            h('small', null, 'Journey to the right car')
          ),
          h('button', {
            className: 'icon-btn burger',
            'aria-label': menuOpen ? 'Close menu' : 'Open menu',
            'aria-expanded': menuOpen,
            onClick: function () { setMenuOpen(!menuOpen); }
          }, h(Icon, { d: menuOpen ? D.close : D.menu })),
          h('nav', { className: 'nav' + (menuOpen ? ' open' : ''), 'aria-label': 'Main' },
            navItems.map(function (item) {
              var active = route === item[0] || (item[0] === '' && route === '');
              return h('a', {
                key: item[0] || 'home',
                href: '#' + item[0],
                className: active ? 'on' : '',
                'aria-current': active ? 'page' : null
              }, item[1],
                item[0] === 'compare' && compare.length ? h('span', { className: 'count' }, compare.length) : null
              );
            })
          ),
          h('button', {
            className: 'icon-btn',
            'aria-label': theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
            'aria-pressed': theme === 'dark',
            title: theme === 'dark' ? 'Light theme' : 'Dark theme',
            onClick: function () { setTheme(theme === 'dark' ? 'light' : 'dark'); }
          }, h(Icon, { d: theme === 'dark' ? D.sun : D.moon }))
        )
      ),
      h('main', { id: 'main', tabIndex: -1 }, page),
      h(Footer, { go: go }),
      toast ? h('div', { className: 'toast', role: 'status', 'aria-live': 'polite' }, toast) : null
    );
  }

  /* ------------------------------------------------------------------ home */

  function Home(props) {
    var criteria = props.criteria;
    var setCriteria = props.setCriteria;

    function setField(key, value) {
      var next = Object.assign({}, criteria);
      next[key] = value;
      setCriteria(next);
    }

    function reset() {
      setCriteria(Object.assign({}, Q.empty));
      props.setSubmitted(null);
    }

    return h('div', null,
      h('section', { className: 'hero' },
        h('div', { className: 'wrap hero-in' },
          h('div', { className: 'hero-copy' },
            h('span', { className: 'eyebrow' }, 'Car discovery for Pakistan'),
            h('h1', null, 'Your journey to the right car starts here.'),
            h('p', null,
              'Tell QUA what you need. We turn your budget, city and preferences into ready-made searches on PakWheels and OLX Pakistan, so you spend your time on cars, not on filter panels.'),
            h('div', { className: 'hero-facts' },
              h('div', null, h('b', null, 'No listings'), h('span', null, 'QUA hosts no cars')),
              h('div', null, h('b', null, 'No sellers'), h('span', null, 'We never broker deals')),
              h('div', null, h('b', null, 'Free'), h('span', null, 'Nothing to sign up for'))
            )
          ),
          h('div', { className: 'panel finder-card' },
            h('h2', { style: { fontSize: '1.55rem', marginBottom: '4px' } }, 'Smart Car Finder'),
            h('p', { className: 'mu', style: { marginBottom: '18px' } }, 'Six fields is usually enough to start.'),
            h(FinderForm, {
              criteria: criteria,
              setField: setField,
              reset: reset,
              submitted: props.submitted,
              setSubmitted: props.setSubmitted,
              notify: props.notify
            })
          )
        )
      ),

      h('section', { className: 'sec' },
        h('div', { className: 'wrap' },
          props.submitted ? h(Destinations, {
            criteria: props.submitted,
            saved: props.saved,
            setSaved: props.setSaved,
            notify: props.notify,
            go: props.go
          }) : null,
          h('div', { style: { marginTop: props.submitted ? '44px' : '0' } },
            h('div', { className: 'sec-hd' },
              h('div', null,
                h('h2', null, 'Saved searches'),
                h('p', null, 'Keep a handful of good starting points. They stay in this browser and can be re-run any time.')
              )
            ),
            h(SavedSearches, {
              saved: props.saved,
              setSaved: props.setSaved,
              runSaved: props.runSaved,
              notify: props.notify
            })
          )
        )
      ),

      h('section', { className: 'sec', style: { background: 'var(--sf)', borderBlock: '1px solid var(--ln)' } },
        h('div', { className: 'wrap' },
          h('div', { className: 'sec-hd' },
            h('div', null,
              h('h2', null, 'How QUA works'),
              h('p', null, 'Three steps, and the marketplace does what it does best.')
            )
          ),
          h('div', { className: 'grid-3' },
            [
              ['01', 'Tell QUA what you need', 'Budget, make, model, city, year, mileage, fuel and transmission. Only the fields you care about.'],
              ['02', 'QUA prepares the searches', 'We build the right search for each marketplace and show you exactly what was carried in the link and what still needs setting.'],
              ['03', 'Continue on the marketplace', 'Open PakWheels or OLX and deal directly with the sellers there. QUA never sits between you and them.']
            ].map(function (step) {
              return h('div', { key: step[0], className: 'panel' },
                h('span', { className: 'badge' }, step[0]),
                h('h3', { style: { margin: '12px 0 8px' } }, step[1]),
                h('p', { className: 'mu mb0' }, step[2])
              );
            })
          )
        )
      ),

      h('section', { className: 'sec' },
        h('div', { className: 'wrap' },
          h('div', { className: 'callout' },
            h('b', null, 'What QUA is not. '),
            'QUA is not a dealership, a broker or a marketplace. It does not list cars, verify sellers, quote prices or take payments. Every listing you see is on PakWheels or OLX Pakistan, under their terms.'
          )
        )
      )
    );
  }

  function FinderForm(props) {
    var c = props.criteria;
    var field = props.setField;
    var errorState = useState('');
    var error = errorState[0];
    var setError = errorState[1];

    var presets = [
      ['Under Rs 25 lakh', 2500000],
      ['Up to Rs 40 lakh', 4000000],
      ['Up to Rs 60 lakh', 6000000],
      ['Up to Rs 1 crore', 10000000]
    ];

    function submit(event) {
      event.preventDefault();
      var min = num(c.budgetMin);
      var max = num(c.budgetMax);
      if (min !== null && max !== null && min > max) {
        setError('Minimum budget cannot be greater than maximum budget. Please correct the values and try again.');
        return;
      }
      setError('');
      props.setSubmitted(Object.assign({}, c));
      window.setTimeout(function () { scrollToId('destinations'); }, 60);
    }

    return h('form', { className: 'finder-form', onSubmit: submit },
      h('div', { className: 'field' },
        h('span', { className: 'field-label' }, 'Budget'),
        h('div', { className: 'field-row' },
          h(TextInput, {
            id: 'budget-min', type: 'number', inputMode: 'numeric', min: 0, placeholder: 'Minimum (PKR)',
            ariaLabel: 'Minimum budget in PKR',
            value: c.budgetMin, onChange: function (v) { field('budgetMin', v); setError(''); }
          }),
          h(TextInput, {
            id: 'budget-max', type: 'number', inputMode: 'numeric', min: 0, placeholder: 'Maximum (PKR)',
            ariaLabel: 'Maximum budget in PKR',
            value: c.budgetMax, onChange: function (v) { field('budgetMax', v); setError(''); }
          })
        ),
        error ? h('p', { className: 'mu', style: { color: 'var(--bad)', margin: '6px 0 0' }, role: 'alert' }, error) : null,
        h('div', { className: 'presets', style: { marginTop: '8px' } },
          presets.map(function (p) {
            return h('button', {
              key: p[1], type: 'button', className: 'preset',
              onClick: function () { field('budgetMax', String(p[1])); setError(''); }
            }, p[0]);
          })
        )
      ),

      h('div', { className: 'grid-2' },
        h(Field, { label: 'Make' }, function (p) {
          return h(TextInput, { id: p.id, placeholder: 'Toyota, Honda, Suzuki…', value: c.make, onChange: function (v) { field('make', v); } });
        }),
        h(Field, { label: 'Model (optional)' }, function (p) {
          return h(TextInput, { id: p.id, placeholder: 'Corolla, City, Alto…', value: c.model, onChange: function (v) { field('model', v); } });
        })
      ),

      h('div', { className: 'grid-2' },
        h(Field, { label: 'City' }, function (p) {
          return h(SelectInput, {
            id: p.id, value: c.city,
            options: Q.cities.map(function (city) { return [city.slug, city.name]; }),
            onChange: function (v) { field('city', v); }
          });
        }),
        h(Field, { label: 'Maximum mileage' }, function (p) {
          return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, placeholder: 'e.g. 90000', value: c.mileageMax, onChange: function (v) { field('mileageMax', v); } });
        })
      ),

      h('div', { className: 'grid-2' },
        h(Field, { label: 'Model year from' }, function (p) {
          return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 1980, max: 2100, placeholder: 'e.g. 2015', value: c.yearFrom, onChange: function (v) { field('yearFrom', v); } });
        }),
        h(Field, { label: 'Model year to' }, function (p) {
          return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 1980, max: 2100, placeholder: 'e.g. 2023', value: c.yearTo, onChange: function (v) { field('yearTo', v); } });
        })
      ),

      h('div', { className: 'grid-3' },
        h(Field, { label: 'Fuel' }, function (p) {
          return h(SelectInput, { id: p.id, value: c.fuel, options: Q.fuels, onChange: function (v) { field('fuel', v); } });
        }),
        h(Field, { label: 'Transmission' }, function (p) {
          return h(SelectInput, { id: p.id, value: c.transmission, options: Q.transmissions, onChange: function (v) { field('transmission', v); } });
        }),
        h(Field, { label: 'Body type' }, function (p) {
          return h(SelectInput, { id: p.id, value: c.body, options: Q.bodies, onChange: function (v) { field('body', v); } });
        })
      ),

      h('div', { className: 'row', style: { marginTop: '4px' } },
        h('button', { type: 'submit', className: 'btn' }, h(Icon, { d: D.search }), 'Prepare my searches'),
        h('button', { type: 'button', className: 'btn ghost', onClick: props.reset }, 'Reset')
      )
    );
  }

  /* ------------------------------------------------------------ destinations */

  function pendingFor(marketplace, c) {
    var out = [];
    if (marketplace === 'olx') {
      if (c.make && !Q.olxMakeId(c.make)) out.push('Make: ' + Q.displayCase(c.make) + ' (not in OLX’s make list)');
      if (c.city && !Q.olxCityGeo(c.city)) out.push('City: ' + Q.cityName(c.city));
      if (c.model && !c.make) out.push('Model: ' + Q.displayCase(c.model) + ' (add a make to link it directly)');
      if (c.fuel && c.fuel !== 'Any') out.push('Fuel: ' + c.fuel);
      if (c.body && c.body !== 'Any') out.push('Body type: ' + c.body);
      return out;
    }
    if (c.fuel && c.fuel !== 'Any') out.push('Fuel: ' + c.fuel);
    if (c.transmission && c.transmission !== 'Any') out.push('Transmission: ' + c.transmission);
    if (c.body && c.body !== 'Any') out.push('Body type: ' + c.body);
    if (c.model && !c.make) out.push('Model: ' + Q.displayCase(c.model));
    return out;
  }

  function Destinations(props) {
    var c = props.criteria;
    var state = useState('');
    var savedName = state[0];
    var setSavedName = state[1];

    var carried = Q.carried(c);
    var brief = Q.brief(c);

    function save() {
      var name = savedName.trim();
      if (!name) {
        props.notify('Give this search a name first');
        return;
      }
      var entry = {
        id: 's' + Date.now(),
        name: name.slice(0, 60),
        criteria: Object.assign({}, c),
        createdAt: new Date().toISOString()
      };
      props.setSaved([entry].concat(props.saved).slice(0, 12));
      setSavedName('');
      props.notify('Search saved to this browser');
    }

    return h('div', { className: 'results', id: 'destinations' },
      h('div', { className: 'sec-hd' },
        h('div', null,
          h('h2', null, 'Your prepared searches'),
          h('p', null, Q.summarise(c) || 'Any car, anywhere in Pakistan')
        ),
        h('div', { className: 'row' },
          h('button', {
            className: 'btn ghost sm',
            onClick: function () {
              copyText(brief, function (ok) {
                props.notify(ok ? 'Search brief copied' : 'Copy failed — select the text instead');
              });
            }
          }, h(Icon, { d: D.copy, size: 16 }), 'Copy brief')
        )
      ),

      h('div', { className: 'mkt-grid' },
        Q.marketplaces.map(function (m) {
          var url = m.url(c);
          var pending = pendingFor(m.id, c);
          var carries = m.id === 'olx' ? carried.olx : carried.pakwheels;
          return h('div', { key: m.id, className: 'mkt' },
            h('div', { className: 'mkt-top' },
              h('b', null, m.name),
              h('span', null, m.id === 'pakwheels' ? 'Marketplace' : 'Classifieds')
            ),
            h('p', { className: 'mu', style: { margin: '0' } }, m.tag),
            h('div', { className: 'chips' },
              carries.length
                ? carries.map(function (label) { return h('span', { key: label, className: 'chip on' }, label); })
                : h('span', { className: 'chip' }, 'No filters in the link')
            ),
            h('div', { className: 'mkt-url', title: url }, url),
            h('div', { className: 'row' },
              h('a', {
                className: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer'
              }, 'Open on ' + m.name, h(Icon, { d: D.external, size: 16 })),
              h('button', {
                className: 'btn ghost sm',
                onClick: function () {
                  copyText(url, function (ok) {
                    props.notify(ok ? m.name + ' link copied' : 'Copy failed — copy the URL above');
                  });
                }
              }, h(Icon, { d: D.copy, size: 16 }), 'Copy link')
            ),
            pending.length
              ? h('div', null,
                  h('div', { className: 'field-label', style: { marginBottom: '8px' } }, 'Set these on the site'),
                  h('ul', { className: 'mkt-list' }, pending.map(function (p) { return h('li', { key: p }, p); }))
                )
              : h('p', { className: 'mu small mb0' }, 'Everything you chose is carried in this link.')
          );
        })
      ),

      h('div', { className: 'notice', style: { marginTop: '18px' } },
        h('b', null, 'How these links work. '),
        'QUA passes your filters to the marketplace in that site’s own search format. PakWheels accepts city, make, model, budget, year and mileage in the link. OLX accepts city, make, model, budget, year, mileage and transmission, but it has no working link filter for fuel or body type — those stay in the list above for you to set on OLX itself. QUA cannot guarantee how a marketplace applies a filter — check the filter bar when the page opens.'
      ),

      h('div', { className: 'panel', style: { marginTop: '20px' } },
        h('div', { className: 'row between' },
          h('div', null,
            h('h3', { style: { marginBottom: '4px' } }, 'Save this search'),
            h('p', { className: 'mu mb0' }, 'Saved in this browser only. No account, no email.')
          ),
          h('div', { className: 'row' },
            h('input', {
              'aria-label': 'Name for this saved search',
              placeholder: 'e.g. Family SUV, Lahore',
              value: savedName,
              onChange: function (e) { setSavedName(e.target.value); },
              style: {
                padding: '10px 12px', borderRadius: '9px', border: '1px solid var(--ln2)',
                background: 'var(--sf2)', minWidth: '220px'
              }
            }),
            h('button', { className: 'btn', onClick: save }, 'Save search')
          )
        )
      )
    );
  }

  /* ------------------------------------------------------- saved searches UI */

  function SavedSearches(props) {
    if (!props.saved.length) {
      return h('div', { className: 'empty' },
        h('h3', null, 'No saved searches yet'),
        h('p', { className: 'mu', style: { maxWidth: '46ch', margin: '0 auto 0' } },
          'Prepare a search above, then save it. Saved searches never leave this browser.')
      );
    }
    return h('div', { className: 'list' },
      props.saved.map(function (s) {
        return h('div', { key: s.id, className: 'list-item' },
          h('div', null,
            h('b', null, s.name),
            h('div', { className: 'mu' }, Q.summarise(s.criteria) || 'Any car')
          ),
          h('div', { className: 'row' },
            h('button', { className: 'btn ghost sm', onClick: function () { props.runSaved(s); } }, 'Run search'),
            h('button', {
              className: 'btn danger sm',
              onClick: function () {
                props.setSaved(props.saved.filter(function (x) { return x.id !== s.id; }));
                props.notify('Saved search removed');
              }
            }, h(Icon, { d: D.trash, size: 15 }), 'Delete')
          )
        );
      })
    );
  }

  /* ---------------------------------------------------------------- compare */

  var BLANK_CAR = {
    make: '', model: '', year: '', price: '', mileage: '',
    fuel: '', transmission: '', engine: '', power: '', body: '', notes: ''
  };

  var COMPARE_ROWS = [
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

  function displayValue(key, value) {
    if (value === '' || value == null) return '—';
    if (key === 'price') {
      var p = num(value);
      return p === null ? value : 'Rs ' + p.toLocaleString('en-US');
    }
    if (key === 'mileage') {
      var m = num(value);
      return m === null ? value : m.toLocaleString('en-US') + ' km';
    }
    if (key === 'engine') {
      var cc = num(value);
      return cc === null ? value : cc.toLocaleString('en-US') + ' cc';
    }
    if (key === 'power') {
      var hpv = num(value);
      return hpv === null ? value : hpv + ' hp';
    }
    return value;
  }

  function carTitle(car) {
    var name = [car.make, car.model].filter(Boolean).join(' ');
    return name || 'Unnamed car';
  }

  function Compare(props) {
    var draftState = useState(null);
    var draft = draftState[0];
    var setDraft = draftState[1];
    var errorState = useState('');
    var error = errorState[0];
    var setError = errorState[1];

    var full = props.compare.length >= 4;

    function startAdd() {
      if (full) {
        props.notify('You can compare up to four cars');
        return;
      }
      setError('');
      setDraft(Object.assign({}, BLANK_CAR));
    }

    function setField(key, value) {
      var numericKeys = ['year', 'price', 'mileage', 'engine', 'power'];
      if (numericKeys.indexOf(key) !== -1 && value !== '') {
        var n = Number(value);
        if (isNaN(n) || !isFinite(n) || n < 0) return;
      }
      var next = Object.assign({}, draft);
      next[key] = value;
      setDraft(next);
    }

    function save() {
      if (!draft.make.trim() && !draft.model.trim()) {
        setError('Add at least a make or a model so you can tell the cars apart.');
        return;
      }
      var numericKeys = ['year', 'price', 'mileage', 'engine', 'power'];
      for (var nk = 0; nk < numericKeys.length; nk++) {
        var kv = draft[numericKeys[nk]];
        if (kv !== '' && kv != null) {
          var kn = Number(kv);
          if (isNaN(kn) || !isFinite(kn) || kn < 0) {
            setError('Please enter valid, non-negative values for numeric fields.');
            return;
          }
        }
      }
      if (!draft.id && props.compare.length >= 4) {
        setError('You can compare up to four cars. Remove one first.');
        return;
      }
      var entry = Object.assign({}, draft, { id: draft.id || 'c' + Date.now() });
      var next = draft.id
        ? props.compare.map(function (c) { return c.id === entry.id ? entry : c; })
        : props.compare.concat([entry]);
      props.setCompare(next);
      setDraft(null);
      setError('');
      props.notify(draft.id ? 'Car updated' : 'Car added to comparison');
    }

    return h('div', { className: 'sec' },
      h('div', { className: 'wrap' },
        h('div', { className: 'sec-hd' },
          h('div', null,
            h('h1', { className: 'page-title' }, 'Compare cars side by side'),
            h('p', null, 'Enter the details yourself — from the seller’s advert, the car’s documents, or a test drive. QUA does not look anything up and does not verify it. Rows that differ are highlighted.')
          ),
          h('div', { className: 'row' },
            h('button', {
              className: 'btn', onClick: startAdd, disabled: full || !!draft
            }, h(Icon, { d: D.plus, size: 16 }), full ? 'Four cars is the limit' : 'Add a car'),
            props.compare.length
              ? h('button', {
                  className: 'btn danger',
                  onClick: function () {
                    props.setCompare([]);
                    props.notify('Comparison cleared');
                  }
                }, 'Clear all')
              : null
          )
        ),

        draft
          ? h('div', { className: 'panel', style: { marginBottom: '24px' } },
              h('h3', { style: { marginBottom: '16px' } }, draft.id ? 'Edit car' : 'Add a car'),
              h('div', { className: 'grid-3' },
                h(Field, { label: 'Make' }, function (p) {
                  return h(TextInput, { id: p.id, value: draft.make, placeholder: 'Toyota', onChange: function (v) { setField('make', v); } });
                }),
                h(Field, { label: 'Model' }, function (p) {
                  return h(TextInput, { id: p.id, value: draft.model, placeholder: 'Corolla Altis', onChange: function (v) { setField('model', v); } });
                }),
                h(Field, { label: 'Model year' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: draft.year, placeholder: '2019', onChange: function (v) { setField('year', v); } });
                }),
                h(Field, { label: 'Price (PKR)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: draft.price, placeholder: 'as asked by the seller', onChange: function (v) { setField('price', v); } });
                }),
                h(Field, { label: 'Mileage (km)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: draft.mileage, placeholder: '48000', onChange: function (v) { setField('mileage', v); } });
                }),
                h(Field, { label: 'Engine (cc)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: draft.engine, placeholder: '1500', onChange: function (v) { setField('engine', v); } });
                }),
                h(Field, { label: 'Fuel' }, function (p) {
                  return h(SelectInput, { id: p.id, value: draft.fuel, options: [['', '—'], 'Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG', 'LPG'], onChange: function (v) { setField('fuel', v); } });
                }),
                h(Field, { label: 'Transmission' }, function (p) {
                  return h(SelectInput, { id: p.id, value: draft.transmission, options: [['', '—'], 'Automatic', 'Manual'], onChange: function (v) { setField('transmission', v); } });
                }),
                h(Field, { label: 'Body type' }, function (p) {
                  return h(SelectInput, { id: p.id, value: draft.body, options: [['', '—'], 'Sedan', 'Hatchback', 'SUV', 'Van', 'Pickup', 'Coupe'], onChange: function (v) { setField('body', v); } });
                }),
                h(Field, { label: 'Power (hp)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: draft.power, placeholder: '121', onChange: function (v) { setField('power', v); } });
                })
              ),
              h('div', { className: 'field', style: { marginTop: '16px' } },
                h('label', { htmlFor: 'cmp-notes' }, 'Notes'),
                h('textarea', {
                  id: 'cmp-notes', value: draft.notes,
                  placeholder: 'Condition, what the seller said, what your mechanic found…',
                  onChange: function (e) { setField('notes', e.target.value); }
                })
              ),
              error ? h('p', { className: 'mu', style: { color: 'var(--bad)', margin: '12px 0 0' }, role: 'alert' }, error) : null,
              h('div', { className: 'row', style: { marginTop: '16px' } },
                h('button', { className: 'btn', onClick: save }, draft.id ? 'Save changes' : 'Add to comparison'),
                h('button', { className: 'btn ghost', onClick: function () { setDraft(null); setError(''); } }, 'Cancel')
              )
            )
          : null,

        props.compare.length < 2
          ? h('div', { className: 'empty' },
              h('h3', null, props.compare.length ? 'One more car to compare' : 'Add two cars to start comparing'),
              h('p', { className: 'mu', style: { maxWidth: '50ch', margin: '0 auto 18px' } },
                'QUA keeps no car database. You add the cars you are actually considering, and the table shows where they differ.'),
              h('button', { className: 'btn', onClick: startAdd, disabled: full || !!draft }, h(Icon, { d: D.plus, size: 16 }), 'Add a car')
            )
          : h('div', { className: 'table-wrap' },
              h('table', { className: 'cmp' },
                h('thead', null,
                  h('tr', null,
                    h('th', { scope: 'col' }, h('span', { className: 'sr-only' }, 'Attribute')),
                    props.compare.map(function (car) {
                      return h('th', { key: car.id, scope: 'col' },
                        h('div', { className: 'col-head' },
                          h('b', null, carTitle(car)),
                          h('span', { className: 'mu' }, car.year ? 'Model year ' + car.year : 'No year entered'),
                          h('div', { className: 'row', style: { gap: '6px' } },
                            h('button', { className: 'btn ghost sm', onClick: function () { setError(''); setDraft(Object.assign({}, car)); } }, 'Edit'),
                            h('button', {
                              className: 'btn danger sm',
                              onClick: function () {
                                props.setCompare(props.compare.filter(function (x) { return x.id !== car.id; }));
                                props.notify('Removed from comparison');
                              }
                            }, 'Remove')
                          )
                        )
                      );
                    })
                  )
                ),
                h('tbody', null,
                  COMPARE_ROWS.map(function (row) {
                    var key = row[1];
                    var shown = props.compare.map(function (car) { return displayValue(key, car[key]); });
                    var differs = new Set(shown.map(function (v) { return String(v); })).size > 1;
                    return h('tr', { key: key, className: differs ? 'diff' : '' },
                      h('th', { scope: 'row' }, row[0]),
                      shown.map(function (value, index) {
                        return h('td', {
                          key: props.compare[index].id,
                          className: key === 'notes' ? 'notes-cell' : ''
                        }, value);
                      })
                    );
                  })
                )
              )
            ),

        h('div', { className: 'notice', style: { marginTop: '20px' } },
          h('b', null, 'Your data stays here. '),
          'Comparison rows are stored only in this browser. They are not sent anywhere, and QUA has no way to check them. Verify every detail against the car’s documents before you pay.'
        )
      )
    );
  }

  /* ----------------------------------------------------------------- budget */

  function Budget() {
    var state = useState({
      price: '', registration: '', insurance: '', inspection: '', repairs: '', accessories: '',
      downPct: '', rate: '', months: ''
    });
    var v = state[0];
    var setV = state[1];

    function setField(key, value) {
      var numericKeys = ['price', 'registration', 'insurance', 'inspection', 'repairs', 'accessories', 'downPct', 'rate', 'months'];
      if (numericKeys.indexOf(key) !== -1 && value !== '') {
        var n = Number(value);
        if (isNaN(n) || !isFinite(n) || n < 0) return;
      }
      var next = Object.assign({}, v);
      next[key] = value;
      setV(next);
    }

    var price = Math.max(0, num(v.price) || 0);
    var registration = Math.max(0, num(v.registration) || 0);
    var insurance = Math.max(0, num(v.insurance) || 0);
    var inspection = Math.max(0, num(v.inspection) || 0);
    var repairs = Math.max(0, num(v.repairs) || 0);
    var accessories = Math.max(0, num(v.accessories) || 0);

    var extras = registration + insurance + inspection + repairs + accessories;
    var total = price + extras;

    var downPct = Math.min(Math.max(num(v.downPct) || 0, 0), 100);
    var down = total * downPct / 100;
    var financed = Math.max(total - down, 0);

    var rate = Math.max(num(v.rate) || 0, 0);
    var months = Math.max(Math.round(num(v.months) || 0), 0);
    var monthly = 0;
    if (financed > 0 && months > 0) {
      var r = rate / 1200;
      monthly = r > 0 ? financed * r / (1 - Math.pow(1 + r, -months)) : financed / months;
      if (!isFinite(monthly)) monthly = 0;
    }
    var totalPaid = down + monthly * months;
    var markup = totalPaid > 0 ? Math.max(totalPaid - total, 0) : 0;

    function money(n) {
      if (n === '' || n == null || isNaN(n) || !isFinite(n)) return 'Rs 0';
      return 'Rs ' + Math.round(n).toLocaleString('en-US');
    }

    return h('div', { className: 'sec' },
      h('div', { className: 'wrap' },
        h('div', { className: 'sec-hd' },
          h('div', null,
            h('h1', { className: 'page-title' }, 'Car budget calculator'),
            h('p', null, 'Work out what a car really costs once registration, insurance, inspection and the first round of repairs are added. Then see what a financed purchase would cost per month.')
          ),
          h('button', {
            className: 'btn ghost',
            onClick: function () { setV({ price: '', registration: '', insurance: '', inspection: '', repairs: '', accessories: '', downPct: '', rate: '', months: '' }); }
          }, 'Clear')
        ),

        h('div', { className: 'grid-2', style: { alignItems: 'start' } },
          h('div', { className: 'panel' },
            h('h3', { style: { marginBottom: '16px' } }, 'Costs'),
            h('div', { className: 'field', style: { marginBottom: '16px' } },
              h('label', { htmlFor: 'price' }, 'Asking price (PKR)'),
              h('input', {
                id: 'price', type: 'number', inputMode: 'numeric', min: 0, value: v.price,
                placeholder: 'e.g. 4200000', onChange: function (e) { setField('price', e.target.value); }
              })
            ),
            h('div', { className: 'grid-2' },
              h(Field, { label: 'Registration & transfer' }, function (p) {
                return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.registration, placeholder: '0', onChange: function (x) { setField('registration', x); } });
              }),
              h(Field, { label: 'Insurance' }, function (p) {
                return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.insurance, placeholder: '0', onChange: function (x) { setField('insurance', x); } });
              }),
              h(Field, { label: 'Inspection / mechanic' }, function (p) {
                return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.inspection, placeholder: '0', onChange: function (x) { setField('inspection', x); } });
              }),
              h(Field, { label: 'Immediate repairs' }, function (p) {
                return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.repairs, placeholder: '0', onChange: function (x) { setField('repairs', x); } });
              }),
              h(Field, { label: 'Accessories / extras' }, function (p) {
                return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.accessories, placeholder: '0', onChange: function (x) { setField('accessories', x); } });
              })
            )
          ),

          h('div', { className: 'stack' },
            h('div', { className: 'kpis' },
              h('div', { className: 'kpi' },
                h('span', null, 'Car + other costs'),
                h('b', null, total ? money(total) : 'Rs 0')
              ),
              h('div', { className: 'kpi accent' },
                h('span', null, 'Monthly installment'),
                h('b', null, monthly ? money(monthly) : '—')
              ),
              h('div', { className: 'kpi' },
                h('span', null, 'Total paid if financed'),
                h('b', null, totalPaid ? money(totalPaid) : '—')
              )
            ),

            h('div', { className: 'panel' },
              h('h3', { style: { marginBottom: '16px' } }, 'Financing (optional)'),
              h('div', { className: 'grid-2' },
                h(Field, { label: 'Down payment (%)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, max: 100, value: v.downPct, placeholder: 'e.g. 30', onChange: function (x) { setField('downPct', x); } });
                }),
                h(Field, { label: 'Annual markup (%)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.rate, placeholder: 'from your bank', onChange: function (x) { setField('rate', x); } });
                }),
                h(Field, { label: 'Tenure (months)' }, function (p) {
                  return h(TextInput, { id: p.id, type: 'number', inputMode: 'numeric', min: 0, value: v.months, placeholder: 'e.g. 60', onChange: function (x) { setField('months', x); } });
                })
              ),
              h('p', { className: 'mu small', style: { margin: '12px 0 0' } },
                months > 0 && total > 0
                  ? 'Down payment ' + money(down) + ' · Financed ' + money(financed) + (markup ? ' · Total markup ' + money(markup) : '')
                  : 'Enter a percentage and tenure to see the monthly figure.'
              )
            ),

            h('div', { className: 'notice' },
              h('b', null, 'Your numbers only. '),
              'QUA does not provide finance, insurance or quotations, and no figure here is a market rate. Use the rates your own bank or insurer quotes you.'
            )
          )
        )
      )
    );
  }

  /* -------------------------------------------------------------- checklist */

  function Checklist(props) {
    var all = [];
    Q.checklist.forEach(function (group) {
      group.items.forEach(function (item) { all.push(item.id); });
    });
    var doneCount = all.filter(function (id) { return props.checks[id]; }).length;
    var pct = all.length ? Math.round(doneCount / all.length * 100) : 0;

    function toggle(id) {
      var next = Object.assign({}, props.checks);
      if (next[id]) delete next[id];
      else next[id] = true;
      props.setChecks(next);
    }

    return h('div', { className: 'sec' },
      h('div', { className: 'wrap' },
        h('div', { className: 'sec-hd' },
          h('div', null,
            h('h1', { className: 'page-title' }, 'Inspection & buying checklist'),
            h('p', null, 'Walk up to any car with this list. Ticks are saved in this browser so you can close the tab and come back at the viewing.')
          ),
          h('button', {
            className: 'btn ghost',
            onClick: function () {
              props.setChecks({});
              props.notify('Checklist reset');
            }
          }, 'Reset all')
        ),

        h('div', { className: 'panel', style: { marginBottom: '24px' } },
          h('div', { className: 'prog' },
            h('div', { className: 'row between' },
              h('b', null, doneCount + ' of ' + all.length + ' checks done'),
              h('span', { className: 'mu' }, pct + '%')
            ),
            h('div', { className: 'prog-track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
              h('div', { className: 'prog-fill', style: { width: pct + '%' } })
            )
          )
        ),

        h('div', { className: 'stack' },
          Q.checklist.map(function (group) {
            var groupDone = group.items.filter(function (i) { return props.checks[i.id]; }).length;
            return h('section', { key: group.id, className: 'chk-group' },
              h('h3', null, group.title, ' ', h('span', { className: 'mu', style: { marginLeft: '4px', fontSize: '.85rem' } }, groupDone + '/' + group.items.length)),
              group.items.map(function (item) {
                var checked = !!props.checks[item.id];
                return h('label', { key: item.id, className: 'chk-item' + (checked ? ' done' : '') },
                  h('input', {
                    type: 'checkbox', checked: checked,
                    onChange: function () { toggle(item.id); }
                  }),
                  h('span', null, item.text)
                );
              })
            );
          })
        ),

        h('div', { className: 'notice', style: { marginTop: '20px' } },
          h('b', null, 'A checklist is not a warranty. '),
          'It helps you look in the right places. For an expensive car, pay a qualified mechanic or a professional inspection service before you commit.'
        )
      )
    );
  }

  /* ----------------------------------------------------------------- safety */

  function Safety() {
    return h('div', { className: 'sec' },
      h('div', { className: 'wrap' },
        h('div', { className: 'sec-hd' },
          h('div', null,
            h('h1', { className: 'page-title' }, 'Buying safely'),
            h('p', null, 'Most car fraud in Pakistan is simple and predictable. These are the patterns to recognise before money changes hands.')
          )
        ),
        h('div', { className: 'stack' },
          Q.safety.map(function (section) {
            return h('section', { key: section.id, className: 'chk-group' },
              h('h3', null, section.title),
              h('div', { className: 'prose', style: { padding: '16px 20px' } },
                h('ul', null, section.items.map(function (text) {
                  return h('li', { key: text }, text);
                }))
              )
            );
          })
        ),
        h('div', { className: 'notice', style: { marginTop: '20px' } },
          h('b', null, 'QUA takes no responsibility for a transaction. '),
          'We do not verify sellers, inspect cars or handle payments. If something goes wrong, report it to the marketplace where the advert appeared and to the police.'
        )
      )
    );
  }

  /* ------------------------------------------------------------------ about */

  function About() {
    return h('div', { className: 'sec' },
      h('div', { className: 'wrap' },
        h('div', { className: 'prose' },
          h('h1', { className: 'page-title' }, 'About QUA'),
          h('p', null,
            'QUA helps people in Pakistan work out what they want, and then find it. You set a budget and a few requirements; QUA turns them into searches on the marketplaces that actually hold the listings.'),
          h('img', {
            src: 'assets/detail.jpg',
            alt: 'Close-up of a modern car headlight and body panel',
            className: 'about-img',
            loading: 'lazy'
          }),
          h('h3', null, 'What QUA does'),
          h('ul', null,
            h('li', null, 'Builds filtered searches for PakWheels and OLX Pakistan from your requirements.'),
            h('li', null, 'Compares up to four cars you enter yourself, side by side.'),
            h('li', null, 'Works out the real on-road cost of a car, and what financing would add.'),
            h('li', null, 'Gives you an inspection checklist and plain guidance on avoiding fraud.'),
            h('li', null, 'Keeps your saved searches, comparisons and checklist ticks in your own browser.')
          ),
          h('h3', null, 'What QUA does not do'),
          h('ul', null,
            h('li', null, 'It does not list cars, host adverts, or hold any inventory.'),
            h('li', null, 'It does not quote prices, mileage or availability. Those come from the marketplace advert.'),
            h('li', null, 'It does not verify sellers, inspect vehicles or handle payments.'),
            h('li', null, 'It does not scrape marketplace listings. Links are built from your inputs using the marketplaces’ own search formats.')
          ),
          h('h3', null, 'Independence'),
          h('p', null,
            'QUA is independent. It is not affiliated with, endorsed by, or partnered with PakWheels or OLX Pakistan. Those names and their search services belong to their respective owners, and using them means accepting their terms.'),
          h('h3', null, 'Your data'),
          h('p', null,
            'There is no account and no backend. Saved searches, comparison rows, checklist ticks and your theme choice live in this browser’s localStorage. Clearing site data removes them. Nothing is sent to QUA, because there is nowhere for it to go.'),
          h('h3', null, 'Photography'),
          h('p', null,
            'The images on this site were created for QUA and are used as atmospheric brand visuals. They do not depict a specific car for sale anywhere, and no vehicle photograph is presented as a listing.'),
          h('h3', null, 'Feedback'),
          h('p', null,
            'QUA has no support desk and no contact form, because it has no listings or transactions to support. If a marketplace search behaves unexpectedly, check the filter bar on that site first — the notice above each set of links explains what QUA could and could not put in the URL.')
        )
      )
    );
  }

  /* ----------------------------------------------------------------- footer */

  function Footer(props) {
    return h('footer', { className: 'foot' },
      h('div', { className: 'wrap' },
        h('div', { className: 'foot-grid' },
          h('div', null,
            h('a', { href: '#', className: 'brand', style: { marginBottom: '12px' } },
              h('b', null, 'QUA'),
              h('small', null, 'Journey to the right car')
            ),
            h('p', { className: 'mu', style: { maxWidth: '38ch', fontSize: '.88rem' } },
              'A discovery platform for car buyers in Pakistan. We prepare the search; the marketplaces hold the cars.')
          ),
          h('div', null,
            h('h4', null, 'Plan'),
            h('a', { href: '#', onClick: function (e) { e.preventDefault(); props.go(''); } }, 'Smart Car Finder'),
            h('a', { href: '#compare', onClick: function (e) { e.preventDefault(); props.go('compare'); } }, 'Compare cars'),
            h('a', { href: '#budget', onClick: function (e) { e.preventDefault(); props.go('budget'); } }, 'Budget calculator')
          ),
          h('div', null,
            h('h4', null, 'Prepare'),
            h('a', { href: '#checklist', onClick: function (e) { e.preventDefault(); props.go('checklist'); } }, 'Buying checklist'),
            h('a', { href: '#safety', onClick: function (e) { e.preventDefault(); props.go('safety'); } }, 'Fraud awareness'),
            h('a', { href: '#about', onClick: function (e) { e.preventDefault(); props.go('about'); } }, 'About QUA')
          )
        ),
        h('div', { className: 'foot-bottom' },
          h('span', null, '© ' + new Date().getFullYear() + ' QUA. Not a dealership. No listings hosted.'),
          h('span', null, 'PakWheels and OLX Pakistan are independent third-party marketplaces.')
        )
      )
    );
  }

  /* ------------------------------------------------------------------- boot */

  ReactDOM.createRoot(document.getElementById('root')).render(h(App));
})();
