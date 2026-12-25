'use client';

import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { onDataCleared, watchForClearing } from '@/lib/clear-my-data';

/** "Clear my data" also empties the screen: the page is built anew, every calculator from its example. */
export function StartsOverOnClear({ children }: { children: ReactNode }) {
  const [times, setTimes] = useState(0);
  useEffect(() => {
    const stop = onDataCleared(() => setTimes((n) => n + 1));
    const stopWatching = watchForClearing();
    return () => {
      stop();
      stopWatching();
    };
  }, []);
  return <Fragment key={times}>{children}</Fragment>;
}
