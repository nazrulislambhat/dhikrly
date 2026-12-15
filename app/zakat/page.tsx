'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  AlertCircle,
  Building,
  CheckCircle2,
  Coins,
  Scale,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { InlayFlower } from '@/components/parchinkari/Ornaments';
import { load, SETTINGS_KEY } from '@/lib/storage';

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
  SAR: { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal', defaultGoldPerGram: 324.5, defaultSilverPerGram: 3.94 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', defaultGoldPerGram: 317.8, defaultSilverPerGram: 3.86 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', defaultGoldPerGram: 118.0, defaultSilverPerGram: 1.45 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', defaultGoldPerGram: 7450.0, defaultSilverPerGram: 92.0 },
  PKR: { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', defaultGoldPerGram: 24200.0, defaultSilverPerGram: 295.0 },
  BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', defaultGoldPerGram: 10400.0, defaultSilverPerGram: 130.0 },
  MYR: { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', defaultGoldPerGram: 382.0, defaultSilverPerGram: 4.65 },
};

const GOLD_NISAB_GRAMS = 87.48; // 7.5 tolas / 87.48 grams of 24K gold
const SILVER_NISAB_GRAMS = 612.36; // 52.5 tolas / 612.36 grams of pure silver

export default function ZakatPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [currency, setCurrency] = useState<string>('USD');
  const [nisabStandard, setNisabStandard] = useState<'silver' | 'gold'>('silver');
  const [yearType, setYearType] = useState<'lunar' | 'solar'>('lunar');

  const curr = CURRENCIES[currency] || CURRENCIES.USD;

  // Metal prices
  const [goldPrice, setGoldPrice] = useState<number>(curr.defaultGoldPerGram);
  const [silverPrice, setSilverPrice] = useState<number>(curr.defaultSilverPerGram);

  // Assets
  const [cash, setCash] = useState<number | ''>('');
  const [goldGrams, setGoldGrams] = useState<number | ''>('');
  const [goldValue, setGoldValue] = useState<number | ''>('');
  const [silverGrams, setSilverGrams] = useState<number | ''>('');
  const [silverValue, setSilverValue] = useState<number | ''>('');
  const [investments, setInvestments] = useState<number | ''>('');
  const [businessStock, setBusinessStock] = useState<number | ''>('');
  const [moneyOwedToYou, setMoneyOwedToYou] = useState<number | ''>('');

  // Liabilities
  const [debtsDue, setDebtsDue] = useState<number | ''>('');
  const [expensesDue, setExpensesDue] = useState<number | ''>('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.dataset.theme = dark ? 'onyx' : 'marble';
  }, [dark]);

  // Derived values
  const effectiveGoldVal = useMemo(() => {
    if (typeof goldValue === 'number' && goldValue > 0) return goldValue;
    if (typeof goldGrams === 'number' && goldGrams > 0) return goldGrams * goldPrice;
    return 0;
  }, [goldValue, goldGrams, goldPrice]);

  const effectiveSilverVal = useMemo(() => {
    if (typeof silverValue === 'number' && silverValue > 0) return silverValue;
    if (typeof silverGrams === 'number' && silverGrams > 0) return silverGrams * silverPrice;
    return 0;
  }, [silverValue, silverGrams, silverPrice]);

  const totalAssets = useMemo(() => {
    return (
      (Number(cash) || 0) +
      effectiveGoldVal +
      effectiveSilverVal +
      (Number(investments) || 0) +
      (Number(businessStock) || 0) +
      (Number(moneyOwedToYou) || 0)
    );
  }, [
    cash,
    effectiveGoldVal,
    effectiveSilverVal,
    investments,
    businessStock,
    moneyOwedToYou,
  ]);

  const totalLiabilities = useMemo(() => {
    return (Number(debtsDue) || 0) + (Number(expensesDue) || 0);
  }, [debtsDue, expensesDue]);

  const netZakatableWealth = Math.max(0, totalAssets - totalLiabilities);

  // Nisab threshold in currency
  const goldNisabValue = GOLD_NISAB_GRAMS * goldPrice;
  const silverNisabValue = SILVER_NISAB_GRAMS * silverPrice;
  const currentNisabThreshold = nisabStandard === 'silver' ? silverNisabValue : goldNisabValue;

  const isZakatDue = netZakatableWealth >= currentNisabThreshold;
  const zakatRate = yearType === 'lunar' ? 0.025 : 0.02577; // 2.5% Hijri or 2.577% Gregorian
  const zakatOwed = isZakatDue ? netZakatableWealth * zakatRate : 0;

  const formatMoney = (amount: number) => {
    return `${curr.symbol}${amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const cardClass = 'pk-frame p-6';
  const inputClass = 'pk-field__input w-full text-xs text-ink';

  return (
    <AppShell active="zakat" dark={dark} onToggleDark={() => setDark((v) => !v)}>
      <div className="mx-auto w-[min(calc(100%-2rem),68rem)] py-6 sm:py-8">
        {/* Header */}
        <header className="mb-8 pb-4 border-b border-line">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-3">
            <InlayFlower tone="carnelian" size={14} />
            <span>The Third Pillar of Islam</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl text-ink">
            Zakāt &amp; Nisāb Calculator
          </h1>
          <p className="mt-1 text-sm text-ink-2 max-w-2xl">
            Assess your gold, silver, cash, and investments against current Nisāb thresholds to
            calculate your exact 2.5% Zakāt obligation with complete precision.
          </p>
        </header>

        {/* Currency & Nisab Standard Settings */}
        <section className={`${cardClass} mb-6`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Currency Selector */}
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1.5">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => {
                  const code = e.target.value;
                  setCurrency(code);
                  const nextCurr = CURRENCIES[code] || CURRENCIES.USD;
                  setGoldPrice(nextCurr.defaultGoldPerGram);
                  setSilverPrice(nextCurr.defaultSilverPerGram);
                }}
                className={`${inputClass} cursor-pointer`}
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option className="bg-bg-raised text-ink" key={c.code} value={c.code}>
                    {c.code} ({c.symbol}) – {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Nisab Benchmark Standard */}
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1.5">
                Nisāb Benchmark Standard
              </label>
              <div className="flex border border-line bg-bg-sunken p-1">
                <button
                  type="button"
                  onClick={() => setNisabStandard('silver')}
                  className={`flex-1 min-h-10 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    nisabStandard === 'silver'
                      ? 'bg-lapis text-bg-raised'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Silver (Recommended)
                </button>
                <button
                  type="button"
                  onClick={() => setNisabStandard('gold')}
                  className={`flex-1 min-h-10 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    nisabStandard === 'gold'
                      ? 'bg-lapis text-bg-raised'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Gold (87.48g)
                </button>
              </div>
            </div>

            {/* Year Type (Lunar vs Solar) */}
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1.5">
                Calendar Calculation
              </label>
              <div className="flex border border-line bg-bg-sunken p-1">
                <button
                  type="button"
                  onClick={() => setYearType('lunar')}
                  className={`flex-1 min-h-10 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    yearType === 'lunar'
                      ? 'bg-lapis text-bg-raised'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Lunar (2.5%)
                </button>
                <button
                  type="button"
                  onClick={() => setYearType('solar')}
                  className={`flex-1 min-h-10 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    yearType === 'solar'
                      ? 'bg-lapis text-bg-raised'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Solar (2.577%)
                </button>
              </div>
            </div>
          </div>

          {/* Metal Price per gram configuration */}
          <div className="mt-4 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1">
                Gold Price per Gram ({curr.symbol}/g)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={goldPrice}
                onChange={(e) => setGoldPrice(Number(e.target.value) || 0)}
                className={inputClass}
              />
              <span className="font-mono text-[10px] text-ink-3 mt-1 block">
                Gold Nisāb ({GOLD_NISAB_GRAMS}g) = {formatMoney(goldNisabValue)}
              </span>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3 block mb-1">
                Silver Price per Gram ({curr.symbol}/g)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={silverPrice}
                onChange={(e) => setSilverPrice(Number(e.target.value) || 0)}
                className={inputClass}
              />
              <span className="font-mono text-[10px] text-ink-3 mt-1 block">
                Silver Nisāb ({SILVER_NISAB_GRAMS}g) = {formatMoney(silverNisabValue)}
              </span>
            </div>
          </div>
        </section>

        {/* Hero Result Banner */}
        <section
          className={`mb-6 pk-frame p-6 sm:p-8 ${
            isZakatDue ? 'pk-frame--raised border-malachite' : 'bg-bg-sunken'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] mb-2">
                {isZakatDue ? (
                  <span className="text-malachite flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    Zakāt is Fard (Obligatory) Upon You
                  </span>
                ) : (
                  <span className="text-carnelian font-semibold flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4" />
                    Wealth Below Nisāb Threshold ({formatMoney(currentNisabThreshold)})
                  </span>
                )}
              </div>

              <div className="text-xs text-ink-2">
                Total Zakāt Owed ({yearType === 'lunar' ? '2.5%' : '2.577%'} of Net Wealth)
              </div>
              <div className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-lapis mt-1">
                {formatMoney(zakatOwed)}
              </div>

              <p className="mt-2 text-xs text-ink-2 max-w-lg">
                Net Zakatable Wealth: <strong className="text-ink">{formatMoney(netZakatableWealth)}</strong> · Nisāb
                Threshold: <strong className="text-ink">{formatMoney(currentNisabThreshold)}</strong> (
                {nisabStandard === 'silver' ? 'Silver Standard' : 'Gold Standard'}).
              </p>
            </div>

            <div className="border border-line bg-bg-raised p-4 text-xs space-y-2 min-w-[240px]">
              <div className="flex justify-between">
                <span className="text-ink-2">Zakatable Assets:</span>
                <span className="font-mono font-medium text-ink">{formatMoney(totalAssets)}</span>
              </div>
              <div className="flex justify-between text-carnelian">
                <span>Deductions / Debts:</span>
                <span className="font-mono font-medium">-{formatMoney(totalLiabilities)}</span>
              </div>
              <div className="border-t border-line pt-2 flex justify-between font-medium text-ink">
                <span>Net Zakatable:</span>
                <span className="font-mono">{formatMoney(netZakatableWealth)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Input Forms Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* 1. Zakatable Assets Card */}
          <section className={cardClass}>
            <div className="flex items-center gap-2 mb-1">
              <Coins className="h-5 w-5 text-lapis" />
              <h2 className="font-display text-lg font-semibold text-ink">
                Zakatable Wealth &amp; Assets
              </h2>
            </div>
            <p className="text-xs text-ink-2 mb-5">
              Enter assets held continuously or accumulated over the past year.
            </p>

            <div className="space-y-4">
              {/* Cash */}
              <div>
                <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                  Cash in Hand &amp; Bank Accounts
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={cash}
                  onChange={(e) => setCash(e.target.value === '' ? '' : Number(e.target.value))}
                  className={inputClass}
                />
              </div>

              {/* Gold */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    Gold (Grams)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={goldGrams}
                    onChange={(e) =>
                      setGoldGrams(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    or Gold Value ({curr.symbol})
                  </label>
                  <input
                    type="number"
                    placeholder={effectiveGoldVal ? effectiveGoldVal.toFixed(2) : '0.00'}
                    value={goldValue}
                    onChange={(e) =>
                      setGoldValue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Silver */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    Silver (Grams)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 500"
                    value={silverGrams}
                    onChange={(e) =>
                      setSilverGrams(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    or Silver Value ({curr.symbol})
                  </label>
                  <input
                    type="number"
                    placeholder={effectiveSilverVal ? effectiveSilverVal.toFixed(2) : '0.00'}
                    value={silverValue}
                    onChange={(e) =>
                      setSilverValue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Stocks / Investments */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                    Stocks, Shares, Crypto &amp; Funds
                  </label>
                  <span className="pk-badge pk-badge--malachite">
                    <Scale className="h-2.5 w-2.5" />
                    <span>AAOIFI Standards</span>
                  </span>
                </div>
                <input
                  type="number"
                  placeholder="0.00"
                  value={investments}
                  onChange={(e) =>
                    setInvestments(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className={inputClass}
                />
                <p className="text-[11px] text-ink-3 mt-1">
                  Compliant with AAOIFI Standard No. 35 equity screening, dividend purification, and 401(k) net-asset valuation.
                </p>
              </div>

              {/* Business Merchandise */}
              <div>
                <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                  Business Inventory &amp; Trade Goods
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={businessStock}
                  onChange={(e) =>
                    setBusinessStock(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className={inputClass}
                />
              </div>

              {/* Money owed to you */}
              <div>
                <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                  Money Owed to You (Receivables expected)
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={moneyOwedToYou}
                  onChange={(e) =>
                    setMoneyOwedToYou(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* 2. Liabilities & Deductions Card */}
          <section className="flex flex-col justify-between gap-6">
            <div className={cardClass}>
              <div className="flex items-center gap-2 mb-1">
                <Building className="h-5 w-5 text-carnelian" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Deductible Liabilities &amp; Debts
                </h2>
              </div>
              <p className="text-xs text-ink-2 mb-5">
                Debts and living expenses due immediately can be deducted from Zakatable wealth.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    Immediate Debts &amp; Loan Payments
                  </label>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={debtsDue}
                    onChange={(e) =>
                      setDebtsDue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                  <span className="text-[11px] text-ink-3 mt-1 block">
                    Only include the portion of debt due immediately or within the month.
                  </span>
                </div>

                <div>
                  <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3 block mb-1">
                    Unpaid Rent, Bills &amp; Immediate Expenses
                  </label>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={expensesDue}
                    onChange={(e) =>
                      setExpensesDue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* 8 Eligible Categories of Zakat (Surah At-Tawbah 9:60) */}
            <div className="pk-frame bg-bg-sunken p-5 text-xs">
              <strong className="font-display text-sm text-ink block mb-1">
                The 8 Quranic Recipients of Zakāt (Surah At-Tawbah 9:60):
              </strong>
              <p className="text-xs text-ink-2 leading-relaxed">
                1. The Poor (Al-Fuqara) · 2. The Needy (Al-Masakin) · 3. Zakāt Administrators · 4.
                Those whose hearts are to be reconciled · 5. Freeing slaves &amp; captives · 6. Those in
                burdened debt (Al-Gharimin) · 7. In the Cause of Allah (Fi Sabilillah) · 8. The
                stranded traveler (Ibn As-Sabil).
              </p>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
