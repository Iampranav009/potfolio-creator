'use client';

import { useEffect, useRef } from 'react';

export function ViewTracker({ handle }: { handle: string }) {
  const tracked = useRef('');
  useEffect(() => {
    if (tracked.current === handle) return;
    tracked.current = handle;
    fetch('/api/visit/' + handle, { method: 'POST', keepalive: true }).catch(() => {});
  }, [handle]);
  return null;
}
