'use client';

import { useState } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import type { Dua, Category } from '@/types';

interface AddDuaModalProps {
  dark: boolean;
  onAdd: (dua: Dua) => void;
  onClose: () => void;
}

const SESSIONS = ['Morning', 'Evening', 'After Ṣalāh', 'Anytime'];
const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'quran', label: 'Qur’an' },
  { key: 'athkar', label: 'Adhkār' },
  { key: 'dua', label: 'Duʿā' },
];

interface FormState {
  title: string;
  titleAr: string;
  ar: string;
  en: string;
  transliteration: string;
  category: Category;
  sessions: string[];
  count: string;
  priority: boolean;
}

const EMPTY: FormState = {
  title: '',
  titleAr: '',
  ar: '',
  en: '',
  transliteration: '',
  category: 'dua',
  sessions: ['Anytime'],
  count: '',
  priority: false,
};

export default function AddDuaModal({
  dark,
  onAdd,
  onClose,
}: AddDuaModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = 'Enter a short English title.';
    if (!form.ar.trim()) e.ar = 'Enter the Arabic text.';
    if (!form.en.trim()) e.en = 'Enter the English meaning.';
    if (form.sessions.length === 0) e.sessions = 'Choose at least one session.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const newDua: Dua = {
      id: `custom-${Date.now()}`,
      category: form.category,
      session: form.sessions,
      priority: form.priority,
      count: form.count || '1×',
      title: form.title.trim(),
      titleAr: form.titleAr.trim(),
      transliteration: form.transliteration.trim(),
      en: form.en.trim(),
      ar: form.ar.trim(),
      custom: true,
    };
    onAdd(newDua);
    onClose();
  };

  const toggleSession = (s: string) => {
    setForm((prev) => ({
      ...prev,
      sessions: prev.sessions.includes(s)
        ? prev.sessions.filter((x) => x !== s)
        : [...prev.sessions, s],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,28,26,0.56)] p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-dua-modal-title"
      data-theme={dark ? 'onyx' : 'marble'}
    >
      <div
        className="pk-frame pk-frame--raised max-h-[90vh] w-full max-w-lg overflow-y-auto text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <div className="mb-[var(--space-5)] flex items-center justify-between pb-[var(--space-3)] border-b border-vein">
          <h2 id="add-dua-modal-title" className="pk-display text-[30px] leading-[1.15] font-bold text-ink m-0">
            Add custom duʿā
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center text-frame hover:text-lapis cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        {(
          [
            { id: 'title', label: 'English title', placeholder: 'Duʿā before eating', multiline: false },
            { id: 'titleAr', label: 'Arabic title', placeholder: 'بِسْمِ اللَّهِ', multiline: false, dir: 'rtl' },
            { id: 'ar', label: 'Arabic text', placeholder: 'اللَّهُمَّ ...', multiline: true, dir: 'rtl' },
            { id: 'en', label: 'English meaning', placeholder: 'O Allah, bless us in what You have provided.', multiline: true },
            { id: 'transliteration', label: 'Transliteration', placeholder: 'Allāhumma...', multiline: true },
            { id: 'count', label: 'Count or time', placeholder: 'Once before eating', multiline: false },
          ] as const
        ).map((field) => (
          <div key={field.id} className="pk-field mb-3">
            <label htmlFor={`add-dua-${field.id}`}>{field.label}</label>
            {field.multiline ? (
              <textarea
                id={`add-dua-${field.id}`}
                rows={3}
                value={form[field.id] as string}
                onChange={(e) => setForm((p) => ({ ...p, [field.id]: e.target.value }))}
                placeholder={field.placeholder}
                dir={'dir' in field ? field.dir : undefined}
                className={`w-full resize-none border-[1.5px] border-frame bg-bg-raised px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-focus ${
                  'dir' in field && field.dir === 'rtl' ? 'pk-ar text-[22px] leading-[2]' : ''
                }`}
              />
            ) : (
              <input
                id={`add-dua-${field.id}`}
                type="text"
                value={form[field.id] as string}
                onChange={(e) => setForm((p) => ({ ...p, [field.id]: e.target.value }))}
                placeholder={field.placeholder}
                dir={'dir' in field ? field.dir : undefined}
                className={'dir' in field && field.dir === 'rtl' ? 'pk-ar text-[20px]' : ''}
              />
            )}
            {errors[field.id] && (
              <p className="text-[13px] font-semibold text-carnelian m-0">{errors[field.id]}</p>
            )}
          </div>
        ))}

        {/* Category */}
        <div className="mb-4">
          <span className="mb-1.5 block text-[14px] font-medium text-ink">
            Category
          </span>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map(({ key, label: lbl }) => {
              const active = form.category === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, category: key }))}
                  className={`min-h-[var(--tap-min)] border-[1.5px] px-3 py-2 text-[14px] font-medium cursor-pointer ${
                    active
                      ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                      : 'border-vein bg-bg-raised text-ink hover:border-frame'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sessions */}
        <div className="mb-4">
          <span className="mb-1.5 block text-[14px] font-medium text-ink">
            Sessions
          </span>
          <div className="flex flex-wrap gap-2">
            {SESSIONS.map((s) => {
              const active = form.sessions.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSession(s)}
                  className={`min-h-[var(--tap-min)] border-[1.5px] px-3.5 py-2 text-[14px] font-medium cursor-pointer ${
                    active
                      ? 'border-lapis bg-lapis-tint text-lapis font-semibold'
                      : 'border-vein bg-bg-raised text-ink hover:border-frame'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {errors.sessions && (
            <p className="mt-1 text-[13px] font-semibold text-carnelian m-0">{errors.sessions}</p>
          )}
        </div>

        {/* Priority toggle */}
        <div className="mb-6 flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.priority}
            onClick={() => setForm((p) => ({ ...p, priority: !p.priority }))}
            className={`min-h-[var(--tap-min)] border-[1.5px] px-4 py-2 text-[14px] font-medium cursor-pointer ${
              form.priority
                ? 'border-carnelian bg-bg-panel text-carnelian font-semibold'
                : 'border-vein bg-bg-raised text-ink-muted hover:border-frame'
            }`}
          >
            {form.priority ? 'Marked as priority' : 'Mark as priority'}
          </button>
        </div>

        <div className="flex gap-[var(--space-3)]">
          <button
            type="button"
            onClick={onClose}
            className="pk-btn pk-btn--outline flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="pk-btn pk-btn--primary flex-1"
          >
            Save duʿā
          </button>
        </div>
      </div>
    </div>
  );
}
