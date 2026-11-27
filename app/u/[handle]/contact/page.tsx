import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { enquiryNotificationRecipient, publishedProfile } from '@/lib/data';
import { sendEnquiryEmail } from '@/lib/enquiry-email';
import { handleSchema } from '@/lib/profile';
import { database } from '@/lib/supabase/server';

const enquiry = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()),
  message: z.string().trim().min(10).max(2000),
  budget: z.string().trim().max(80).nullable(),
  service: z.string().trim().max(120).nullable(),
});

export default async function Contact({ params, searchParams }: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) notFound();
  const profile = await publishedProfile(handle);
  if (!profile?.enquiriesEnabled) notFound();
  const path = '/u/' + handle + '/contact';
  const { status } = await searchParams;

  async function submit(form: FormData) {
    'use server';
    if (form.get('website')) redirect(path + '?status=sent');
    const input = enquiry.safeParse({ name: form.get('name'), email: form.get('email'), message: form.get('message'),
      budget: form.get('budget'), service: form.get('service') });
    if (!input.success) redirect(path + '?status=invalid');
    const { name, email, message, budget, service } = input.data;
    const { data, error } = await database().rpc('portfolio_submit_enquiry', {
      profile_handle: handle, sender_name: name, sender_email: email, body: message,
      project_budget: budget || null, requested_service: service || null,
    });
    if (data === 'closed') notFound();
    const { RESEND_API_KEY: key, PORTFOLIO_ENQUIRY_FROM: from, NEXT_PUBLIC_SITE_URL: site } = process.env;
    if (!error && data === 'sent' && key && from && site) {
      after(async () => {
        try {
          if (!(await publishedProfile(handle))?.enquiryEmailEnabled) return;
          const recipient = await enquiryNotificationRecipient(handle);
          if (recipient) await sendEnquiryEmail({ key, from, site }, recipient);
        } catch {
          console.error('Portfolio enquiry email notification failed', { handle });
        }
      });
    }
    redirect(path + '?status=' + (!error && (data === 'sent' || data === 'limited') ? data : 'failed'));
  }

  return <main className="info-page">
    <Link href={'/u/' + handle}>Back to @{handle}</Link>
    <h1>Contact {profile.name}</h1>
    {status === 'sent' ? <p role="status">Your enquiry was sent.</p> : <form action={submit}>
      {status === 'limited' && <p role="alert">Too many enquiries. Try again later.</p>}
      {status === 'invalid' && <p role="alert">Check the form fields and try again.</p>}
      {status === 'failed' && <p role="alert">Your enquiry could not be sent. Try again.</p>}
      <label>Name<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      {profile.enquiryAskService && <label>Service needed (optional)<input name="service" maxLength={120} /></label>}
      {profile.enquiryAskBudget && <label>Project budget (optional)<input name="budget" maxLength={80} /></label>}
      <label>Message<textarea name="message" minLength={10} maxLength={2000} rows={5} required /></label>
      <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p>Your submission will be shared with {profile.name}.</p>
      <button className="button primary">Send enquiry</button>
    </form>}
  </main>;
}
