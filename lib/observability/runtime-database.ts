import {recordRuntimeError} from './runtime-signals';

// Preserve native receivers and batch the original statements in one D1 transaction.
// SQL, bindings, results and exception text never enter the event sink.
const originals = new WeakMap<D1PreparedStatement,D1PreparedStatement>();
function observedCall<T>(call:()=>T):T {
  try { return call(); }
  catch (error) { recordRuntimeError('DB_OPERATION_FAILED'); throw error; }
}
async function observedRead<T>(call:()=>Promise<T>, failed?:(result:T)=>boolean):Promise<T> {
  try {
    const result = await call();
    if (failed?.(result)) recordRuntimeError('DB_OPERATION_FAILED');
    return result;
  } catch (error) { recordRuntimeError('DB_OPERATION_FAILED'); throw error; }
}
function statement(native:D1PreparedStatement):D1PreparedStatement {
  const wrapped = new Proxy(native,{
    get(target,key) {
      if (key === 'bind') return (...values:unknown[]) => statement(observedCall(()=>target.bind(...values)));
      if (key === 'all' || key === 'run') return () => observedRead(()=>target[key](),result=>!result.success);
      if (key === 'first' || key === 'raw') {
        return (...args:unknown[]) => observedRead(()=>Reflect.apply(target[key],target,args));
      }
      return Reflect.get(target,key,target);
    },
  });
  originals.set(wrapped,native);
  return wrapped;
}
function wrap<T extends D1Database | D1DatabaseSession>(native:T):T {
  return new Proxy(native,{
    get(target,key) {
      if (key === 'prepare') return (sql:string) => statement(observedCall(()=>target.prepare(sql)));
      if (key === 'batch') return (items:D1PreparedStatement[]) =>
        observedRead(()=>target.batch(items.map(item=>originals.get(item)??item)),results=>results.some(result=>!result.success));
      if (key === 'withSession' && 'withSession' in target) {
        return (...args:Parameters<D1Database['withSession']>) => wrap(observedCall(()=>target.withSession(...args)));
      }
      const value = Reflect.get(target,key,target);
      if (typeof value !== 'function') return value;
      if (key === 'exec' || key === 'dump') return (...args:unknown[]) => observedRead(()=>Reflect.apply(value,target,args));
      return value.bind(target);
    },
  });
}
const databases = new WeakMap<D1Database,D1Database>();
export function observeDatabase(native:D1Database) {
  let wrapped = databases.get(native);
  if (!wrapped) { wrapped = wrap(native); databases.set(native,wrapped); }
  return wrapped;
}
