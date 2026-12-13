import test from "node:test";
import assert from "node:assert/strict";
import { financeReport, amountCents } from "../src/lib/finance-report.ts";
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
