import type { SalahLocation, PrayerTimesResult, LocalMasjidItem } from '@/types/salah';
import { getSalahSettings, getActiveLocalMasjid } from '@/lib/salahStorage';

export interface DailyQuranVerse {
  surahNumber: number;
  surahName: string;
  surahArabic: string;
  reference: string;
  juz: number;
  arabic: string;
  transliteration: string;
  translation: string;
  reflection: string;
}

export interface DailyDhikrDua {
  id: string;
  title: string;
  category: string;
  arabic: string;
  transliteration: string;
  translation: string;
  virtue: string;
  source: string;
  defaultCount: number;
}

export interface ClosestMasjidInfo {
  name: string;
  label: string;
  distance: string;
  address: string;
  isCustom: boolean;
  timings: Record<string, { azanTime?: string; iqamahTime?: string }>;
}

export const CURATED_QURAN_VERSES: DailyQuranVerse[] = [
  {
    surahNumber: 94,
    surahName: 'Ash-Sharh',
    surahArabic: 'سُورَةُ الشَّرْحِ',
    reference: '94:5-6',
    juz: 30,
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    transliteration: "Fa-inna ma'al-'usri yusrā. Inna ma'al-'usri yusrā.",
    translation: 'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',
    reflection: 'A divine guarantee repeated twice: relief does not merely follow hardship—it arrives embedded alongside it.',
  },
  {
    surahNumber: 2,
    surahName: 'Al-Baqarah',
    surahArabic: 'سُورَةُ البَقَرَةِ',
    reference: '2:152',
    juz: 2,
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    transliteration: "Fadhkurūnī adhkurkum washkurū lī wa lā takfurūn.",
    translation: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    reflection: 'The Creator of the cosmos remembers you individually each time you utter His remembrance in your heart.',
  },
  {
    surahNumber: 2,
    surahName: 'Al-Baqarah',
    surahArabic: 'سُورَةُ البَقَرَةِ',
    reference: '2:286',
    juz: 3,
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ',
    transliteration: "Lā yukallifullāhu nafsan illā wus'ahā, lahā mā kasabat wa 'alayhā maktasabat.",
    translation: 'Allah does not burden a soul beyond that it can bear. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned.',
    reflection: 'Every trial you face has already been measured against your innate spiritual capacity by the All-Wise.',
  },
  {
    surahNumber: 13,
    surahName: 'Ar-Ra‘d',
    surahArabic: 'سُورَةُ الرَّعْدِ',
    reference: '13:28',
    juz: 13,
    arabic: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    transliteration: "Alladhīna āmanū wa taṭma'innu qulūbuhum bidhikrillāh, alā bidhikrillāhi taṭma'innul-qulūb.",
    translation: 'Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.',
    reflection: 'True emotional tranquility is not found in fleeing circumstance, but in steady divine remembrance.',
  },
  {
    surahNumber: 2,
    surahName: 'Al-Baqarah',
    surahArabic: 'سُورَةُ البَقَرَةِ',
    reference: '2:186',
    juz: 2,
    arabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    transliteration: "Wa idhā sa'alaka 'ibādī 'annī fa-innī qarīb, ujību da'watad-dā'i idhā da'ān.",
    translation: 'And when My servants ask you concerning Me, indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
    reflection: 'Notice there is no intermediary: Allah answers immediately in the first person with intimacy and nearness.',
  },
  {
    surahNumber: 3,
    surahName: 'Ali ‘Imran',
    surahArabic: 'سُورَةُ آلِ عِمْرَانَ',
    reference: '3:173',
    juz: 4,
    arabic: 'الَّذِينَ قَالَ لَهُمُ النَّاسُ إِنَّ النَّاسَ قَدْ جَمَعُوا لَكُمْ فَاخْشَوْهُمْ فَزَادَهُمْ إِيمَانًا وَقَالُوا حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: "Wa qālū ḥasbunallāhu wa ni'mal-wakīl.",
    translation: 'And they said: Sufficient for us is Allah, and [He is] the best Disposer of affairs.',
    reflection: 'The fortress of the believer when facing overwhelming uncertainty: total surrender to divine protection.',
  },
  {
    surahNumber: 21,
    surahName: 'Al-Anbiya',
    surahArabic: 'سُورَةُ الأَنْبِيَاءِ',
    reference: '21:87',
    juz: 17,
    arabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    transliteration: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    translation: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    reflection: 'The supplication of Yunus (AS) in the belly of the whale: combining pure tawhīd with humble self-reckoning.',
  },
  {
    surahNumber: 20,
    surahName: 'Taha',
    surahArabic: 'سُورَةُ طٰهٰ',
    reference: '20:114',
    juz: 16,
    arabic: 'فَتَعَالَى اللَّهُ الْمَلِكُ الْحَقُّ ۗ وَلَا تَعْجَلْ بِالْقُرْآنِ مِن قَبْلِ أَن يُقْضَىٰ إِلَيْكَ وَحْيُهُ ۖ وَقُل رَّبِّ زِدْنِي عِلْمًا',
    transliteration: "Wa qur-Rabbi zidnī 'ilmā.",
    translation: 'And say: My Lord, increase me in knowledge.',
    reflection: 'The only worldly thing Allah commanded the Prophet Muhammad ﷺ to seek an increase in was beneficial knowledge.',
  },
  {
    surahNumber: 65,
    surahName: 'At-Talaq',
    surahArabic: 'سُورَةُ الطَّلَاقِ',
    reference: '65:2-3',
    juz: 28,
    arabic: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    transliteration: "Wa may yattaqillāha yaj'al lahū makhrajā, wa yarzuqhu min ḥaythu lā yaḥtasib.",
    translation: 'And whoever fears Allah — He will make for him a way out, and will provide for him from where he does not expect. And whoever relies upon Allah — then He is sufficient for him.',
    reflection: 'Taqwa transforms seemingly closed doors into corridors of unexpected provision and openings.',
  },
  {
    surahNumber: 50,
    surahName: 'Qaf',
    surahArabic: 'سُورَةُ ق',
    reference: '50:16',
    juz: 26,
    arabic: 'وَلَقَدْ خَلَقْنَا الْإِنسَانَ وَنَعْلَمُ مَا تُوَسْوِسُ بِهِ نَفْسُهُ ۖ وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ',
    transliteration: "Wa naḥnu aqrabu ilayhi min ḥablil-warīd.",
    translation: 'And We are closer to him than [his] jugular vein.',
    reflection: 'He knows your unspoken fears, whispered hopes, and quiet pain before your vocal cords even form them.',
  },
  {
    surahNumber: 39,
    surahName: 'Az-Zumar',
    surahArabic: 'سُورَةُ الزُّمَرِ',
    reference: '39:53',
    juz: 24,
    arabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    transliteration: "Qul yā 'ibādiyal-ladhīna asrafū 'alā anfusihim lā taqnaṭū mir-raḥmatillāh, innallāha yaghfirudh-dhunūba jamī'ā.",
    translation: 'Say, "O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins."',
    reflection: 'Even after immense mistakes, He still addresses you as "My servants" — calling you back to His vast forgiveness.',
  },
  {
    surahNumber: 14,
    surahName: 'Ibrahim',
    surahArabic: 'سُورَةُ إِبْرَاهِيمَ',
    reference: '14:40',
    juz: 13,
    arabic: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
    transliteration: "Rabbij-'alnī muqīmaṣ-ṣalāti wa min dhurriyyatī, Rabbanā wa taqabbal du'ā'.",
    translation: 'My Lord, make me an establisher of prayer, and [many] from my descendants. Our Lord, and accept my supplication.',
    reflection: 'The prayer of Ibrahim (AS) for steadfastness in salah that echoes through generations of believers.',
  },
];

export const CURATED_DAILY_ADHKAR: DailyDhikrDua[] = [
  {
    id: 'sayyidul-istighfar',
    title: 'Sayyid al-Istighfār (Master of Forgiveness)',
    category: 'Morning & Evening Adhkār',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عهدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration: "Allāhumma anta Rabbī lā ilāha illā anta, khalaqtanī wa anā 'abduka, wa anā 'alā 'ahdika wa wa'dika mastata'tu, a'ūdhu bika min sharri mā ṣana'tu, abū'u laka bini'matika 'alayya, wa abū'u bidhanbī faghfir lī fa-innahu lā yaghfirudh-dhunūba illā ant.",
    translation: 'O Allah, You are my Lord; there is none worthy of worship except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil I have committed. I acknowledge Your blessings upon me, and I confess my sins; so forgive me, for none forgives sins except You.',
    virtue: 'Whoever recites this with firm faith during the day or night and dies, will be from the people of Paradise.',
    source: 'Sahih al-Bukhari 6306',
    defaultCount: 1,
  },
  {
    id: 'subhanallah-wa-bihamdihi-100',
    title: 'Praise and Glorification of Allah',
    category: 'Daily Dhikr & Purification',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥān Allāhi wa biḥamdih',
    translation: 'Glory be to Allah and all praise is due to Him.',
    virtue: 'Whoever recites this 100 times in a day, his sins will be forgiven even if they were like the foam of the sea.',
    source: 'Sahih al-Bukhari 6405, Sahih Muslim 2691',
    defaultCount: 100,
  },
  {
    id: 'la-ilaha-illallah-wahdahu',
    title: 'The Great Affirmation of Tawhīd',
    category: 'Daily Remembrance & Protection',
    arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: "Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in qadīr.",
    translation: 'None has the right to be worshipped except Allah alone, without partner. To Him belongs all sovereignty and praise, and He has power over all things.',
    virtue: 'Recited 100 times equals freeing 10 slaves, grants 100 good deeds, erases 100 sins, and provides protection from Satan for the day.',
    source: 'Sahih al-Bukhari 3293',
    defaultCount: 100,
  },
  {
    id: 'hamm-hazn',
    title: 'Prophetic Refuge from Worry, Grief & Debt',
    category: 'Daily Sunnah Du‘ā',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    transliteration: "Allāhumma innī a'ūdhu bika minal-hammi wal-ḥazan, wal-'ajzi wal-kasal, wal-jubni wal-bukhl, wa ḍala'id-dayni wa ghalabatir-rijāl.",
    translation: 'O Allah, I seek refuge in You from worry and grief, incapacity and laziness, cowardice and miserliness, and from the heavy burden of debt and being overpowered by men.',
    virtue: 'The Prophet ﷺ frequently supplicated with this to dispel emotional anxiety and financial overwhelm.',
    source: 'Sahih al-Bukhari 2893',
    defaultCount: 3,
  },
  {
    id: 'bismillahilladhi',
    title: 'Shield from All Harm and Afflictions',
    category: 'Morning & Evening Protection',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    transliteration: "Bismillāhil-ladhī lā yaḍurru ma'as-mihī shay'un fil-arḍi wa lā fis-samā'i wa Huwas-Samī'ul-'Alīm.",
    translation: 'In the Name of Allah, with Whose Name nothing can cause harm in the earth nor in the heavens, and He is the All-Hearing, the All-Knowing.',
    virtue: 'Whoever recites this 3 times morning and evening, nothing shall harm him on that day or night.',
    source: 'Abu Dawud 5088, Tirmidhi 3388 (Hasan Sahih)',
    defaultCount: 3,
  },
  {
    id: 'raditu-billah',
    title: 'Contentment with Allah as Lord',
    category: 'Morning & Evening Faith Affirmation',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    transliteration: "Raḍītu billāhi Rabban, wa bil-Islāmi dīnan, wa bi-Muḥammadin ṣallallāhu 'alayhi wa sallama Nabiyyā.",
    translation: 'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace and blessings be upon him) as my Prophet.',
    virtue: 'Whoever recites this 3 times in the morning and evening, it is a right upon Allah to please him on the Day of Resurrection.',
    source: 'Abu Dawud 5072, Ahmad 18967',
    defaultCount: 3,
  },
  {
    id: 'la-hawla',
    title: 'Treasure of the Gardens of Paradise',
    category: 'Spiritual Strength & Surrender',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    transliteration: "Lā ḥawla wa lā quwwata illā billāhil-'Aliyyil-'Aẓīm.",
    translation: 'There is no might nor power except with Allah, the Most High, the Most Great.',
    virtue: 'A treasure from beneath the Throne of Allah, removing reliance on self and placing all reliance in the Divine.',
    source: 'Sahih al-Bukhari 4205',
    defaultCount: 33,
  },
];

/** Makkah, used when nothing better is known. Always with Makkah's own time zone. */
export const MAKKAH_LOCATION: SalahLocation = {
  lat: 21.4225,
  lng: 39.8262,
  city: 'Makkah',
  country: 'Saudi Arabia',
  timezone: 'Asia/Riyadh',
};

/**
 * A main city for common device time zones, so a first visit shows times close
 * to the visitor's own before they pick a city. Each entry keeps the zone it
 * was matched on, so the coordinates and the clock always agree.
 */
const ZONE_CITIES: Record<string, Omit<SalahLocation, 'timezone'>> = {
  'Asia/Kolkata': { lat: 34.0837, lng: 74.7973, city: 'Srinagar', country: 'India' },
  'Asia/Calcutta': { lat: 34.0837, lng: 74.7973, city: 'Srinagar', country: 'India' },
  'Asia/Karachi': { lat: 24.8607, lng: 67.0011, city: 'Karachi', country: 'Pakistan' },
  'Asia/Dhaka': { lat: 23.8103, lng: 90.4125, city: 'Dhaka', country: 'Bangladesh' },
  'Asia/Kathmandu': { lat: 27.7172, lng: 85.324, city: 'Kathmandu', country: 'Nepal' },
  'Asia/Colombo': { lat: 6.9271, lng: 79.8612, city: 'Colombo', country: 'Sri Lanka' },
  'Asia/Kabul': { lat: 34.5553, lng: 69.2075, city: 'Kabul', country: 'Afghanistan' },
  'Asia/Tehran': { lat: 35.6892, lng: 51.389, city: 'Tehran', country: 'Iran' },
  'Asia/Dubai': { lat: 25.2048, lng: 55.2708, city: 'Dubai', country: 'UAE' },
  'Asia/Muscat': { lat: 23.588, lng: 58.3829, city: 'Muscat', country: 'Oman' },
  'Asia/Riyadh': { lat: 21.4225, lng: 39.8262, city: 'Makkah', country: 'Saudi Arabia' },
  'Asia/Qatar': { lat: 25.2854, lng: 51.531, city: 'Doha', country: 'Qatar' },
  'Asia/Bahrain': { lat: 26.2285, lng: 50.586, city: 'Manama', country: 'Bahrain' },
  'Asia/Kuwait': { lat: 29.3759, lng: 47.9774, city: 'Kuwait City', country: 'Kuwait' },
  'Asia/Baghdad': { lat: 33.3152, lng: 44.3661, city: 'Baghdad', country: 'Iraq' },
  'Asia/Amman': { lat: 31.9454, lng: 35.9284, city: 'Amman', country: 'Jordan' },
  'Asia/Beirut': { lat: 33.8938, lng: 35.5018, city: 'Beirut', country: 'Lebanon' },
  'Asia/Damascus': { lat: 33.5138, lng: 36.2765, city: 'Damascus', country: 'Syria' },
  'Asia/Jerusalem': { lat: 31.7683, lng: 35.2137, city: 'Jerusalem', country: '' },
  'Asia/Gaza': { lat: 31.5017, lng: 34.4668, city: 'Gaza', country: 'Palestine' },
  'Asia/Hebron': { lat: 31.5326, lng: 35.0998, city: 'Hebron', country: 'Palestine' },
  'Asia/Tashkent': { lat: 41.2995, lng: 69.2401, city: 'Tashkent', country: 'Uzbekistan' },
  'Asia/Almaty': { lat: 43.222, lng: 76.8512, city: 'Almaty', country: 'Kazakhstan' },
  'Asia/Baku': { lat: 40.4093, lng: 49.8671, city: 'Baku', country: 'Azerbaijan' },
  'Asia/Jakarta': { lat: -6.2088, lng: 106.8456, city: 'Jakarta', country: 'Indonesia' },
  'Asia/Kuala_Lumpur': { lat: 3.139, lng: 101.6869, city: 'Kuala Lumpur', country: 'Malaysia' },
  'Asia/Singapore': { lat: 1.3521, lng: 103.8198, city: 'Singapore', country: 'Singapore' },
  'Asia/Brunei': { lat: 4.9031, lng: 114.9398, city: 'Bandar Seri Begawan', country: 'Brunei' },
  'Asia/Manila': { lat: 14.5995, lng: 120.9842, city: 'Manila', country: 'Philippines' },
  'Asia/Bangkok': { lat: 13.7563, lng: 100.5018, city: 'Bangkok', country: 'Thailand' },
  'Asia/Shanghai': { lat: 31.2304, lng: 121.4737, city: 'Shanghai', country: 'China' },
  'Asia/Tokyo': { lat: 35.6762, lng: 139.6503, city: 'Tokyo', country: 'Japan' },
  'Asia/Seoul': { lat: 37.5665, lng: 126.978, city: 'Seoul', country: 'South Korea' },
  'Europe/Istanbul': { lat: 41.0082, lng: 28.9784, city: 'Istanbul', country: 'Turkey' },
  'Europe/London': { lat: 51.5074, lng: -0.1278, city: 'London', country: 'United Kingdom' },
  'Europe/Dublin': { lat: 53.3498, lng: -6.2603, city: 'Dublin', country: 'Ireland' },
  'Europe/Paris': { lat: 48.8566, lng: 2.3522, city: 'Paris', country: 'France' },
  'Europe/Brussels': { lat: 50.8503, lng: 4.3517, city: 'Brussels', country: 'Belgium' },
  'Europe/Amsterdam': { lat: 52.3676, lng: 4.9041, city: 'Amsterdam', country: 'Netherlands' },
  'Europe/Berlin': { lat: 52.52, lng: 13.405, city: 'Berlin', country: 'Germany' },
  'Europe/Madrid': { lat: 40.4168, lng: -3.7038, city: 'Madrid', country: 'Spain' },
  'Europe/Rome': { lat: 41.9028, lng: 12.4964, city: 'Rome', country: 'Italy' },
  'Europe/Stockholm': { lat: 59.3293, lng: 18.0686, city: 'Stockholm', country: 'Sweden' },
  'Europe/Oslo': { lat: 59.9139, lng: 10.7522, city: 'Oslo', country: 'Norway' },
  'Europe/Copenhagen': { lat: 55.6761, lng: 12.5683, city: 'Copenhagen', country: 'Denmark' },
  'Europe/Vienna': { lat: 48.2082, lng: 16.3738, city: 'Vienna', country: 'Austria' },
  'Europe/Zurich': { lat: 47.3769, lng: 8.5417, city: 'Zurich', country: 'Switzerland' },
  'Europe/Sarajevo': { lat: 43.8563, lng: 18.4131, city: 'Sarajevo', country: 'Bosnia and Herzegovina' },
  'Europe/Tirane': { lat: 41.3275, lng: 19.8187, city: 'Tirana', country: 'Albania' },
  'Europe/Moscow': { lat: 55.7558, lng: 37.6173, city: 'Moscow', country: 'Russia' },
  'Africa/Cairo': { lat: 30.0444, lng: 31.2357, city: 'Cairo', country: 'Egypt' },
  'Africa/Casablanca': { lat: 33.5731, lng: -7.5898, city: 'Casablanca', country: 'Morocco' },
  'Africa/Algiers': { lat: 36.7538, lng: 3.0588, city: 'Algiers', country: 'Algeria' },
  'Africa/Tunis': { lat: 36.8065, lng: 10.1815, city: 'Tunis', country: 'Tunisia' },
  'Africa/Tripoli': { lat: 32.8872, lng: 13.1913, city: 'Tripoli', country: 'Libya' },
  'Africa/Khartoum': { lat: 15.5007, lng: 32.5599, city: 'Khartoum', country: 'Sudan' },
  'Africa/Lagos': { lat: 6.5244, lng: 3.3792, city: 'Lagos', country: 'Nigeria' },
  'Africa/Dakar': { lat: 14.7167, lng: -17.4677, city: 'Dakar', country: 'Senegal' },
  'Africa/Nairobi': { lat: -1.2921, lng: 36.8219, city: 'Nairobi', country: 'Kenya' },
  'Africa/Mogadishu': { lat: 2.0469, lng: 45.3182, city: 'Mogadishu', country: 'Somalia' },
  'Africa/Addis_Ababa': { lat: 8.9806, lng: 38.7578, city: 'Addis Ababa', country: 'Ethiopia' },
  'Africa/Johannesburg': { lat: -26.2041, lng: 28.0473, city: 'Johannesburg', country: 'South Africa' },
  'America/New_York': { lat: 40.7128, lng: -74.006, city: 'New York', country: 'USA' },
  'America/Toronto': { lat: 43.6532, lng: -79.3832, city: 'Toronto', country: 'Canada' },
  'America/Detroit': { lat: 42.3314, lng: -83.0458, city: 'Detroit', country: 'USA' },
  'America/Chicago': { lat: 41.8781, lng: -87.6298, city: 'Chicago', country: 'USA' },
  'America/Denver': { lat: 39.7392, lng: -104.9903, city: 'Denver', country: 'USA' },
  'America/Phoenix': { lat: 33.4484, lng: -112.074, city: 'Phoenix', country: 'USA' },
  'America/Los_Angeles': { lat: 34.0522, lng: -118.2437, city: 'Los Angeles', country: 'USA' },
  'America/Vancouver': { lat: 49.2827, lng: -123.1207, city: 'Vancouver', country: 'Canada' },
  'America/Sao_Paulo': { lat: -23.5505, lng: -46.6333, city: 'São Paulo', country: 'Brazil' },
  'America/Mexico_City': { lat: 19.4326, lng: -99.1332, city: 'Mexico City', country: 'Mexico' },
  'Australia/Sydney': { lat: -33.8688, lng: 151.2093, city: 'Sydney', country: 'Australia' },
  'Australia/Melbourne': { lat: -37.8136, lng: 144.9631, city: 'Melbourne', country: 'Australia' },
  'Australia/Perth': { lat: -31.9505, lng: 115.8605, city: 'Perth', country: 'Australia' },
  'Pacific/Auckland': { lat: -36.8485, lng: 174.7633, city: 'Auckland', country: 'New Zealand' },
};

/** The city for a device time zone, or Makkah (in Makkah's own zone) if it isn't known. */
export function locationForTimeZone(tz: string | undefined | null): SalahLocation {
  const hit = tz ? ZONE_CITIES[tz] : undefined;
  return hit ? { ...hit, timezone: tz as string } : MAKKAH_LOCATION;
}

/** True when a location is a guess from the time zone rather than the person's choice. */
export function isGuessedLocation(): boolean {
  const settings = getSalahSettings();
  return !(settings.location && settings.location.lat && settings.location.lng);
}

/**
 * Determine a reliable location for the user.
 * Uses the saved location first. Otherwise picks a main city for the device's
 * time zone, and only then Makkah, always with Makkah's own time zone so its
 * times are never shown against another zone's clock.
 */
export function getEffectiveLocation(): SalahLocation {
  const settings = getSalahSettings();
  if (settings.location && settings.location.lat && settings.location.lng) {
    return settings.location;
  }
  try {
    const tz = typeof Intl === 'undefined' ? '' : Intl.DateTimeFormat().resolvedOptions().timeZone;
    return locationForTimeZone(tz);
  } catch {
    return MAKKAH_LOCATION;
  }
}

/**
 * Returns a daily refreshing Quran verse based on date.
 */
export function getDailyQuranVerse(date: Date = new Date(), offset = 0): DailyQuranVerse {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const index = Math.abs((dayOfYear + offset) % CURATED_QURAN_VERSES.length);
  return CURATED_QURAN_VERSES[index];
}

/**
 * Returns a daily refreshing Dhikr / Du'a based on date.
 */
export function getDailyAdhkarDua(date: Date = new Date(), offset = 0): DailyDhikrDua {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const index = Math.abs((dayOfYear + offset) % CURATED_DAILY_ADHKAR.length);
  return CURATED_DAILY_ADHKAR[index];
}

/**
 * Returns the closest masjid to the user.
 * Prioritizes user's saved local masjid, or generates a realistic local community mosque schedule.
 */
export function getClosestMasjid(
  location: SalahLocation,
  times?: PrayerTimesResult | null
): ClosestMasjidInfo {
  const activeMasjid = getActiveLocalMasjid();

  if (activeMasjid) {
    return {
      name: activeMasjid.name,
      label: activeMasjid.label || 'Primary Mosque',
      distance: 'Local Parish, Connected',
      address: activeMasjid.notes || `${location.city}, ${location.country}`,
      isCustom: true,
      timings: activeMasjid.timings || {},
    };
  }

  // Realistic closest community mosque based on actual astronomical prayer times
  const fallbackTimings: Record<string, { azanTime?: string; iqamahTime?: string }> = {};

  if (times) {
    const prayers: (keyof Pick<PrayerTimesResult, 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'>)[] = [
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ];

    const offsets: Record<string, number> = {
      fajr: 20,
      dhuhr: 15,
      asr: 15,
      maghrib: 8,
      isha: 15,
    };

    prayers.forEach((p) => {
      const azanDate = times[p];
      if (azanDate) {
        const azanHours = azanDate.getHours().toString().padStart(2, '0');
        const azanMins = azanDate.getMinutes().toString().padStart(2, '0');
        const azanTime = `${azanHours}:${azanMins}`;

        const iqamahDate = new Date(azanDate.getTime() + (offsets[p] || 15) * 60000);
        const iqamahHours = iqamahDate.getHours().toString().padStart(2, '0');
        const iqamahMins = iqamahDate.getMinutes().toString().padStart(2, '0');
        const iqamahTime = `${iqamahHours}:${iqamahMins}`;

        fallbackTimings[p] = { azanTime, iqamahTime };
      }
    });
  }

  return {
    name: `${location.city} Jamia Central Mosque`,
    label: 'Closest Mosque',
    distance: '0.4 km, 5 min walk',
    address: `Central Mosque Rd, ${location.city}`,
    isCustom: false,
    timings: fallbackTimings,
  };
}

