import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
const folder=join(process.cwd(),'data');mkdirSync(folder,{recursive:true});
const db=globalThis.__asalaDB??new DatabaseSync(join(folder,'loyalty.sqlite'));
globalThis.__asalaDB=db;
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL,name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS transactions(id INTEGER PRIMARY KEY AUTOINCREMENT,customer_id TEXT NOT NULL REFERENCES customers(id),kind TEXT NOT NULL,points INTEGER NOT NULL DEFAULT 0,visits INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS subscriptions(endpoint TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id), payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,body TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1), visit_target INTEGER NOT NULL DEFAULT 10, point_rate REAL NOT NULL DEFAULT 1, reward_name TEXT NOT NULL DEFAULT 'مكافأة الولاء', min_spend REAL NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS login_attempts(id INTEGER PRIMARY KEY CHECK(id=1), attempts INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS operation_keys(key TEXT PRIMARY KEY, created INTEGER NOT NULL);`);
export {db};
export function settings(){return db.prepare('SELECT visit_target,point_rate,reward_name,min_spend FROM settings WHERE id=1').get()}
export function totals(id){return db.prepare('SELECT COALESCE(SUM(points),0) points, COALESCE(SUM(visits),0) visits FROM transactions WHERE customer_id=?').get(id)}
export function card(token){const c=db.prepare('SELECT id,name,token FROM customers WHERE token=?').get(token);if(!c)return null;return {...c,...totals(c.id),settings:settings(),transactions:db.prepare('SELECT kind,points,visits,note,created FROM transactions WHERE customer_id=? ORDER BY id DESC LIMIT 30').all(c.id),offers:db.prepare('SELECT title,body FROM offers ORDER BY id DESC LIMIT 10').all()}}
