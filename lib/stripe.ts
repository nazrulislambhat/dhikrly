import Stripe from 'stripe';
import { PricingPlanId, PricingRegion, REGIONAL_PRICING } from './pricing';
import type { ProTier } from './proStorage';

/**
 * Plan amounts in smallest currency subunits:
 * - INR: paise (1 INR = 100 paise)
 *   annual: ₹1,199 -> 119900
 *   monthly: ₹149 -> 14900
 *   lifetime: ₹2,499 -> 249900
 *
 * - USD: cents (1 USD = 100 cents)
 *   annual: $24.99 -> 2499
 *   monthly: $2.99 -> 299
 *   lifetime: $49.99 -> 4999
 */
export const STRIPE_PLAN_SUBUNITS: Record<PricingRegion, Record<PricingPlanId, number>> = {
  IN: {
    annual: 119900,
    monthly: 14900,
    lifetime: 249900,
  },
  GLOBAL: {
    annual: 2499,
    monthly: 299,
    lifetime: 4999,
  },
};

export interface StripeConfig {
  publishableKey: string;
  secretKey: string;
  webhookSecret?: string;
  isConfigured: boolean;
}

/**
 * Reads Stripe configuration from environment variables.
 */
export function getStripeConfig(): StripeConfig {
  const publishableKey =
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
    process.env.STRIPE_PUBLISHABLE_KEY ||
    '';
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

  const isConfigured = Boolean(
    publishableKey &&
      secretKey &&
      !publishableKey.includes('placeholder') &&
      !publishableKey.includes('your-publishable-key') &&
      !publishableKey.includes('pk_test_placeholder') &&
      !secretKey.includes('placeholder') &&
      !secretKey.includes('your-secret-key') &&
      !secretKey.includes('sk_test_placeholder')
  );

  return {
    publishableKey,
    secretKey,
    webhookSecret: webhookSecret || undefined,
    isConfigured,
  };
}

let stripeClientInstance: Stripe | null = null;

/**
 * Returns a singleton Stripe client instance initialized with the server secret key.
 */
export function getStripeClient(): Stripe {
  const { secretKey, isConfigured } = getStripeConfig();
  if (!isConfigured || !secretKey) {
    throw new Error(
      'Stripe credentials are not configured. Please add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY to your environment variables.'
    );
  }

  if (!stripeClientInstance) {
    stripeClientInstance = new Stripe(secretKey, {
      typescript: true,
    });
  }

  return stripeClientInstance;
}

/**
 * Resets the Stripe client singleton (useful in unit tests).
 */
export function resetStripeClient(): void {
  stripeClientInstance = null;
}

/**
 * Calculates subscription expiry date based on plan tier.
 * Returns ISO string date or undefined for lifetime passes.
 */
export function calculateTierExpiry(
  planId: PricingPlanId,
  startDate = new Date()
): string | undefined {
  if (planId === 'lifetime') return undefined;

  const expiry = new Date(startDate);
  if (planId === 'monthly') {
    expiry.setMonth(expiry.getMonth() + 1);
  } else if (planId === 'annual') {
    expiry.setFullYear(expiry.getFullYear() + 1);
  }
  return expiry.toISOString();
}

/**
 * Returns currency subunit amount and currency code for a given plan and region.
 */
export function getPlanSubunits(
  region: PricingRegion,
  planId: PricingPlanId
): { amount: number; currency: 'inr' | 'usd' } {
  const plan = REGIONAL_PRICING[region]?.[planId] || REGIONAL_PRICING.GLOBAL[planId];
  const subunits =
    STRIPE_PLAN_SUBUNITS[region]?.[planId] ??
    STRIPE_PLAN_SUBUNITS.GLOBAL[planId];

  return {
    amount: subunits,
    currency: plan.currency.toLowerCase() as 'inr' | 'usd',
  };
}

export interface CreateCheckoutSessionParams {
  planId: PricingPlanId;
  region: PricingRegion;
  origin: string;
  userId?: string;
  userEmail?: string;
  customerId?: string;
  successUrl?: string;
  cancelUrl?: string;
}

/**
 * Creates a Stripe Checkout Session for either:
 * - Recurring subscription ('annual' or 'monthly') with automated renewal and self-serve management
 * - One-time payment ('lifetime') with zero auto-debit
 */
export async function createStripeCheckoutSession({
  planId,
  region,
  origin,
  userId,
  userEmail,
  customerId,
  successUrl,
  cancelUrl,
}: CreateCheckoutSessionParams): Promise<Stripe.Checkout.Session> {
  const stripe = getStripeClient();
  const plan = REGIONAL_PRICING[region]?.[planId] || REGIONAL_PRICING.GLOBAL[planId];
  const { amount, currency } = getPlanSubunits(region, planId);

  const isSubscription = planId === 'annual' || planId === 'monthly';
  const mode: Stripe.Checkout.SessionCreateParams.Mode = isSubscription ? 'subscription' : 'payment';

  const defaultSuccessUrl = `${origin}/pro?session_id={CHECKOUT_SESSION_ID}&status=success`;
  const defaultCancelUrl = `${origin}/pro?canceled=true`;

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = {
    price_data: {
      currency,
      unit_amount: amount,
      product_data: {
        name: `Dhikrly Pro: ${plan.title}`,
        description: `${plan.description} · ${plan.subtext}`,
        images: [`${origin}/icons/icon-192.png`],
      },
      ...(isSubscription
        ? {
            recurring: {
              interval: planId === 'annual' ? 'year' : 'month',
            },
          }
        : {}),
    },
    quantity: 1,
  };

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode,
    allow_promotion_codes: true,
    line_items: [lineItem],
    success_url: successUrl || defaultSuccessUrl,
    cancel_url: cancelUrl || defaultCancelUrl,
    metadata: {
      planId,
      region,
      userId: userId || '',
    },
    ...(customerId ? { customer: customerId } : {}),
    ...(!customerId && userEmail ? { customer_email: userEmail } : {}),
    ...(isSubscription
      ? {
          subscription_data: {
            metadata: {
              planId,
              region,
              userId: userId || '',
            },
          },
        }
      : {}),
  };

  return stripe.checkout.sessions.create(sessionParams);
}

/**
 * Creates a Stripe Billing Portal session for self-serve cancellation and payment updates.
 */
export async function createStripeBillingPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string;
  returnUrl: string;
}): Promise<Stripe.BillingPortal.Session> {
  const stripe = getStripeClient();
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
}

