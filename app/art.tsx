import Image from "next/image";
import manifest from "./art.generated.json";

export type ArtKey = keyof typeof manifest;

export function Art({ name, className = "", sizes = "(max-width: 760px) 90vw, 55vw", priority = false, eager = false }: {
  name: ArtKey; className?: string; sizes?: string; priority?: boolean; eager?: boolean;
}) {
  const img = manifest[name];
  const tile = "tile" in img ? img.tile : null;
  return <Image aria-hidden="true" data-art={name} src={img.src} width={img.width} height={img.height}
    alt="" className={className} sizes={sizes} quality={90}
    style={tile ? {left:tile[0]+"%",top:tile[1]+"%",width:tile[2]+"%",height:tile[3]+"%",right:"auto",bottom:"auto"} : undefined}
    {...(priority ? {preload:true,fetchPriority:"high" as const}
      : eager ? {loading:"eager" as const} : {loading:"lazy" as const,fetchPriority:"low" as const})} />;
}

const paths = {
  hero: { core: "M -28 40 C 51 149 206 151 352 148 C 531 145 635 118 720 87", thin: "M -20 11 C 37 112 112 137 251 146 C 429 155 596 139 720 112", wide: 16 },
  services: { core: "M -36 278 C 110 275 227 260 316 230 C 476 177 598 114 724 -24", thin: "M -33 271 C 123 274 230 254 320 224 C 477 176 591 134 718 16", wide: 14 },
  cta: { core: "M -34 150 C 106 54 246 100 347 121 C 461 145 559 116 721 62", thin: "M 3 138 C 129 65 235 96 346 118 C 500 144 613 88 722 47", wide: 15 },
};
export function Ribbon({ scene }: { scene: keyof typeof paths }) {
  const p = paths[scene];
  return <div id={"wave-" + scene} aria-hidden="true" className={"ribbon ribbon--" + scene} data-layer={"wave-" + scene}>
    <svg viewBox={scene==="services" ? "0 -32 682 345" : scene==="hero" ? "0 -18 682 210" : "0 0 682 180"} preserveAspectRatio="none">
      <defs>
        <linearGradient id={scene+"-wave"} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#02a968" stopOpacity=".38"/>
          <stop offset="18%" stopColor="#04eea1"/>
          <stop offset="55%" stopColor="#12e7a5"/>
          <stop offset="82%" stopColor="#a1ed34"/>
          <stop offset="100%" stopColor="#dafa43"/>
        </linearGradient>
        <filter id={scene+"-halo"} x="-40%" y="-70%" width="180%" height="240%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={13} />
        </filter>
        <linearGradient id={scene+"-volume"} x1="0%" y1="0%" x2="93%" y2="12%">
          <stop offset="1%" stopColor="#00a967" stopOpacity=".03"/>
          <stop offset="65%" stopColor="#00d57a" stopOpacity=".37"/>
          <stop offset="100%" stopColor="#ccfb34" stopOpacity=".85"/>
        </linearGradient>
      </defs>
      <path data-effect="halo" d={p.core} fill="none" stroke={"url(#"+scene+"-wave)"} strokeWidth={p.wide+12} opacity=".68" filter={"url(#"+scene+"-halo)"} />
      <path data-effect="volume" d={p.core} fill="none" stroke={"url(#"+scene+"-volume)"} strokeWidth={p.wide} opacity=".88" />
      <path data-effect="core" d={p.thin} fill="none" stroke={"url(#"+scene+"-wave)"} strokeWidth="2.15"/>
      <path d={p.core} fill="none" stroke={"url(#"+scene+"-wave)"} strokeWidth="1.25" opacity=".8"/>
    </svg>
  </div>;
}

export function WirePane() {
  return <svg className="wire-pane" aria-hidden="true" data-layer="service-wireframe" viewBox="0 0 370 250" fill="none">
    <g transform="translate(49 21) rotate(9 120 103)">
      <rect x="-20" y="-13" width="317" height="232" rx="4" stroke="#62df84" opacity=".48" strokeDasharray="5 6"/>
      <circle cx="-20" cy="27" r="3" fill="#05ea9a"/><circle cx="297" cy="-13" r="3" fill="#cffa3f"/>
      <circle cx="297" cy="112" r="3" fill="#cffa3f"/><circle cx="-20" cy="150" r="2.6" fill="#05ea9a"/>
      <rect x="7" y="12" width="266" height="177" rx="9" stroke="#00bc76"/>
      <path d="M7 39h266M30 135l42-46 36 27 44-48 38 32 52-11M30 62h76v86H30zM187 49h57v24h-57z" stroke="#1bd383" opacity=".6"/>
      <circle cx="26" cy="26" r="3" fill="#2cebf1"/><circle cx="40" cy="26" r="3" fill="#22eabb"/><circle cx="54" cy="26" r="3" fill="#22eabb"/>
    </g>
  </svg>;
}
