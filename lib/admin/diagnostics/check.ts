import {BACKUP_DEFINITIONS,BACKUP_TABLES} from '../../backup/format';
import type {Code} from './report';

type Probe = (sql:string)=>Promise<number>;
export const connectivitySql='SELECT 1 AS diagnostic_count';
// Preparing an empty projection exercises the required names without returning rows.
export const schemaQueries=BACKUP_TABLES.map(table=>{
  const columns=Object.keys(BACKUP_DEFINITIONS[table].columns).map(column=>`probe."${column}"`);
  return `SELECT ${columns.join(',')} FROM "${table}" AS probe LIMIT 0`;
});
// One statement in one snapshot. Validate all sequence steps and replay applied deltas per wallet.
export const creditSql=`WITH replay AS (
 SELECT wallet_id,sequence,operation,applied_amount,resulting_balance,
 ROW_NUMBER() OVER chain AS expected_sequence,
 SUM(applied_amount) OVER chain AS expected_balance
 FROM credit_ledger
 WINDOW chain AS (PARTITION BY wallet_id ORDER BY sequence ROWS UNBOUNDED PRECEDING)
), totals AS (
 SELECT wallet_id,COUNT(*) AS entries,SUM(applied_amount) AS balance FROM credit_ledger GROUP BY wallet_id
)
SELECT (SELECT COUNT(*) FROM replay WHERE sequence IS NOT expected_sequence OR resulting_balance IS NOT expected_balance OR expected_balance<0
    OR operation NOT IN ('credit','debit','claim','refund') OR typeof(applied_amount)<>'integer')
 + (SELECT COUNT(*) FROM credit_wallets w LEFT JOIN totals t ON t.wallet_id=w.principal_id
    LEFT JOIN credit_principals p ON p.id=w.principal_id
    WHERE w.balance IS NOT COALESCE(t.balance,0) OR w.version IS NOT COALESCE(t.entries,0) OR p.id IS NULL)
 + (SELECT COUNT(*) FROM totals t LEFT JOIN credit_wallets w ON w.principal_id=t.wallet_id WHERE w.principal_id IS NULL)
 + (SELECT COUNT(*) FROM credit_principals p LEFT JOIN credit_wallets w ON p.id=w.principal_id WHERE w.principal_id IS NULL)
 + (SELECT COUNT(*) FROM credit_ledger r LEFT JOIN credit_ledger d ON d.id=r.original_entry_id
    WHERE r.operation='refund' AND (d.operation IS NOT 'debit' OR d.wallet_id IS NOT r.wallet_id OR d.sequence>=r.sequence))
 AS diagnostic_count`;

async function probe(read:Probe,sql:string,ok:Code,failed:Code,match?:(v:number)=>boolean):Promise<Code>{
  try {
    const value=await read(sql);
    if (match && !match(value)) return 'CREDIT_INCONSISTENT';
    return ok;
  } catch { return failed; }
}
export function collectionCode(statuses:string[]):Code {
  if (statuses.some(s=>s==='warning'||s==='danger')) return 'NEWS_DEGRADED';
  const active=statuses.filter(s=>s!=='disabled');
  return active.length>0 && active.every(s=>s==='healthy') ? 'NEWS_OK' : 'NEWS_UNKNOWN';
}
export async function checkSystem(read:Probe,schema:()=>Promise<void>,news:()=>Promise<string[]>,accountConfigured:boolean,aiRequested:boolean,aiApproved:boolean,buildKnown:boolean){
  const [db,schemaState,credit,collection]=await Promise.all([
    probe(read,connectivitySql,'DB_OK','DB_READ_FAILED'),
    Promise.resolve().then(schema).then(():Code=>'SCHEMA_OK').catch(():Code=>'SCHEMA_READ_FAILED'),
    probe(read,creditSql,'CREDIT_OK','CREDIT_READ_FAILED',v=>v===0),
    Promise.resolve().then(news).then(collectionCode).catch(():Code=>'NEWS_READ_FAILED'),
  ]);
  return [db,schemaState,credit,collection,'ADMIN_OK',accountConfigured?'ACCOUNT_CONFIGURED':'ACCOUNT_UNCONFIGURED',
    'API_OK',aiApproved?(aiRequested?'AI_ON':'AI_OFF'):(aiRequested?'AI_POLICY_DRIFT':'AI_OFF'),'RACING_OFF',buildKnown?'BUILD_KNOWN':'BUILD_UNKNOWN','HOST_UNKNOWN'] satisfies Code[];
}
