/**
 * VibeFlow's icon set.
 *
 * Outline icons from Lucide (ISC license), inlined as SVG paths and drawn with a soft 1.75 stroke
 * and round ends, to sit comfortably next to the rounded clay look of References/look-and-feel.
 * Icons are decorative: whatever they mean is always also written out as text beside them.
 */

// Task type (M6)
export const TYPE_ICON_PATHS = {
  // sparkles
  feature: [
    'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z',
    'M20 3v4',
    'M22 5h-4',
    'M4 17v2',
    'M5 18H3',
  ],
  // bug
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

// Due-date state (M8): calendar, clock, circle-alert, check. Each state also has its own wording.
export const DUE_ICON_PATHS = {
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

// Copy Context buttons (M10): copy
export const COPY_ICON_PATHS = [
  'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2z',
  'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
];

// Owner dropdown hint (M7): chevron-down
export const CHEVRON_DOWN_PATHS = ['m6 9 6 6 6-6'];

// Validation errors and the delete confirmation: triangle-alert
export const ALERT_ICON_PATHS = [
  'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3',
  'M12 9v4',
  'M12 17h.01',
];

// "+ Task" button (M5): plus
export const PLUS_ICON_PATHS = ['M5 12h14', 'M12 5v14'];

// M12 controls: play, pause, stop (square), reset (rotate-ccw), speaker on/off, collapse chevron,
// break-reminder cup (coffee), and "bot" for the AI-Ready filter.
export const PLAY_ICON_PATHS = ['M6 3 20 12 6 21 6 3z'];
export const PAUSE_ICON_PATHS = ['M6 4h4v16H6z', 'M14 4h4v16h-4z'];
export const STOP_ICON_PATHS = ['M6 6h12v12H6z'];
export const RESET_ICON_PATHS = ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'];
export const VOLUME_ON_ICON_PATHS = [
  'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
  'M16 9a5 5 0 0 1 0 6',
  'M19.364 18.364a9 9 0 0 0 0-12.728',
];
export const VOLUME_OFF_ICON_PATHS = [
  'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
  'm22 9-6 6',
  'm16 9 6 6',
];
export const CHEVRON_UP_PATHS = ['m18 15-6-6-6 6'];
export const COFFEE_ICON_PATHS = [
  'M10 2v2',
  'M14 2v2',
  'M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1',
  'M6 2v2',
];
export const BOT_ICON_PATHS = [
  'M12 8V4H8',
  'M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z',
  'M2 14h2',
  'M20 14h2',
  'M15 13v2',
  'M9 13v2',
];

// Deliverable cards (M11): open-link arrow, and a line-icon stand-in for each deliverable that
// shows if its clay picture in src/assets/deliverables is missing or fails to load.
export const ARROW_UP_RIGHT_PATHS = ['M7 7h10v10', 'M7 17 17 7'];

export const DELIVERABLE_ICON_PATHS = {
  // presentation
  presentation: ['M2 3h20', 'M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3', 'm7 21 5-5 5 5'],
  // square-play
  demo: [
    'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'm9 8 6 4-6 4z',
  ],
  // file-text
  report: [
    'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z',
    'M14 2v4a2 2 0 0 0 2 2h4',
    'M10 9H8',
    'M16 13H8',
    'M16 17H8',
  ],
  // book-open
  documentation: [
    'M12 7v14',
    'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
  ],
};

/** Decorative SVG icon. Takes a list of path strings from above. */
export function Icon({ paths, className = 'h-4 w-4', strokeWidth = 1.75 }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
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

export function TypeIcon({ type, className }) {
  return <Icon paths={TYPE_ICON_PATHS[type] ?? TYPE_ICON_PATHS.feature} className={className} />;
}

/**
 * A small raised tile that holds an icon: soft top highlight, thin bottom lip (shadow-tile in
 * tailwind.config.js). Pass size and color classes, e.g. "h-8 w-8 bg-white text-text-primary".
 */
export function IconTile({ className = '', children }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl shadow-tile ${className}`}
    >
      {children}
    </span>
  );
}
