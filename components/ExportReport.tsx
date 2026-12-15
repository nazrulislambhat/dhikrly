'use client';

import { useState } from 'react';
import { CloseOutlineIcon } from '@/components/parchinkari/Icons';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, STORAGE_KEY, STREAK_KEY } from '@/lib/storage';
import { getTodayKey, formatDateLabel } from '@/lib/dates';
import type { Dua, Streak } from '@/types';

interface ExportReportProps {
  dark: boolean;
  duas: Dua[];
  onClose: () => void;
}

type ReportRange = 'weekly' | 'monthly';

export default function ExportReport({ duas, onClose }: ExportReportProps) {
  const [range, setRange] = useState<ReportRange>('weekly');
  const [generating, setGenerating] = useState(false);

  const generateReport = () => {
    setGenerating(true);
    setTimeout(() => {
      const days = range === 'weekly' ? 7 : 30;
      const allData = load<Record<string, Record<string, boolean>>>(STORAGE_KEY, {});
      const streak = load<Streak>(STREAK_KEY, { current: 0, best: 0, lastComplete: '' });
      const today = getTodayKey();
      const total = duas.length;

      // Build day-by-day data
      const dayRows: { key: string; label: string; cnt: number; pct: number }[] = [];
      let totalCompleted = 0;
      let perfectDays = 0;

      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86_400_000);
        const key = d.toISOString().slice(0, 10);
        const dayData = allData[key] ?? {};
        const cnt = Object.values(dayData).filter(Boolean).length;
        const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
        totalCompleted += cnt;
        if (pct === 100) perfectDays++;
        dayRows.push({ key, label: formatDateLabel(key), cnt, pct });
      }

      // Per-dua completion rates
      const duaStats = duas.map((d) => {
        let completedDays = 0;
        dayRows.forEach(({ key }) => {
          if (allData[key]?.[d.id]) completedDays++;
        });
        return { ...d, completedDays, rate: Math.round((completedDays / days) * 100) };
      });
      duaStats.sort((a, b) => b.rate - a.rate);

      const avgPct =
        dayRows.length > 0
          ? Math.round(dayRows.reduce((s, r) => s + r.pct, 0) / dayRows.length)
          : 0;

      // Build bar SVG
      const barWidth = 600 / days;
      const bars = dayRows
        .map(
          (r, i) =>
            `<rect x="${i * barWidth + 2}" y="${80 - r.pct * 0.8}" width="${barWidth - 4}" height="${r.pct * 0.8}" fill="${r.pct === 100 ? '#0F766E' : r.pct > 0 ? '#D99A1E' : '#EAE2D0'}" rx="2"/>`
        )
        .join('');

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Adhkār Report – ${range === 'weekly' ? 'Weekly' : 'Monthly'}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;1,400&family=Noto+Naskh+Arabic&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Crimson Pro', Georgia, serif; color: #0F1C19; background: #FBF8F1; padding: 40px; max-width: 680px; margin: 0 auto; }
  h1 { font-size: 28px; font-weight: 600; color: #0F766E; margin-bottom: 4px; }
  .subtitle { font-size: 13px; color: #4B5F5B; margin-bottom: 32px; }
  .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 32px; }
  .stat { background: #FFFFFF; border: 1px solid #EAE2D0; border-radius: 12px; padding: 14px 12px; text-align: center; }
  .stat-val { font-size: 26px; font-weight: 300; color: #0F766E; line-height: 1; }
  .stat-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.12em; color: #6B7B77; margin-top: 4px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #6B7B77; margin-bottom: 10px; }
  .chart-wrap { background: #FFFFFF; border: 1px solid #EAE2D0; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
  svg { display: block; width: 100%; height: 80px; }
  table { width: 100%; border-collapse: collapse; background: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #EAE2D0; margin-bottom: 24px; }
  th { background: #ECF9F6; text-align: left; padding: 10px 14px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #0F766E; font-weight: 600; }
  td { padding: 9px 14px; font-size: 13px; border-bottom: 1px solid #EAE2D0; color: #0F1C19; }
  tr:last-child td { border-bottom: none; }
  .badge { display: inline-block; border-radius: 999px; padding: 2px 8px; font-size: 10px; font-weight: 600; }
  .badge-green { background: #ECF9F6; color: #0F766E; }
  .badge-amber { background: #FFF8E1; color: #B27613; }
  .badge-gray { background: #F7F2E8; color: #6B7B77; }
  .bar-pct { display: inline-block; width: 48px; height: 6px; border-radius: 3px; background: #EAE2D0; vertical-align: middle; margin-right: 6px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 3px; background: #0F766E; }
  .arabic { font-family: 'Noto Naskh Arabic', serif; direction: rtl; font-size: 15px; color: #0F766E; }
  footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #EAE2D0; font-size: 10px; color: #6B7B77; text-align: center; }
  @media print { body { padding: 20px; } button { display: none; } }
</style>
</head>
<body>
<h1>Daily Adhkār Report</h1>
<p class="subtitle">${range === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'} · Generated ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>

<div class="stats-grid">
  <div class="stat"><div class="stat-val">${avgPct}%</div><div class="stat-label">Avg Daily</div></div>
  <div class="stat"><div class="stat-val">${perfectDays}</div><div class="stat-label">Perfect Days</div></div>
  <div class="stat"><div class="stat-val">${streak.current}d</div><div class="stat-label">Current Streak</div></div>
  <div class="stat"><div class="stat-val">${streak.best}d</div><div class="stat-label">Best Streak</div></div>
</div>

<p class="section-title">Daily Completion</p>
<div class="chart-wrap">
  <svg viewBox="0 0 600 80" preserveAspectRatio="none">${bars}</svg>
</div>

<p class="section-title">Day-by-Day Breakdown</p>
<table>
  <thead><tr><th>Date</th><th>Completed</th><th>Progress</th><th>Status</th></tr></thead>
  <tbody>
  ${dayRows
    .map(
      (r) => `<tr>
    <td>${r.label}</td>
    <td>${r.cnt} / ${total}</td>
    <td>
      <span class="bar-pct"><span class="bar-fill" style="width:${r.pct}%;background:${r.pct === 100 ? '#0F766E' : '#D99A1E'}"></span></span>
      ${r.pct}%
    </td>
    <td>
      <span class="badge ${r.pct === 100 ? 'badge-green' : r.pct > 0 ? 'badge-amber' : 'badge-gray'}">
        ${r.pct === 100 ? '✓ Complete' : r.pct > 0 ? 'Partial' : 'Missed'}
      </span>
    </td>
  </tr>`
    )
    .join('')}
  </tbody>
</table>

<p class="section-title">Du'ā Completion Rates</p>
<table>
  <thead><tr><th>Du'ā</th><th>Arabic</th><th>Days</th><th>Rate</th></tr></thead>
  <tbody>
  ${duaStats
    .map(
      (d) => `<tr>
    <td>${d.title}</td>
    <td class="arabic">${d.titleAr}</td>
    <td>${d.completedDays} / ${days}</td>
    <td>
      <span class="bar-pct"><span class="bar-fill" style="width:${d.rate}%;background:${d.rate === 100 ? '#0F766E' : '#D99A1E'}"></span></span>
      ${d.rate}%
    </td>
  </tr>`
    )
    .join('')}
  </tbody>
</table>

<footer>
  <p style="font-family:'Noto Naskh Arabic',serif;font-size:16px;color:#0F766E;direction:rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
  <p style="margin-top:6px">Progress saved locally · Adhkār Tracker</p>
</footer>

<script>window.onload = () => window.print();</script>
</body>
</html>`;

      const w = window.open('', '_blank');
      if (w) {
        w.document.write(html);
        w.document.close();
      }
      setGenerating(false);
      onClose();
    }, 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-report-title"
        className="pk-frame pk-frame--raised w-full max-w-sm bg-bg-raised p-6 text-ink shadow-overlay"
      >
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <InlayFlower size={20} stroke="var(--lapis)" center="var(--jasper)" />
            <h2
              id="export-report-title"
              className="font-display text-lg font-medium text-ink"
            >
              Export Progress Report
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="grid h-11 w-11 shrink-0 place-items-center border border-line text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
          >
            <CloseOutlineIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-ink-3">
          Generate a printable PDF report with your completion stats, day-by-day
          breakdown, and per-du’ā rates.
        </p>

        <div className="mb-6 grid grid-cols-2 gap-2">
          {(['weekly', 'monthly'] as ReportRange[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`min-h-[44px] border px-3 py-3 text-center text-xs font-medium transition-colors ${
                range === r
                  ? 'border-lapis bg-lapis-wash text-lapis'
                  : 'border-line bg-bg text-ink-2 hover:border-line-strong hover:text-ink'
              }`}
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
                {r === 'weekly' ? '7 Days' : '30 Days'}
              </div>
              <div className="mt-1 font-medium">
                {r === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'}
              </div>
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="pk-btn min-h-[44px] flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={generateReport}
            disabled={generating}
            className="pk-btn pk-btn--primary min-h-[44px] flex-1 disabled:cursor-wait disabled:opacity-70"
          >
            {generating ? 'Generating…' : 'Export PDF'}
          </button>
        </div>

        <p className="mt-3 text-[11px] text-ink-3">
          Opens in a new tab. Use your browser’s Save as PDF option.
        </p>
      </div>
    </div>
  );
}
