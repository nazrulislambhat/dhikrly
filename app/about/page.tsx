'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Heart,
  ShieldCheck,
  BookOpen,
  Clock3,
  Lock,
  WifiOff,
  Feather,
  Mail,
  Flame,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import ScrollRevealText from '@/components/ScrollRevealText';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { VineDivider } from '@/components/parchinkari/VineDivider';
import { load, save, SETTINGS_KEY } from '@/lib/storage';

export default function AboutPage() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark ||
      document.documentElement.classList.contains('dark')
    );
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
    const existing = load<{ dark: boolean }>(SETTINGS_KEY, { dark: false });
    save(SETTINGS_KEY, { ...existing, dark });
  }, [dark]);

  const handleToggleDark = () => {
    setDark((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-bg-page text-ink antialiased selection:bg-lapis-tint">
      <AppShell active="about" dark={dark} onToggleDark={handleToggleDark}>
        <main className="mx-auto w-[min(calc(100%-2rem),72rem)] px-2 sm:px-4 lg:px-4 py-8 sm:py-12">
          
          {/* ── 1. Centered Hero Section ── */}
          <section className="text-center w-full space-y-6">
            <div className="scroll-reveal pk-badge pk-badge--next mx-auto">
              <InlayFlower tone="lapis" size={14} />
              <span className="uppercase tracking-wider">Foundation &amp; Ethos</span>
            </div>

            <p
              className="scroll-reveal scroll-delay-1 pk-ar text-2xl sm:text-3xl text-ink select-none"
              dir="rtl"
              lang="ar"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <ScrollRevealText
              as="h1"
              className="pk-display text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-ink leading-[1.12] max-w-4xl mx-auto"
            >
              A Minimalist Sanctuary for Daily Remembrance
            </ScrollRevealText>

            <p className="scroll-reveal scroll-delay-2 text-base sm:text-lg text-ink-muted leading-relaxed max-w-3xl mx-auto">
              Dhikrly is an independent, distraction-free companion engineered to help Muslims build effortless daily consistency in prayer, morning &amp; evening adhkār, and Qur’an reflection — free of ads, social feeds, and digital clutter.
            </p>

            {/* Quick Stat Highlights */}
            <div className="scroll-reveal scroll-delay-3 pt-4 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-medium text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 bg-malachite" />
                100% Ad-Free Forever
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 bg-jasper" />
                Authenticated Hadith Sources
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 bg-lapis" />
                Offline-First PWA &amp; macOS
              </span>
            </div>
          </section>

          {/* ── 2. Hadith Anchor Quote Card ── */}
          <section className="scroll-reveal scroll-delay-2 my-10 sm:my-14 w-full">
            <div className="pk-frame pk-frame--raised p-7 sm:p-10 text-center space-y-4">
              <div className="flex justify-center">
                <VineDivider variant="card" />
              </div>
              <p
                className="pk-ar text-2xl sm:text-3xl text-ink leading-[1.9]"
                dir="rtl"
                lang="ar"
              >
                «مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ»
              </p>
              <blockquote className="text-sm sm:text-base font-display italic text-ink-muted max-w-2xl mx-auto leading-relaxed">
                “Whoever recites Āyat al-Kursī after every obligatory prayer, nothing prevents him from entering Paradise except death.”
              </blockquote>
              <cite className="block not-italic text-xs font-semibold uppercase tracking-wider text-lapis">
                — Reported by al-Nasā’ī (al-Sunan al-Kubrā)
              </cite>
            </div>
          </section>

          {/* ── 3. Three Guiding Principles ── */}
          <section className="my-14 sm:my-20 space-y-10" aria-labelledby="principles-heading">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2
                id="principles-heading"
                className="scroll-reveal pk-display text-2xl sm:text-4xl font-normal tracking-tight text-ink"
              >
                The Three Pillars of Dhikrly
              </h2>
              <p className="scroll-reveal scroll-delay-1 text-sm text-ink-muted">
                Every design choice and line of code is held against three uncompromising commitments.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Pillar 1 */}
              <div className="scroll-reveal scroll-delay-1 border border-frame bg-bg-raised p-6 sm:p-7 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="grid h-11 w-11 place-items-center border border-lapis bg-lapis-tint text-lapis">
                    <Feather className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold text-base text-ink">
                    1. Distraction-Free Serenity
                  </h3>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Most modern apps exploit your attention with algorithmic feeds, likes, badges, and push notifications. Dhikrly has zero ads, zero vanity metrics, and zero commercial tracking. It is a quiet, sacred room designed purely for your heart and your Lord.
                  </p>
                </div>
                <div className="pt-3 border-t border-vein text-[11px] font-semibold text-lapis">
                  Quiet Stone &amp; Ink Typography
                </div>
              </div>

              {/* Pillar 2 */}
              <div className="scroll-reveal scroll-delay-2 border border-frame bg-bg-raised p-6 sm:p-7 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="grid h-11 w-11 place-items-center border border-carnelian bg-bg-panel text-carnelian">
                    <BookOpen className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold text-base text-ink">
                    2. Authentic Islamic Sourcing
                  </h3>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Every du‘ā, verse, and adhkār formula is rigorously checked against classical references including <em>Ḥiṣn al-Muslim</em> (Fortress of the Muslim) by Shaykh Sa‘īd ibn ‘Alī ibn Wahf al-Qaḥṭānī, Ṣaḥīḥ al-Bukhārī, and Ṣaḥīḥ Muslim, with complete tashkīl (vowelization) and verified translations.
                  </p>
                </div>
                <div className="pt-3 border-t border-vein text-[11px] font-semibold text-carnelian">
                  Verified Sanad &amp; Reference
                </div>
              </div>

              {/* Pillar 3 */}
              <div className="scroll-reveal scroll-delay-3 border border-frame bg-bg-raised p-6 sm:p-7 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="grid h-11 w-11 place-items-center border border-malachite bg-bg-panel text-malachite">
                    <Lock className="h-5 w-5" />
                  </span>
                  <h3 className="font-semibold text-base text-ink">
                    3. Local-First &amp; Zero-Retention Privacy
                  </h3>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Your worship is between you and your Creator. Dhikrly works completely offline by default. If you choose to enable cloud backup, data is synced over encrypted channels with zero behavioural tracking and no third-party data broker access.
                  </p>
                </div>
                <div className="pt-3 border-t border-vein text-[11px] font-semibold text-malachite">
                  Full Offline Independence
                </div>
              </div>
            </div>
          </section>

          {/* ── 4. Why We Built Dhikrly (Editorial Narrative) ── */}
          <section className="my-10 sm:my-14 w-full space-y-6">
            <div className="pk-frame pk-frame--raised p-7 sm:p-10 space-y-5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-lapis">
                Origin Story
              </span>
              <h2 className="pk-display text-2xl sm:text-3xl text-ink font-normal tracking-tight">
                Why We Built Dhikrly
              </h2>
              <div className="space-y-4 text-sm text-ink-muted leading-[1.8]">
                <p>
                  Consistency in dhikr is among the most beloved and noble acts of worship in Islam. The Prophet Muhammad ﷺ taught us that the comparison between someone who remembers their Lord and someone who does not is like the comparison between the living and the dead.
                </p>
                <p>
                  Yet, in an age of constant notification overload, endless scroll feeds, and screen fatigue, many Muslims struggle with maintaining the morning and evening adhkār or keeping track of their daily prayer habits. Existing Islamic apps are frequently saturated with intrusive advertisements, slow webviews, or confusing feature bloat.
                </p>
                <p>
                  We built Dhikrly to provide an antidote: a quiet, disciplined sanctuary carved in stone and ink dedicated entirely to worship. No ads. No algorithms. Just presence, clarity, and sincerity.
                </p>
              </div>
            </div>
          </section>

          {/* ── 5. What Makes Dhikrly Unique ── */}
          <section className="my-10 sm:my-14 space-y-8" aria-labelledby="features-heading">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2
                id="features-heading"
                className="scroll-reveal pk-display text-2xl sm:text-4xl font-normal tracking-tight text-ink"
              >
                Everything You Need for Daily Worship
              </h2>
              <p className="scroll-reveal scroll-delay-1 text-sm text-ink-muted">
                Engineered with precision for speed, offline reliability, and aesthetic clarity.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="scroll-reveal scroll-delay-1 border border-rule bg-bg-raised p-5 space-y-2.5">
                <div className="h-8 w-8 border border-lapis bg-lapis-tint text-lapis grid place-items-center">
                  <Clock3 className="h-4 w-4" />
                </div>
                <h4 className="font-semibold text-sm text-ink">Astronomical Ṣalāh Times</h4>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Precise worldwide prayer times, Makrūh prohibition windows, and jamā‘ah streak tracking.
                </p>
              </div>

              <div className="scroll-reveal scroll-delay-2 border border-rule bg-bg-raised p-5 space-y-2.5">
                <div className="h-8 w-8 border border-carnelian bg-carnelian-tint text-carnelian grid place-items-center">
                  <Heart className="h-4 w-4" />
                </div>
                <h4 className="font-semibold text-sm text-ink">Morning &amp; Evening Adhkār</h4>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Complete Arabic text with verified vowelization, translations, virtue benefits, and audio recitations.
                </p>
              </div>

              <div className="scroll-reveal scroll-delay-3 border border-rule bg-bg-raised p-5 space-y-2.5">
                <div className="h-8 w-8 border border-jasper bg-bg-panel text-jasper grid place-items-center">
                  <Flame className="h-4 w-4" />
                </div>
                <h4 className="font-semibold text-sm text-ink">16-Week Streak Heatmap</h4>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Gentle visual accountability inspired by contribution graphs, with missed-day recovery.
                </p>
              </div>

              <div className="scroll-reveal scroll-delay-4 border border-rule bg-bg-raised p-5 space-y-2.5">
                <div className="h-8 w-8 border border-malachite bg-bg-panel text-malachite grid place-items-center">
                  <WifiOff className="h-4 w-4" />
                </div>
                <h4 className="font-semibold text-sm text-ink">Offline-First PWA &amp; Mac</h4>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Installable on iPhone, Android, and macOS. Operates seamlessly on airplanes or in deep retreat.
                </p>
              </div>
            </div>
          </section>

          {/* ── 6. Scholarly Integrity & Open Invitation ── */}
          <section className="my-10 sm:my-14 w-full">
            <div className="border-l-2 border-lapis bg-bg-panel p-7 sm:p-9 space-y-4 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lapis uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                Open to Scholarly Review
              </span>
              <h3 className="pk-display text-xl sm:text-2xl text-ink font-normal">
                Commitment to Religious Accuracy
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-xl mx-auto">
                Human error can occur in transcription or vowelization. If you notice any error in the Arabic text, English translation, or ḥadīth attribution, please email us directly. We treat corrections with the highest urgency.
              </p>
              <div className="pt-2">
                <Link
                  href="/contact"
                  className="pk-btn pk-btn--primary !py-2.5 !px-5 text-xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Send a Religious Correction</span>
                </Link>
              </div>
            </div>
          </section>

          {/* ── 7. Centered Call-to-Action ── */}
          <section className="scroll-reveal my-16 text-center max-w-2xl mx-auto space-y-5">
            <h2 className="pk-display text-2xl sm:text-4xl text-ink font-normal tracking-tight">
              Begin Your Daily Remembrance
            </h2>
            <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
              Step into the sanctuary. No account required to start.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/salah"
                className="pk-btn pk-btn--primary !py-2.5 !px-5 text-xs"
              >
                <Clock3 className="h-4 w-4" />
                <span>Today’s Ṣalāh Dashboard</span>
              </Link>
              <Link
                href="/adhkar"
                className="pk-btn pk-btn--outline !py-2.5 !px-5 text-xs"
              >
                <Heart className="h-4 w-4 text-carnelian" />
                <span>Morning &amp; Evening Adhkār</span>
              </Link>
            </div>
          </section>

        </main>
      </AppShell>
    </div>
  );
}
