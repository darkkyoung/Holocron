// Wire format shared by the private reader and the browser. No pack or decoder imports.
import type {Entry,Shot} from '../racing-broadcast/projection';

export type FrameRow = [offset: number, shot: Shot];
export type SegmentResponse = {
  kind: 'live' | 'replay';
  race: string;
  start: number;
  serverMs: number;
  offset: number;
  from: number;
  through: number;
  entries: Entry[];
  frames: FrameRow[];
  replayEnd?: number;
  podiumAt?: number;
};

export const LIVE_WINDOW_MS = 6000;
export const REPLAY_CHUNK_MS = 30000;
