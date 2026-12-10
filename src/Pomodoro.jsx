import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage.js';
import * as pomo from './pomodoro.js';
import { sound } from './sound.js';
import {
  COFFEE_ICON_PATHS,
  Icon,
  IconTile,
  PAUSE_ICON_PATHS,
  PLAY_ICON_PATHS,
  RESET_ICON_PATHS,
  STOP_ICON_PATHS,
} from './icons.jsx';
import { CLAY_CARD, PILL_BTN, PRIMARY_BTN } from './ui.js';

/**
 * Soft-clay Pomodoro timer for the header cockpit (M12).
 * Logic lives in src/pomodoro.js; this file is only the look and the clock tick.
 * Saved in localStorage as 'vibetracker.pomodoro' and survives reloads, even mid-countdown.
 */

const STORAGE_KEY = 'vibetracker.pomodoro';
const RING_RADIUS = 31;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * The icon: a cute clay tomato with a green leaf crown and a little clock face on its belly.
 * The ring around it fills as the session goes, and the clock hand sweeps once per session.
 * Colors here are illustration colors (tomato red, leaf green), not UI state colors.
 */
function TomatoClock({ progress, running, breakMode }) {
  const handAngle = progress * 360;
  return (
    <span
      aria-hidden="true"
      className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-white to-[#F3EEFC] shadow-tile ring-1 ring-white/70 ${
        running ? 'animate-bob motion-reduce:animate-none' : ''
      }`}
    >
      <svg viewBox="0 0 72 72" className="h-full w-full">
        <defs>
          <radialGradient id="tomato-body" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#FF9BAA" />
            <stop offset="55%" stopColor="#EA4A66" />
            <stop offset="100%" stopColor="#C42B49" />
          </radialGradient>
          <linearGradient id="tomato-leaf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C3E83C" />
            <stop offset="100%" stopColor="#7FA800" />
          </linearGradient>
        </defs>

        {/* Progress ring: starts at 12 o'clock and fills clockwise. */}
        <circle cx="36" cy="36" r={RING_RADIUS} fill="none" stroke="#E9E8F6" strokeWidth="4" />
        <circle
          data-ring
          cx="36"
          cy="36"
          r={RING_RADIUS}
          fill="none"
          stroke={breakMode ? '#7FA800' : '#9A54EB'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - progress)}
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '36px 36px',
            transition: running ? 'stroke-dashoffset 250ms linear' : 'none',
          }}
        />

        {/* Tomato body, soft shadow and shine */}
        <ellipse cx="36" cy="63" rx="13" ry="1.8" fill="#9A54EB" opacity="0.12" />
        <ellipse cx="36" cy="41" rx="19" ry="17" fill="url(#tomato-body)" />
        <ellipse cx="28.5" cy="32.5" rx="6.5" ry="3.4" fill="#fff" opacity="0.55" transform="rotate(-28 28.5 32.5)" />

        {/* Leaf crown and stem */}
        <path
          d="M36 26.5 C31 20.5 25 21.5 23 24.5 C27.5 24.5 31.5 26.5 36 26.5 C40.5 26.5 44.5 24.5 49 24.5 C47 21.5 41 20.5 36 26.5 Z"
          fill="url(#tomato-leaf)"
        />
        <path d="M36 26.5 C34 22 31 20.5 29 21 C31 23 33 25 36 26.5 Z" fill="#9BCB16" opacity="0.9" />
        <rect x="35" y="17.5" width="2" height="7" rx="1" fill="#526600" />

        {/* Clock face on the tomato */}
        <circle cx="36" cy="42" r="10.5" fill="#FFF8F0" stroke="#4B223C" strokeOpacity="0.18" />
        <circle cx="36" cy="33.6" r="0.9" fill="#4B223C" opacity="0.55" />
        <circle cx="44.4" cy="42" r="0.9" fill="#4B223C" opacity="0.35" />
        <circle cx="36" cy="50.4" r="0.9" fill="#4B223C" opacity="0.35" />
        <circle cx="27.6" cy="42" r="0.9" fill="#4B223C" opacity="0.35" />
        <g
          data-hand
          style={{
            transform: `rotate(${handAngle}deg)`,
            transformOrigin: '36px 42px',
            transition: running ? 'transform 250ms linear' : 'none',
          }}
        >
          <line x1="36" y1="42" x2="36" y2="34.5" stroke="#4B223C" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <circle cx="36" cy="42" r="1.8" fill="#4B223C" />
      </svg>
    </span>
  );
}

/** Bubble segmented control: Focus 25m / Break 5m. */
function ModeToggle({ mode, disabled, onChange }) {
  const options = [
    { id: 'focus', label: 'Focus', minutes: '25m' },
    { id: 'break', label: 'Break', minutes: '5m' },
  ];
  return (
    <div
      role="group"
      aria-label="Timer mode"
      title={disabled ? 'Pause the timer to switch modes' : undefined}
      className="inline-flex shrink-0 rounded-full bg-due-neutral p-1 shadow-track"
    >
      {options.map((option) => {
        const selected = mode === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(option.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:cursor-not-allowed ${
              selected
                ? 'bg-white text-text-primary shadow-pill'
                : 'text-text-muted hover:text-text-primary disabled:hover:text-text-muted'
            }`}
          >
            {option.label}
            <span className="ml-1 font-mono text-[10px] font-medium opacity-80">{option.minutes}</span>
          </button>
        );
      })}
    </div>
  );
}

const REMINDERS = {
  focus: { title: 'Break reminder', text: 'Step away for 5 minutes when the timer ends.' },
  break: { title: 'Break time', text: 'Stretch, sip some water and look away from the screen.' },
  'finished-focus': { title: 'Focus complete', text: 'Nice work. Press Start when you are ready for your 5-minute break.' },
  'finished-break': { title: 'Break is over', text: 'Ready for the next focus session whenever you are.' },
};

export default function Pomodoro({ tasks, soundOn }) {
  const [stored, setStored] = useLocalStorage(STORAGE_KEY, pomo.initialPomodoro());
  const state = useMemo(() => pomo.sanitizePomodoro(stored), [stored]);
  const [now, setNow] = useState(() => Date.now());
  const [finished, setFinished] = useState(null); // 'focus' | 'break' | null, for the reminder strip

  // Latest values for the interval, which must not be recreated on every render.
  const stateRef = useRef(state);
  stateRef.current = state;
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;

  const settle = (result, withChime) => {
    setStored(result.state);
    setFinished(result.finished);
    if (withChime) sound.play('chime', soundOnRef.current);
  };

  // A countdown that ran out while the page was closed finishes as soon as we are back.
  useEffect(() => {
    const result = pomo.tick(stateRef.current, Date.now());
    if (result.finished) settle(result, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While running: redraw four times a second and finish the session at zero.
  useEffect(() => {
    if (!state.running) return undefined;
    const id = setInterval(() => {
      const time = Date.now();
      setNow(time);
      const result = pomo.tick(stateRef.current, time);
      if (result.finished) settle(result, true);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.running]);

  const time = state.running ? now : Date.now();
  const remaining = pomo.remainingSeconds(state, time);
  const elapsed = pomo.elapsedSeconds(state, time);
  const fraction = pomo.progress(state, time);
  const clock = pomo.formatClock(remaining);
  const breakMode = state.mode === 'break';

  // Show the countdown in the browser tab while it runs.
  useEffect(() => {
    document.title = state.running ? `${clock} · ${breakMode ? 'Break' : 'Focus'} · VibeFlow` : 'VibeFlow';
    return () => {
      document.title = 'VibeFlow';
    };
  }, [state.running, clock, breakMode]);

  const act = (fn) => {
    setFinished(null);
    setNow(Date.now());
    setStored(fn(stateRef.current, Date.now()));
  };

  const activeTask = tasks.find((task) => task.id === state.activeTaskId && task.status !== 'done');
  const reminder = REMINDERS[finished ? `finished-${finished}` : state.mode];
  const idle = !state.running && elapsed === 0;
  const pomodoros = state.completed;

  return (
    <section aria-labelledby="pomodoro-title" className={`${CLAY_CARD} flex flex-col gap-2.5 p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <TomatoClock progress={fraction} running={state.running} breakMode={breakMode} />
          <div className="min-w-0">
            <h2 id="pomodoro-title" className="text-xs font-medium text-text-muted">
              Pomodoro timer
            </h2>
            <p className="flex items-center gap-1.5 font-heading text-base font-semibold text-text-primary">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  state.running ? 'bg-brand-accent ring-4 ring-brand-accent/30' : 'bg-text-muted/40'
                }`}
              />
              {breakMode ? 'Break session' : 'Focus session'}
            </p>
          </div>
        </div>
        <ModeToggle mode={state.mode} disabled={state.running} onChange={(mode) => act((s, t) => pomo.setMode(s, mode, t))} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p role="timer" className="font-heading text-4xl font-bold leading-none tracking-tight text-text-primary tabular-nums">
          {clock}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              act((s, t) => (s.running ? pomo.pause(s, t) : pomo.start(s, t)));
            }}
            className={`${PRIMARY_BTN} inline-flex items-center gap-2 !px-4 !py-1.5`}
          >
            <Icon paths={state.running ? PAUSE_ICON_PATHS : PLAY_ICON_PATHS} className="h-4 w-4" strokeWidth={2} />
            {state.running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start'}
          </button>
          <button
            type="button"
            aria-label="Stop"
            title="Finish this session and log the focus time so far"
            disabled={idle}
            onClick={() => act((s, t) => pomo.stop(s, t))}
            className={PILL_BTN}
          >
            <Icon paths={STOP_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
            Stop
          </button>
          <button
            type="button"
            aria-label="Reset"
            title="Start the countdown over. Nothing is logged."
            disabled={idle}
            onClick={() => act((s) => pomo.reset(s))}
            className={PILL_BTN}
          >
            <Icon paths={RESET_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
            Reset
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label htmlFor="pomodoro-task" className="sr-only">
          Focus on task
        </label>
        <select
          id="pomodoro-task"
          value={activeTask?.id ?? ''}
          onChange={(event) => act((s) => pomo.setActiveTask(s, event.target.value))}
          className="min-w-0 max-w-[14rem] flex-1 truncate rounded-full bg-white px-3 py-1 text-xs font-medium text-text-primary shadow-pill ring-1 ring-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <option value="">Focus on: no task selected</option>
          {tasks
            .filter((task) => task.status !== 'done')
            .map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
        </select>
        <p className="font-mono text-xs text-text-muted">
          <span data-logged>Focus logged: {pomo.formatLogged(state.totalFocusSeconds)}</span>
          <span aria-hidden="true"> · </span>
          <span data-completed>
            {pomodoros} {pomodoros === 1 ? 'Pomodoro' : 'Pomodoros'}
          </span>
        </p>
      </div>

      <div role="status" className="flex items-center gap-2 rounded-xl bg-clay-pink/70 px-2 py-1.5 text-[11px] leading-4 text-clay-pink-ink">
        <IconTile className="h-6 w-6 rounded-lg bg-white/80 text-clay-pink-ink">
          <Icon paths={COFFEE_ICON_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
        </IconTile>
        <p className="min-w-0">
          <strong className="font-semibold">{reminder.title}</strong> {reminder.text}
        </p>
      </div>
    </section>
  );
}
