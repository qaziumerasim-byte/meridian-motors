import { h, React, Icon, Button } from './ui/components.js';

const ReactDOM = window.ReactDOM;
import { AppContext } from './core/context.js';
import { KEYS, readJSON, writeJSON, normalizeSaved, normalizeCompare, normalizeChecks } from './core/storage.js';
import { normalizeGarage } from './core/garage.js';

import { Home } from './views/home.js';
import { FinderPage } from './views/finder.js';
import { OwnershipPage } from './views/ownership.js';
import { GaragePage } from './views/garage.js';
import { IntelligencePage } from './views/intelligence.js';
import { TruthPage } from './views/truth.js';
import { MarketPage } from './views/market.js';
import { VisionPage } from './views/vision.js';
import { ComparePage } from './views/compare.js';
import { ChecklistPage } from './views/checklist.js';
import { SafetyPage } from './views/safety.js';
import { AboutPage } from './views/about.js';
import { PrivacyPage } from './views/privacy.js';

const ROUTES = ['', 'find', 'ownership', 'budget', 'garage', 'intelligence', 'truth', 'market', 'vision', 'compare', 'checklist', 'safety', 'about', 'privacy'];

const TITLES = {
  '': 'QUA — Buy with clarity',
  find: 'Find a car — QUA',
  ownership: 'Ownership Lab — QUA',
  budget: 'Ownership Lab — QUA',
  garage: 'Personal Garage — QUA',
  intelligence: 'QUA Intelligence',
  truth: 'QUA Truth Test',
  market: 'Market Intelligence — QUA',
  vision: 'QUA Vision',
  compare: 'Compare cars — QUA',
  checklist: 'Inspection checklist — QUA',
  safety: 'Buying safely — QUA',
  about: 'About QUA',
  privacy: 'Privacy & AI — QUA'
};

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTES.indexOf(raw) === -1 ? 'notfound' : raw;
}

function isValidStored(value, initial) {
  if (Array.isArray(initial)) return Array.isArray(value);
  if (initial && typeof initial === 'object') return !!value && typeof value === 'object' && !Array.isArray(value);
  return typeof value === typeof initial;
}

function useLocalStorage(key, initial) {
  const state = React.useState(() => {
    const parsed = readJSON(key, initial);
    return isValidStored(parsed, initial) ? parsed : initial;
  });
  const value = state[0];
  const setValue = state[1];
  React.useEffect(() => {
    writeJSON(key, value);
  }, [key, value]);
  return [value, setValue];
}

function useTheme() {
  const state = React.useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
  const theme = state[0];
  const setTheme = state[1];
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { window.localStorage.setItem(KEYS.theme, theme); } catch (error) { /* private mode */ }
  }, [theme]);
  return [theme, setTheme];
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return h('section', { className: 'section' },
        h('div', { className: 'wrap' },
          h('div', { className: 'panel', role: 'alert' },
            h('h1', { style: { fontSize: 'var(--step-3)' } }, 'This view hit an error.'),
            h('p', { className: 'muted' }, 'The rest of QUA is still available. Reload the page, or open another tool.'),
            h('div', { className: 'row' },
              h(Button, { onClick: () => { window.location.hash = ''; window.location.reload(); } }, 'Reload QUA'),
              h(Button, { href: '#find', variant: 'ghost' }, 'Open the Finder')
            ),
            h('details', { style: { marginTop: '18px' } },
              h('summary', { className: 'small muted', style: { cursor: 'pointer' } }, 'Technical details'),
              h('pre', { className: 'url-box', style: { marginTop: '8px', whiteSpace: 'pre-wrap' } }, String(this.state.error && this.state.error.message || this.state.error))
            )
          )
        )
      );
    }
    return this.props.children;
  }
}

function NotFound() {
  return h('section', { className: 'section notfound' },
    h('div', { className: 'wrap' },
      h('span', { className: 'eyebrow eyebrow--plain' }, '404'),
      h('h1', null, 'This road ends here.'),
      h('p', { className: 'muted', style: { maxWidth: '44ch', margin: '10px auto 24px' } }, 'The page you asked for is not part of QUA. Start with the Finder or ask the advisor.'),
      h('div', { className: 'row', style: { justifyContent: 'center' } },
        h(Button, { href: '#find', icon: 'search' }, 'Find a car'),
        h(Button, { href: '#intelligence', variant: 'ghost', icon: 'spark' }, 'Ask QUA')
      )
    )
  );
}

function LearnMenu(props) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    function onDoc(event) {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    }
    function onKey(event) { if (event.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return h('div', { className: 'nav__more', ref },
    h('button', {
      type: 'button',
      className: 'nav__link' + (props.active ? ' is-active' : ''),
      'aria-expanded': open,
      'aria-haspopup': 'true',
      onClick: () => setOpen(!open)
    }, 'Learn', h(Icon, { name: 'chevron', size: 13 })),
    open ? h('div', { className: 'nav__menu', role: 'menu' },
      [['checklist', 'Inspection checklist'], ['safety', 'Buying safely'], ['about', 'About QUA'], ['privacy', 'Privacy & AI']].map((item) => h('a', {
        key: item[0], href: '#' + item[0], role: 'menuitem', onClick: () => setOpen(false)
      }, item[1]))
    ) : null
  );
}

function Header(props) {
  const route = props.route;
  const learnActive = ['checklist', 'safety', 'about', 'privacy'].indexOf(route) !== -1;
  const nav = [
    ['find', 'Find'],
    ['ownership', 'Ownership'],
    ['intelligence', 'Intelligence'],
    ['garage', 'Garage']
  ];

  return h('header', { className: 'header' },
    h('div', { className: 'wrap header__inner' },
      h('a', { href: '#', className: 'brand', 'aria-label': 'QUA home' },
        h('span', { className: 'brand__mark' },
          h('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true' },
            h('circle', { cx: 16, cy: 16, r: 13, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4 }),
            h('path', { d: 'M20.5 21.5 24 25M11 16a5 5 0 1 1 10 0 5 5 0 0 1-10 0Z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })
          ),
          'QUA'
        ),
        h('span', { className: 'brand__sub' }, 'Automotive intelligence')
      ),
      h('nav', { className: 'nav', 'aria-label': 'Main navigation' },
        nav.map((item) => h('a', {
          key: item[0],
          href: '#' + item[0],
          className: 'nav__link' + ((route === item[0] || (item[0] === 'ownership' && route === 'budget')) ? ' is-active' : '')
        }, item[1], item[0] === 'garage' && props.compareCount ? h('span', { className: 'nav__count' }, props.compareCount) : null)),
        h(LearnMenu, { active: learnActive })
      ),
      h('div', { className: 'header__actions' },
        h(Button, { href: '#intelligence', size: 'sm', className: 'button--ask', icon: 'spark' }, 'Ask QUA'),
        h('button', {
          type: 'button',
          className: 'icon-button',
          'aria-label': props.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
          'aria-pressed': props.theme === 'dark',
          title: props.theme === 'dark' ? 'Light theme' : 'Dark theme',
          onClick: props.onTheme
        }, h(Icon, { name: props.theme === 'dark' ? 'sun' : 'moon' })),
        h('button', {
          type: 'button',
          className: 'icon-button burger',
          'aria-label': props.menuOpen ? 'Close menu' : 'Open menu',
          'aria-expanded': props.menuOpen,
          onClick: props.onMenu
        }, h(Icon, { name: props.menuOpen ? 'close' : 'menu' }))
      )
    )
  );
}

function Drawer(props) {
  const panelRef = React.useRef(null);
  React.useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    const background = Array.from(document.querySelectorAll('header, main, footer, .tabbar'));
    background.forEach((node) => {
      node.setAttribute('inert', '');
      node.setAttribute('aria-hidden', 'true');
    });

    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    function getFocusable() {
      return panelRef.current ? Array.from(panelRef.current.querySelectorAll(focusableSelector)) : [];
    }

    const focusable = getFocusable();
    if (focusable.length) focusable[0].focus();
    else if (panelRef.current) panelRef.current.focus();

    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        props.onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      background.forEach((node) => {
        node.removeAttribute('inert');
        node.removeAttribute('aria-hidden');
      });
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, []);

  const groups = [
    { title: 'Discover', items: [['', 'Home'], ['find', 'Find a car'], ['ownership', 'Ownership Lab'], ['garage', 'Personal Garage']] },
    { title: 'Intelligence', items: [['intelligence', 'Advisor'], ['vision', 'QUA Vision'], ['market', 'Market Intelligence'], ['truth', 'Truth Test']] },
    { title: 'Prepare', items: [['compare', 'Compare cars'], ['checklist', 'Checklist'], ['safety', 'Buying safely']] },
    { title: 'QUA', items: [['about', 'About'], ['privacy', 'Privacy & AI']] }
  ];

  return h('div', { className: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu' },
    h('div', { className: 'drawer__backdrop', onClick: props.onClose }),
    h('div', { className: 'drawer__panel', ref: panelRef, tabIndex: -1 },
      h('div', { className: 'drawer__head' },
        h('span', { className: 'brand__mark', style: { fontSize: '1.4rem' } }, 'QUA'),
        h('button', { type: 'button', className: 'icon-button', 'aria-label': 'Close menu', onClick: props.onClose }, h(Icon, { name: 'close' }))
      ),
      groups.map((group) => h('div', { key: group.title, className: 'drawer__group' },
        h('h4', null, group.title),
        h('nav', { className: 'drawer__nav', 'aria-label': group.title },
          group.items.map((item) => h('a', {
            key: item[0], href: '#' + item[0],
            className: props.route === item[0] ? 'is-active' : '',
            onClick: props.onClose
          }, item[1], h(Icon, { name: 'arrowUpRight', size: 15 })))
        )
      )),
      h('div', { style: { marginTop: '24px' } },
        h(Button, { href: '#intelligence', block: true, icon: 'spark', onClick: props.onClose }, 'Ask QUA')
      )
    )
  );
}

function TabBar(props) {
  const items = [
    ['', 'Home', 'car'],
    ['find', 'Find', 'search'],
    ['garage', 'Garage', 'garage'],
    ['intelligence', 'Ask', 'spark']
  ];
  return h('nav', { className: 'tabbar', 'aria-label': 'Quick navigation' }, items.map((item) => h('a', {
    key: item[0],
    href: '#' + item[0],
    className: (props.route === item[0] || (item[0] === 'garage' && props.route === 'garage')) ? 'is-active' : ''
  }, h(Icon, { name: item[2], size: 19 }), h('span', null, item[1]))));
}

function Footer() {
  return h('footer', { className: 'footer' },
    h('div', { className: 'wrap' },
      h('div', { className: 'footer__grid' },
        h('div', { className: 'footer__brand' },
          h('a', { href: '#', className: 'brand' },
            h('span', { className: 'brand__mark' }, 'QUA'),
            h('span', { className: 'brand__sub' }, 'Automotive intelligence')
          ),
          h('p', null, 'A buyer-assistance platform for Pakistan. We prepare the search, explain the cost and help you verify. The marketplaces hold the cars.')
        ),
        h('div', null,
          h('h4', null, 'Discover'),
          h('a', { href: '#find' }, 'Smart Car Finder'),
          h('a', { href: '#compare' }, 'Compare cars'),
          h('a', { href: '#garage' }, 'Personal Garage')
        ),
        h('div', null,
          h('h4', null, 'Intelligence'),
          h('a', { href: '#intelligence' }, 'QUA Intelligence'),
          h('a', { href: '#ownership' }, 'Ownership Lab'),
          h('a', { href: '#truth' }, 'Truth Test'),
          h('a', { href: '#market' }, 'Market Intelligence'),
          h('a', { href: '#vision' }, 'QUA Vision')
        ),
        h('div', null,
          h('h4', null, 'Prepare'),
          h('a', { href: '#checklist' }, 'Inspection checklist'),
          h('a', { href: '#safety' }, 'Buying safely'),
          h('a', { href: '#privacy' }, 'Privacy & AI'),
          h('a', { href: '#about' }, 'About QUA')
        )
      ),
      h('div', { className: 'footer__bottom' },
        h('span', null, '© ' + new Date().getFullYear() + ' QUA. Not a dealership. No listings hosted.'),
        h('span', null, 'AI can be wrong. Verify the car, the documents and the seller yourself.'),
        h('span', null, 'PakWheels and OLX Pakistan are independent third-party marketplaces.')
      )
    )
  );
}

function renderPage(route, app) {
  switch (route) {
    case 'find': return h(FinderPage);
    case 'ownership':
    case 'budget': return h(OwnershipPage);
    case 'garage': return h(GaragePage);
    case 'intelligence': return h(IntelligencePage);
    case 'truth': return h(TruthPage);
    case 'market': return h(MarketPage);
    case 'vision': return h(VisionPage);
    case 'compare': return h(ComparePage);
    case 'checklist': return h(ChecklistPage);
    case 'safety': return h(SafetyPage);
    case 'about': return h(AboutPage);
    case 'privacy': return h(PrivacyPage);
    case 'notfound': return h(NotFound);
    default: return h(Home);
  }
}

export function App() {
  const routeState = React.useState(parseRoute);
  const route = routeState[0];
  const setRoute = routeState[1];
  const [theme, setTheme] = useTheme();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [toast, setToast] = React.useState('');
  const toastTimer = React.useRef(null);
  const [finderSeed, setFinderSeed] = React.useState(null);
  const [savedRaw, setSavedRaw] = useLocalStorage(KEYS.saved, []);
  const [compareRaw, setCompareRaw] = useLocalStorage(KEYS.compare, []);
  const [checksRaw, setChecksRaw] = useLocalStorage(KEYS.checklist, {});
  const [garageRaw, setGarageRaw] = useLocalStorage(KEYS.garage, []);
  const saved = normalizeSaved(savedRaw);
  const compare = normalizeCompare(compareRaw);
  const checks = normalizeChecks(checksRaw);
  const garage = normalizeGarage(garageRaw);

  const setSaved = (value) => setSavedRaw(normalizeSaved(value));
  const setCompare = (value) => setCompareRaw(normalizeCompare(value));
  const setChecks = (value) => setChecksRaw(normalizeChecks(value));

  function notify(message) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }

  function go(next) {
    const hash = '#' + (next || '');
    if (window.location.hash === hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.location.hash = next || '';
    }
    setMenuOpen(false);
  }

  React.useEffect(() => {
    function onHash() {
      setRoute(parseRoute());
      setMenuOpen(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  React.useEffect(() => {
    document.title = TITLES[route] || 'QUA';
  }, [route]);

  React.useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const app = {
    route, go, notify,
    theme, setTheme,
    saved, setSaved,
    compare, setCompare,
    checks, setChecks,
    garage, setGarage: setGarageRaw,
    finderSeed, setFinderSeed
  };

  return h(AppContext.Provider, { value: app },
    h(Header, {
      route, theme, menuOpen, compareCount: compare.length,
      onTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      onMenu: () => setMenuOpen(!menuOpen)
    }),
    h('main', { id: 'main', tabIndex: -1 },
      h(ErrorBoundary, { key: route }, renderPage(route, app))
    ),
    h(Footer),
    h(TabBar, { route }),
    menuOpen ? h(Drawer, { route, onClose: () => setMenuOpen(false) }) : null,
    toast ? h('div', { className: 'toast', role: 'status', 'aria-live': 'polite' }, toast) : null
  );
}

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(h(App));
}
