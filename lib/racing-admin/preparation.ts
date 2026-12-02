import {generationWindow, PREMIERE, STRICT} from '../racing/phase3a/generation-window';
import type {Stage} from '../racing/phase3a/domain';

export type PreparationStatus = 'READY'|'CANCELLED'|'QUARANTINED'|'UNKNOWN'|
  'WINDOW_CLOSED'|'LEASE_EXPIRED'|'GENERATING'|'FAILED'|'SCHEDULED'|'GRID_PENDING'|'DUE';

export type OperationRow = {
  id:string; season_id:string; round_no:number; qualifying_at:number; starts_at:number;
  state:string; revision:number; policy:string|null;
  q_state:string|null; q_attempt:number|null; q_lease:number|null;
  m_state:string|null; m_attempt:number|null; m_lease:number|null;
};

export function preparation(row:OperationRow, stage:Stage, observedAt:number) {
  const qualifying = stage === 'qualifying';
  const state = qualifying ? row.q_state : row.m_state;
  const attempts = qualifying ? row.q_attempt : row.m_attempt;
  const lease = qualifying ? row.q_lease : row.m_lease;
  const known = row.policy === PREMIERE || row.policy === STRICT;
  const window = known ? generationWindow(row.policy, stage, row) : null;
  function status():PreparationStatus {
    if (row.state === 'CANCELLED') return 'CANCELLED';
    if (row.state === 'QUARANTINED' || state === 'QUARANTINED') return 'QUARANTINED';
    if (!window || !state) return 'UNKNOWN';
    if (state === 'READY') return 'READY';
    if (observedAt >= window.closes) return 'WINDOW_CLOSED';
    if (state === 'GENERATING') {
      if (lease === null) return 'UNKNOWN';
      return lease <= observedAt ? 'LEASE_EXPIRED' : 'GENERATING';
    }
    if (state === 'FAILED') return 'FAILED';
    if (state !== 'SEALED') return 'UNKNOWN';
    if (observedAt < window.opens) return 'SCHEDULED';
    return !qualifying && row.q_state !== 'READY' ? 'GRID_PENDING' : 'DUE';
  }
  return {opensAt:window?.opens ?? null,state,attempts,status:status()};
}
