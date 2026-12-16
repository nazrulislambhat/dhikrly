'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { load, save } from '@/lib/storage';
import {
  DAILY_TODOS_STORAGE_KEY,
  type DailyTodoItem,
  type DailyTodoState,
} from '@/components/DailyTodoWidget';
import { KhatamStar } from '@/components/zellige/KhatamStar';

interface QuickAddDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdded?: (item: DailyTodoItem) => void;
}

type CategoryOption = DailyTodoItem['category'];

const CATEGORY_CHIPS: { id: CategoryOption; label: string; href?: string }[] = [
  { id: 'quran', label: 'Qur’an', href: '/quran' },
  { id: 'salah', label: 'Ṣalāh', href: '/salah' },
  { id: 'adhkar', label: 'Adhkār', href: '/adhkar' },
  { id: 'salawat', label: 'Ṣalawāt', href: '/tasbeeh' },
  { id: 'charity', label: 'Charity' },
  { id: 'custom', label: 'Personal' },
];

function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseQuickInput(text: string): {
  category: CategoryOption;
  tags: { label: string; primary?: boolean }[];
} {
  const lower = text.toLowerCase();
  const tags: { label: string; primary?: boolean }[] = [];
  let category: CategoryOption = 'custom';

  if (/\b(kahf|mulk|yasin|yaseen|baqarah|surah|sūrah|quran|qur’an|ayat|ayah)\b/.test(lower)) {
    category = 'quran';
    if (lower.includes('kahf')) {
      tags.push({ label: 'Sūrah 18, Al-Kahf', primary: true });
    } else if (lower.includes('mulk')) {
      tags.push({ label: 'Sūrah 67, Al-Mulk', primary: true });
    } else {
      tags.push({ label: 'Qur’an reading', primary: true });
    }
  } else if (/\b(fajr|dhuhr|asr|maghrib|isha|salah|ṣalāh|tahajjud|witr|duha|qada|qaḍā)\b/.test(lower)) {
    category = 'salah';
    tags.push({ label: 'Ṣalāh practice', primary: true });
  } else if (/\b(adhkar|adhkār|dhikr|dua|duʿā|istighfar|tasbih|tasbīḥ|kursi)\b/.test(lower)) {
    category = 'adhkar';
    tags.push({ label: 'Adhkār & Duʿāʾ', primary: true });
  } else if (/\b(salawat|ṣalawāt|durood)\b/.test(lower)) {
    category = 'salawat';
    tags.push({ label: 'Ṣalawāt', primary: true });
  } else if (/\b(sadaqah|zakat|zakāt|charity)\b/.test(lower)) {
    category = 'charity';
    tags.push({ label: 'Charity', primary: true });
  }

  if (/\bevery\s+friday|friday|jumu.?ah\b/.test(lower)) {
    tags.push({ label: 'Every Friday' });
  }
  if (/\bafter\s+(fajr|dhuhr|asr|maghrib|isha|jumu.?ah)\b/.test(lower)) {
    const match = lower.match(/\bafter\s+(fajr|dhuhr|asr|maghrib|isha|jumu.?ah)\b/);
    if (match?.[1]) {
      const anchor = match[1].replace(/jumu.?ah/, 'Jumuʿah');
      const cap = anchor.charAt(0).toUpperCase() + anchor.slice(1);
      tags.push({ label: `After ${cap}` });
    }
  } else if (/\bmorning\b/.test(lower)) {
    tags.push({ label: 'Morning' });
  } else if (/\bevening\b/.test(lower)) {
    tags.push({ label: 'Evening' });
  } else if (/\btoday\b/.test(lower)) {
    tags.push({ label: 'Today' });
  }

  return { category, tags };
}

export default function QuickAddDialog({
  isOpen,
  onClose,
  onAdded,
}: QuickAddDialogProps) {
  const [title, setTitle] = useState('');
  const [manualCategory, setManualCategory] = useState<CategoryOption | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const parsed = useMemo(() => parseQuickInput(title), [title]);
  const effectiveCategory = manualCategory ?? parsed.category;

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setError('Enter a reminder, recitation, or intention to save.');
      inputRef.current?.focus();
      return;
    }

    const today = getTodayDateString();
    const existing = load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null);
    const baseItems =
      existing && existing.date === today
        ? existing.items
        : (existing?.items ?? []).map((it) => ({ ...it, completed: false }));

    const matchedCategoryMeta = CATEGORY_CHIPS.find((c) => c.id === effectiveCategory);
    const newItem: DailyTodoItem = {
      id: `custom_${Date.now()}`,
      title: clean,
      category: effectiveCategory,
      completed: false,
      isCustom: true,
      linkHref: matchedCategoryMeta?.href,
    };

    const nextState: DailyTodoState = {
      date: today,
      items: [...baseItems, newItem],
    };

    save(DAILY_TODOS_STORAGE_KEY, nextState);
    window.dispatchEvent(
      new CustomEvent('dhikrly:todos-updated', { detail: nextState }),
    );

    onAdded?.(newItem);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[var(--cobalt-deep)]/40 md:p-[var(--space-6)]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-heading"
    >
      <div
        className="w-full md:max-w-lg rounded-t-[28px] md:rounded-[22px] border border-line bg-bg-tile p-[var(--space-6)] text-ink"
        style={{ boxShadow: 'var(--shadow-dialog)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on phone sheet */}
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-pill bg-line-strong md:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <KhatamStar state="next" size={26} />
            <div>
              <h2
                id="quick-add-heading"
                className="font-display text-[24px] leading-[1.2] font-semibold text-ink m-0"
              >
                Quick add
              </h2>
              <p className="text-[13px] text-ink-subtle m-0">
                Add a daily reminder or worship note to Today
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] text-ink-muted hover:bg-bg-sunken hover:text-ink border-0 bg-transparent cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="z-field">
            <label htmlFor="quick-add-input" className="z-label">
              What would you like to remember?
            </label>
            <input
              id="quick-add-input"
              ref={inputRef}
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Read al-Kahf every Friday after Jumuʿah"
              aria-invalid={Boolean(error)}
            />
            {error && (
              <p className="text-[13px] font-medium text-garnet m-0">{error}</p>
            )}
          </div>

          {/* Live understood tags + category chips */}
          <div className="space-y-2.5">
            {parsed.tags.length > 0 ? (
              <div className="space-y-2">
                <span className="z-label block">Dhikrly understood</span>
                <div className="flex flex-wrap gap-2">
                  {parsed.tags.map((tag) => (
                    <span
                      key={tag.label}
                      className="z-chip"
                      aria-pressed={tag.primary ? 'true' : 'false'}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="z-label block">Category</span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {CATEGORY_CHIPS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={effectiveCategory === cat.id}
                      onClick={() => setManualCategory(cat.id)}
                      className="z-chip shrink-0 cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row-reverse items-center gap-3 pt-1">
            <button type="submit" className="z-btn z-btn--primary w-full sm:w-auto sm:flex-1">
              Add reminder
            </button>
            <button
              type="button"
              onClick={onClose}
              className="z-btn z-btn--ghost w-full sm:w-auto"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
