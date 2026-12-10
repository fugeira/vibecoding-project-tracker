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

// ---------- Copy Context (M10): a Markdown briefing to paste into an AI chat ----------

const TYPE_LABELS = { feature: 'Feature', bug: 'Bug' };
// Same labels as the board columns (STAGES in App.jsx).
const STATUS_LABELS = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  review: 'Review',
  done: 'Done',
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const HEADING_LINE = /^(#{1,6})(?:\s.*)?$/; // "## Title" or a bare "##"; "#hashtag" is not a heading
const FENCE_LINE = /^\s*```/;

/**
 * Removes headings that have nothing under them (blank, or only empty sub-headings), so a half-filled
 * template does not paste as "## Tried so far" with no text after it. Everything else is kept as written.
 * Lines inside ``` code fences are never treated as headings.
 */
export function pruneEmptySections(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');

  let inFence = false;
  const kinds = lines.map((line) => {
    if (FENCE_LINE.test(line)) {
      inFence = !inFence;
      return { kind: 'content' };
    }
    if (inFence) return { kind: 'content' };
    const heading = HEADING_LINE.exec(line);
    if (heading) return { kind: 'heading', level: heading[1].length };
    return { kind: line.trim() ? 'content' : 'blank' };
  });

  const kept = [];
  lines.forEach((line, index) => {
    const info = kinds[index];
    if (info.kind === 'heading') {
      // A heading owns everything up to the next heading of the same or a higher level.
      let hasContent = false;
      for (let next = index + 1; next < lines.length; next += 1) {
        const other = kinds[next];
        if (other.kind === 'heading' && other.level <= info.level) break;
        if (other.kind === 'content') {
          hasContent = true;
          break;
        }
      }
      if (!hasContent) return;
    }
    kept.push(line);
  });

  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * "AI-Ready": the task has real Context to hand to an AI teammate. Context that is only blank
 * template headings does not count, the same rule Copy Context uses when it leaves empty sections out.
 */
export function hasAiContext(task) {
  return pruneEmptySections(text(task.context)) !== '';
}

/**
 * Builds the briefing for one task. Accepts a saved task or the modal's live form values:
 * '' and null both mean "not set", and sections with nothing in them are left out entirely.
 *
 *   # Title
 *
 *   - **Type:** Bug
 *   - **Status:** In Progress
 *   - **Assignee:** Claude Code
 *   - **Due:** 2026-12-15
 *   - **AI tool:** Claude
 *
 *   ## Description
 *   ...
 *
 *   ## Context
 *   ...the Context field as written, minus empty headings...
 */
export function buildContextBriefing(task) {
  const parts = [`# ${text(task.title) || 'Untitled task'}`];

  const meta = [
    ['Type', TYPE_LABELS[task.type]],
    ['Status', STATUS_LABELS[task.status]],
    ['Assignee', text(task.assignee)],
    ['Due', text(task.dueDate)],
    ['AI tool', text(task.contextTool)],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `- **${label}:** ${value}`);
  if (meta.length) parts.push(meta.join('\n'));

  const description = text(task.description);
  if (description) parts.push(`## Description\n\n${description}`);

  const context = pruneEmptySections(text(task.context));
  if (context) parts.push(`## Context\n\n${context}`);

  return `${parts.join('\n\n')}\n`;
}
