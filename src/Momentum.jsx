import { Avatar } from './Avatar.jsx';
import { computeMomentum, momentumCaption } from './momentum.js';
import { CLAY_CARD, PILL_BTN, PILL_ON } from './ui.js';

/**
 * Soft-clay Momentum card for the header cockpit (M12): overall completion plus one bubble
 * progress bar per teammate. Clicking a teammate's row isolates their tasks on the board;
 * clicking it again (or "All") brings everyone back. The numbers come from src/momentum.js and
 * always use ALL tasks, never the filtered view, so they do not jump around while filtering.
 */

function Bar({ percent, tall = false }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden rounded-full bg-due-neutral shadow-track ${tall ? 'h-3.5' : 'h-2.5'}`}
    >
      <div
        data-bar-fill
        className="h-full rounded-full bg-gradient-to-r from-brand-primary to-[#B07BF2] shadow-bar transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export default function Momentum({ tasks, team, filter, onFilter }) {
  const momentum = computeMomentum(tasks, team);

  return (
    <section aria-labelledby="momentum-title" className={`${CLAY_CARD} flex flex-col gap-2.5 p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="momentum-title" className="text-xs font-medium text-text-muted">
            Project momentum
          </h2>
          <p className="font-heading text-2xl font-bold leading-8 text-text-primary">
            <span data-momentum-percent>{momentum.percent}%</span> complete
          </p>
        </div>
        <span
          aria-hidden="true"
          className="grid h-10 min-w-[3rem] shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-brand-primary to-deliverable-presentation-deep px-2 font-heading text-sm font-bold text-white shadow-lip-primary"
        >
          {momentum.percent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Project completion"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={momentum.percent}
      >
        <Bar percent={momentum.percent} tall />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-xs text-text-muted">
          <span data-momentum-count>
            {momentum.done} of {momentum.total} tasks done
          </span>
          <span aria-hidden="true"> · </span>
          {momentumCaption(momentum)}
        </p>
        <button
          type="button"
          aria-pressed={filter === null}
          onClick={() => onFilter(null)}
          className={`${PILL_BTN} shrink-0 !py-0.5 ${filter === null ? PILL_ON : ''}`}
        >
          All
        </button>
      </div>

      <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
        {momentum.perOwner.map((owner) => {
          const selected = filter === owner.name;
          return (
            <li key={owner.name} className="min-w-0">
              <button
                type="button"
                data-momentum-owner={owner.name}
                aria-pressed={selected}
                title={owner.name}
                aria-label={`${owner.name}: ${owner.done} of ${owner.total} done. ${
                  selected ? 'Showing only their tasks. Press to show everyone.' : 'Show only their tasks.'
                }`}
                onClick={() => onFilter(selected ? null : owner.name)}
                className={`grid w-full grid-cols-[auto_minmax(0,3.25rem)_minmax(0,1fr)_auto] items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  selected ? PILL_ON : 'hover:bg-due-neutral/70'
                }`}
              >
                <Avatar name={owner.name} size="sm" />
                <span className="truncate text-xs font-medium text-text-primary">{owner.name.split(' ')[0]}</span>
                <Bar percent={owner.percent} />
                <span data-owner-count className="font-mono text-[11px] font-medium text-text-muted">
                  {owner.done}/{owner.total}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
