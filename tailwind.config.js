/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Fonts mirror DESIGN.md §3. Loaded in index.html.
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      // 200 ms fade for toasts (DESIGN.md §7).
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
      },
      // Tokens mirror DESIGN.md §2 (Stitch palette). Keep both files in sync.
      colors: {
        brand: {
          primary: '#9A54EB', // bg-brand-primary, text-brand-primary
          accent: '#C3E83C',
        },
        surface: {
          page: '#F7F4FE',    // bg-surface-page
          card: '#FFFFFF',
        },
        text: {
          primary: '#1A1D14', // text-text-primary
          muted: '#5D6054',
        },
        type: {
          // feature: green family
          feature: '#526600',        // bg-type-feature
          'feature-accent': '#C3E83C',
          'feature-tint': '#F2FAD8',
          // bug: pink family
          bug: '#4B223C',            // bg-type-bug
          'bug-accent': '#F6BADB',
          'bug-tint': '#FEF2F8',
        },
        due: {
          safe: '#F2FAD8',    // bg-due-safe
          warning: '#FCFBE2',
          overdue: '#FEF2F8',
          neutral: '#E9E8F6',
          // Stronger companions for the ring/icon (warning) and the solid chip (overdue).
          'warning-accent': '#8A5A00', // ring-due-warning-accent
          'overdue-accent': '#A3173A', // bg-due-overdue-accent
        },
        // Neutral lavender surface for validation errors and delete confirmation.
        // Deliberately separate from the bug type colors.
        alert: {
          surface: '#EFEAF9', // bg-alert-surface
        },
        // Aliases kept for the starter scaffold; same values as type-feature / type-bug.
        feature: '#526600',
        bug: '#4B223C',
      },
    },
  },
  plugins: [],
};
