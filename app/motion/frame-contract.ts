/** Offline delivery validation and timeline helpers only. This module never loads
 * media itself, substitutes a poster, changes the DOM, or enables the stage. */
const sequences = {
  hero: {
    keys: ["H0-left-ready-closed.png", "H1-seated-closed.png", "H2-seated-open-anchor.png", "H3-left-exit-closed.png"],
    shots: ["H01_entry", "H02_open", "H03_typing_idle", "H04_close", "H05_exit"],
    count: [31, 27, 97, 27, 29],
  },
  services: {
    keys: ["S0-right-walk.png", "S1-standing-neutral.png", "S2-point-left-anchor.png", "S3-exit-crouch.png"],
    shots: ["S01_right_entry", "S02_point", "S03_point_idle", "S04_relax", "S05_depart"],
    count: [31, 25, 97, 25, 25],
  },
  work: {
    keys: ["W0-below-tucked.png", "W1-risen-tucked.png", "W2-open-arms-anchor.png", "W3-descending-tucked.png"],
    shots: ["W01_rise", "W02_open", "W03_open_idle", "W04_relax", "W05_sink"],
    count: [31, 25, 97, 25, 25],
  },
} as const;
type Scene = keyof typeof sequences;
const scenes = ["hero", "services", "work"] as const;
const endpoints = [[0, 1], [1, 2], [2, 2], [2, 1], [1, 3]] as const;
const external = [0, 1, 2, 4] as const;
type External = typeof external[number];
type Shot = External | 3;
const canvas = 1536;
const fps = 24;

type Index = Record<Scene, Record<External, number>>;
declare const checkedManifest: unique symbol;
export type ValidatedFrames = Readonly<Index> & { readonly [checkedManifest]: true };
const manifestFields = ["scene", "clip", "fps", "frames", "width", "height", "straightAlpha", "firstKey", "lastKey"];
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
const png = (scene: Scene, shot: External, index: number) =>
  `frames/${scene}/${sequences[scene].shots[shot]}/frame_${String(index).padStart(4, "0")}.png`;

/** Input keyed by exact clip.json archive paths. Stock 24 fps only; any 30 fps
 * alternative needs an explicitly adapted contract, not implicit retiming. */
export function validateFrameManifests(source: unknown): {pack: ValidatedFrames; errors: []} | {pack: null; errors: string[]} {
  if (!object(source)) return {pack:null, errors:["Expected a manifest map"]};
  const errors: string[] = [];
  const index = {} as Index;
  const known = new Set<string>();
  for (const scene of scenes) {
    index[scene] = {} as Index[Scene];
    const spec = sequences[scene];
    for (const shot of external) {
      const clip = spec.shots[shot];
      const base = `frames/${scene}/${clip}/clip.json`;
      known.add(base);
      const data = source[base];
      if (!own(source, base) || !object(data)) { errors.push(`Missing or malformed: ${base}`); continue; }
      if (Object.keys(data).length !== manifestFields.length || manifestFields.some((key) => !own(data, key)) ||
          data.scene !== scene || data.clip !== clip || data.fps !== fps || data.frames !== spec.count[shot] ||
          data.width !== canvas || data.height !== canvas || data.straightAlpha !== true ||
          data.firstKey !== spec.keys[endpoints[shot][0]] || data.lastKey !== spec.keys[endpoints[shot][1]]) {
        errors.push(`Unsupported clip metadata: ${base}`);
        continue;
      }
      index[scene][shot] = spec.count[shot];
    }
    Object.freeze(index[scene]);
  }
  for (const path of Object.keys(source)) if (!known.has(path)) errors.push(`Unexpected manifest path: ${path}`);
  if (errors.length) return {pack:null, errors};
  return {pack:Object.freeze(index) as ValidatedFrames, errors:[]};
}

export type FrameReceipt = { width: number; height: number; realAlpha: boolean; pixelSha256: string };
declare const verifiedMedia: unique symbol;
export type VerifiedFrames = ValidatedFrames & { readonly [verifiedMedia]: true };

/** Consume trusted offline decoder receipts, not self-reported PNG metadata.
 * Digest identifies the canonical decoded sRGB RGBA pixels, not file bytes. */
export function verifyDeliveredFrames(
  pack: ValidatedFrames, frames: ReadonlyMap<string, FrameReceipt>, keyPixels: ReadonlyMap<string, string>,
): { pack: VerifiedFrames; errors: [] } | { pack: null; errors: string[] } {
  const errors: string[] = [];
  const sha256 = /^[a-f\d]{64}$/;
  const paths = new Set<string>();
  for (const scene of scenes) for (const shot of external) {
    const size = pack[scene][shot];
    for (let index = 0; index < size; index++) {
      const path = png(scene, shot, index);
      paths.add(path);
      const receipt = frames.get(path);
      if (!receipt || receipt.width !== canvas || receipt.height !== canvas || receipt.realAlpha !== true ||
          !sha256.test(receipt.pixelSha256)) {
        errors.push(`Missing/invalid decoded alpha frame: ${path}`);
        continue;
      }
      if (index === 0 || index === size - 1) {
        const key = sequences[scene].keys[endpoints[shot][index === 0 ? 0 : 1]];
        if (keyPixels.get(key) !== receipt.pixelSha256) errors.push(`Unverified key endpoint: ${path} → ${key}`);
      }
    }
  }
  for (const path of frames.keys()) if (!paths.has(path)) errors.push(`Unexpected frame path: ${path}`);
  return errors.length ? {pack:null,errors} : {pack:pack as VerifiedFrames,errors:[]};
}

export type FrameAddress = { scene: Scene; clip: string; index: number; sourceIndex: number; path: string };
function address(pack: VerifiedFrames, scene: Scene, shot: Shot, index: number): FrameAddress {
  const sourceShot = shot === 3 ? 1 : shot;
  const sourceIndex = shot === 3 ? pack[scene][sourceShot] - 1 - index : index;
  return {scene,clip:sequences[scene].shots[shot],index,sourceIndex,path:png(scene,sourceShot,sourceIndex)};
}
const span = (n: number, a: number, b: number) => Math.min(1, Math.max(0, (n-a)/(b-a)));
const segment = (pack: VerifiedFrames, scene: Scene, shot: Shot, p: number) =>
  address(pack, scene, shot, Math.round(p * (pack[scene][shot === 3 ? 1 : shot]-1)));
function idle(pack: VerifiedFrames, scene: Scene, idleMs: number) {
  const uniqueFrames = pack[scene][2]-1;
  const step = Math.floor(Math.max(0, idleMs) * fps / 1000);
  return address(pack, scene, 2, Number.isFinite(step) ? step % uniqueFrames : 0);
}

/** Normalized stage progress; hold clocks, when allowed, are supplied by the
 * caller and must freeze while hidden/modal/paused. Reverse uses this same map. */
export function frameAt(pack: VerifiedFrames, progress: number, idleMs = 0): FrameAddress | null {
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) return null;
  const p = progress * 2.94;
  if (p < .38) return idle(pack,"hero",idleMs);
  if (p < .54) return segment(pack,"hero",3,span(p,.38,.54));
  if (p < .70) return segment(pack,"hero",4,span(p,.54,.70));
  if (p < .87) return segment(pack,"services",0,span(p,.70,.87));
  if (p < 1.03) return segment(pack,"services",1,span(p,.87,1.03));
  if (p < 1.65) return idle(pack,"services",idleMs);
  if (p < 1.79) return segment(pack,"services",3,span(p,1.65,1.79));
  if (p < 1.94) return segment(pack,"services",4,span(p,1.79,1.94));
  if (p < 2.09) return segment(pack,"work",0,span(p,1.94,2.09));
  if (p < 2.23) return segment(pack,"work",1,span(p,2.09,2.23));
  if (p < 2.66) return idle(pack,"work",idleMs);
  if (p < 2.79) return segment(pack,"work",3,span(p,2.66,2.79));
  return segment(pack,"work",4,span(p,2.79,2.94));
}

/** Optional once-per-session Hero entrance, never driven by reverse scrolling. */
export function heroIntroAt(pack: VerifiedFrames, elapsedMs: number): FrameAddress | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return null;
  const index = Math.floor(elapsedMs * fps / 1000);
  const lead = pack.hero[0] - 1;
  const open = pack.hero[1] - 1;
  if (index < lead) return address(pack,"hero",0,index);
  if (index < lead + open) return address(pack,"hero",1,index-lead);
  return null;
}

/** Exact frame, next/previous source neighbors, radius never above two.
 * An idle loop wraps across the omitted duplicate terminal frame. */
export function predecodeNeighbors(pack: VerifiedFrames, selected: FrameAddress, radius = 2) {
  const shot = sequences[selected.scene].shots.findIndex(clip => clip === selected.clip) as Shot | -1;
  if (shot === -1) return [];
  const loop = shot === 2;
  const total = pack[selected.scene][shot === 3 ? 1 : shot] - Number(loop);
  const size = Number.isFinite(radius) ? Math.min(2, Math.max(0, Math.trunc(radius))) : 0;
  const indices = new Set([selected.index]);
  for (let delta = 1; delta <= size; delta++) for (const sign of [1, -1]) {
    const index = selected.index + delta * sign;
    if (loop) indices.add((index + total) % total);
    else if (index >= 0 && index < total) indices.add(index);
  }
  return Array.from(indices, index => address(pack,selected.scene,shot,index));
}

/** Reject stale in-flight results even if the decoder ignored the AbortSignal.
 * Failure returns null: the caller never gets a substituted or late frame. */
export function createFrameGate<T>(
  decode: (frame: FrameAddress, signal: AbortSignal) => Promise<T>,
  disposeStale?: (result: T) => void,
) {
  let current: AbortController | undefined;
  const cancel = () => { current?.abort(); current = undefined; };
  return {
    cancel,
    async request(address: FrameAddress | null): Promise<T | null> {
      cancel();
      if (!address) return null;
      const source = new AbortController();
      current = source;
      try {
        const result = await decode(address,source.signal);
        if (current !== source || source.signal.aborted) { disposeStale?.(result); return null; }
        return result;
      } catch { return null; }
      finally { if (current === source) current = undefined; }
    },
  };
}
