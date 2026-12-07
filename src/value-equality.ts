type RecordValue=Record<string,unknown>;
const record=(value:unknown):value is RecordValue=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function equalValues(a:unknown,b:unknown):boolean{
  if(Object.is(a,b))return true;
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((value,i)=>equalValues(value,b[i]));
  if(!record(a)||!record(b))return false;
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const key of keys)if(!equalValues(a[key],b[key]))return false;
  return true;
}
