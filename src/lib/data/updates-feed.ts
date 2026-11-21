import { PUBLISHER, SITE_URL } from '@/lib/site';
import { UPDATES, newestUpdateDate, updateAnchor } from '@/lib/data/updates';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stamp = (date: string): string => `${date}T00:00:00Z`;

export function updatesFeed(): string {
  const entries = UPDATES.map(
    (event) => `  <entry>
    <id>${esc(`${SITE_URL}/updates#${updateAnchor(event)}`)}</id>
    <title>${esc(event.title)}</title>
    <link rel="alternate" href="${esc(`${SITE_URL}/updates#${updateAnchor(event)}`)}"/>
    <updated>${stamp(event.date)}</updated>
    <summary>${esc(event.summary)}</summary>
  </entry>`,
  ).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${esc(`${SITE_URL}/updates`)}</id>
  <title>FIREPath Updates</title>
  <link rel="self" type="application/atom+xml" href="${esc(`${SITE_URL}/updates.xml`)}"/>
  <link rel="alternate" type="text/html" href="${esc(`${SITE_URL}/updates`)}"/>
  <updated>${stamp(newestUpdateDate())}</updated>
  <author><name>${esc(PUBLISHER.name)}</name></author>
${entries}
</feed>
`;
}
