/**
 * Ordering rules for dragging cards between and within columns (M12). Pure functions.
 *
 * All tasks live in one array. A column shows the tasks with its status, in array order, so
 * "move a card" means: change its status if needed, and place it in the array right before the
 * card it was dropped in front of (or after the column's last card).
 */

/** Which slot a pointer is over: the number of cards whose middle is above the pointer. */
export function insertionIndex(cardMiddles, pointerY) {
  let index = 0;
  for (const middle of cardMiddles) {
    if (middle < pointerY) index += 1;
  }
  return index;
}

/**
 * @param {Array<{id: string, status: string}>} tasks
 * @param {string} id        the card being moved
 * @param {string} toStatus  the column it was dropped on
 * @param {string|null} beforeId  the card it was dropped in front of; null = at the end of the column
 * @returns a new array, or the very same array when nothing would change (so no needless save)
 */
export function moveTask(tasks, id, toStatus, beforeId = null) {
  const moving = tasks.find((task) => task.id === id);
  if (!moving || beforeId === id) return tasks;

  const rest = tasks.filter((task) => task.id !== id);
  const moved = moving.status === toStatus ? moving : { ...moving, status: toStatus };

  let at = beforeId === null ? -1 : rest.findIndex((task) => task.id === beforeId);
  if (at === -1) {
    // End of the target column, or the very end if that column is empty.
    let last = -1;
    rest.forEach((task, index) => {
      if (task.status === toStatus) last = index;
    });
    at = last === -1 ? rest.length : last + 1;
  }

  const next = [...rest.slice(0, at), moved, ...rest.slice(at)];
  const unchanged = moved === moving && next.every((task, index) => task === tasks[index]);
  return unchanged ? tasks : next;
}
