import { useEffect, useRef, type RefObject } from "react";
import { orbitalShell } from "../lib/ultron-orb-geometry";
import { advanceOrbit, orbitPosition } from "../lib/jarvis-orbit";
/** Layered projected orbital instrument. Decorative geometry, never fake telemetry. */
export function NexHologram({
  state,
  coreRef,
}: {
  state: string;
  coreRef: RefObject<HTMLDivElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(state);
  phase.current = state;
  useEffect(() => {
    const el = canvas.current,
      host = coreRef.current;
    if (!el || !host) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const dots = Array.from({ length: 240 }, (_, i) => {
      const y = 1 - ((i + 0.5) * 2) / 240,
        r = Math.sqrt(1 - y * y),
        a = i * Math.PI * (3 - Math.sqrt(5));
      return { x: Math.cos(a) * r, y, z: Math.sin(a) * r };
    });
    const edges = dots.flatMap((a, i) =>
      dots
        .slice(i + 1)
        .flatMap((b, j) =>
          Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.35
            ? [[i, i + j + 1]]
            : [],
        ),
    );
    const shell = orbitalShell();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const ringAngles = Array.from({ length: 5 }, (_, i) => i * Math.PI / 5);
    const trail = Array.from({ length: 72 }, (_, i) => i * Math.PI * 2 / 72);
    const satellites = Array.from({ length: 5 }, (_, i) => ({ angle: i * Math.PI * 2 / 5, speed: (i % 2 ? -1 : 1) * (1.2 + i * .34), tilt: 38 + i * 9, radius: .76 + i * .038 }));
    let size = 300,
      frame = 0,
      last = 0,
      angle = 0,
      velocity = 1.1,
      visible = true,
      color = "#f0faff";
    const moving = () =>
      visible &&
      !document.hidden &&
      !reduced.matches &&
      document.documentElement.dataset.atmosphere !== "paused";
    const draw = () => {
      const state = phase.current;
      const energy = Number(host.style.getPropertyValue("--nex-energy")) || 0;
      const s = Math.sin(angle),
        c = Math.cos(angle),
        radius = size * 0.285;
      const points = dots.map((p, i) => {
        const wave =
          Math.sin(i * 0.23 + angle * 2.4) * Math.cos(i * 0.09 - angle);
        const response =
          state === "thinking" ? 0.16 : state === "speaking" ? 0.1 : 0.065;
        const ripple = 1 + wave * response + energy * 0.14;
        const tilt = 0.18 * Math.sin(angle * 0.4);
        const x = (p.x * c + p.z * s) * ripple,
          z = (-p.x * s + p.z * c) * ripple;
        const depth = 2.8 / (2.8 - z * 0.28);
        return {
          x: size / 2 + x * radius * depth,
          y:
            size / 2 +
            (p.y * Math.cos(tilt) - z * Math.sin(tilt)) *
              ripple *
              radius *
              depth,
          z,
        };
      });
      ctx.clearRect(0, 0, size, size);
      const center = size / 2;
      const halo = ctx.createRadialGradient(center, center, radius * 0.16, center, center, radius * 1.48);
      halo.addColorStop(0, color);
      halo.addColorStop(1, "transparent");
      ctx.globalAlpha = state === "idle" ? 0.055 : 0.12;
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = color;
      const shellTilt = 0.32 + Math.sin(angle * 0.6) * 0.16;
      const ca = Math.cos(angle), sa = Math.sin(angle), ct = Math.cos(shellTilt), st = Math.sin(shellTilt);
      for (const ring of shell) {
        ctx.globalAlpha = ring.opacity;
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (let i = 0; i < ring.points.length; i++) {
          const p = ring.points[i];
          const x = p.x * ca + p.z * sa;
          const z = -p.x * sa + p.z * ca;
          const y = p.y * ct - z * st;
          const depth = 2.8 / (2.8 - (p.y * st + z * ct) * 0.28);
          const px = center + x * radius * depth;
          const py = center + y * radius * depth;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Independent projected shells, arcs and satellites. No extra render loop.
      ctx.lineWidth = 0.65;
      for (const [index, orientation] of ringAngles.entries()) {
        const spin = angle * (index % 2 ? -0.7 : 0.9) + orientation;
        ctx.save();
        ctx.translate(center, center);
        ctx.rotate(spin);
        ctx.globalAlpha = 0.14 + index * 0.025;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * (1.08 + index * 0.045), radius * (0.28 + index * 0.045), 0, 0, Math.PI * 2);
        ctx.stroke();
        const at = angle * (1.2 + index * 0.2) + index * 1.8;
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(Math.cos(at) * radius * (1.08 + index * 0.045), Math.sin(at) * radius * (0.28 + index * 0.045), 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Adapted JARVIS orbit coordinates: optical markers with real front/back depth.
      for (const satellite of satellites) {
        const p = orbitPosition(satellite.angle, satellite.radius, size, satellite.tilt);
        const depth = p.z / Math.max(1, size);
        ctx.globalAlpha = Math.max(.18, .65 + depth * .7);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(center + p.x, center + p.y, 1.6 + Math.max(0, depth) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha *= .45;
        ctx.beginPath();
        ctx.arc(center + p.x, center + p.y, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // The inner helix changes shape with actual voice energy and operation phase.
      for (const direction of [-1, 1]) {
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        for (const [i, a] of trail.entries()) {
          const p = a + angle * direction * 2;
          const y = (i / (trail.length - 1) - 0.5) * radius * 1.3;
          const x = Math.sin(p * 2) * radius * (0.3 + energy * 0.12);
          if (i === 0) ctx.moveTo(center + x, center + y);
          else ctx.lineTo(center + x, center + y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 0.55;
      // Batch paths by depth instead of issuing one paint call per line or dot.
      for (let band = 0; band < 4; band++) {
        ctx.globalAlpha = 0.065 + band * 0.065;
        ctx.beginPath();
        for (const [a, b] of edges) {
          const depth = Math.min(3, Math.max(0, Math.floor((points[a].z + points[b].z + 2) * 1)));
          if (depth !== band) continue;
          ctx.moveTo(points[a].x, points[a].y);
          ctx.lineTo(points[b].x, points[b].y);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.38 + band * 0.18;
        ctx.beginPath();
        for (const p of points) {
          const depth = Math.min(3, Math.max(0, Math.floor((p.z + 1) * 2)));
          if (depth !== band) continue;
          const r = 0.52 + band * 0.25;
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      const centerLight = ctx.createRadialGradient(center, center, 0, center, center, radius * .48);
      centerLight.addColorStop(0, "#e5fcff");
      centerLight.addColorStop(.16, color);
      centerLight.addColorStop(1, "transparent");
      ctx.globalAlpha = .27 + Math.min(.22, energy * .22);
      ctx.fillStyle = centerLight;
      ctx.fillRect(center - radius * .5, center - radius * .5, radius, radius);
      ctx.globalAlpha = 1;
    };
    const tick = (now: number) => {
      if (!moving()) {
        frame = 0;
        return;
      }
      const active = phase.current !== "idle";
      if (now - last >= (active ? 33 : 50)) {
        const dt = last ? (now - last) / 1000 : .033;
        const speed = phase.current === "thinking" || phase.current === "acting" ? 4 : phase.current === "listening" || phase.current === "speaking" ? 2.3 : 1.1;
        velocity += (speed - velocity) * Math.min(1, dt * 4);
        angle = advanceOrbit(angle, dt, velocity);
        for (const satellite of satellites) satellite.angle = advanceOrbit(satellite.angle, dt, satellite.speed * (velocity / 1.1));
        draw();
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      color = getComputedStyle(host).color;
      draw();
      if (moving()) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(([entry]) => {
      size = Math.max(100, entry.contentRect.width);
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      el.width = Math.round(size * dpr);
      el.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sync();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const attrs = new MutationObserver(sync);
    resize.observe(el);
    intersection.observe(host);
    attrs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-atmosphere"],
    });
    attrs.observe(host, { attributes: true, attributeFilter: ["data-state"] });
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      attrs.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [coreRef]);
  return <canvas ref={canvas} className="nex-hologram" aria-hidden="true" />;
}
