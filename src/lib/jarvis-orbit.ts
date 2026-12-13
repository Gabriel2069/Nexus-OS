/* Adapted from adewaskar/jarvis src/scene/Orbits.tsx
 * Copyright (c) 2026 Aditya Dewaskar; MIT, docs/licenses/JARVIS-MIT.txt.
 * Upstream 9ae5ec846b6b20a17b2d264e699d6234c4284b23.
 * Coordinate/angle calculations only: no external images, files, Three.js or bridge.
 */
const DEG = Math.PI / 180;
const RPM = (Math.PI * 2) / 60;

export function advanceOrbit(angle: number, dt: number, speed: number) {
  // Accumulated angle preserves continuity when the speed changes.
  return (angle + Math.min(Math.max(dt, 0), 0.1) * speed * RPM) % (Math.PI * 2);
}
export function orbitPosition(angle: number, radius: number, fit: number, tiltDegrees: number) {
  const distance = radius * fit * 0.5;
  const tilt = tiltDegrees * DEG;
  const x = Math.cos(angle) * distance;
  const y = Math.sin(angle) * distance;
  return { x, y: y * Math.cos(tilt), z: y * Math.sin(tilt) };
}
