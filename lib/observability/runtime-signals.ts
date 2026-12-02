// Domain code emits only reviewed codes. The Worker supplies request-local context.
import type {RuntimeErrorCode} from './runtime-errors';

type SignalSink = {record: (code: RuntimeErrorCode) => void; disabled: () => void};
const key = Symbol.for('holocron.runtime.error.sink.v1');
const runtime = globalThis as typeof globalThis & {[key]?: SignalSink};

export function installRuntimeSignals(sink: SignalSink) { runtime[key] = sink; }
export function recordRuntimeError(code: RuntimeErrorCode) { runtime[key]?.record(code); }
export function markExpectedUnavailable() { runtime[key]?.disabled(); }
