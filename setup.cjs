const fs=require('node:fs'),crypto=require('node:crypto'),webpush=require('web-push'),sharp=require('sharp');
async function main(){
if(!fs.existsSync('.env.local')){const keys=webpush.generateVAPIDKeys();fs.writeFileSync('.env.local',[
'ADMIN_PASSWORD='+crypto.randomBytes(12).toString('base64url'),
'SESSION_SECRET='+crypto.randomBytes(32).toString('hex'),
'VAPID_PUBLIC_KEY='+keys.publicKey,'VAPID_PRIVATE_KEY='+keys.privateKey,'VAPID_SUBJECT=mailto:asala-local@example.com'
].join('\n')+'\n');}
for(const n of [192,512]){const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+n+'" height="'+n+'" viewBox="0 0 192 192"><rect width="192" height="192" rx="40" fill="#704353"/><circle cx="96" cy="96" r="67" fill="none" stroke="#ead0ae" stroke-width="2"/><path d="M64 130 L96 48 L128 130 M77 102 H115" stroke="#ead0ae" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M145 36v16m-8-8h16" stroke="#ead0ae" stroke-width="3" stroke-linecap="round"/></svg>';await sharp(Buffer.from(svg)).png().toFile('public/icon-'+n+'.png')}
console.log('Local settings and PWA icons ready');
}main().catch(e=>{console.error(e);process.exit(1)});
