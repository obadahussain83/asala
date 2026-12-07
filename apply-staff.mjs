import {readFileSync} from 'node:fs';
import {database,query} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{await database().query(readFileSync('staff.sql','utf8'));console.log(await query("SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='asala' AND tablename IN ('staff','staff_sessions')"))}finally{await database().end()}
