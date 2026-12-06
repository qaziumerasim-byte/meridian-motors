/* Deterministic car recommendations used by Ask QUA (AI and fallback). */

const CARS = [
  { make: 'Suzuki', model: 'Alto', variant: 'VXR / VXL (2019–present)', generation: '8th gen (Pakistan)', seats: 4,
    transmission: ['Manual', 'AGS'], fuelEconomy: '16–20 km/l (city, approximate)', maintenance: 'Low; parts and workshops are widely available.',
    cityFriendly: true, highwayFriendly: false, familyFriendly: false,
    strengths: ['Fuel economy', 'Reliability', 'Resale', 'Low running cost', 'Easy to park'],
    weaknesses: ['Space', 'Performance', 'Safety features on base variants', 'Highway stability'],
    priceBand: [1600000, 2800000] },
  { make: 'Suzuki', model: 'Wagon R', variant: 'VXR / VXL (2014–present)', generation: '2nd gen (Pakistan)', seats: 5,
    transmission: ['Manual', 'AGS'], fuelEconomy: '15–18 km/l (city, approximate)', maintenance: 'Low to medium; parts are common.',
    cityFriendly: true, highwayFriendly: false, familyFriendly: true,
    strengths: ['Fuel economy', 'Space', 'Reliability', 'Headroom', 'Resale'],
    weaknesses: ['Performance', 'Highway stability', 'Basic interior finish'],
    priceBand: [1900000, 3000000] },
  { make: 'Suzuki', model: 'Cultus', variant: 'VXR / VXL (2017–present)', generation: '2nd gen (Pakistan)', seats: 5,
    transmission: ['Manual', 'Automatic'], fuelEconomy: '14–17 km/l (city, approximate)', maintenance: 'Low to medium; parts are common.',
    cityFriendly: true, highwayFriendly: true, familyFriendly: true,
    strengths: ['Fuel economy', 'Reliability', 'Resale', 'Parts availability'],
    weaknesses: ['Space', 'Performance', 'Ride comfort on rough roads'],
    priceBand: [2200000, 3400000] },
  { make: 'Suzuki', model: 'Swift', variant: 'GLX / GL (2022–present)', generation: '4th gen (Pakistan)', seats: 5,
    transmission: ['Manual', 'Automatic'], fuelEconomy: '12–15 km/l (mixed, approximate)', maintenance: 'Medium; parts available in major cities.',
    cityFriendly: true, highwayFriendly: true, familyFriendly: false,
    strengths: ['Performance', 'Handling', 'Safety features', 'Resale'],
    weaknesses: ['Fuel economy', 'Space', 'Rear-seat room'],
    priceBand: [3800000, 5200000] },
  { make: 'Daihatsu', model: 'Mira', variant: 'X / L (imported)', generation: 'Imported kei car', seats: 4,
    transmission: ['Automatic'], fuelEconomy: '18–22 km/l (city, approximate)', maintenance: 'Medium; imported parts may be slower to source.',
    cityFriendly: true, highwayFriendly: false, familyFriendly: false,
    strengths: ['Fuel economy', 'Easy to park', 'Automatic availability'],
    weaknesses: ['Space', 'Performance', 'Parts availability', 'Resale of imports'],
    priceBand: [1400000, 2200000] },
  { make: 'Toyota', model: 'Yaris', variant: 'GLI / ATI (2020–present)', generation: 'XP150 (Pakistan)', seats: 5,
    transmission: ['Manual', 'CVT'], fuelEconomy: '13–16 km/l (mixed, approximate)', maintenance: 'Medium; Toyota service network is wide.',
    cityFriendly: true, highwayFriendly: true, familyFriendly: true,
    strengths: ['Reliability', 'Resale', 'Safety features', 'Service network'],
    weaknesses: ['Fuel economy', 'Price premium', 'Interior plastics'],
    priceBand: [3000000, 4800000] },
  { make: 'Honda', model: 'City', variant: '1.2L / 1.5L (5th gen)', generation: '5th gen (2021–present)', seats: 5,
    transmission: ['Manual', 'CVT'], fuelEconomy: '12–15 km/l (mixed, approximate)', maintenance: 'Medium; Honda parts are widely available.',
    cityFriendly: true, highwayFriendly: true, familyFriendly: true,
    strengths: ['Resale', 'Reliability', 'Safety features', 'Driving comfort', 'Space'],
    weaknesses: ['Fuel economy', 'Price premium', 'CVT behaviour in traffic'],
    priceBand: [3200000, 5500000] },
  { make: 'Toyota', model: 'Corolla', variant: 'GLI / Altis (11th/12th gen)', generation: '11th/12th gen (Pakistan)', seats: 5,
    transmission: ['Manual', 'Automatic'], fuelEconomy: '11–14 km/l (mixed, approximate)', maintenance: 'Medium; strong service network.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Reliability', 'Resale', 'Safety features', 'Space', 'Service network'],
    weaknesses: ['Fuel economy', 'Price premium', 'Size in tight parking'],
    priceBand: [4000000, 7500000] },
  { make: 'Honda', model: 'Civic', variant: 'VTi / Oriel (10th/11th gen)', generation: '10th/11th gen (Pakistan)', seats: 5,
    transmission: ['Manual', 'CVT'], fuelEconomy: '10–13 km/l (mixed, approximate)', maintenance: 'Medium to high; parts are available.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: false,
    strengths: ['Performance', 'Safety features', 'Resale', 'Driving dynamics'],
    weaknesses: ['Fuel economy', 'Price premium', 'Rear visibility', 'Running cost'],
    priceBand: [5500000, 9000000] },
  { make: 'Suzuki', model: 'Bolan', variant: 'Cargo / pickup (long-running)', generation: 'Legacy van', seats: 8,
    transmission: ['Manual'], fuelEconomy: '10–13 km/l (mixed, approximate)', maintenance: 'Low; simple mechanicals.',
    cityFriendly: true, highwayFriendly: false, familyFriendly: true,
    strengths: ['Space', 'Seating capacity', 'Low price', 'Parts availability'],
    weaknesses: ['Safety', 'Comfort', 'Fuel economy', 'Refinement'],
    priceBand: [900000, 1600000] },
  { make: 'Honda', model: 'BR-V', variant: 'i-VTEC (2017–present)', generation: '1st gen (Pakistan)', seats: 7,
    transmission: ['Manual', 'CVT'], fuelEconomy: '11–14 km/l (mixed, approximate)', maintenance: 'Medium; Honda service network.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Space', 'Seating capacity', 'Resale', 'Safety features'],
    weaknesses: ['Fuel economy', 'Third-row comfort', 'Price premium'],
    priceBand: [3500000, 5500000] },
  { make: 'KIA', model: 'Sportage', variant: 'LX / EX (2019–present)', generation: '4th gen (Pakistan)', seats: 5,
    transmission: ['Automatic'], fuelEconomy: '9–12 km/l (mixed, approximate)', maintenance: 'Medium to high; service network growing.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Space', 'Safety features', 'Comfort', 'Automatic availability', 'Performance'],
    weaknesses: ['Fuel economy', 'Running cost', 'Resale vs Toyota/Honda', 'Parts cost'],
    priceBand: [6500000, 10000000] },
  { make: 'Hyundai', model: 'Tucson', variant: 'GLS / Ultimate (2021–present)', generation: '4th gen (Pakistan)', seats: 5,
    transmission: ['Automatic'], fuelEconomy: '9–12 km/l (mixed, approximate)', maintenance: 'Medium to high.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Space', 'Safety features', 'Comfort', 'Technology'],
    weaknesses: ['Fuel economy', 'Running cost', 'Resale', 'Parts cost'],
    priceBand: [7500000, 11000000] },
  { make: 'Toyota', model: 'Fortuner', variant: 'G / V / Sigma 4', generation: '2nd gen (Pakistan)', seats: 7,
    transmission: ['Automatic'], fuelEconomy: '8–11 km/l (mixed, approximate)', maintenance: 'High; large tyres and service costs.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Space', 'Seating capacity', 'Resale', 'Reliability', 'Road presence'],
    weaknesses: ['Fuel economy', 'Running cost', 'Price premium', 'Size in cities'],
    priceBand: [12000000, 18000000] },
  { make: 'KIA', model: 'Carnival', variant: 'EX / SX (2022–present)', generation: '4th gen (Pakistan)', seats: 8,
    transmission: ['Automatic'], fuelEconomy: '8–11 km/l (mixed, approximate)', maintenance: 'High.',
    cityFriendly: false, highwayFriendly: true, familyFriendly: true,
    strengths: ['Space', 'Seating capacity', 'Comfort', 'Safety features'],
    weaknesses: ['Fuel economy', 'Running cost', 'Price premium', 'Resale', 'Size in cities'],
    priceBand: [12000000, 18000000] }
];

const PRIORITY_KEYWORDS = {
  'Fuel economy': ['Fuel economy', 'Low running cost'],
  'Reliability': ['Reliability'],
  'Resale': ['Resale'],
  'Safety': ['Safety features'],
  'Space': ['Space', 'Seating capacity', 'Headroom'],
  'Performance': ['Performance', 'Handling', 'Driving dynamics']
};

function scoreCar(car, brief) {
  const budget = Math.max(Number(brief.budgetMin) || 0, Number(brief.budgetMax) || 0);
  const family = Number(brief.family) || 1;
  const transmissionPref = brief.transmission || 'Any';
  const usage = brief.usage || 'mixed';
  const priorities = Array.isArray(brief.priorities) ? brief.priorities : [];
  let score = 0;
  const reasons = [];
  const compromises = [];

  if (budget > 0) {
    if (car.priceBand[1] <= budget * 1.15 && car.priceBand[0] <= budget) {
      score += 30;
      reasons.push('Typical used prices sit within or close to your ' + (brief.budgetMax ? '' : '') + 'budget ceiling');
    } else if (car.priceBand[0] > budget) {
      score -= 25;
      compromises.push('Typically sells above your budget ceiling');
    } else if (car.priceBand[1] < budget * 0.5) {
      score += 8;
      reasons.push('Leaves headroom in your budget for ownership costs');
    } else {
      score += 15;
      reasons.push('May be affordable depending on condition and negotiation');
    }
  } else {
    score += 10;
  }

  if (car.seats >= family) {
    score += 20;
    reasons.push('Seats ' + car.seats + ', enough for a household of ' + family);
  } else {
    score -= 25;
    compromises.push('Seats only ' + car.seats + ' against your household of ' + family);
  }

  if (transmissionPref && transmissionPref !== 'Any') {
    if (car.transmission.indexOf(transmissionPref) !== -1) {
      score += 15;
      reasons.push('Available in ' + transmissionPref);
    } else {
      score -= 30;
      compromises.push('Not commonly offered in ' + transmissionPref);
    }
  } else {
    score += 5;
  }

  if (usage === 'city' && car.cityFriendly) {
    score += 15;
    reasons.push('Well suited to city commuting and tight parking');
  }
  if (usage === 'highway' && car.highwayFriendly) {
    score += 15;
    reasons.push('Stable and comfortable on highways');
  }
  if (usage === 'family' && car.familyFriendly) {
    score += 15;
    reasons.push('Family-oriented space and access');
  }
  if (usage === 'mixed') {
    if (car.cityFriendly || car.highwayFriendly) {
      score += 8;
      reasons.push('Works for mixed city and highway use');
    }
  }

  priorities.forEach((priority) => {
    const keywords = PRIORITY_KEYWORDS[priority] || [priority];
    const strong = keywords.some((k) => car.strengths.indexOf(k) !== -1);
    const weak = keywords.some((k) => car.weaknesses.indexOf(k) !== -1);
    if (strong) {
      score += 8;
      reasons.push('Strong on ' + priority.toLowerCase());
    }
    if (weak) {
      score -= 4;
      compromises.push('Weaker on ' + priority.toLowerCase());
    }
  });

  if (car.weaknesses.indexOf('Safety') !== -1 && priorities.indexOf('Safety') !== -1) {
    compromises.push('Safety equipment varies by variant and year');
  }

  const uniqueReasons = Array.from(new Set(reasons)).slice(0, 5);
  const uniqueCompromises = Array.from(new Set(compromises)).slice(0, 4);

  return {
    make: car.make,
    model: car.model,
    variant: car.variant,
    generation: car.generation,
    seats: car.seats,
    transmission: car.transmission.join(' or '),
    fuelEconomy: car.fuelEconomy,
    maintenance: car.maintenance,
    strengths: car.strengths,
    weaknesses: car.weaknesses,
    priceBand: car.priceBand,
    score: score,
    reasons: uniqueReasons.length ? uniqueReasons : ['General fit for the stated budget'],
    compromises: uniqueCompromises
  };
}

export function recommendCars(brief, Q) {
  const normalized = brief || {};
  const ranked = CARS.map((car) => scoreCar(car, normalized))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.seats !== a.seats) return b.seats - a.seats;
      return a.priceBand[0] - b.priceBand[0];
    });

  const top = ranked.slice(0, 5);
  // Ensure at least 3 recommendations.
  const selected = top.length >= 3 ? top : ranked.slice(0, Math.max(3, ranked.length));

  const best = selected[0];
  return selected.map((rec, index) => {
    const city = normalized.city || '';
    const budgetMin = normalized.budgetMin || '';
    const budgetMax = normalized.budgetMax || '';
    const transmission = (normalized.transmission && normalized.transmission !== 'Any') ? normalized.transmission : 'Any';
    const criteria = {
      make: rec.make,
      model: rec.model,
      city: city,
      budgetMin: budgetMin,
      budgetMax: budgetMax,
      transmission: transmission,
      fuel: 'Any',
      body: 'Any',
      yearFrom: '',
      yearTo: '',
      mileageMax: ''
    };
    let pakwheels = '';
    let olx = '';
    if (Q) {
      try { pakwheels = Q.pakwheelsUrl(criteria); } catch (e) { pakwheels = ''; }
      try { olx = Q.olxUrl(criteria); } catch (e) { olx = ''; }
    }
    const rankNote = index === 0
      ? 'Best match for your stated requirements.'
      : ('Ranked lower than the best match: ' + ((rec.compromises && rec.compromises.length)
          ? rec.compromises[0]
          : 'lower overall fit for your stated priorities'));
    return Object.assign({}, rec, {
      rank: index + 1,
      bestMatch: index === 0,
      rankNote: rankNote,
      links: { pakwheels: pakwheels, olx: olx }
    });
  });
}

export { CARS };
