/**
 * discovery.js — Smarter Discovery & Personalization engine for Sri Lanka.
 *
 * Provides:
 *   1. Dual-monsoon seasonal recommendations (Yala / Maha / Inter-monsoon).
 *   2. Realistic Sri Lanka road distance & travel-time estimates.
 *   3. Curated multi-stop trails / collections resolved against live destinations.
 */

import { haversineKm } from './http.js';

export const MONTHS = [
  { num: 1, short: 'Jan', name: 'January' },
  { num: 2, short: 'Feb', name: 'February' },
  { num: 3, short: 'Mar', name: 'March' },
  { num: 4, short: 'Apr', name: 'April' },
  { num: 5, short: 'May', name: 'May' },
  { num: 6, short: 'Jun', name: 'June' },
  { num: 7, short: 'Jul', name: 'July' },
  { num: 8, short: 'Aug', name: 'August' },
  { num: 9, short: 'Sep', name: 'September' },
  { num: 10, short: 'Oct', name: 'October' },
  { num: 11, short: 'Nov', name: 'November' },
  { num: 12, short: 'Dec', name: 'December' }
];

const MONTH_NAME_TO_NUM = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12
};

// Sri Lanka dual-monsoon seasonal overview by month.
const MONTH_CLIMATE = {
  1:  { season: 'Northeast Dry Season', headline: 'Prime beach & hill country weather', summary: 'Dry, sunny skies across the south coast, west coast, and central highlands. Ideal for beaches, tea country, and wildlife.' },
  2:  { season: 'Northeast Dry Season', headline: 'Peak island-wide sunshine', summary: 'One of the driest months of the year—calm southern seas, clear mountain trails, and great visibility in the Cultural Triangle.' },
  3:  { season: 'Dry Transition', headline: 'Warm days across coasts & highlands', summary: 'Dry weather holds across the south, west, and hills, while the east coast begins warming up for its season.' },
  4:  { season: 'First Inter-Monsoon', headline: 'Festive season & calm mornings', summary: 'Warm island-wide with brief afternoon showers. East coast beaches open up and hill country mornings stay crisp.' },
  5:  { season: 'Southwest Monsoon (Yala)', headline: 'East coast & Cultural Triangle shine', summary: 'The southwest monsoon brings rain to the south and west, while Trincomalee, Arugam Bay, and the Cultural Triangle are sunny and dry.' },
  6:  { season: 'Southwest Monsoon (Yala)', headline: 'Best for east coast surf & ancient cities', summary: 'Dry, calm seas on the east coast and clear skies in Sigiriya, Polonnaruwa, and Anuradhapura.' },
  7:  { season: 'Southwest Monsoon (Yala)', headline: 'Peak east coast, safaris & Esala season', summary: 'Sunny east coast beaches, prime elephant gathering in Minneriya, and dry cultural heritage sites.' },
  8:  { season: 'Southwest Monsoon (Yala)', headline: 'East coast sunshine & hill-country dry spell', summary: 'August is peak season for the east coast, Cultural Triangle, and drier pockets of Ella and Kandy.' },
  9:  { season: 'Late Southwest Monsoon', headline: 'East coast surf & wildlife peaks', summary: 'Great conditions in Arugam Bay, Trincomalee, and Minneriya before the October inter-monsoon rains arrive.' },
  10: { season: 'Second Inter-Monsoon', headline: 'Lush landscapes & quiet heritage sites', summary: 'Island-wide afternoon showers bring lush green scenery and fewer crowds; morning excursions in the Cultural Triangle work best.' },
  11: { season: 'Northeast Monsoon (Maha)', headline: 'South & west coasts begin clearing', summary: 'Rains shift to the northeast while the south and west coasts start clearing up for whale-watching and beach season.' },
  12: { season: 'Northeast Monsoon (Maha)', headline: 'South coast & highlands peak season', summary: 'Bright, dry weather returns to Galle, Mirissa, Ella, and Yala—classic winter sun escape.' }
};

// Regional monsoon suitability by province slug.
const PROVINCE_IDEAL_MONTHS = {
  western:          [12, 1, 2, 3, 4],
  southern:         [12, 1, 2, 3, 4],
  sabaragamuwa:     [12, 1, 2, 3, 4],
  central:          [1, 2, 3, 4, 7, 8, 9],
  uva:              [1, 2, 3, 4, 7, 8, 9],
  eastern:          [4, 5, 6, 7, 8, 9],
  northern:         [3, 4, 5, 6, 7, 8, 9],
  'north-central':  [1, 2, 3, 4, 5, 6, 7, 8, 9],
  'north-western':  [1, 2, 3, 4, 5, 6, 7, 8, 9]
};

const PROVINCE_SHOULDER_MONTHS = {
  western:          [5, 11],
  southern:         [5, 11],
  sabaragamuwa:     [5, 11],
  central:          [5, 6, 12],
  uva:              [5, 6, 12],
  eastern:          [3, 10],
  northern:         [2, 10],
  'north-central':  [10, 12],
  'north-western':  [10, 12]
};

function parseBestTimeMonths(bestTime = '') {
  const text = String(bestTime).toLowerCase();
  if (!text) return null;
  if (/year[-\s]?round|all year/.test(text)) return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const months = new Set();
  // Match ranges like "December to April" or "May–September"
  const rangeRe = /(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*(?:to|-|–|—)\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)/gi;
  let m;
  while ((m = rangeRe.exec(text)) !== null) {
    const start = MONTH_NAME_TO_NUM[m[1].toLowerCase()];
    const end = MONTH_NAME_TO_NUM[m[2].toLowerCase()];
    if (start && end) {
      let cur = start;
      for (let i = 0; i < 12; i++) {
        months.add(cur);
        if (cur === end) break;
        cur = (cur % 12) + 1;
      }
    }
  }
  return months.size ? [...months] : null;
}

export function getMonthContext(monthNum) {
  const m = Number(monthNum);
  if (!Number.isInteger(m) || m < 1 || m > 12) return null;
  const info = MONTHS[m - 1];
  const climate = MONTH_CLIMATE[m];
  return { month: m, ...info, ...climate };
}

export function evaluateSeason(row, monthNum) {
  const m = Number(monthNum);
  if (!Number.isInteger(m) || m < 1 || m > 12) return null;
  const parsed = parseBestTimeMonths(row.best_time);
  const prov = String(row.province_slug || '').toLowerCase();
  const idealMonths = parsed || PROVINCE_IDEAL_MONTHS[prov] || [1, 2, 3, 4, 7, 8];
  const shoulderMonths = PROVINCE_SHOULDER_MONTHS[prov] || [];

  if (idealMonths.includes(m)) {
    return { status: 'ideal', label: 'Peak season', score: 3, month: m };
  }
  if (shoulderMonths.includes(m)) {
    return { status: 'good', label: 'Shoulder season', score: 2, month: m };
  }
  return { status: 'rainy', label: 'Monsoon showers', score: 1, month: m };
}

// ── Road distance & travel-time estimator ────────────────────────────────────

function isHillCountry(lat, lng) {
  return lat >= 6.65 && lat <= 7.45 && lng >= 80.35 && lng <= 81.15;
}

export function formatDuration(minutes) {
  const mins = Math.max(5, Math.round(minutes / 5) * 5);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

/**
 * Estimates realistic road distance and driving time between two Sri Lankan
 * coordinates using terrain-aware winding factors and average road speeds.
 */
export function estimateRoute(lat1, lng1, lat2, lng2) {
  const straightKm = haversineKm(lat1, lng1, lat2, lng2);
  const hilly = isHillCountry(lat1, lng1) || isHillCountry(lat2, lng2);
  const windingFactor = hilly ? 1.46 : 1.3;
  const roadKm = Math.max(1, Math.round(straightKm * windingFactor));
  const avgSpeedKmh = hilly ? 36 : 48;
  const driveMinutes = Math.max(5, Math.round((roadKm / avgSpeedKmh) * 60));
  return {
    straightKm,
    roadKm,
    driveMinutes,
    driveLabel: formatDuration(driveMinutes),
    terrain: hilly ? 'hill-country' : 'coastal-lowland'
  };
}

// ── Curated Collections / Trails ─────────────────────────────────────────────

export const CURATED_TRAILS = [
  {
    slug: 'hill-country-train-route',
    title: '5-Day Hill Country Train Route',
    subtitle: 'Misty tea estates, cloud forests & iconic highland railways',
    description: 'Follow Sri Lanka’s most celebrated highland corridor from the royal city of Kandy through emerald tea plantations, misty plateaus, and dramatic mountain bridges to Ella.',
    durationDays: 5,
    difficulty: 'Easy to Moderate',
    bestMonths: [1, 2, 3, 4, 7, 8, 9],
    seasonTag: 'Best Jan–Apr & Jul–Sep',
    transport: 'Scenic Train + Tuk-Tuk',
    highlights: ['Kandy to Ella blue train', 'World’s End sunrise walk', 'Nine Arch Bridge & Little Adam’s Peak'],
    stopSlugs: ['temple-of-the-tooth', 'nuwara-eliya', 'worlds-end', 'ella', 'ravana-falls']
  },
  {
    slug: 'hidden-south-coast-beaches',
    title: 'Hidden South Coast Beaches',
    subtitle: 'Colonial ramparts, turquoise coves & palm-fringed surf bays',
    description: 'Trace the golden southern shoreline from Dutch-era Galle Fort to quiet surf coves, whale-watching headlands, and laid-back tropical bays.',
    durationDays: 4,
    difficulty: 'Easy',
    bestMonths: [12, 1, 2, 3, 4],
    seasonTag: 'Best Dec–Apr',
    transport: 'Coastal Drive / Scooter',
    highlights: ['Sunset walk on Galle Fort ramparts', 'Snorkelling & reef coves', 'Whale watching in Mirissa'],
    stopSlugs: ['galle-fort', 'unawatuna', 'mirissa', 'tangalle']
  },
  {
    slug: 'ancient-kingdoms-heritage-trail',
    title: 'Ancient Kingdoms Heritage Trail',
    subtitle: 'UNESCO rock fortresses, sacred stupas & cave temples',
    description: 'Step back two millennia across Sri Lanka’s Cultural Triangle—climbing sky-high citadels, cycling through medieval ruins, and watching sunrise over the jungle canopy.',
    durationDays: 4,
    difficulty: 'Moderate',
    bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    seasonTag: 'Best Jan–Sep',
    transport: 'Private Car / Bicycle',
    highlights: ['Sunrise from Pidurangala Rock', 'Sigiriya Lion Rock frescoes', 'Polonnaruwa ancient ruins by bike'],
    stopSlugs: ['anuradhapura', 'sigiriya', 'pidurangala', 'polonnaruwa', 'dambulla-cave-temple']
  },
  {
    slug: 'wilderness-east-coast-escape',
    title: 'Wilderness & East Coast Escape',
    subtitle: 'Leopard safaris, world-class surf & calm turquoise lagoons',
    description: 'Designed for the May–September southwest monsoon: head east for dry sunshine, wildlife safaris, laid-back surf towns, and crystal-clear coral bays.',
    durationDays: 5,
    difficulty: 'Easy',
    bestMonths: [5, 6, 7, 8, 9],
    seasonTag: 'Best May–Sep (Yala dry season)',
    transport: 'Private Car / Safari Jeep',
    highlights: ['Yala leopard & elephant safari', 'Arugam Bay point breaks', 'Calm coral waters in Trincomalee'],
    stopSlugs: ['yala', 'arugam-bay', 'trincomalee']
  }
];
