/* Adapted from super-productivity/super-productivity
 * fce500a8bf618f217cec38fa7ebdb83f4ba6e02e
 * get-tasks-within-and-beyond-budget.ts and create-sorted-blocker-blocks.ts
 * Copyright (c) 2018 Johannes Millan. MIT, docs/licenses/SUPER-PRODUCTIVITY-MIT.txt.
 */
export type TimeRange = { start: number; end: number };
export function mergeTimeRanges(blockedBlocks: TimeRange[]): TimeRange[] {
  // Sort a copy, then merge consecutive overlapping/touching blocks.
  const valid = blockedBlocks.filter(b => Number.isFinite(b.start) && Number.isFinite(b.end) && b.end > b.start).map(b => ({ ...b })).sort((a, b) => a.start - b.start);
  if (valid.length <= 1) return valid;
  const merged: TimeRange[] = [valid[0]];
  for (let i = 1; i < valid.length; i++) {
    const current = valid[i], last = merged[merged.length - 1];
    if (current.start <= last.end) last.end = Math.max(last.end, current.end);
    else merged.push(current);
  }
  return merged;
}
export function capacityBetween(blockers: TimeRange[], start: number, end: number) {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { free: [], busy: [], freeMinutes: 0, busyMinutes: 0 };
  const busy = mergeTimeRanges(blockers.map(b => ({ start: Math.max(start, b.start), end: Math.min(end, b.end) })));
  const free: TimeRange[] = [];
  let cursor = start;
  for (const block of busy) {
    if (cursor < block.start) free.push({ start: cursor, end: block.start });
    cursor = Math.max(cursor, block.end);
  }
  if (cursor < end) free.push({ start: cursor, end });
  const sum = (ranges: TimeRange[]) => Math.floor(ranges.reduce((n, b) => n + b.end - b.start, 0) / 60000);
  return { free, busy, freeMinutes: sum(free), busyMinutes: sum(busy) };
}
export function tasksWithinBudget<T>(tasks: T[], budget: number, getTimeLeftForTask: (task: T) => number) {
  const beyond: T[] = [], within: T[] = [];
  let remainingBudget = Math.max(0, budget);
  let isOverBudget = false;
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    if (isOverBudget) { beyond.push(task); continue; }
    const timeLeftForTask = getTimeLeftForTask(task);
    if (!Number.isFinite(timeLeftForTask) || timeLeftForTask <= 0 || timeLeftForTask > remainingBudget) {
      isOverBudget = true; beyond.push(task);
    } else { within.push(task); remainingBudget -= timeLeftForTask; }
  }
  return { beyond, within, isSomeTimeLeftForLastOverBudget: remainingBudget > 0 };
}

/** Calendar availability for an explicit window, using the shared A12 interval
 * union. Optional commitments are not blockers. Long events are kept separate
 * for review because the current occurrence contract has no all-day flag.
 */
export function calendarCapacity(
  events: readonly { start: Date; end: Date; isOptional: boolean }[],
  start: Date,
  end: Date,
) {
  const blockers = events.filter(event => {
    const a = event.start.getTime(), b = event.end.getTime();
    return !event.isOptional && Number.isFinite(a) && Number.isFinite(b) &&
      b > a && b - a < 20 * 60 * 60_000;
  });
  const capacity = capacityBetween(
    blockers.map(event => ({ start: event.start.getTime(), end: event.end.getTime() })),
    start.getTime(),
    end.getTime(),
  );
  const windows = capacity.free.map(range => ({
    start: new Date(range.start),
    end: new Date(range.end),
    minutes: Math.floor((range.end - range.start) / 60_000),
  }));
  return { ...capacity, windows };
}
