# Vibecoding Project Tracker — Design

**Status:** Complete (design-done)

**Why this file exists.** This tracker is your tool. It should look like *your* tool — not a generic Kanban with default Tailwind blue. Twenty minutes of design decisions here will be visible on every screen for as long as you use this tracker.

**Who owns this.** You. Fill it in right after (or alongside) the PRD review in M2. Before you start M4 (`data-model`), this file should be filled in and the colors should already be in `tailwind.config.js`.

---

## 1. Mood / vibe

One sentence that captures the feeling the tracker should leave you with.

Calm, tactile soft-clay workspace where vibecoding tasks, AI handoffs, and reusable prompt context stay clear and effortless.

Two or three references that capture the vibe (links to dribbble shots, screenshots of apps you admire, Pinterest boards — anything visual):

- Full Figma file (`hackathon-foundation-wip`): https://www.figma.com/design/Dw3lh1AsFE9bVWtXD4qFx9/hackathon-foundation-wip
- Specific reference frame (`node-id=32-3764`): https://www.figma.com/design/Dw3lh1AsFE9bVWtXD4qFx9/hackathon-foundation-wip?node-id=32-3764&m=dev
- Figma Make soft-clay / bubble UI explorations

Anti-references — what we are explicitly **not** trying to look like:

- Cluttered enterprise spreadsheets, harsh neon/aggressive alarm clutter, or generic unstyled default templates.

## 2. Color palette

These are the colors the build milestones will reference. Once chosen, paste the hex values into `tailwind.config.js` so you and your AI teammates can use Tailwind utility classes (e.g. `bg-brand-primary`, `border-due-warning`).

### Brand

| Token | Hex | Where it shows up |
|---|---|---|
| `brand-primary` | `#9A54EB` | Header, "+" button, focus rings |
| `brand-accent` | `#C3E83C` | Highlights, hover states, links |
| `surface-page` | `#F7F4FE` | Page background |
| `surface-card` | `#FFFFFF` | Card background |
| `text-primary` | `#1A1D14` | Body text |
| `text-muted` | `#5D6054` | Captions, dates, counts |

### Task type (M6 `tag-style`)

| Token | Hex | When used |
|---|---|---|
| `type-feature` | `#526600` | Cards tagged `feature` (accent stripe + icon). Green family support: `#C3E83C` (accent), `#F2FAD8` (tint) |
| `type-bug` | `#4B223C` | Cards tagged `bug` (accent stripe + icon). Pink family support: `#F6BADB` (accent), `#FEF2F8` (tint) |

### Due-date states (M8 `due-tint`)

| Token | Hex | When used |
|---|---|---|
| `due-safe` | `#F2FAD8` | Calm: 24 hours or more left (covers "more than 2 days out" and "due tomorrow"). Pale green chip with a `brand-accent` ring and a calendar icon. |
| `due-warning` | `#FCFBE2` | Warning: less than 24 hours left (due today). Butter chip with a `due-warning-accent` ring and a clock icon. |
| `due-overdue` | `#FEF2F8` | Reserved. Matches the bug tint, so the Overdue chip uses the solid `due-overdue-accent` instead. |
| `due-neutral` | `#E9E8F6` | Done (overrides date). Muted chip with a check icon. |
| `due-warning-accent` | `#8A5A00` | Ring and icon on the warning chip (about 5.7:1 on `due-warning`). |
| `due-overdue-accent` | `#A3173A` | Solid Overdue chip with white text (about 7.7:1). |

A task is due at the end of its due day (local time). Rules live in `src/dueState.js`; a task in Done is always neutral.

### Alerts (validation errors, delete confirmation)

| Token | Hex | When used |
|---|---|---|
| `alert-surface` | `#EFEAF9` | Background of the empty-title message and the delete confirmation. Text on it is `text-primary` (`#1A1D14`, about 14:1), always with a warning icon. Kept separate from the `type-bug` colors so Bug stays purely a task type. |

## 3. Typography

| Role | Font | Why |
|---|---|---|
| Heading | Plus Jakarta Sans | Friendly geometric letterforms with clear hierarchy for page and column headings. |
| Body | Inter | Crisp, dependable legibility at 14px across task cards, inputs, and prompt context. |
| Monospace (tags, badges, code) | JetBrains Mono | Distinct spacing for task IDs, tags, timestamps, and prompt context blocks. |

Suggested sizes (override only if the design demands it):

- Page title: 24 px / semibold
- Section header: 16 px / semibold uppercase
- Card title: 14 px / medium
- Body: 14 px / regular
- Caption: 12 px / regular muted

## 4. Component principles

One short sentence per element. These set the tone for the build phase. The modal and the anchor board should both feel like they came from this doc, whichever AI teammate generated them.

- **Cards:** Tactile rounded cards with a left accent stripe for task type, clean padding, and subtle elevation.
- **Buttons:** Clear, approachable controls with comfortable hit targets, visible focus states, and no visual clutter.
- **Modal:** Centered focused dialog over a soft dimmed backdrop so editing tasks and context feels calm.
- **Empty states:** Light dashed containers with encouraging, low-friction copy that invites adding the next step.
- **Drag affordance (if used):** Simple status controls and optional smooth drag-and-drop without crowding card surfaces.

## 5. Voice / microcopy

Three lines of microcopy that capture the tone of the product. Keep it short — these are the words a stressed user reads at 11pm.

| Where | Text |
|---|---|
| "+" button label | `+ Task` |
| Empty column placeholder | `Nothing here yet — ready for the next step.` |
| Toast after "Copy as Prompt Context" | `Prompt context copied — ready to paste.` |
| Confirm-delete message | `Delete this task? This action cannot be undone.` |
| Handoff toast (M7 `task-owner`) | `Handed off to {name}.` |

## 6. Logo / wordmark

The tracker probably doesn't need a logo, but it does need a name and a wordmark style.

- **Product name:** `VibeFlow`
- **Wordmark style:** `Clean heading wordmark in brand-primary with a soft clay accent dot, keeping the header light and focused.`

## 7. Out of scope (this hackathon)

To keep design tight, the following are explicitly not part of `design-done`:

- A dark mode toggle. Pick one mode and ship it.
- Multiple themes. One brand, applied consistently.
- Animations beyond a 200 ms fade on toast notifications.
- A custom icon set. Use [Lucide icons](https://lucide.dev) via Tailwind classes if you need any.

---

*DESIGN.md version: hackathon-starter v1*
