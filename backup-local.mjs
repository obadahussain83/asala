import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,renameSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {database,atomic} from './lib/postgres.js';
process.loadEnvFile('.env.local');
try{
const snapshot=await atomic(async c=>{await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');const data={version:1,created:new Date().toISOString(),tables:{}};for(const t of ['customers','transactions','subscriptions','offers','settings','staff','operation_keys'])data.tables[t]=(await c.query('SELECT * FROM asala.'+t)).rows;return data});
const raw=Buffer.from(JSON.stringify(snapshot),'utf8').toString('base64');
const ps="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $e=[Security.Cryptography.ProtectedData]::Protect($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); $v=[Security.Cryptography.ProtectedData]::Unprotect($e,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); if([Convert]::ToBase64String($v) -ne [Convert]::ToBase64String($b)){throw 'Verification failed'}; [Console]::Write([Convert]::ToBase64String($e))";
const enc=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{input:raw,encoding:'utf8',maxBuffer:128*1024*1024,windowsHide:true});if(enc.status!==0||!enc.stdout.trim())throw Error('Encryption failed');
const dir=join(process.env.LOCALAPPDATA,'EnasNails','backups');mkdirSync(dir,{recursive:true});const path=join(dir,'enas-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dpapi');writeFileSync(path+'.tmp',Buffer.from(enc.stdout.trim(),'base64'),{flag:'wx'});renameSync(path+'.tmp',path);console.log('Encrypted snapshot created and encryption round-trip verified; bytes:',statSync(path).size);
}catch(e){console.log('Backup failed:',e.code||e.name);process.exitCode=1}finally{await database().end()}
