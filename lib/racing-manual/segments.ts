import type {Race} from './reader';
import type {FrameRow} from './segment-contract';
export {LIVE_WINDOW_MS,REPLAY_CHUNK_MS,type FrameRow,type SegmentResponse} from './segment-contract';

type Block = Race['blocks'][number];

// Immutable pack blocks have stable object identity across schedule and preview projections.
// A cache hit never grants time or role permissions. Only decoded private rows are shared.
const blockCache = new Map<Block, Promise<FrameRow[]>>();
const CACHE_BLOCKS = 16;

async function decode(block: Block): Promise<FrameRow[]> {
  const bytes = Uint8Array.from(atob(block.data), char => char.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

function decoded(block: Block): Promise<FrameRow[]> {
  let rows = blockCache.get(block);
  if (rows) {
    blockCache.delete(block);
  } else {
    rows = decode(block).catch(error => {
      if (blockCache.get(block) === rows) blockCache.delete(block);
      throw error;
    });
    if (blockCache.size >= CACHE_BLOCKS) {
      const oldest = blockCache.keys().next();
      if (!oldest.done) blockCache.delete(oldest.value);
    }
  }
  blockCache.set(block, rows);
  return rows;
}

// Rightmost item whose timestamp is <= limit, or -1 before the first item.
export function latestIndex<T>(items: T[], key: (item: T) => number, limit: number): number {
  let low = 0, high = items.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (key(items[mid]) <= limit) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

export async function currentFrame(race: Race, at: number): Promise<FrameRow> {
  const index = latestIndex(race.blocks, block => block.at, at);
  if (index < 0) throw Error('MISSING_BLOCK');
  const rows = await decoded(race.blocks[index]);
  const row = rows[latestIndex(rows, frame => frame[0], at)];
  if (!row) throw Error('MISSING_SHOT');
  return row;
}

export async function publishedFrames(race: Race, from: number, through: number): Promise<FrameRow[]> {
  const first = latestIndex(race.blocks, block => block.at, from);
  const last = latestIndex(race.blocks, block => block.at, through);
  if (first < 0 || last < first) throw Error('MISSING_BLOCK');
  const frames: FrameRow[] = [];
  for (let i = first; i <= last; i++) {
    const rows = await decoded(race.blocks[i]);
    let index = 0;
    if (i === first) {
      index = latestIndex(rows, frame => frame[0], from);
      if (index < 0) throw Error('MISSING_SHOT');
      // Sparse GRID/PRESHOW/PODIUM intervals may have no new sample in this window.
      frames.push([from, rows[index][1]]);
      index++;
    }
    for (; index < rows.length && rows[index][0] <= through; index++) frames.push(rows[index]);
  }
  return frames;
}
