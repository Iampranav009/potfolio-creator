'use client';

import { useEffect, useRef } from 'react';

export function ViewTracker({ handle }: { handle: string }) {
  const tracked = useRef('');
  useEffect(() => {
    if (tracked.current === handle) return;
    tracked.current = handle;
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const source = referrer && referrer.origin !== location.origin ? referrer.origin : null;
    fetch('/api/visit/' + handle, { method: 'POST', keepalive: true, body: JSON.stringify({ source }) }).catch(() => {});
  }, [handle]);
  return null;
}
