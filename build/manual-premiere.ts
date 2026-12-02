import {createHash} from 'node:crypto';
import {readFileSync, realpathSync, statSync} from 'node:fs';
import {sep} from 'node:path';

// A reviewed pack is an optional private input to the RSC Worker build only.
export function manualPremiereDefine() {
  const file=process.env.HOLOCRON_MANUAL_PACK, expected=process.env.HOLOCRON_MANUAL_SHA256;
  if (!file&&!expected) return 'null';
  if (!file||!expected||!/^([0-9a-f]{64})$/.test(expected)) throw Error('Manual pack requires its approved SHA-256');
  const path=realpathSync(file), root=realpathSync('.');
  if (path.startsWith(root+sep)||statSync(path).size>6*1024*1024) throw Error('Invalid private pack location or size');
  const bytes=readFileSync(path);
  if (createHash('sha256').update(bytes).digest('hex')!==expected) throw Error('Manual pack digest mismatch');
  const pack=JSON.parse(bytes.toString());
  if (pack.mode!=='manual-premiere-v1'||pack.engine!=='galactic-racing-0.14.0'||
      pack.entries?.length!==8||!Array.isArray(pack.races)||pack.races.length<1||pack.races.length>7)
    throw Error('Unexpected manual pack format');
  return JSON.stringify(pack);
}
