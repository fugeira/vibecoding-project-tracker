import { useState, useEffect } from 'react';

/**
 * VibeFlow — Kanban board for vibecoding tasks.
 *
 * Milestone status:
 *   - M4  data-model    : done here (task model, localStorage, four-column board).
 *   - M5  crud-modal    : TODO M5 — add / edit / delete modal.
 *   - M6  tag-style     : basic type tag + stripe shown; refine in M6.
 *   - M7  task-owner    : basic owner badge shown; handoff dropdown is TODO M7.
 *   - M8  due-tint      : due date shown as plain text; TODO M8 adds tinting.
 *   - M9  context       : fields exist on the model; TODO M9 adds the modal field.
 *   - M10 copy-prompt   : TODO M10.
 *   - M11 project-deliverables : TODO M11 — Anchor Board above the board.
 */

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {'feature'|'bug'} type
 * @property {'todo'|'in-progress'|'review'|'done'} status
 * @property {string} assignee             One of TEAM.
 * @property {string|null} dueDate         ISO 'YYYY-MM-DD'
 * @property {string} createdDate          ISO 'YYYY-MM-DD'
 * @property {string} context              M9: briefing for the next AI teammate.
 * @property {string|null} contextTool     M9: 'Claude' | 'ChatGPT' | 'Cursor' | 'Lovable' | 'Replit' | 'Other'
 * @property {string|null} contextUpdatedAt M9: ISO timestamp set on save.
 */

// The four columns of the board, in render order.
// Use these IDs everywhere — do not invent new ones.
export const STAGES = [
  { id: 'todo',        label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'review',      label: 'Review' },
  { id: 'done',        label: 'Done' },
];

// You and your AI teammates (PRD §8). The only valid values for `Task.assignee`.
export const TEAM = ['Julia', 'Claude Code', 'Gemini', 'Figma Make'];

const STORAGE_KEY = 'vibetracker.tasks';

// ---------- Date helpers (ISO 'YYYY-MM-DD', local time) ----------

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysFromToday(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toISODate(date);
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

// ---------- Task model ----------

/** Fills in every field so a task is always the full shape. */
function createTask(fields) {
  return {
    id: `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    description: '',
    type: 'feature',
    status: 'todo',
    assignee: TEAM[0],
    dueDate: null,
    createdDate: daysFromToday(0),
    context: '',
    contextTool: null,
    contextUpdatedAt: null,
    ...fields,
  };
}

// Shown only on first load, when localStorage has no saved tasks.
function buildSeedTasks() {
  return [
    createTask({
      id: 'seed-1',
      title: 'Draft the Copy as Prompt Context template',
      description: 'Decide which task fields go into the Markdown block and in what order.',
      type: 'feature',
      status: 'todo',
      assignee: 'Gemini',
      dueDate: daysFromToday(5),
      createdDate: daysFromToday(-2),
    }),
    createTask({
      id: 'seed-2',
      title: 'Card titles clip in narrow columns',
      description: 'Long titles overflow the card. Clamp to two lines and check at 1280px wide.',
      type: 'bug',
      status: 'in-progress',
      assignee: 'Claude Code',
      dueDate: daysFromToday(1),
      createdDate: daysFromToday(-1),
    }),
    createTask({
      id: 'seed-3',
      title: 'Soft-clay card references',
      description: 'Collect rounded card and shadow references for the Figma Make pass.',
      type: 'feature',
      status: 'review',
      assignee: 'Figma Make',
      dueDate: daysFromToday(2),
      createdDate: daysFromToday(-4),
    }),
    createTask({
      id: 'seed-4',
      title: 'Finalize PRD and design tokens',
      description: 'PRD reviewed, palette and fonts locked in DESIGN.md and Tailwind.',
      type: 'feature',
      status: 'done',
      assignee: 'Julia',
      dueDate: daysFromToday(-1),
      createdDate: daysFromToday(-6),
    }),
  ];
}

const SEED_TASKS = buildSeedTasks();

/**
 * A tiny localStorage hook — survives reloads, no library needed.
 *
 * Usage:
 *   const [tasks, setTasks] = useLocalStorage('vibetracker.tasks', []);
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota or private-mode error — silently ignore for hackathon */
    }
  }, [key, value]);

  return [value, setValue];
}

// ---------- Presentation ----------

// Full class strings so Tailwind can see them.
const TYPE_STYLES = {
  feature: {
    label: 'Feature',
    stripe: 'bg-type-feature',
    tag: 'bg-type-feature-tint text-type-feature',
  },
  bug: {
    label: 'Bug',
    stripe: 'bg-type-bug',
    tag: 'bg-type-bug-tint text-type-bug',
  },
};

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function OwnerBadge({ name }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-text-muted">
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-full bg-due-neutral font-mono text-[10px] font-medium text-text-primary"
      >
        {initials(name)}
      </span>
      {name}
    </span>
  );
}

function TaskCard({ task }) {
  const type = TYPE_STYLES[task.type] ?? TYPE_STYLES.feature;

  return (
    <li className="relative overflow-hidden rounded-2xl bg-surface-card py-3 pl-5 pr-4 shadow-sm ring-1 ring-black/5">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${type.stripe}`} />

      <span
        className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${type.tag}`}
      >
        {type.label}
      </span>

      <h3 className="mt-2 line-clamp-2 text-sm font-medium text-text-primary">{task.title}</h3>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-sm text-text-muted">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <OwnerBadge name={task.assignee} />
        {task.dueDate && (
          <span className="whitespace-nowrap font-mono text-xs text-text-muted">Due {formatDate(task.dueDate)}</span>
        )}
      </div>
    </li>
  );
}

function Column({ stage, tasks }) {
  return (
    <section
      aria-labelledby={`col-${stage.id}`}
      className="flex min-w-0 flex-col rounded-3xl bg-white/60 p-3 ring-1 ring-brand-primary/10"
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <h2
          id={`col-${stage.id}`}
          className="font-heading text-base font-semibold uppercase tracking-wide text-text-primary"
        >
          {stage.label}
        </h2>
        <span className="rounded-full bg-due-neutral px-2 py-0.5 font-mono text-xs text-text-primary">
          {tasks.length}
        </span>
      </header>

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-text-muted/40 px-3 py-6 text-center text-sm text-text-muted">
          Nothing here yet — ready for the next step.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function App() {
  // Seeded on first load only; afterwards whatever is in localStorage wins.
  const [tasks] = useLocalStorage(STORAGE_KEY, SEED_TASKS);
  // TODO M5 crud-modal: take `setTasks` from the hook and add `const [editing, setEditing] = useState(null);`
  // TODO M11 project-deliverables: const [anchors, setAnchors] = useLocalStorage('vibetracker.anchors', [...]);

  return (
    <div className="min-h-screen p-6">
      <header className="mb-6">
        <h1 className="font-heading text-2xl font-semibold text-brand-primary">
          VibeFlow
          <span aria-hidden="true" className="ml-0.5 inline-block h-2 w-2 rounded-full bg-brand-accent" />
        </h1>
        <p className="text-sm text-text-muted">
          A calm, tactile Kanban tracker for vibecoders.
        </p>
      </header>

      {/* TODO M11 project-deliverables: render the Anchor Board (Presentation / Demo / Report / Documentation) above the board. */}

      <main className="grid min-w-[960px] grid-cols-4 items-start gap-4">
        {STAGES.map((stage) => (
          <Column
            key={stage.id}
            stage={stage}
            tasks={tasks.filter((task) => task.status === stage.id)}
          />
        ))}
      </main>
    </div>
  );
}
