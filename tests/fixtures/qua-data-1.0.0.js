/* QUA reference data.
 *
 * This file contains NO vehicles, prices, listings or sellers.
 * It holds only: filter options for the finder, the city slugs used to build
 * marketplace URLs, the URL builders themselves, and the editorial checklist
 * and safety guidance.
 *
 * URL formats were derived from the marketplaces' own search forms, not from
 * scraping listings:
 *   PakWheels  /used-cars/search/-/ct_<city>/mk_<make>/md_<model>/
 *              query: pr_from, pr_to, yr_from, yr_to, ml_to, ec_from, ec_to
 *   OLX        /<city>_<geo>/cars_c84/q-<make>-<model>?filter=<filters>
 *              City is a path segment holding an OLX geo ID, so a city only goes
 *              in the link when QUA holds the geo ID harvested from OLX itself.
 *              Make uses make_eq_<id> from the same harvested list, and a make +
 *              model pair also becomes the free-text /q- path segment.
 *              Budget, year, mileage and transmission use OLX's own filter names
 *              (price_min_/max_/between_, year_*, mileage_max_, transmission_eq_).
 * Filters a marketplace does not reliably accept are NOT put in the URL;
 * QUA shows them in a copyable brief instead. OLX silently ignores or empties a
 * filter it does not recognise, so fuel and body type are never sent.
 */
(function (window) {
  'use strict';

  function slug(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /* Cities QUA offers for the PakWheels city filter.
     "slug" matches PakWheels' ct_ path segment.
     "olxGeo" is OLX's own location ID, read from OLX's location links. A city
     without one is never written into an OLX link. */
  var cities = [
    { name: 'Any city', slug: '', olxGeo: '' },
    { name: 'Karachi', slug: 'karachi', olxGeo: 'g4060695' },
    { name: 'Lahore', slug: 'lahore', olxGeo: 'g4060673' },
    { name: 'Islamabad', slug: 'islamabad', olxGeo: 'g4060615' },
    { name: 'Rawalpindi', slug: 'rawalpindi', olxGeo: 'g4060681' },
    { name: 'Faisalabad', slug: 'faisalabad', olxGeo: 'g4060660' },
    { name: 'Peshawar', slug: 'peshawar', olxGeo: 'g4060643' },
    { name: 'Multan', slug: 'multan', olxGeo: 'g4060675' },
    { name: 'Quetta', slug: 'quetta', olxGeo: 'g4060602' },
    { name: 'Hyderabad', slug: 'hyderabad', olxGeo: 'g4060693' },
    { name: 'Gujranwala', slug: 'gujranwala', olxGeo: 'g4060662' },
    { name: 'Sialkot', slug: 'sialkot', olxGeo: 'g4060686' },
    { name: 'Bahawalpur', slug: 'bahawalpur', olxGeo: 'g4060653' },
    { name: 'Sargodha', slug: 'sargodha', olxGeo: 'g4060684' },
    { name: 'Gujrat', slug: 'gujrat', olxGeo: 'g4060663' },
    { name: 'Abbottabad', slug: 'abbottabad', olxGeo: 'g4060640' },
    { name: 'Sahiwal', slug: 'sahiwal', olxGeo: 'g4060683' },
    { name: 'Sukkur', slug: 'sukkur', olxGeo: 'g4060702' }
  ];

  var fuels = ['Any', 'Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG', 'LPG'];
  var transmissions = ['Any', 'Automatic', 'Manual'];
  var bodies = ['Any', 'Sedan', 'Hatchback', 'SUV', 'Van', 'Pickup', 'Coupe'];

  var empty = {
    budgetMin: '',
    budgetMax: '',
    make: '',
    model: '',
    city: '',
    yearFrom: '',
    yearTo: '',
    mileageMax: '',
    fuel: 'Any',
    transmission: 'Any',
    body: 'Any'
  };

  function normalise(raw) {
    var c = {};
    Object.keys(empty).forEach(function (key) {
      var v = raw && raw[key] != null ? raw[key] : empty[key];
      c[key] = typeof v === 'string' ? v.trim() : v;
    });
    if (c.fuel in { Any: 1 }) c.fuel = 'Any';
    if (c.transmission in { Any: 1 }) c.transmission = 'Any';
    if (c.body in { Any: 1 }) c.body = 'Any';
    return c;
  }

  function citySlug(name) {
    var hit = cities.filter(function (c) { return c.slug && c.slug === slug(name); })[0];
    return hit ? hit.slug : slug(name);
  }

  function cityName(value) {
    var hit = cities.filter(function (c) { return c.slug && c.slug === slug(value); })[0];
    return hit ? hit.name : value;
  }

  /* Title-case only when the reader typed everything in lower case, so BMW
     and other acronyms survive untouched. */
  function displayCase(value) {
    var text = String(value == null ? '' : value);
    if (!/^[a-z0-9\s-]+$/.test(text)) return text;
    return text.replace(/(^|[\s-])([a-z])/g, function (m, sep, ch) { return sep + ch.toUpperCase(); });
  }

  /* ---------- PakWheels ---------- */
  function pakwheelsUrl(raw) {
    var c = normalise(raw);
    var segments = [];
    if (c.city) segments.push('ct_' + citySlug(c.city));
    if (c.make) segments.push('mk_' + slug(c.make));
    if (c.make && c.model) segments.push('md_' + slug(c.model));

    var path = 'https://www.pakwheels.com/used-cars/search/-/';
    if (segments.length) path += segments.join('/') + '/';

    var query = [];
    if (c.budgetMin) query.push('pr_from=' + parseInt(c.budgetMin, 10));
    if (c.budgetMax) query.push('pr_to=' + parseInt(c.budgetMax, 10));
    if (c.yearFrom) query.push('yr_from=' + parseInt(c.yearFrom, 10));
    if (c.yearTo) query.push('yr_to=' + parseInt(c.yearTo, 10));
    if (c.mileageMax) query.push('ml_to=' + parseInt(c.mileageMax, 10));
    if (c.model && !c.make) query.push('q=' + encodeURIComponent(c.model));

    return path + (query.length ? '?' + query.join('&') : '');
  }

  /* ---------- OLX Pakistan ---------- */
  /* OLX addresses a city by a geo ID and a make by an internal ID, and it does
     not accept a value it does not recognise: an unknown make or geo ID simply
     returns zero cars. So the link carries an ID only when it appears in the
     lists below, which are copied from OLX's own location links and make filter.
     A model is never turned into a catalogue ID; a make + model pair becomes the
     free-text /q-<make>-<model> path segment instead, which OLX resolves itself. */
  function olxCityGeo(name) {
    var hit = cities.filter(function (c) { return c.slug && c.slug === slug(name); })[0];
    return hit && hit.olxGeo ? hit.olxGeo : '';
  }

  /* Harvested from OLX's Cars > Make filter. The IDs are inconsistent on OLX's
     side (honda is cars-honda, toyota is toyota), so they are listed verbatim. */
  var olxMakeIds = [
    'adam', 'audi', 'baic', 'bmw', 'byd', 'cars-honda', 'cars-isuzu', 'cars-other',
    'cars-suzuki', 'cars-united', 'changan', 'chery', 'chevrolet', 'classic-antiques',
    'daewoo', 'daihatsu', 'datsun', 'deepal', 'dfsk', 'dongfeng', 'faw', 'fiat', 'ford',
    'gmc', 'gwm', 'haval', 'honri', 'hyundai', 'inverex', 'jac', 'jaecoo', 'jeep',
    'jetour', 'kia', 'land-rover', 'lexus', 'mazda', 'mercedes', 'mg', 'mitsubishi',
    'nissan', 'peugeot', 'prince', 'proton', 'range-rover', 'ssangyong', 'subaru',
    'tesla', 'toyota', 'volkswagen'
  ];

  var olxMakes = (function () {
    var map = {};
    olxMakeIds.forEach(function (id) {
      map[id.indexOf('cars-') === 0 ? id.slice(5) : id] = id;
    });
    map['mercedes-benz'] = 'mercedes';
    return map;
  })();

  function olxMakeId(make) {
    var key = slug(make);
    return key && olxMakes.hasOwnProperty(key) ? olxMakes[key] : '';
  }

  function olxModelQuery(c) {
    if (!c.make || !c.model) return '';
    return slug(c.make) + '-' + slug(c.model);
  }

  function olxUrl(raw) {
    var c = normalise(raw);
    var geo = c.city ? olxCityGeo(c.city) : '';
    var makeId = c.make ? olxMakeId(c.make) : '';
    var model = olxModelQuery(c);

    var path = 'https://www.olx.com.pk/';
    if (geo) path += slug(cityName(c.city)) + '_' + geo + '/';
    path += 'cars_c84';
    if (model) path += '/q-' + model;

    var filters = [];
    if (makeId) filters.push('make_eq_' + makeId);
    if (c.budgetMin && c.budgetMax) {
      filters.push('price_between_' + parseInt(c.budgetMin, 10) + '_to_' + parseInt(c.budgetMax, 10));
    } else if (c.budgetMin) {
      filters.push('price_min_' + parseInt(c.budgetMin, 10));
    } else if (c.budgetMax) {
      filters.push('price_max_' + parseInt(c.budgetMax, 10));
    }
    if (c.yearFrom && c.yearTo) {
      filters.push('year_between_' + parseInt(c.yearFrom, 10) + '_to_' + parseInt(c.yearTo, 10));
    } else if (c.yearFrom) {
      filters.push('year_min_' + parseInt(c.yearFrom, 10));
    } else if (c.yearTo) {
      filters.push('year_max_' + parseInt(c.yearTo, 10));
    }
    if (c.mileageMax) filters.push('mileage_max_' + parseInt(c.mileageMax, 10));
    if (c.transmission !== 'Any') filters.push('transmission_eq_' + slug(c.transmission));

    /* OLX separates the filters inside a single "filter" parameter with commas,
       exactly as its own search emits them. */
    return path + (filters.length ? '?filter=' + filters.join('%2C') : '');
  }

  /* What each link actually carries, and what the reader must set on the site. */
  function carried(raw) {
    var c = normalise(raw);
    var pw = [];
    var olx = [];
    if (c.city) pw.push('City');
    if (c.make) pw.push('Make');
    if (c.make && c.model) pw.push('Model');
    if (c.budgetMin || c.budgetMax) pw.push('Budget');
    if (c.yearFrom || c.yearTo) pw.push('Year');
    if (c.mileageMax) pw.push('Maximum mileage');

    if (c.city && olxCityGeo(c.city)) olx.push('City');
    if (c.make && olxMakeId(c.make)) olx.push('Make');
    if (olxModelQuery(c)) olx.push('Model');
    if (c.budgetMin || c.budgetMax) olx.push('Budget');
    if (c.yearFrom || c.yearTo) olx.push('Year');
    if (c.mileageMax) olx.push('Maximum mileage');
    if (c.transmission !== 'Any') olx.push('Transmission');

    return { pakwheels: pw, olx: olx };
  }

  function pending(raw) {
    var c = normalise(raw);
    var list = [];
    if (c.city) list.push('City: ' + c.city);
    if (c.budgetMin || c.budgetMax) list.push('Budget: ' + moneyRange(c.budgetMin, c.budgetMax));
    if (c.yearFrom || c.yearTo) list.push('Model year: ' + yearRange(c.yearFrom, c.yearTo));
    if (c.mileageMax) list.push('Maximum mileage: ' + Number(c.mileageMax).toLocaleString('en-US') + ' km');
    if (c.fuel !== 'Any') list.push('Fuel: ' + c.fuel);
    if (c.transmission !== 'Any') list.push('Transmission: ' + c.transmission);
    if (c.body !== 'Any') list.push('Body type: ' + c.body);
    if (c.model && !c.make) list.push('Model: ' + c.model + ' (add a make to link it directly)');
    return list;
  }

  function money(n) {
    if (n === '' || n == null || isNaN(n)) return '';
    var v = Number(n);
    if (v >= 10000000) return 'PKR ' + (v / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' crore';
    if (v >= 100000) return 'PKR ' + (v / 100000).toFixed(2).replace(/\.?0+$/, '') + ' lakh';
    return 'PKR ' + v.toLocaleString('en-US');
  }

  function moneyRange(min, max) {
    if (min && max) return money(min) + ' to ' + money(max);
    if (max) return 'up to ' + money(max);
    if (min) return 'from ' + money(min);
    return 'any';
  }

  function yearRange(from, to) {
    if (from && to) return from + ' to ' + to;
    if (from) return from + ' or newer';
    if (to) return to + ' or older';
    return 'any';
  }

  function summarise(raw) {
    var c = normalise(raw);
    var parts = [];
    var who = [displayCase(c.make), displayCase(c.model)].filter(Boolean).join(' ');
    parts.push(who || 'Any car');
    if (c.budgetMin || c.budgetMax) parts.push(moneyRange(c.budgetMin, c.budgetMax));
    if (c.city) parts.push(cityName(c.city));
    if (c.yearFrom || c.yearTo) parts.push(yearRange(c.yearFrom, c.yearTo) === 'any' ? '' : yearRange(c.yearFrom, c.yearTo));
    if (c.mileageMax) parts.push('under ' + Number(c.mileageMax).toLocaleString('en-US') + ' km');
    if (c.fuel !== 'Any') parts.push(c.fuel);
    if (c.transmission !== 'Any') parts.push(c.transmission);
    if (c.body !== 'Any') parts.push(c.body);
    return parts.filter(Boolean).join(' · ');
  }

  function brief(raw) {
    var c = normalise(raw);
    var lines = [];
    lines.push('QUA search brief');
    lines.push('Cars: ' + ([c.make, c.model].filter(Boolean).join(' ') || 'any'));
    lines.push('Budget: ' + moneyRange(c.budgetMin, c.budgetMax));
    lines.push('City: ' + (c.city || 'any'));
    lines.push('Model year: ' + yearRange(c.yearFrom, c.yearTo));
    lines.push('Maximum mileage: ' + (c.mileageMax ? Number(c.mileageMax).toLocaleString('en-US') + ' km' : 'any'));
    lines.push('Fuel: ' + c.fuel);
    lines.push('Transmission: ' + c.transmission);
    lines.push('Body type: ' + c.body);
    lines.push('');
    lines.push('PakWheels: ' + pakwheelsUrl(c));
    lines.push('OLX: ' + olxUrl(c));
    return lines.join('\n');
  }

  var marketplaces = [
    {
      id: 'pakwheels',
      name: 'PakWheels',
      tag: 'Pakistan’s largest used-car marketplace',
      note: 'City, make, model, budget, year and mileage are passed in the link.',
      url: pakwheelsUrl
    },
    {
      id: 'olx',
      name: 'OLX Pakistan',
      tag: 'Classifieds with a wide private-seller base',
      note: 'City, make, model, budget, year, mileage and transmission are passed in the link; set fuel and body type in OLX’s own filters.',
      url: olxUrl
    }
  ];

  /* ---------- Inspection checklist ---------- */
  var checklist = [
    {
      id: 'before',
      title: 'Before you travel',
      items: [
        { id: 'before-1', text: 'Confirm the asking price and whether it is negotiable' },
        { id: 'before-2', text: 'Ask for the registration book and chassis number in advance' },
        { id: 'before-3', text: 'Agree to meet in daylight, in a public place' },
        { id: 'before-4', text: 'Arrange a mechanic or a paid inspection service' },
        { id: 'before-5', text: 'Never send a booking token or advance payment' }
      ]
    },
    {
      id: 'documents',
      title: 'Documents to see',
      items: [
        { id: 'doc-1', text: 'Original registration book in the seller’s name' },
        { id: 'doc-2', text: 'Seller’s CNIC matching the registration book' },
        { id: 'doc-3', text: 'Transfer letter or NOC, signed and dated' },
        { id: 'doc-4', text: 'Excise and Taxation token / tax payment receipt' },
        { id: 'doc-5', text: 'Insurance papers, if any' },
        { id: 'doc-6', text: 'For imported cars: import documents and duty payment proof' },
        { id: 'doc-7', text: 'Service history and spare key' }
      ]
    },
    {
      id: 'exterior',
      title: 'Exterior',
      items: [
        { id: 'ext-1', text: 'Panel gaps even and consistent on both sides' },
        { id: 'ext-2', text: 'Paint shade matches across panels; no overspray on rubber or glass' },
        { id: 'ext-3', text: 'No rust around wheel arches, sills, boot floor or roof edges' },
        { id: 'ext-4', text: 'Tyres: tread depth, uneven wear, and matching manufacture dates' },
        { id: 'ext-5', text: 'Windscreen and lights free of cracks and chips' },
        { id: 'ext-6', text: 'Underbody free of fresh welding, dents and oil residue' }
      ]
    },
    {
      id: 'interior',
      title: 'Interior',
      items: [
        { id: 'int-1', text: 'Odometer reading matches wear on seats, pedals and steering' },
        { id: 'int-2', text: 'Air conditioning cools properly on the lowest setting' },
        { id: 'int-3', text: 'All windows, mirrors, locks and wipers work' },
        { id: 'int-4', text: 'Infotainment, cameras and sensors work' },
        { id: 'int-5', text: 'No dashboard warning lights after start-up' },
        { id: 'int-6', text: 'No damp smell, mould or water marks under the carpets' }
      ]
    },
    {
      id: 'engine',
      title: 'Engine bay',
      items: [
        { id: 'eng-1', text: 'Engine starts cleanly from cold' },
        { id: 'eng-2', text: 'Engine oil clean and at the right level' },
        { id: 'eng-3', text: 'Coolant clean, no oil film, no leaks under the radiator' },
        { id: 'eng-4', text: 'No blue, white or black smoke from the exhaust' },
        { id: 'eng-5', text: 'Steady idle with the air conditioning on' },
        { id: 'eng-6', text: 'Belts, hoses and battery terminals in good condition' }
      ]
    },
    {
      id: 'drive',
      title: 'Test drive',
      items: [
        { id: 'drv-1', text: 'At least 15 minutes including a fast road section' },
        { id: 'drv-2', text: 'Brakes pull straight, no grinding or vibration' },
        { id: 'drv-3', text: 'Suspension quiet over bumps; no knocking' },
        { id: 'drv-4', text: 'Gearbox shifts smoothly, including reverse' },
        { id: 'drv-5', text: 'Steering does not pull to one side' },
        { id: 'drv-6', text: 'Temperature gauge stays normal in traffic' }
      ]
    },
    {
      id: 'paperwork',
      title: 'Before you pay',
      items: [
        { id: 'pap-1', text: 'Chassis and engine numbers on the car match the registration book' },
        { id: 'pap-2', text: 'Registration verified with the Excise and Taxation office' },
        { id: 'pap-3', text: 'No outstanding loans, liens or stolen-vehicle record' },
        { id: 'pap-4', text: 'Written sale agreement and payment receipt signed by both sides' },
        { id: 'pap-5', text: 'Transfer process and its cost agreed in writing' }
      ]
    }
  ];

  /* ---------- Safety guidance ---------- */
  var safety = [
    {
      id: 'red-flags',
      title: 'Red flags that should stop you',
      items: [
        'The price is far below every comparable car you have seen.',
        'The seller asks for a token, deposit or full payment before you see the car.',
        'The registration book is “with a friend”, “at the office”, or only shown as a photo.',
        'The seller will not meet at their own address or a public place.',
        'Chassis or engine numbers are unreadable, restamped, or do not match the documents.',
        'The seller pushes you to decide today because “another buyer is coming”.',
        'Payment is requested by mobile wallet, crypto or a foreign account.'
      ]
    },
    {
      id: 'payments',
      title: 'Money and identity',
      items: [
        'Never transfer money before you have seen the car and its documents.',
        'Never share your CNIC, bank details, card number or one-time passwords.',
        'Pay only after a written agreement, ideally by a traceable bank transfer.',
        'Keep the receipt, the seller’s CNIC copy and the signed transfer letter.',
        'Do the ownership transfer at the Excise and Taxation office rather than promising to “do it later”.'
      ]
    },
    {
      id: 'online',
      title: 'Buying from an online ad',
      items: [
        'Treat every listing as unverified until you check it yourself.',
        'Reverse-search the photos: stolen photos usually appear in several ads.',
        'Call from a number you control and note whether the story stays consistent.',
        'Ask for a short video of the car with the registration book in frame.',
        'Report suspicious ads to the marketplace, and fraud to the local police or the FIA Cybercrime Wing.'
      ]
    },
    {
      id: 'imported',
      title: 'Imported and reconditioned cars',
      items: [
        'Ask for the import documents, bill of entry and duty payment proof.',
        'Check the auction sheet against the actual car, including grade and mileage.',
        'Confirm parts availability and service support before you commit.',
        'Verify the model year from the chassis number, not from the advert.'
      ]
    }
  ];

  window.QUA = {
    slug: slug,
    cities: cities,
    fuels: fuels,
    transmissions: transmissions,
    bodies: bodies,
    empty: empty,
    normalise: normalise,
    citySlug: citySlug,
    cityName: cityName,
    displayCase: displayCase,
    pakwheelsUrl: pakwheelsUrl,
    olxUrl: olxUrl,
    olxCityGeo: olxCityGeo,
    olxMakeId: olxMakeId,
    olxModelQuery: olxModelQuery,
    carried: carried,
    pending: pending,
    summarise: summarise,
    brief: brief,
    money: money,
    moneyRange: moneyRange,
    yearRange: yearRange,
    marketplaces: marketplaces,
    checklist: checklist,
    safety: safety
  };
})(window);
