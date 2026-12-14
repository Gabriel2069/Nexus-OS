import { OrbitStationArt } from "../components/OrbitStationArt";
import { StellarSpark } from "../components/CosmicEnvironment";
import { PageLoading } from "../components/PageLoading";
import { WorkspaceFeedback } from "../components/WorkspaceFeedback";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  CircleDollarSign,
  Landmark,
  PiggyBank,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  WalletCards,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { SurfaceCard } from "../components/SurfaceCard";
import { useNexus } from "../context/NexusContext";
import { dateKey, civilDate, shiftDate, APP_TIMEZONE } from "../lib/dates";
import { isDemoMode } from "../lib/supabase";
import { financeReport, amountCents, plannedCashFlow } from "../lib/finance-report";
import { normalizeSearch } from "../lib/navigation-state";
import { supabase } from "../lib/supabase";

type FinanceSnapshot = {
  id: string;
  snapshot_date: string;
  monthly_allowance: number | string;
  saved_money: number | string;
  spending_plan: number | string;
  note: string | null;
  source: string;
};
type FinanceEntry = {
  id: string;
  title: string;
  kind: "income" | "expense";
  category: string;
  amount: number | string;
  entry_date: string;
  status: "planned" | "realized";
  note: string | null;
};

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const number = (value: number | string | undefined) => Number(value ?? 0);
const today = dateKey;
const categories = [
  "Pessoal",
  "Alimentação",
  "Transporte",
  "Educação",
  "Lazer",
  "Patrimônio",
  "Outros",
];

export function FinancePage() {
  const { userId } = useNexus();
  const [snapshot, setSnapshot] = useState<FinanceSnapshot | null>(null);
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const writeLock = useRef(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("Pessoal");
  const [status, setStatus] = useState<"planned" | "realized">("realized");
  const [entryDate, setEntryDate] = useState(today());
  const [reportMonth, setReportMonth] = useState(() => today().slice(0,7));
  const [query, setQuery] = useState("");
  const [horizonDays, setHorizonDays] = useState(30);
  const [showAllPlanned, setShowAllPlanned] = useState(false);
  const [ledgerKind, setLedgerKind] = useState<"all" | "income" | "expense">("all");
  const [ledgerStatus, setLedgerStatus] = useState<"all" | "planned" | "realized">("all");
  const [visibleLimit, setVisibleLimit] = useState(15);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setSnapshot(null);
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [snap, ledger] = await Promise.all([
        supabase
          .from("financial_snapshots")
          .select("*")
          .eq("user_id", userId)
          .order("snapshot_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("personal_finance_entries")
          .select("*")
          .eq("user_id", userId)
          .order("entry_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(120),
      ]);
      if (snap.error) throw snap.error;
      if (ledger.error) throw ledger.error;
      setSnapshot((snap.data as FinanceSnapshot | null) ?? null);
      setEntries((ledger.data ?? []) as FinanceEntry[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar as finanças.",
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);
  useEffect(() => {
    void load();
  }, [load]);

  const allowance = number(snapshot?.monthly_allowance);
  const saved = number(snapshot?.saved_money);
  const spending = number(snapshot?.spending_plan);
  const planPct = allowance > 0 ? Math.round((spending / allowance) * 100) : 0;
  const protectedAmount = Math.max(0, allowance - spending);
  const updated = useMemo(
    () =>
      snapshot?.snapshot_date
        ? civilDate(snapshot.snapshot_date).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: APP_TIMEZONE,
          })
        : null,
    [snapshot],
  );
  const monthKey = today().slice(0, 7);
  const currentReport = useMemo(() => financeReport(entries, monthKey), [entries, monthKey]);
  const selectedReport = useMemo(() => financeReport(entries, reportMonth), [entries, reportMonth]);
  const realizedExpense = currentReport.totals.expense / 100;
  const realizedIncome = currentReport.totals.income / 100;
  const visibleEntries = useMemo(() => {
    const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return entries.filter(item => item.entry_date.startsWith(reportMonth) &&
      (ledgerKind === "all" || item.kind === ledgerKind) &&
      (ledgerStatus === "all" || item.status === ledgerStatus) &&
      terms.every(term => normalizeSearch(item.title + " " + item.category + " " + (item.note ?? "")).includes(term)));
  }, [entries, reportMonth, ledgerKind, ledgerStatus, query]);
  const reportLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: APP_TIMEZONE }).format(civilDate(reportMonth + "-01"));
  function shiftReportMonth(delta: number) {
    const date = civilDate(reportMonth + "-01");
    date.setUTCMonth(date.getUTCMonth() + delta);
    setReportMonth(dateKey(date).slice(0, 7));
    setVisibleLimit(15);
    setConfirmRemove(null);
  }
  const remainingPlan = spending - realizedExpense;
  const projectionStart = today();
  const projectionEnd = dateKey(shiftDate(civilDate(projectionStart), horizonDays));
  const projection = useMemo(
    () => plannedCashFlow(entries, projectionStart, projectionEnd),
    [entries, projectionStart, projectionEnd],
  );
  const formatDay = (key: string) =>
    civilDate(key).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      timeZone: APP_TIMEZONE,
    });

  async function addEntry() {
    if (
      writeLock.current ||
      !title.trim() ||
      amountCents(amount) === null || amountCents(amount) === 0 ||
      !entryDate
    )
      return;
    if (!userId) {
      setActionError(
        "Entre na sua conta para registrar movimentações. A demonstração não altera finanças.",
      );
      return;
    }
    writeLock.current = true;
    setAdding(true);
    setActionError(null);
    try {
      const { error } = await supabase.from("personal_finance_entries").insert({
        user_id: userId,
        title: title.trim(),
        kind,
        category,
        amount: amountCents(amount)! / 100,
        entry_date: entryDate,
        status,
      });
      if (error) throw error;
      setTitle("");
      setAmount("");
      setStatus("realized");
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o lançamento.",
      );
    } finally {
      writeLock.current = false;
      setAdding(false);
    }
  }
  async function removeEntry(id: string) {
    if (writeLock.current || !userId || confirmRemove !== id) return;
    writeLock.current = true;
    setConfirmRemove(null);
    setRemoving(id);
    setActionError(null);
    try {
      const { error } = await supabase
        .from("personal_finance_entries")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);
      if (error) throw error;
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o lançamento.",
      );
    } finally {
      writeLock.current = false;
      setRemoving(null);
    }
  }
  if (loading) return <PageLoading />;
  if (error) return <WorkspaceFeedback error={error} retry={load} />;

  return (
    <div className="page-stack finance-page">
      <section className="orbital-heading page-hero--amber finance-hero orbit-station-heading" data-station="finance">
        <OrbitStationArt station="finance"/>
        <div>
          <span className="eyebrow">Resumo atual</span>
          <h1>
            <StellarSpark />
            Finanças
          </h1>
          <p>
            Mesada, reserva e plano de gastos continuam no centro. Abaixo, você
            pode registrar o que realmente entrou ou saiu sem transformar isso
            numa planilha enorme.
          </p>
        </div>
        <div className="finance-hero__status">
          <ShieldCheck size={17} />
          <div>
            <span>Atualizado em</span>
            <strong>
              {updated ?? (loading ? "Carregando…" : "Sem registro")}
            </strong>
            <small>dados privados</small>
          </div>
        </div>
      </section>

      {actionError && (
        <p role="alert" className="orbital-action-error">
          {actionError}
        </p>
      )}
      {!snapshot && (
        <p className="panel-copy" role="status">
          Ainda não há resumo financeiro cadastrado. Os valores abaixo são dos
          registros carregados; a projeção depende de um resumo mensal.
        </p>
      )}
      {!userId && (
        <p className="panel-copy">
          {isDemoMode
            ? "Modo de demonstração: lançamentos exigem uma conta autenticada."
            : "Seu perfil precisa estar disponível para registrar movimentações."}
        </p>
      )}
      <div className="finance-vault">
      <div className="finance-vault__main">
      <SurfaceCard tone="slate" eyebrow="Análise de movimentações" title="Fluxo por categoria" className="finance-report">
        <div className="finance-report__period"><button className="icon-button" aria-label="Mês anterior" onClick={() => shiftReportMonth(-1)}><ChevronLeft size={18}/></button><strong>{reportLabel}</strong><button className="icon-button" aria-label="Próximo mês" onClick={() => shiftReportMonth(1)}><ChevronRight size={18}/></button><button className="secondary-button" onClick={() => {setReportMonth(monthKey);setVisibleLimit(15);setConfirmRemove(null);}}>Mês atual</button></div>
        <div className="finance-cashflow-visual"><div className="finance-cashflow-net"><span>Saldo do mês selecionado</span><strong>{brl.format(selectedReport.net/100)}</strong><small>Somente lançamentos realizados</small></div><div className="finance-cashflow-bars" role="img" aria-label={`Entradas ${brl.format(selectedReport.totals.income/100)}; saídas ${brl.format(selectedReport.totals.expense/100)}`}>
          {([{label:"Entradas",value:selectedReport.totals.income,kind:"income"},{label:"Saídas",value:selectedReport.totals.expense,kind:"expense"}] as const).map(b=><div key={b.kind}><span>{b.label}</span><div><i data-kind={b.kind} style={{width:(Math.max(selectedReport.totals.income,selectedReport.totals.expense)>0?100*b.value/Math.max(selectedReport.totals.income,selectedReport.totals.expense):0)+"%"}}/></div><strong>{brl.format(b.value/100)}</strong></div>)}
        </div></div>
        <div className="finance-report__totals">
          <div><span>Entradas realizadas</span><strong className="income">{brl.format(selectedReport.totals.income / 100)}</strong></div>
          <div><span>Saídas realizadas</span><strong className="expense">{brl.format(selectedReport.totals.expense / 100)}</strong></div>
          <div><span>Saldo dos registros</span><strong>{brl.format(selectedReport.net / 100)}</strong></div>
        </div>
        <div className="finance-report__categories">
          {selectedReport.categories.filter(c => c.expense > 0 || c.plannedExpense > 0).map(c => <div key={c.name}><header><strong>{c.name}</strong><span>{brl.format(c.expense / 100)}</span></header><div className="finance-report__bar"><span style={{ width: (selectedReport.totals.expense ? c.expense / selectedReport.totals.expense * 100 : 0) + "%" }}/></div><small>{c.plannedExpense ? brl.format(c.plannedExpense / 100) + " em saídas planejadas" : "Sem saída planejada"}</small></div>)}
          {!selectedReport.categories.some(c => c.expense > 0 || c.plannedExpense > 0) && <p className="muted">Nenhuma saída deste mês nos registros carregados.</p>}
        </div>
        <p className="muted">Saídas planejadas não são despesas realizadas. Saldo dos registros não é saldo bancário. Consulta parcial de até 120 lançamentos; {selectedReport.count} registros válidos no mês selecionado.{selectedReport.invalid ? " " + selectedReport.invalid + " registros inválidos não somados." : ""}</p>
      </SurfaceCard>
      <SurfaceCard
        tone="slate"
        eyebrow="Movimentações"
        title={"Registros · " + reportLabel}
      >
        <p className="panel-copy">
          Consulta limitada aos 120 últimos lançamentos. Use os filtros para consultar o mês selecionado. Totais e projeções consideram apenas dados carregados.
        </p>
        <div className="finance-ledger-filters"><label><Search size={16}/><input aria-label="Buscar movimentações" placeholder="Descrição ou categoria" value={query} onChange={e => {setQuery(e.target.value);setVisibleLimit(15);setConfirmRemove(null);}} /></label><select aria-label="Tipo de movimentação" value={ledgerKind} onChange={e=>{setLedgerKind(e.target.value as typeof ledgerKind);setVisibleLimit(15);setConfirmRemove(null);}}><option value="all">Todos os tipos</option><option value="income">Entradas</option><option value="expense">Saídas</option></select><select aria-label="Estado da movimentação" value={ledgerStatus} onChange={e=>{setLedgerStatus(e.target.value as typeof ledgerStatus);setVisibleLimit(15);setConfirmRemove(null);}}><option value="all">Todos os estados</option><option value="realized">Realizado</option><option value="planned">Planejado</option></select><small role="status">{Math.min(visibleLimit, visibleEntries.length)} de {visibleEntries.length}</small></div>
        <div className="finance-entry-list">
          {visibleEntries.slice(0, visibleLimit).map((item) => (
            <article key={item.id}>
              <span className={`finance-entry-kind ${item.kind}`}>
                {item.kind === "expense" ? "−" : "+"}
              </span>
              <div>
                <strong>{item.title}</strong>
                <small>
                  {item.category} ·{" "}
                  {civilDate(item.entry_date).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    timeZone: APP_TIMEZONE,
                  })}{" "}
                  · {item.status === "planned" ? "planejado" : "realizado"}
                </small>
              </div>
              <strong className={item.kind}>
                {item.kind === "expense" ? "-" : "+"}
                {brl.format(number(item.amount))}
              </strong>
              <button
                className="icon-button"
                disabled={adding || removing !== null}
                onClick={() => setConfirmRemove(item.id)}
                aria-label={`Excluir ${item.title}`}
              >
                <Trash2 size={14} />
              </button>
              {confirmRemove === item.id && <div className="finance-remove-confirm"><span>Excluir este lançamento permanentemente?</span><button className="secondary-button" disabled={!!removing} onClick={() => void removeEntry(item.id)}>Confirmar exclusão</button><button className="secondary-button" onClick={() => setConfirmRemove(null)}>Cancelar</button></div>}
            </article>
          ))}
          {!visibleEntries.length && (
            <div className="empty-compact">
              <ReceiptText size={17} />
              Nenhuma movimentação corresponde ao mês e aos filtros selecionados.
            </div>
          )}
          {visibleEntries.length > visibleLimit && <button className="secondary-button" onClick={() => setVisibleLimit(n => n + 15)}>Mostrar mais registros</button>}
        </div>
      </SurfaceCard>
      </div>
      <aside className="finance-vault__side" aria-label="Registrar e planejar recursos">
      <SurfaceCard
        tone="blue"
        eyebrow="Registro rápido"
        title="Entrada ou saída"
      >
        <fieldset
          className="finance-entry-form"
          disabled={adding || removing !== null}
        >
          <label>
            <span>Descrição</span>
            <input
              aria-label="Descrição do lançamento"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: lanche, livro, cinema…"
            />
          </label>
          <div className="finance-entry-form__row">
            <label>
              <span>Tipo</span>
              <select
                aria-label="Tipo de lançamento"
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value as "income" | "expense")
                }
              >
                <option value="expense">Saída</option>
                <option value="income">Entrada</option>
              </select>
            </label>
            <label>
              <span>Valor em reais</span>
              <input
                inputMode="decimal"
                type="number"
                min="0"
                step="0.01"
                aria-label="Valor em reais"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="R$ 0"
              />
            </label>
            <label>
              <span>Categoria</span>
              <select
                aria-label="Categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Data</span>
              <input
                type="date"
                aria-label="Data do lançamento"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </label>
          </div>
          <div className="finance-entry-form__footer">
            <div className="view-switcher">
              <button
                aria-pressed={status === "realized"}
                className={status === "realized" ? "active" : ""}
                onClick={() => setStatus("realized")}
              >
                Já aconteceu
              </button>
              <button
                aria-pressed={status === "planned"}
                className={status === "planned" ? "active" : ""}
                onClick={() => setStatus("planned")}
              >
                Planejado
              </button>
            </div>
            <button
              className="primary-button"
              disabled={
                !userId ||
                adding ||
                !title.trim() ||
                amountCents(amount) === null || amountCents(amount) === 0 ||
                !entryDate
              }
              onClick={() => void addEntry()}
            >
              <Plus size={15} />
              {adding ? "Registrando…" : "Registrar"}
            </button>
          </div>
        </fieldset>
      </SurfaceCard>

      <section className="finance-metrics">
        <SurfaceCard tone="blue" className="finance-metric">
          <span className="finance-metric__icon">
            <WalletCards size={18} />
          </span>
          <div>
            <span>Mesada</span>
            <strong>{snapshot ? brl.format(allowance) : "—"}</strong>
            <small>valor mensal cadastrado</small>
          </div>
        </SurfaceCard>
        <SurfaceCard
          tone="green"
          className="finance-metric finance-metric--primary"
        >
          <span className="finance-metric__icon">
            <PiggyBank size={18} />
          </span>
          <div>
            <span>Dinheiro guardado</span>
            <strong>{snapshot ? brl.format(saved) : "—"}</strong>
            <small>reserva registrada</small>
          </div>
        </SurfaceCard>
        <SurfaceCard tone="amber" className="finance-metric">
          <span className="finance-metric__icon">
            <CircleDollarSign size={18} />
          </span>
          <div>
            <span>Plano de gastos</span>
            <strong>{snapshot ? brl.format(spending) : "—"}</strong>
            <small>{planPct}% da mesada</small>
          </div>
        </SurfaceCard>
      </section>

      <section className="finance-layout">
        <SurfaceCard tone="amber" eyebrow="Mesada" title="Plano mensal">
          <div className="finance-plan">
            <div className="finance-plan__header">
              <div>
                <span>Planejado para gastos</span>
                <strong>{snapshot ? brl.format(spending) : "—"}</strong>
              </div>
              <div>
                <span>Não destinado ao plano</span>
                <strong>{snapshot ? brl.format(protectedAmount) : "—"}</strong>
              </div>
            </div>
            <div className="finance-plan__bar">
              <span style={{ width: `${Math.min(100, planPct)}%` }} />
            </div>
            <p>
              Esse restante não é tratado automaticamente como dinheiro livre
              para gastar.
            </p>
          </div>
        </SurfaceCard>
        <SurfaceCard tone="green" eyebrow="Reserva" title="Dinheiro guardado">
          <div className="finance-reserve">
            <Landmark size={25} />
            <strong>{snapshot ? brl.format(saved) : "—"}</strong>
            <span>registrados como reserva</span>
          </div>
        </SurfaceCard>
      </section>

      <section className="finance-ledger-summary">
        <SurfaceCard tone="rose">
          <span>Saídas realizadas</span>
          <strong>{brl.format(realizedExpense)}</strong>
          <small>neste mês</small>
        </SurfaceCard>
        <SurfaceCard tone="green">
          <span>Entradas registradas</span>
          <strong>{brl.format(realizedIncome)}</strong>
          <small>além do resumo fixo</small>
        </SurfaceCard>
        <SurfaceCard tone={remainingPlan < 0 ? "rose" : "blue"}>
          <span>Plano ainda disponível</span>
          <strong>{snapshot ? brl.format(remainingPlan) : "—"}</strong>
          <small>
            {remainingPlan < 0 ? "acima do planejado" : "do plano de gastos"}
          </small>
        </SurfaceCard>
      </section>

      <SurfaceCard
        tone="slate"
        eyebrow="Projeção de lançamentos"
        title="Horizonte financeiro"
        className="finance-report"
      >
        <div className="view-switcher" aria-label="Horizonte de planejamento">
          {[30, 60, 90].map((days) => (
            <button
              key={days}
              className={days === horizonDays ? "active" : ""}
              aria-pressed={days === horizonDays}
              onClick={() => {
                setHorizonDays(days);
                setShowAllPlanned(false);
              }}
            >
              {days} dias
            </button>
          ))}
        </div>
        <div className="finance-report__totals">
          <div><span>Entradas previstas</span><strong className="income">{brl.format(projection.totals.income / 100)}</strong></div>
          <div><span>Saídas previstas</span><strong className="expense">{brl.format(projection.totals.expense / 100)}</strong></div>
          <div><span>Fluxo líquido previsto</span><strong>{brl.format(projection.totals.net / 100)}</strong></div>
        </div>
        <p className="muted">De {formatDay(projectionStart)} até {formatDay(dateKey(shiftDate(civilDate(projectionEnd), -1)))}. Considera somente lançamentos planejados carregados; não é saldo bancário nem inclui mesada ou recorrências presumidas.</p>
        {projection.overdue.length > 0 && (
          <div className="finance-report__categories">
            <div>
              <header><strong>Planejamentos anteriores ainda pendentes</strong><span>{projection.overdueTotals.count}</span></header>
              <small>Entradas {brl.format(projection.overdueTotals.income / 100)} · Saídas {brl.format(projection.overdueTotals.expense / 100)}. Não somadas ao horizonte.</small>
            </div>
          </div>
        )}
        <div className="finance-report__categories">
          {projection.days.slice(0, showAllPlanned ? undefined : 8).map((day) => (
            <div key={day.date}>
              <header><strong>{formatDay(day.date)}</strong><span>{brl.format(day.net / 100)}</span></header>
              <small>Entradas {brl.format(day.income / 100)} · Saídas {brl.format(day.expense / 100)} · Acumulado previsto {brl.format(day.cumulativeNet / 100)}</small>
            </div>
          ))}
          {!projection.days.length && <p className="muted">Nenhum lançamento planejado neste horizonte nos registros carregados.</p>}
        </div>
        {projection.days.length > 8 && (
          <button className="secondary-button" onClick={() => setShowAllPlanned((value) => !value)}>
            {showAllPlanned ? "Mostrar menos datas" : "Mostrar todas as datas"}
          </button>
        )}
        {projection.invalid > 0 && <p className="muted">{projection.invalid} planejamentos inválidos não somados.</p>}
      </SurfaceCard>

      </aside>
      </div>
    </div>
  );
}
