import { useState, useEffect } from 'react';
import { getDueInfo } from './dueState.js';
import { AI_TOOLS, CONTEXT_TEMPLATE, buildContextBriefing, formatRelative } from './context.js';
import { copyText } from './clipboard.js';
import Markdown from './Markdown.jsx';

/**
 * VibeFlow — Kanban board for vibecoding tasks.
 *
 * Milestone status:
 *   - M4  data-model    : done here (task model, localStorage, four-column board).
 *   - M5  crud-modal    : done here (+ Task, click card to edit, status dropdown, delete).
 *   - M6  tag-style     : done here (type label, corner icon and accent shared by card and modal).
 *   - M7  task-owner    : done here (avatars, team strip + filter, hand-off dropdown, toast).
 *   - M8  due-tint      : done here (due chip tinted by state; logic lives in src/dueState.js).
 *   - M9  context       : done here (Context + AI tool in the modal, Markdown preview; helpers in src/context.js).
 *   - M10 copy-prompt   : done here (Copy Context on cards and in the modal; briefing in src/context.js).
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
      dueDate: daysFromToday(0),
      createdDate: daysFromToday(-1),
    }),
    createTask({
      id: 'seed-3',
      title: 'Soft-clay card references',
      description: 'Collect rounded card and shadow references for the Figma Make pass.',
      type: 'feature',
      status: 'review',
      assignee: 'Figma Make',
      dueDate: daysFromToday(-2),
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

// One source of truth for how a task type looks, used by the card and the modal.
// Light accent (stripe) + pale tint (surfaces) + dark base (text and icons) per DESIGN.md §2.
// Full class strings so Tailwind can see them.
const TYPE_STYLES = {
  feature: {
    label: 'Feature',
    stripe: 'bg-type-feature-accent',
    tag: 'bg-type-feature-tint text-type-feature',
    chip: 'bg-type-feature-tint text-type-feature',
    selected:
      'peer-checked:bg-type-feature-tint peer-checked:text-type-feature peer-checked:ring-2 peer-checked:ring-type-feature-accent',
  },
  bug: {
    label: 'Bug',
    stripe: 'bg-type-bug-accent',
    tag: 'bg-type-bug-tint text-type-bug',
    chip: 'bg-type-bug-tint text-type-bug',
    selected:
      'peer-checked:bg-type-bug-tint peer-checked:text-type-bug peer-checked:ring-2 peer-checked:ring-type-bug-accent',
  },
};

// Icons are Lucide "sparkles" (feature) and "bug" (bug), inlined as SVG (ISC license).
const TYPE_ICON_PATHS = {
  feature: [
    'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z',
    'M20 3v4',
    'M22 5h-4',
    'M4 17v2',
    'M5 18H3',
  ],
  bug: [
    'm8 2 1.88 1.88',
    'M14.12 3.88 16 2',
    'M9 7.13v-1a3.003 3.003 0 1 1 6 0v1',
    'M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6',
    'M12 20v-9',
    'M6.53 9C4.6 8.8 3 7.1 3 5',
    'M6 13H2',
    'M3 21c0-2.1 1.7-3.9 3.8-4',
    'M20.97 5c0 2.1-1.6 3.8-3.5 4',
    'M22 13h-4',
    'M17.2 17c2.1.1 3.8 1.9 3.8 4',
  ],
};

// Lucide "copy", for the Copy Context buttons.
const COPY_ICON_PATHS = [
  'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2z',
  'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
];

// Lucide "chevron-down", hints that the owner badge opens a dropdown.
const CHEVRON_DOWN_PATHS = ['m6 9 6 6 6-6'];

// Lucide "triangle-alert", for validation errors and the delete confirmation.
const ALERT_ICON_PATHS = [
  'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3',
  'M12 9v4',
  'M12 17h.01',
];

/** Decorative SVG icon. The meaning is always also spelled out in text next to it. */
function Icon({ paths, className = 'h-4 w-4' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function TypeIcon({ type, className }) {
  return <Icon paths={TYPE_ICON_PATHS[type] ?? TYPE_ICON_PATHS.feature} className={className} />;
}

// ---------- Team avatars ----------

// Team member -> avatar file in src/assets/avatars/ (160px copies of the originals in
// References/Avatars: My_Avatar, Claude, Gemini, Figma_Make). Add a file here to give a
// teammate a picture; anyone without one gets an initials circle.
const AVATAR_FILES = {
  'Julia': 'julia.jpg',
  'Claude Code': 'claude-code.jpg',
  'Gemini': 'gemini.jpg',
  'Figma Make': 'figma-make.jpg',
};

// Vite bundles whatever exists. A missing file just yields no entry, so the fallback shows.
const AVATAR_MODULES = import.meta.glob('./assets/avatars/*.jpg', {
  eager: true,
  import: 'default',
});

function avatarSrc(name) {
  const file = AVATAR_FILES[name];
  return file ? AVATAR_MODULES[`./assets/avatars/${file}`] ?? null : null;
}

function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// Full class strings so Tailwind can see them.
const AVATAR_SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-9 w-9 text-xs',
};

/** Round avatar. Falls back to on-palette initials if there is no image or it fails to load. */
function Avatar({ name, size = 'md' }) {
  const src = avatarSrc(name);
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-due-neutral font-mono font-medium text-text-primary ring-1 ring-black/5 ${AVATAR_SIZES[size]}`}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          draggable={false}
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/**
 * Owner badge on a card: avatar + name, and a "Hand off to…" dropdown.
 * The native <select> sits invisibly on top of the badge, so the badge itself is the control.
 * It is layered above the card's click-through button, and stops clicks so the edit modal stays shut.
 */
function OwnerControl({ task, highlighted, onHandoff }) {
  const options = TEAM.filter((name) => name !== task.assignee);

  return (
    <div
      className={`relative z-10 flex min-w-0 items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-1.5 transition-colors duration-300 focus-within:ring-2 focus-within:ring-brand-primary ${
        highlighted ? 'bg-brand-accent/40 ring-2 ring-brand-accent' : 'hover:bg-due-neutral'
      }`}
    >
      <Avatar name={task.assignee} size="md" />
      <span className="truncate text-xs font-medium text-text-primary">{task.assignee}</span>
      <Icon paths={CHEVRON_DOWN_PATHS} className="h-3.5 w-3.5 shrink-0 text-text-muted" />
      <select
        aria-label={`Hand off “${task.title}” to…`}
        value=""
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onHandoff(task, event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        <option value="" disabled>
          Hand off to…
        </option>
        {options.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Team strip above the board: who has how many active tasks, and filter-by-teammate. */
function TeamStrip({ tasks, filter, onFilter }) {
  const activeCount = (name) =>
    tasks.filter((task) => task.assignee === name && task.status !== 'done').length;
  const chip = (selected) =>
    `flex items-center gap-2 rounded-2xl px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
      selected ? 'bg-brand-primary/10 ring-2 ring-brand-primary' : 'bg-white/70 ring-1 ring-black/5 hover:bg-white'
    }`;

  return (
    <section aria-label="Team" className="mb-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={filter === null}
        onClick={() => onFilter(null)}
        className={chip(filter === null)}
      >
        <span className="text-sm font-medium text-text-primary">All</span>
        <span className="rounded-full bg-due-neutral px-2 py-0.5 font-mono text-xs text-text-primary">
          {tasks.length}
        </span>
      </button>

      {TEAM.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={filter === name}
          onClick={() => onFilter(filter === name ? null : name)}
          className={chip(filter === name)}
        >
          <Avatar name={name} size="lg" />
          <span>
            <span className="block text-sm font-medium leading-4 text-text-primary">{name}</span>
            <span className="block font-mono text-xs text-text-muted">{activeCount(name)} active</span>
          </span>
        </button>
      ))}
    </section>
  );
}

// ---------- Due-date chip (M8) ----------

// Lucide icons: calendar, clock, circle-alert, check. Each state also has its own wording,
// so the state never depends on color alone.
const DUE_ICON_PATHS = {
  calm: [
    'M8 2v4',
    'M16 2v4',
    'M3 10h18',
    'M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z',
  ],
  warning: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 6v6l4 2'],
  alarm: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 8v4', 'M12 16h.01'],
  done: ['M20 6 9 17l-5-5'],
};

// Four visibly different chips. Full class strings so Tailwind can see them.
//   calm    pale green + lime ring     warning  butter + amber ring (dark text)
//   alarm   solid crimson, white text  done     neutral lavender-gray, muted text
const DUE_STYLES = {
  calm: {
    chip: 'bg-due-safe text-text-primary ring-1 ring-brand-accent',
    icon: 'text-type-feature',
  },
  warning: {
    chip: 'bg-due-warning text-text-primary ring-1 ring-due-warning-accent/70',
    icon: 'text-due-warning-accent',
  },
  alarm: {
    chip: 'bg-due-overdue-accent text-white font-semibold',
    icon: 'text-white',
  },
  done: {
    chip: 'bg-due-neutral text-text-muted',
    icon: 'text-text-muted',
  },
};

function DueChip({ info }) {
  if (!info) return null;
  const style = DUE_STYLES[info.state];

  return (
    <span
      title={info.title}
      data-due-state={info.state}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-medium ${style.chip}`}
    >
      <Icon paths={DUE_ICON_PATHS[info.state]} className={`h-3 w-3 ${style.icon}`} />
      {info.label}
    </span>
  );
}

function TaskCard({ task, onOpen, highlighted, onHandoff, onCopy, now }) {
  const type = TYPE_STYLES[task.type] ?? TYPE_STYLES.feature;

  return (
    <li className="relative cursor-pointer overflow-hidden rounded-2xl bg-surface-card py-3 pl-4 pr-3 shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-brand-primary">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${type.stripe}`} />

      {/* Type label on the left, type icon in the top-right corner. */}
      <div className="flex items-center justify-between">
        <span
          className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${type.tag}`}
        >
          {type.label}
        </span>
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 items-center justify-center rounded-lg ${type.chip}`}
        >
          <TypeIcon type={task.type} />
        </span>
      </div>

      {/* Title and description each reserve two lines so cards keep a steady height. */}
      <h3 className="mt-2 min-h-10 text-sm font-medium leading-5 text-text-primary">
        {/* The ::after stretches this button over the whole card, so the card is one click target. */}
        <button
          type="button"
          onClick={() => onOpen(task)}
          className="line-clamp-2 block text-left focus:outline-none after:absolute after:inset-0"
        >
          {task.title}
        </button>
      </h3>

      <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-text-muted">
        {task.description}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <OwnerControl task={task} highlighted={highlighted} onHandoff={onHandoff} />
        <DueChip info={getDueInfo(task, now)} />
      </div>

      {/* Own row, so it never squeezes the owner badge or the due chip. Layered above the
          card's click-through button, and it stops the click so the edit modal stays shut. */}
      <div className="mt-2 border-t border-black/5 pt-2">
        <button
          type="button"
          aria-label={`Copy Context for “${task.title}”`}
          onClick={(event) => {
            event.stopPropagation();
            onCopy(buildContextBriefing(task));
          }}
          className="relative z-10 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-text-primary transition-colors hover:bg-due-neutral focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <Icon paths={COPY_ICON_PATHS} className="h-3.5 w-3.5" />
          Copy Context
        </button>
      </div>
    </li>
  );
}

function Column({ stage, tasks, onOpen, notice, onHandoff, onCopy, now }) {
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
            <TaskCard
              key={task.id}
              task={task}
              onOpen={onOpen}
              highlighted={notice?.taskId === task.id}
              onHandoff={onHandoff}
              onCopy={onCopy}
              now={now}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- Task modal (create + edit) ----------

const FIELD =
  'mt-1 w-full rounded-xl border border-text-muted/30 bg-white px-3 py-2 text-sm text-text-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 aria-[invalid=true]:border-text-primary';
const LABEL = 'block text-sm font-medium text-text-primary';
const BTN =
  'rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2';

/**
 * `task` is the task being edited, or null to create a new one.
 * Only the form fields are passed to onSave; id, createdDate and the
 * context fields are handled by App so they are never lost.
 */
function TaskModal({ task, defaultAssignee, now, onSave, onDelete, onCopy, onClose }) {
  const isEdit = task !== null;
  // What the Context field held when the modal opened. New tasks start from the template;
  // existing tasks keep their own text (often empty) and are never given the template.
  const [baseline] = useState(() => ({
    context: task ? task.context ?? '' : CONTEXT_TEMPLATE,
    updatedAt: task?.contextUpdatedAt ?? null,
  }));
  const [contextView, setContextView] = useState('write'); // 'write' | 'preview'
  const [form, setForm] = useState(() => ({
    title: task?.title ?? '',
    description: task?.description ?? '',
    type: task?.type ?? 'feature',
    status: task?.status ?? 'todo',
    assignee: task?.assignee ?? defaultAssignee ?? TEAM[0],
    dueDate: task?.dueDate ?? '',
    context: baseline.context,
    contextTool: task?.contextTool ?? '', // '' = not set; saved as null
    contextUpdatedAt: baseline.updatedAt,
  }));
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (field === 'title') setError('');
  };

  // Editing Context stamps contextUpdatedAt right away; putting the text back to what it was
  // when the modal opened restores the old timestamp. Nothing is saved until Save is pressed.
  const updateContext = (event) => {
    const value = event.target.value;
    setForm((prev) => ({
      ...prev,
      context: value,
      contextUpdatedAt: value === baseline.context ? baseline.updatedAt : new Date().toISOString(),
    }));
  };

  // Keep an unexpected existing assignee selectable instead of silently changing it.
  const assignees = TEAM.includes(form.assignee) ? TEAM : [form.assignee, ...TEAM];

  const handleSubmit = (event) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setError('Add a title to save this task.');
      return;
    }
    onSave({
      ...form,
      title,
      description: form.description.trim(),
      dueDate: form.dueDate || null,
      contextTool: form.contextTool || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onSubmit={handleSubmit}
        noValidate
        className="max-h-full w-full max-w-xl overflow-y-auto rounded-3xl bg-surface-card p-6 shadow-xl"
      >
        <h2 id="task-modal-title" className="font-heading text-lg font-semibold text-text-primary">
          {isEdit ? 'Edit task' : 'New task'}
        </h2>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="task-title" className={LABEL}>Title</label>
            <input
              id="task-title"
              autoFocus
              value={form.title}
              onChange={update('title')}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'task-title-error' : undefined}
              className={FIELD}
            />
            {error && (
              <p
                id="task-title-error"
                role="alert"
                className="mt-2 flex items-center gap-2 rounded-lg bg-alert-surface px-3 py-2 text-sm font-medium text-text-primary"
              >
                <Icon paths={ALERT_ICON_PATHS} className="h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="task-description" className={LABEL}>Description</label>
            <textarea
              id="task-description"
              rows={3}
              value={form.description}
              onChange={update('description')}
              className={FIELD}
            />
          </div>

          <fieldset>
            <legend className={LABEL}>Type</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {Object.entries(TYPE_STYLES).map(([id, style]) => (
                <label key={id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="task-type"
                    value={id}
                    checked={form.type === id}
                    onChange={update('type')}
                    className="peer sr-only"
                  />
                  <span
                    className={`flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium text-text-muted ring-1 ring-text-muted/30 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-primary ${style.selected}`}
                  >
                    <TypeIcon type={id} />
                    {style.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-status" className={LABEL}>Status</label>
              <select id="task-status" value={form.status} onChange={update('status')} className={FIELD}>
                {STAGES.map((stage) => (
                  <option key={stage.id} value={stage.id}>{stage.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-assignee" className={LABEL}>Assignee</label>
              <select id="task-assignee" value={form.assignee} onChange={update('assignee')} className={FIELD}>
                {assignees.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="task-due" className={LABEL}>Due date</label>
              <input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={update('dueDate')}
                className={FIELD}
              />
            </div>
          </div>

          {/* Context: a briefing for the next AI teammate (or future you), written in Markdown. */}
          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="task-context" className={LABEL}>Context</label>
              <div className="flex items-center gap-2">
              {/* Copies what is on screen right now, including edits that are not saved yet. */}
              <button
                type="button"
                onClick={() => onCopy(buildContextBriefing(form))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-text-primary ring-1 ring-text-muted/30 transition-colors hover:bg-due-neutral focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <Icon paths={COPY_ICON_PATHS} className="h-3.5 w-3.5" />
                Copy Context
              </button>
              <div role="group" aria-label="Context view" className="flex rounded-lg bg-due-neutral p-0.5">
                {[
                  ['write', 'Write'],
                  ['preview', 'Preview'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={contextView === id}
                    onClick={() => setContextView(id)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                      contextView === id
                        ? 'bg-white text-text-primary shadow-sm'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              </div>
            </div>

            {/* Same fixed height in both views, so switching never moves the rest of the modal. */}
            {contextView === 'write' ? (
              <textarea
                id="task-context"
                value={form.context}
                onChange={updateContext}
                aria-describedby="task-context-hint"
                className={`${FIELD} h-44 resize-none font-mono text-xs leading-5`}
              />
            ) : (
              <div className="mt-1 h-44 overflow-y-auto rounded-xl border border-text-muted/30 bg-white px-3 py-2">
                {form.context.trim() ? (
                  <Markdown source={form.context} />
                ) : (
                  <p className="text-sm text-text-muted">Nothing to preview yet.</p>
                )}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="task-context-tool" className="text-xs font-medium text-text-muted">
                  AI tool
                </label>
                <select
                  id="task-context-tool"
                  value={form.contextTool}
                  onChange={update('contextTool')}
                  className="rounded-lg border border-text-muted/30 bg-white px-2 py-1 text-xs text-text-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
                >
                  <option value="">Not set</option>
                  {AI_TOOLS.map((tool) => (
                    <option key={tool} value={tool}>{tool}</option>
                  ))}
                </select>
              </div>

              <p id="task-context-hint" className="text-right text-xs text-text-muted">
                {!form.context.trim() ? (
                  <button
                    type="button"
                    onClick={() => updateContext({ target: { value: CONTEXT_TEMPLATE } })}
                    className="font-medium text-text-primary underline decoration-brand-primary decoration-2 underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  >
                    Insert starter template
                  </button>
                ) : form.contextUpdatedAt ? (
                  <span title={new Date(form.contextUpdatedAt).toLocaleString()}>
                    last updated {formatRelative(form.contextUpdatedAt, now)}
                  </span>
                ) : (
                  'Markdown supported'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky, so Save / Cancel / Delete stay in view even when the taller modal scrolls. */}
        <div className="sticky bottom-0 -mx-6 -mb-6 mt-4 border-t border-text-muted/10 bg-surface-card px-6 pb-6 pt-4">
        {confirmingDelete ? (
          <div
            role="alertdialog"
            aria-label="Confirm delete"
            className="rounded-2xl bg-alert-surface p-4 ring-1 ring-brand-primary/20"
          >
            <p className="flex items-start gap-2 text-sm font-medium text-text-primary">
              <Icon paths={ALERT_ICON_PATHS} className="mt-0.5 h-4 w-4 shrink-0" />
              Delete this task? This action cannot be undone.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmingDelete(false)}
                className={`${BTN} bg-white text-text-primary ring-1 ring-text-muted/30`}
              >
                Keep task
              </button>
              <button type="button" onClick={onDelete} className={`${BTN} bg-text-primary text-white`}>
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            {isEdit ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className={`${BTN} text-text-muted hover:bg-alert-surface hover:text-text-primary`}
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`${BTN} bg-white text-text-primary ring-1 ring-text-muted/30`}
              >
                Cancel
              </button>
              <button type="submit" className={`${BTN} bg-brand-primary text-white`}>
                {isEdit ? 'Save' : 'Add task'}
              </button>
            </div>
          </div>
        )}
        </div>
      </form>
    </div>
  );
}

// Shared look of the calm toasts (hand-off, copy): dark ink pill, 200 ms fade.
const TOAST =
  'flex animate-fade-in items-center gap-3 rounded-2xl bg-text-primary py-2.5 pl-3 pr-5 text-sm font-medium text-white shadow-lg motion-reduce:animate-none';

/** Current time, refreshed every minute so due states change on their own (e.g. at midnight). */
function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export default function App() {
  const now = useNow();
  // Seeded on first load only; afterwards whatever is in localStorage wins
  // (including an empty list after every task has been deleted).
  const [tasks, setTasks] = useLocalStorage(STORAGE_KEY, SEED_TASKS);
  // null = closed · { task: null } = create · { task } = edit
  const [modal, setModal] = useState(null);
  // Team strip filter: a teammate's name, or null for everyone.
  const [filter, setFilter] = useState(null);
  // Last hand-off, shown as a toast and as a highlight on that card's owner badge.
  const [notice, setNotice] = useState(null); // { taskId, name, key }
  // Result of the last Copy Context click, shown as a toast.
  const [copyToast, setCopyToast] = useState(null); // { key, ok }
  // TODO M11 project-deliverables: const [anchors, setAnchors] = useLocalStorage('vibetracker.anchors', [...]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!copyToast) return undefined;
    const timer = setTimeout(() => setCopyToast(null), 2600);
    return () => clearTimeout(timer);
  }, [copyToast]);

  const closeModal = () => setModal(null);

  const announceHandoff = (taskId, name) => setNotice({ taskId, name, key: Date.now() });

  // Copy a ready-made briefing (from a card or from the modal) and say how it went.
  const handleCopy = async (briefing) => {
    const ok = await copyText(briefing);
    setCopyToast({ key: Date.now(), ok });
  };

  // Quick hand-off from a card's owner dropdown. Saved to localStorage right away.
  const handleHandoff = (task, name) => {
    if (!TEAM.includes(name) || name === task.assignee) return;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, assignee: name } : t)));
    announceHandoff(task.id, name);
  };

  const handleSave = (fields) => {
    if (modal.task) {
      // Spread the existing task so id, createdDate and context fields are kept.
      setTasks((prev) =>
        prev.map((t) => (t.id === modal.task.id ? { ...t, ...fields } : t))
      );
      if (fields.assignee !== modal.task.assignee) announceHandoff(modal.task.id, fields.assignee);
    } else {
      setTasks((prev) => [...prev, createTask(fields)]);
    }
    closeModal();
  };

  const handleDelete = () => {
    setTasks((prev) => prev.filter((t) => t.id !== modal.task.id));
    closeModal();
  };

  return (
    <div className="min-h-screen p-6">
      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-brand-primary">
            VibeFlow
            <span aria-hidden="true" className="ml-0.5 inline-block h-2 w-2 rounded-full bg-brand-accent" />
          </h1>
          <p className="text-sm text-text-muted">
            A calm, tactile Kanban tracker for vibecoders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ task: null })}
          className={`${BTN} bg-brand-primary text-white shadow-sm hover:opacity-90`}
        >
          + Task
        </button>
      </header>

      {/* TODO M11 project-deliverables: render the Anchor Board (Presentation / Demo / Report / Documentation) above the board. */}

      <TeamStrip tasks={tasks} filter={filter} onFilter={setFilter} />

      <main className="grid min-w-[960px] grid-cols-4 items-start gap-4">
        {STAGES.map((stage) => (
          <Column
            key={stage.id}
            stage={stage}
            tasks={tasks.filter(
              (task) => task.status === stage.id && (filter === null || task.assignee === filter)
            )}
            onOpen={(task) => setModal({ task })}
            notice={notice}
            onHandoff={handleHandoff}
            onCopy={handleCopy}
            now={now}
          />
        ))}
      </main>

      {modal && (
        <TaskModal
          key={modal.task?.id ?? 'new'}
          task={modal.task}
          defaultAssignee={filter}
          now={now}
          onSave={handleSave}
          onDelete={handleDelete}
          onCopy={handleCopy}
          onClose={closeModal}
        />
      )}

      {/* Calm, non-blocking acknowledgment. The live region stays mounted so screen readers announce it. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2"
      >
        {notice && (
          <div key={notice.key} className={TOAST}>
            <Avatar name={notice.name} size="sm" />
            Handed off to {notice.name}.
          </div>
        )}
        {copyToast && (
          <div key={copyToast.key} className={TOAST}>
            <Icon
              paths={copyToast.ok ? DUE_ICON_PATHS.done : ALERT_ICON_PATHS}
              className="h-4 w-4 shrink-0 text-brand-accent"
            />
            {copyToast.ok
              ? 'Copied to clipboard!'
              : 'Couldn’t copy. Your browser blocked clipboard access.'}
          </div>
        )}
      </div>
    </div>
  );
}
