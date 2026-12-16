'use client';

import { useEffect, useState } from 'react';
import { load, save } from '@/lib/storage';
import {
  DAILY_TODOS_STORAGE_KEY,
  type DailyTodoItem,
  type DailyTodoState,
} from '@/components/DailyTodoWidget';
import QuickAddDialog from '@/components/QuickAddDialog';
import { KhatamStar, ZelligeDiamond } from '@/components/zellige/KhatamStar';

const CATEGORY_LABELS: Record<DailyTodoItem['category'], string> = {
  salah: 'Ṣalāh',
  adhkar: 'Adhkār',
  quran: 'Qur’an',
  salawat: 'Ṣalawāt',
  charity: 'Charity',
  custom: 'Today',
};

function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ZelligeRemindersTile({ maxItems = 4 }: { maxItems?: number }) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [state, setState] = useState<DailyTodoState>(() => {
    const today = getTodayStr();
    const raw =
      typeof window !== 'undefined'
        ? load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null)
        : null;
    if (raw && raw.date === today) return raw;
    if (raw && Array.isArray(raw.items)) {
      return {
        date: today,
        items: raw.items.map((it) => ({ ...it, completed: false })),
      };
    }
    return {
      date: today,
      items: [
        {
          id: 'adhkar_morning',
          title: 'Morning Adhkār (Ḥiṣn al-Muslim)',
          category: 'adhkar',
          completed: false,
          linkHref: '/adhkar',
        },
        {
          id: 'quran_daily',
          title: 'Read daily Qur’an',
          category: 'quran',
          completed: false,
          linkHref: '/quran',
        },
        {
          id: 'salawat_daily',
          title: 'Send Ṣalawāt on the Prophet ﷺ',
          category: 'salawat',
          completed: false,
          linkHref: '/tasbeeh',
        },
      ],
    };
  });

  useEffect(() => {
    const handleUpdated = (e: Event) => {
      const detail = (e as CustomEvent<DailyTodoState>).detail;
      if (detail && Array.isArray(detail.items)) {
        setState(detail);
        return;
      }
      const raw = load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null);
      if (raw && Array.isArray(raw.items)) {
        setState(raw);
      }
    };
    window.addEventListener('dhikrly:todos-updated', handleUpdated);
    return () => window.removeEventListener('dhikrly:todos-updated', handleUpdated);
  }, []);

  const toggleItem = (id: string) => {
    const today = getTodayStr();
    const nextState: DailyTodoState = {
      date: today,
      items: state.items.map((it) =>
        it.id === id ? { ...it, completed: !it.completed } : it,
      ),
    };
    setState(nextState);
    save(DAILY_TODOS_STORAGE_KEY, nextState);
    window.dispatchEvent(new CustomEvent('dhikrly:todos-updated', { detail: nextState }));
  };

  const visibleItems = state.items.slice(0, maxItems);

  return (
    <>
      <QuickAddDialog isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />

      <section className="z-tile flex flex-col justify-between" aria-label="Reminders">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-display text-[20px] leading-[1.25] font-semibold text-ink m-0">
              Reminders
            </h3>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="z-btn z-btn--ghost !min-h-[36px] !px-2.5 text-[14px]"
            >
              + Add
            </button>
          </div>

          <div>
            {visibleItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-pressed={item.completed}
                className="z-row w-full border-x-0 border-t-0 bg-transparent text-left cursor-pointer hover:bg-bg-sunken/50 px-1 rounded-[8px]"
              >
                {item.completed ? (
                  <KhatamStar state="prayed" size={16} />
                ) : (
                  <ZelligeDiamond size={10} tone="saffron" />
                )}
                <span
                  className={`flex-1 text-[15px] truncate ${
                    item.completed ? 'line-through text-ink-subtle' : 'text-ink'
                  }`}
                >
                  {item.title}
                </span>
                <span className="text-[13px] text-ink-subtle shrink-0">
                  {CATEGORY_LABELS[item.category]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
