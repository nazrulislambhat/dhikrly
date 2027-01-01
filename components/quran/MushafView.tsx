"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/ui/Sheet";
import {
  arabicNumber,
  clampPage,
  loadMushafPage,
  MUSHAF_PAGES,
  spreadFor,
  surahArabicName,
  surahEnglishName,
  type MushafPage,
  type MushafVerse,
} from "@/lib/mushaf";

interface MushafViewProps {
  page: number;
  onPageChange: (page: number) => void;
  translation: string;
  translationName?: string;
  reciter: string;
  /** "surah:ayah" of the verse being recited. */
  activeKey?: string;
  onPlay: (verse: MushafVerse, pageVerses: MushafVerse[]) => void;
  isBookmarked: (surah: number, ayah: number) => boolean;
  onToggleBookmark: (surah: number, ayah: number) => void;
  /** Called with each page's verses once loaded, so playback can follow along. */
  onVersesLoaded?: (page: number, verses: MushafVerse[]) => void;
  /** Index of the word being recited in the active verse, or null. */
  activeWordIndex?: number | null;
  /** The active verse's words, so the word being recited can be marked. */
  wordsFor?: (surah: number, ayah: number) => string[] | undefined;
  /** Each verse's translation under it. Off keeps the page Arabic only. */
  showTranslation?: boolean;
  showTransliteration?: boolean;
  /** Size of that text, in px. */
  noteSize?: number;
}

const WIDE = "(min-width: 900px)";

function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return wide;
}

function usePage(page: number | null, translation: string, reciter: string) {
  const [state, setState] = useState<{
    key: string;
    data?: MushafPage;
    error?: string;
  }>({ key: "" });
  const key = page ? `${page}|${translation}|${reciter}` : "";
  useEffect(() => {
    if (!page) return;
    const controller = new AbortController();
    loadMushafPage(page, { translation, reciter, signal: controller.signal })
      .then((data) => setState({ key, data }))
      .catch((err: Error) => {
        if (err.name !== "AbortError")
          setState({ key, error: err.message || "Could not load this page." });
      });
    return () => controller.abort();
  }, [key, page, translation, reciter]);
  return state.key === key ? state : { key, data: undefined, error: undefined };
}

function PageCard({
  page,
  data,
  error,
  activeKey,
  selectedKey,
  onSelect,
  activeWordIndex,
  wordsFor,
  showTranslation,
  showTransliteration,
  noteSize,
}: {
  page: number;
  data?: MushafPage;
  error?: string;
  activeKey?: string;
  selectedKey?: string;
  onSelect: (verse: MushafVerse) => void;
  activeWordIndex?: number | null;
  wordsFor?: (surah: number, ayah: number) => string[] | undefined;
  showTranslation: boolean;
  showTransliteration: boolean;
  noteSize: number;
}) {
  const first = data?.verses[0];
  // Lines of the page grouped so a surah that starts here gets its title band and basmala.
  const groups: { surah: number; starts: boolean; verses: MushafVerse[] }[] =
    [];
  for (const v of data?.verses ?? []) {
    const last = groups[groups.length - 1];
    if (last && last.surah === v.surah) last.verses.push(v);
    else groups.push({ surah: v.surah, starts: v.ayah === 1, verses: [v] });
  }
  const shortPage = page <= 2;
  const notes = showTranslation || showTransliteration;

  const verseSpan = (v: MushafVerse) => {
    const key = `${v.surah}:${v.ayah}`;
    const on =
      key === selectedKey ||
      (key === activeKey &&
        !(activeWordIndex != null && wordsFor?.(v.surah, v.ayah)));
    return (
      <span key={key}>
        <span
          role="button"
          tabIndex={0}
          data-ayah-key={key}
          aria-label={`${surahEnglishName(v.surah)} ${key}`}
          onClick={() => onSelect(v)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(v);
            }
          }}
          className={`cursor-pointer rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-tint ${
            on
              ? "bg-tint-soft [box-shadow:0_0_0_3px_var(--tint-soft)]"
              : "hover:bg-fill"
          }`}
        >
          {(() => {
            const words =
              key === activeKey && activeWordIndex != null
                ? wordsFor?.(v.surah, v.ayah)
                : undefined;
            if (!words) return v.arabic;
            return words.map((w, i) => (
              <span
                key={i}
                className={
                  i === activeWordIndex
                    ? "rounded-[6px] bg-tint-soft text-tint"
                    : undefined
                }
              >
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            ));
          })()}{" "}
          <span
            aria-hidden="true"
            className="inline-grid h-[1.15em] w-[1.15em] place-items-center rounded-full border-[1.5px] border-tint align-middle text-[0.55em] leading-none text-tint"
          >
            {arabicNumber(v.ayah)}
          </span>
        </span>{" "}
      </span>
    );
  };

  return (
    <article
      dir="rtl"
      lang="ar"
      aria-label={`Page ${page}`}
      className="flex min-h-[70dvh] min-w-0 flex-1 flex-col gap-3 rounded-[var(--radius-card)] bg-alt px-5 pb-4 pt-4 sm:px-7 min-[900px]:min-h-[78dvh]"
    >
      <div className="flex justify-between border-b border-line pb-2 font-quran text-[15px] text-ink-3">
        <span>{first ? `سورة ${surahArabicName(first.surah)}` : "\u00a0"}</span>
        <span>{data ? `الجزء ${arabicNumber(data.juz)}` : ""}</span>
      </div>

      {!data && !error && (
        <div
          className="flex flex-1 flex-col justify-center gap-4"
          aria-busy="true"
        >
          {Array.from({ length: 9 }, (_, i) => (
            <div
              key={i}
              className="h-5 rounded-full bg-fill"
              style={{
                width: `${70 + ((i * 37) % 30)}%`,
                marginInline: "auto",
              }}
            />
          ))}
        </div>
      )}

      {error && (
        <p
          dir="ltr"
          lang="en"
          className="flex flex-1 items-center justify-center text-center font-sans text-[15px] text-ink-2"
        >
          {error}
        </p>
      )}

      {data && (
        <div
          className={`flex flex-1 flex-col gap-2 ${shortPage ? "justify-center" : "justify-between"}`}
        >
          {groups.map((g) => (
            <div
              key={`${g.surah}-${g.verses[0].ayah}`}
              className="flex flex-col gap-2"
            >
              {g.starts && (
                <>
                  <h2 className="rounded-[12px] border border-tint px-3 py-1.5 text-center font-quran text-[22px] font-bold text-tint">
                    سُورَةُ {surahArabicName(g.surah)}
                  </h2>
                  {g.surah !== 1 && g.surah !== 9 && (
                    <p className="text-center font-quran text-[22px] text-ink">
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </p>
                  )}
                </>
              )}
              {notes ? (
                g.verses.map((v) => (
                  <div
                    key={`${v.surah}:${v.ayah}`}
                    className="border-b border-line pb-2.5 last:border-b-0"
                  >
                    <p className="m-0 text-justify font-quran text-[21px] leading-[2] text-ink [text-align-last:right] sm:text-[23px]">
                      {verseSpan(v)}
                    </p>
                    {showTransliteration && v.transliteration && (
                      <p
                        dir="ltr"
                        lang="en"
                        className="mt-1 font-sans italic leading-snug text-ink-2"
                        style={{ fontSize: noteSize }}
                      >
                        {v.transliteration}
                      </p>
                    )}
                    {showTranslation && v.translation && (
                      <p
                        dir="ltr"
                        lang="en"
                        className="mt-1 font-sans leading-snug text-ink-2"
                        style={{ fontSize: noteSize }}
                      >
                        <span className="font-semibold text-tint">
                          {v.ayah}
                        </span>
                        {"\u00a0 "}
                        {v.translation}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p
                  className={`m-0 font-quran text-ink [text-align-last:center] ${
                    shortPage
                      ? "text-center text-[26px] leading-[2.2]"
                      : "text-justify text-[21px] leading-[2.05] sm:text-[23px]"
                  }`}
                >
                  {g.verses.map((v) => verseSpan(v))}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div
        dir="ltr"
        className="text-center font-sans text-[13px] font-semibold text-ink-3"
      >
        {page}
      </div>
    </article>
  );
}

export default function MushafView({
  page,
  onPageChange,
  translation,
  translationName,
  reciter,
  activeKey,
  onPlay,
  isBookmarked,
  onToggleBookmark,
  onVersesLoaded,
  activeWordIndex,
  wordsFor,
  showTranslation = false,
  showTransliteration = false,
  noteSize = 14,
}: MushafViewProps) {
  const wide = useWide();
  const [right, left] = spreadFor(page);
  const shown: [number, number | null] = wide
    ? [right, left]
    : [clampPage(page), null];
  const first = usePage(shown[0], translation, reciter);
  const second = usePage(shown[1], translation, reciter);
  const step = wide ? 2 : 1;
  const [selected, setSelected] = useState<MushafVerse | null>(null);
  const [copied, setCopied] = useState(false);
  const current = wide ? right : clampPage(page);
  const [draft, setDraft] = useState<{ at: number; value: string } | null>(
    null,
  );
  const jump = draft?.at === current ? draft.value : String(current);
  const setJump = (value: string) => setDraft({ at: current, value });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const lastShown = useRef(current);

  // A new page starts at its top, like turning a page.
  useEffect(() => {
    if (lastShown.current === current) return;
    lastShown.current = current;
    const el = sectionRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      el.scrollIntoView({
        block: "start",
        behavior: reduce ? "auto" : "smooth",
      });
    }
  }, [current]);

  useEffect(() => {
    if (first.data) onVersesLoaded?.(first.data.page, first.data.verses);
  }, [first.data, onVersesLoaded]);
  useEffect(() => {
    if (second.data) onVersesLoaded?.(second.data.page, second.data.verses);
  }, [second.data, onVersesLoaded]);

  // Fetch the next pages ahead of time so turning the page is instant.
  useEffect(() => {
    const next = (wide ? right : page) + step;
    for (let p = next; p < next + step && p <= MUSHAF_PAGES; p++) {
      void loadMushafPage(p, { translation, reciter }).catch(() => {});
    }
  }, [page, right, step, wide, translation, reciter]);

  const go = useCallback(
    (delta: number) => {
      const base = wide ? right : page;
      const target = clampPage(base + delta * step);
      if (target !== base) onPageChange(target);
    },
    [onPageChange, page, right, step, wide],
  );

  // In a muṣḥaf the next page is to the left.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.key === "ArrowLeft") go(1);
      if (e.key === "ArrowRight") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const pageVerses = [
    ...(first.data?.verses ?? []),
    ...(second.data?.verses ?? []),
  ];
  const selectedKey = selected
    ? `${selected.surah}:${selected.ayah}`
    : undefined;
  const label =
    wide && left
      ? `Pages ${right} and ${left} of ${MUSHAF_PAGES}`
      : `Page ${page} of ${MUSHAF_PAGES}`;

  const copy = async () => {
    if (!selected) return;
    const text = `${selected.arabic}\n\n${selected.translation}\n\n${surahEnglishName(selected.surah)} ${selected.surah}:${selected.ayah}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard refused: nothing to undo */
    }
  };

  const share = async () => {
    if (!selected) return;
    const text = `${selected.arabic}\n\n${selected.translation}\n\n${surahEnglishName(selected.surah)} ${selected.surah}:${selected.ayah}`;
    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
    } else {
      await copy();
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Muṣḥaf"
      className="scroll-mt-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-ink-2" aria-live="polite">
          {label}
        </p>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = clampPage(Number(jump));
            setJump(String(n));
            onPageChange(n);
          }}
        >
          <label htmlFor="mushaf-page" className="text-[14px] text-ink-2">
            Go to page
          </label>
          <input
            id="mushaf-page"
            inputMode="numeric"
            value={jump}
            onChange={(e) =>
              setJump(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))
            }
            className="h-11 w-[4.5rem] rounded-[var(--radius-button)] border border-line bg-bg px-3 text-[15px] font-semibold text-ink"
          />
          <Button variant="soft" type="submit" className="px-4">
            Go
          </Button>
        </form>
      </div>

      <div
        dir="rtl"
        className="flex gap-4 min-[900px]:gap-5"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
            go(dx > 0 ? 1 : -1);
        }}
      >
        <PageCard
          page={shown[0]}
          data={first.data}
          error={first.error}
          activeKey={activeKey}
          selectedKey={selectedKey}
          onSelect={setSelected}
          activeWordIndex={activeWordIndex}
          wordsFor={wordsFor}
          showTranslation={showTranslation}
          showTransliteration={showTransliteration}
          noteSize={noteSize}
        />
        {shown[1] && (
          <PageCard
            page={shown[1]}
            data={second.data}
            error={second.error}
            activeKey={activeKey}
            selectedKey={selectedKey}
            onSelect={setSelected}
            activeWordIndex={activeWordIndex}
            wordsFor={wordsFor}
            showTranslation={showTranslation}
            showTransliteration={showTransliteration}
            noteSize={noteSize}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pb-2">
        <Button
          variant="quiet"
          onClick={() => go(1)}
          disabled={(wide ? (left ?? right) : page) >= MUSHAF_PAGES}
        >
          {wide ? "Next pages" : "Next page"}
        </Button>
        <p className="hidden text-[13px] text-ink-3 min-[900px]:block">
          The arrow keys turn the page
        </p>
        <Button
          variant="quiet"
          onClick={() => go(-1)}
          disabled={(wide ? right : page) <= 1}
        >
          {wide ? "Previous pages" : "Previous page"}
        </Button>
      </div>

      <Sheet
        open={!!selected}
        onClose={() => setSelected(null)}
        label={selected ? `Verse ${selectedKey}` : "Verse"}
      >
        {selected && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[17px] font-bold text-ink">
                {surahEnglishName(selected.surah)} {selectedKey}
              </h2>
              <p
                dir="rtl"
                lang="ar"
                className="mt-3 font-quran text-[22px] leading-[2] text-ink"
              >
                {selected.arabic}
              </p>
              {selected.translation && (
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                  {selected.translation}
                </p>
              )}
              {translationName && (
                <p className="mt-1 text-[12px] text-ink-3">{translationName}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Button
                disabled={!selected.audio}
                onClick={() => {
                  onPlay(selected, pageVerses);
                  setSelected(null);
                }}
              >
                Play
              </Button>
              <Button
                variant="soft"
                onClick={() => onToggleBookmark(selected.surah, selected.ayah)}
              >
                {isBookmarked(selected.surah, selected.ayah) ? "Saved" : "Save"}
              </Button>
              <Button variant="soft" onClick={() => void copy()}>
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button variant="soft" onClick={() => void share()}>
                Share
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </section>
  );
}
