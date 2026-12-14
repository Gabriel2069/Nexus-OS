import { civilDate, dateKey, shiftDate } from "../../src/lib/dates.ts";

export function googlePeriod(period:"today" | "tomorrow" | "week",now=new Date()){
  const start=shiftDate(civilDate(dateKey(now)),period==="tomorrow"?1:0);
  const end=shiftDate(start,period==="week"?7:1);
  const key=(d:Date)=>d.toISOString().slice(0,10);
  return {timeMin:key(start)+"T00:00:00-03:00",timeMax:key(end)+"T00:00:00-03:00"};
}
/** Query is a literal Drive filename fragment, not a caller-controlled query expression. */
export function driveNameQuery(query?:string) {
  return query ? "trashed=false and name contains '" + query.trim().replaceAll("\\","\\\\").replaceAll("'","\\'") + "'" : "trashed=false";
}
