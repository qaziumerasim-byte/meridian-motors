import { h, Notice, Button } from '../ui/components.js';

const Q = window.QUA;

export function SafetyPage() {
  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Buying safely'),
          h('h1', null, 'Most car fraud is simple and predictable.'),
          h('p', null, 'Recognise the patterns before money changes hands. These are the red flags, payment rules and online-ad checks QUA recommends.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Button, { href: '#truth', icon: 'shield' }, 'Run Truth Test')
        )
      )
    ),
    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap' },
        h('div', { className: 'stack' }, Q.safety.map((section) => h('section', { key: section.id, className: 'check-group' },
          h('h3', null, section.title),
          h('div', { className: 'prose', style: { padding: '16px 18px' } },
            h('ul', null, section.items.map((text) => h('li', { key: text }, text)))
          )
        ))),
        h(Notice, { tone: 'bad' },
          h('b', null, 'QUA takes no responsibility for a transaction. '),
          'We do not verify sellers, inspect cars or handle payments. If something goes wrong, report it to the marketplace where the advert appeared and to the police.'
        ),
        h('div', { className: 'row', style: { marginTop: '18px' } },
          h(Button, { href: '#checklist', variant: 'ghost', icon: 'check' }, 'Open the checklist'),
          h(Button, { href: '#about', variant: 'quiet' }, 'How QUA is independent')
        )
      )
    )
  );
}
