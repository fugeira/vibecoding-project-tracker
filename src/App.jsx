import { useEffect, useRef, useState } from 'react';
import { getDueInfo } from './dueState.js';
import {
  AI_TOOLS,
  CONTEXT_TEMPLATE,
  buildContextBriefing,
  formatRelative,
  hasAiContext,
} from './context.js';
import { copyText } from './clipboard.js';
import Markdown from './Markdown.jsx';
import Deliverables from './Deliverables.jsx';
import Pomodoro from './Pomodoro.jsx';
import Momentum from './Momentum.jsx';
import { Avatar } from './Avatar.jsx';
import { BTN, PILL_BTN, PILL_ON, PRIMARY_BTN } from './ui.js';
import { useLocalStorage } from './useLocalStorage.js';
import { toAnchors } from './deliverables.js';
import { insertionIndex, moveTask } from './dragdrop.js';
import { sound } from './sound.js';
import {
  ALERT_ICON_PATHS,
  BOT_ICON_PATHS,
  CHEVRON_DOWN_PATHS,
  COPY_ICON_PATHS,
  DUE_ICON_PATHS,
  Icon,
  IconTile,
  PLUS_ICON_PATHS,
  TypeIcon,
  VOLUME_OFF_ICON_PATHS,
  VOLUME_ON_ICON_PATHS,
} from './icons.jsx';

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
 *   - M11 project-deliverables : done here (Deliverables banner in src/Deliverables.jsx; links in
 *                                localStorage 'vibetracker.deliverables'). Icons live in src/icons.jsx.
 *   - M12 secret-sauce  : done here (header cockpit: Pomodoro in src/Pomodoro.jsx and Momentum in
 *                                src/Momentum.jsx; drag and drop; AI-Ready filter; collapsible banner;
 *                                sound cues in src/sound.js, 'vibetracker.sound').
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

// ISO timestamp from a few hours ago, so seeded Context shows a believable "last updated" hint.
function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

// Demo board, shown only on first load, when localStorage has no saved tasks (pitch-ready, M13).
// 12 tasks: 3 per column and 3 per teammate, a mix of features and bugs, and every due state
// (calm, due today, overdue, done). Two tasks carry a full Markdown Context for the live Copy Context demo.
function buildSeedTasks() {
  return [
    // ---------- To Do ----------
    createTask({
      id: 'demo-1',
      title: 'Rehearse the 5-minute pitch',
      description: 'Run it twice with the timer on. Cut anything that takes longer than 40 seconds.',
      type: 'feature',
      status: 'todo',
      assignee: 'Julia',
      dueDate: daysFromToday(1),
      createdDate: daysFromToday(-2),
    }),
    createTask({
      id: 'demo-2',
      title: 'Export the clay icon set for slides',
      description: 'Four deliverable icons plus the tomato, as transparent PNGs at 2x.',
      type: 'feature',
      status: 'todo',
      assignee: 'Figma Make',
      dueDate: daysFromToday(3),
      createdDate: daysFromToday(-1),
    }),
    createTask({
      id: 'demo-3',
      title: 'Write the README quick start',
      description: 'Install, run, and where to click first. Keep it under 20 lines.',
      type: 'feature',
      status: 'todo',
      assignee: 'Gemini',
      dueDate: daysFromToday(2),
      createdDate: daysFromToday(-1),
    }),

    // ---------- In Progress ----------
    createTask({
      id: 'demo-4',
      title: 'Drop marker flickers over empty columns',
      description: 'The bubble line shows for a split second, then disappears. Column glow is fine.',
      type: 'bug',
      status: 'in-progress',
      assignee: 'Claude Code',
      dueDate: daysFromToday(0),
      createdDate: daysFromToday(-2),
      contextTool: 'Claude',
      contextUpdatedAt: hoursAgo(2),
      context: `## Background
Dragging a card over an **empty column** shows the drop marker for a split second, then it vanishes. The column glow is fine; only the bubble line misbehaves. Seen in Chrome at 1280px wide.

## Constraints
- Keep the native HTML5 drag events, no new libraries
- The marker must never change layout: it floats over the cards
- Kanban cards stay exactly 239px tall

## Tried so far
1. Moved the marker out of the list into a \`relative\` wrapper
2. Only update state when the slot actually changes

## Pick up
Start in \`Column\` in \`src/App.jsx\`: look at \`handleDragOver\` and \`slotAt\`. Check what \`slotAt\` returns when the list is empty, then add a case for it to the tests for \`src/dragdrop.js\`.
`,
    }),
    createTask({
      id: 'demo-5',
      title: 'Polish the Pomodoro break reminders',
      description: 'Friendlier wording for the strip, and a calmer chime volume.',
      type: 'feature',
      status: 'in-progress',
      assignee: 'Julia',
      dueDate: daysFromToday(2),
      createdDate: daysFromToday(-3),
    }),
    createTask({
      id: 'demo-6',
      title: 'Demo script runs 40 seconds over',
      description: 'The Copy Context section drags. Trim the intro and skip the second hand-off.',
      type: 'bug',
      status: 'in-progress',
      assignee: 'Gemini',
      dueDate: daysFromToday(-1),
      createdDate: daysFromToday(-4),
      contextTool: 'Other',
      contextUpdatedAt: hoursAgo(5),
      context: 'Timed run: intro 55s, board tour 1m10s, Copy Context 1m40s. Target is 5 minutes total.',
    }),

    // ---------- Review ----------
    createTask({
      id: 'demo-7',
      title: 'Tighten the Copy Context wording',
      description: 'Plainer headings and a clearer order, so an AI teammate can pick the work up cold.',
      type: 'feature',
      status: 'review',
      assignee: 'Gemini',
      dueDate: daysFromToday(1),
      createdDate: daysFromToday(-3),
      contextTool: 'Other',
      contextUpdatedAt: hoursAgo(1),
      context: `## Background
Copy Context builds a Markdown briefing to paste into an AI chat. Reviewers asked for plainer wording and a clearer order.

## Constraints
- Leave out empty sections, so there are no blank headers
- Metadata first: type, status, assignee, due date, AI tool
- Keep the person's own Context text exactly as written

## Tried so far
- Moved **Description** above **Context**
- Pasted the result into Claude and into Gemini; both continued the work correctly

## Pick up
Read one real briefing aloud as if you were the AI teammate. Does it say what to do next? If not, tighten the **Pick up** line.
`,
    }),
    createTask({
      id: 'demo-8',
      title: 'Contrast pass on the due-date chips',
      description: 'Check calm, due today and overdue chips against the card background.',
      type: 'bug',
      status: 'review',
      assignee: 'Figma Make',
      dueDate: daysFromToday(2),
      createdDate: daysFromToday(-2),
    }),
    createTask({
      id: 'demo-9',
      title: 'Check the banner on a tablet width',
      description: 'Deliverable cards should reflow to two columns without the icon touching the title.',
      type: 'bug',
      status: 'review',
      assignee: 'Claude Code',
      dueDate: daysFromToday(4),
      createdDate: daysFromToday(-1),
    }),

    // ---------- Done ----------
    createTask({
      id: 'demo-10',
      title: 'Ship the Deliverable Anchor Board',
      description: 'Four pinned cards with one link each, saved in localStorage.',
      type: 'feature',
      status: 'done',
      assignee: 'Claude Code',
      dueDate: daysFromToday(-3),
      createdDate: daysFromToday(-7),
      contextTool: 'Claude',
      contextUpdatedAt: hoursAgo(30),
      context: 'Shipped as project-deliverables. Links tidy on blur and only http(s) addresses get an open link.',
    }),
    createTask({
      id: 'demo-11',
      title: 'Lock the palette and typography',
      description: 'Tokens agreed in DESIGN.md and mirrored in the Tailwind config.',
      type: 'feature',
      status: 'done',
      assignee: 'Julia',
      dueDate: daysFromToday(-6),
      createdDate: daysFromToday(-9),
    }),
    createTask({
      id: 'demo-12',
      title: 'Build the avatar set from the clay references',
      description: 'Four teammate avatars, resized small and wired in with an initials fallback.',
      type: 'feature',
      status: 'done',
      assignee: 'Figma Make',
      dueDate: daysFromToday(-4),
      createdDate: daysFromToday(-8),
    }),
  ];
}

const SEED_TASKS = buildSeedTasks();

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

/**
 * Team strip above the board: who has how many active tasks, filter-by-teammate, and the
 * "AI-Ready" bubble that shows only tasks whose Context is ready to hand to an AI teammate.
 */
function TeamStrip({ tasks, filter, onFilter, aiReady, onToggleAiReady }) {
  const activeCount = (name) =>
    tasks.filter((task) => task.assignee === name && task.status !== 'done').length;
  const readyCount = tasks.filter(hasAiContext).length;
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

      <button
        type="button"
        data-filter="ai-ready"
        aria-pressed={aiReady}
        title="Show only tasks with Context ready to hand to an AI teammate"
        onClick={onToggleAiReady}
        className={`${PILL_BTN} ml-auto !py-2 ${aiReady ? PILL_ON : ''}`}
      >
        <Icon paths={BOT_ICON_PATHS} className="h-4 w-4" strokeWidth={2} />
        AI-Ready
        <span className="rounded-full bg-due-neutral px-1.5 py-0.5 font-mono text-[11px] text-text-primary">
          {readyCount}
        </span>
      </button>
    </section>
  );
}

// ---------- Due-date chip (M8) ----------

// Four visibly different chips. Full class strings so Tailwind can see them.
//   calm    pale green + lime ring     warning  butter + amber ring (dark text)
//   alarm   solid crimson, white text  done     neutral lavender-gray, muted text
const DUE_STYLES = {
  calm: {
    chip: 'bg-due-safe text-text-primary ring-1 ring-brand-accent shadow-chip',
    icon: 'text-type-feature',
  },
  warning: {
    chip: 'bg-due-warning text-text-primary ring-1 ring-due-warning-accent/70 shadow-chip',
    icon: 'text-due-warning-accent',
  },
  alarm: {
    chip: 'bg-due-overdue-accent text-white font-semibold shadow-chip-alarm',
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
      <Icon paths={DUE_ICON_PATHS[info.state]} className={`h-3 w-3 ${style.icon}`} strokeWidth={2} />
      {info.label}
    </span>
  );
}

function TaskCard({ task, onOpen, highlighted, onHandoff, onCopy, now, isDragging, onDragStart, onDragEnd }) {
  const type = TYPE_STYLES[task.type] ?? TYPE_STYLES.feature;

  return (
    <li
      draggable
      data-task-id={task.id}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', task.id);
        // Show a lifted, slightly tilted copy of the card under the pointer instead of the flat default.
        const card = event.currentTarget;
        const rect = card.getBoundingClientRect();
        const lifted = card.cloneNode(true);
        lifted.style.cssText = `position:fixed;top:-2000px;left:-2000px;width:${rect.width}px;`;
        lifted.classList.add(...LIFTED.split(' '));
        document.body.appendChild(lifted);
        event.dataTransfer.setDragImage(lifted, event.clientX - rect.left, event.clientY - rect.top);
        setTimeout(() => lifted.remove(), 0);
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      className={`relative cursor-grab overflow-hidden rounded-2xl bg-surface-card py-3 pl-4 pr-3 shadow-sm ring-1 ring-black/5 transition-[box-shadow,opacity] hover:shadow-md focus-within:ring-2 focus-within:ring-brand-primary ${
        isDragging ? 'opacity-40 shadow-none outline outline-2 outline-dashed outline-brand-primary/50' : ''
      }`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${type.stripe}`} />

      {/* Type label on the left, type icon in the top-right corner. */}
      <div className="flex items-center justify-between">
        <span
          className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${type.tag}`}
        >
          {type.label}
        </span>
        <IconTile className={`h-8 w-8 ${type.chip}`}>
          <TypeIcon type={task.type} />
        </IconTile>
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
          className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-text-primary shadow-lip-soft ring-1 ring-black/5 transition hover:bg-due-neutral active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <Icon paths={COPY_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
          Copy Context
        </button>
      </div>
    </li>
  );
}

// Extra classes for the lifted copy of a card shown under the pointer while dragging.
const LIFTED = 'rotate-2 scale-[1.03] ring-2 ring-brand-primary/50';

function Column({ stage, tasks, onOpen, notice, onHandoff, onCopy, now, dragId, onDragStart, onDragEnd, onMove }) {
  const listRef = useRef(null);
  // While a card is held over this column: which card it would land in front of, and where to draw the marker.
  const [over, setOver] = useState(null); // { beforeId: string | null, top: number }

  // Works out the slot under the pointer from the cards' positions (ignoring the card being dragged).
  const slotAt = (clientY) => {
    const list = listRef.current;
    if (!list) return { beforeId: null, top: 0 };
    const cards = [...list.querySelectorAll(':scope > li[data-task-id]')].filter(
      (card) => card.dataset.taskId !== dragId
    );
    const middles = cards.map((card) => {
      const rect = card.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const before = cards[insertionIndex(middles, clientY)] ?? null;
    const listTop = list.getBoundingClientRect().top;
    let top = 0;
    if (before) top = before.getBoundingClientRect().top - listTop - 6;
    else if (cards.length) top = cards[cards.length - 1].getBoundingClientRect().bottom - listTop + 6;
    return { beforeId: before ? before.dataset.taskId : null, top };
  };

  const handleDragOver = (event) => {
    if (!dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const slot = slotAt(event.clientY);
    setOver((prev) =>
      prev && prev.beforeId === slot.beforeId && Math.abs(prev.top - slot.top) < 1 ? prev : slot
    );
  };

  const handleDrop = (event) => {
    if (!dragId) return;
    event.preventDefault();
    const slot = over ?? slotAt(event.clientY);
    const id = event.dataTransfer.getData('text/plain') || dragId;
    setOver(null);
    onMove(id, stage.id, slot.beforeId);
  };

  const dragging = dragId !== null;
  return (
    <section
      aria-labelledby={`col-${stage.id}`}
      data-column={stage.id}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOver(null);
      }}
      onDrop={handleDrop}
      className={`flex min-w-0 flex-col rounded-3xl p-3 ring-1 transition-[background-color,box-shadow] duration-200 ${
        over
          ? 'bg-brand-primary/10 ring-2 ring-brand-primary/50 shadow-[0_0_0_6px_rgba(154,84,235,0.10)]'
          : dragging
            ? 'bg-white/60 ring-brand-primary/30'
            : 'bg-white/60 ring-brand-primary/10'
      }`}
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
        <p
          className={`rounded-2xl border border-dashed px-3 py-6 text-center text-sm text-text-muted ${
            over ? 'border-brand-primary/60 bg-white/60' : 'border-text-muted/40'
          }`}
        >
          Nothing here yet — ready for the next step.
        </p>
      ) : (
        <div className="relative">
          <ul ref={listRef} className="flex flex-col gap-3">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onOpen={onOpen}
                highlighted={notice?.taskId === task.id}
                onHandoff={onHandoff}
                onCopy={onCopy}
                now={now}
                isDragging={dragId === task.id}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
              />
            ))}
          </ul>
          {/* Soft glowing bubble line showing where the card will land. It floats, so nothing shifts. */}
          {over && (
            <span
              aria-hidden="true"
              data-drop-marker
              className="pointer-events-none absolute inset-x-1 z-10 h-1.5 rounded-full bg-brand-primary shadow-[0_0_12px_rgba(154,84,235,0.65)]"
              style={{ top: over.top }}
            />
          )}
        </div>
      )}
    </section>
  );
}

// ---------- Task modal (create + edit) ----------

const FIELD =
  'mt-1 w-full rounded-xl border border-text-muted/30 bg-white px-3 py-2 text-sm text-text-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 aria-[invalid=true]:border-text-primary';
const LABEL = 'block text-sm font-medium text-text-primary';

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
                className="mt-2 flex items-center gap-2 rounded-xl bg-alert-surface py-1.5 pl-2 pr-3 text-sm font-medium text-text-primary"
              >
                <IconTile className="h-6 w-6 rounded-lg bg-white text-text-primary">
                  <Icon paths={ALERT_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
                </IconTile>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-text-primary shadow-lip-soft ring-1 ring-black/5 transition hover:bg-due-neutral active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <Icon paths={COPY_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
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
            <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
              <IconTile className="h-6 w-6 rounded-lg bg-white text-text-primary">
                <Icon paths={ALERT_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
              </IconTile>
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
              <button type="submit" className={PRIMARY_BTN}>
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
  // M12: "AI-Ready" filter, sound on/off, folded banner, and the card being dragged (if any).
  const [aiReady, setAiReady] = useState(false);
  const [soundOn, setSoundOn] = useLocalStorage('vibetracker.sound', true);
  const [bannerCollapsed, setBannerCollapsed] = useLocalStorage('vibetracker.bannerCollapsed', false);
  const [dragId, setDragId] = useState(null);
  const cue = (name) => sound.play(name, soundOn !== false);
  // Deliverable Anchor Board links (M11). Saved on every keystroke; always exactly four, in order.
  const [storedAnchors, setStoredAnchors] = useLocalStorage('vibetracker.deliverables', toAnchors(null));
  const anchors = toAnchors(storedAnchors);
  const updateAnchor = (id, url) =>
    setStoredAnchors((prev) =>
      toAnchors(prev).map((anchor) =>
        anchor.id === id ? { ...anchor, url: url.trim() === '' ? null : url } : anchor
      )
    );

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

  // Browsers only allow sound after the person has interacted, so unlock it on the first click or key.
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // A drag always ends the same way: forget the card, even if it was dropped outside the board or the
  // card's element was replaced when it changed column.
  useEffect(() => {
    const clear = () => setDragId(null);
    window.addEventListener('dragend', clear);
    window.addEventListener('drop', clear);
    return () => {
      window.removeEventListener('dragend', clear);
      window.removeEventListener('drop', clear);
    };
  }, []);

  const closeModal = () => setModal(null);

  const handleDragStart = (id) => setTimeout(() => setDragId(id), 0);
  const handleDragEnd = () => setDragId(null);

  // Drop: change column and/or order, save at once (useLocalStorage writes on every change).
  // Due chips and Momentum are computed from the tasks, so they update by themselves.
  const handleMove = (id, status, beforeId) => {
    setDragId(null);
    const next = moveTask(tasks, id, status, beforeId);
    if (next === tasks) return; // dropped where it already was
    setTasks(next);
    cue('pop');
  };

  const announceHandoff = (taskId, name) => setNotice({ taskId, name, key: Date.now() });

  // Copy a ready-made briefing (from a card or from the modal) and say how it went.
  const handleCopy = async (briefing) => {
    const ok = await copyText(briefing);
    setCopyToast({ key: Date.now(), ok });
    if (ok) cue('pop');
  };

  // Quick hand-off from a card's owner dropdown. Saved to localStorage right away.
  const handleHandoff = (task, name) => {
    if (!TEAM.includes(name) || name === task.assignee) return;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, assignee: name } : t)));
    announceHandoff(task.id, name);
    cue('pop');
  };

  const handleSave = (fields) => {
    if (modal.task) {
      // Spread the existing task so id, createdDate and context fields are kept.
      setTasks((prev) =>
        prev.map((t) => (t.id === modal.task.id ? { ...t, ...fields } : t))
      );
      if (fields.assignee !== modal.task.assignee) {
        announceHandoff(modal.task.id, fields.assignee);
        cue('pop');
      }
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
      {/* Header cockpit: wordmark and buttons, the Pomodoro timer, and project momentum. */}
      <div className="mb-6 grid items-stretch gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(230px,0.7fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        <header className="flex flex-col justify-start gap-5 lg:col-span-2 xl:col-span-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-deep">
              Project workspace
            </p>
            <h1 className="font-heading text-3xl font-semibold text-brand-primary">
              VibeFlow
              <span aria-hidden="true" className="ml-0.5 inline-block h-2 w-2 rounded-full bg-brand-accent" />
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              A calm, tactile Kanban tracker for vibecoders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setModal({ task: null })}
              aria-label="+ Task"
              className={`${PRIMARY_BTN} inline-flex items-center gap-2`}
            >
              <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-white text-brand-deep">
                <Icon paths={PLUS_ICON_PATHS} className="h-3 w-3" strokeWidth={2.5} />
              </span>
              Task
            </button>
            <button
              type="button"
              data-sound-toggle
              aria-pressed={soundOn !== false}
              onClick={() => {
                const next = soundOn === false;
                setSoundOn(next);
                sound.unlock();
                sound.play('pop', next); // a small confirmation when turning sound on
              }}
              className={`${PILL_BTN} !py-2 ${soundOn !== false ? PILL_ON : ''}`}
            >
              <Icon
                paths={soundOn !== false ? VOLUME_ON_ICON_PATHS : VOLUME_OFF_ICON_PATHS}
                className="h-4 w-4"
                strokeWidth={2}
              />
              Sound {soundOn !== false ? 'On' : 'Off'}
            </button>
          </div>
        </header>

        <Pomodoro tasks={tasks} soundOn={soundOn !== false} />
        <Momentum tasks={tasks} team={TEAM} filter={filter} onFilter={setFilter} />
      </div>

      {/* Pinned above the board: the four final deliverables, one link each. Folds away to give the board room. */}
      <Deliverables
        anchors={anchors}
        onChange={updateAnchor}
        collapsed={bannerCollapsed === true}
        onToggle={() => setBannerCollapsed(bannerCollapsed !== true)}
      />

      <TeamStrip
        tasks={tasks}
        filter={filter}
        onFilter={setFilter}
        aiReady={aiReady}
        onToggleAiReady={() => setAiReady((on) => !on)}
      />

      <main className="grid min-w-[960px] grid-cols-4 items-start gap-4">
        {STAGES.map((stage) => (
          <Column
            key={stage.id}
            stage={stage}
            tasks={tasks.filter(
              (task) =>
                task.status === stage.id &&
                (filter === null || task.assignee === filter) &&
                (!aiReady || hasAiContext(task))
            )}
            onOpen={(task) => setModal({ task })}
            notice={notice}
            onHandoff={handleHandoff}
            onCopy={handleCopy}
            now={now}
            dragId={dragId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onMove={handleMove}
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
            <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10">
              <Icon
                paths={copyToast.ok ? DUE_ICON_PATHS.done : ALERT_ICON_PATHS}
                className="h-4 w-4 text-brand-accent"
                strokeWidth={2}
              />
            </span>
            {copyToast.ok
              ? 'Copied to clipboard!'
              : 'Couldn’t copy. Your browser blocked clipboard access.'}
          </div>
        )}
      </div>
    </div>
  );
}
