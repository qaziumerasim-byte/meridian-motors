import { h, Button, Panel, Badge } from '../ui/components.js';

export function AboutPage() {
  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'About QUA'),
          h('h1', null, 'The buyer’s side of the market.'),
          h('p', null, 'QUA helps people in Pakistan work out what they want, what it will cost and what to verify — then find it on the marketplaces that actually hold the listings.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Badge, { tone: 'gold' }, 'Independent'),
          h(Badge, null, 'Not a dealership')
        )
      )
    ),
    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap about-split' },
        h('div', { className: 'prose' },
          h('img', { src: 'assets/detail.jpg', alt: 'Close-up of a modern car headlight and body panel', loading: 'lazy' }),
          h('h3', null, 'What QUA does'),
          h('ul', null,
            h('li', null, 'Builds filtered searches for PakWheels and OLX Pakistan from your requirements.'),
            h('li', null, 'Compares up to four cars you enter yourself, side by side.'),
            h('li', null, 'Works out the real on-road cost, monthly running cost and five-year ownership cost.'),
            h('li', null, 'Turns seller claims into verification questions and inspection priorities.'),
            h('li', null, 'Keeps your garage, searches and checklist in your own browser.')
          ),
          h('h3', null, 'What QUA does not do'),
          h('ul', null,
            h('li', null, 'It does not list cars, host adverts, hold inventory or sell cars.'),
            h('li', null, 'It does not quote live prices, mileage or availability. Those come from the marketplace advert.'),
            h('li', null, 'It does not verify sellers, inspect vehicles, certify condition or handle payments.'),
            h('li', null, 'It does not scrape marketplace listings. Links are built from your inputs using the marketplaces’ own search formats.')
          ),
          h('h3', null, 'Independence'),
          h('p', null, 'QUA is independent. It is not affiliated with, endorsed by, or partnered with PakWheels or OLX Pakistan. Those names and their search services belong to their respective owners, and using them means accepting their terms.')
        ),
        h('div', null,
          h(Panel, null,
            h('span', { className: 'kicker' }, 'At a glance'),
            h('div', { className: 'about-facts' },
              h('div', { className: 'about-fact' }, h('b', null, '41'), h('span', null, 'inspection checks')),
              h('div', { className: 'about-fact' }, h('b', null, '4'), h('span', null, 'cars side by side')),
              h('div', { className: 'about-fact' }, h('b', null, '2'), h('span', null, 'marketplaces')),
              h('div', { className: 'about-fact' }, h('b', null, '0'), h('span', null, 'listings hosted'))
            )
          ),
          h(Panel, { style: { marginTop: '16px' } },
            h('span', { className: 'kicker' }, 'Photography'),
            h('p', { className: 'muted small', style: { marginTop: '8px' } }, 'The images on this site were created for QUA as atmospheric brand visuals. They do not depict a specific car offered for sale, and no vehicle photograph is presented as a listing.')
          ),
          h(Button, { href: '#privacy', variant: 'ghost', style: { marginTop: '16px' }, icon: 'lock' }, 'Read privacy & AI disclosure')
        )
      )
    )
  );
}
