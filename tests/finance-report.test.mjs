import test from "node:test";
import assert from "node:assert/strict";
import { financeReport, amountCents, plannedCashFlow } from "../src/lib/finance-report.ts";
test("Actual-inspired report indexes cents without mixing planned entries or months",()=>{
  const row = (amount, patch={})=>({entry_date:"2026-12-10",category:"Alimentação",kind:"expense",status:"realized",amount,...patch});
  const rows = [row(.1),row(.2),row("3.45",{status:"planned"}),row("10.00",{kind:"income"}),row(100,{entry_date:"2026-11-30"}),row("bad"),row(8,{category:"__proto__"})];
  const r = financeReport(rows,"2026-12");
  assert.equal(r.totals.expense,830);
  assert.equal(r.totals.income,1000);
  assert.equal(r.totals.plannedExpense,345);
  assert.equal(r.net,170);
  assert.equal(r.invalid,1);
  assert.equal(r.count,5);
  assert.equal(r.categories.find(c=>c.name==="Alimentação").expense,30);
  assert.equal(amountCents(""),null);
  assert.equal(amountCents(-5),null);
});

test("A22 planned cash flow keeps overdue, realized and end boundary separate", () => {
  const row = (entry_date, amount, patch = {}) => ({
    entry_date, amount, category: "Pessoal", kind: "expense", status: "planned", ...patch,
  });
  const entries = [
    row("2026-12-12", 5),
    row("2026-12-13", .1),
    row("2026-12-13", .2),
    row("2026-12-14", "1.20", { kind: "income" }),
    row("2027-01-11", 2),
    row("2027-01-12", 500),
    row("2026-12-14", 50, { status: "realized" }),
    row("2026-12-14", 0.001),
    row("2026-02-30", 5),
    row("2026-12-14", "bad"),
  ];
  const original = structuredClone(entries);
  const report = plannedCashFlow(entries, "2026-12-13", "2027-01-12");
  assert.deepEqual(report.totals, { income: 120, expense: 230, net: -110, count: 4 });
  assert.deepEqual(report.overdueTotals, { income: 0, expense: 500, net: -500, count: 1 });
  assert.deepEqual(report.days.map(day => [day.date, day.cumulativeNet]), [
    ["2026-12-13", -30], ["2026-12-14", 90], ["2027-01-11", -110],
  ]);
  assert.equal(report.invalid, 3);
  assert.equal(report.validWindow, true);
  assert.deepEqual(entries, original);
});
test("A22 empty or invalid horizon does not fabricate a projection", () => {
  const report = plannedCashFlow([], "2026-12-13", "2027-01-12");
  assert.deepEqual(report.totals, { income: 0, expense: 0, net: 0, count: 0 });
  assert.deepEqual(report.days, []);
  assert.equal(plannedCashFlow([], "2026-12-13", "2026-12-13").validWindow, false);
  assert.equal(plannedCashFlow([], "2026-02-30", "2026-03-02").validWindow, false);
});
