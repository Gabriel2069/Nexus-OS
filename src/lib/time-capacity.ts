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
