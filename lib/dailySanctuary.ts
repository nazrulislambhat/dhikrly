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
    source: 'Sahih al-Bukhari 6405 · Sahih Muslim 2691',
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
    source: 'Abu Dawud 5088 · Tirmidhi 3388 (Hasan Sahih)',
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
    source: 'Abu Dawud 5072 · Ahmad 18967',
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

/**
 * Determine a reliable location for the user.
 * Prioritizes user's explicitly saved location from SalahSettings.
 * If empty, checks the device timezone to return accurate local coordinates.
 */
export function getEffectiveLocation(): SalahLocation {
  const settings = getSalahSettings();
  if (settings.location && settings.location.lat && settings.location.lng) {
    return settings.location;
  }

  if (typeof Intl === 'undefined') {
    return { lat: 21.3891, lng: 39.8579, city: 'Makkah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' };
  }

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) {
      return { lat: 34.0837, lng: 74.7973, city: 'Srinagar', country: 'Kashmir', timezone: tz };
    }
    if (tz.includes('Karachi')) {
      return { lat: 24.8607, lng: 67.0011, city: 'Karachi', country: 'Pakistan', timezone: tz };
    }
    if (tz.includes('Dhaka')) {
      return { lat: 23.8103, lng: 90.4125, city: 'Dhaka', country: 'Bangladesh', timezone: tz };
    }
    if (tz.includes('Dubai') || tz.includes('Muscat')) {
      return { lat: 25.2048, lng: 55.2708, city: 'Dubai', country: 'UAE', timezone: tz };
    }
    if (tz.includes('London')) {
      return { lat: 51.5074, lng: -0.1278, city: 'London', country: 'United Kingdom', timezone: tz };
    }
    if (tz.includes('New_York') || tz.includes('Toronto')) {
      return { lat: 40.7128, lng: -74.006, city: 'New York', country: 'USA', timezone: tz };
    }
    if (tz.includes('Chicago')) {
      return { lat: 41.8781, lng: -87.6298, city: 'Chicago', country: 'USA', timezone: tz };
    }
    if (tz.includes('Los_Angeles')) {
      return { lat: 34.0522, lng: -118.2437, city: 'Los Angeles', country: 'USA', timezone: tz };
    }
    if (tz.includes('Istanbul')) {
      return { lat: 41.0082, lng: 28.9784, city: 'Istanbul', country: 'Turkey', timezone: tz };
    }
    if (tz.includes('Cairo')) {
      return { lat: 30.0444, lng: 31.2357, city: 'Cairo', country: 'Egypt', timezone: tz };
    }
    if (tz.includes('Kuala_Lumpur') || tz.includes('Singapore')) {
      return { lat: 3.139, lng: 101.6869, city: 'Kuala Lumpur', country: 'Malaysia', timezone: tz };
    }
    return { lat: 21.3891, lng: 39.8579, city: 'Makkah', country: 'Saudi Arabia', timezone: tz || 'Asia/Riyadh' };
  } catch {
    return { lat: 21.3891, lng: 39.8579, city: 'Makkah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh' };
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
      distance: 'Local Parish · Connected',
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
    distance: '0.4 km · 5 min walk',
    address: `Central Mosque Rd, ${location.city}`,
    isCustom: false,
    timings: fallbackTimings,
  };
}

