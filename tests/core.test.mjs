import test from 'node:test';
import assert from 'node:assert/strict';

import { onRoadCosts, runningCosts, totalCostOfOwnership, affordability, planProgress } from '../js/core/ownership.js';
import { analyzeMarket, marketFlags, median } from '../js/core/market.js';
import { analyzeTruth } from '../js/core/truth.js';
import { normalizeCar, normalizeGarage, carTitle, planSummary } from '../js/core/garage.js';
import { adviseFallback } from '../js/core/advisor.js';
import { recommendCars } from '../js/core/cars.js';

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const w = {};
const __dirname = path.dirname(new URL(import.meta.url).pathname);
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '..', 'qua-data.js'), 'utf8'), { window: w });
const Q = w.QUA;

const near = (actual, expected, tolerance = 1) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, 'expected ' + actual + ' to be within ' + tolerance + ' of ' + expected);
};

const OWNERSHIP = {
  price: '5000000',
  registration: '120000',
  insurance: '85000',
  inspection: '25000',
  repairs: '60000',
  accessories: '0',
  downPct: '30',
  rate: '14',
  months: '60',
  fuelPrice: '280',
  kmPerMonth: '1200',
  kmPerLitre: '12',
  maintenanceYear: '70000',
  insuranceYear: '85000',
  otherYear: '30000',
  depreciationPct: '12',
  income: '250000',
  obligations: '50000'
};

test('ownership: on-road total includes every upfront extra', () => {
  const result = onRoadCosts(OWNERSHIP);
  assert.equal(result.extras, 290000);
  assert.equal(result.total, 5290000);
  assert.equal(result.down, 1587000);
  assert.equal(result.financed, 3703000);
  assert.ok(result.monthly > 80000 && result.monthly < 95000, 'finance installment is in a plausible range');
  assert.ok(result.totalPaid > result.total);
  assert.ok(result.markup > 0);
});

test('ownership: monthly fuel uses km, efficiency and fuel price', () => {
  const running = runningCosts(OWNERSHIP);
  near(running.fuelMonthly, 28000, 0.001);
  near(running.monthly, 28000 + 70000 / 12 + 85000 / 12 + 30000 / 12, 0.001);
  near(running.annualRunning, 28000 * 12 + 70000 + 85000 + 30000, 0.001);
});

test('ownership: five-year total reconciles to on-road + running - resale', () => {
  const tco = totalCostOfOwnership(OWNERSHIP, 5);
  near(tco.resale, 5000000 * Math.pow(0.88, 5), 0.001);
  near(tco.total, 5290000 + tco.running.annualRunning * 5 - tco.resale, 0.001);
  near(tco.monthly, tco.total / 60, 0.001);
  near(tco.depreciation, 5000000 - tco.resale, 0.001);
  assert.ok(tco.total > 0);
});

test('ownership: zero and hostile inputs never produce NaN or negative totals', () => {
  const zero = totalCostOfOwnership({}, 5);
  assert.equal(zero.total, 0);
  assert.equal(zero.monthly, 0);
  const hostile = totalCostOfOwnership({ price: '-5', downPct: '500', rate: '-2', months: '0', depreciationPct: '999' }, 5);
  assert.ok(Number.isFinite(hostile.total));
  assert.ok(hostile.total >= 0);
  assert.ok(hostile.depreciation >= 0);
});

test('affordability: bands are based on disposable income and are capped for the meter', () => {
  assert.equal(affordability({ income: 250000, obligations: 50000, monthly: 30000 }).label, 'Comfortable');
  assert.equal(affordability({ income: 250000, obligations: 50000, monthly: 50000 }).label, 'Manageable');
  assert.equal(affordability({ income: 250000, obligations: 50000, monthly: 75000 }).label, 'Stretched');
  assert.equal(affordability({ income: 250000, obligations: 50000, monthly: 120000 }).label, 'High risk');
  assert.equal(affordability({ income: 0, obligations: 0, monthly: 10000 }).label, 'High risk');
  assert.equal(affordability({ income: 100000, obligations: 90000, monthly: 0 }).sharePct, 0);
});

test('planning: months to target rounds up and progress is capped', () => {
  const plan = planProgress({ target: 6000000, saved: 1500000, monthly: 100000 });
  assert.equal(plan.remaining, 4500000);
  assert.equal(plan.months, 45);
  assert.equal(plan.progressPct, 25);
  assert.equal(planProgress({ target: 100, saved: 500, monthly: 0 }).progressPct, 100);
  assert.equal(planProgress({ target: 100, saved: 0, monthly: 0 }).months, null);
});

test('market: fewer than three comparables refuses to produce a range', () => {
  const result = analyzeMarket({ asking: '4500000', comparables: [{ price: '4200000' }, { price: '4400000' }] });
  assert.equal(result.status, 'insufficient');
  assert.equal(result.count, 2);
  assert.match(result.reason, /three comparables/i);
  assert.equal(median([]), null);
  assert.equal(median([1, 2, 3, 4]), 2.5);
});

test('market: median, quartiles, position and flags use only the supplied sample', () => {
  const result = analyzeMarket({
    asking: '4800000',
    comparables: [
      { price: '4000000', year: '2019', mileage: '50000', source: 'PakWheels' },
      { price: '4200000', year: '2019', mileage: '46000', source: 'OLX' },
      { price: '4600000', year: '2020', mileage: '38000', source: 'PakWheels' }
    ]
  });
  assert.equal(result.status, 'high');
  assert.equal(result.count, 3);
  assert.equal(result.median, 4200000);
  assert.equal(result.min, 4000000);
  assert.equal(result.max, 4600000);
  assert.equal(result.q1, 4100000);
  assert.equal(result.q3, 4400000);
  near(result.positionPct, (4800000 - 4200000) / 4200000 * 100, 0.001);
  assert.equal(result.confidence, 'low');
  assert.match(result.note, /small sample/i);
  const flags = marketFlags(result);
  assert.ok(flags.some((flag) => /above the median/i.test(flag.text)));
  assert.ok(flags.some((flag) => /Small sample/i.test(flag.text)));
});

test('truth: money and no-test-drive produce a walk-away warning pattern', () => {
  const result = analyzeTruth({
    make: 'Honda', model: 'City', year: '2019', price: '4200000', mileage: '48000',
    text: 'Accident-free, genuine mileage, first owner. Token required before viewing. No test drive.'
  });
  assert.equal(result.code, 'WALK AWAY');
  assert.equal(result.tone, 'walk');
  assert.ok(result.flags.some((flag) => flag.severity === 'critical'));
  assert.ok(result.flags.length >= 3);
  assert.equal(result.mode, 'deterministic');
  assert.ok(result.questions.length >= 5);
  assert.ok(result.questions[0].includes('payment'));
  assert.equal(result.claims.length, 3);
  assert.ok(result.limitations.some((line) => /not a vehicle inspection/i.test(line)));
});

test('truth: ordinary claims stay cautious and labelled as unverified', () => {
  const result = analyzeTruth({
    make: 'Suzuki', model: 'Alto', year: '2021', price: '2600000', mileage: '31000',
    text: 'First owner, service history available. Price slightly negotiable.'
  });
  assert.equal(result.code, 'BUY');
  assert.match(result.label, /after inspection/i);
  assert.match(result.summary, /not a verification/i);
  assert.equal(result.confidence, 'low');
  assert.ok(result.questions.length >= 5);
});

test('truth: empty input is insufficient and states missing price', () => {
  const result = analyzeTruth({});
  assert.equal(result.code, 'INSUFFICIENT');
  assert.equal(result.tone, 'insufficient');
  assert.equal(result.score, 0);
  assert.ok(result.claims.length === 0);
  assert.ok(result.limitations.some((line) => /No asking price/i.test(line)));
});

test('garage: untrusted imports are normalised and bounded', () => {
  const car = normalizeCar({
    make: ' Toyota ', model: 'Corolla', year: 2019, price: '6200000',
    status: 'Not a status', notes: 'x'.repeat(3000),
    inspections: [{ note: 'y'.repeat(700) }, null, 'not an object']
  });
  assert.equal(car.make, 'Toyota');
  assert.equal(car.status, 'Shortlist');
  assert.equal(car.notes.length, 2000);
  assert.equal(car.inspections.length, 1);
  assert.equal(car.inspections[0].note.length, 500);
  assert.equal(carTitle(car), 'Toyota Corolla');
  assert.deepEqual(normalizeGarage('not an array'), []);
  assert.equal(normalizeGarage(new Array(80).fill({ make: 'A' })).length, 50);
});

test('garage: plan summary matches the shared planning maths', () => {
  const summary = planSummary({ target: '6000000', saved: '1500000', monthly: '100000' });
  assert.equal(summary.remaining, 4500000);
  assert.equal(summary.months, 45);
});

test('advisor: English fallback reflects selected priorities and family size', () => {
  const result = adviseFallback({
    budgetMin: '2500000', budgetMax: '5000000', city: 'karachi', family: '5',
    usage: 'city', priorities: ['Reliability', 'Fuel economy'], language: 'English'
  }, Q);
  assert.equal(result.mode, 'deterministic');
  assert.equal(result.language, 'English');
  assert.equal(result.segments.length, 2);
  assert.match(result.answer[1], /real-world fuel consumption/i);
  assert.match(result.answer[1], /local parts availability/i);
  assert.match(result.assumptions[1], /Karachi/);
  assert.ok(result.questions.length === 5);
});

test('advisor: Roman Urdu fallback is actually localised', () => {
  const result = adviseFallback({
    budgetMax: '2500000', city: 'lahore', family: '4', usage: 'city',
    priorities: ['Safety'], language: 'Roman Urdu'
  });
  assert.equal(result.language, 'Roman Urdu');
  assert.match(result.answer[0], /Segment se shuru/i);
  assert.match(result.answer[1], /Airbags/i);
  assert.match(result.questions[0], /Maheene ka kul budget/i);
  assert.ok(result.segments[0].title.indexOf('Compact') === 0);
});

test('advisor: Urdu fallback uses Urdu script and two segments for a large family', () => {
  const result = adviseFallback({
    budgetMax: '9000000', city: 'islamabad', family: '6', usage: 'family',
    priorities: ['Space'], language: 'Urdu'
  });
  assert.equal(result.language, 'Urdu');
  assert.match(result.answer[0], /پہلے گاڑی کی قسم/);
  assert.match(result.questions[0], /ماہانہ کل بجٹ/);
  assert.equal(result.segments.length, 2);
  assert.match(result.segments[1].title, /MPV/);
});

test('cars: recommendCars returns 3-5 ranked models with working marketplace links', () => {
  const result = recommendCars({
    budgetMin: '2500000', budgetMax: '5000000', city: 'karachi', family: '5',
    usage: 'mixed', transmission: 'Automatic', priorities: ['Fuel economy', 'Reliability'], language: 'English'
  }, Q);
  assert.ok(Array.isArray(result));
  assert.ok(result.length >= 3 && result.length <= 5, 'expected 3-5 recommendations, got ' + result.length);
  assert.equal(result[0].bestMatch, true);
  result.forEach((car, index) => {
    assert.ok(car.make && car.model, 'missing make/model');
    assert.ok(typeof car.seats === 'number');
    assert.ok(car.transmission);
    assert.ok(car.fuelEconomy);
    assert.ok(Array.isArray(car.reasons) && car.reasons.length > 0);
    assert.ok(car.links && car.links.pakwheels && car.links.pakwheels.startsWith('https://www.pakwheels.com/'));
    assert.ok(car.links && car.links.olx && car.links.olx.startsWith('https://www.olx.com.pk/'));
    if (index > 0) assert.ok(car.rankNote && /Ranked lower/i.test(car.rankNote));
  });
});

test('advisor: fallback includes car recommendations', () => {
  const result = adviseFallback({
    budgetMin: '2500000', budgetMax: '5000000', city: 'karachi', family: '5',
    usage: 'city', priorities: ['Reliability', 'Fuel economy'], language: 'English'
  }, Q);
  assert.ok(Array.isArray(result.recommendations) && result.recommendations.length >= 3);
  assert.ok(result.recommendations[0].links.pakwheels.includes('pakwheels.com'));
});
