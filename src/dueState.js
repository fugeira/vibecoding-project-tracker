/**
 * Due-date states for task cards (M8 due-tint).
 *
 * Uses only the existing `dueDate` ('YYYY-MM-DD') and `status`. A task is due at the END of its
 * due day (23:59:59.999, local time), so a task due today is not late until midnight.
 *
 *   done     status is 'done'                      -> always neutral, even if the date has passed
 *   alarm    the due day is over, not done         -> past due
 *   warning  less than 24 hours left, not done     -> in practice: due today
 *   calm     24 hours or more left, not done       -> covers "more than 2 days out" and the
 *                                                     24-48 hour window (due tomorrow), so
 *                                                     there are never more than four states
 *   null     no due date                           -> no chip
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function parseParts(iso) {
  if (typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  return { y, m, d };
}

/** Local midnight at the start of the given ISO day. */
function startOfDay(parts) {
  return new Date(parts.y, parts.m - 1, parts.d);
}

/** Local 23:59:59.999 at the end of the given ISO day. */
function endOfDay(parts) {
  return new Date(parts.y, parts.m - 1, parts.d, 23, 59, 59, 999);
}

export function formatDate(iso) {
  const parts = parseParts(iso);
  if (!parts) return '';
  return startOfDay(parts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Whole calendar days from today to the due day (negative = past). Rounds so DST shifts don't matter. */
function calendarDaysUntil(parts, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((startOfDay(parts) - today) / DAY_MS);
}

/** @returns {'done'|'alarm'|'warning'|'calm'|null} */
export function getDueState(task, now = new Date()) {
  const parts = parseParts(task.dueDate);
  if (!parts) return null;
  if (task.status === 'done') return 'done';

  const remaining = endOfDay(parts) - now;
  if (remaining < 0) return 'alarm';
  if (remaining < DAY_MS) return 'warning';
  return 'calm';
}

/**
 * State plus the text to show.
 * @returns {{state: 'done'|'alarm'|'warning'|'calm', label: string, title: string}|null}
 */
export function getDueInfo(task, now = new Date()) {
  const state = getDueState(task, now);
  if (!state) return null;

  const parts = parseParts(task.dueDate);
  const date = formatDate(task.dueDate);
  const days = calendarDaysUntil(parts, now);

  switch (state) {
    case 'done':
      return { state, label: `Due ${date}`, title: `Done. Was due ${date}.` };
    case 'alarm': {
      const late = Math.abs(days);
      return {
        state,
        label: `Overdue ${late}d`,
        title: `Past due: was due ${date} (${late} ${late === 1 ? 'day' : 'days'} ago).`,
      };
    }
    case 'warning':
      return { state, label: 'Due today', title: `Due today, ${date}. Less than 24 hours left.` };
    default:
      // Always the date, never "tomorrow": it is shorter, so it never crowds the owner badge.
      return {
        state,
        label: `Due ${date}`,
        title: days === 1 ? `Due tomorrow, ${date}.` : `Due ${date}.`,
      };
  }
}
