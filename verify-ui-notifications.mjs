import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
assert(existsSync('public/nails-preview.webp'));assert(existsSync('public/notification-badge.png'));
const source=readFileSync('public/sw.js','utf8');
let listeners={},shown=[],hasImage=true,rejectImage=false;
const self={addEventListener:(name,fn)=>listeners[name]=fn,registration:{showNotification:async(title,opts)=>{if(rejectImage&&opts.image)throw Error('Unsupported image');shown.push({title,...opts})}}};
vm.runInNewContext(source,{self,AbortSignal,fetch:async()=>({ok:hasImage,headers:{get:()=> 'image/webp'}})});
async function simulate(payload){let p;listeners.push({data:{json:()=>payload},waitUntil:x=>p=x});await p;return shown.at(-1)}
assert.equal((await simulate({title:'Offer',image:'/nails-preview.webp'})).image,'/nails-preview.webp');
assert.equal((await simulate({title:'Visit'})).image,undefined);
hasImage=false;assert.equal((await simulate({title:'Offer',image:'/nails-preview.webp'})).image,undefined);
hasImage=true;rejectImage=true;assert.equal((await simulate({title:'Offer',image:'/nails-preview.webp'})).image,undefined);
assert.equal(shown.at(-1).badge,'/notification-badge.png');
assert(readFileSync('app/layout.js','utf8').includes("icon:[{url:'/icon-192.png'"));
console.log('PASS: favicon metadata, image assets, promotional rich push, normal push and graceful fallback');
