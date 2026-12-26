'use client';

import { useEffect, useMemo, useState } from 'react';
import AppShell from '@/components/AppShell';
import { load, save, SETTINGS_KEY } from '@/lib/storage';
import { formatSafeDate } from '@/lib/dates';

/** Saved calculations, synced with the account (shared with the Android app). */
const ZAKAT_KEY = 'dhikrly_zakat_v1';

interface ZakatRecord {
  date: string;
  net: number;
  nisab: number;
  owed: number;
  standard: 'silver' | 'gold';
  year: 'lunar' | 'solar';
  currency?: string;
}

interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  defaultGoldPerGram: number;
  defaultSilverPerGram: number;
}

const CURRENCIES: Record<string, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', defaultGoldPerGram: 86.5, defaultSilverPerGram: 1.05 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', defaultGoldPerGram: 80.2, defaultSilverPerGram: 0.98 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', defaultGoldPerGram: 68.4, defaultSilverPerGram: 0.83 },
  SAR: { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', defaultGoldPerGram: 324.5, defaultSilverPerGram: 3.94 },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', defaultGoldPerGram: 317.8, defaultSilverPerGram: 3.86 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', defaultGoldPerGram: 118.0, defaultSilverPerGram: 1.45 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', defaultGoldPerGram: 7450.0, defaultSilverPerGram: 92.0 },
  PKR: { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', defaultGoldPerGram: 24200.0, defaultSilverPerGram: 295.0 },
  BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', defaultGoldPerGram: 10400.0, defaultSilverPerGram: 130.0 },
  MYR: { code: 'MYR', symbol: 'RM ', name: 'Malaysian Ringgit', defaultGoldPerGram: 382.0, defaultSilverPerGram: 4.65 },
};

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;

export default function ZakatPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [currency, setCurrency] = useState<string>('USD');
  const [nisabStandard, setNisabStandard] = useState<'silver' | 'gold'>('silver');
  const [yearType, setYearType] = useState<'lunar' | 'solar'>('lunar');

  const curr = CURRENCIES[currency] || CURRENCIES.USD;
  const [goldPriceOverride, setGoldPriceOverride] = useState<number | null>(null);
  const [silverPriceOverride, setSilverPriceOverride] = useState<number | null>(null);

  const goldPrice = goldPriceOverride ?? curr.defaultGoldPerGram;
  const silverPrice = silverPriceOverride ?? curr.defaultSilverPerGram;

  const [cash, setCash] = useState<number | ''>('');
  const [goldValue, setGoldValue] = useState<number | ''>('');
  const [silverValue, setSilverValue] = useState<number | ''>('');
  const [investments, setInvestments] = useState<number | ''>('');
  const [businessStock, setBusinessStock] = useState<number | ''>('');
  const [moneyOwedToYou, setMoneyOwedToYou] = useState<number | ''>('');
  const [debtsDue, setDebtsDue] = useState<number | ''>('');
  const [showRates, setShowRates] = useState(false);
  const [history, setHistory] = useState<ZakatRecord[]>([]);

  useEffect(() => {
    const read = () => setHistory(load<{ history?: ZakatRecord[] }>(ZAKAT_KEY, {}).history ?? []);
    queueMicrotask(read);
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);

  const writeHistory = (next: ZakatRecord[]) => {
    setHistory(next);
    save(ZAKAT_KEY, { ...load<Record<string, unknown>>(ZAKAT_KEY, {}), history: next });
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  const netZakatableWealth = useMemo(() => {
    const assets =
      (Number(cash) || 0) +
      (Number(goldValue) || 0) +
      (Number(silverValue) || 0) +
      (Number(investments) || 0) +
      (Number(businessStock) || 0) +
      (Number(moneyOwedToYou) || 0);
    const liabilities = Number(debtsDue) || 0;
    return Math.max(0, assets - liabilities);
  }, [cash, goldValue, silverValue, investments, businessStock, moneyOwedToYou, debtsDue]);

  const goldNisabValue = GOLD_NISAB_GRAMS * goldPrice;
  const silverNisabValue = SILVER_NISAB_GRAMS * silverPrice;
  const currentNisabThreshold =
    nisabStandard === 'silver' ? silverNisabValue : goldNisabValue;

  const isZakatDue = netZakatableWealth >= currentNisabThreshold;
  const zakatRate = yearType === 'lunar' ? 0.025 : 0.02577;
  const zakatOwed = isZakatDue ? netZakatableWealth * zakatRate : 0;

  const formatMoney = (amount: number) =>
    `${curr.symbol}${amount.toLocaleString(undefined, {
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;

  const fields = [
    { id: 'cash', label: 'Cash and bank balances', value: cash, setter: setCash, placeholder: '0' },
    { id: 'gold', label: 'Gold value at today’s rate', value: goldValue, setter: setGoldValue, placeholder: '0' },
    { id: 'silver', label: 'Silver value at today’s rate', value: silverValue, setter: setSilverValue, placeholder: '0' },
    { id: 'inv', label: 'Investments and shares', value: investments, setter: setInvestments, placeholder: '0' },
    { id: 'stock', label: 'Business goods for sale', value: businessStock, setter: setBusinessStock, placeholder: '0' },
    { id: 'owed', label: 'Money owed to you', value: moneyOwedToYou, setter: setMoneyOwedToYou, placeholder: '0' },
    { id: 'debts', label: 'Debts due now', value: debtsDue, setter: setDebtsDue, placeholder: '0' },
  ];

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <AppShell active="zakat" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <main className="z-content-wrap py-4 sm:py-6 space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[24px] md:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
                Zakāt calculator
              </h1>
              <p className="mt-0.5 text-[13.5px] text-ink-2">
                Check your wealth against the nisāb and work out what is due
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="zakat-currency" className="text-[12px] font-semibold text-ink-2">
                Currency
              </label>
              <select
                id="zakat-currency"
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  setGoldPriceOverride(null);
                  setSilverPriceOverride(null);
                }}
                className="rounded-full border border-line bg-alt px-3.5 py-1.5 text-[13px] font-semibold text-ink outline-none focus:border-tint"
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </header>

          {/* Two-column layout matching Mockup 17-zakat */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left inputs tile */}
            <section className="lg:col-span-7 z-tile p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-sans text-[20px] font-bold text-ink">
                  What you own, held for one lunar year
                </h2>
                <p className="text-[13px] text-ink-2 mt-0.5">
                  Use today’s value. Leave out your home, car and things you use.
                </p>
              </div>

              <div className="space-y-3">
                {fields.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <label htmlFor={`zakat-${f.id}`} className="text-[14px] text-ink">
                      {f.label}
                    </label>
                    <div className="relative w-full sm:w-[240px]">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-ink-3">
                        {f.id === 'debts' ? `− ${curr.symbol}` : curr.symbol}
                      </span>
                      <input
                        id={`zakat-${f.id}`}
                        type="number"
                        min={0}
                        inputMode="decimal"
                        value={f.value}
                        onChange={(e) =>
                          f.setter(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))
                        }
                        placeholder={f.placeholder}
                        className="w-full rounded-[12px] border border-line bg-fill pl-10 pr-3.5 py-2.5 text-right text-[14px] font-bold tabular-nums text-ink outline-none focus:border-tint"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setNisabStandard('silver')}
                    className={`s-opt rounded-full px-4 py-2 text-[13px] font-bold ${nisabStandard === 'silver' ? 'is-on' : ''}`}
                  >
                    Nisāb by silver
                  </button>
                  <button
                    type="button"
                    onClick={() => setNisabStandard('gold')}
                    className={`s-opt rounded-full px-4 py-2 text-[13px] font-bold ${nisabStandard === 'gold' ? 'is-on' : ''}`}
                  >
                    Nisāb by gold
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRates((v) => !v)}
                  className="text-[12px] font-semibold text-tint hover:underline cursor-pointer"
                >
                  {showRates ? 'Hide metal rates' : 'Edit gold & silver rate'}
                </button>
              </div>

              {showRates && (
                <div className="rounded-[14px] bg-fill border border-line p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                  <div>
                    <label className="block font-semibold text-ink-2 mb-1">
                      Gold ({curr.code}/g)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={goldPrice}
                      onChange={(e) => setGoldPriceOverride(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-[10px] border border-line bg-alt px-3 py-1.5 font-bold text-ink"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink-2 mb-1">
                      Silver ({curr.code}/g)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={silverPrice}
                      onChange={(e) => setSilverPriceOverride(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-[10px] border border-line bg-alt px-3 py-1.5 font-bold text-ink"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink-2 mb-1">Zakāt year</label>
                    <select
                      value={yearType}
                      onChange={(e) => setYearType(e.target.value as 'lunar' | 'solar')}
                      className="w-full rounded-[10px] border border-line bg-alt px-3 py-1.5 font-bold text-ink"
                    >
                      <option value="lunar">Lunar (2.5%)</option>
                      <option value="solar">Solar (2.577%)</option>
                    </select>
                  </div>
                </div>
              )}
            </section>

            {/* Right summary column */}
            <aside className="lg:col-span-5 space-y-4">
              <section className="rounded-[var(--radius-card)] bg-alt p-6 text-ink space-y-1.5">
                <div className="text-[13px] font-semibold text-ink-2">
                  Zakāt due, {yearType === 'lunar' ? '2.5%' : '2.577%'}
                </div>
                <div className="font-sans text-[40px] sm:text-[46px] font-bold leading-none tabular-nums">
                  {formatMoney(zakatOwed)}
                </div>
                <div className="text-[13px] text-ink-2 pt-1 tabular-nums">
                  on {formatMoney(netZakatableWealth)} of zakatable wealth
                </div>
              </section>

              <section className="z-tile p-5 divide-y divide-line">
                <div className="z-row py-3">
                  <span className="text-[13px] text-ink-2">
                    Nisāb today ({nisabStandard === 'silver' ? '612.36 g silver' : '87.48 g gold'})
                  </span>
                  <span className="text-[14px] font-bold text-ink tabular-nums">
                    {formatMoney(currentNisabThreshold)}
                  </span>
                </div>
                <div className="z-row py-3">
                  <span className="text-[13px] text-ink-2">Your wealth is above nisāb</span>
                  <span
                    className={`text-[14px] font-bold ${
                      isZakatDue ? 'text-tint' : 'text-ink-3'
                    }`}
                  >
                    {isZakatDue ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="z-row py-3">
                  <span className="text-[13px] text-ink-2">Calculation year</span>
                  <span className="text-[14px] font-bold text-ink">
                    {yearType === 'lunar' ? 'Lunar year (2.5%)' : 'Solar year (2.577%)'}
                  </span>
                </div>
              </section>

              <button
                type="button"
                className="s-btn s-btn--secondary h-12 w-full text-[15px]"
                disabled={netZakatableWealth <= 0}
                onClick={() =>
                  writeHistory([
                    {
                      date: new Date().toISOString(),
                      net: netZakatableWealth,
                      nisab: currentNisabThreshold,
                      owed: zakatOwed,
                      standard: nisabStandard,
                      year: yearType,
                      currency: curr.code,
                    },
                    ...history,
                  ])
                }
              >
                Save this calculation
              </button>

              {history.length > 0 && (
                <section className="z-tile p-5 divide-y divide-line" aria-label="Saved calculations">
                  <h2 className="pb-2 text-[13px] font-semibold text-ink-2">Saved calculations</h2>
                  {history.map((h) => (
                    <div key={h.date} className="z-row py-3 gap-3">
                      <span className="text-[13px] text-ink-2">
                        {formatSafeDate(h.date, { day: 'numeric', month: 'short', year: 'numeric' })}, on{' '}
                        {h.net.toLocaleString(undefined, { maximumFractionDigits: 2 })} {h.currency ?? ''}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-[14px] font-bold text-ink tabular-nums">
                          {h.owed.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                        <button
                          type="button"
                          className="s-quiet text-[13px]"
                          onClick={() => writeHistory(history.filter((x) => x.date !== h.date))}
                        >
                          Remove
                        </button>
                      </span>
                    </div>
                  ))}
                </section>
              )}

              <div className="rounded-[18px] bg-tint-soft border border-tint/40 p-4 text-[13px] text-ink leading-relaxed">
                This is an estimate. For shares, property and business stock, ask a scholar you trust. Only
                calculations you save are kept, and they sync with your account.
              </div>
            </aside>
          </div>
        </main>
      </AppShell>
    </div>
  );
}
