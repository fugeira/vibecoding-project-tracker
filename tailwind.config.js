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
      // 200 ms fade for toasts (DESIGN.md §7), and a gentle idle bob for the tomato while the timer runs.
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        bob: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-2px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        bob: 'bob 2.4s ease-in-out infinite',
      },
      // "Tactile" depth from References/look-and-feel: a soft top highlight, a thin darker bottom
      // lip, and a diffuse drop shadow. Box-shadows take no layout space, so cards keep their height.
      boxShadow: {
        tile: 'inset 0 1px 0 rgba(255,255,255,0.85), 0 2px 0 0 rgba(26,29,20,0.10), 0 6px 10px -6px rgba(26,29,20,0.25)',
        chip: '0 1px 0 0 rgba(26,29,20,0.10)',
        'chip-alarm': '0 2px 0 0 #7A1030',
        'lip-soft': '0 2px 0 0 rgba(93,96,84,0.16), 0 5px 10px -5px rgba(26,29,20,0.18)',
        'lip-primary': 'inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 0 0 #6A2BB8, 0 10px 16px -8px rgba(106,43,184,0.55)',
        'card-presentation': 'inset 0 1px 0 rgba(255,255,255,0.45), 0 6px 0 0 #6A2BB8, 0 16px 24px -12px rgba(106,43,184,0.55)',
        'card-demo': 'inset 0 1px 0 rgba(255,255,255,0.55), 0 6px 0 0 #9BB91B, 0 16px 24px -12px rgba(110,140,10,0.5)',
        'card-report': 'inset 0 1px 0 rgba(255,255,255,0.55), 0 6px 0 0 #DD8FBC, 0 16px 24px -12px rgba(200,90,150,0.45)',
        'card-documentation': 'inset 0 1px 0 rgba(255,255,255,0.55), 0 6px 0 0 #C9C25A, 0 16px 24px -12px rgba(150,140,30,0.45)',
        // M12 soft-clay surfaces: a bright top highlight (specular), a faint inner glow, and a long soft shadow.
        clay: 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -3px 8px rgba(154,84,235,0.06), 0 1px 0 rgba(26,29,20,0.04), 0 22px 34px -20px rgba(80,45,140,0.30)',
        'clay-lift': 'inset 0 1px 0 rgba(255,255,255,0.95), 0 2px 0 rgba(26,29,20,0.06), 0 28px 40px -14px rgba(80,45,140,0.45)',
        pill: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 0 0 rgba(93,96,84,0.14), 0 6px 10px -6px rgba(26,29,20,0.2)',
        'pill-active': 'inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 0 0 #6A2BB8, 0 6px 10px -6px rgba(106,43,184,0.5)',
        bar: 'inset 0 1px 0 rgba(255,255,255,0.5), 0 1px 0 rgba(106,43,184,0.35)',
        track: 'inset 0 1px 3px rgba(80,45,140,0.18)',
      },
      // Tokens mirror DESIGN.md §2 (Stitch palette). Keep both files in sync.
      colors: {
        brand: {
          primary: '#9A54EB', // bg-brand-primary, text-brand-primary
          accent: '#C3E83C',
          deep: '#470084', // eyebrow labels and small purple text (about 12:1 on surface-page)
        },
        // The four Deliverable Anchor cards (DESIGN.md §2). Base color + readable ink per card.
        deliverable: {
          presentation: '#9A54EB',
          'presentation-deep': '#7C3FD1', // darker end of the purple, keeps white text at about 6:1
          demo: '#C3E83C',
          'demo-ink': '#293500',
          report: '#F6BADB',
          'report-ink': '#4B223C',
          documentation: '#EFEA7B',
          'documentation-ink': '#343200',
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
        // Soft pink of the break-reminder strip (References/look-and-feel). Illustration use only.
        clay: {
          pink: '#FAD9EB',
          'pink-ink': '#4B223C',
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
