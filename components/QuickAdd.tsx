'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import SanctuaryIcon, { type SanctuaryGlyph } from '@/components/SanctuaryIcon';
import {
  QUICK_ADD_EXAMPLES,
  categoryLabel,
  parseQuickAdd,
  repeatLabel,
  whenLabel,
  type ParsedReminder,
  type ReminderCategory,
  type Span,
} from '@/lib/quickAdd';
import { addReminder, createReminder } from '@/lib/reminders';

export const OPEN_QUICK_ADD_EVENT = 'dhikrly:open-quick-add';

const CATEGORY_GLYPH: Record<ReminderCategory, SanctuaryGlyph> = {
  quran: 'quran',
  tasbih: 'tasbih',
  fast: 'moon',
  dua: 'dua',
  adhkar: 'adhkar',
  salah: 'salah',
  sadaqah: 'zakat',
  other: 'check',
};

const SPAN_CLASS: Record<Span['role'], string> = {
  what: 'bg-mint shadow-[0_0_0_3px_var(--app-mint)]',
  when: 'bg-gold-soft shadow-[0_0_0_3px_var(--app-gold-soft)]',
  repeat: 'bg-gold-soft shadow-[0_0_0_3px_var(--app-gold-soft)]',
  count: 'bg-mint shadow-[0_0_0_3px_var(--app-mint)]',
};

/** The typed text split into plain and highlighted runs. */
function segments(text: string, spans: Span[]) {
  const out: { text: string; role?: Span['role'] }[] = [];
  let i = 0;
  for (const s of spans) {
    if (s.start < i) continue;
    if (s.start > i) out.push({ text: text.slice(i, s.start) });
    out.push({ text: text.slice(s.start, s.end), role: s.role });
    i = s.end;
  }
  if (i < text.length) out.push({ text: text.slice(i) });
  return out;
}

function chips(p: ParsedReminder): { glyph: SanctuaryGlyph; label: string }[] {
  const list: { glyph: SanctuaryGlyph; label: string }[] = [
    { glyph: CATEGORY_GLYPH[p.category], label: categoryLabel(p) },
    { glyph: 'sync', label: repeatLabel(p.repeat) },
  ];
  const w = whenLabel(p.when);
  if (w) list.push({ glyph: p.when?.kind === 'time' ? 'insights' : 'sunrise', label: w });
  if (p.count) list.push({ glyph: 'tasbih', label: `${p.count}×` });
  return list;
}

interface QuickAddFieldProps {
  /** Inline on Today (dropdown panel) or inside the quick-add dialog (panel below). */
  variant: 'inline' | 'dialog';
  autoFocus?: boolean;
  onAdded?: (title: string) => void;
  onCancel?: () => void;
}

export function QuickAddField({ variant, autoFocus, onAdded, onCancel }: QuickAddFieldProps) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [wide, setWide] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const parsed = useMemo(() => (text.trim() ? parseQuickAdd(text) : null), [text]);
  const open = variant === 'dialog' || (focused && (text.trim() !== '' || !added));

  // Grow the text box with its content (wraps on narrow screens).
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  useEffect(() => {
    if (autoFocus) areaRef.current?.focus();
  }, [autoFocus]);

  // The long example placeholder only fits on wider screens.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Inline panel closes when focus leaves the whole field.
  useEffect(() => {
    if (variant !== 'inline') return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [variant]);

  const submit = () => {
    if (!parsed || !text.trim()) return;
    addReminder(createReminder(text, parsed));
    setAdded(parsed.title || text.trim());
    onAdded?.(parsed.title || text.trim());
    setText('');
  };

  const textClass =
    'block w-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent py-[13px] pr-12 text-[16px] leading-[26px] font-medium';

  return (
    <div ref={rootRef} className="relative">
      <div
        className={`flex items-start gap-3 rounded-[18px] border bg-surface pl-3 transition-shadow ${
          focused || variant === 'dialog'
            ? 'border-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--app-primary)_14%,transparent)]'
            : 'border-border'
        }`}
      >
        <span className="mt-[11px] grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[10px] bg-gold text-deep" aria-hidden="true">
          <SanctuaryIcon glyph="plus" size={18} />
        </span>
        <div className="relative min-w-0 flex-1">
          {/* Highlights sit behind a transparent text box so typing behaves normally. */}
          <div aria-hidden="true" className={`${textClass} pointer-events-none absolute inset-0 text-transparent`}>
            {parsed
              ? segments(text, parsed.spans).map((s, i) =>
                  s.role ? (
                    <mark key={i} className={`rounded-md text-transparent ${SPAN_CLASS[s.role]}`}>
                      {s.text}
                    </mark>
                  ) : (
                    <span key={i}>{s.text}</span>
                  ),
                )
              : text}
            {'​'}
          </div>
          <textarea
            ref={areaRef}
            rows={1}
            value={text}
            onChange={(e) => {
              setText(e.target.value.replace(/\n/g, ' '));
              setAdded(null);
            }}
            onFocus={() => setFocused(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              } else if (e.key === 'Escape') {
                if (text) setText('');
                else {
                  setFocused(false);
                  onCancel?.();
                  areaRef.current?.blur();
                }
              }
            }}
            placeholder={variant === 'inline' && wide ? 'Add anything… “Read al-Kahf every Friday after Jumuʿah”' : 'Add anything in plain words…'}
            aria-label="Quick add a reminder in plain words"
            aria-describedby={open ? panelId : undefined}
            className={`${textClass} relative text-ink caret-primary placeholder:font-normal placeholder:text-muted focus:outline-none`}
          />
        </div>
        <kbd className="absolute right-3 top-[15px] hidden rounded-md border border-border px-1.5 text-[11px] text-muted sm:block" aria-hidden="true">
          Q
        </kbd>
      </div>

      {open ? (
        <div
          id={panelId}
          className={
            variant === 'inline'
              ? 'motion-unfold absolute inset-x-0 top-full z-30 mt-2 rounded-[18px] border border-border bg-surface p-4 shadow-xl'
              : 'mt-4'
          }
        >
          {added && !text ? (
            <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-mint px-3 py-2 text-sm font-semibold text-mint-ink">
              <SanctuaryIcon glyph="check" size={18} />
              Added “{added}” to your reminders
            </p>
          ) : null}
          {parsed ? (
            <>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Dhikrly understood</p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-live="polite">
                {chips(parsed).map((c) => (
                  <li
                    key={c.label}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-[13px] font-semibold text-ink"
                  >
                    <SanctuaryIcon glyph={c.glyph} size={15} className="text-icon" />
                    {c.label}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <p className={`text-[11px] font-bold uppercase tracking-[0.12em] text-muted ${parsed ? 'mt-4' : ''}`}>
            {parsed ? 'Also try' : 'Try'}
          </p>
          <ul className="mt-1">
            {QUICK_ADD_EXAMPLES.filter((e) => e !== text && (!parsed || parseQuickAdd(e).category !== parsed.category))
              .slice(0, parsed ? 3 : 5)
              .map((ex) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(ex);
                      setAdded(null);
                      areaRef.current?.focus();
                    }}
                    className="flex min-h-9 w-full items-center gap-2 rounded-lg px-1 text-left text-sm text-ink hover:bg-surface-hover"
                  >
                    <SanctuaryIcon glyph="plus" size={15} className="text-muted" />“{ex}”
                  </button>
                </li>
              ))}
          </ul>
          <div className="mt-3 flex justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => {
                setText('');
                setFocused(false);
                onCancel?.();
              }}
              className="inline-flex min-h-11 items-center rounded-2xl border border-border px-4 text-sm font-semibold text-ink hover:bg-surface-hover"
            >
              {variant === 'dialog' ? 'Close' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={!parsed}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover disabled:opacity-40 sm:flex-none"
            >
              Add reminder <span aria-hidden="true">↵</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Quick add from anywhere: the dock's + or the Q key. Sheet on phones, panel on desktop. */
export function QuickAddDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-start md:pt-[12vh]">
      <button type="button" aria-label="Close quick add" tabIndex={-1} onClick={onClose} className="motion-backdrop absolute inset-0 bg-deep/45 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick add"
        className="motion-sheet relative w-full max-w-2xl rounded-t-[28px] bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl md:rounded-[24px] md:p-5"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border md:hidden" aria-hidden="true" />
        <QuickAddField variant="dialog" autoFocus onCancel={onClose} />
      </div>
    </div>
  );
}
