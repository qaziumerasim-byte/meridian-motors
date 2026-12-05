const React = window.React;
const h = React.createElement;

const PATHS = {
  arrow: ['M4 12h15', 'M13 6l6 6-6 6'],
  arrowUpRight: ['M7 17 17 7', 'M8 7h9v9'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z', 'M20 20l-4.2-4.2'],
  spark: ['M12 3v3', 'M12 18v3', 'M3 12h3', 'M18 12h3', 'M5.6 5.6l2.1 2.1', 'M16.3 16.3l2.1 2.1', 'M18.4 5.6l-2.1 2.1', 'M7.7 16.3l-2.1 2.1', 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z'],
  eye: ['M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'],
  chart: ['M4 20V4', 'M4 20h16', 'M7 16v-4', 'M11 16V8', 'M15 16v-6', 'M19 16v-9'],
  shield: ['M12 3l7 3v5c0 4.6-3 8-7 10-4-2-7-5.4-7-10V6l7-3Z', 'M9 12l2 2 4-4'],
  calc: ['M5 3h14v18H5z', 'M8 7h8', 'M8 11h2', 'M11 11h2', 'M14 11h2', 'M8 14h2', 'M11 14h2', 'M14 14h2', 'M8 17h2', 'M11 17h2', 'M14 17h2'],
  garage: ['M3 20V9l9-5 9 5v11', 'M7 20v-7h10v7', 'M7 16h10'],
  check: ['M20 6 9 17l-5-5'],
  plus: ['M12 5v14', 'M5 12h14'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
  sun: ['M12 3v2', 'M12 19v2', 'M5 12H3', 'M21 12h-2', 'M6.3 6.3 4.9 4.9', 'M19.1 19.1l-1.4-1.4', 'M17.7 6.3l1.4-1.4', 'M4.9 19.1l1.4-1.4', 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  moon: ['M21 14.5A8.5 8.5 0 0 1 9.5 3a8.5 8.5 0 1 0 11.5 11.5Z'],
  menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
  alert: ['M12 3 2.5 20h19L12 3Z', 'M12 9v5', 'M12 17h.01'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5', 'M12 8h.01'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3'],
  camera: ['M4 8h3l1.5-2h7L17 8h3v11H4z', 'M12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z'],
  lock: ['M6 10h12v10H6z', 'M9 10V7a3 3 0 0 1 6 0v3'],
  refresh: ['M20 6v5h-5', 'M4 18v-5h5', 'M6.1 9a7 7 0 0 1 11.5-2.2L20 11', 'M18 15a7 7 0 0 1-11.5 2.2L4 13'],
  chevron: ['M6 9l6 6 6-6'],
  car: ['M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16', 'M4 16h16v3H4z', 'M7 19v2', 'M17 19v2', 'M6.5 13.5h11'],
  gauge: ['M4 18a8 8 0 1 1 16 0', 'M12 14l4-4', 'M12 18h.01'],
  wallet: ['M3 7h18v12H3z', 'M3 7V5h14v2', 'M16 12h4'],
  wrench: ['M14.5 6.5a4 4 0 0 0-5.4 5.4L4 17v3h3l5.1-5.1a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4 2.6-2.6Z'],
  file: ['M6 3h8l4 4v14H6z', 'M14 3v5h5', 'M9 13h6', 'M9 17h6'],
  scale: ['M12 4v16', 'M6 7h12', 'M6 7 3 14h6L6 7Z', 'M18 7l-3 7h6l-3-7Z', 'M8 20h8'],
  route: ['M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M18 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M9 16h5a4 4 0 0 0 0-8H9'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3 2'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4']
};

export function Icon(props) {
  const paths = PATHS[props.name] || PATHS.info;
  return h('svg', {
    width: props.size || 18,
    height: props.size || 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: props.strokeWidth || 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false'
  }, paths.map((d) => h('path', { key: d, d })));
}

export function Button(props) {
  const classes = ['button'];
  if (props.variant) classes.push('button--' + props.variant);
  if (props.size) classes.push('button--' + props.size);
  if (props.block) classes.push('button--block');
  if (props.className) classes.push(props.className);
  const content = [props.icon ? h(Icon, { key: 'icon', name: props.icon, size: props.iconSize || 17 }) : null, props.children];
  if (props.href) {
    return h('a', {
      href: props.href,
      className: classes.join(' '),
      target: props.external ? '_blank' : undefined,
      rel: props.external ? 'noopener noreferrer' : undefined,
      onClick: props.onClick
    }, content);
  }
  return h('button', {
    type: props.type || 'button',
    className: classes.join(' '),
    onClick: props.onClick,
    disabled: props.disabled,
    'aria-label': props.ariaLabel
  }, content);
}

export function Badge(props) {
  return h('span', { className: 'badge' + (props.tone ? ' badge--' + props.tone : '') }, props.children);
}

export function Chip(props) {
  return h('span', { className: 'chip' + (props.on ? ' chip--on' : '') }, props.children);
}

export function Field(props) {
  return h('div', { className: 'field' + (props.className ? ' ' + props.className : '') },
    h('label', { htmlFor: props.id }, props.label),
    props.children,
    props.hint ? h('span', { className: 'field__hint' }, props.hint) : null,
    props.error ? h('p', { className: 'field__error', role: 'alert' }, props.error) : null
  );
}

export function TextInput(props) {
  return h('input', {
    id: props.id,
    type: props.type || 'text',
    inputMode: props.inputMode,
    value: props.value,
    placeholder: props.placeholder,
    min: props.min,
    max: props.max,
    step: props.step,
    autoComplete: props.autoComplete || 'off',
    'aria-label': props.ariaLabel,
    onChange: (event) => props.onChange(event.target.value)
  });
}

export function NumberInput(props) {
  return h(TextInput, Object.assign({}, props, { type: 'number', inputMode: 'numeric', min: props.min === undefined ? 0 : props.min }));
}

export function Select(props) {
  return h('select', {
    id: props.id,
    value: props.value,
    'aria-label': props.ariaLabel,
    onChange: (event) => props.onChange(event.target.value)
  }, props.options.map((option) => {
    const value = Array.isArray(option) ? option[0] : option;
    const label = Array.isArray(option) ? option[1] : option;
    return h('option', { key: value, value }, label);
  }));
}

export function Textarea(props) {
  return h('textarea', {
    id: props.id,
    value: props.value,
    placeholder: props.placeholder,
    rows: props.rows || 5,
    maxLength: props.maxLength,
    onChange: (event) => props.onChange(event.target.value)
  });
}

export function Checkbox(props) {
  return h('label', { className: 'check' },
    h('input', {
      type: 'checkbox',
      checked: props.checked,
      onChange: (event) => props.onChange(event.target.checked)
    }),
    h('span', null, props.children)
  );
}

export function Stat(props) {
  return h('div', { className: 'stat' + (props.accent ? ' stat--accent' : '') },
    h('span', { className: 'stat__label' }, props.label),
    h('b', { className: 'stat__value' + (props.mono ? ' stat__value--mono' : '') }, props.value),
    props.note ? h('span', { className: 'stat__note' }, props.note) : null
  );
}

export function Panel(props) {
  return h('div', {
    className: 'panel' + (props.tight ? ' panel--tight' : '') + (props.accent ? ' panel--accent' : '') + (props.className ? ' ' + props.className : '')
  }, props.children);
}

export function SectionHead(props) {
  return h('div', { className: 'section-head' + (props.center ? ' section-head--center' : '') },
    h('div', { className: 'section-head__copy' },
      props.eyebrow ? h('span', { className: 'eyebrow' }, props.eyebrow) : null,
      h('h2', null, props.title),
      props.text ? h('p', null, props.text) : null
    ),
    props.action || null
  );
}

export function Tabs(props) {
  return h('div', { className: 'tabs' + (props.wide ? ' tabs--wide' : ''), role: 'tablist', 'aria-label': props.label || 'Sections' },
    props.items.map((item) => h('button', {
      key: item.value,
      type: 'button',
      role: 'tab',
      'aria-selected': props.value === item.value,
      className: 'tabs__tab' + (props.value === item.value ? ' is-active' : ''),
      onClick: () => props.onChange(item.value)
    }, item.label))
  );
}

export function Notice(props) {
  return h('div', { className: 'notice' + (props.tone ? ' notice--' + props.tone : '') }, props.children);
}

export function Empty(props) {
  return h('div', { className: 'empty' },
    props.icon ? h('div', { className: 'card__icon', style: { margin: '0 auto 16px' } }, h(Icon, { name: props.icon, size: 20 })) : null,
    h('h3', null, props.title),
    props.text ? h('p', null, props.text) : null,
    props.action || null
  );
}

export function Reveal(props) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || !window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          node.classList.add('is-in');
          observer.unobserve(node);
        }
      });
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return h('div', {
    ref,
    className: 'reveal' + (props.className ? ' ' + props.className : ''),
    'data-delay': props.delay || undefined
  }, props.children);
}

export function TextBlocks(props) {
  const blocks = String(props.text || '').split(/\n{2,}/).filter(Boolean);
  return h('div', null, blocks.map((block, index) => {
    const lines = block.split('\n').filter(Boolean);
    if (lines.every((line) => /^[-•]\s+/.test(line))) {
      return h('ul', { key: index }, lines.map((line) => h('li', { key: line }, line.replace(/^[-•]\s+/, ''))));
    }
    return h('p', { key: index }, block);
  }));
}

export { h, React };
