import { useId } from "react";
import { NexHologram } from "./NexHologram";
export function NexOrbitalCore({
  state,
  coreRef,
}: {
  state: string;
  coreRef: React.RefObject<HTMLDivElement | null>;
}) {
  const id = useId().replaceAll(":", "");
  return (
    <div
      ref={coreRef}
      className="nex-orbital-core"
      data-state={state}
      aria-hidden="true"
    >
      <NexHologram state={state} coreRef={coreRef} />
      <svg className="nex-orbital-map" viewBox="0 0 320 320">
        <defs>
          <radialGradient id={id}>
            <stop stopColor="currentColor" stopOpacity=".65" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="160" cy="160" r="153" fill="none" stroke="currentColor" strokeOpacity=".25" strokeDasharray=".7 3.2" />
        <g className="nex-hud-ring-outer" fill="none" stroke="currentColor"><circle cx="160" cy="160" r="145" strokeOpacity=".65" strokeWidth="3" strokeDasharray="96 18 4 14 30 24"/><circle cx="160" cy="160" r="137" strokeOpacity=".8" strokeWidth="1" strokeDasharray="140 35 4 21"/><circle cx="160" cy="160" r="127" strokeOpacity=".35" strokeDasharray="2 4"/></g>
        <g className="nex-hud-ring-inner" fill="none" stroke="currentColor"><circle cx="160" cy="160" r="116" strokeOpacity=".72" strokeWidth="5" strokeDasharray="56 12 4 12 24 22"/><circle cx="160" cy="160" r="105" strokeOpacity=".55" strokeDasharray="95 22 3 6"/><path d="M160 62A98 98 0 0 1 258 160M160 258A98 98 0 0 1 62 160" strokeWidth="2" opacity=".7"/></g>
        <circle cx="160" cy="160" r="140" fill="none" stroke="currentColor" strokeOpacity=".42" strokeDasharray="82 21 6 21" strokeWidth="1.5" />
        <circle
          cx="160"
          cy="160"
          r="130"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".2"
        />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d="M160 25v5"
            transform={"rotate(" + i * 6 + " 160 160)"}
            stroke="currentColor"
            strokeOpacity={i % 5 === 0 ? ".7" : ".18"}
          />
        ))}
        <g className="nex-orbital-map__rotation">
          <ellipse
            cx="160"
            cy="160"
            rx="124"
            ry="50"
            fill="none"
            stroke="currentColor"
            strokeOpacity=".45"
            transform="rotate(-35 160 160)"
          />
          <ellipse
            cx="160"
            cy="160"
            rx="125"
            ry="60"
            fill="none"
            stroke="currentColor"
            strokeOpacity=".25"
            transform="rotate(55 160 160)"
          />
          <circle cx="48" cy="105" r="3" fill="currentColor" />
          <circle cx="246" cy="238" r="2" fill="currentColor" />
        </g>
        <g stroke="currentColor" fill="none" opacity=".65"><path d="M160 2V15M160 305V318M2 160H15M305 160H318"/><path d="M49 49l10 10M271 49l-10 10M49 271l10 -10M271 271l-10 -10"/></g>
        <circle cx="160" cy="160" r="76" fill={"url(#" + id + ")"} opacity=".55" />
      </svg>
      <div className="nex-orbital-sphere">
        <div className="nex-orbital-sphere__light">
          <svg viewBox="0 0 100 100">
            <path
              d="M50 7 59 41 93 50 59 59 50 93 41 59 7 50 41 41Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>
      <span className="nex-orbital-caption">NEURAL EXPLORATION / N.E.X</span>
    </div>
  );
}
