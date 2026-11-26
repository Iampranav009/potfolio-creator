'use client';

import { useEffect, useRef, useState } from 'react';

export function Screen({ screen, data }: { screen: 'editor' | 'ops'; data: Record<string, unknown> }) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let unmount: (() => void) | undefined;
    // Vite builds this browser-only module before Next.js starts.
    // @ts-expect-error The generated client bundle has no declaration file.
    import('../.svelte-build/screens.js').then(({ mountScreen }) => {
      if (!disposed && root.current) unmount = mountScreen(root.current, screen, data);
    }).catch((error: unknown) => {
      console.error('Could not load the Portfolio Link screen.', error);
      if (!disposed) setFailed(true);
    });
    return () => { disposed = true; unmount?.(); };
  }, [screen, data]);

  return <><div ref={root} />{failed && <p className="banner error" role="alert">Couldn’t load this screen. Refresh to try again.</p>}</>;
}
