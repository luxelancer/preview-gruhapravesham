import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function fixture(){
  const database=new DatabaseSync(':memory:');
  const dir=new URL('../drizzle/',import.meta.url);
  for(const file of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort()) database.exec(readFileSync(new URL(file,dir),'utf8'));
  return {database, binding:{prepare(sql){
    const stmt=database.prepare(sql);
    return {bind(...values){return {
      run:()=>({success:true,meta:{changes:Number(stmt.run(...values).changes)}}),
      first:()=>stmt.get(...values)
    }}};
  }}};
}
