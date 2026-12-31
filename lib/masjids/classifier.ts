import type { MasjidNearMeRaw } from './types';
import { isValidCoordinate } from './geo';

export interface OsmElement {
  type: string;
  id: number | string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  class?: string;
  tags?: {
    name?: string;
    'name:en'?: string;
    'name:ar'?: string;
    'name:ur'?: string;
    'addr:street'?: string;
    'addr:housenumber'?: string;
    'addr:city'?: string;
    'addr:suburb'?: string;
    'addr:postcode'?: string;
    amenity?: string;
    building?: string;
    religion?: string;
    female?: string;
    'female:prayer_room'?: string;
    'female:wudu'?: string;
    women?: string;
    wheelchair?: string;
    wudu?: string;
    'wudu:foot_bath'?: string;
    parking?: string;
    jummah?: string;
    friday_prayer?: string;
    toilets?: string;
    [key: string]: string | undefined;
  };
}

export interface NominatimItem {
  place_id?: number | string;
  osm_id?: number | string;
  osm_type?: string;
  lat?: string | number;
  lon?: string | number;
  class?: string;
  type?: string;
  name?: string;
  display_name?: string;
  namedetails?: {
    'name:en'?: string;
    'name:ar'?: string;
    'name:ur'?: string;
    [key: string]: string | undefined;
  };
  address?: {
    amenity?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    [key: string]: string | undefined;
  };
  extratags?: {
    religion?: string;
    wheelchair?: string;
    female?: string;
    'female:prayer_room'?: string;
    'female:wudu'?: string;
    parking?: string;
    wudu?: string;
    jummah?: string;
    [key: string]: string | undefined;
  };
  tags?: {
    religion?: string;
    name?: string;
    'name:en'?: string;
    'name:ar'?: string;
    'name:ur'?: string;
    amenity?: string;
    building?: string;
    [key: string]: string | undefined;
  };
}

const MUSLIM_RELIGIONS = new Set(['muslim', 'islam', 'islamic']);

const NON_MUSLIM_RELIGIONS = new Set([
  'hindu',
  'hinduism',
  'christian',
  'christianity',
  'sikh',
  'sikhism',
  'jain',
  'jainism',
  'buddhist',
  'buddhism',
  'jewish',
  'judaism',
  'bahai',
  "baha'i",
  'shinto',
  'taoist',
  'taoism',
  'zoroastrian',
  'zoroastrianism',
  'pagan',
  'animist',
]);

const OSM_GEOMETRY_TYPES = new Set(['node', 'way', 'relation']);

const REJECTED_OSM_CLASSES = new Set([
  'information',
  'highway',
  'shop',
  'commercial',
  'office',
  'craft',
  'tourism',
  'railway',
  'leisure',
  'landuse',
]);

const REJECTED_OSM_TYPES = new Set([
  'board',
  'guidepost',
  'map',
  'bus_stop',
  'platform',
  'stop_position',
  'archaeological_site',
  'ruins',
  'monument',
  'memorial',
  'station',
  'attraction',
  'hotel',
  'guest_house',
  'restaurant',
  'cafe',
  'residential',
  'apartments',
]);

const REJECTED_NON_WORSHIP_AMENITIES = new Set([
  'school',
  'university',
  'college',
  'kindergarten',
  'hospital',
  'clinic',
  'pharmacy',
  'restaurant',
  'cafe',
  'fast_food',
  'shop',
  'bank',
  'fuel',
  'parking',
  'toilets',
  'museum',
  'library',
  'theatre',
  'cinema',
]);

const STRONG_NON_MUSLIM_WORD_KEYWORDS = [
  'temple',
  'mandir',
  'mandiram',
  'kovil',
  'devasthanam',
  'ram mandir',
  'ram temple',
  'shri ram',
  'sri ram',
  'iskcon',
  'church',
  'cathedral',
  'chapel',
  'basilica',
  'parish',
  'synagogue',
  'adventist',
  'baptist',
  'methodist',
  'presbyterian',
  'lutheran',
  'pentecostal',
  'anglican',
  'evangelical',
  'orthodox',
  'convent',
  'monastery',
  'gurdwara',
  'gurudwara',
  'singh sabha',
  'jain',
  'derasar',
  'tirthankar',
  'digambar',
  'shwetambar',
  'buddhist',
  'vihara',
  'vihare',
  'pagoda',
  'stupa',
  'gompa',
  'ashram',
  'shivalay',
];

const WEAK_NON_MUSLIM_WORD_KEYWORDS = [
  'shri',
  'sri',
  'swami',
  'devi',
  'shiva',
  'shiv',
  'mahadev',
  'hanuman',
  'durga',
  'ganesh',
  'ganpati',
  'krishna',
  'radha',
  'mata',
  'sanatan',
  'dham',
  'balaji',
  'samadhi',
  'matha',
  'peeth',
  'tirath',
  'teerth',
  'bhagwan',
  'vaishno',
  'kali',
  'jagannath',
  'sai baba',
  'ayappa',
  'murugan',
  'venkateshwara',
  'brahma',
  'vishnu',
  'sahib',
];

const NON_MUSLIM_WORD_KEYWORDS = [
  ...STRONG_NON_MUSLIM_WORD_KEYWORDS,
  ...WEAK_NON_MUSLIM_WORD_KEYWORDS,
];

const NON_MUSLIM_SCRIPT_KEYWORDS = [
  'मंदिर',
  'मंदिरम',
  'गुरुद्वारा',
  'चर्च',
  'आश्रम',
  'धाम',
  'शिवालय',
  'देवालय',
  'मठ',
];

const MUSLIM_POSITIVE_KEYWORDS = [
  'masjid',
  'mosque',
  'jami',
  'jamia',
  'jama',
  'markaz',
  'musalla',
  'musallah',
  'mussalah',
  'idgah',
  'eidgah',
  'namazgah',
  'namaz',
  'jumah',
  'khanqah',
  'khankah',
  'imambara',
  'imambargah',
  'dargah',
  'ziarat',
  'ziyarat',
  'asthan',
  'astana',
  'islamic',
  'islam',
  'muslim',
  'prayer room',
  'prayer hall',
  'prayer space',
  'ahl-e-hadith',
  'ahle hadees',
  'deoband',
  'barelvi',
  'sunni',
  'shia',
  'مسجد',
  'جامع',
  'مصلى',
  'حسينية',
  'مركز',
  'خانقاه',
  'خانقاہ',
  'حسینیہ',
  'درگاہ',
  'زیارت',
  'آستان',
  'نماز',
  'إسلامي',
  'اسلامی',
  'عيدگاه',
  'امام بارگاه',
  'मस्जिद',
  'ईदगाह',
  'दरगाह',
  'खानक़ाह',
  'इमामबाड़ा',
];

const EXCLUDED_UNRELATED_BUSINESS_OR_CENTER_WORDS = [
  'community centre',
  'community center',
  'pvt',
  'ltd',
  'private limited',
  'llp',
  'nk group',
  'hospital',
  'clinic',
  'pharmacy',
  'hotel',
  'guest house',
  'restaurant',
  'cafe',
  'apartments',
  'residency',
  'fitness centre',
  'fitness center',
];

export function hasStrongNonMuslimText(text: string): boolean {
  if (!text) return false;
  const normalizedWords = ` ${text.toLowerCase().replace(/[^a-z0-9]/g, ' ')} `;
  for (const kw of STRONG_NON_MUSLIM_WORD_KEYWORDS) {
    if (normalizedWords.includes(` ${kw} `)) return true;
  }
  for (const kw of NON_MUSLIM_SCRIPT_KEYWORDS) {
    if (text.includes(kw)) return true;
  }
  return false;
}

export function hasNonMuslimText(text: string): boolean {
  if (!text) return false;
  const normalizedWords = ` ${text.toLowerCase().replace(/[^a-z0-9]/g, ' ')} `;
  for (const kw of NON_MUSLIM_WORD_KEYWORDS) {
    if (normalizedWords.includes(` ${kw} `)) return true;
  }
  for (const kw of NON_MUSLIM_SCRIPT_KEYWORDS) {
    if (text.includes(kw)) return true;
  }
  return false;
}

export function hasMuslimPositiveIndicator(text: string): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  for (const kw of MUSLIM_POSITIVE_KEYWORDS) {
    if (lower.includes(kw) || text.includes(kw)) return true;
  }
  return false;
}

function hasDisusedOrHistoricTags(tags: Record<string, string | undefined>): boolean {
  if (tags.ruins === 'yes' || tags.disused === 'yes' || tags.abandoned === 'yes') {
    return true;
  }
  if (tags['disused:amenity'] || tags['abandoned:amenity'] || tags['razed:amenity'] || tags['demolished:amenity']) {
    return true;
  }
  if (tags['disused:building'] || tags['abandoned:building'] || tags['razed:building']) {
    return true;
  }
  if (tags.historic === 'ruins' || tags.historic === 'archaeological_site') {
    return true;
  }
  return false;
}

/**
 * Validates whether an OpenStreetMap Overpass element or Nominatim item
 * is an active Muslim mosque, masjid, musalla, or Islamic prayer space.
 */
export function isMuslimPrayerSpace(item: OsmElement | NominatimItem): boolean {
  const nom = item as NominatimItem;
  const osm = item as OsmElement;
  const tags = (osm.tags ?? nom.tags ?? {}) as Record<string, string | undefined>;

  if (hasDisusedOrHistoricTags(tags)) return false;

  const itemClass = (nom.class || tags.amenity || '').toLowerCase();
  const rawType = (osm.type || nom.type || '').toLowerCase();
  const isOsmElement = OSM_GEOMETRY_TYPES.has(rawType) && Boolean(osm.tags);
  const itemType = isOsmElement ? '' : rawType;

  // Reject non-worship OSM classes unless explicitly verified as a mosque/muslim worship
  if (nom.class && REJECTED_OSM_CLASSES.has(nom.class.toLowerCase())) {
    const isExplicitMosque =
      itemType === 'mosque' ||
      tags.building === 'mosque' ||
      MUSLIM_RELIGIONS.has((nom.extratags?.religion || tags.religion || '').toLowerCase());
    if (!isExplicitMosque) return false;
  }

  // Reject non-worship types (signs, ruins, transport, hotels, residential)
  if (itemType && REJECTED_OSM_TYPES.has(itemType)) {
    return false;
  }

  const buildingTag = (tags.building || '').toLowerCase();
  if (buildingTag === 'residential' || buildingTag === 'apartments' || buildingTag === 'commercial' || buildingTag === 'retail') {
    // Allow residential/commercial building ONLY when it houses an explicit Muslim worship amenity
    if (tags.amenity !== 'place_of_worship' && tags.amenity !== 'prayer_room' && !MUSLIM_RELIGIONS.has((tags.religion || '').toLowerCase())) {
      return false;
    }
  }

  const rawAmenity = (nom.address?.amenity || tags.amenity || '').toLowerCase().trim();
  if (rawAmenity && REJECTED_NON_WORSHIP_AMENITIES.has(rawAmenity)) {
    return false;
  }

  // Explicit religion tag check
  const religion = (nom.extratags?.religion || tags.religion || '').toLowerCase().trim();
  if (religion) {
    if (NON_MUSLIM_RELIGIONS.has(religion) || !MUSLIM_RELIGIONS.has(religion)) {
      return false;
    }
  }

  // Reject non-Muslim keywords in the element's own name or amenity.
  // When an explicit Muslim tag (religion=muslim or building=mosque) or a strong
  // Muslim name (e.g. "Jamia Masjid Sahib", "Ziarat ... Sahib") is present,
  // only reject unmistakable non-Muslim words (temple, mandir, church, gurdwara…)
  // so South Asian / J&K honorifics like "Sahib" do not drop real masjids.
  const rawName = (nom.name || tags['name:en'] || tags.name || tags['name:ur'] || '').trim();
  const combined = `${rawName} ${rawAmenity}`;
  const hasExplicitMuslimTag =
    MUSLIM_RELIGIONS.has(religion) ||
    buildingTag === 'mosque' ||
    itemType === 'mosque';
  const hasStrongMuslimName = hasMuslimPositiveIndicator(rawName);
  if (hasExplicitMuslimTag || hasStrongMuslimName) {
    if (hasStrongNonMuslimText(combined)) return false;
  } else if (hasNonMuslimText(combined)) {
    return false;
  }

  // Reject unrelated community centres unless positively marked as Islamic/muslim prayer space
  if (rawAmenity === 'community_centre' && !MUSLIM_RELIGIONS.has(religion) && !hasMuslimPositiveIndicator(rawName)) {
    return false;
  }

  // Positive evidence requirements
  if (MUSLIM_RELIGIONS.has(religion)) {
    return true;
  }

  if (
    itemType === 'mosque' ||
    buildingTag === 'mosque' ||
    (itemClass === 'building' && itemType === 'mosque')
  ) {
    return true;
  }

  if (
    (rawAmenity === 'prayer_room' || rawAmenity === 'musalla' || rawAmenity === 'islamic_centre') &&
    (hasMuslimPositiveIndicator(combined) || !religion)
  ) {
    return true;
  }

  if (hasMuslimPositiveIndicator(combined)) {
    return true;
  }

  return false;
}

/**
 * Validates a Masjid Near Me API record:
 * - Respects `notMasjid`
 * - Rejects invalid or [0, 0] coordinates
 * - Rejects non-Muslim buildings and obvious non-mosque businesses/community centres
 */
export function isValidMasjidNearMeRecord(raw: MasjidNearMeRaw): boolean {
  if (!raw || raw.notMasjid === true) return false;

  const coords = raw.masjidLocation?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return false;
  const [lng, lat] = coords;
  if (!isValidCoordinate(lat, lng)) return false;

  const name = (raw.masjidName || '').trim();
  if (!name) {
    // Allow unnamed Masjid Near Me record only if verified and has real coords
    return true;
  }

  const lowerName = name.toLowerCase();
  const isPositiveMuslim = hasMuslimPositiveIndicator(name);
  if (isPositiveMuslim ? hasStrongNonMuslimText(name) : hasNonMuslimText(name)) {
    return false;
  }
  if (!isPositiveMuslim) {
    for (const badTerm of EXCLUDED_UNRELATED_BUSINESS_OR_CENTER_WORDS) {
      if (lowerName.includes(badTerm)) return false;
    }
  }

  return true;
}

export function resolveMasjidName(rawName: string | undefined): {
  name: string;
  isUnnamed: boolean;
} {
  const cleaned = (rawName || '').trim();
  if (!cleaned || /^(unnamed|place[ _]of[ _]worship)$/i.test(cleaned)) {
    return { name: 'Unnamed Masjid', isUnnamed: true };
  }
  return { name: cleaned, isUnnamed: false };
}
