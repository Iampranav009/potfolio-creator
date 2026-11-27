'use client';

import { useRef, useState } from 'react';
import { Copy, Ellipsis, Mail, Share2, X } from 'lucide-react';
import { siFacebook, siInstagram, siReddit, siTelegram, siWhatsapp, siX } from 'simple-icons';

import { linkedIn } from '@/lib/link-icons';

export function ShareMenu({ title, url, page = false, qrPath, socials = [] }: {
  title: string; url: string; page?: boolean; qrPath?: string; socials?: { label: string; url: string }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [nativeShare, setNativeShare] = useState(false);
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const channels = [
    ['WhatsApp', 'https://wa.me/?text=' + encoded, siWhatsapp],
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encoded, siFacebook],
    ['Instagram', 'https://www.instagram.com/', siInstagram],
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encoded, linkedIn],
    ['X', 'https://twitter.com/intent/tweet?text=' + text + '&url=' + encoded, siX],
    ['Telegram', 'https://t.me/share/url?url=' + encoded + '&text=' + text, siTelegram],
    ['Reddit', 'https://www.reddit.com/submit?url=' + encoded + '&title=' + text, siReddit],
    ['Email', 'mailto:?subject=' + text + '&body=' + encoded, null],
  ] as const;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Link copied.');
    } catch {
      address.current?.select();
      setMessage('Select and copy the address.');
    }
  }

  return <>
    <button type="button" className={page ? 'public-share-button' : 'link-share-button'} aria-haspopup="dialog"
      aria-label={page ? 'Share this profile' : 'Share ' + title} onClick={() => { setMessage(''); setNativeShare(typeof navigator.share === 'function'); dialog.current?.showModal(); }}>
      <Ellipsis size={19} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="share-dialog" aria-label={page ? 'Share this profile' : 'Share ' + title}>
      <form method="dialog" className="share-close"><button className="public-share-button" aria-label="Close sharing"><X size={20} /></button></form>
      <h2>{page ? 'Share this profile' : 'Share this link'}</h2>
      <p className="share-title">{title}</p>
      <div className="share-copy">
        <input ref={address} readOnly value={url} aria-label="Share URL" />
        <button type="button" className="button primary" onClick={copy}><Copy size={16} /> Copy link</button>
      </div>
      {qrPath && <p><a className="button secondary" href={qrPath} download>Download QR code</a></p>}
      <div className="share-channels share-channel-icons">
        {channels.map(([label, href, icon]) => {
          const name = label === 'Instagram' ? 'Copy link and open Instagram' : label;
          return <a key={label} href={href} target={label === 'Email' ? undefined : '_blank'} rel="noopener noreferrer"
            onClick={label === 'Instagram' ? copy : undefined} aria-label={name} title={name}>
            {icon ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill={label === 'X' ? 'currentColor' : '#' + icon.hex} /></svg>
              : <Mail aria-hidden="true" />}
          </a>;
        })}
      </div>
      {socials.length > 0 && <div className="share-creator-socials"><h3>Creator’s social profiles</h3>
        <div className="share-channels">{socials.map(({ label, url }, index) =>
          <a key={index} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}</div>
      </div>}
      {nativeShare && <button type="button" className="button secondary" onClick={async () => {
        try { await navigator.share({ title, url }); }
        catch (error) { if (!(error instanceof Error) || error.name !== 'AbortError') setMessage('Device sharing is unavailable. You can copy the link.'); }
      }}><Share2 size={16} /> More sharing options</button>}
      <p className="share-feedback" aria-live="polite">{message}</p>
    </dialog>
  </>;
}
