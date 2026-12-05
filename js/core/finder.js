/* Finder helpers. The URL builders themselves stay in qua-data.js. */

const Q = window.QUA;

export const PRESETS = [
  ['Under Rs 25 lakh', 2500000],
  ['Up to Rs 40 lakh', 4000000],
  ['Up to Rs 60 lakh', 6000000],
  ['Up to Rs 1 crore', 10000000]
];

export const ADVANCED_DEFAULTS = {
  yearFrom: '',
  yearTo: '',
  fuel: 'Any',
  transmission: 'Any',
  body: 'Any'
};

export function blankCriteria() {
  return Object.assign({}, Q.empty);
}

export function criteriaSummary(criteria) {
  return Q.summarise(criteria) || 'Any car, anywhere in Pakistan';
}

export function criteriaCarried(criteria) {
  return Q.carried(criteria);
}

export function criteriaBrief(criteria) {
  return Q.brief(criteria);
}

/* Kept as a plain function declaration so the URL regression suite can extract
   it from this file and test the real UI list, not a copy. */
function pendingFor(marketplace, c, q) {
  const list = [];
  if (marketplace === 'olx') {
    if (c.make && !q.olxMakeId(c.make)) list.push('Make: ' + q.displayCase(c.make) + ' (not in OLX’s make list)');
    if (c.city && !q.olxCityGeo(c.city)) list.push('City: ' + q.cityName(c.city));
    if (c.model && !c.make) list.push('Model: ' + q.displayCase(c.model) + ' (add a make to link it directly)');
    if (c.fuel && c.fuel !== 'Any') list.push('Fuel: ' + c.fuel);
    if (c.body && c.body !== 'Any') list.push('Body type: ' + c.body);
    return list;
  }
  if (c.fuel && c.fuel !== 'Any') list.push('Fuel: ' + c.fuel);
  if (c.transmission && c.transmission !== 'Any') list.push('Transmission: ' + c.transmission);
  if (c.body && c.body !== 'Any') list.push('Body type: ' + c.body);
  if (c.model && !c.make) list.push('Model: ' + q.displayCase(c.model));
  return list;
}

export { pendingFor };

export function resultFor(marketplace, criteria) {
  const normalized = Q.normalise(criteria);
  return {
    id: marketplace.id,
    name: marketplace.name,
    tag: marketplace.tag,
    url: marketplace.url(criteria),
    carried: marketplace.id === 'olx' ? Q.carried(criteria).olx : Q.carried(criteria).pakwheels,
    pending: pendingFor(marketplace.id, normalized, Q)
  };
}

export function resultsFor(criteria) {
  return Q.marketplaces.map((marketplace) => resultFor(marketplace, criteria));
}
