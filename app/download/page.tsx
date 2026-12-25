'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { SiteShell, PageHead, SITE_WRAP } from '@/components/site/SiteShell';
import { appHref } from '@/lib/hosts';
import { ANDROID_APK_HREF, currentPlatform, megabytes, type AndroidRelease, type InstallPlatform } from '@/lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const subscribeNoop = () => () => {};

const ANDROID_STEPS = [
  {
    title: 'Tap Download',
    body: 'Your browser may warn that the file could harm your phone. Android says this about every app that doesn’t come from the Play Store. Choose Download anyway.',
  },
  {
    title: 'Open dhikrly.apk and tap Install',
    body: 'If Android asks, allow your browser to install apps (Settings, Install unknown apps), then go back and tap Install.',
  },
  {
    title: 'Open Dhikrly and sign in',
    body: 'Use the account you use here and everything comes across. Allow notifications for the prayer chime; location is asked only when you tap Use my location.',
  },
];

const IOS_STEPS = [
  { title: 'Open dhikrly.com in Safari', body: 'Add to Home Screen is in Safari’s Share menu.' },
  { title: 'Tap Share, then Add to Home Screen', body: 'Scroll the share sheet if you don’t see it at first.' },
  { title: 'Tap Add', body: 'Dhikrly opens from your home screen like an app, full screen and offline.' },
];

const DESKTOP_STEPS = [
  { title: 'Open Dhikrly in Chrome or Edge', body: 'Safari on a Mac can add it to the Dock from the File menu.' },
  { title: 'Click Install in the address bar', body: 'Or open the browser’s menu and choose Install Dhikrly.' },
  { title: 'Open it from your dock or Start menu', body: 'It opens in its own window and keeps working without internet.' },
];

const ANDROID_FEATURES = [
  'A chime when each prayer begins, even with the app closed',
  'A home-screen widget with the next prayer',
  'The Qibla compass and masjids near you',
  'The Qur’an, adhkār and tasbīḥ, offline once opened',
];

const FAQS = [
  {
    q: 'Does everything work in the Android app?',
    a: 'Yes. It asks for notifications for prayer chimes and adhkār reminders, alarms so they arrive on the minute, and your location only when you tap Use my location. Each can be changed later in Android’s settings.',
  },
  {
    q: 'How does it update?',
    a: 'When there is a new version, Dhikrly says so inside the app and installs it in two taps. Android checks it is signed with the same key every time, and your prayers, adhkār and settings stay.',
  },
  {
    q: 'Is it on Google Play?',
    a: 'Not yet. Until then it comes straight from Dhikrly’s releases on GitHub, built from the same code as this website.',
  },
  {
    q: 'Do my phone and computer stay the same?',
    a: 'Signed in with the same account, prayers, adhkār, qaḍāʾ, tasbīḥ totals and your theme sync between the Android app and the web app within a second or two.',
  },
  {
    q: 'Is Dhikrly free and private?',
    a: 'Yes. There are no ads and no tracking scripts, and it works without an account.',
  },
];

function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="mt-5 space-y-4">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-3.5">
          <span className="s-number flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-tint-soft text-[15px] text-tint">
            {i + 1}
          </span>
          <div>
            <p className="text-[16px] font-semibold text-ink">{s.title}</p>
            <p className="mt-0.5 text-[15px] leading-relaxed text-ink-2">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function DownloadPage() {
  const [dark, toggleDark] = useTheme();
  const platform = useSyncExternalStore<InstallPlatform>(subscribeNoop, currentPlatform, () => 'desktop');
  const standalone = useSyncExternalStore(
    subscribeNoop,
    () => window.matchMedia('(display-mode: standalone)').matches,
    () => false,
  );
  const [release, setRelease] = useState<AndroidRelease | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/android-release')
      .then((r) => (r.ok ? (r.json() as Promise<AndroidRelease>) : { available: false }))
      .then((r) => !cancelled && setRelease(r))
      .catch(() => !cancelled && setRelease({ available: false }));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      // Android phones get the native app instead of the web app.
      if (currentPlatform() !== 'android') setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onPrompt);
    };
  }, []);

  const size = megabytes(release?.size);
  const features = release?.added?.length ? release.added : ANDROID_FEATURES;
  const order: InstallPlatform[] =
    platform === 'android' ? ['android', 'ios', 'desktop'] : platform === 'ios' ? ['ios', 'android', 'desktop'] : ['desktop', 'android', 'ios'];

  const sections: Record<InstallPlatform, React.ReactNode> = {
    android: (
      <section id="android" key="android" aria-labelledby="android-h" className="scroll-mt-24 rounded-[var(--radius-card)] bg-alt p-6 md:p-8">
        <h2 id="android-h" className="text-[24px] font-extrabold tracking-[-0.02em] text-ink md:text-[28px]">
          Android
        </h2>
        <p className="mt-1 text-[16px] text-ink-2">
          The Dhikrly app for Android phones and tablets.
          {release?.available && release.version ? ` Version ${release.version}${size ? `, ${size}` : ''}.` : ''}
        </p>
        {release === null ? null : release.available ? (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href={ANDROID_APK_HREF} className="s-btn s-btn--primary inline-flex min-h-[52px] items-center px-6 text-[16px] no-underline">
                Download the app
              </a>
              {platform !== 'android' && (
                <p className="text-[15px] text-ink-2">On your computer? Open dhikrly.com/download on your Android phone.</p>
              )}
            </div>
            <Steps steps={ANDROID_STEPS} />
          </>
        ) : (
          <p className="mt-4 text-[16px] leading-relaxed text-ink">
            The Android app is almost ready. Until it is, add the web app from Chrome’s menu: Install app.
          </p>
        )}
        <ul className="mt-6 grid gap-2 border-t border-line pt-5 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="text-[15px] leading-relaxed text-ink-2">
              {f}
            </li>
          ))}
        </ul>
      </section>
    ),
    ios: (
      <section id="iphone" key="ios" aria-labelledby="ios-h" className="scroll-mt-24 rounded-[var(--radius-card)] bg-alt p-6 md:p-8">
        <h2 id="ios-h" className="text-[24px] font-extrabold tracking-[-0.02em] text-ink md:text-[28px]">
          iPhone and iPad
        </h2>
        <p className="mt-1 text-[16px] text-ink-2">Add the web app to your home screen. It takes three taps.</p>
        <Steps steps={IOS_STEPS} />
      </section>
    ),
    desktop: (
      <section id="computer" key="desktop" aria-labelledby="desktop-h" className="scroll-mt-24 rounded-[var(--radius-card)] bg-alt p-6 md:p-8">
        <h2 id="desktop-h" className="text-[24px] font-extrabold tracking-[-0.02em] text-ink md:text-[28px]">
          Windows and Mac
        </h2>
        <p className="mt-1 text-[16px] text-ink-2">Install the web app, or use it in any browser.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {installPrompt && (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
              className="s-btn s-btn--primary min-h-[52px] px-6 text-[16px]"
            >
              Install Dhikrly
            </button>
          )}
          <a href={appHref('/today')} className={`s-btn ${installPrompt ? 's-btn--secondary' : 's-btn--primary'} inline-flex min-h-[52px] items-center px-6 text-[16px] no-underline`}>
            Open the web app
          </a>
        </div>
        {!installPrompt && <Steps steps={DESKTOP_STEPS} />}
      </section>
    ),
  };

  return (
    <SiteShell active="download" dark={dark} onToggleDark={toggleDark}>
      <PageHead
        title="Get Dhikrly"
        subtitle="The app on Android. The web app on iPhone, iPad and computers. Signed in, they all keep the same prayers and adhkār."
      />
      <main className={`${SITE_WRAP} space-y-5 pb-8`}>
        {standalone && (
          <p className="rounded-[var(--radius-card)] bg-tint-soft px-5 py-4 text-[15px] font-medium text-ink">
            You are in the installed web app already.
          </p>
        )}
        {order.map((p) => sections[p])}

        <section aria-labelledby="faq-h" className="pt-10">
          <h2 id="faq-h" className="text-[24px] font-extrabold tracking-[-0.02em] text-ink md:text-[28px]">
            Common questions
          </h2>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {FAQS.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="text-[17px] font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1.5 max-w-[70ch] text-[15.5px] leading-relaxed text-ink-2">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </SiteShell>
  );
}
