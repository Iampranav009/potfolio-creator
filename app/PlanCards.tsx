import Link from 'next/link';
import type { BillingOffer } from '@/lib/billing';
import type { ReactNode } from 'react';

export function PlanCards({ current, offers = [], checkout }: {
  current?: 'free' | 'pro'; offers?: BillingOffer[]; checkout?: (offer: BillingOffer) => ReactNode;
}) {
  return <div className="plan-grid">
    <article className="marketing-card plan-card">
      <h3>Free</h3><strong>Free to use</strong><p>Create and publish up to three profiles.</p>
      <ul><li>Portfolio blocks and starter templates</li><li>Enquiries and subscriber collection</li><li>QR sharing and Insights</li></ul>
      {current === 'free' ? <p>Current plan</p> : !current && <Link className="button secondary" href="/auth?mode=signup">Get started free</Link>}
    </article>
    <article className="marketing-card plan-card pro">
      <h3>Pro</h3><p>Customize what clients see and keep a history of your published work.</p>
      <ul><li>Everything in Free</li><li>Hide platform branding</li><li>Premium templates</li><li>Version history and draft restore</li></ul>
      {current === 'pro' ? <p>Current plan</p> : <>
        {offers.map(offer => <div key={offer.id}><strong>{offer.price} / {offer.interval}</strong>
          {checkout?.(offer)}
        </div>)}
        {!current && <Link className="button primary" href="/studio/account">View Pro in Studio</Link>}
        {!offers.length && <p>Online checkout is currently unavailable.</p>}
      </>}
    </article>
  </div>;
}
