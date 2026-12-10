import { useState } from 'react';
import { DELIVERABLES, isHttpUrl, normalizeUrl } from './deliverables.js';
import { ARROW_UP_RIGHT_PATHS, CHEVRON_UP_PATHS, DELIVERABLE_ICON_PATHS, Icon } from './icons.jsx';
import { PILL_BTN } from './ui.js';

/**
 * Deliverable Anchor Board (M11): four pinned cards above the Kanban board, one per final
 * deliverable, each holding a single link. Looks follow References/look-and-feel
 * (colored cards with a tactile bottom lip, number chip, raised clay-icon tile).
 *
 * Props: `anchors` = [{ id, label, url }] x4 (see src/deliverables.js), `onChange(id, url)`.
 */

// Clay pictures sliced from References/look-and-feel/clay_icons_style.png into small files.
// A missing file simply gives no entry, and the line icon is shown instead.
const IMAGES = import.meta.glob('./assets/deliverables/*.jpg', { eager: true, import: 'default' });
const imageFor = (id) => IMAGES[`./assets/deliverables/${id}.jpg`] ?? null;

// Full class strings so Tailwind can see them. Text on each card is dark ink on the light colors
// and white on the purple (whose darker lower half keeps small white text above 4.5:1).
const CARD_STYLES = {
  presentation:
    'bg-gradient-to-b from-deliverable-presentation to-deliverable-presentation-deep text-white shadow-card-presentation',
  demo: 'bg-deliverable-demo text-deliverable-demo-ink shadow-card-demo',
  report: 'bg-deliverable-report text-deliverable-report-ink shadow-card-report',
  documentation: 'bg-deliverable-documentation text-deliverable-documentation-ink shadow-card-documentation',
};

function DeliverableCard({ index, item, anchor, onChange }) {
  const [focused, setFocused] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const url = anchor.url ?? '';
  const linked = isHttpUrl(url);
  const hasText = url.trim() !== '';
  const image = imageFor(item.id);
  const statusId = `deliverable-${item.id}-status`;

  // Empty field: hollow dot. A working http(s) link: filled dot. Text that is not a link yet
  // keeps the hollow dot, and only says "Check link" once the field has been left.
  const statusLabel = linked ? 'Linked' : hasText ? (focused ? 'Keep typing…' : 'Check link') : 'No link yet';

  return (
    <li
      data-deliverable={item.id}
      data-linked={linked ? 'true' : 'false'}
      className={`group relative min-w-0 overflow-hidden rounded-3xl p-4 lg:p-3 xl:p-4 ${CARD_STYLES[item.id]}`}
    >
      {/* Soft translucent ring, as in the reference. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-8 h-36 w-36 rounded-full border-[20px] border-white/20"
      />

      <div className="relative flex min-w-0 items-center justify-between gap-2">
        <span className="shrink-0 rounded-full bg-white/70 px-2.5 py-0.5 font-mono text-xs font-medium text-text-primary">
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="flex min-w-0 items-center gap-2">
          <span
            id={statusId}
            data-status={linked ? 'linked' : 'empty'}
            className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-medium text-text-primary"
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                linked ? 'bg-text-primary ring-2 ring-brand-accent' : 'border-2 border-text-muted'
              }`}
            />
            {statusLabel}
          </span>

          {linked ? (
            <a
              href={url.trim()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${item.label} link in a new tab`}
              className="grid h-7 w-7 place-items-center rounded-full bg-white/70 text-text-primary shadow-chip transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-text-primary"
            >
              <Icon paths={ARROW_UP_RIGHT_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
            </a>
          ) : (
            <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-white/25 opacity-60">
              <Icon paths={ARROW_UP_RIGHT_PATHS} className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
          )}
        </div>
      </div>

      {/* Title block on the left, raised icon tile on the right. The tile and the text scale down
          together at the 4-column widths (lg), where each card is narrowest, so they never touch. */}
      <div className="relative mt-3 flex min-w-0 items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] lg:text-[10px] lg:tracking-[0.06em] xl:text-[11px] xl:tracking-[0.14em]">
            {item.eyebrow}
          </p>
          <h3 className="font-heading text-xl font-bold leading-7 lg:text-base lg:leading-6 xl:text-xl xl:leading-7">
            {item.label}
          </h3>
        </div>

        <span
          aria-hidden="true"
          className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white text-text-primary shadow-tile transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none lg:h-12 lg:w-12 lg:rounded-xl xl:h-16 xl:w-16 xl:rounded-2xl"
        >
          {image && !imageFailed ? (
            <img
              src={image}
              alt=""
              draggable={false}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Icon
              paths={DELIVERABLE_ICON_PATHS[item.id]}
              className="h-8 w-8 lg:h-6 lg:w-6 xl:h-8 xl:w-8"
              strokeWidth={1.5}
            />
          )}
        </span>
      </div>

      <div className="relative mt-3">
        <label htmlFor={`deliverable-${item.id}`} className="sr-only">
          {item.label} link
        </label>
        <input
          id={`deliverable-${item.id}`}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="Enter URL..."
          value={url}
          aria-describedby={statusId}
          aria-invalid={hasText && !linked && !focused ? 'true' : undefined}
          onChange={(event) => onChange(item.id, event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            // Tidy on leaving: trim, and turn "example.com" into "https://example.com".
            onChange(item.id, normalizeUrl(event.target.value));
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="w-full rounded-xl bg-white px-3 py-2 text-sm text-text-primary shadow-inner ring-1 ring-black/10 placeholder:text-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-text-primary"
        />
      </div>
    </li>
  );
}

export default function Deliverables({ anchors, onChange, collapsed = false, onToggle }) {
  const linkedCount = anchors.filter((anchor) => isHttpUrl(anchor.url ?? '')).length;

  return (
    <section aria-labelledby="deliverables-title" className="mb-1">
      <div
        className={`flex flex-col gap-1 transition-[margin] duration-300 sm:flex-row sm:items-end sm:justify-between sm:gap-4 ${
          collapsed ? 'mb-2' : 'mb-3'
        }`}
      >
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-deep">
            Stay outcome-led
          </p>
          <h2 id="deliverables-title" className="font-heading text-lg font-semibold text-text-primary">
            Deliverable Anchor Board
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="hidden text-xs text-text-muted lg:block">
            Four outcomes keeping every task pointed in the right direction.
          </p>
          <span
            data-linked-count
            className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-text-primary shadow-pill ring-1 ring-black/5"
          >
            {linkedCount}/4 linked
          </span>
          <button
            type="button"
            data-banner-toggle
            aria-expanded={!collapsed}
            aria-controls="deliverables-body"
            onClick={onToggle}
            className={PILL_BTN}
          >
            <Icon
              paths={CHEVRON_UP_PATHS}
              className={`h-3.5 w-3.5 transition-transform duration-300 motion-reduce:transition-none ${
                collapsed ? 'rotate-180' : ''
              }`}
              strokeWidth={2}
            />
            {collapsed ? 'Expand' : 'Collapse'}
          </button>
        </div>
      </div>

      {/* The body folds by animating its row height from 1fr to 0fr. While folded it is inert, so
          Tab skips the hidden fields. The inner box has side and bottom padding so the cards'
          soft shadows are not clipped, and negative margins cancel that padding. */}
      <div
        id="deliverables-body"
        data-collapsed={collapsed ? 'true' : 'false'}
        aria-hidden={collapsed ? 'true' : undefined}
        inert={collapsed ? '' : undefined}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="-mx-2 min-h-0 overflow-hidden">
          <div className="px-2 pb-6">
            {/* 1 column on phones, 2 on tablets and split screens, 4 on wide screens (1024px and up). */}
            <ul className="grid grid-cols-1 gap-4 pb-2 sm:grid-cols-2 lg:grid-cols-4">
              {DELIVERABLES.map((item, index) => (
                <DeliverableCard
                  key={item.id}
                  index={index}
                  item={item}
                  anchor={anchors.find((anchor) => anchor.id === item.id) ?? { id: item.id, label: item.label, url: null }}
                  onChange={onChange}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
