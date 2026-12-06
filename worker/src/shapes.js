import { ProviderError } from './errors.js';
import { array, object, oneOf, text } from './validate.js';

const bad = () => new ProviderError('ai', 'INVALID_SHAPE', 'The model returned an incomplete response.');

function strings(value, max, maxLength) {
  return array(value, max).map((item) => text(item, maxLength)).filter(Boolean);
}

function cappedConfidence(value) {
  const raw = text(value, 20).toLowerCase();
  return raw === 'high' || raw === 'medium' ? 'medium' : 'low';
}

function unique(items, max) {
  const seen = {};
  return items.filter((item) => {
    if (!item || seen[item]) return false;
    seen[item] = true;
    return true;
  }).slice(0, max);
}

const BASE_ADVISOR_LIMITS = [
  'This is general guidance, not an AI certification or a vehicle recommendation.',
  'QUA holds no listings, prices or availability. Verify every candidate on the marketplace and with a mechanic.'
];

const BASE_TRUTH_LIMITS = [
  'This is text analysis, not a vehicle inspection, valuation or fraud determination.',
  'QUA has no access to the car, its documents, service history or live market prices.',
  'Absence of a warning sign is not evidence that a car is good.'
];

const BASE_VISION_LIMITS = [
  'A photo cannot reveal hidden mechanical faults, structural damage, odometer fraud or accident history.',
  'This is not a vehicle inspection or certification. Pay a qualified mechanic before buying.',
  'Lighting, angle, dirt and image compression can hide or imitate defects.'
];

export function advisorShape(data) {
  const source = object(data);
  const answer = strings(source.answer, 6, 900);
  if (!answer.length) throw bad();
  const segments = array(source.segments, 4).map((item) => {
    const segment = object(item);
    return {
      title: text(segment.title, 120),
      detail: text(segment.detail, 500),
      why: text(segment.why, 300)
    };
  }).filter((segment) => segment.title && segment.detail);
  return {
    answer,
    segments,
    questions: unique(strings(source.questions, 8, 300), 8),
    assumptions: unique(strings(source.assumptions, 8, 300), 8),
    limitations: unique(strings(source.limitations, 8, 400).concat(BASE_ADVISOR_LIMITS), 10)
  };
}

export function truthShape(data) {
  const source = object(data);
  /* Some small models echo the allowed enum ("BUY|NEGOTIATE|...") instead of
     picking one value. Accept that by taking the first recognised token. */
  const rawCode = text(source.code, 40).toUpperCase().replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const allowed = ['BUY', 'NEGOTIATE', 'WALK AWAY', 'INSUFFICIENT'];
  let code = allowed.indexOf(rawCode) !== -1 ? rawCode : null;
  if (!code) {
    const tokens = rawCode.split(/[|,;/]+/).map((t) => t.trim()).filter(Boolean);
    code = tokens.find((t) => allowed.indexOf(t) !== -1) || null;
  }
  if (!code) throw bad();
  const claims = array(source.claims, 12).map((item) => {
    const claim = object(item);
    return {
      claim: text(claim.claim, 500),
      verify: text(claim.verify, 500),
      risk: oneOf(claim.risk, ['low', 'medium', 'high'], 'medium')
    };
  }).filter((claim) => claim.claim && claim.verify);
  const flags = array(source.flags, 10).map((item) => {
    const flag = object(item);
    return {
      label: text(flag.label, 160),
      advice: text(flag.advice, 500),
      severity: oneOf(flag.severity, ['medium', 'high', 'critical'], 'medium')
    };
  }).filter((flag) => flag.label && flag.advice);
  const confidence = cappedConfidence(source.confidence);
  return {
    code,
    label: text(source.label, 120) || code,
    summary: text(source.summary, 800),
    confidence,
    claims,
    flags,
    questions: unique(strings(source.questions, 8, 300), 8),
    negotiation: unique(strings(source.negotiation, 8, 300), 8),
    limitations: unique(strings(source.limitations, 8, 400).concat(BASE_TRUTH_LIMITS), 10)
  };
}

export function marketShape(data) {
  const source = object(data);
  const narrative = text(source.narrative, 1800);
  if (!narrative) throw bad();
  const flags = array(source.flags, 8).map((item) => text(typeof item === 'string' ? item : item && item.text, 300)).filter(Boolean);
  return { narrative, flags: unique(flags, 8) };
}

export function visionShape(data) {
  const source = object(data);
  const observations = array(source.observations, 8).map((item) => {
    const observation = object(item);
    return {
      area: text(observation.area, 120),
      finding: text(observation.finding, 500),
      basis: text(observation.basis, 300),
      confidence: cappedConfidence(observation.confidence)
    };
  }).filter((observation) => observation.area && observation.finding);
  return {
    summary: text(source.summary, 900),
    observations,
    cannotAssess: unique(strings(source.cannotAssess, 8, 300), 8),
    questions: unique(strings(source.questions, 8, 300), 8),
    limitations: unique(strings(source.limitations, 8, 400).concat(BASE_VISION_LIMITS), 10)
  };
}
