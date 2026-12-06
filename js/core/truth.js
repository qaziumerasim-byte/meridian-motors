/* Truth Test. Deterministic first pass; AI can add context but never verify a car. */

import { num, nonNegative } from './format.js';

const FLAG_RULES = [
  {
    re: /token|advance|booking amount|deposit before|send money|easypaisa|jazzcash|bank transfer before/i,
    label: 'Money requested before inspection',
    advice: 'Never send a token, deposit or full payment before seeing the car and its documents.',
    severity: 'critical',
    weight: 4
  },
  {
    re: /no test drive|can.?t test drive|test drive not|not allowed to drive/i,
    label: 'Test drive refused',
    advice: 'A seller who refuses a test drive is hiding something or does not control the car. Walk away.',
    severity: 'critical',
    weight: 3
  },
  {
    re: /documents? (are |is )?(with|at) (a )?friend|registration.*(not available|missing|lost)|book.*(not available|with a friend)/i,
    label: 'Registration documents unavailable',
    advice: 'Original registration, seller CNIC and transfer letter must be seen before money changes hands.',
    severity: 'critical',
    weight: 3
  },
  {
    re: /accident.?free|no accident|never (been )?in an accident|zero accident/i,
    label: 'Absolute accident-free claim',
    advice: 'Ask for chassis, paint-depth and panel-gap inspection. A verbal claim is not evidence.',
    severity: 'high',
    weight: 2
  },
  {
    re: /genuine mileage|original mileage|mileage.*original|mileage.*guaranteed/i,
    label: 'Mileage guaranteed by the seller',
    advice: 'Check service history, pedal and seat wear, and registration/Excise records.',
    severity: 'high',
    weight: 2
  },
  {
    re: /first owner|single owner|one owner/i,
    label: 'Single-owner claim',
    advice: 'Verify the number of owners on the registration book and transfer history.',
    severity: 'medium',
    weight: 1
  },
  {
    re: /flood|water damage|rebuilt|salvage|total loss/i,
    label: 'History keyword needs explanation',
    advice: 'Ask directly for the incident, repair invoices and an independent inspection.',
    severity: 'high',
    weight: 2
  },
  {
    re: /urgent|another buyer|today only|last price|price.*today/i,
    label: 'Pressure to decide quickly',
    advice: 'Artificial urgency is a negotiation tactic. Take the car for an inspection before deciding.',
    severity: 'medium',
    weight: 1
  },
  {
    re: /no faults|nothing to fix|perfect condition|showroom condition/i,
    label: 'Perfection claim',
    advice: 'Ask for a cold start, a test drive and a mechanic’s inspection. Every used car has wear.',
    severity: 'medium',
    weight: 1
  }
];

function words(value) {
  return String(value == null ? '' : value).trim();
}

function sentences(text) {
  return words(text)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 3)
    .slice(0, 10);
}

export function verifyFor(claim) {
  const t = claim.toLowerCase();
  if (/accident|paint|dent|panel|chassis|rust/.test(t)) {
    return 'Chassis and paint inspection by a qualified mechanic; check panel gaps and paint depth.';
  }
  if (/mileage|km|odometer/.test(t)) {
    return 'Service history, odometer wear and registration/Excise records.';
  }
  if (/owner|registration|book|transfer|document|cnic/.test(t)) {
    return 'Original registration book, seller CNIC and signed transfer letter.';
  }
  if (/engine|gearbox|transmission|clutch|suspension|brake/.test(t)) {
    return 'Cold start, test drive and a compression/leak inspection by a mechanic.';
  }
  if (/price|negotiable|final/.test(t)) {
    return 'Compare with at least three listings you have seen yourself; do not rely on the seller’s claim.';
  }
  return 'Ask for the document or inspection that proves it. If nothing can prove it, treat it as an unverified claim.';
}

export function analyzeTruth(input = {}) {
  const text = words(input.text);
  const inspection = words(input.inspection);
  const combined = (text + ' ' + inspection).trim();
  const hasDetails = ['make', 'model', 'year', 'mileage', 'price'].some((key) => words(input[key]));
  const flags = [];

  FLAG_RULES.forEach((rule) => {
    if (rule.re.test(combined)) {
      flags.push({ label: rule.label, advice: rule.advice, severity: rule.severity, weight: rule.weight });
    }
  });

  const claims = sentences(text).map((claim) => ({
    claim,
    verify: verifyFor(claim),
    risk: /guarantee|guaranteed|perfect|accident.?free|original mileage|first owner/i.test(claim) ? 'high' : 'medium'
  }));

  const price = nonNegative(input.price);
  const year = num(input.year);
  const mileage = num(input.mileage);
  const score = flags.reduce((sum, flag) => sum + flag.weight, 0);
  const critical = flags.some((flag) => flag.severity === 'critical');
  const enough = Boolean(combined || hasDetails);

  let code = 'INSUFFICIENT';
  let label = 'Not enough to assess';
  let tone = 'insufficient';
  let summary = 'Add the seller’s claims or the car’s basic details to generate a checklist.';

  if (enough) {
    if (critical || score >= 5) {
      code = 'WALK AWAY';
      label = 'Walk away';
      tone = 'walk';
      summary = 'The information contains a high-risk pattern. Do not send money; verify the car and the documents independently before continuing, if at all.';
    } else if (score >= 2) {
      code = 'NEGOTIATE';
      label = 'Negotiate';
      tone = 'negotiate';
      summary = 'Proceed only with an inspection and document checks, and use the open questions to negotiate.';
    } else {
      code = 'BUY';
      label = 'Buy — after inspection';
      tone = 'buy';
      summary = 'No major warning pattern was found in the text you provided. That is not a verification: complete a mechanic’s inspection and document checks first.';
    }
  }

  const questions = [
    'Can I see the original registration book and your CNIC at the viewing?',
    'Has this car ever been in an accident, repaired or repainted? Can my mechanic inspect the chassis?',
    'Is the mileage on the odometer the original mileage? What service records exist?',
    'Are there any outstanding loans, liens or transfer issues?',
    'Can we complete the transfer at the Excise and Taxation office together?'
  ];
  if (flags.some((f) => /Money requested/.test(f.label))) {
    questions.unshift('Will you allow a full inspection and test drive before any payment?');
  }
  if (mileage === null) questions.push('What is the exact odometer reading, and can I photograph it?');
  if (year === null) questions.push('What is the model year on the registration book?');

  const negotiation = [
    'Make the offer conditional on a mechanic’s inspection and clean documents.',
    'Use any inspection finding as a negotiation point, not as an accusation.',
    'Compare the asking price with at least three listings you have seen yourself.',
    'Never pay a token or advance before the inspection.'
  ];

  const limitations = [
    'This is a text analysis, not a vehicle inspection, valuation or fraud determination.',
    'QUA has no access to the car, its documents, service history or live market prices.',
    'A seller can omit the problem. Absence of a red flag is not evidence of a good car.',
    'Verify every claim with a qualified mechanic and the registration authority.'
  ];
  if (!text) limitations.push('No seller claims were provided; only the details you entered were considered.');
  if (!price) limitations.push('No asking price was provided, so price fairness was not assessed.');

  let confidence = 'low';
  if (hasDetails && text.length > 80) confidence = 'medium';
  if (hasDetails && text.length > 240 && flags.length <= 1) confidence = 'medium';

  return {
    code, label, tone, summary, score, confidence,
    claims, flags, questions, negotiation, limitations,
    details: { price, year, mileage },
    mode: 'deterministic'
  };
}

const CODE_RANK = { INSUFFICIENT: 0, BUY: 1, NEGOTIATE: 2, 'WALK AWAY': 3 };
const CODE_LABEL = { BUY: 'Buy — after inspection', NEGOTIATE: 'Negotiate', 'WALK AWAY': 'Walk away', INSUFFICIENT: 'Not enough to assess' };
const CODE_TONE = { BUY: 'buy', NEGOTIATE: 'negotiate', 'WALK AWAY': 'walk', INSUFFICIENT: 'insufficient' };

export function mergeUnique(baseList, remoteList, keyOf, max) {
  const seen = {};
  return (baseList || []).concat(Array.isArray(remoteList) ? remoteList : []).filter((item) => {
    const key = keyOf(item);
    if (!key || seen[key]) return false;
    seen[key] = true;
    return true;
  }).slice(0, max);
}

export function mergeResult(base, remote, mode) {
  if (!remote || typeof remote !== 'object') return Object.assign({}, base, { mode });
  const remoteCode = CODE_RANK[remote.code] == null ? base.code : remote.code;
  const code = CODE_RANK[remoteCode] > CODE_RANK[base.code] ? remoteCode : base.code;
  return Object.assign({}, base, {
    code,
    label: code === base.code ? base.label : (remote.label || CODE_LABEL[code]),
    tone: CODE_TONE[code],
    summary: base.summary,
    confidence: code === base.code ? base.confidence : (remote.confidence || base.confidence),
    claims: mergeUnique(base.claims, remote.claims, (item) => String(item && item.claim || '').toLowerCase(), 16),
    flags: mergeUnique(base.flags, remote.flags, (item) => String(item && item.label || '').toLowerCase(), 14),
    questions: mergeUnique(base.questions, remote.questions, (item) => String(item).toLowerCase(), 12),
    negotiation: mergeUnique(base.negotiation, remote.negotiation, (item) => String(item).toLowerCase(), 10),
    limitations: mergeUnique(base.limitations, remote.limitations, (item) => String(item).toLowerCase(), 12),
    mode
  });
}
