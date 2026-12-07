import assert from 'node:assert/strict';
import {parseCardScan} from './lib/scan-card.js';
const id='287feef2-4d1f-4a86-af10-4f9a29832d31',token='a'.repeat(64);
assert.deepEqual(parseCardScan('enas-wallet:'+id),{id});
assert.deepEqual(parseCardScan('https://asala-nails.vercel.app/?card='+token),{token});
assert.deepEqual(parseCardScan(token),{token});
for(const v of ['enas-wallet:invalid','https://example.com','javascript:alert(1)',''])assert.equal(parseCardScan(v),null);
console.log('PASS: Wallet QR, website QR, raw token and invalid input');
