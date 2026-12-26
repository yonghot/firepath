import { trackEvent } from '@/lib/analytics';

export const partnerName = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]+/g, '_');

export function trackPartnerClick(url: string, partner: string, place: 'advisor' | 'button' | 'table' | 'sponsor'): void {
  let link_domain = 'unknown';
  try {
    link_domain = new URL(url).hostname || 'tel';
  } catch {
    // The owner's setting may be no full address; the click still counts.
  }
  trackEvent('outbound_click', { link_domain, link_type: 'affiliate', partner, place });
}
