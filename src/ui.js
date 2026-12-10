// Shared soft-clay building blocks (DESIGN.md §4), written as full class strings so Tailwind sees them.
// Raised parts have a bright top highlight, a faint thin bottom lip and a long soft shadow; those
// shadows are box-shadows (see tailwind.config.js), so they never change an element's size.

export const BTN =
  'rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2';

// Raised purple button: soft gradient, darker bottom lip, presses down.
// White text stays above 4.5:1 because the gradient ends in the deeper purple.
export const PRIMARY_BTN = `${BTN} rounded-2xl bg-gradient-to-b from-brand-primary to-deliverable-presentation-deep text-white shadow-lip-primary transition hover:brightness-105 active:translate-y-0.5 active:shadow-none`;

// Round-ended "bubble" button on a white surface (Stop, Reset, Sound, filters).
export const PILL_BTN =
  'inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-text-primary shadow-pill ring-1 ring-black/5 transition hover:bg-due-neutral active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary';

// A pressed-in bubble (the selected filter, the selected mode).
export const PILL_ON =
  'bg-brand-primary/10 text-text-primary ring-2 ring-brand-primary shadow-none';

// A soft-clay card: rounded-3xl, white to faint lavender, bright top edge, long diffuse shadow.
export const CLAY_CARD =
  'relative isolate min-w-0 overflow-hidden rounded-3xl bg-gradient-to-b from-white to-[#F9F7FE] shadow-clay ring-1 ring-brand-primary/5';
