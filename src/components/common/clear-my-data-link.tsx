'use client';

import { useState } from 'react';
import { clearAllCalculatorData } from '@/hooks/use-calculator-persistence';
import { countClearing } from '@/lib/clear-my-data';
import { toast } from 'sonner';

export function ClearMyDataLink({ className }: { className?: string }) {
  const [cleared, setCleared] = useState(false);

  const handleClick = () => {
    clearAllCalculatorData();
    countClearing();
    setCleared(true);
    setTimeout(() => setCleared(false), 2500);
    toast.success('Saved calculator data cleared.');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        className ??
        'flex min-h-11 items-center text-left text-sm text-muted-foreground hover:text-foreground transition-colors duration-200'
      }
    >
      {cleared ? 'Data cleared' : 'Clear my saved calculator data'}
    </button>
  );
}
