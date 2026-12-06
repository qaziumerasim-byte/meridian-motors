/* Deterministic buyer advisor used when AI is unavailable. English, Roman Urdu and Urdu. */

import { moneyShort } from './format.js';
import { recommendCars } from './cars.js';

const SEGMENTS = [
  {
    key: 'compact',
    upTo: 2500000,
    en: {
      title: 'Compact hatchback',
      detail: '660–1000cc class. Easiest to park and run in city traffic; prioritise a clean example over features.'
    },
    ru: {
      title: 'Compact hatchback',
      detail: '660–1000cc class. Shehar ki traffic mein park karna aur chalana aasan; features se zyada saaf condition dekhein.'
    },
    ur: {
      title: 'کمپیکٹ ہیچ بیک',
      detail: '660–1000cc کلاس۔ شہر کی ٹریفک میں کھڑی کرنا اور چلانا آسان؛ خصوصیات سے زیادہ گاڑی کی صاف حالت دیکھیں۔'
    }
  },
  {
    key: 'small',
    upTo: 5000000,
    en: {
      title: 'Small hatchback or sedan',
      detail: '1000–1300cc class. A balance of fuel economy, parts availability and space for a small family.'
    },
    ru: {
      title: 'Chhoti hatchback ya sedan',
      detail: '1000–1300cc class. Fuel economy, parts ki availability aur chhote khandan ke liye jagah ka tawazun.'
    },
    ur: {
      title: 'چھوٹی ہیچ بیک یا سیڈان',
      detail: '1000–1300cc کلاس۔ ایندھن کی بچت، پرزوں کی دستیابی اور چھوٹے خاندان کے لیے جگہ کا توازن۔'
    }
  },
  {
    key: 'midsize',
    upTo: 10000000,
    en: {
      title: 'C-segment sedan or compact crossover',
      detail: '1300–1800cc class. More space and stability; check transmission, suspension and service history.'
    },
    ru: {
      title: 'C-segment sedan ya compact crossover',
      detail: '1300–1800cc class. Zyada jagah aur stability; transmission, suspension aur service history check karein.'
    },
    ur: {
      title: 'سی-سیگمنٹ سیڈان یا کمپیکٹ کراس اوور',
      detail: '1300–1800cc کلاس۔ زیادہ جگہ اور استحکام؛ ٹرانسمیشن، سسپنشن اور سروس ہسٹری چیک کریں۔'
    }
  },
  {
    key: 'large',
    upTo: Infinity,
    en: {
      title: 'Mid-size SUV or premium sedan',
      detail: 'Larger platform and running costs. Budget for tyres, insurance and maintenance, not just the price.'
    },
    ru: {
      title: 'Mid-size SUV ya premium sedan',
      detail: 'Bara platform aur zyada running cost. Sirf price nahi, tyres, insurance aur maintenance ka budget bhi rakhein.'
    },
    ur: {
      title: 'درمیانے سائز کی ایس یو وی یا پریمیم سیڈان',
      detail: 'بڑا پلیٹ فارم اور زیادہ اخراجات۔ صرف قیمت نہیں، ٹائر، انشورنس اور مرمت کا بجٹ بھی رکھیں۔'
    }
  }
];

const PRIORITY_NOTES = {
  'Fuel economy': {
    en: 'Compare real-world fuel consumption, not the brochure figure; ask the owner for a brim-to-brim record.',
    ru: 'Brochure ke figure ke bajaye asli fuel average compare karein; owner se brim-to-brim record maangein.',
    ur: 'بروشر کے اعداد کے بجائے حقیقی ایندھن اوسط کا موازنہ کریں؛ مالک سے فل ٹو فل ریکارڈ مانگیں۔'
  },
  Reliability: {
    en: 'Favour a model with local parts availability and a documented service history. A cheap car with no history is rarely cheap.',
    ru: 'Aisi model ko tarjeeh dein jiske parts local milte hon aur service history documented ho. History ke baghair sasti gaari asal mein sasti nahi hoti.',
    ur: 'ایسی ماڈل کو ترجیح دیں جس کے پرزے مقامی طور پر ملتے ہوں اور سروس ہسٹری دستاویزی ہو۔ ہسٹری کے بغیر سستی گاڑی اصل میں سستی نہیں ہوتی۔'
  },
  Resale: {
    en: 'Check how long comparable cars sit unsold, and avoid unusual imports or discontinued models.',
    ru: 'Dekhein ke milti julti gaariyan kitne din bina bikey khati hain; ajeeb imports ya discontinued models se bachein.',
    ur: 'دیکھیں کہ ملتی جلتی گاڑیاں کتنے دن بغیر بکے کھڑی رہتی ہیں؛ غیر معمولی امپورٹ یا بند شدہ ماڈلز سے بچیں۔'
  },
  Safety: {
    en: 'Check airbags, ABS, tyre age and structural repair history. Safety features are only useful if they still work.',
    ru: 'Airbags, ABS, tyres ki umar aur structural repair history check karein. Safety features tabhi kaam ke hain jab woh sahi kaam karte hon.',
    ur: 'ایئر بیگ، ABS، ٹائروں کی عمر اور ساخت کی مرمت کی تاریخ چیک کریں۔ حفاظتی خصوصیات تبھی مفید ہیں جب وہ درست کام کریں۔'
  },
  Space: {
    en: 'Measure the boot and test the third row with your actual family, not just the brochure.',
    ru: 'Boot naapein aur teesri row apne asli khandan ke saath test karein, sirf brochure par bharosa na karein.',
    ur: 'بوٹ کی پیمائش کریں اور تیسری قطار اپنے حقیقی خاندان کے ساتھ آزمائیں، صرف بروشر پر بھروسا نہ کریں۔'
  },
  Performance: {
    en: 'A larger engine costs more to buy and run. Test the car with a full load before deciding.',
    ru: 'Bara engine kharidne aur chalane mein zyada mehnga hai. Faisla karne se pehle gaari ko poore load ke saath test karein.',
    ur: 'بڑا انجن خریدنے اور چلانے میں زیادہ مہنگا ہے۔ فیصلے سے پہلے گاڑی کو مکمل بوجھ کے ساتھ آزمائیں۔'
  }
};

const USAGE_NOTES = {
  city: {
    en: 'Prioritise an automatic, a small turning circle and good low-speed visibility. A smaller engine is usually cheaper to run.',
    ru: 'Automatic, chhota turning circle aur low speed par saaf nazara tarjeeh dein. Chhota engine aam tor par sasta chalta hai.',
    ur: 'آٹومیٹک، کم ٹرننگ رداس اور کم رفتار پر واضح نظارے کو ترجیح دیں۔ چھوٹا انجن عام طور پر سستا چلتا ہے۔'
  },
  highway: {
    en: 'Prioritise stability, braking, cruise comfort and a taller top gear. Check tyre condition before negotiating.',
    ru: 'Stability, braking, cruise comfort aur lamba top gear tarjeeh dein. Mol-tol se pehle tyres ki condition check karein.',
    ur: 'استحکام، بریک، سفر کی آرام دہی اور لمبے ٹاپ گیئر کو ترجیح دیں۔ قیمت پر بات سے پہلے ٹائروں کی حالت چیک کریں۔'
  },
  family: {
    en: 'Check rear space, boot volume, ISOFIX anchors and air-conditioning performance on a hot day.',
    ru: 'Peechay ki jagah, boot ka size, ISOFIX anchors aur garmi ke din AC ki performance check karein.',
    ur: 'پچھلی جگہ، بوٹ کا حجم، آئیسوفکس اینکرز اور گرم دن میں ایئر کنڈیشننگ کی کارکردگی چیک کریں۔'
  }
};

const QUESTIONS = {
  en: [
    'What is the total monthly budget, including fuel, insurance and maintenance?',
    'How many people will travel in the car most days?',
    'Is parking tight, and do you need an automatic?',
    'How many kilometres do you drive in a month, mostly city or highway?',
    'Which three things matter most: fuel economy, reliability, resale, safety or space?'
  ],
  ru: [
    'Maheene ka kul budget kya hai, fuel, insurance aur maintenance samet?',
    'Aam dinon mein kitne log gaari mein safar karte hain?',
    'Parking tang hai, aur kya aap ko automatic chahiye?',
    'Maheene mein kitne kilometre chalate hain, zyada tar shehar mein ya highway par?',
    'Kaun si teen cheezein sab se ahem hain: fuel economy, reliability, resale, safety ya space?'
  ],
  ur: [
    'ماہانہ کل بجٹ کیا ہے، ایندھن، انشورنس اور مرمت سمیت؟',
    'عام دنوں میں کتنے افراد گاڑی میں سفر کریں گے؟',
    'پارکنگ تنگ ہے، اور کیا آپ کو آٹومیٹک چاہیے؟',
    'مہینے میں کتنے کلومیٹر چلاتے ہیں، زیادہ تر شہر میں یا ہائی وے پر؟',
    'کون سی تین چیزیں سب سے اہم ہیں: ایندھن کی بچت، بھروسہ، دوبارہ فروخت، حفاظت یا جگہ؟'
  ]
};

const LIMITATIONS = {
  en: [
    'This is rule-based guidance, not an AI answer or a vehicle recommendation.',
    'QUA holds no listings, prices or availability. Verify every candidate on the marketplace and with a mechanic.'
  ],
  ru: [
    'Yeh rule-based guidance hai, AI jawab ya kisi gaari ki sifarish nahi.',
    'QUA ke paas listings, prices ya availability nahi. Har candidate ko marketplace par aur mechanic ke saath verify karein.'
  ],
  ur: [
    'یہ قواعد پر مبنی رہنمائی ہے، کوئی AI جواب یا گاڑی کی سفارش نہیں۔',
    'QUA کے پاس اشتہارات، قیمتیں یا دستیابی نہیں۔ ہر گاڑی کو مارکیٹ پلیس پر اور مکینک کے ساتھ تصدیق کریں۔'
  ]
};

function languageOf(brief) {
  if (brief.language === 'Urdu') return 'ur';
  if (brief.language === 'Roman Urdu') return 'ru';
  return 'en';
}

function budgetOf(brief) {
  return Math.max(Number(brief.budgetMax) || 0, Number(brief.budgetMin) || 0);
}

function cityName(slug) {
  if (!slug) return '';
  return String(slug)
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function usageLabel(usage) {
  if (usage === 'city') return { en: 'city commuting', ru: 'shehar mein rozana', ur: 'شہر میں روزانہ' };
  if (usage === 'highway') return { en: 'mostly highway', ru: 'zyada tar highway', ur: 'زیادہ تر ہائی وے' };
  if (usage === 'family') return { en: 'family and school runs', ru: 'khandan aur school', ur: 'خاندان اور اسکول' };
  return { en: 'mixed city and highway', ru: 'shehar aur highway mila kar', ur: 'شہر اور ہائی وے ملا کر' };
}

function minimumBudgetNote(lang) {
  if (lang === 'ru') return 'Budget ki saaf hadd rakhein aur registration, insurance, inspection aur fori marammat ke liye kam az kam 10% alag rakhein.';
  if (lang === 'ur') return 'بجٹ کی واضح حد رکھیں اور رجسٹریشن، انشورنس، معائنہ اور فوری مرمت کے لیے کم از کم 10% الگ رکھیں۔';
  return 'Set a clear budget ceiling and reserve at least 10% for registration, insurance, inspection and immediate repairs.';
}

function buildWhy(lang, budget) {
  if (budget > 0) {
    if (lang === 'ru') return 'Yeh aap ki ' + moneyShort(budget) + ' ki hadd mein aata hai, ownership cost ke liye jagah bhi bachti hai.';
    if (lang === 'ur') return 'یہ آپ کی ' + moneyShort(budget) + ' کی حد میں آتا ہے، ملکیت کے اخراجات کے لیے جگہ بھی بچتی ہے۔';
    return 'It fits the ' + moneyShort(budget) + ' ceiling you set with room for ownership costs.';
  }
  if (lang === 'ru') return 'Budget tay hone tak yeh aik sensibly starting point hai.';
  if (lang === 'ur') return 'بجٹ طے ہونے تک یہ ایک مناسب نقطہ آغاز ہے۔';
  return 'It is a sensible starting point until you set a budget.';
}

function buildAnswer(lang, chosen, notes, budget) {
  if (lang === 'ru') {
    return [
      'Segment se shuru karein, kisi ek ad se nahi. Aap ki zaroorat ke liye ' + chosen.ru.title.toLowerCase() + ' theek baithta hai, lekin har gaari ki condition badge se zyada ahem hai.',
      notes.length ? notes.join(' ') : minimumBudgetNote(lang),
      'Finder se PakWheels aur OLX par search banayein, phir Compare mein chaar gaariyan rakhein. Qeemat par baat se pehle documents aur chassis check karein.'
    ];
  }
  if (lang === 'ur') {
    return [
      'پہلے گاڑی کی قسم منتخب کریں، کسی ایک اشتہار کو بنیاد نہ بنائیں۔ آپ کی ضرورت کے لیے ' + chosen.ur.title + ' موزوں ہے، لیکن ہر گاڑی کی حالت برانڈ سے زیادہ اہم ہے۔',
      notes.length ? notes.join(' ') : minimumBudgetNote(lang),
      'Finder سے PakWheels اور OLX پر تلاش تیار کریں، پھر Compare میں چار گاڑیاں رکھیں۔ قیمت پر بات سے پہلے دستاویزات اور چیسیس کی جانچ کریں۔'
    ];
  }
  return [
    'Start with the segment, not a specific advert. A ' + chosen.en.title.toLowerCase() + ' fits what you described, but the condition of the individual car matters more than the badge.',
    notes.length ? notes.join(' ') : minimumBudgetNote(lang),
    'Use the Finder to build searches on PakWheels and OLX, then bring up to four candidates into Compare. Inspect documents and chassis before discussing price.'
  ];
}

function buildAssumptions(lang, { budget, city, family, usage, priorities }) {
  const cityText = city || (lang === 'en' ? 'not specified' : lang === 'ru' ? 'nahi bataya' : 'درج نہیں');
  const priorityText = priorities.length ? priorities.join(', ') : (lang === 'en' ? 'none selected' : lang === 'ru' ? 'koi nahi chuna' : 'کوئی منتخب نہیں');
  if (lang === 'ru') {
    return [
      budget > 0 ? 'Budget ki hadd: ' + moneyShort(budget) : 'Budget nahi diya gaya.',
      'Shehar: ' + cityText + '.',
      'Ghar ke afrad: ' + family + '.',
      'Istemaal: ' + usageLabel(usage).ru + '.',
      'Tarahjiyaat: ' + priorityText + '.'
    ];
  }
  if (lang === 'ur') {
    return [
      budget > 0 ? 'بجٹ کی حد: ' + moneyShort(budget) : 'بجٹ درج نہیں کیا گیا۔',
      'شہر: ' + cityText + '۔',
      'گھر کے افراد: ' + family + '۔',
      'استعمال: ' + usageLabel(usage).ur + '۔',
      'ترجیحات: ' + priorityText + '۔'
    ];
  }
  return [
    budget > 0 ? 'Budget ceiling: ' + moneyShort(budget) : 'No budget was provided.',
    'City: ' + cityText + '.',
    'Household size: ' + family + '.',
    'Primary use: ' + usageLabel(usage).en + '.',
    priorities.length ? 'Priorities: ' + priorityText + '.' : 'No priorities were selected.'
  ];
}

const Q = (typeof window !== 'undefined' && window.QUA) ? window.QUA : null;

export function adviseFallback(brief = {}, qua = null) {
  const lang = languageOf(brief);
  const budget = budgetOf(brief);
  const family = Number(brief.family) || 1;
  const usage = brief.usage || 'mixed';
  const city = cityName(brief.city);
  const priorities = Array.isArray(brief.priorities) ? brief.priorities : [];

  const chosen = SEGMENTS.find((segment) => budget > 0 && budget <= segment.upTo) || SEGMENTS[1];
  const segments = [{
    title: chosen[lang].title,
    detail: chosen[lang].detail,
    why: buildWhy(lang, budget)
  }];

  if (family >= 5) {
    segments.push(lang === 'ru'
      ? {
          title: 'Saat seats wali MPV ya family SUV',
          detail: 'Teesri row, saari seats ke saath boot space aur child-seat anchors tak rasai check karein.',
          why: 'Aap ke khandan ke size ki wajah se passenger space aur peechay se entry ahem hai.'
        }
      : lang === 'ur'
        ? {
            title: 'سات نشستوں والی MPV یا فیملی ایس یو وی',
            detail: 'تیسری قطار، تمام نشستوں کے ساتھ بوٹ کی جگہ اور چائلڈ سیٹ اینکرز تک رسائی چیک کریں۔',
            why: 'آپ کے خاندان کے حجم کی وجہ سے مسافروں کی جگہ اور پیچھے سے داخل ہونا اہم ہے۔'
          }
        : {
            title: 'Seven-seat MPV or family SUV',
            detail: 'Look at the third row, boot space with all seats up, and access to child-seat anchors.',
            why: 'Your household size makes passenger space and rear access a primary requirement.'
          });
  }

  const notes = [];
  if (USAGE_NOTES[usage]) notes.push(USAGE_NOTES[usage][lang]);
  if (priorities.indexOf('Fuel economy') !== -1) notes.push(PRIORITY_NOTES['Fuel economy'][lang]);
  if (priorities.indexOf('Reliability') !== -1) notes.push(PRIORITY_NOTES.Reliability[lang]);
  if (priorities.indexOf('Resale') !== -1) notes.push(PRIORITY_NOTES.Resale[lang]);
  if (priorities.indexOf('Safety') !== -1) notes.push(PRIORITY_NOTES.Safety[lang]);
  if (priorities.indexOf('Space') !== -1) notes.push(PRIORITY_NOTES.Space[lang]);
  if (priorities.indexOf('Performance') !== -1) notes.push(PRIORITY_NOTES.Performance[lang]);

  return {
    mode: 'deterministic',
    language: brief.language || 'English',
    answer: buildAnswer(lang, chosen, notes, budget),
    segments,
    recommendations: recommendCars(brief, qua || Q),
    questions: QUESTIONS[lang],
    assumptions: buildAssumptions(lang, { budget, city, family, usage, priorities }),
    limitations: LIMITATIONS[lang]
  };
}
