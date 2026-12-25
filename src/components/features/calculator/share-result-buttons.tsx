'use client';

import { useState, useSyncExternalStore } from 'react';
import { Copy, Check, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';
import { shareUrl } from '@/lib/engine/url-state';
import { useCalculatorStore } from '@/stores/calculator.store';
import { toast } from 'sonner';

/** Stable calc_type slug — mirrors CALC_TYPE in calculator-client.tsx / result-client.tsx. */
const CALC_TYPE = 'fire_timeline';
const emptySubscribe = (): (() => void) => () => {};

function useWebShareAvailable(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false,
  );
}

export function ShareResultButtons({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const input = useCalculatorStore((s) => s.input);
  const canWebShare = useWebShareAvailable();

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(input));
      setCopied(true);
      toast.success('Link copied to clipboard!');
      trackEvent('result_share', { calc_type: CALC_TYPE, method: 'copy_link' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const handleWebShare = async () => {
    try {
      await navigator.share({
        title: 'My FIRE timeline — FIREPath',
        text: 'See my FIRE (Financial Independence, Retire Early) timeline on FIREPath.',
        url: shareUrl(input),
      });
      trackEvent('result_share', { calc_type: CALC_TYPE, method: 'web_share' });
    } catch {
      // User cancelled the share sheet or the API errored — not a failure to report.
    }
  };

  return (
    <div className={`flex gap-2 ${className ?? ''}`}>
      <Button variant="ghost" className="text-sm" onClick={handleCopyLink} aria-label="Copy link to this result">
        {copied ? (
          <Check className="h-4 w-4 mr-1" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4 mr-1" aria-hidden="true" />
        )}
        {copied ? 'Copied!' : 'Copy link'}
      </Button>
      {canWebShare && (
        <Button variant="ghost" className="text-sm" onClick={handleWebShare} aria-label="Share this result">
          <Share2 className="h-4 w-4 mr-1" aria-hidden="true" />
          Share
        </Button>
      )}
    </div>
  );
}
