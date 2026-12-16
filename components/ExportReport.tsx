'use client';

import { useState } from 'react';
import { load, STORAGE_KEY, STREAK_KEY } from '@/lib/storage';
import { getTodayKey, formatDateLabel } from '@/lib/dates';
import type { Dua, Streak } from '@/types';

interface ExportReportProps {
  dark: boolean;
  duas: Dua[];
  onClose: () => void;
}

type ReportRange = 'weekly' | 'monthly';

export default function ExportReport({ dark: _dark, duas, onClose }: ExportReportProps) {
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
            `<rect x="${i * barWidth + 2}" y="${80 - r.pct * 0.8}" width="${barWidth - 4}" height="${r.pct * 0.8}" fill="${r.pct === 100 ? '#1B3FA0' : r.pct > 0 ? '#F2B634' : '#DCE3F3'}" rx="2"/>`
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
  body { font-family: 'Crimson Pro', Georgia, serif; color: #0E1F4D; background: #EEF2FB; padding: 40px; max-width: 680px; margin: 0 auto; }
  h1 { font-size: 28px; font-weight: 600; color: #1B3FA0; margin-bottom: 4px; }
  .subtitle { font-size: 13px; color: #3C4A6E; margin-bottom: 32px; }
  .stats-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 32px; }
  .stat { background: #FFFFFF; border: 1px solid #DCE3F3; border-radius: 12px; padding: 14px 12px; text-align: center; }
  .stat-val { font-size: 26px; font-weight: 300; color: #1B3FA0; line-height: 1; }
  .stat-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.12em; color: #5A6787; margin-top: 4px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #5A6787; margin-bottom: 10px; }
  .chart-wrap { background: #FFFFFF; border: 1px solid #DCE3F3; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
  svg { display: block; width: 100%; height: 80px; }
  table { width: 100%; border-collapse: collapse; background: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #DCE3F3; margin-bottom: 24px; }
  th { background: #DCE5FA; text-align: left; padding: 10px 14px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #1B3FA0; font-weight: 600; }
  td { padding: 9px 14px; font-size: 13px; border-bottom: 1px solid #DCE3F3; color: #0E1F4D; }
  tr:last-child td { border-bottom: none; }
  .badge { display: inline-block; border-radius: 999px; padding: 2px 8px; font-size: 10px; font-weight: 600; }
  .badge-green { background: #DCE5FA; color: #1B3FA0; }
  .badge-amber { background: #FCEFC9; color: #0E1F4D; }
  .badge-gray { background: #E2E8F6; color: #5A6787; }
  .bar-pct { display: inline-block; width: 48px; height: 6px; border-radius: 3px; background: #DCE3F3; vertical-align: middle; margin-right: 6px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 3px; background: #1B3FA0; }
  .arabic { font-family: 'Noto Naskh Arabic', serif; direction: rtl; font-size: 15px; color: #1B3FA0; }
  footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #DCE3F3; font-size: 10px; color: #5A6787; text-align: center; }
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
      <span class="bar-pct"><span class="bar-fill" style="width:${r.pct}%;background:${r.pct === 100 ? '#1B3FA0' : '#F2B634'}"></span></span>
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
      <span class="bar-pct"><span class="bar-fill" style="width:${d.rate}%;background:${d.rate === 100 ? '#1B3FA0' : '#F2B634'}"></span></span>
      ${d.rate}%
    </td>
  </tr>`
    )
    .join('')}
  </tbody>
</table>

<footer>
  <p style="font-family:'Noto Naskh Arabic',serif;font-size:16px;color:#1B3FA0;direction:rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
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
      role="dialog"
      aria-modal="true"
      aria-label="Export Progress Report"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--cobalt-deep)]/45"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-[22px] border border-hairline bg-tile p-6 text-ink shadow-dialog">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Export Progress Report
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full bg-page text-ink-2 hover:text-ink cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="mb-4 text-[13px] text-ink-2">
          Generate a printable PDF report with your completion stats, day-by-day
          breakdown, and per-du‘ā’ rates.
        </p>

        <div className="mb-6 grid grid-cols-2 gap-2.5">
          {(['weekly', 'monthly'] as ReportRange[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-[16px] border py-3 px-3 text-[13px] font-semibold transition-colors cursor-pointer ${
                range === r
                  ? 'border-cobalt bg-cobalt-soft text-cobalt'
                  : 'border-hairline bg-page text-ink-2 hover:text-ink'
              }`}
            >
              {r === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-hairline bg-page py-2.5 text-sm font-medium text-ink-2 hover:text-ink cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={generateReport}
            disabled={generating}
            className="flex-1 rounded-full bg-cobalt py-2.5 text-sm font-bold text-white hover:bg-cobalt-deep cursor-pointer disabled:opacity-60"
          >
            {generating ? 'Generating…' : 'Export PDF'}
          </button>
        </div>

        <p className="mt-3 text-[11px] text-ink-3">
          Opens in a new tab. Use your browser&apos;s Save as PDF option.
        </p>
      </div>
    </div>
  );
}
