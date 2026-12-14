export function parseCardScan(value){
 if(typeof value!=='string')return null;
 const raw=value.trim();
 const wallet=/^enas-wallet:([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.exec(raw);
 if(wallet)return {id:wallet[1].toLowerCase()};
 return null;
}
