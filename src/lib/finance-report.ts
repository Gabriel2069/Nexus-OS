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
