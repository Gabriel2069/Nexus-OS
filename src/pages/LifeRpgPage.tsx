import { OrbitEvolutionMap } from "../components/OrbitEvolutionMap";
import { StellarSpark, CosmicTexture } from "../components/CosmicEnvironment";
import { PageLoading } from "../components/PageLoading";
import { WorkspaceFeedback } from "../components/WorkspaceFeedback";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Crosshair,
  LockKeyhole,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState, useRef } from "react";
import { ProgressRing } from "../components/ProgressRing";
import { SurfaceCard } from "../components/SurfaceCard";
import { RoutineRhythm } from "../components/RoutineRhythm";
import { CampaignAtlas } from "../components/CampaignAtlas";
import { RewardCatalog } from "../components/RewardCatalog";
import { useNexus } from "../context/NexusContext";
import { navigate } from "../lib/router";
import { dateKey, civilDate, shiftDate } from "../lib/dates";

type Selection = {
  kind: "attribute" | "reward" | "achievement";
  id: string;
} | null;

export function LifeRpgPage() {
  const { workspace, claimReward, loading, error, refresh } = useNexus();
  const [message, setMessage] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [achievementFilter, setAchievementFilter] = useState<"all" | "unlocked" | "locked">("all");
  const [rewardFilter, setRewardFilter] = useState<"all" | "available">("all");
  const redeemLock = useRef(false);
  const [redeeming, setRedeeming] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  function closeInspector() {
    setSelection(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  const profile = workspace.profile;
  const currentLevelXp = (profile?.xp_total ?? 0) % 500;
  const levelPct = Math.round((currentLevelXp / 500) * 100);
  const seasonXp = useMemo(() => {
    if (!workspace.season?.starts_on) return 0;
    return workspace.activity
      .filter(
        (e) => Number.isFinite(Date.parse(e.created_at)) &&
          dateKey(new Date(e.created_at)) >= (workspace.season?.starts_on ?? "") &&
          (!workspace.season?.ends_on || dateKey(new Date(e.created_at)) <= workspace.season.ends_on),
      )
      .reduce((s, e) => s + Math.max(0, e.xp_delta), 0);
  }, [workspace.activity, workspace.season]);
  const seasonPct = Math.min(
    100,
    Math.round((seasonXp / Math.max(workspace.season?.xp_goal ?? 1, 1)) * 100),
  );
  const unlocked = workspace.achievements.filter((item) => item.unlocked_at);
  const achievements = workspace.achievements.filter((item) => achievementFilter === "all" || Boolean(item.unlocked_at) === (achievementFilter === "unlocked"));
  const available = workspace.rewards.filter((item) => item.is_active && !!profile && profile.level >= item.minimum_level && profile.nexus_coins >= item.cost);
  const rewards = rewardFilter === "available" ? available : workspace.rewards;
  const week = useMemo(() => {
    const end = civilDate(dateKey());
    const byDay = new Map<string, number>();
    for (const e of workspace.activity) {
      if (!Number.isFinite(Date.parse(e.created_at))) continue;
      const key = dateKey(new Date(e.created_at));
      byDay.set(key, (byDay.get(key) ?? 0) + Math.max(0, e.xp_delta));
    }
    return Array.from({ length: 7 }, (_, i) => {
      const date = shiftDate(end, i - 6);
      return { key: dateKey(date), label: new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short" }).format(date), xp: byDay.get(dateKey(date)) ?? 0 };
    });
  }, [workspace.activity]);
  const weekMax = Math.max(1, ...week.map((day) => day.xp));
  const selectedAttribute =
    selection?.kind === "attribute"
      ? workspace.attributes.find((a) => a.id === selection.id)
      : null;
  const selectedReward =
    selection?.kind === "reward"
      ? workspace.rewards.find((r) => r.id === selection.id)
      : null;
  const selectedAchievement =
    selection?.kind === "achievement"
      ? workspace.achievements.find((a) => a.id === selection.id)
      : null;
  const attrMissions = selectedAttribute
    ? workspace.missions
        .filter(
          (m) =>
            m.attribute_id === selectedAttribute.id &&
            ["A fazer", "Em andamento"].includes(m.status),
        )
        .slice(0, 6)
    : [];
  async function redeem(id: string) {
    if (redeemLock.current) return;
    redeemLock.current = true;
    setRedeeming(true);
    setMessage(null);
    try {
      const reward = await claimReward(id);
      setMessage(`${reward} resgatada.`);
      closeInspector();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Não foi possível resgatar.");
    } finally {
      redeemLock.current = false;
      setRedeeming(false);
    }
  }
  function inspect(next: Selection) {
    trigger.current = document.activeElement as HTMLElement;
    setSelection(next);
    if (window.matchMedia("(max-width:760px)").matches)
      window.setTimeout(
        () =>
          document.querySelector(".rpg-inspector")?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "instant"
              : "smooth",
            block: "start",
          }),
        80,
      );
  }

  if (loading) return <PageLoading />;
  if (error) return <WorkspaceFeedback error={error} retry={refresh} />;

  return (
    <div className="page-stack rpg-page rpg-page--consultable">
      <section className="rpg-hero">
        <CosmicTexture />
        <div className="rpg-hero__sigil">
          <Sparkles size={29} />
        </div>
        <div className="rpg-hero__identity">
          <span className="eyebrow">Seu progresso</span>
          <h1>
            <StellarSpark />
            {profile?.display_name ?? "Jogador"}
          </h1>
          <p>
            {profile?.class_name ?? "Tecelão"} ·{" "}
            {profile?.title ?? "Iniciado da Trama"}
          </p>
          {profile?.motto && (
            <small className="rpg-motto">“{profile.motto}”</small>
          )}
          <div className="level-track">
            <span style={{ width: `${levelPct}%` }} />
          </div>
          <small>{currentLevelXp} / 500 XP para o próximo nível</small>
        </div>
        <div className="rpg-hero__level">
          <span>NÍVEL</span>
          <strong>{profile?.level ?? 1}</strong>
          <div>
            <Coins size={13} />
            <span>{profile?.nexus_coins ?? 0} coins</span>
          </div>
        </div>
      </section>
      {message && (
        <div className="orbital-action-error" role="status">
          {message}
        </div>
      )}

      <OrbitEvolutionMap attributes={workspace.attributes} level={profile?.level ?? 1} selected={selection?.kind==="attribute"?selection.id:null} onSelect={id=>inspect({kind:"attribute",id})}/>
      <section className="evolution-atlas" aria-label="Mapa de evolução">
      <div className="evolution-atlas__attributes">
      <div className="evolution-atlas__heading"><span className="eyebrow">Constelação pessoal</span><h2>Atributos</h2></div>
      <section className="attribute-grid attribute-grid--rpg">
        {workspace.attributes.map((attr, index) => (
          <button
            className={`attribute-card attribute-card--button tone-${attr.color ?? "slate"} ${selection?.kind === "attribute" && selection.id === attr.id ? "selected" : ""}`}
            key={attr.id}
            aria-pressed={
              selection?.kind === "attribute" && selection.id === attr.id
            }
            onClick={() => inspect({ kind: "attribute", id: attr.id })}
          >
            <div className="evolution-node" aria-hidden="true"><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="23" fill="none" stroke="var(--hairline)" strokeWidth="2" strokeDasharray="2 3"/><circle cx="27" cy="27" r="18" fill="none" stroke="var(--deck-accent)" strokeWidth="3" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,(attr.xp%400)/4))} 100`} transform="rotate(-90 27 27)"/></svg><strong>{String(index+1).padStart(2,"0")}</strong></div>
            <div>
              <span>
                {attr.icon && <b className="attribute-symbol">{attr.icon}</b>}
                {attr.label}
              </span>
              <strong>Nv. {attr.level}</strong>
            </div>
            <p>{attr.description}</p>
            <div className="attribute-xp-track">
              <span style={{ width: `${((attr.xp % 400) / 400) * 100}%` }} />
            </div>
            <small>{attr.xp % 400} / 400 XP</small>
          </button>
        ))}
      </section>

      </div>
      <aside className="evolution-atlas__history">
      <SurfaceCard eyebrow="Atividade registrada" title="Constelação de progresso" className="rpg-week-card">
        <div className="rpg-week-summary"><strong>{week.reduce((sum, d) => sum + d.xp, 0).toLocaleString("pt-BR")} XP</strong><span>Ganhos nos últimos 7 dias</span></div>
        <div className="rpg-week-chart" aria-label="XP ganho por dia">
          {week.map((d) => <div key={d.key}><strong>{d.xp}</strong><span className="rpg-week-track"><span style={{ height: Math.max(0, d.xp / weekMax * 100) + "%" }} /></span><small>{d.label}</small></div>)}
        </div>
        <p className="muted">Histórico carregado, ganhos positivos. Um dia sem XP não representa fracasso nem implica perda de nível.</p>
      </SurfaceCard>
      </aside>
      </section>
      <RoutineRhythm />
      <CampaignAtlas />
      <RewardCatalog />
      <div className="evolution-atlas__heading"><span className="eyebrow">Jornada / continuidade</span><h2>Temporada e recompensas</h2></div>
      <section className="split-grid">
        <SurfaceCard
          tone="violet"
          eyebrow="Temporada"
          title={workspace.season?.name ?? "Nenhuma temporada ativa"}
        >
          <div className="ring-row">
            <ProgressRing
              value={seasonPct}
              label="temporada"
              detail={`${seasonXp} / ${workspace.season?.xp_goal ?? 0} XP`}
              size="lg"
            />
            <div className="journey-notes">
              <div>
                <Swords size={16} />
                <span>
                  <strong>Objetivo final</strong>
                  {workspace.season?.boss_name ?? "Sem objetivo cadastrado"}
                </span>
              </div>
              <div>
                <Trophy size={16} />
                <span>
                  <strong>Recompensa</strong>
                  {workspace.season?.final_reward ??
                    "Sem recompensa cadastrada"}
                </span>
              </div>
              <div>
                <Zap size={16} />
                <span>
                  <strong>Missões concluídas</strong>
                  {
                    workspace.activity.filter(
                      (e) => e.event_type === "mission.completed",
                    ).length
                  }{" "}
                  registradas
                </span>
              </div>
            </div>
          </div>
        </SurfaceCard>
        <SurfaceCard tone="amber" eyebrow="Coins" title="Recompensas">
          <div className="rpg-filterbar"><label>Recompensas <select value={rewardFilter} onChange={(e) => setRewardFilter(e.target.value as typeof rewardFilter)}><option value="all">Todas</option><option value="available">Posso resgatar ({available.length})</option></select></label></div>
          <div className="reward-list">
            {!rewards.length && (
              <p className="empty-compact">{rewardFilter === "available" ? "Nenhuma recompensa disponível para o saldo e nível atuais." : "Nenhuma recompensa cadastrada."}</p>
            )}
            {rewards.map((reward) => (
              <button
                className={`reward-card ${selection?.kind === "reward" && selection.id === reward.id ? "selected" : ""}`}
                key={reward.id}
                aria-pressed={
                  selection?.kind === "reward" && selection.id === reward.id
                }
                onClick={() => inspect({ kind: "reward", id: reward.id })}
              >
                <span className="reward-icon">
                  <Award size={16} />
                </span>
                <div>
                  <strong>{reward.name}</strong>
                  <small>{reward.description}</small>
                </div>
                <span className="reward-cost">
                  <Coins size={12} />
                  <span>{reward.cost}</span>
                </span>
              </button>
            ))}
          </div>
        </SurfaceCard>
      </section>

      <section
        className={`rpg-detail-workspace ${selection ? "has-inspector" : ""}`}
      >
        <SurfaceCard
          tone="violet"
          eyebrow="Conquistas"
          title={`${unlocked.length} / ${workspace.achievements.length} desbloqueadas`}
        >
          <div className="rpg-filterbar"><label>Conquistas <select value={achievementFilter} onChange={(e) => setAchievementFilter(e.target.value as typeof achievementFilter)}><option value="all">Todas</option><option value="unlocked">Desbloqueadas ({unlocked.length})</option><option value="locked">A descobrir</option></select></label></div>
          <div className="achievement-grid">
            {!achievements.length && (
              <p className="empty-compact">
                {workspace.achievements.length ? "Nenhuma conquista nesta seleção." : "As conquistas cadastradas aparecem aqui."}
              </p>
            )}
            {achievements.map((item) => (
              <button
                className={`achievement-card achievement-card--button ${item.unlocked_at ? "is-unlocked" : ""} ${selection?.kind === "achievement" && selection.id === item.id ? "selected" : ""}`}
                key={item.id}
                aria-pressed={
                  selection?.kind === "achievement" && selection.id === item.id
                }
                onClick={() => inspect({ kind: "achievement", id: item.id })}
              >
                <span className="achievement-card__icon">
                  {item.unlocked_at ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    <LockKeyhole size={17} />
                  )}
                </span>
                <div>
                  <div className="achievement-card__title">
                    <strong>{item.name}</strong>
                    <span>{item.rarity}</span>
                  </div>
                  <p>{item.criteria}</p>
                  <small>
                    +{item.xp_reward} XP · +{item.coin_reward} coins
                  </small>
                </div>
              </button>
            ))}
          </div>
        </SurfaceCard>

        {selection && (
          <aside className="rpg-inspector">
            {selectedAttribute && (
              <>
                <SurfaceCard
                  tone={selectedAttribute.color ?? "violet"}
                  className="entity-inspector"
                >
                  <div className="entity-inspector__header">
                    <div>
                      <span className="eyebrow">Atributo</span>
                      <h2>
                        {selectedAttribute.icon} {selectedAttribute.label}
                      </h2>
                    </div>
                    <button
                      className="icon-button"
                      aria-label="Fechar detalhes"
                      onClick={closeInspector}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p className="panel-copy">{selectedAttribute.description}</p>
                  <div className="entity-inspector__meta">
                    <span>Nv. {selectedAttribute.level}</span>
                    <span>{selectedAttribute.xp % 400}/400 XP</span>
                    <span>
                      {400 - (selectedAttribute.xp % 400)} XP até o próximo
                    </span>
                  </div>
                </SurfaceCard>
                <SurfaceCard
                  eyebrow="Ligação real"
                  title={`${attrMissions.length} missões abertas`}
                >
                  <div className="project-linked-missions">
                    {attrMissions.map((m) => (
                      <button
                        key={m.id}
                        onClick={() =>
                          navigate(
                            `/foco?minutes=${m.duration_minutes ?? 45}&mission=${m.id}`,
                          )
                        }
                      >
                        <span
                          className={`rank-chip rank-${m.rank.toLowerCase()}`}
                        >
                          {m.rank}
                        </span>
                        <div>
                          <strong>{m.title}</strong>
                          <small>
                            {m.duration_minutes ?? 45} min · {m.priority}
                          </small>
                        </div>
                        <Crosshair size={14} />
                      </button>
                    ))}
                    {!attrMissions.length && (
                      <div className="empty-compact">
                        Nenhuma missão aberta está ligada diretamente a este
                        atributo. Você não precisa criar uma só para alimentar a
                        barra.
                      </div>
                    )}
                  </div>
                </SurfaceCard>
              </>
            )}
            {selectedReward && (
              <SurfaceCard tone="amber" className="entity-inspector">
                <div className="entity-inspector__header">
                  <div>
                    <span className="eyebrow">Recompensa</span>
                    <h2>{selectedReward.name}</h2>
                  </div>
                  <button
                    className="icon-button"
                    aria-label="Fechar detalhes"
                    onClick={closeInspector}
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className="panel-copy">{selectedReward.description}</p>
                <div className="entity-inspector__meta">
                  <span>
                    <Coins size={12} />
                    {selectedReward.cost} coins
                  </span>
                  <span>Nível {selectedReward.minimum_level}+</span>
                  <span>Saldo: {profile?.nexus_coins ?? 0}</span>
                </div>
                <button
                  className="primary-button"
                  disabled={
                    redeeming || !selectedReward.is_active || !profile ||
                    (profile?.nexus_coins ?? 0) < selectedReward.cost ||
                    (profile?.level ?? 1) < selectedReward.minimum_level
                  }
                  onClick={() => void redeem(selectedReward.id)}
                >
                  <Award size={15} />
                  {redeeming
                    ? "Resgatando…"
                    : !selectedReward.is_active ? "Recompensa inativa"
                    : !profile ? "Perfil indisponível"
                    : (profile?.nexus_coins ?? 0) < selectedReward.cost
                      ? "Coins insuficientes"
                      : "Resgatar recompensa"}
                </button>
              </SurfaceCard>
            )}
            {selectedAchievement && (
              <SurfaceCard
                tone={selectedAchievement.unlocked_at ? "green" : "slate"}
                className="entity-inspector"
              >
                <div className="entity-inspector__header">
                  <div>
                    <span className="eyebrow">
                      Conquista · {selectedAchievement.rarity}
                    </span>
                    <h2>{selectedAchievement.name}</h2>
                  </div>
                  <button
                    className="icon-button"
                    aria-label="Fechar detalhes"
                    onClick={closeInspector}
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className="panel-copy">
                  {selectedAchievement.criteria ||
                    selectedAchievement.description}
                </p>
                <div className="entity-inspector__meta">
                  <span>+{selectedAchievement.xp_reward} XP</span>
                  <span>+{selectedAchievement.coin_reward} coins</span>
                  <span>
                    {selectedAchievement.unlocked_at
                      ? `Desbloqueada em ${new Date(selectedAchievement.unlocked_at).toLocaleDateString("pt-BR")}`
                      : "Ainda bloqueada"}
                  </span>
                </div>
              </SurfaceCard>
            )}
          </aside>
        )}
      </section>
    </div>
  );
}
