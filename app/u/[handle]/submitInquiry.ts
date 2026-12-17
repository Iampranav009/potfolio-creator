'use server';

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
  const input = z.object({
    name: z.string().trim().min(profile.enquiryOptionalName ? 0 : 1).max(100),
    email: z.string().trim().max(254).pipe(profile.enquiryOptionalEmail ? z.email().or(z.literal('')) : z.email()),
    phone: z.string().trim().max(30).refine(v => (!v && !profile.enquiryRequirePhone) ||
      (/^\+?[0-9 ()-]+$/.test(v) && /^[0-9]{7,15}$/.test(v.replace(/\D/g, '')))),
    message: z.string().trim().min(10).max(2000),
    budget: z.string().trim().max(80).optional(),
    service: z.string().trim().max(120).optional(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) return 'Check your details. Use 7–15 digits for phone and at least 10 characters for your message.';
  const { name, email, phone, message, budget, service } = input.data;
  if (service && profile.enquiryOptions?.length && !profile.enquiryOptions.includes(service)) return 'Choose a listed service.';
  const { data, error } = await database().rpc('portfolio_submit_inquiry', {
    profile_handle: handle, sender_name: name || null, sender_email: email || null,
    sender_phone: phone || null, body: message, project_budget: budget || null, requested_service: service || null,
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
