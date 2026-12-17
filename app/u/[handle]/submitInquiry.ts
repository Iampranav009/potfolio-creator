'use server';

import { inquiryFields, readInquiry } from '@/lib/inquiry-fields';
import { after } from 'next/server';
import { z } from 'zod';
import { enquiryNotificationRecipient, publishedProfile } from '@/lib/data';
import { sendEnquiryEmail } from '@/lib/enquiry-email';
import { handleSchema } from '@/lib/profile';
import { database } from '@/lib/supabase/server';

export async function submitInquiry(handle: string, previous: string, form: FormData) {
  if (form.get('website')) return 'sent';
  const profile = handleSchema.safeParse(handle).success && await publishedProfile(handle);
  if (!profile || !profile.enquiriesEnabled) return 'This form is closed.';
  const parsed = readInquiry(inquiryFields(profile), form);
  if (!parsed.answers) return parsed.error!;
  const value = (id: string) => {
    const answer = parsed.answers.find(a => a.id === id)?.value;
    return typeof answer === 'string' ? answer : '';
  };
  const { data, error } = await database().rpc('portfolio_submit_custom_inquiry', {
    profile_handle: handle, sender_name: value('name') || null, sender_email: value('email') || null,
    sender_phone: value('phone') || null, body: value('message') || 'No message provided.',
    project_budget: value('budget') || null, requested_service: value('service') || null,
    field_answers: parsed.answers,
  });
  if (data === 'limited') return 'Too many enquiries. Try again later.';
  if (error || !z.uuid().safeParse(data).success) return 'Could not send. Refresh and try again.';
  const { RESEND_API_KEY: key, PORTFOLIO_ENQUIRY_FROM: from, NEXT_PUBLIC_SITE_URL: site } = process.env;
  if (key && from && site) {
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
  return 'sent';
}
