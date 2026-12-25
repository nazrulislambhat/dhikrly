/**
 * The dhikr the Tasbīḥ counter offers, with Arabic, transliteration and meaning.
 * Shared by app/tasbeeh and the Android app (scripts/mobile/gen-practice-data.mjs).
 */
export interface DhikrPreset {
  id: string;
  name: string;
  nameAr: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
}

export const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    name: 'Subḥān Allāh',
    nameAr: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥān Allāh',
    meaning: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    name: 'Al-ḥamdu lillāh',
    nameAr: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh',
    meaning: 'Praise be to Allah',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    name: 'Allāhu akbar',
    nameAr: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu akbar',
    meaning: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    id: 'astaghfirullah',
    name: 'Astaghfirullāh',
    nameAr: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    meaning: 'I seek Allah’s forgiveness',
    defaultTarget: 100,
  },
  {
    id: 'lailahaillallah',
    name: 'Lā ilāha illallāh',
    nameAr: 'لَا إِلَهَ إِلَّا اللَّهُ',
    transliteration: 'Lā ilāha illallāh',
    meaning: 'There is no god except Allah',
    defaultTarget: 100,
  },
  {
    id: 'salawat',
    name: 'Ṣalawāt ‘alā an-Nabī',
    nameAr: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Allāhumma ṣalli ‘alā Muḥammad',
    meaning: 'O Allah, send blessings upon Muhammad',
    defaultTarget: 100,
  },
  {
    id: 'subhanallahi-wabihamdihi',
    name: 'Subḥānallāhi wa bi-ḥamdihi',
    nameAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa bi-ḥamdihi',
    meaning: 'Glory be to Allah and praise Him',
    defaultTarget: 100,
  },
  {
    id: 'free',
    name: 'Open counter',
    nameAr: 'ذِكْرٌ مُطْلَقٌ',
    transliteration: 'Dhikr Muṭlaq',
    meaning: 'Counting without a set limit',
    defaultTarget: 0,
  },
];
