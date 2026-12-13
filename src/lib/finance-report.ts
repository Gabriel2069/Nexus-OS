/* Cash-flow index adapted from Actual Budget, reports/util.ts indexCashFlow.
 * Copyright James Long, MIT. Full notice: docs/licenses/ACTUAL-BUDGET-MIT.txt.
 * Upstream d008ef94cf275a96b6bcab13a697a1fbf167a8f9.
 * The NexOS ledger has no transfer/account model: index by category and kind,
 * use integer cents, and keep planned records separate from realized records.
 */
export type ReportEntry = {
  entry_date: string;
  category: string;
  kind: "income" | "expense";
  status: "planned" | "realized";
  amount: number | string;
};
export function amountCents(value: number | string) {
  const n = typeof value === "string" && !value.trim() ? NaN : Number(value);
  const cents = Math.round(n * 100);
  return Number.isFinite(n) && n > 0 && Number.isSafeInteger(cents) ? cents : null;
}
export function financeReport(entries: ReportEntry[], month: string) {
  const results = new Map<string, { expense: number; income: number; plannedExpense: number; plannedIncome: number }>();
  let invalid = 0;
  let count = 0;
  for (const item of entries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.entry_date) || item.entry_date.slice(0,7) !== month) continue;
    const amount = amountCents(item.amount);
    if (amount === null || !["income", "expense"].includes(item.kind) || !["planned", "realized"].includes(item.status)) { invalid++; continue; }
    count++;
    const category = item.category.trim() || "Sem categoria";
    const existing = results.get(category) ?? { expense: 0, income: 0, plannedExpense: 0, plannedIncome: 0 };
    const key = item.status === "realized" ? item.kind : item.kind === "expense" ? "plannedExpense" : "plannedIncome";
    results.set(category, { ...existing, [key]: existing[key] + amount });
  }
  const categories = Array.from(results, ([name, values]) => ({ name, ...values })).sort((a,b) => b.expense - a.expense || a.name.localeCompare(b.name, "pt-BR"));
  const totals = categories.reduce((sum, c) => ({ expense: sum.expense + c.expense, income: sum.income + c.income, plannedExpense: sum.plannedExpense + c.plannedExpense, plannedIncome: sum.plannedIncome + c.plannedIncome }), { expense: 0, income: 0, plannedExpense: 0, plannedIncome: 0 });
  return { categories, totals, invalid, count, net: totals.income - totals.expense };
}

/** Planned cash flow on civil dates. No assumed salary, bank balance or recurrence.
 * A22 extends the existing Actual Budget-derived index with original NexOS logic.
 * End is exclusive; overdue entries remain separate from future projections.
 */
export function plannedCashFlow<T extends ReportEntry>(
  entries: readonly T[],
  start: string,
  end: string,
) {
  const validDate = (key: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const date = new Date(key + "T12:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === key;
  };
  const validWindow = validDate(start) && validDate(end) && start < end;
  const upcoming: { entry: T; cents: number }[] = [];
  const overdue: { entry: T; cents: number }[] = [];
  let invalid = 0;
  if (validWindow) {
    for (const entry of entries) {
      if (entry.status !== "planned") continue;
      const cents = amountCents(entry.amount);
      if (!validDate(entry.entry_date) || cents === null || cents === 0 ||
          (entry.kind !== "income" && entry.kind !== "expense")) {
        invalid++;
        continue;
      }
      if (entry.entry_date < start) overdue.push({ entry, cents });
      else if (entry.entry_date < end) upcoming.push({ entry, cents });
    }
  }
  const summarize = (items: typeof upcoming) => {
    const income = items.reduce((sum, row) => sum + (row.entry.kind === "income" ? row.cents : 0), 0);
    const expense = items.reduce((sum, row) => sum + (row.entry.kind === "expense" ? row.cents : 0), 0);
    return { income, expense, net: income - expense, count: items.length };
  };
  upcoming.sort((a, b) => a.entry.entry_date.localeCompare(b.entry.entry_date));
  overdue.sort((a, b) => a.entry.entry_date.localeCompare(b.entry.entry_date));
  const byDate = new Map<string, typeof upcoming>();
  for (const row of upcoming) {
    const key = row.entry.entry_date;
    const group = byDate.get(key) ?? [];
    group.push(row);
    byDate.set(key, group);
  }
  let cumulativeNet = 0;
  const days = Array.from(byDate, ([date, rows]) => {
    const totals = summarize(rows);
    cumulativeNet += totals.net;
    return { date, ...totals, cumulativeNet };
  });
  return { validWindow, invalid, upcoming, overdue, days, totals: summarize(upcoming), overdueTotals: summarize(overdue) };
}
