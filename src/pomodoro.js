/**
 * Pomodoro timer logic (M12). Plain JS with no React: every function takes the current time as an
 * argument and returns a new state, so the rules can be tested with a fake clock.
 *
 * State (saved in localStorage as 'vibetracker.pomodoro'):
 *   mode               'focus' (25 min) or 'break' (5 min)
 *   running            true while the countdown is moving
 *   endsAt             epoch ms when it will hit zero; only set while running
 *   remaining          seconds left; only used while NOT running
 *   totalFocusSeconds  all focus time logged so far
 *   completed          Pomodoros finished (a full 25 min focus session run to zero)
 *   activeTaskId       optional task being worked on
 *
 * Because the countdown is stored as an end time, it stays correct if the tab is throttled,
 * the computer sleeps, or the page is reloaded while it runs.
 *
 * Controls:
 *   start / pause   move or hold the countdown
 *   stop            finish the session now: focus time spent so far is LOGGED, the clock goes back to full
 *   reset           throw this attempt away: back to full, nothing logged
 *   setMode         switching Focus/Break first stops the current session (so focus time is never lost)
 */

export const DURATIONS = { focus: 25 * 60, break: 5 * 60 };

export function initialPomodoro() {
  return {
    mode: 'focus',
    running: false,
    endsAt: null,
    remaining: DURATIONS.focus,
    totalFocusSeconds: 0,
    completed: 0,
    activeTaskId: null,
  };
}

const wholeNumber = (value) => Number.isFinite(value) && value >= 0;

/** Makes saved data safe to use: bad or missing fields fall back to defaults instead of crashing. */
export function sanitizePomodoro(stored) {
  const base = initialPomodoro();
  if (!stored || typeof stored !== 'object') return base;

  const mode = stored.mode === 'break' ? 'break' : 'focus';
  const full = DURATIONS[mode];
  const running = stored.running === true && Number.isFinite(stored.endsAt);
  const remaining = wholeNumber(stored.remaining) ? Math.min(Math.floor(stored.remaining), full) : full;

  return {
    mode,
    running,
    endsAt: running ? stored.endsAt : null,
    remaining,
    totalFocusSeconds: wholeNumber(stored.totalFocusSeconds) ? Math.floor(stored.totalFocusSeconds) : 0,
    completed: wholeNumber(stored.completed) ? Math.floor(stored.completed) : 0,
    activeTaskId: typeof stored.activeTaskId === 'string' ? stored.activeTaskId : null,
  };
}

/** Whole seconds left on the clock (rounded up, so a fresh 25:00 shows 25:00). */
export function remainingSeconds(state, now) {
  if (state.running && Number.isFinite(state.endsAt)) {
    return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
  }
  return state.remaining;
}

/** Seconds used so far in this session. */
export function elapsedSeconds(state, now) {
  return Math.max(0, DURATIONS[state.mode] - remainingSeconds(state, now));
}

/** 0 to 1: how far through the session we are. */
export function progress(state, now) {
  return Math.min(1, elapsedSeconds(state, now) / DURATIONS[state.mode]);
}

export function start(state, now) {
  if (state.running) return state;
  const remaining = state.remaining > 0 ? state.remaining : DURATIONS[state.mode];
  return { ...state, running: true, remaining, endsAt: now + remaining * 1000 };
}

export function pause(state, now) {
  if (!state.running) return state;
  return { ...state, running: false, endsAt: null, remaining: remainingSeconds(state, now) };
}

/** Finish the session now. In Focus, the time spent so far is added to the log. */
export function stop(state, now) {
  const logged = state.mode === 'focus' ? elapsedSeconds(state, now) : 0;
  return {
    ...state,
    running: false,
    endsAt: null,
    remaining: DURATIONS[state.mode],
    totalFocusSeconds: state.totalFocusSeconds + logged,
  };
}

/** Back to a full clock without logging anything. */
export function reset(state) {
  return { ...state, running: false, endsAt: null, remaining: DURATIONS[state.mode] };
}

export function setMode(state, mode, now) {
  if (mode !== 'focus' && mode !== 'break') return state;
  if (mode === state.mode) return state;
  return { ...stop(state, now), mode, remaining: DURATIONS[mode] };
}

export function setActiveTask(state, taskId) {
  return { ...state, activeTaskId: typeof taskId === 'string' && taskId ? taskId : null };
}

/**
 * Call regularly. If the countdown has reached zero it finishes the session and moves to the
 * other mode (paused, ready for the next Start). Returns { state, finished }, where finished is
 * 'focus' or 'break' when a session just ended, else null.
 */
export function tick(state, now) {
  if (!state.running || !Number.isFinite(state.endsAt) || state.endsAt - now > 0) {
    return { state, finished: null };
  }
  if (state.mode === 'focus') {
    return {
      finished: 'focus',
      state: {
        ...state,
        mode: 'break',
        running: false,
        endsAt: null,
        remaining: DURATIONS.break,
        totalFocusSeconds: state.totalFocusSeconds + DURATIONS.focus,
        completed: state.completed + 1,
      },
    };
  }
  return {
    finished: 'break',
    state: { ...state, mode: 'focus', running: false, endsAt: null, remaining: DURATIONS.focus },
  };
}

/** 83 -> "01:23". */
export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/** 5400 -> "1h 30m". Whole minutes only. */
export function formatLogged(totalSeconds) {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
