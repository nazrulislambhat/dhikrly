'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { load, save } from '@/lib/storage';
import { KhatamStar, ZelligeDiamond } from '@/components/zellige/KhatamStar';

export interface DailyTodoItem {
  id: string;
  title: string;
  category: 'salah' | 'adhkar' | 'quran' | 'salawat' | 'charity' | 'custom';
  completed: boolean;
  isCustom?: boolean;
  linkHref?: string;
}

export interface DailyTodoState {
  date: string;
  items: DailyTodoItem[];
}

export const DAILY_TODOS_STORAGE_KEY = 'dhikrly_daily_todos_v1';

const DEFAULT_ITEMS: DailyTodoItem[] = [
  {
    id: 'salah_5',
    title: 'Pray 5 daily prayers on time',
    category: 'salah',
    completed: false,
    linkHref: '/salah',
  },
  {
    id: 'adhkar_morning',
    title: 'Morning Adhkār (Ḥiṣn al-Muslim)',
    category: 'adhkar',
    completed: false,
    linkHref: '/adhkar',
  },
  {
    id: 'adhkar_evening',
    title: 'Evening Adhkār (Ḥiṣn al-Muslim)',
    category: 'adhkar',
    completed: false,
    linkHref: '/adhkar',
  },
  {
    id: 'quran_daily',
    title: 'Read daily Qur’ān (1 Ruku / 20 Ayahs)',
    category: 'quran',
    completed: false,
    linkHref: '/quran',
  },
  {
    id: 'salawat_daily',
    title: 'Send 100 Salawāt upon the Prophet ﷺ',
    category: 'salawat',
    completed: false,
    linkHref: '/tasbeeh',
  },
  {
    id: 'sadaqah_daily',
    title: 'Give Sadaqah or share kindness',
    category: 'charity',
    completed: false,
  },
];

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DailyTodoWidget() {
  const { user } = useAuth();
  const today = useMemo(() => getTodayString(), []);

  const [todoState, setTodoState] = useState<DailyTodoState>(() => {
    const raw = load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null);
    if (!raw) {
      return { date: today, items: DEFAULT_ITEMS };
    }
    // If stored date is from a previous day, reset completion status while keeping custom tasks
    if (raw.date !== today) {
      return {
        date: today,
        items: raw.items.map((it) => ({ ...it, completed: false })),
      };
    }
    return raw;
  });

  const [newCustomTitle, setNewCustomTitle] = useState('');
  const [showAddInput, setShowAddInput] = useState(false);

  // Push updates to cloud user_metadata asynchronously when signed in
  const syncToCloud = useCallback(
    async (stateToSync: DailyTodoState) => {
      save(DAILY_TODOS_STORAGE_KEY, stateToSync);
      if (!user) return;

      try {
        await supabase.auth.updateUser({
          data: {
            daily_todos: stateToSync,
            daily_todos_updated_at: new Date().toISOString(),
          },
        });
      } catch (err) {
        console.warn('Could not sync daily todos to account:', err);
      }
    },
    [user],
  );

  // Sync when updated from another component or tab
  useEffect(() => {
    const handleTodosUpdated = (e: Event) => {
      const detail = (e as CustomEvent<DailyTodoState>).detail;
      if (detail && Array.isArray(detail.items)) {
        setTodoState(detail);
        return;
      }
      const raw = load<DailyTodoState | null>(DAILY_TODOS_STORAGE_KEY, null);
      if (raw && Array.isArray(raw.items)) {
        setTodoState(raw);
      }
    };
    window.addEventListener('dhikrly:todos-updated', handleTodosUpdated);
    return () => window.removeEventListener('dhikrly:todos-updated', handleTodosUpdated);
  }, []);

  // Sync on initial sign-in / user change
  useEffect(() => {
    if (!user?.user_metadata?.daily_todos) return;
    const remote = user.user_metadata.daily_todos as DailyTodoState;

    if (remote && Array.isArray(remote.items)) {
      queueMicrotask(() => {
        setTodoState((prev) => {
          // If remote is today, merge completions and custom items
          if (remote.date === today) {
            const itemMap = new Map<string, DailyTodoItem>();
            for (const it of prev.items) itemMap.set(it.id, it);
            for (const rIt of remote.items) {
              const local = itemMap.get(rIt.id);
              if (local) {
                itemMap.set(rIt.id, {
                  ...local,
                  completed: local.completed || rIt.completed,
                });
              } else {
                itemMap.set(rIt.id, rIt);
              }
            }
            const mergedState: DailyTodoState = {
              date: today,
              items: Array.from(itemMap.values()),
            };
            save(DAILY_TODOS_STORAGE_KEY, mergedState);
            return mergedState;
          }
          return prev;
        });
      });
    }
  }, [user, today]);

  const toggleItem = (id: string) => {
    setTodoState((prev) => {
      const updatedItems = prev.items.map((it) =>
        it.id === id ? { ...it, completed: !it.completed } : it,
      );
      const nextState = { ...prev, items: updatedItems };
      void syncToCloud(nextState);
      return nextState;
    });
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCustomTitle.trim();
    if (!clean) return;

    const newItem: DailyTodoItem = {
      id: `custom_${Date.now()}`,
      title: clean,
      category: 'custom',
      completed: false,
      isCustom: true,
    };

    setTodoState((prev) => {
      const nextState = { ...prev, items: [...prev.items, newItem] };
      void syncToCloud(nextState);
      return nextState;
    });

    setNewCustomTitle('');
    setShowAddInput(false);
  };

  const deleteCustomItem = (id: string) => {
    setTodoState((prev) => {
      const nextState = {
        ...prev,
        items: prev.items.filter((it) => it.id !== id),
      };
      void syncToCloud(nextState);
      return nextState;
    });
  };

  const resetAllToday = () => {
    if (!window.confirm('Reset all daily tasks for today?')) return;
    setTodoState((prev) => {
      const nextState = {
        ...prev,
        items: prev.items.map((it) => ({ ...it, completed: false })),
      };
      void syncToCloud(nextState);
      return nextState;
    });
  };

  const completedCount = todoState.items.filter((it) => it.completed).length;
  const totalCount = todoState.items.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allCompleted = totalCount > 0 && completedCount === totalCount;

  return (
    <div className="z-tile">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
        <div className="flex items-center gap-3">
          <KhatamStar state={allCompleted ? 'qibla' : 'next'} size={24} />
          <div>
            <h2 className="font-display text-[20px] leading-[1.25] font-semibold text-ink m-0">
              Reminders &amp; goals
            </h2>
            <div className="flex items-center gap-1.5 text-[13px] text-ink-subtle">
              <span suppressHydrationWarning>{user ? 'Synced with account' : 'Saved on device'}</span>
              <span>·</span>
              <span suppressHydrationWarning>{today}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={resetAllToday}
          title="Reset today's checks"
          aria-label="Reset today's checks"
          className="grid min-h-[var(--tap-min)] min-w-[var(--tap-min)] place-items-center rounded-[14px] border border-line text-ink-subtle hover:text-ink hover:border-line-strong bg-transparent cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="my-4 space-y-1.5">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-ink-subtle">
            Today&apos;s progress
          </span>
          <span suppressHydrationWarning className="font-display font-semibold text-cobalt z-num">
            {completedCount} of {totalCount} ({progressPct}%)
          </span>
        </div>
        <div className="z-bar">
          <i suppressHydrationWarning style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* All Done Calm Notice */}
      {allCompleted && (
        <div className="mb-3 flex items-center gap-2.5 rounded-[14px] bg-bg-sunken px-3.5 py-2.5 text-[14px] font-medium text-[var(--mint-ink)]">
          <KhatamStar state="qibla" size={18} />
          <span>All daily goals completed today.</span>
        </div>
      )}

      {/* Checklist Items */}
      <ul className="m-0 p-0 list-none">
        {todoState.items.map((item) => {
          return (
            <li key={item.id} className="z-row group">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-pressed={item.completed}
                className="flex items-center gap-3 flex-1 text-left min-w-0 border-0 bg-transparent p-0 cursor-pointer"
              >
                {item.completed ? (
                  <KhatamStar state="prayed" size={18} />
                ) : (
                  <ZelligeDiamond size={10} tone="saffron" />
                )}
                <span
                  className={`truncate text-[15px] ${
                    item.completed
                      ? 'line-through text-ink-subtle'
                      : 'text-ink'
                  }`}
                >
                  {item.title}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {item.linkHref && !item.completed && (
                  <Link
                    href={item.linkHref}
                    className="text-[13px] text-cobalt font-medium hover:underline no-underline"
                  >
                    Open
                  </Link>
                )}

                {item.isCustom && (
                  <button
                    type="button"
                    onClick={() => deleteCustomItem(item.id)}
                    aria-label="Delete custom task"
                    className="p-1.5 text-ink-subtle hover:text-garnet border-0 bg-transparent cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Add Custom Task Form / Button */}
      <div className="mt-3 pt-3 border-t border-line">
        {showAddInput ? (
          <form onSubmit={addCustomItem} className="flex items-center gap-2">
            <input
              type="text"
              autoFocus
              value={newCustomTitle}
              onChange={(e) => setNewCustomTitle(e.target.value)}
              placeholder="e.g. 2 Rakahs Tahajjud, Surah Al-Mulk"
              className="flex-1 h-11 rounded-[10px] border border-line-strong bg-bg-tile px-3 text-[14px] text-ink outline-none"
            />
            <button type="submit" className="z-btn z-btn--primary !min-h-[44px] !px-4">
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddInput(false);
                setNewCustomTitle('');
              }}
              className="z-btn z-btn--ghost !min-h-[44px] !px-3"
            >
              ✕
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowAddInput(true)}
            className="flex items-center gap-1.5 w-full justify-center rounded-xl py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom Daily Goal</span>
          </button>
        )}
      </div>
    </div>
  );
}
