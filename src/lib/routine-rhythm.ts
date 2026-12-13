import { civilDate, dateKey, shiftDate } from "./dates";
import type { Routine, RoutineCompletion } from "../types/nexus";

/** Original NexOS implementation; historical records are positive evidence only.
 * Current routine schedules are not projected backwards as historical obligations.
 */
export function routineRhythm(
  routines: readonly Routine[],
  completions: readonly RoutineCompletion[],
  today: string,
  routineId?: string,
) {
  const selected = routines.filter(r => r.is_active && (!routineId || r.id === routineId));
  const ids = new Set(selected.flatMap(r => (r.routine_items ?? []).map(i => i.id)));
  const dates = Array.from({length:28}, (_, i) => dateKey(shiftDate(civilDate(today), i-27)));
  const byDay = new Map(dates.map(day => [day, new Set<string>()]));
  for (const row of completions) {
    if (ids.has(row.routine_item_id)) byDay.get(row.completion_date)?.add(row.routine_item_id);
  }
  const days = dates.map(key => ({key, count:byDay.get(key)!.size}));
  const todayIds = byDay.get(today) ?? new Set<string>();
  const weekday = civilDate(today).getUTCDay();
  const scheduled = selected.filter(r => !r.days_of_week.length || r.days_of_week.includes(weekday));
  const items = [...new Map(scheduled.flatMap(r => r.routine_items ?? []).map(item => [item.id,item])).values()];
  const required = items.filter(item => !item.is_optional);
  const optional = items.filter(item => item.is_optional);
  return {
    days,
    activeDays:days.filter(day=>day.count>0).length,
    recorded:days.reduce((sum,day)=>sum+day.count,0),
    todayRequired:required.length,
    todayDone:required.filter(item=>todayIds.has(item.id)).length,
    todayOptional:optional.length,
    todayOptionalDone:optional.filter(item=>todayIds.has(item.id)).length,
  };
}
