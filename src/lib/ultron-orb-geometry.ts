/* Adapted from ULTRON Orb UI, lib/orbScene.ts, Sagar Tamang (2026).
 * Upstream: https://github.com/SAGAR-TAMANG/ultron-by-sagar-builds/blob/a65306f5a9568655551ec27445f773f20273223a/lib/orbScene.ts
 * MIT permission and copyright: docs/licenses/ULTRON-MIT.txt.
 * Three.js vectors converted to plain coordinates; bounded segments for Canvas2D.
 */
export type OrbPoint = { x: number; y: number; z: number };
export function latRing(radius: number, lat: number, segs = 48) {
    const r = radius * Math.cos(lat);
    const y = radius * Math.sin(lat);
    const pts: OrbPoint[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push({ x: r * Math.cos(a), y, z: r * Math.sin(a) });
    }
    return pts;
  }

  // ——— UTILITY: Create meridian ———
  export function meridian(radius: number, lon: number, segs = 48) {
    const pts: OrbPoint[] = [];
    for (let i = 0; i <= segs; i++) {
      const lat = (i / segs) * Math.PI - Math.PI / 2;
      pts.push(
        { x: radius * Math.cos(lat) * Math.cos(lon), y: radius * Math.sin(lat), z: radius * Math.cos(lat) * Math.sin(lon) },
      );
    }
    return pts;
  }

export function orbitalShell() {
  const rings = Array.from({ length: 9 }, (_, i) => ({
    points: latRing(1.05, (i - 4) * Math.PI / 12, 48),
    opacity: i === 4 ? 0.34 : 0.12,
  }));
  const meridians = Array.from({ length: 8 }, (_, i) => ({
    points: meridian(1.05, i * Math.PI / 4, 48),
    opacity: i % 2 === 0 ? 0.27 : 0.1,
  }));
  return [...rings, ...meridians];
}
