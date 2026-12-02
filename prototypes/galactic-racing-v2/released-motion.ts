// The server has already released both endpoints. This module controls only visual poses.
import type {Rider, Shot} from '../../lib/racing-broadcast/projection';

export type MotionSnapshot = Shot & {
  race?: string;
  start?: number;
  offset?: number;
  replayCursor?: number;
  sampleAt?: number;
};
type Frame = {snapshot: MotionSnapshot; at: number; qualifyingSlot?: string};
export type MotionSample = {
  previous: MotionSnapshot;
  current: MotionSnapshot;
  mix: number;
  cursorMs: number;
  lagMs: number;
  sampleGapMs: number;
  mode: 'buffering' | 'interpolating' | 'holding' | 'direct';
  qualifyingSlot?: string;
};
type Pose = {x: number; z: number; yaw: number};

const delayMs = 900;
const discontinuityMs = 1800;
const maxFrames = 12;
const movingPhase = (phase: string) => phase === 'RACE' || phase.startsWith('QUALIFYING R');
const positioned = (r?: Rider): r is Rider & {x: number; z: number} =>
  r?.x !== undefined && r.z !== undefined;
const cursorOf = (s: MotionSnapshot) => s.replayCursor ?? s.offset ?? s.sampleAt ?? 0;

// Endpoint distance grows with the time between samples. An explicit warp/status
// transition or a physically large gap is a cut, never a flight through the circuit.
export function blendPose(previous: Rider | undefined, current: Rider | undefined, fraction: number,
  gapMs = 250, output: Pose = {x: 0, z: 0, yaw: 0}): Pose | undefined {
  const mix = Math.max(0, Math.min(1, fraction));
  const cut = !positioned(previous) || !positioned(current) ||
    previous.slot !== current.slot || previous.status !== current.status ||
    previous.warpHidden !== current.warpHidden || !!current.warpHidden ||
    gapMs > discontinuityMs || Math.hypot(current.x - previous.x, current.z - previous.z) > Math.max(60, Math.min(180, gapMs * .18));
  if (cut) {
    const endpoint = mix === 1 ? current : previous;
    if (!positioned(endpoint)) return;
    output.x = endpoint.x;
    output.z = endpoint.z;
    output.yaw = endpoint.yaw ?? 0;
  } else {
    output.x = previous.x + (current.x - previous.x) * mix;
    output.z = previous.z + (current.z - previous.z) * mix;
    const before = previous.yaw ?? current.yaw ?? 0;
    const change = (current.yaw ?? before) - before;
    output.yaw = before + Math.atan2(Math.sin(change), Math.cos(change)) * mix;
  }
  return output;
}

export function createReleasedMotion() {
  const frames: Frame[] = [];
  let cursor = 0, anchor = 0, wallAnchor = 0, received = 0, cutoff = 0;
  let subject: string | undefined, lastMovement = -Infinity;

  function reset() {
    frames.length = 0;
    subject = undefined;
    lastMovement = -Infinity;
  }

  function chooseQualifying(s: MotionSnapshot, previous: Frame | undefined, at: number) {
    if (!s.phase.startsWith('QUALIFYING R')) return undefined;
    const present = s.riders.filter(positioned);
    const moving = present.filter(r => {
      const old = previous?.snapshot.riders.find(other => other.slot === r.slot);
      return positioned(old) && Math.hypot(old.x - r.x, old.z - r.z) > .05;
    });
    const tracked = present.find(r => r.slot === subject);
    if (tracked && moving.includes(tracked)) lastMovement = at;
    if (!tracked || (moving.length && at - lastMovement > 600)) {
      subject = (moving[0] ?? present[0])?.slot;
      if (moving.length) lastMovement = at;
    }
    return subject;
  }

  function advance(wall: number) {
    // Underflow holds exactly at the last observed row. Advancing the official
    // clock or synthesizing a next position here would leak unsupported motion.
    const latest = frames[frames.length - 1].at;
    cursor = Math.min(latest, Math.max(cursor, frames[0].at, anchor + wall - wallAnchor));
    return cursor;
  }

  function push(snapshot: MotionSnapshot, now: number, restart = false) {
    const nextCutoff = cursorOf(snapshot);
    const at = snapshot.sampleAt ?? nextCutoff;
    if (!Number.isFinite(nextCutoff) || !Number.isFinite(at) || !Number.isFinite(now) || at > nextCutoff) return;
    let last: Frame | undefined = frames.at(-1);
    const wallDelta = now - received;
    if (last && (restart || snapshot.race !== last.snapshot.race ||
        snapshot.phase !== last.snapshot.phase || snapshot.start !== last.snapshot.start ||
        nextCutoff < cutoff || wallDelta < 0 || wallDelta > discontinuityMs ||
        Math.abs(nextCutoff - cutoff - wallDelta) > discontinuityMs || !movingPhase(snapshot.phase))) {
      reset();
      last = undefined;
    }
    if (!last) {
      anchor = cursor = at;
      wallAnchor = now + delayMs;
    } else {
      advance(now);
      if (at < last.at) return;
      if (at === last.at) {
        last.snapshot = snapshot;
        received = now;
        cutoff = nextCutoff;
        return;
      }
      // After a buffer underrun, resume from the pose already on screen without
      // skipping over the newly arrived segment. Keep the playback rate at 1×.
      if (anchor + now - wallAnchor > last.at && cursor === last.at) {
        anchor = cursor;
        wallAnchor = now;
      }
    }
    frames.push({snapshot, at, qualifyingSlot: chooseQualifying(snapshot, last, at)});
    if (frames.length > maxFrames) frames.shift();
    received = now;
    cutoff = nextCutoff;
  }

  function sample(now: number): MotionSample | null {
    if (!frames.length) return null;
    const position = advance(now);
    let index = frames.length - 1;
    while (index > 0 && frames[index - 1].at >= position) index--;
    const current = frames[index], previous = frames[Math.max(0, index - 1)];
    const gap = current.at - previous.at;
    const mix = gap ? (position - previous.at) / gap : 1;
    const latest = frames[frames.length - 1];
    const mode = !movingPhase(latest.snapshot.phase) ? 'direct' : now < wallAnchor ? 'buffering' :
      position === latest.at ? 'holding' : 'interpolating';
    return {previous: previous.snapshot, current: current.snapshot, mix, cursorMs: position,
      lagMs: Math.max(0, latest.at - position), sampleGapMs: gap, mode, qualifyingSlot: current.qualifyingSlot};
  }

  return {push, sample, reset};
}
