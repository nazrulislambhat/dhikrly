'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  Construction,
  Crown,
  Headphones,
  HeartHandshake,
  LineChart,
  Lock,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { usePro } from '@/hooks/usePro';
import { usePricing } from '@/hooks/usePricing';
import { useAuth } from '@/hooks/useAuth';
import { loadRazorpayScript } from '@/lib/loadRazorpay';
import type { ProTier } from '@/lib/proStorage';

interface DhikrlyProModalProps {
  dark: boolean;
  onClose: () => void;
  defaultPlan?: 'annual' | 'monthly' | 'lifetime';
}

export default function DhikrlyProModal({
  dark,
  onClose,
  defaultPlan = 'annual',
}: DhikrlyProModalProps) {
  const { isPro, tier: activeTier, status, activateTier, deactivatePro, redeemCode } = usePro();
  const { region, isIndia, getPlan, setRegion } = usePricing();
  const { user, session } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly' | 'lifetime'>(defaultPlan);
  const [promoInput, setPromoInput] = useState('');
  const [promoMessage, setPromoMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<{ text: string; isError: boolean } | null>(null);
  const [showPromoField, setShowPromoField] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    planTitle: string;
    tier: ProTier;
    durationLabel: string;
    expiresAtText: string;
    isVoucher?: boolean;
    paymentId?: string;
  } | null>(null);
  const [showStatusView, setShowStatusView] = useState(false);

  // Close with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleActivate = async () => {
    if (isActivating) return;
    setIsActivating(true);
    setCheckoutStatus(null);

    const plan = getPlan(selectedPlan);

    try {
      // 1. Create order on server
      const createOrderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          planId: selectedPlan,
          region,
        }),
      });

      if (!createOrderRes.ok) {
        const errorData = await createOrderRes.json().catch(() => ({}));
        throw new Error(
          errorData.error ||
            'Payment gateway is currently being configured on the server. Please try again shortly or redeem a sponsor voucher below.'
        );
      }

      const orderData = await createOrderRes.json();
      const { orderId, amount, currency, keyId } = orderData;

      // 2. Load secure Razorpay Checkout Script
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || typeof window.Razorpay === 'undefined') {
        throw new Error(
          'Could not load the secure Razorpay checkout script. Please check your internet connection or ad-blocker.'
        );
      }

      const razorpayOptions = {
        key: keyId,
        amount,
        currency,
        name: 'Dhikrly',
        description: `${plan.title} · ${plan.price}`,
        image: '/icons/icon-192.png',
        order_id: orderId,
        prefill: {
          name: user?.user_metadata?.full_name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#065f46', // emerald-800
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            setCheckoutStatus({
              text: 'Verifying payment with secure server...',
              isError: false,
            });

            const verifyRes = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(session?.access_token
                  ? { Authorization: `Bearer ${session.access_token}` }
                  : {}),
              },
              body: JSON.stringify({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                planId: selectedPlan,
                region,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              activateTier(selectedPlan as ProTier);

              const expires = new Date();
              if (selectedPlan === 'annual') {
                expires.setFullYear(expires.getFullYear() + 1);
              } else if (selectedPlan === 'monthly') {
                expires.setMonth(expires.getMonth() + 1);
              }

              const durationLabel =
                selectedPlan === 'lifetime'
                  ? 'Lifetime Access'
                  : selectedPlan === 'annual'
                    ? '1 Full Year (365 Days)'
                    : '30 Days Access';

              const expiresAtText =
                selectedPlan === 'lifetime'
                  ? 'Never (Lifetime Waqf)'
                  : expires.toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    });

              setSuccessInfo({
                planTitle: plan.title,
                tier: selectedPlan,
                durationLabel,
                expiresAtText,
                isVoucher: false,
                paymentId: response.razorpay_payment_id,
              });
              setCheckoutStatus(null);
            } else {
              setCheckoutStatus({
                text: verifyData.error || 'Payment signature verification failed. Please contact support.',
                isError: true,
              });
            }
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Error verifying payment';
            setCheckoutStatus({ text: msg, isError: true });
          } finally {
            setIsActivating(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsActivating(false);
          },
        },
      };

      const rzpInstance = new window.Razorpay(razorpayOptions);
      rzpInstance.on('payment.failed', (response: any) => {
        const errorDesc = response?.error?.description || 'Payment was unsuccessful or cancelled.';
        setCheckoutStatus({ text: errorDesc, isError: true });
        setIsActivating(false);
      });

      rzpInstance.open();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to complete checkout';
      setCheckoutStatus({ text: msg, isError: true });
      setIsActivating(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = await redeemCode(promoInput);
    if (res.success) {
      const expires = new Date();
      expires.setFullYear(expires.getFullYear() + 1);
      const expiresAtText = expires.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      setSuccessInfo({
        planTitle: '1-Year Sponsor Pass',
        tier: (res.tier as ProTier) || 'annual',
        durationLabel: '1 Full Year (365 Days)',
        expiresAtText,
        isVoucher: true,
      });
      setPromoMessage(null);
    } else {
      setPromoMessage({ text: res.message, isError: true });
    }
  };

  const isDisplayingStatus = Boolean(successInfo || (isPro && showStatusView));

  const displayData = successInfo || {
    planTitle:
      activeTier === 'annual'
        ? 'Annual Patron Pass'
        : activeTier === 'lifetime'
          ? 'Lifetime Waqf Pass'
          : activeTier === 'monthly'
            ? 'Monthly Pass'
            : 'Dhikrly Pro',
    tier: activeTier,
    durationLabel:
      activeTier === 'lifetime'
        ? 'Lifetime Access'
        : activeTier === 'annual'
          ? '1 Full Year (365 Days)'
          : '30 Days Access',
    expiresAtText: status?.expiresAt
      ? new Date(status.expiresAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : activeTier === 'lifetime'
        ? 'Never (Lifetime Waqf)'
        : '1 Year from activation',
    isVoucher: Boolean(status?.promoCode),
    paymentId: undefined,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 overflow-y-auto backdrop-blur-md bg-black/60 animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[94vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden min-w-0 ${
          dark
            ? 'bg-[#12221d] border-amber-500/30 text-stone-100 shadow-[0_0_50px_rgba(20,40,30,0.8)]'
            : 'bg-white border-amber-500/30 text-stone-900 shadow-2xl'
        }`}
      >
        {/* Top Decorative Banner with Islamic Arch Effect */}
        <div className="relative bg-gradient-to-r from-emerald-900 via-[#133c30] to-emerald-950 px-4 py-5 sm:px-8 sm:py-8 text-white overflow-hidden shrink-0">
          <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 mb-2 pr-8 sm:pr-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              <Crown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300 shrink-0" />
              <span>Dhikrly Pro Membership</span>
            </span>
            {isPro && (
              <button
                type="button"
                onClick={() => setShowStatusView((prev) => !prev)}
                className="rounded-full bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-400/40 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-emerald-200 transition-colors cursor-pointer"
                title="Toggle Pro status and zero auto-debit guarantee"
              >
                Active · {activeTier.toUpperCase()} {isDisplayingStatus ? '← View Plans' : '· Auto-Debit Info →'}
              </button>
            )}
          </div>

          <h2 id="pro-modal-title" className="font-serif text-xl sm:text-3xl font-extrabold tracking-tight text-amber-100 break-words pr-8 sm:pr-0">
            {isDisplayingStatus
              ? 'Alhamdulillah! Pro is Active'
              : 'Elevate Your Daily Spiritual Connection'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-200/90 max-w-xl leading-relaxed break-words">
            {isDisplayingStatus
              ? 'Your companion worship tools and student waqf sponsorship are officially active across your sessions.'
              : 'Unlock AI Quran memorization coaching, encrypted multi-device cloud backup, studio soundscapes, and sponsor a student of knowledge.'}
          </p>
        </div>

        {/* Modal Body: Either Success/Status Box OR Plan Selection Checkout */}
        {isDisplayingStatus ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 min-w-0 animate-in fade-in zoom-in-95 duration-200">
            {/* Celebratory Banner */}
            <div className="text-center space-y-2.5 max-w-lg mx-auto">
              <div className="relative inline-flex items-center justify-center">
                <div className="absolute -inset-2 rounded-full bg-amber-400/25 blur-xl animate-pulse" />
                <div className="relative grid h-14 w-14 sm:h-16 sm:w-16 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 text-stone-950 shadow-xl shadow-amber-500/25">
                  <Crown className="h-7 w-7 sm:h-8 sm:w-8 fill-current" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {successInfo
                      ? successInfo.isVoucher
                        ? 'Alhamdulillah! Voucher Verified'
                        : 'Alhamdulillah! Payment Successful'
                      : 'Active Pro Membership'}
                  </span>
                </div>
                <h3 className="text-lg sm:text-2xl font-black text-[var(--app-ink)] tracking-tight">
                  Your Dhikrly Pro is Active
                </h3>
                <p className="text-xs text-[var(--app-muted)] leading-relaxed max-w-md mx-auto">
                  Barakallahu feekum for supporting Dhikrly. Your companion worship tools are fully unlocked, and your patronage sustains our zero-ads mission.
                </p>
              </div>
            </div>

            {/* Membership Details Card */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-amber-500/20">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Active Membership Plan
                  </span>
                  <p className="text-base font-extrabold text-[var(--app-ink)]">
                    {displayData.planTitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-xs font-black text-emerald-800 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  PRO ACTIVE
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 block font-semibold">
                    Access Duration
                  </span>
                  <span className="font-bold text-[var(--app-ink)]">
                    {displayData.durationLabel}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 block font-semibold">
                    Valid Until
                  </span>
                  <span className="font-bold text-[var(--app-ink)]">
                    {displayData.expiresAtText}
                  </span>
                </div>
              </div>

              {displayData.paymentId && (
                <div className="pt-2 text-[10px] text-stone-500 font-mono border-t border-amber-500/10">
                  Payment Reference: {displayData.paymentId}
                </div>
              )}
            </div>

            {/* THE PROMINENT AUTO-DEBIT GUARANTEE BOX */}
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 sm:p-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <h4 className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-200">
                  Will it auto-debit my card or UPI? (No · 100% One-Time Payment)
                </h4>
              </div>

              <div className="text-xs text-[var(--app-muted)] space-y-1.5 sm:pl-9 leading-relaxed">
                <p>
                  <strong className="text-[var(--app-ink)]">No, you will never be automatically charged.</strong> All Dhikrly memberships are strictly 100% one-time payments. We do not store your credit card, debit card, or UPI details, and we do not register recurring bank mandates or e-mandates.
                </p>
                <p>
                  When your pass concludes on <strong className="text-[var(--app-ink)]">{displayData.expiresAtText}</strong>, your account simply reverts to our free tier with zero charge. You will never be charged without your explicit manual renewal.
                </p>
              </div>
            </div>

            {/* Unlocked Features Summary */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Unlocked Companion Features ✨
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  'AI Quran Hifdh Voice & Memorization veiling',
                  'Local Masjid Iqāmah overrides & custom schedules',
                  'Spiritual Analytics & Annual Soul Reflections',
                  'Studio Haramayn Soundscape & Ambience mixer',
                  'Qadā missed prayer forecasting & pacing',
                  'AAOIFI Equity, Fund & Crypto Zakāt screener',
                  'Sacred Accent themes & JSON Spiritual backup export',
                  '1-for-1 Student of Knowledge Waqf (Sadaqah Jariyah)',
                ].map((feat, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-xl border border-[var(--app-line)] bg-stone-500/5 px-3 py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[11px] font-medium text-[var(--app-ink)] leading-tight">
                      {feat}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Actions inside Success View */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[var(--app-line)]">
              {isPro && !successInfo && (
                <button
                  type="button"
                  onClick={() => setShowStatusView(false)}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline text-center sm:text-left cursor-pointer"
                >
                  ← Change or Renew Plan
                </button>
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:ml-auto">
                <Link
                  href="/insights"
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--app-line)] px-4 py-2.5 text-xs font-bold text-[var(--app-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors no-underline text-center"
                >
                  <span>Open Insights</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-6 py-2.5 text-xs font-extrabold text-stone-950 shadow-md hover:from-amber-400 hover:to-amber-500 transition-all text-center cursor-pointer"
                >
                  <Crown className="h-4 w-4 fill-current" />
                  <span>Start Using Dhikrly Pro</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-7 space-y-5 min-w-0">
              {/* Freemium SaaS Value Proposition Banner */}
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 sm:p-4 text-xs transition-all min-w-0">
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                  <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-extrabold text-emerald-950 dark:text-emerald-200 text-xs sm:text-sm">
                        Core Worship is 100% Free Forever
                      </span>
                      <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Zero Ads · Zero Tracking
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--app-muted)] leading-relaxed break-words">
                      5 Daily Ṣalāh times, complete 114 Surahs Qur’an, Hisn al-Muslim Adhkār, and Qibla compass are completely free. Upgrade to <strong className="text-[var(--app-ink)]">Dhikrly Pro</strong> to unlock multi-device cloud synchronization, studio focus soundscapes, soul analytics, and 1-for-1 student sponsorship.
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        Instant Pro Activation
                      </span>
                      <span className="text-[var(--app-muted)] text-[10px]">·</span>
                      <span className="text-[11px] text-stone-500">100% One-Time Payment · No Auto-Debit</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Plan Selector Cards */}
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-3 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Select Your Membership Plan
                  </p>
                  <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--app-line)] bg-stone-100 dark:bg-white/5 p-0.5 text-[11px] font-bold shrink-0">
                    <button
                      type="button"
                      onClick={() => setRegion('IN')}
                      aria-pressed={region === 'IN'}
                      className={`rounded-lg px-2 py-0.5 transition-colors ${
                        region === 'IN'
                          ? 'bg-amber-500/20 text-amber-900 dark:text-amber-300 font-extrabold shadow-xs'
                          : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                      }`}
                      title="Switch to Indian Rupee (₹) pricing"
                    >
                      🇮🇳 INR (₹)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegion('GLOBAL')}
                      aria-pressed={region === 'GLOBAL'}
                      className={`rounded-lg px-2 py-0.5 transition-colors ${
                        region === 'GLOBAL'
                          ? 'bg-amber-500/20 text-amber-900 dark:text-amber-300 font-extrabold shadow-xs'
                          : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                      }`}
                      title="Switch to US Dollar ($) pricing"
                    >
                      🌐 USD ($)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 min-w-0">
                  {/* Annual Plan (Most Popular) */}
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('annual')}
                    className={`relative flex flex-col justify-between rounded-2xl border p-3.5 sm:p-4 text-left transition-all min-w-0 overflow-hidden ${
                      selectedPlan === 'annual'
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-400/40'
                        : dark
                          ? 'border-white/10 bg-white/[0.03] hover:border-white/20'
                          : 'border-stone-200 bg-stone-50/70 hover:border-stone-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[var(--app-ink)] break-words">Annual Pro</h3>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">Save 30% yearly</p>
                    </div>

                    <div className="mt-3 min-w-0">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">
                          {getPlan('annual').price}
                        </span>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                          {getPlan('annual').period}
                        </span>
                      </div>
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                        {getPlan('annual').subtext}
                      </p>
                    </div>
                  </button>

                  {/* Monthly Plan */}
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('monthly')}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 sm:p-4 text-left transition-all min-w-0 overflow-hidden ${
                      selectedPlan === 'monthly'
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-400/40'
                        : dark
                          ? 'border-white/10 bg-white/[0.03] hover:border-white/20'
                          : 'border-stone-200 bg-stone-50/70 hover:border-stone-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[var(--app-ink)] break-words">Monthly Pro</h3>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">Flexibility, 30 days access</p>
                    </div>

                    <div className="mt-3 min-w-0">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">
                          {getPlan('monthly').price}
                        </span>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                          {getPlan('monthly').period}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-400 mt-0.5">
                        {getPlan('monthly').subtext}
                      </p>
                    </div>
                  </button>

                  {/* Lifetime / Waqf Supporter */}
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('lifetime')}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 sm:p-4 text-left transition-all min-w-0 overflow-hidden ${
                      selectedPlan === 'lifetime'
                        ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-400/40'
                        : dark
                          ? 'border-white/10 bg-white/[0.03] hover:border-white/20'
                          : 'border-stone-200 bg-stone-50/70 hover:border-stone-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase">
                        <Sparkles className="h-2.5 w-2.5 shrink-0" />
                        <span>Lifetime Patron</span>
                      </div>
                      <h3 className="font-bold text-sm text-[var(--app-ink)] break-words">Waqf Supporter</h3>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">Pay once, own forever</p>
                    </div>

                    <div className="mt-3 min-w-0">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                          {getPlan('lifetime').price}
                        </span>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                          {getPlan('lifetime').period}
                        </span>
                      </div>
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-0.5 break-words">
                        {getPlan('lifetime').subtext}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Feature Checklist Comparison */}
              <div className="min-w-0">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
                  Included in Dhikrly Pro ✨
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 min-w-0">
                  {[
                    {
                      Icon: Mic,
                      title: 'AI Quran Voice & Hifdh Coach',
                      desc: 'Listens as you recite, conceals ayahs, and highlights mistakes in real time.',
                    },
                    {
                      Icon: Cloud,
                      title: 'Encrypted Cloud Sync',
                      desc: 'Sync prayer logs, tasbeeh counts, and custom du‘ās across all your devices.',
                    },
                    {
                      Icon: Headphones,
                      title: 'Studio Soundscape Studio',
                      desc: 'Multi-track mixer blending Makkah rain, Madinah wind, and studio reciters.',
                    },
                    {
                      Icon: LineChart,
                      title: 'Annual Reflections Report',
                      desc: 'Spotify-Wrapped-style spiritual analytics & shareable infographic cards.',
                    },
                    {
                      Icon: Scale,
                      title: 'Equity & Crypto Zakat Screener',
                      desc: 'Automated AAOIFI Shariah calculations for investment portfolios & 401(k).',
                    },
                    {
                      Icon: HeartHandshake,
                      title: '1-for-1 Student Waqf Giveback',
                      desc: 'Your membership funds a free Pro account for an Islamic student in need.',
                    },
                  ].map(({ Icon, title, desc }) => (
                    <div
                      key={title}
                      className={`flex items-start gap-2.5 sm:gap-3 rounded-2xl border p-3 sm:p-3.5 min-w-0 ${
                        dark ? 'border-white/[0.06] bg-black/20' : 'border-stone-200/60 bg-stone-50/60'
                      }`}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:bg-amber-400/20 dark:text-amber-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h5 className="text-xs font-bold text-[var(--app-ink)] break-words">{title}</h5>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight mt-0.5 break-words">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Halal Guarantee Banner with Auto-Debit Exemption */}
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 sm:p-4 text-xs min-w-0">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Our Halal & Ethical Commitment (No Auto-Debit)</span>
                </div>
                <p className="text-[11px] text-emerald-950 dark:text-emerald-200/90 leading-relaxed break-words">
                  Dhikrly is 100% ad-free and privacy-first. We never sell data. All memberships are strictly <strong>one-time payments with zero automatic recurring debits</strong>. Obligatory prayer times, basic Quran reading, and Hisn al-Muslim adhkār will remain <strong>free forever</strong>. Pro directly sustains server costs and authentic research.
                </p>
              </div>

              {/* Checkout Status Notification */}
              {checkoutStatus && (
                <div
                  className={`rounded-2xl border p-3.5 sm:p-4 text-xs font-semibold flex items-center gap-2.5 transition-all min-w-0 ${
                    checkoutStatus.isError
                      ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400'
                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {checkoutStatus.isError ? (
                    <X className="h-4 w-4 shrink-0 text-red-500" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span className="flex-1 break-words">{checkoutStatus.text}</span>
                </div>
              )}

              {/* Promo / Sponsor Code Toggle */}
              <div className="pt-2 border-t border-[var(--app-line)] min-w-0">
                {!showPromoField ? (
                  <button
                    type="button"
                    onClick={() => setShowPromoField(true)}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline break-words text-left"
                  >
                    Have a sponsor or VIP 1-Year promo code?
                  </button>
                ) : (
                  <form onSubmit={handleRedeem} className="space-y-2 min-w-0">
                    <label htmlFor="promo-input" className="block text-xs font-semibold text-stone-500">
                      Enter 1-Year Pro Promo Code
                    </label>
                    <div className="flex gap-2 min-w-0">
                      <input
                        id="promo-input"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="e.g. DHIKR-1YR-..."
                        className="flex-1 min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] px-3 py-2 text-xs text-[var(--app-ink)] outline-none uppercase font-mono"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-emerald-800 text-white dark:bg-emerald-400 dark:text-emerald-950 px-4 py-2 text-xs font-bold shrink-0"
                      >
                        Apply
                      </button>
                    </div>
                    {promoMessage && (
                      <p
                        className={`text-xs font-semibold break-words ${
                          promoMessage.isError ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {promoMessage.text}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>

            {/* Bottom CTA Bar */}
            <div className="p-3.5 sm:p-5 border-t border-[var(--app-line)] bg-[var(--app-surface)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 min-w-0">
              <div className="text-center sm:text-left min-w-0">
                <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <p className="text-xs font-bold text-[var(--app-ink)] truncate">
                    {getPlan(selectedPlan).targetText}
                  </p>
                </div>
                <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  100% One-Time Payment · No Auto-Debit · Instant Pro Activation
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Link
                    href="/pro"
                    onClick={onClose}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--app-line)] px-3 py-2.5 text-xs font-semibold text-[var(--app-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors no-underline text-center"
                  >
                    <span>Roadmap</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>

                  {isPro && (
                    <button
                      type="button"
                      onClick={deactivatePro}
                      className="rounded-2xl border border-red-500/30 px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-500/10 shrink-0"
                    >
                      Cancel Pro
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={isActivating}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-4 py-2.5 sm:py-3 text-xs font-extrabold text-stone-950 shadow-md hover:from-amber-400 hover:to-amber-500 active:scale-95 transition-all disabled:opacity-50 text-center cursor-pointer"
                >
                  <Crown className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {isActivating
                      ? 'Opening Checkout...'
                      : isPro
                        ? `Active: ${activeTier.toUpperCase()} Plan`
                        : selectedPlan === 'lifetime'
                          ? 'Claim Lifetime Waqf Pass'
                          : `Upgrade to ${getPlan(selectedPlan).title} (${getPlan(selectedPlan).price})`}
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
