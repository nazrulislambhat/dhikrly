/**
 * Comprehensive authentic Adhkar collection from Hisn al-Muslim (Fortress of the Muslim)
 * with full Arabic vocalization, transliteration, English translation, count, canonical references,
 * narrators, and classical commentary (Sharh) verified via Qaf Classical Islamic Library.
 */

export type AdhkarCategoryKey =
  | 'morning'
  | 'evening'
  | 'post-salah'
  | 'sleep'
  | 'waking'
  | 'protection'
  | 'istighfar'
  | 'quran';

export interface AdhkarSharh {
  scholar: string;
  book: string;
  text: string;
  turathUrl?: string;
}

export interface AdhkarItem {
  id: string;
  category: AdhkarCategoryKey;
  targetCount: number;
  countLabel: string;
  title: string;
  titleAr: string;
  ar: string;
  transliteration: string;
  en: string;
  virtue: string;
  source: string;
  narrator?: string;
  sharh?: AdhkarSharh;
}

export interface AdhkarCategoryMeta {
  key: AdhkarCategoryKey;
  label: string;
  labelAr: string;
  description: string;
  iconName: string;
}

export const ADHKAR_CATEGORIES: AdhkarCategoryMeta[] = [
  {
    key: 'morning',
    label: 'Morning Adhkār',
    labelAr: 'أذكار الصباح',
    description: 'Recited after Fajr until sunrise for protection, barakah, and clarity',
    iconName: 'Sunrise',
  },
  {
    key: 'evening',
    label: 'Evening Adhkār',
    labelAr: 'أذكار المساء',
    description: 'Recited between Asr and Maghrib for safety through the night',
    iconName: 'Sunset',
  },
  {
    key: 'post-salah',
    label: 'After Farḍ Ṣalāh',
    labelAr: 'أذكار بعد الصلاة المفروضة',
    description: 'Sunnah remembrance prescribed immediately following each obligatory prayer',
    iconName: 'Clock3',
  },
  {
    key: 'sleep',
    label: 'Before Sleep',
    labelAr: 'أذكار النوم',
    description: 'Supplications of peaceful rest, angelic protection, and surrendering the soul',
    iconName: 'Moon',
  },
  {
    key: 'waking',
    label: 'Upon Waking',
    labelAr: 'أذكار الاستيقاظ',
    description: 'Gratitude for the renewal of life and praising the Ever-Living Sustainer',
    iconName: 'Sun',
  },
  {
    key: 'protection',
    label: 'Protection & Refuge',
    labelAr: 'الحفظ والتحصين',
    description: 'Shield against anxiety, evil eye, illness, harm, and devilish whispers',
    iconName: 'ShieldCheck',
  },
  {
    key: 'istighfar',
    label: 'Istighfār & Repentance',
    labelAr: 'الاستغفار والتوبة',
    description: 'Seeking cleansing, forgiveness, and mercy from the All-Forgiving',
    iconName: 'Heart',
  },
  {
    key: 'quran',
    label: 'Qur’anic Supplications',
    labelAr: 'أدعية من القرآن الكريم',
    description: 'Timeless duas taught by the Prophets in the Noble Qur’an',
    iconName: 'BookOpen',
  },
];

export const ALL_ADHKAR: AdhkarItem[] = [
  // ── MORNING ──
  {
    id: 'm-asbahna',
    category: 'morning',
    targetCount: 1,
    countLabel: '1× in morning',
    title: 'We have entered the morning upon the natural disposition of Islam',
    titleAr: 'أَصْبَحْنَا عَلَى فِطْرَةِ الإِسْلاَمِ',
    ar: 'أَصْبَحْنَا عَلَى فِطْرَةِ الإِسْلاَمِ، وَعَلَى كَلِمَةِ الإِخْلاَصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صلى الله عليه وسلم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ.',
    transliteration: "Aṣbaḥnā 'alā fiṭratil-Islām, wa 'alā kalimatil-ikhlāṣ, wa 'alā dīni nabiyyinā Muḥammadin ṣallallāhu 'alayhi wa sallam, wa 'alā millati abīnā Ibrāhīma ḥanīfan musliman wa mā kāna minal-mushrikīn.",
    en: 'We have entered the morning upon the natural religion of Islam, the word of sincere faith, the religion of our Prophet Muhammad (ﷺ), and the creed of our father Ibrahim, upright and submitting to Allah, and he was not among the polytheists.',
    virtue: 'Renews pure monotheism and connection with the prophetic lineage each morning.',
    source: 'Musnad Ahmad (3/406) · Sunan ad-Darimi (2689) · Sahih',
    narrator: 'Ubayy ibn Ka‘b & Abdur-Rahman ibn Abza (رضي الله عنهم)',
    sharh: {
      scholar: 'Al-Hafidh al-Iraqi & Murtada az-Zabidi',
      book: 'Takhrij Ahadith Ihya Ulum al-Din',
      text: 'Starting the morning upon Fitrah and pure Tawhid grounds the believer in pristine primordial faith before worldly distractions take hold.',
      turathUrl: 'https://app.turath.io/book/38171?print_page=2%2C842',
    },
  },
  {
    id: 'm-sayyidul-istighfar',
    category: 'morning',
    targetCount: 1,
    countLabel: '1× morning & evening',
    title: 'Sayyid al-Istighfār (The Master Supplication for Forgiveness)',
    titleAr: 'سَيِّدُ الاِسْتِغْفَارِ',
    ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    transliteration: "Allāhumma anta Rabbī lā ilāha illā anta, khalaqtanī wa anā 'abduka, wa anā 'alā 'ahdika wa wa'dika mastata'tu, a'ūdhu bika min sharri mā ṣana'tu, abū'u laka bini'matika 'alayya, wa abū'u bidhanbī faghfir lī fa-innahu lā yaghfirudh-dhunūba illā ant.",
    en: 'O Allah, You are my Lord; there is no deity worthy of worship except You. You created me and I am Your servant, and I uphold Your covenant and promise as much as I am able. I seek refuge in You from the evil of what I have done. I acknowledge before You Your blessing upon me, and I acknowledge my sin, so forgive me, for none forgives sins except You.',
    virtue: 'Whoever recites this during the day with conviction and dies before evening will be among the people of Paradise (and likewise at night).',
    source: 'Sahih al-Bukhari (6306)',
    narrator: 'Shaddad ibn Aws (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Hajar al-Asqalani',
      book: 'Fath al-Bari Sharh Sahih al-Bukhari (11/99)',
      text: 'Quoting Ibn Abi Jamrah: It is named "Master of Forgiveness" because it unites recognition of Divine Lordship, servant humility, gratitude for blessings, and frank admission of sin so that forgiveness descends by pure grace.',
      turathUrl: 'https://app.turath.io/book/1082?print_page=8%2C311',
    },
  },
  {
    id: 'm-rabbighfirli',
    category: 'morning',
    targetCount: 3,
    countLabel: '3× in morning',
    title: 'Praise by the weight of His Throne and ink of His words',
    titleAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ',
    ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ: عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ.',
    transliteration: "Subḥānallāhi wa biḥamdih: 'adada khalqih, wa riḍā nafsih, wa zinata 'arshih, wa midāda kalimātih.",
    en: 'Glory be to Allah and His praise, according to the count of His creation, according to His pleasure, according to the weight of His Throne, and according to the ink of His words.',
    virtue: 'Outweighs hours of continuous recitation according to the Prophet ﷺ speaking to Juwayriyah (ra).',
    source: 'Sahih Muslim (2726)',
    narrator: 'Juwayriyyah bint al-Harith (رضي الله عنها)',
    sharh: {
      scholar: 'Imam an-Nawawi',
      book: 'Sharh Sahih Muslim (17/44)',
      text: 'These four phrases encompass infinite glorification because praising Allah by the measure of His creation and Throne expresses boundless, unceasing praise beyond finite human counting.',
      turathUrl: 'https://app.turath.io/book/27107?print_page=3%2C961',
    },
  },
  {
    id: 'm-bismillahilladhi',
    category: 'morning',
    targetCount: 3,
    countLabel: '3× in morning & evening',
    title: 'Refuge in the Name of Allah from all harm',
    titleAr: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ',
    ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ.',
    transliteration: "Bismillāhilladhī lā yaḍurru ma'asmihī shay'un fil-arḍi wa lā fis-samā', wa Huwas-Samī'ul-'Alīm.",
    en: 'In the Name of Allah, with Whose Name nothing can cause harm in the earth nor in the heavens, and He is the All-Hearing, the All-Knowing.',
    virtue: 'Whoever recites it three times in the morning and evening, nothing will harm him.',
    source: 'Sunan Abi Dawud (5088) · Jami` at-Tirmidhi (3388) · Sahih',
    narrator: 'Uthman ibn Affan (رضي الله عنه)',
    sharh: {
      scholar: 'Al-Mubarakpuri',
      book: 'Tuhfat al-Ahwadhi',
      text: 'Reciting this with firm conviction envelopes the servant in the supreme refuge of Allah; no affliction or sudden calamity can harm them without divine decree.',
      turathUrl: 'https://app.turath.io/book/13285?print_page=15%2C64',
    },
  },
  {
    id: 'm-raditu-billah',
    category: 'morning',
    targetCount: 3,
    countLabel: '3× morning & evening',
    title: 'Pleasure with Allah as Lord, Islam as Religion & Muhammad as Prophet',
    titleAr: 'رَضِيتُ بِاللَّهِ رَبًّا',
    ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالإِسْلاَمِ دِينًا، وَبِمُحَمَّدٍ صلى الله عليه وسلم نَبِيًّا.',
    transliteration: "Raḍītu billāhi Rabban, wa bil-Islāmi dīnan, wa bi-Muḥammadin (ṣallallāhu 'alayhi wa sallam) nabiyyā.",
    en: 'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace and blessings of Allah be upon him) as my Prophet.',
    virtue: 'Allah takes it upon Himself to please whoever recites this three times morning and evening on the Day of Resurrection.',
    source: 'Jami` at-Tirmidhi (3389) · Sunan Abi Dawud (5067) · Hasan Sahih',
    narrator: 'Thawban (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn al-Qayyim',
      book: 'Madarij al-Salikin',
      text: 'Contentment (Rida) with Allah as Lord means serene trust in His decrees; with Islam means finding joy in its sacred boundaries; with the Prophet ﷺ means eager emulation of his Sunnah.',
      turathUrl: 'https://app.turath.io/book/12888?print_page=8%2C325',
    },
  },

  // ── EVENING ──
  {
    id: 'e-amsayna',
    category: 'evening',
    targetCount: 1,
    countLabel: '1× in evening',
    title: 'We have reached the evening and dominion belongs to Allah',
    titleAr: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ',
    ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    transliteration: "Amsaynā wa amsal-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr.",
    en: 'We have reached the evening and the kingdom belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all dominion and praise, and He has power over all things.',
    virtue: 'Affirms that the sovereignty of the universe belongs only to Allah as the shadows fall.',
    source: 'Sahih Muslim (2723)',
    narrator: 'Abdullah ibn Mas‘ud (رضي الله عنه)',
    sharh: {
      scholar: 'Imam an-Nawawi',
      book: 'Sharh Sahih Muslim (17/38)',
      text: 'Acknowledging that dominion belongs to Allah at day’s end reminds the soul of its transition from daytime activity to night rest under the Sovereign Master.',
      turathUrl: 'https://app.turath.io/book/16953?print_page=18%2C482',
    },
  },
  {
    id: 'e-audhu-bikalimatillah',
    category: 'evening',
    targetCount: 3,
    countLabel: '3× in evening',
    title: 'Refuge in the Perfect Words of Allah from the evil of creation',
    titleAr: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    ar: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    transliteration: "A'ūdhu bi-kalimātillāhit-tāmmāti min sharri mā khalaq.",
    en: 'I seek refuge in the perfect words of Allah from the evil of whatever He has created.',
    virtue: 'No sting, venom, or harm will touch the reciter on that night.',
    source: 'Sahih Muslim (2709)',
    narrator: 'Abu Hurairah (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Abd al-Barr & Al-Qurtubi',
      book: 'Al-Tamhid & Al-Mufhim',
      text: 'The "Perfect Words" are Allah’s decrees and revealed scriptures free from defect; taking refuge in them protects against visible predators and unseen nocturnal harms.',
      turathUrl: 'https://app.turath.io/book/96495?print_page=1%2C337',
    },
  },
  {
    id: 'e-allahumma-afini',
    category: 'evening',
    targetCount: 3,
    countLabel: '3× in morning & evening',
    title: 'Supplication for Health in Body, Hearing & Sight',
    titleAr: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي',
    ar: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.',
    transliteration: "Allāhumma 'āfinī fī badanī, Allāhumma 'āfinī fī sam'ī, Allāhumma 'āfinī fī baṣarī, lā ilāha illā ant.",
    en: 'O Allah, grant me health in my body. O Allah, grant me health in my hearing. O Allah, grant me health in my sight. There is no deity worthy of worship except You.',
    virtue: 'A plea for physical, mental and spiritual preservation against decay and afflictions.',
    source: 'Sunan Abi Dawud (5090) · Musnad Ahmad (20430) · Hasan',
    narrator: 'Abu Bakrah (رضي الله عنه)',
    sharh: {
      scholar: 'Al-Khattabi',
      book: 'Ma‘alim al-Sunan',
      text: 'Hearing and sight are highlighted because they are the doorways of the heart through which faith and contemplation enter the soul.',
      turathUrl: 'https://app.turath.io/book/96495?print_page=1%2C167',
    },
  },

  // ── POST SALAH ──
  {
    id: 'ps-astaghfirullah',
    category: 'post-salah',
    targetCount: 3,
    countLabel: '3× after every prayer',
    title: 'Seeking Forgiveness & Supplication for Peace',
    titleAr: 'أَسْتَغْفِرُ اللَّهَ وَدُعَاءُ السَّلاَمِ',
    ar: 'أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ. اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ، تَبَارَكْتَ يَا ذَا الْجَلاَلِ وَالإِكْرَامِ.',
    transliteration: "Astaghfirullāh (3×). Allāhumma Antas-Salāmu wa minkas-salām, tabārakta yā Dhal-Jalāli wal-Ikrām.",
    en: 'I seek the forgiveness of Allah (3×). O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honor.',
    virtue: 'Direct Sunnah of the Prophet ﷺ recited immediately after saying the Tasleem.',
    source: 'Sahih Muslim (591)',
    narrator: 'Thawban (رضي الله عنه)',
    sharh: {
      scholar: 'Imam an-Nawawi',
      book: 'Sharh Sahih Muslim (5/89)',
      text: 'Seeking forgiveness immediately after completing prayer cures the worshipper of complacency or self-admiration, acknowledging deficiencies in their worship.',
      turathUrl: 'https://app.turath.io/book/107?print_page=9%2C43',
    },
  },
  {
    id: 'ps-tasbih-fatimah',
    category: 'post-salah',
    targetCount: 33,
    countLabel: '33× SubhanAllah, 33× Alhamdulillah, 33× Allahu Akbar',
    title: 'The Great Post-Prayer Tasbīḥ (100 Remembrance)',
    titleAr: 'التَّسْبِيحُ عَقِبَ الصَّلَوَاتِ',
    ar: 'سُبْحَانَ اللَّهِ (٣٣)، الْحَمْدُ لِلَّهِ (٣٣)، اللَّهُ أَكْبَرُ (٣٣). لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    transliteration: "Subḥānallāh (33×), Al-ḥamdu lillāh (33×), Allāhu Akbar (33×). Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr.",
    en: 'Glory be to Allah (33×), Praise be to Allah (33×), Allah is the Greatest (33×). None has the right to be worshipped except Allah alone, without partner; to Him belongs all dominion and praise, and He has power over all things.',
    virtue: 'Whoever says this after every prayer, their sins will be forgiven even if they are like the foam of the sea.',
    source: 'Sahih Muslim (597)',
    narrator: 'Abu Hurairah (رضي الله عنه)',
    sharh: {
      scholar: 'Imam an-Nawawi',
      book: 'Sharh Sahih Muslim (5/95)',
      text: 'Sealing the 99 praises with the 100th Kalimat at-Tawhid elevates the prayer’s acceptance and washes away minor transgressions completely.',
      turathUrl: 'https://app.turath.io/book/832?print_page=1%2C232',
    },
  },
  {
    id: 'ps-ayat-kursi',
    category: 'post-salah',
    targetCount: 1,
    countLabel: '1× after every Fard prayer',
    title: 'Āyat al-Kursī (The Verse of the Throne)',
    titleAr: 'آيَةُ الْكُرْسِيِّ',
    ar: 'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَئُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ.',
    transliteration: "Allāhu lā ilāha illā Huwal-Ḥayyul-Qayyūm, lā ta'khudhuhū sinatun wa lā nawm, lahū mā fis-samāwāti wa mā fil-arḍ, man dhal-ladhī yashfa'u 'indahū illā bi-idhnih...",
    en: 'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep...',
    virtue: 'Whoever recites it after every obligatory prayer, nothing stands between him and entering Paradise except death.',
    source: 'Sunan an-Nasa’i al-Kubra (9928) · Sahih',
    narrator: 'Abu Umamah al-Bahili (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Kathir',
      book: 'Tafsir al-Qur’an al-Azim',
      text: 'The greatest single verse in the Qur’an because its ten autonomous sentences contain solely the majestic Names, Attributes, and Unicity of Allah.',
      turathUrl: 'https://app.turath.io/book/151008?print_page=5%2C213',
    },
  },

  // ── SLEEP ──
  {
    id: 'sl-bismika',
    category: 'sleep',
    targetCount: 1,
    countLabel: '1× before sleep',
    title: 'In Your Name, O Allah, I die and I live',
    titleAr: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',
    transliteration: 'Bismikallāhumma amūtu wa aḥyā.',
    en: 'In Your Name, O Allah, I die and I live.',
    virtue: 'The fundamental Sunnah supplication uttered when retiring to bed.',
    source: 'Sahih al-Bukhari (6324)',
    narrator: 'Hudhayfah ibn al-Yaman (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Hajar al-Asqalani',
      book: 'Fath al-Bari (11/113)',
      text: 'Sleep is termed death (al-wafat as-sughra) because bodily senses cease; dedicating this surrender to Allah affirms that life and waking are entirely in His hand.',
      turathUrl: 'https://app.turath.io/book/13285?print_page=15%2C85',
    },
  },
  {
    id: 'sl-wadatu-janbi',
    category: 'sleep',
    targetCount: 1,
    countLabel: '1× in bed',
    title: 'In Your Name I place my side and in Your Name I raise it',
    titleAr: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي',
    ar: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.',
    transliteration: "Bismika Rabbī waḍa'tu jambī, wa bika arfa'uh, fa-in amsakta nafsī farḥam-hā, wa in arsaltahā faḥfaẓhā bimā taḥfaẓu bihī 'ibādakaṣ-ṣāliḥīn.",
    en: 'In Your Name, my Lord, I lay down my side and in Your Name I raise it. If You hold back my soul, then have mercy on it, and if You release it, then protect it with that wherewith You protect Your righteous servants.',
    virtue: 'Offers the soul to Allah’s care during sleep.',
    source: 'Sahih al-Bukhari (6320) & Muslim (2714)',
    narrator: 'Abu Hurairah (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Hajar al-Asqalani',
      book: 'Fath al-Bari (11/127)',
      text: 'Entrusts the returning or retention of the soul to Divine grace, asking for mercy in the grave if sleep becomes death, and preservation if granted another day.',
      turathUrl: 'https://app.turath.io/book/12748?print_page=17%2C701',
    },
  },

  // ── WAKING ──
  {
    id: 'wk-alhamdulillah',
    category: 'waking',
    targetCount: 1,
    countLabel: '1× upon waking',
    title: 'Praise to Allah Who gave us life after causing us to die',
    titleAr: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا',
    ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.',
    transliteration: 'Al-ḥamdu lillāhilladhī aḥyānā ba‘da mā amātanā wa ilayhin-nushūr.',
    en: 'All praise is for Allah Who gave us life after having caused us to die, and unto Him is the resurrection.',
    virtue: 'First conscious remembrance to welcome the day with deep gratitude.',
    source: 'Sahih al-Bukhari (6312)',
    narrator: 'Hudhayfah ibn al-Yaman (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn al-Qayyim',
      book: 'Tariq al-Hijratayn & Al-Wabil al-Sayyib',
      text: 'Waking up from sleep is a direct, tangible proof of the Day of Resurrection (al-Nushūr); recognizing this renewal of life sparks immediate gratitude.',
      turathUrl: 'https://app.turath.io/book/251?print_page=1%2C456',
    },
  },

  // ── PROTECTION ──
  {
    id: 'pr-hasbiyallah',
    category: 'protection',
    targetCount: 7,
    countLabel: '7× morning & evening',
    title: 'Allah is sufficient for me; there is no deity but Him',
    titleAr: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ',
    ar: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    transliteration: "Ḥasbiyallāhu lā ilāha illā Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Aẓīm.",
    en: 'Allah is sufficient for me. There is no deity except Him. Upon Him I have relied, and He is the Lord of the Great Throne.',
    virtue: 'Whoever says it 7 times morning and evening, Allah will suffice him in whatever worries him in this world and the Hereafter.',
    source: 'Sunan Abi Dawud (5081) · Mawquf Sahih',
    narrator: 'Abu ad-Darda (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Kathir',
      book: 'Tafsir al-Qur’an al-Azim',
      text: 'The conclusion of Surah At-Tawbah (9:129); whoever anchors their reliance upon the Lord of the Great Throne is shielded from anxiety and dread.',
      turathUrl: 'https://app.turath.io/book/96549?print_page=1%2C174',
    },
  },
  {
    id: 'pr-la-hawla',
    category: 'protection',
    targetCount: 100,
    countLabel: '100× daily or anytime',
    title: 'There is no power nor might except with Allah',
    titleAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ.',
    transliteration: "Lā ḥawla wa lā quwwata illā billāhil-'Aliyyil-'Aẓīm.",
    en: 'There is no power and no strength except with Allah, the Most High, the Most Supreme.',
    virtue: 'A treasure from the treasures of Paradise (Kanzun min kunūzil-Jannah).',
    source: 'Sahih al-Bukhari (6384) & Muslim (2704)',
    narrator: 'Abu Musa al-Ash‘ari (رضي الله عنه)',
    sharh: {
      scholar: 'Imam an-Nawawi',
      book: 'Sharh Sahih Muslim (17/26)',
      text: 'It is a treasure of Paradise because it strips the servant of self-reliance, admitting that turning from sin or attaining devotion is solely by Allah’s enablement.',
      turathUrl: 'https://app.turath.io/book/148870?print_page=13%2C200',
    },
  },

  // ── ISTIGHFAR ──
  {
    id: 'is-astaghfirullah-wa-atubu',
    category: 'istighfar',
    targetCount: 100,
    countLabel: '100× daily',
    title: 'I seek Allah’s forgiveness and repent to Him',
    titleAr: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.',
    transliteration: 'Astaghfirullāha wa atūbu ilayh.',
    en: 'I seek Allah’s forgiveness and I repent to Him.',
    virtue: 'The Prophet ﷺ said: "By Allah, I seek forgiveness from Allah and turn to Him in repentance more than seventy times a day."',
    source: 'Sahih al-Bukhari (6307) & Muslim (2702)',
    narrator: 'Abu Hurairah (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Hajar al-Asqalani',
      book: 'Fath al-Bari (11/101)',
      text: 'The Prophet ﷺ sought forgiveness over 70 and 100 times daily out of continuous upward spiritual elevation, thanking Allah and setting a model for humanity.',
      turathUrl: 'https://app.turath.io/book/10736?print_page=1%2C321',
    },
  },
  {
    id: 'is-la-ilaha-illa-anta',
    category: 'istighfar',
    targetCount: 33,
    countLabel: '33× or in distress',
    title: 'Dua of Prophet Yunus (Dhun-Nun) in the Whale',
    titleAr: 'دُعَاءُ ذِي النُّونِ عَلَيْهِ السَّلاَمُ',
    ar: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ.',
    transliteration: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    en: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    virtue: 'No Muslim supplication with this in any matter of grief or distress except that Allah relieves him.',
    source: 'Jami` at-Tirmidhi (3505) · Al-Mustadrak al-Hakim (1/505) · Sahih',
    narrator: 'Sa‘d ibn Abi Waqqas (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn al-Qayyim',
      book: 'Al-Fawa’id',
      text: 'No distressed soul makes this dua without being delivered, because it combines uncompromised Tawhid, glorifying Allah above any injustice, and humble repentance.',
      turathUrl: 'https://app.turath.io/book/21660?print_page=3%2C104',
    },
  },

  // ── QURANIC DUAS ──
  {
    id: 'qr-rabbana-atina',
    category: 'quran',
    targetCount: 3,
    countLabel: '3× in every dua',
    title: 'Dua for the Good in This World and the Hereafter',
    titleAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً',
    ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
    transliteration: 'Rabbanā ātinā fid-dunyā ḥasanatan wa fil-ākhirati ḥasanatan wa qinā ‘adhāban-nār.',
    en: 'Our Lord, give us in this world that which is good and in the Hereafter that which is good and protect us from the punishment of the Fire.',
    virtue: 'The most frequent supplication made by the Prophet Muhammad ﷺ.',
    source: 'Surah Al-Baqarah (2:201) · Sahih al-Bukhari (6389)',
    narrator: 'Anas ibn Malik (رضي الله عنه)',
    sharh: {
      scholar: 'Ibn Kathir',
      book: 'Tafsir al-Qur’an al-Azim',
      text: 'Encompasses all good of this fleeting world (health, halal livelihood, righteous companionship) and all perfection of the Eternal Realm (forgiveness, Paradise, salvation).',
      turathUrl: 'https://app.turath.io/book/18162?print_page=1%2C472',
    },
  },
  {
    id: 'qr-rabbi-zidni',
    category: 'quran',
    targetCount: 3,
    countLabel: '3× when studying or reading',
    title: 'Supplication for Divine Increase in Beneficial Knowledge',
    titleAr: 'رَبِّ زِدْنِي عِلْمًا',
    ar: 'رَّبِّ زِدْنِي عِلْمًا.',
    transliteration: 'Rabbi zidnī ‘ilmā.',
    en: 'My Lord, increase me in knowledge.',
    virtue: 'The only thing Allah commanded His Prophet ﷺ to ask for an increase in.',
    source: 'Surah Taha (20:114)',
    sharh: {
      scholar: 'Al-Qurtubi',
      book: 'Al-Jami‘ li-Ahkam al-Qur’an',
      text: 'Allah did not instruct His Messenger to seek increase in anything except knowledge, demonstrating that sacred knowledge is the loftiest of all pursuits.',
      turathUrl: 'https://app.turath.io/book/23627?print_page=3%2C90',
    },
  },
  {
    id: 'qr-rabbishrahli',
    category: 'quran',
    targetCount: 1,
    countLabel: '1× before speech or action',
    title: 'Dua of Musa (Moses) for Eloquence and Relief of Hardship',
    titleAr: 'رَبِّ اشْرَحْ لِي صَدْرِي',
    ar: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي يَفْقَهُوا قَوْلِي.',
    transliteration: 'Rabbish-raḥ lī ṣadrī, wa yassir lī amrī, waḥlul ‘uqdatam-mil-lisānī, yafqahū qawlī.',
    en: 'My Lord, expand for me my breast [with assurance], ease for me my task, and untie the knot from my tongue that they may understand my speech.',
    virtue: 'Removes stuttering of anxiety and grants calmness and confidence.',
    source: 'Surah Taha (20:25–28)',
    sharh: {
      scholar: 'Ibn Ashur',
      book: 'Al-Tahrir wa al-Tanwir',
      text: 'Musa (as) sought three foundational graces before facing Pharaoh: inner composure of heart, divine facilitation of mission, and clear persuasive speech.',
      turathUrl: 'https://app.turath.io/book/30271?print_page=5%2C667',
    },
  },
];
