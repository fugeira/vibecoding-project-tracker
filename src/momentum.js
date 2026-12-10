/**
 * Momentum numbers for the header card (M12). Pure functions: tasks in, numbers out.
 * "Done" means status 'done'. Percentages are whole numbers, and an empty list is 0%, never NaN.
 */

const percentOf = (done, total) => (total === 0 ? 0 : Math.round((done / total) * 100));

/**
 * @param {Array<{status: string, assignee: string}>} tasks all tasks (never the filtered view)
 * @param {string[]} team names to report on, in display order
 */
export function computeMomentum(tasks, team) {
  const done = tasks.filter((task) => task.status === 'done').length;
  return {
    total: tasks.length,
    done,
    percent: percentOf(done, tasks.length),
    perOwner: team.map((name) => {
      const own = tasks.filter((task) => task.assignee === name);
      const ownDone = own.filter((task) => task.status === 'done').length;
      return { name, done: ownDone, total: own.length, percent: percentOf(ownDone, own.length) };
    }),
  };
}

/** A short, calm line under the overall number. */
export function momentumCaption({ total, percent }) {
  if (total === 0) return 'Add a task to start building momentum';
  if (percent === 0) return 'Pick one small win to begin';
  if (percent < 50) return 'Keep the rhythm going';
  if (percent < 100) return 'More than halfway there';
  return 'Everything is done. Take a breath.';
}
