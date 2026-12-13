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
        <g className="nex-hud-ring-outer" fill="none" stroke="currentColor"><circle cx="160" cy="160" r="145" strokeOpacity=".64" strokeWidth="1.65" strokeDasharray="96 18 4 14 30 24"/><circle cx="160" cy="160" r="137" strokeOpacity=".8" strokeWidth="1" strokeDasharray="140 35 4 21"/><circle cx="160" cy="160" r="127" strokeOpacity=".35" strokeDasharray="2 4"/></g>
        <g className="nex-hud-ring-inner" fill="none" stroke="currentColor"><circle cx="160" cy="160" r="116" strokeOpacity=".76" strokeWidth="2.8" strokeDasharray="56 12 4 12 24 22"/><circle cx="160" cy="160" r="105" strokeOpacity=".55" strokeDasharray="95 22 3 6"/><path d="M160 62A98 98 0 0 1 258 160M160 258A98 98 0 0 1 62 160" strokeWidth="2" opacity=".7"/></g>
        <circle cx="160" cy="160" r="140" fill="none" stroke="currentColor" strokeOpacity=".42" strokeDasharray="82 21 6 21" strokeWidth="1.5" />
        <circle
          cx="160"
          cy="160"
          r="130"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".2"
        />
        {Array.from({ length: 120 }, (_, i) => (
          <path
            key={i}
            d={i % 10 === 0 ? "M160 22v8" : "M160 25v3"}
            transform={"rotate(" + i * 3 + " 160 160)"}
            stroke="currentColor"
            strokeOpacity={i % 10 === 0 ? ".75" : i % 5 === 0 ? ".4" : ".16"}
          />
        ))}
        <g stroke="currentColor" fill="none" opacity=".55"><circle cx="160" cy="160" r="119" strokeWidth=".5"/><circle cx="160" cy="160" r="89" strokeDasharray="1 3" strokeWidth=".65"/><path d="M160 30V43M160 277V290M30 160H43M277 160H290" strokeWidth=".6"/></g>
        <g fill="currentColor" fontFamily="var(--nx-display)" fontSize="5" textAnchor="middle" opacity=".64">{[0,45,90,135,180,225,270,315].map(deg=>{const rad=deg*Math.PI/180;return <text key={deg} x={160+Math.sin(rad)*122} y={162-Math.cos(rad)*122}>{String(deg).padStart(3,"0")}</text>;})}</g>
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
              d="M50 8C54 30 70 46 92 50C70 54 54 70 50 92C46 70 30 54 8 50C30 46 46 30 50 8Z M50 39a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z"
              fillRule="evenodd"
              fill="currentColor"
            />
            <circle cx="50" cy="50" r="6" fill="currentColor"/>
          </svg>
        </div>
      </div>
      <span className="nex-orbital-caption">NEURAL EXPLORATION / N.E.X</span>
    </div>
  );
}
