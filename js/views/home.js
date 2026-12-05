import { h, React, Button, Badge, Icon, Panel, SectionHead, Reveal, Stat } from '../ui/components.js';
import { FinderExperience } from './finder.js';
import { SavedSearches } from './saved-searches.js';
import { useApp } from '../core/context.js';
import { NumberInput, Field } from '../ui/components.js';
import { money, moneyShort, num } from '../core/format.js';
import { totalCostOfOwnership } from '../core/ownership.js';

const SUITE = [
  {
    index: '01', route: 'intelligence', icon: 'spark', title: 'QUA Intelligence',
    desc: 'Describe your budget, family, city and priorities. Get a buying brief, trade-offs and better questions — not a listing feed.',
    meta: 'AI-assisted · deterministic fallback', status: 'Advisor'
  },
  {
    index: '02', route: 'ownership', icon: 'calc', title: 'Ownership Lab',
    desc: 'See the on-road cost, the monthly reality, five-year total cost and what is actually affordable.',
    meta: 'Deterministic · free', status: 'Calculator'
  },
  {
    index: '03', route: 'truth', icon: 'shield', title: 'QUA Truth Test',
    desc: 'Turn a seller’s claims into a verification checklist, inspection priorities and negotiation points.',
    meta: 'Text analysis · cautious verdict', status: 'Evidence'
  },
  {
    index: '04', route: 'market', icon: 'chart', title: 'Market Intelligence',
    desc: 'Put an asking price in context using the comparables you provide. No invented market feed, no fake averages.',
    meta: 'Your data · transparent range', status: 'Comparables'
  },
  {
    index: '05', route: 'vision', icon: 'eye', title: 'QUA Vision',
    desc: 'Upload exterior photos for visible wear, paint and rust observations — with the limits of a photo stated plainly.',
    meta: 'Consent-gated · no storage', status: 'AI Vision'
  },
  {
    index: '06', route: 'garage', icon: 'garage', title: 'Personal Garage',
    desc: 'Keep the cars you are actually considering, comparisons, inspections and a purchase plan in one local place.',
    meta: 'Local-first · no account', status: 'Your space'
  }
];

function HeroConsole() {
  return h('div', { className: 'console', 'aria-label': 'Illustration of a QUA buying brief' },
    h('div', { className: 'console__bar' },
      h('span', { className: 'console__title' }, 'QUA Buying Brief'),
      h('span', { className: 'console__live' }, h('i'), 'Deterministic')
    ),
    h('div', { className: 'console__body' },
      h('p', { className: 'console__question' }, 'Family of five. Karachi. ', h('span', 'Rs 60 lakh ceiling.')),
      h('div', { className: 'console__chips' },
        ['Automatic', 'City + weekend highway', 'Fuel economy', 'Service history', '7 seats'].map((label) => h('span', { className: 'console__chip', key: label }, label))
      ),
      h('div', { className: 'console__chart' },
        [['Running cost', 62, 'manageable'], ['Resale', 48, ''], ['Space', 78, ''], ['Risk', 24, 'muted']].map((row) => h('div', { className: 'console__bar-row', key: row[0] },
          h('span', null, row[0]),
          h('div', { className: 'console__track' }, h('div', { className: 'console__fill' + (row[2] === 'muted' ? ' muted' : ''), style: { width: row[1] + '%' } })),
          h('b', null, row[1] + '%')
        ))
      )
    ),
    h('div', { className: 'console__foot' },
      h('span', null, 'Illustrative brief — not a market price'),
      h('b', null, 'Edit your inputs →')
    )
  );
}

function OwnershipTeaser() {
  const [price, setPrice] = React.useState('5000000');
  const tco = totalCostOfOwnership({
    price,
    registration: 120000, insurance: 85000, inspection: 25000, repairs: 60000,
    fuelPrice: 280, kmPerMonth: 1200, kmPerLitre: 12,
    maintenanceYear: 70000, insuranceYear: 85000, otherYear: 30000,
    depreciationPct: 12
  }, 5);

  return h('div', { className: 'ownership-band' },
    h('div', { className: 'wrap ownership-band__inner' },
      h('div', null,
        h('img', { src: 'assets/interior.jpg', alt: 'Dark luxury car interior with champagne ambient lighting', loading: 'lazy' }),
        h('div', { className: 'intel-visual__tag', style: { marginTop: '-46px', marginLeft: '18px', width: 'max-content' } }, h('i'), 'Ownership, not just sticker price')
      ),
      h('div', null,
        h('span', { className: 'eyebrow' }, 'Ownership Lab'),
        h('h2', null, 'The price is the beginning.'),
        h('p', { className: 'muted' }, 'Registration, insurance, fuel, maintenance and depreciation decide what a car really costs. Change one number and watch the five-year picture move.'),
        h('div', { className: 'grid grid--2', style: { marginTop: '24px' } },
          h(Stat, { label: 'Five-year total', value: moneyShort(tco.total), note: 'Illustrative assumptions, editable in the Lab', accent: true }),
          h(Stat, { label: 'Monthly reality', value: moneyShort(tco.monthly), note: 'All-in average, not a finance quote' })
        ),
        h('div', { className: 'row', style: { marginTop: '22px', alignItems: 'flex-end' } },
          h('div', { style: { maxWidth: '220px', flex: '1 1 180px' } },
            h(Field, { id: 'home-price', label: 'Try a vehicle price' },
              h(NumberInput, {
                id: 'home-price', value: price, min: 0,
                onChange: setPrice
              })
            )
          ),
          h(Button, { href: '#ownership', icon: 'arrow' }, 'Open the Lab')
        ),
        h('p', { className: 'faint small', style: { marginTop: '12px' } }, 'Assumes Rs 280/litre, 1,200 km/month, 12 km/l, 12% annual depreciation. These are planning assumptions, not market quotes.')
      )
    )
  );
}

export function Home() {
  const app = useApp();

  function runSaved(item) {
    app.setFinderSeed({ criteria: Object.assign({}, item.criteria), at: Date.now() });
    app.go('find');
  }

  return h('div', null,
    h('section', { className: 'hero' },
      h('div', { className: 'hero__media' },
        h('img', { src: 'assets/hero.jpg', alt: 'A silver luxury sedan in a dark studio, lit from the side', fetchPriority: 'high' })
      ),
      h('div', { className: 'wrap hero__inner' },
        h('div', { className: 'hero__copy' },
          h('span', { className: 'eyebrow' }, 'QUA · Automotive intelligence for Pakistan'),
          h('h1', null, 'Buy with ', h('em', null, 'clarity.')),
          h('p', { className: 'hero__lead' }, 'Find the right car, understand what it really costs, and test the seller’s story before money changes hands. QUA is the buyer’s side of the market.'),
          h('div', { className: 'hero__actions' },
            h(Button, { href: '#find', icon: 'search', size: 'lg' }, 'Find my car'),
            h(Button, { href: '#intelligence', variant: 'ghost', size: 'lg', icon: 'spark' }, 'Ask QUA')
          ),
          h('div', { className: 'hero__facts' },
            h('div', { className: 'hero__fact' }, h('b', null, '6'), h('span', null, 'Buyer tools')),
            h('div', { className: 'hero__fact' }, h('b', null, '0'), h('span', null, 'Listings hosted')),
            h('div', { className: 'hero__fact' }, h('b', null, 'Local'), h('span', null, 'Your data stays'))
          )
        ),
        h(HeroConsole)
      )
    ),

    h('div', { className: 'section section--tight section--flush' },
      h(FinderExperience, { mode: 'home' })
    ),

    h('section', { className: 'section' },
      h('div', { className: 'wrap' },
        h(SectionHead, {
          eyebrow: 'The intelligence suite',
          title: 'Six tools for the buyer’s side.',
          text: 'Each tool does one job well. AI is used where it adds judgement; the maths and the marketplace links stay deterministic.'
        }),
        h('div', { className: 'suite-grid' }, SUITE.map((tool, index) => h(Reveal, { key: tool.route, delay: index % 3 },
          h('a', { href: '#' + tool.route, className: 'card card--link tool-card' },
            h('div', null,
              h('div', { className: 'card__top' },
                h('div', { className: 'card__icon' }, h(Icon, { name: tool.icon, size: 20 })),
                h('span', { className: 'tool-card__index' }, tool.index)
              ),
              h('h3', { className: 'tool-card__title' }, tool.title),
              h('p', { className: 'tool-card__desc' }, tool.desc)
            ),
            h('div', { className: 'tool-card__meta' },
              h('span', null, tool.meta),
              h('span', { className: 'tool-card__arrow' }, '↗')
            )
          )
        )))
      )
    ),

    h('section', { className: 'section section--surface' },
      h('div', { className: 'wrap split' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Not a listing feed'),
          h('h2', null, 'A buying brief, not another scroll.'),
          h('p', { className: 'muted' }, 'QUA does not host cars, sellers or prices. It helps you decide what to look for, what it will cost and what to verify — then sends you to the marketplace with a better search.'),
          h('div', { className: 'intel-points' },
            h('div', { className: 'intel-point' },
              h('span', { className: 'intel-point__n' }, '01'),
              h('div', null, h('h3', null, 'Understand the fit'), h('p', null, 'Budget, family size, city and usage become a segment and a set of trade-offs.'))
            ),
            h('div', { className: 'intel-point' },
              h('span', { className: 'intel-point__n' }, '02'),
              h('div', null, h('h3', null, 'Understand the cost'), h('p', null, 'On-road, monthly and five-year ownership — with every assumption visible.'))
            ),
            h('div', { className: 'intel-point' },
              h('span', { className: 'intel-point__n' }, '03'),
              h('div', null, h('h3', null, 'Understand the risk'), h('p', null, 'Seller claims become questions, documents and inspection priorities.'))
            )
          )
        ),
        h('div', { className: 'intel-visual' },
          h('img', { src: 'assets/detail.jpg', alt: 'Close-up of a modern car headlight and body panel', loading: 'lazy' }),
          h('div', { className: 'intel-visual__tag' }, h('i'), 'Inspection intelligence · not a certificate')
        )
      )
    ),

    h(OwnershipTeaser),

    h('section', { className: 'section' },
      h('div', { className: 'wrap' },
        h(SectionHead, { eyebrow: 'How QUA works', title: 'Three steps. No noise.' }),
        h('div', { className: 'step-grid' },
          h('div', { className: 'step' }, h('h3', null, 'Build the brief'), h('p', null, 'Set a budget, city, family size and priorities. QUA turns them into criteria, not a sales pitch.')),
          h('div', { className: 'step' }, h('h3', null, 'Prepare the search'), h('p', null, 'Open a filtered PakWheels or OLX search, with every carried and missing filter listed.')),
          h('div', { className: 'step' }, h('h3', null, 'Verify before you pay'), h('p', null, 'Compare up to four cars, run the checklist and test the seller’s claims.'))
        )
      )
    ),

    h('section', { className: 'section section--surface' },
      h('div', { className: 'wrap' },
        h('div', { className: 'section-head' },
          h('div', null,
            h('span', { className: 'eyebrow' }, 'Saved in this browser'),
            h('h2', null, 'Your recent searches'),
            h('p', null, 'No account, no email, no server copy. Saved searches live in this browser.')
          ),
          h(Button, { href: '#garage', variant: 'ghost', icon: 'garage' }, 'Open Garage')
        ),
        h(SavedSearches, {
          saved: app.saved,
          onRun: runSaved,
          onDelete: (id) => app.setSaved(app.saved.filter((item) => item.id !== id)),
          notify: app.notify,
          action: h(Button, { href: '#find' }, 'Prepare a search')
        })
      )
    ),

    h('section', { className: 'section' },
      h('div', { className: 'wrap' },
        h(Panel, { accent: true, className: 'center' },
          h('span', { className: 'eyebrow eyebrow--plain' }, 'Start with a better question'),
          h('h2', null, 'The right car is a decision, not an advert.'),
          h('p', { className: 'muted', style: { maxWidth: '58ch', margin: '12px auto 22px' } }, 'Use QUA to narrow the search, understand the cost and walk into the viewing with the right questions.'),
          h('div', { className: 'row', style: { justifyContent: 'center' } },
            h(Button, { href: '#find', icon: 'search' }, 'Prepare my search'),
            h(Button, { href: '#intelligence', variant: 'ghost', icon: 'spark' }, 'Ask QUA')
          )
        )
      )
    )
  );
}
