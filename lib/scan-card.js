export function parseCardScan(value){
 if(typeof value!=='string')return null;
 const raw=value.trim();
 const wallet=/^enas-wallet:([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.exec(raw);
 if(wallet)return {id:wallet[1].toLowerCase()};
 if(/^[a-f0-9]{64}$/i.test(raw))return {token:raw.toLowerCase()};
 try{const u=new URL(raw);if(!['http:','https:'].includes(u.protocol))return null;const t=u.searchParams.get('card');if(t&&/^[a-f0-9]{64}$/i.test(t))return {token:t.toLowerCase()}}catch{}
 return null;
}
