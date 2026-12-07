import pg from 'pg';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
let pool;
export function database(){
 if(pool)return pool;
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL is not configured');
 const url=new URL(process.env.DATABASE_URL);
 for(const k of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(k);
 pool=globalThis.__asalaPgPool??new pg.Pool({connectionString:url.toString(),ssl:{ca:readFileSync(join(process.cwd(),'certs','supabase-ca.crt'),'utf8'),rejectUnauthorized:true},max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:15000});
 globalThis.__asalaPgPool=pool;
 return pool;
}
export async function query(sql,params=[]){return (await database().query(sql,params)).rows}
export async function atomic(fn){const c=await database().connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
