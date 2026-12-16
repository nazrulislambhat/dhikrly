'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import type { Dua, Category } from '@/types';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface AddDuaModalProps {
  dark: boolean;
  onAdd: (dua: Dua) => void;
  onClose: () => void;
}

const SESSIONS = ['Morning', 'Evening', 'After Ṣalāh', 'Anytime'];
const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'quran', label: "Qur'ān" },
  { key: 'athkar', label: 'Adhkār' },
  { key: 'dua', label: "Du'ā’" },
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

export default function AddDuaModal({ onAdd, onClose }: AddDuaModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = 'Required';
    if (!form.ar.trim()) e.ar = 'Required';
    if (!form.en.trim()) e.en = 'Required';
    if (form.sessions.length === 0) e.sessions = 'Select at least one';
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

  const inputClass =
    'w-full rounded-[14px] border border-hairline bg-page px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-cobalt';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add custom du'ā"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[22px] border border-hairline bg-tile p-6 shadow-dialog">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KhatamStar state="next" size={20} />
            <h2 className="font-display text-lg font-semibold text-ink">
              Add your own du‘ā’
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Before eating"
              className={inputClass}
            />
            {errors.title && <p className="text-xs text-garnet mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Arabic title</label>
            <input
              type="text"
              value={form.titleAr}
              onChange={(e) => setForm((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder="بسم الله"
              dir="rtl"
              className={`${inputClass} arabic-ui`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Arabic text *</label>
            <textarea
              rows={3}
              value={form.ar}
              onChange={(e) => setForm((p) => ({ ...p, ar: e.target.value }))}
              placeholder="اللَّهُمَّ ..."
              dir="rtl"
              className={`${inputClass} font-quran text-lg resize-none leading-loose`}
            />
            {errors.ar && <p className="text-xs text-garnet mt-1">{errors.ar}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Meaning *</label>
            <textarea
              rows={2}
              value={form.en}
              onChange={(e) => setForm((p) => ({ ...p, en: e.target.value }))}
              placeholder="O Allah…"
              className={`${inputClass} resize-none`}
            />
            {errors.en && <p className="text-xs text-garnet mt-1">{errors.en}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Transliteration</label>
            <input
              type="text"
              value={form.transliteration}
              onChange={(e) => setForm((p) => ({ ...p, transliteration: e.target.value }))}
              placeholder="Allāhumma…"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-2">Count or occasion</label>
            <input
              type="text"
              value={form.count}
              onChange={(e) => setForm((p) => ({ ...p, count: e.target.value }))}
              placeholder="e.g. 3× after prayer"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-2">Category</label>
            <div className="flex gap-2">
              {CATEGORIES.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, category: key }))}
                  className={`flex-1 rounded-[12px] border py-2 text-xs font-medium transition-colors cursor-pointer ${
                    form.category === key
                      ? 'border-cobalt bg-cobalt text-white'
                      : 'border-hairline bg-page text-ink-2 hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-2">When to read *</label>
            <div className="flex flex-wrap gap-2">
              {SESSIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSession(s)}
                  className={`z-chip ${form.sessions.includes(s) ? 'is-active' : ''}`}
                >
                  {s}
                </button>
              ))}
            </div>
            {errors.sessions && <p className="text-xs text-garnet mt-1">{errors.sessions}</p>}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-ink-2">Pin as priority reading</span>
            <button
              type="button"
              role="switch"
              aria-checked={form.priority}
              onClick={() => setForm((p) => ({ ...p, priority: !p.priority }))}
              className="z-tog cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="z-pill z-pill-ghost flex-1 h-10 text-xs justify-center"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="z-pill z-pill-primary flex-1 h-10 text-xs justify-center"
          >
            Save du‘ā’
          </button>
        </div>
      </div>
    </div>
  );
}
