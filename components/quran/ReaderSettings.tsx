'use client';

import { useState, type ReactNode, type RefObject } from 'react';
import type { QuranEdition, QuranSettings } from '@/lib/quran';
import { Toggle } from '@/components/ui/Toggle';

interface ReaderSettingsProps {
  open: boolean;
  onClose: () => void;
  closeRef?: RefObject<HTMLButtonElement | null>;
  settings: QuranSettings;
  update: <K extends keyof QuranSettings>(key: K, value: QuranSettings[K]) => void;
  languages: string[];
  languageName: (code: string) => string;
  translations: QuranEdition[];
  translationsReady: boolean;
  reciters: QuranEdition[];
  labelFor: (edition: QuranEdition) => string;
  onStop: () => void;
  translationSize: number;
  transliterationSize: number;
  dailyGoal: number;
  onDailyGoal: (n: number) => void;
  hifzMode: boolean;
  onHifzMode: (on: boolean) => void;
  onRepeatRange: () => void;
  onOffline?: () => void;
  loading: boolean;
}

const RATES = [0.75, 1, 1.25, 1.5] as const;

function Switch({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-line py-2.5">
      <span className="text-[15px] text-ink" aria-hidden="true">
        {label}
        {sub && <span className="mt-0.5 block text-[13px] text-ink-2">{sub}</span>}
      </span>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block border-b border-line py-3">
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

const select =
  'h-11 w-full rounded-[var(--radius-button)] border border-line bg-bg px-3 text-[15px] text-ink disabled:opacity-60';

/** Reading settings from design C: Display and Recitation, in one panel. */
export default function ReaderSettings({ closeRef, ...p }: ReaderSettingsProps) {
  const [tab, setTab] = useState<'display' | 'recitation'>('display');
  if (!p.open) return null;
  const s = p.settings;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end bg-[var(--scrim)] min-[900px]:items-stretch min-[900px]:justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) p.onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-settings-title"
        className="max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] bg-bg px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 text-ink min-[900px]:h-full min-[900px]:max-h-none min-[900px]:w-[26rem] min-[900px]:rounded-none min-[900px]:rounded-l-[24px]"
      >
        <div className="sticky -top-4 z-10 -mx-5 -mt-4 bg-bg px-5 pb-3 pt-4">
          <div className="flex items-center justify-between">
            <h2 id="reader-settings-title" className="text-[20px] font-bold">
              Reading settings
            </h2>
            <button type="button" ref={closeRef} onClick={p.onClose} className="s-quiet h-11 px-1 text-[15px]">
              Done
            </button>
          </div>
          <div role="tablist" aria-label="Settings" className="mt-3 grid grid-cols-2 rounded-[12px] bg-fill p-[3px]">
            {(['display', 'recitation'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`h-10 rounded-[9px] text-[14px] font-semibold ${tab === t ? 'bg-bg text-ink' : 'text-ink-2'}`}
              >
                {t === 'display' ? 'Display' : 'Recitation'}
              </button>
            ))}
          </div>
        </div>

        {tab === 'display' ? (
          <div role="tabpanel" aria-label="Display">
            <label className="flex items-center gap-3 border-b border-line py-4">
              <span className="sr-only">Arabic size</span>
              <span aria-hidden="true" className="font-quran text-[18px]">
                ع
              </span>
              <input
                type="range"
                min={24}
                max={48}
                step={2}
                value={s.arabicFontSize}
                onChange={(e) => p.update('arabicFontSize', Number(e.target.value))}
                className="w-full accent-[var(--tint)]"
                aria-label="Arabic size"
                data-testid="arabic-font-size-slider"
              />
              <span aria-hidden="true" className="font-quran text-[30px]">
                ع
              </span>
            </label>
            <p className="mt-4 text-[13px] font-semibold text-ink-2">Verses</p>
            <Switch label="Word-by-word meanings" checked={s.showWordByWord !== false} onChange={(v) => p.update('showWordByWord', v)} />
            <Switch label="Translation" checked={s.showTranslation} onChange={(v) => p.update('showTranslation', v)} />
            {s.showTranslation && (
              <>
                <Field label="Translation language">
                  <select
                    className={select}
                    value={s.language}
                    disabled={p.loading || p.languages.length === 0}
                    onChange={(e) => {
                      p.update('language', e.target.value);
                      p.onStop();
                    }}
                  >
                    {p.languages.map((l) => (
                      <option key={l} value={l}>
                        {p.languageName(l)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Translation">
                  <select
                    className={select}
                    value={s.translation}
                    disabled={!p.translationsReady || p.translations.length === 0}
                    onChange={(e) => {
                      p.update('translation', e.target.value);
                      p.onStop();
                    }}
                  >
                    {p.translations.map((t) => (
                      <option key={t.identifier} value={t.identifier}>
                        {p.labelFor(t)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Switch
                  label="English and Urdu together"
                  checked={s.showDualTranslation ?? true}
                  onChange={(v) => p.update('showDualTranslation', v)}
                />
                <Field label={`Translation size, ${p.translationSize}px`}>
                  <input
                    type="range"
                    min={12}
                    max={26}
                    value={p.translationSize}
                    onChange={(e) => p.update('translationFontSize', Number(e.target.value))}
                    className="w-full accent-[var(--tint)]"
                  />
                </Field>
              </>
            )}
            <Switch
              label="Transliteration"
              checked={s.showTransliteration ?? true}
              onChange={(v) => p.update('showTransliteration', v)}
            />
            <Switch
              label="Highlight each word"
              sub="Marks the word the reciter is saying"
              checked={s.highlightWords !== false}
              onChange={(v) => p.update('highlightWords', v)}
            />
            <Switch
              label="Follow the recitation"
              sub="Keeps the verse being recited on screen"
              checked={s.followRecitation !== false}
              onChange={(v) => p.update('followRecitation', v)}
            />
            <p className="mt-5 text-[13px] font-semibold text-ink-2">Pages</p>
            <Switch
              label="Translation on the page"
              sub="Under each verse. Off keeps the page Arabic only"
              checked={s.mushafTranslation === true}
              onChange={(v) => p.update('mushafTranslation', v)}
            />
            <Switch
              label="Transliteration on the page"
              checked={s.mushafTransliteration === true}
              onChange={(v) => p.update('mushafTransliteration', v)}
            />
            {(s.mushafTranslation || s.mushafTransliteration) && (
              <Field label={`Size of that text, ${s.mushafNoteSize ?? 14}px`}>
                <input
                  type="range"
                  min={12}
                  max={18}
                  value={s.mushafNoteSize ?? 14}
                  onChange={(e) => p.update('mushafNoteSize', Number(e.target.value))}
                  className="w-full accent-[var(--tint)]"
                />
              </Field>
            )}
            <p className="mt-5 text-[13px] font-semibold text-ink-2">More</p>
            <Switch label="Memorise" sub="Hides each verse until you tap it" checked={p.hifzMode} onChange={p.onHifzMode} />
            <Field label="Daily verse goal">
              <input
                type="number"
                min={1}
                max={500}
                value={p.dailyGoal}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isInteger(n) && n >= 1 && n <= 500) p.onDailyGoal(n);
                }}
                className={select}
              />
            </Field>
          </div>
        ) : (
          <div role="tabpanel" aria-label="Recitation">
            <Field label="Reciter">
              <select
                className={select}
                value={s.reciter}
                onChange={(e) => {
                  p.update('reciter', e.target.value);
                  p.onStop();
                }}
              >
                {p.reciters.map((r) => (
                  <option key={r.identifier} value={r.identifier}>
                    {p.labelFor(r)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="border-b border-line py-3">
              <span className="text-[13px] font-semibold text-ink-2">Speed</span>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Speed">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={s.playbackRate === r}
                    onClick={() => p.update('playbackRate', r)}
                    className={`z-chip ${s.playbackRate === r ? 'is-on' : ''}`}
                  >
                    {r}×
                  </button>
                ))}
              </div>
            </div>
            <Switch
              label="Keep going to the next verse"
              checked={s.playbackMode === 'surah' || s.autoPlayNext}
              onChange={(v) => {
                p.update('autoPlayNext', v);
                p.update('playbackMode', v ? 'surah' : 'verse');
              }}
            />
            <Switch label="Repeat each verse" checked={s.repeatVerse} onChange={(v) => p.update('repeatVerse', v)} />
            <div className="flex items-center justify-between gap-3 border-b border-line py-3">
              <span className="text-[15px]">Repeat a range of verses</span>
              <button type="button" className="s-quiet h-11 px-1" onClick={p.onRepeatRange}>
                Choose
              </button>
            </div>
            {p.onOffline && (
              <div className="flex items-center justify-between gap-3 border-b border-line py-3">
                <span className="text-[15px]">
                  Listen offline
                  <span className="mt-0.5 block text-[13px] text-ink-2">Save sūrahs and their recitation</span>
                </span>
                <button type="button" className="s-quiet h-11 px-1" onClick={p.onOffline}>
                  Manage
                </button>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-[12.5px] leading-5 text-ink-3">
          Qur’an text, translations and recitations from AlQuran Cloud. Word-by-word meanings and word timings from
          Quran.com.
        </p>
      </aside>
    </div>
  );
}
