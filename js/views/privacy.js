import { h, Button, Notice, Panel } from '../ui/components.js';

export function PrivacyPage() {
  return h('div', null,
    h('section', { className: 'page-hero' },
      h('div', { className: 'wrap page-hero__inner' },
        h('div', null,
          h('span', { className: 'eyebrow' }, 'Privacy & AI'),
          h('h1', null, 'What leaves your browser — and what does not.'),
          h('p', null, 'QUA is local-first. Your garage, searches, comparisons and checklist live in this browser. AI tools are opt-in and send only what you choose to submit.')
        ),
        h('div', { className: 'page-hero__aside' },
          h(Button, { href: '#garage', variant: 'ghost', icon: 'garage' }, 'Your Garage')
        )
      )
    ),
    h('section', { className: 'section section--tight' },
      h('div', { className: 'wrap about-split' },
        h('div', { className: 'prose' },
          h('h3', null, 'Stored in this browser'),
          h('ul', null,
            h('li', null, 'Garage vehicles, notes and inspection history.'),
            h('li', null, 'Saved searches, comparison rows and checklist ticks.'),
            h('li', null, 'Your theme choice.')
          ),
          h('p', null, 'Clearing site data deletes these. QUA has no account and no server copy. Export a JSON backup from the Garage if you want to keep it.'),
          h('h3', null, 'Sent only when you use an AI tool'),
          h('ul', null,
            h('li', null, 'The text you type into the advisor, Truth Test or Market Intelligence.'),
            h('li', null, 'The photos you choose to upload for Vision, after your browser re-encodes them and removes metadata.'),
            h('li', null, 'A hashed IP counter so daily rate limits can be enforced.')
          ),
          h('p', null, 'QUA does not store your prompts, photos or AI answers on its server. The Worker keeps a daily usage counter and stores only a salted hash of your IP address, not the address itself.'),
          h('h3', null, 'AI providers'),
          h('p', null, 'When connected, the QUA Worker sends AI requests to Google’s Gemini API (free tier) as the primary provider, and may use Cloudflare Workers AI as a text fallback. On Gemini’s free tier, prompts and images may be used by Google to improve its products. Do not upload documents, number plates or personal details you do not want processed.'),
          h('h3', null, 'What AI cannot do'),
          h('p', null, 'AI output can be wrong, incomplete or out of date. QUA uses AI to explain, question and structure — never to certify a car, verify a seller, invent a price or replace a mechanic’s inspection.'),
          h('h3', null, 'Security'),
          h('p', null, 'API keys live only in server-side Worker secrets, never in this page or its JavaScript. Requests are origin-checked, rate-limited and time-limited. The AI can be switched off server-side without breaking the calculators, Finder, Compare, Checklist or Safety guidance.')
        ),
        h('div', { className: 'stack' },
          h(Panel, null,
            h('span', { className: 'kicker' }, 'The short version'),
            h('ul', { className: 'result-list', style: { marginTop: '12px' } },
              h('li', null, 'Local by default: garage and searches never leave the browser.'),
              h('li', null, 'AI is opt-in and consent-gated.'),
              h('li', null, 'No photo or prompt storage on QUA’s server.'),
              h('li', null, 'No API keys in frontend code.'),
              h('li', null, 'AI can be disabled without breaking the core tools.')
            )
          ),
          h(Notice, { tone: 'warn' },
            h('b', null, 'AI is guidance, not verification. '),
            'Always check the car’s documents, chassis number and mechanical condition with a qualified professional before paying.'
          )
        )
      )
    )
  );
}
