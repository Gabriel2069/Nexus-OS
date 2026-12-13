import { useEffect, useId, useState } from "react";
import { displacementPixels } from "../lib/glass-optics";

let cachedMap: string | null = null;
function mapImage() {
  if (cachedMap) return cachedMap;
  const { width, height, pixels } = displacementPixels();
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);
  image.data.set(pixels);
  ctx.putImageData(image, 0, 0);
  cachedMap = canvas.toDataURL("image/png");
  return cachedMap;
}
/** Static optical detail on a decorative light field only. Native backdrop blur is the fallback. */
export function GlassOptics() {
  const id = useId().replaceAll(":", "");
  const [map, setMap] = useState<string | null>(null);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-transparency: reduce)");
    const sync = () => {
      try { setMap(preference.matches ? null : mapImage()); }
      catch { setMap(null); }
    };
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  return <svg className="glass-optics" aria-hidden="true" focusable="false" viewBox="0 0 400 220" preserveAspectRatio="none">
    <defs>
      <linearGradient id={id + "rim"} x1="0" y1="0" x2=".85" y2="1">
        <stop offset="0" stopColor="white" stopOpacity=".65" />
        <stop offset=".27" stopColor="white" stopOpacity=".05" />
        <stop offset=".65" stopColor="white" stopOpacity="0" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".35" />
      </linearGradient>
      {map && <filter id={id + "lens"} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feImage href={map} x="0" y="0" width="400" height="220" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="12" xChannelSelector="R" yChannelSelector="G" />
      </filter>}
    </defs>
    <rect x="1" y="1" width="398" height="218" rx="16" fill="none" stroke={"url(#" + id + "rim)"} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    <g filter={map ? "url(#" + id + "lens)" : undefined} fill="none" stroke={"url(#" + id + "rim)"} strokeWidth="1.2" opacity=".55">
      <path d="M12 47 Q12 11 44 11 H170 M388 165 Q388 209 356 209 H235" vectorEffect="non-scaling-stroke"/>
      <path d="M21 38 Q21 19 43 19 H102 M379 183 Q379 201 356 201 H300" vectorEffect="non-scaling-stroke"/>
    </g>
  </svg>;
}
