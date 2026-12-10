/**
 * Deliverable Anchor Board data and link rules (M11). Plain JS, no React, so it can be tested alone.
 *
 * Shape follows PRD §5:  Anchor = { id, label, url: string | null }
 */

export const DELIVERABLES = [
  { id: 'presentation', label: 'Presentation', eyebrow: 'Shape the story' },
  { id: 'demo', label: 'Demo', eyebrow: 'Make it tangible' },
  { id: 'report', label: 'Report', eyebrow: 'Capture the thinking' },
  { id: 'documentation', label: 'Documentation', eyebrow: 'Make it repeatable' },
];

/** True only for a real http:// or https:// address. Anything else is never turned into a link. */
export function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!/^https?:\/\//i.test(text) || /\s/.test(text)) return false;
  try {
    const url = new URL(text);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

// A bare web address such as "example.com", "www.site.dev/page" or "example.com:8080/x".
const BARE_ADDRESS = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]\S*)?$/i;

/**
 * Tidies a link when the user leaves the field: trims it, and adds https:// to a bare address.
 * Returns '' for empty input. Anything that is still not an http(s) link is returned as typed,
 * so no text is ever lost; it simply is not treated as a link.
 */
export function normalizeUrl(raw) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return '';
  if (isHttpUrl(text)) return text;
  if (BARE_ADDRESS.test(text) && isHttpUrl(`https://${text}`)) return `https://${text}`;
  return text;
}

/** Turns whatever was saved into exactly four anchors in order; bad or missing data becomes null. */
export function toAnchors(stored) {
  const saved = Array.isArray(stored) ? stored : [];
  return DELIVERABLES.map(({ id, label }) => {
    const match = saved.find((anchor) => anchor && anchor.id === id);
    const url = typeof match?.url === 'string' && match.url.trim() ? match.url : null;
    return { id, label, url };
  });
}
