/**
 * Helpers for the task Context field (M9).
 * Plain JS with no React, so the rules can be tested on their own.
 */

// Starter text for a NEW task. Existing tasks keep whatever context they already have (often none).
export const CONTEXT_TEMPLATE = `## Background

## Constraints

## Tried so far

## Pick up
`;

// Allowed values for Task.contextTool (PRD §5). An empty choice is stored as null.
export const AI_TOOLS = ['Claude', 'ChatGPT', 'Cursor', 'Lovable', 'Replit', 'Other'];

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Short relative time for the "last updated" hint: "just now", "5 min ago", "2 h ago", "3 d ago",
 * and a plain date once it is a week or more old. Returns '' for a missing or invalid timestamp.
 * A timestamp slightly ahead of `now` (the clock ticks once a minute) counts as "just now".
 */
export function formatRelative(iso, now = new Date()) {
  if (!iso) return '';
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';

  const age = Math.max(0, now - then);
  if (age < MINUTE) return 'just now';
  if (age < HOUR) return `${Math.floor(age / MINUTE)} min ago`;
  if (age < DAY) return `${Math.floor(age / HOUR)} h ago`;
  if (age < 7 * DAY) return `${Math.floor(age / DAY)} d ago`;

  const sameYear = then.getFullYear() === now.getFullYear();
  return then.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}
