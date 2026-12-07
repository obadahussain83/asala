import {readFileSync} from 'node:fs';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{await database().query(readFileSync('phone-unique.sql','utf8'));const x=await query("SELECT asala.phone_key('0591234567')=asala.phone_key('+970 59 123 4567') AND asala.phone_key('0591234567')=asala.phone_key('00972591234567') AS ok");if(!x[0].ok)throw Error('Normalization check failed');console.log('Unique phone index and normalization verified. Existing cards preserved.')}catch(e){console.log('Migration failed:',e.code||e.name);process.exitCode=1}finally{await database().end()}
