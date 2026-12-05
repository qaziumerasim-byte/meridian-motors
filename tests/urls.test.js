'use strict';

/*
 * QUA 1.0.0 URL regression suite.
 *
 * This is the approved 14,256-case PakWheels comparison from the QUA 1.0
 * validation work, made permanent:
 *
 *   - tests/fixtures/qua-data-1.0.0.js is a frozen copy of qua-data.js at the
 *     qua-1.0.0 tag (commit 008654a). Do not edit it by hand. Refresh it only
 *     with an approved change to the URL contract.
 *   - The 14,256 cases compare URL, carried filters, pending list, summary and
 *     brief against that baseline. Any difference fails the suite and names the
 *     exact input and both outputs.
 *   - tests/fixtures/olx-1.0.0.json freezes the 15 OLX edge cases, including
 *     the UI-level pendingFor() lists extracted from app.js.
 *
 * Run with: node --test tests/urls.test.js
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const BASELINE_PATH = path.join(__dirname, 'fixtures', 'qua-data-1.0.0.js');
const OLX_FIXTURE_PATH = path.join(__dirname, 'fixtures', 'olx-1.0.0.json');
const CURRENT_PATH = path.join(ROOT, 'qua-data.js');
const FINDER_PATH = path.join(ROOT, 'js', 'core', 'finder.js');

/* sha256 of qua-data.js at qua-1.0.0 (commit 008654a). */
const BASELINE_SHA256 = '5a02d5b93c81dec40a427642c3e4701946bfaade4f59220792b110551173d8d1';
/* sha256 of tests/fixtures/olx-1.0.0.json as generated from the same baseline. */
const OLX_FIXTURE_SHA256 = '84fdeb23f8f123702474029db9ef35df45e7ae1a3a5c20e51141e0b9f2bafde2';

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function loadQua(file) {
  const window = {};
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file });
  assert.ok(window.QUA, 'QUA global missing in ' + file);
  return window.QUA;
}

/* Pull pendingFor() out of the real UI so the test does not drift from a copy. */
function extractPendingFor() {
  const source = fs.readFileSync(FINDER_PATH, 'utf8');
  const start = source.indexOf('function pendingFor(');
  const end = source.indexOf('\n}\n\nexport { pendingFor };', start);
  assert.ok(
    start !== -1 && end > start,
    'pendingFor() moved or was renamed in js/core/finder.js; update extractPendingFor() in tests/urls.test.js'
  );
  return vm.runInNewContext('(' + source.slice(start, end + 2).trim() + ')', {});
}

function pakwheelsSnapshot(Q, raw) {
  return {
    url: Q.pakwheelsUrl(raw),
    carried: Q.carried(raw).pakwheels.join('|'),
    pending: Q.pending(raw).join('|'),
    summarise: Q.summarise(raw),
    brief: Q.brief(raw).split('\n').slice(0, 10).join('|')
  };
}

/* The exact case grid used by the approved 14,256-case comparison. */
function buildPakwheelsCases(Q) {
  const cities = Q.cities.map(function (city) { return city.slug; });
  const makes = [
    ['', ''], ['Toyota', ''], ['Honda', 'City'], ['toyota', 'corolla'], ['Suzuki', 'Alto'],
    ['Mercedes-Benz', 'C 200'], ['', 'City'], ['KIA', 'Sportage'], ['Range Rover', ''],
    ['mg', 'hs'], ['Land Rover', 'Defender']
  ];
  const budgets = [
    ['', ''], ['2000000', ''], ['', '5000000'], ['3000000', '5000000'],
    ['0', ''], ['', '0'], ['1500000', '9000000'], [' 2500000 ', ' 7500000 ']
  ];
  const years = [
    ['', ''], ['2015', ''], ['', '2020'], ['2010', '2015'],
    ['2018', '2022'], ['1980', ''], ['', '1980'], [' 2019 ', ' 2021 '], ['2023', '2012']
  ];
  const mileages = ['', '90000', ' 60000 ', '0', '150000'];

  const cases = [];
  let i = 0;
  for (const city of cities) {
    for (const makeModel of makes) {
      for (const budget of budgets) {
        for (const year of years) {
          cases.push({
            city: city,
            make: makeModel[0],
            model: makeModel[1],
            budgetMin: budget[0],
            budgetMax: budget[1],
            yearFrom: year[0],
            yearTo: year[1],
            mileageMax: mileages[i % mileages.length],
            fuel: Q.fuels[i % Q.fuels.length],
            transmission: Q.transmissions[i % Q.transmissions.length],
            body: Q.bodies[i % Q.bodies.length]
          });
          i += 1;
        }
      }
    }
  }
  return cases;
}

test('baseline fixtures match the approved qua-1.0.0 tag', function () {
  assert.equal(sha256(BASELINE_PATH), BASELINE_SHA256, 'qua-data baseline fixture was modified');
  assert.equal(sha256(OLX_FIXTURE_PATH), OLX_FIXTURE_SHA256, 'OLX fixture was modified');
});

test('14,256 PakWheels cases are identical to the qua-1.0.0 baseline', function () {
  const baseline = loadQua(BASELINE_PATH);
  const current = loadQua(CURRENT_PATH);
  const cases = buildPakwheelsCases(baseline);

  const firstDiffs = [];
  let differences = 0;

  cases.forEach(function (raw, index) {
    const expected = pakwheelsSnapshot(baseline, raw);
    const actual = pakwheelsSnapshot(current, raw);
    if (JSON.stringify(expected) !== JSON.stringify(actual)) {
      differences += 1;
      if (firstDiffs.length < 5) firstDiffs.push({ index: index, raw: raw, expected: expected, actual: actual });
    }
  });

  assert.equal(cases.length, 14256, 'case grid changed');
  assert.equal(
    differences,
    0,
    'PakWheels URL regression: ' + differences + ' difference(s)\n' + JSON.stringify(firstDiffs, null, 2)
  );
});

test('representative PakWheels URL is byte-identical to the approved output', function () {
  const Q = loadQua(CURRENT_PATH);
  assert.equal(
    Q.pakwheelsUrl({
      city: 'karachi', make: 'Honda', model: 'City',
      budgetMin: '3000000', budgetMax: '5000000',
      yearFrom: '2015', yearTo: '2023', mileageMax: '100000'
    }),
    'https://www.pakwheels.com/used-cars/search/-/ct_karachi/mk_honda/md_city/?pr_from=3000000&pr_to=5000000&yr_from=2015&yr_to=2023&ml_to=100000'
  );
});

test('15 OLX edge cases are identical to the qua-1.0.0 baseline', function () {
  const current = loadQua(CURRENT_PATH);
  const pendingFor = extractPendingFor();
  const fixture = JSON.parse(fs.readFileSync(OLX_FIXTURE_PATH, 'utf8'));

  assert.equal(fixture.length, 15, 'OLX fixture case count changed');

  fixture.forEach(function (expected) {
    const actual = {
      url: current.olxUrl(expected.raw),
      carried: current.carried(expected.raw).olx,
      olxPending: pendingFor('olx', current.normalise(expected.raw), current),
      pakwheelsPending: pendingFor('pakwheels', current.normalise(expected.raw), current),
      dataPending: current.pending(expected.raw)
    };
    /* Compare serialised values: arrays from the vm context have a different
       realm prototype, which deepStrictEqual rejects even when values match. */
    assert.equal(JSON.stringify(actual), JSON.stringify({
      url: expected.url,
      carried: expected.carried,
      olxPending: expected.olxPending,
      pakwheelsPending: expected.pakwheelsPending,
      dataPending: expected.dataPending
    }), expected.label);
  });
});

test('key OLX URLs are byte-identical to the approved output', function () {
  const Q = loadQua(CURRENT_PATH);

  assert.equal(
    Q.olxUrl({ make: 'Honda', model: 'City', city: 'karachi', budgetMin: '3000000', budgetMax: '5000000' }),
    'https://www.olx.com.pk/karachi_g4060695/cars_c84/q-honda-city?filter=make_eq_cars-honda%2Cprice_between_3000000_to_5000000'
  );
  assert.equal(Q.olxUrl({}), 'https://www.olx.com.pk/cars_c84');
  assert.equal(
    Q.olxUrl({ model: 'City', city: 'karachi' }),
    'https://www.olx.com.pk/karachi_g4060695/cars_c84'
  );
  assert.equal(
    Q.olxUrl({ make: 'Ferrari', city: 'karachi' }),
    'https://www.olx.com.pk/karachi_g4060695/cars_c84'
  );
  assert.equal(
    Q.olxUrl({ make: 'Mercedes-Benz', model: 'C 200' }),
    'https://www.olx.com.pk/cars_c84/q-mercedes-benz-c-200?filter=make_eq_mercedes'
  );
  assert.equal(
    Q.olxUrl({ city: 'sukkur', fuel: 'Electric', body: 'SUV' }),
    'https://www.olx.com.pk/sukkur_g4060702/cars_c84'
  );
});
