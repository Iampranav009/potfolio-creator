export async function sendEnquiryEmail(config: { key: string; from: string; site: string }, recipient: string, send = fetch) {
  const inbox = new URL('/studio/enquiries', config.site);
  const response = await send('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: config.from,
      to: [recipient],
      subject: 'New Portfolio Link enquiry',
      text: 'You have a new enquiry. Open your Studio inbox: ' + inbox.href,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Email provider returned HTTP ' + response.status);
}
