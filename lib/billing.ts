import { createHmac, timingSafeEqual } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { z } from 'zod';

export function cashfreeConfig(): { app: string; secret: string; mode: 'sandbox' | 'production' } | null {
  const { CASHFREE_APP_ID: app, CASHFREE_SECRET_KEY: secret, CASHFREE_MODE: mode } = process.env;
  return app && secret && (mode === 'sandbox' || mode === 'production') ? { app, secret, mode } : null;
}

export async function cashfree<T>(path: string, schema: z.ZodType<T>, body?: object, key?: string) {
  const config = cashfreeConfig();
  if (!config) throw new Error('Cashfree is unconfigured');
  const host = config.mode === 'sandbox' ? 'https://sandbox.cashfree.com' : 'https://api.cashfree.com';
  const headers: Record<string, string> = {
    'x-client-id': config.app, 'x-client-secret': config.secret, 'x-api-version': '2026-01-01',
    accept: 'application/json', 'content-type': 'application/json',
  };
  if (key) headers['x-idempotency-key'] = key;
  const response = await fetch(host + '/pg' + path, {
    method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body),
    cache: 'no-store', signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new CashfreeError(response.status);
  return schema.parse(await response.json());
}

export class CashfreeError extends Error {
  constructor(readonly status: number) { super('Cashfree HTTP ' + status); }
}

const planSchema = z.object({
  plan_id: z.string(), plan_status: z.string(), plan_type: z.string(), plan_currency: z.string(),
  plan_interval_type: z.string(), plan_intervals: z.number(), plan_recurring_amount: z.number().positive(),
});

export const subscriptionSchema = z.object({
  subscription_id: z.string(), subscription_status: z.string(),
  subscription_session_id: z.string().nullish(),
  plan_details: z.object({ plan_id: z.string() }),
});

export const paymentSchema = z.object({
  subscription_id: z.string(), payment_id: z.string(), payment_status: z.string(), payment_type: z.string(),
  cf_payment_id: z.coerce.string(),
  payment_amount: z.number(), payment_schedule_date: z.string().nullish(), payment_initiated_date: z.string().nullish(),
});

export function isClosed(status: string) {
  return ['CANCELLED', 'CUSTOMER_CANCELLED', 'EXPIRED', 'COMPLETED', 'LINK_EXPIRED', 'CARD_EXPIRED'].includes(status);
}

export type BillingOffer = { id: string; price: string; interval: 'month' | 'year'; amount: number };

export async function billingOffers(): Promise<BillingOffer[]> {
  const config = cashfreeConfig();
  const plans = [
    [process.env.CASHFREE_PRO_MONTHLY_PLAN_ID, 'month'],
    [process.env.CASHFREE_PRO_YEARLY_PLAN_ID, 'year'],
  ] as const;
  if (!config || !process.env.NEXT_PUBLIC_SITE_URL) return [];
  const results = await Promise.all(plans.flatMap(([id, interval]) => id ? [
    unstable_cache(async (): Promise<BillingOffer | null> => {
      const plan = await cashfree('/plans/' + encodeURIComponent(id), planSchema);
      if (plan.plan_id !== id || plan.plan_status !== 'ACTIVE' || plan.plan_type !== 'PERIODIC'
        || plan.plan_currency !== 'INR' || plan.plan_intervals !== 1 || plan.plan_interval_type.toLowerCase() !== interval) return null;
      const price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(plan.plan_recurring_amount);
      return { id, price, interval, amount: plan.plan_recurring_amount };
    }, ['cashfree-pro-plan', config.mode, config.app, id, interval], { revalidate: 300 })().catch(() => {
      console.error('Could not load Cashfree billing plan.');
      return null;
    }),
  ] : []));
  return results.filter((offer): offer is BillingOffer => !!offer);
}

export function validCashfreeSignature(raw: string, timestamp: string, signature: string, secret: string) {
  if (!/^\d{13}$/.test(timestamp)) return false;
  const expected = createHmac('sha256', secret).update(timestamp + raw).digest('base64');
  const supplied = Buffer.from(signature);
  return supplied.length === expected.length && timingSafeEqual(supplied, Buffer.from(expected));
}

export function paidPeriodEnd(date: string, interval: string) {
  const charge = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? date + 'T00:00:00+05:30'
    : /(?:Z|[+-]\d{2}:?\d{2})$/i.test(date) ? date : date + '+05:30');
  if (!Number.isFinite(charge.getTime())) throw new Error('Invalid Cashfree charge date');
  const istOffsetMs = 330 * 60_000;
  charge.setTime(charge.getTime() + istOffsetMs);
  const day = charge.getUTCDate();
  charge.setUTCDate(1);
  charge.setUTCMonth(charge.getUTCMonth() + (interval === 'year' ? 12 : 1));
  const last = new Date(Date.UTC(charge.getUTCFullYear(), charge.getUTCMonth() + 1, 0)).getUTCDate();
  charge.setUTCDate(Math.min(day, last));
  return new Date(charge.getTime() - istOffsetMs).toISOString();
}
