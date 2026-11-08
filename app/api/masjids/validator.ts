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

export interface MasjidItem {
  id: string;
  name: string;
  nameAr?: string;
  address: string;
  lat: number;
  lng: number;
  distance: number; // in km
  bearing: number; // in degrees
  cardinal: string; // 'N', 'NE', etc.
  facilities: string[];
  googleMapsUrl: string;
  appleMapsUrl: string;
}

// Religious traditions to exclude completely
export const NON_MUSLIM_RELIGIONS = new Set([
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
  'baha\'i',
  'shinto',
  'taoist',
  'taoism',
  'zoroastrian',
  'zoroastrianism',
  'pagan',
  'animist',
]);

// Non-worship classes and types from OpenStreetMap (signs, ruins, transport, businesses)
export const REJECTED_OSM_CLASSES = new Set([
  'information',
  'highway',
  'shop',
  'commercial',
  'office',
  'craft',
  'tourism',
  'railway',
  'leisure',
]);

export const REJECTED_OSM_TYPES = new Set([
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
]);

// Word-token keywords in name or amenity indicating non-Muslim places of worship
export const NON_MUSLIM_WORD_KEYWORDS = [
  // Hindu deities, temples & traditions
  'temple',
  'mandir',
  'mandiram',
  'kovil',
  'devasthanam',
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
  'ram mandir',
  'ram temple',
  'shri ram',
  'sri ram',
  'mata',
  'sanatan',
  'dham',
  'ashram',
  'balaji',
  'samadhi',
  'matha',
  'peeth',
  'tirath',
  'teerth',
  'bhagwan',
  'iskcon',
  'vaishno',
  'kali',
  'jagannath',
  'sai baba',
  'ayappa',
  'murugan',
  'venkateshwara',
  'brahma',
  'vishnu',
  // Christian churches, chapels & saints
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
  // Sikh gurdwaras
  'gurdwara',
  'gurudwara',
  'sahib',
  'singh sabha',
  // Jain places
  'jain',
  'derasar',
  'tirthankar',
  'digambar',
  'shwetambar',
  // Buddhist places
  'buddhist',
  'vihara',
  'vihare',
  'pagoda',
  'stupa',
  'gompa',
];

// Non-Latin / regional script keywords indicating non-Muslim places
export const NON_MUSLIM_SCRIPT_KEYWORDS = [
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

// Positive indicators for Muslim mosques and Islamic prayer spaces
export const MUSLIM_POSITIVE_KEYWORDS = [
  'masjid',
  'mosque',
  'jami',
  'jamia',
  'jama',
  'markaz',
  'musalla',
  'musallah',
  'idgah',
  'eidgah',
  'namazgah',
  'khanqah',
  'imambara',
  'imambargah',
  'dargah',
  'islamic',
  'islam',
  'muslim',
  'prayer room',
  'prayer hall',
  'prayer space',
  'ahl-e-hadith',
  'deoband',
  'barelvi',
  'sunni',
  'shia',
  // Arabic / Urdu / Devanagari scripts
  'مسجد',
  'جامع',
  'مصلى',
  'حسينية',
  'مركز',
  'خانقاه',
  'حسینیہ',
  'درگاہ',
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

/**
 * Strict validator to ensure an OpenStreetMap/Nominatim item is truly an authentic
 * Muslim mosque, masjid, musalla, or Islamic prayer space, filtering out all temples,
 * churches, gurdwaras, ruins, and non-worship amenities.
 */
export function isMuslimPrayerSpace(item: NominatimItem): boolean {
  const itemClass = (item.class || '').toLowerCase();
  const itemType = (item.type || '').toLowerCase();

  // 1. Exclude non-worship classes (tourism boards, bus stops, shops, commercial)
  if (itemClass && REJECTED_OSM_CLASSES.has(itemClass)) {
    const isExplicitMosque =
      itemType === 'mosque' ||
      item.extratags?.religion === 'muslim' ||
      item.tags?.religion === 'muslim';
    if (!isExplicitMosque) return false;
  }

  // 2. Exclude non-worship types (boards, bus stops, ruins, etc.)
  if (itemType && REJECTED_OSM_TYPES.has(itemType)) {
    return false;
  }

  // 3. Religion tag verification: if explicit religion tag is non-Muslim, reject immediately
  const religion = (
    item.extratags?.religion ||
    item.tags?.religion ||
    ''
  ).toLowerCase().trim();

  if (religion) {
    if (NON_MUSLIM_RELIGIONS.has(religion)) {
      return false;
    }
    if (religion !== 'muslim' && religion !== 'islam' && religion !== 'islamic') {
      return false;
    }
  }

  // 4. Blacklist check on name and amenity
  const rawName =
    item.name ||
    item.tags?.['name:en'] ||
    item.tags?.name ||
    '';
  const rawAmenity =
    item.address?.amenity ||
    item.tags?.amenity ||
    '';

  const combined = `${rawName} ${rawAmenity}`;
  // Normalized word tokens for robust boundary matching
  const normalizedWords = ` ${combined.toLowerCase().replace(/[^a-z0-9]/g, ' ')} `;

  for (const kw of NON_MUSLIM_WORD_KEYWORDS) {
    if (normalizedWords.includes(` ${kw} `)) {
      return false;
    }
  }

  for (const kw of NON_MUSLIM_SCRIPT_KEYWORDS) {
    if (combined.includes(kw)) {
      return false;
    }
  }

  // 5. Positive qualification: must satisfy at least one Islamic prayer space indicator
  if (religion === 'muslim' || religion === 'islam' || religion === 'islamic') {
    return true;
  }

  if (
    itemType === 'mosque' ||
    item.tags?.building === 'mosque' ||
    (itemClass === 'building' && itemType === 'mosque')
  ) {
    return true;
  }

  // Check positive keywords in name or amenity
  const combinedLower = combined.toLowerCase();
  for (const kw of MUSLIM_POSITIVE_KEYWORDS) {
    if (combinedLower.includes(kw) || combined.includes(kw)) {
      return true;
    }
  }

  return false;
}

