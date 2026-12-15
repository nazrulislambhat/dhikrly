'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AddDuaModal from '@/components/AddDuaModal';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { CUSTOM_DUAS_KEY, load, save } from '@/lib/storage';
import type { Dua } from '@/types';

const DAILY_TODOS_STORAGE_KEY = 'dhikrly_daily_todos_v1';

interface DailyTodoItem {
  id: string;
  title: string;
  category: 'salah' | 'adhkar' | 'quran' | 'salawat' | 'charity' | 'custom';
  completed: boolean;
  isCustom?: boolean;
  linkHref?: string;
}

interface DailyTodoState {
  date: string;
  items: DailyTodoItem[];
}

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface QuickAddDialogProps {
  isOpen: boolean;
  onClose: () => void;
  dark: boolean;
}

const QUICK_DESTINATIONS = [
  { href: '/salah', label: 'Record a prayer on Ṣalāh', meta: 'Prayer times' },
  { href: '/adhkar', label: 'Read morning or evening adhkār', meta: 'Adhkār' },
  { href: '/quran', label: 'Continue Qur’an reading', meta: 'Qur’an' },
  { href: '/tasbeeh', label: 'Count tasbīḥ', meta: 'Tasbīḥ' },
] as const;

export default function QuickAddDialog({ isOpen, onClose, dark }: QuickAddDialogProps) {
  const [reminderText, setReminderText] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [showAddDua, setShowAddDua] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showAddDua) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, showAddDua]);

  if (!isOpen) return null;

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reminderText.trim();
    if (!clean) {
      setError('Write a reminder before saving.');
      return;
    }

    const today = getTodayString();
    const stored = load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null);
    const baseItems: DailyTodoItem[] =
      stored && Array.isArray(stored.items)
        ? stored.date === today
          ? stored.items
          : stored.items.map((it) => ({ ...it, completed: false }))
        : [];

    const nextItem: DailyTodoItem = {
      id: `custom_${Date.now()}`,
      title: clean,
      category: 'custom',
      completed: false,
      isCustom: true,
    };

    const nextState: DailyTodoState = {
      date: today,
      items: [...baseItems, nextItem],
    };

    save(DAILY_TODOS_STORAGE_KEY, nextState);
    window.dispatchEvent(new CustomEvent('dhikrly:todos-updated', { detail: nextState }));

    setReminderText('');
    setError('');
    setSavedNotice('Added to today’s intentions.');
  };

  const handleAddCustomDua = (dua: Dua) => {
    const existing = load<Dua[]>(CUSTOM_DUAS_KEY, []);
    save(CUSTOM_DUAS_KEY, [dua, ...existing]);
    setSavedNotice(`Saved "${dua.title}" to your collection.`);
  };

  if (showAddDua) {
    return (
      <AddDuaModal
        dark={dark}
        onAdd={handleAddCustomDua}
        onClose={() => setShowAddDua(false)}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[rgba(29,28,26,0.56)] p-4 pt-14 sm:pt-20 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
    >
      <div
        className="pk-frame pk-frame--raised w-full max-w-lg text-ink"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        <div className="flex items-start justify-between gap-4 pb-[var(--space-4)] border-b border-vein">
          <div>
            <h2 id="quick-add-title" className="pk-display text-[30px] leading-[1.15] font-bold text-ink m-0">
              Quick add
            </h2>
            <p className="mt-1 text-[14px] text-ink-subtle">
              Set a reminder for today or add a custom duʿā.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add"
            className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center border border-transparent text-frame hover:border-vein cursor-pointer"
          >
            <CloseOutlineIcon />
          </button>
        </div>

        <form onSubmit={handleSaveReminder} className="mt-[var(--space-5)]">
          <div className="pk-field">
            <label htmlFor="pk-quick-add-input" className="text-ink">
              Add a reminder
            </label>
            <input
              ref={inputRef}
              id="pk-quick-add-input"
              type="text"
              value={reminderText}
              onChange={(e) => {
                setReminderText(e.target.value);
                if (error) setError('');
                if (savedNotice) setSavedNotice('');
              }}
              placeholder="Read al-Kahf every Friday after Jumuʿah"
              aria-describedby="pk-quick-add-hint"
            />
            <span id="pk-quick-add-hint" className="pk-field__hint">
              Write it in plain words. It stays on this device.
            </span>
            {error && (
              <p className="text-[13px] font-semibold text-carnelian m-0" role="alert">
                {error}
              </p>
            )}
            {savedNotice && (
              <p className="text-[13px] font-semibold text-malachite m-0" role="status">
                {savedNotice}
              </p>
            )}
          </div>

          <div className="mt-[var(--space-5)] flex flex-wrap items-center gap-[var(--space-3)]">
            <button type="submit" className="pk-btn pk-btn--primary">
              Save reminder
            </button>
            <button
              type="button"
              onClick={() => setShowAddDua(true)}
              className="pk-btn pk-btn--outline"
            >
              Add custom duʿā
            </button>
          </div>
        </form>

        <div className="mt-[var(--space-6)] pt-[var(--space-4)] border-t border-vein">
          <p className="text-[13px] font-medium text-ink-subtle mb-2">
            Or go straight to
          </p>
          <div>
            {QUICK_DESTINATIONS.map((dest, idx) => (
              <Link
                key={dest.href}
                href={dest.href}
                onClick={onClose}
                className="pk-row no-underline text-ink hover:text-lapis transition-colors min-h-[var(--tap-min)]"
              >
                <InlayFlower tone={idx % 2 === 0 ? 'lapis' : 'carnelian'} />
                <span className="pk-row__main">{dest.label}</span>
                <span className="pk-row__meta">{dest.meta}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
