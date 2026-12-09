const pairs=[[4,3],[8,7],[12,11],[16,15],[20,19]];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b,w,h)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
export function anchors(landmarks,w,h){
 if(!landmarks?.length)return [];
 return landmarks.flatMap((hand,hi)=>pairs.map(([tip,joint],i)=>{
  const a=hand[tip],b=hand[joint],dx=(a.x-b.x)*w,dy=(a.y-b.y)*h,d=Math.hypot(dx,dy);
  if(d<2)return null;
  const ux=dx/d,uy=dy/d,palm=distance(hand[5],hand[17],w,h);
  const base=d*(i===0?.87:1);
  const width=clamp(d*[.59,.56,.59,.55,.51][i],3,Math.max(4,palm*[.26,.22,.23,.22,.17][i]));
  return {id:hi*5+i,finger:i,x:a.x*w-ux*base*.59,y:a.y*h-uy*base*.59,angle:Math.atan2(dy,dx)+Math.PI/2,width,base};
 }).filter(Boolean));
}
// Adaptive damping suppresses small tracking jitter without delaying large movements.
export function smoothAnchors(previous,next){
 if(!previous.length||!next.length||previous.length!==next.length)return next;
 return next.map(a=>{
  const old=previous.find(p=>p.id===a.id);if(!old)return a;
  const shift=Math.hypot(a.x-old.x,a.y-old.y);
  const delta=Math.atan2(Math.sin(a.angle-old.angle),Math.cos(a.angle-old.angle));
  if(shift>a.base*1.8||Math.abs(delta)>1.2)return a;
  const k=clamp(.35+shift/Math.max(a.base,1)*.7,.35,.92),lerp=(x,y)=>x+(y-x)*k;
  return {...a,x:lerp(old.x,a.x),y:lerp(old.y,a.y),angle:old.angle+delta*k,width:lerp(old.width,a.width),base:lerp(old.base,a.base)};
 });
}
function pathNail(ctx,w,l,shape){
 const a=w/2,b=Math.min(l*.11,w*.19);
 ctx.beginPath();ctx.moveTo(-a*.82,0);
 ctx.bezierCurveTo(-a*.65,b,a*.65,b,a*.82,0);
 ctx.quadraticCurveTo(a, -l*.08,a,-l*.2);
 if(shape==='square'){
  ctx.lineTo(a*.99,-l*.87);ctx.quadraticCurveTo(a*.97,-l,a*.72,-l);ctx.lineTo(-a*.72,-l);ctx.quadraticCurveTo(-a*.97,-l,-a*.99,-l*.87);
 }else if(shape==='coffin'){
  ctx.quadraticCurveTo(a*.86,-l*.6,a*.65,-l*.94);ctx.quadraticCurveTo(a*.60,-l,a*.44,-l);ctx.lineTo(-a*.44,-l);ctx.quadraticCurveTo(-a*.60,-l,-a*.65,-l*.94);ctx.quadraticCurveTo(-a*.86,-l*.6,-a,-l*.2);
 }else if(shape==='stiletto'){
  ctx.bezierCurveTo(a*.94,-l*.45,a*.30,-l*.86,a*.04,-l*.99);ctx.quadraticCurveTo(0,-l*1.01,-a*.04,-l*.99);ctx.bezierCurveTo(-a*.30,-l*.86,-a*.94,-l*.45,-a,-l*.2);
 }else if(shape==='almond'){
  ctx.bezierCurveTo(a*.98,-l*.55,a*.55,-l*.98,0,-l);ctx.bezierCurveTo(-a*.55,-l*.98,-a*.98,-l*.55,-a,-l*.2);
 }else{
  ctx.bezierCurveTo(a*.99,-l*.73,a*.82,-l,0,-l);ctx.bezierCurveTo(-a*.82,-l,-a*.99,-l*.73,-a,-l*.2);
 }
 ctx.quadraticCurveTo(-a,-l*.08,-a*.82,0);ctx.closePath();
}
const samplers=new WeakMap();
function sampleFrame(canvas,source){
 try{
  let s=samplers.get(canvas);
  if(!s){const c=document.createElement('canvas');s={c,ctx:c.getContext('2d',{willReadFrequently:true}),at:-Infinity};samplers.set(canvas,s);}
  const now=performance.now();
  if(s.source!==source||s.w!==canvas.width||s.h!==canvas.height||now-s.at>85){
   const scale=Math.min(1,320/Math.max(canvas.width,canvas.height));
   s.c.width=Math.max(1,Math.round(canvas.width*scale));s.c.height=Math.max(1,Math.round(canvas.height*scale));
   s.ctx.drawImage(source,0,0,s.c.width,s.c.height);s.data=s.ctx.getImageData(0,0,s.c.width,s.c.height).data;
   Object.assign(s,{source,w:canvas.width,h:canvas.height,at:now});
  }
  return (x,y)=>{
   const ix=clamp(Math.round(x/s.w*s.c.width),0,s.c.width-1),iy=clamp(Math.round(y/s.h*s.c.height),0,s.c.height-1);
   const values=[];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const p=(clamp(iy+dy,0,s.c.height-1)*s.c.width+clamp(ix+dx,0,s.c.width-1))*4;
    values.push(s.data[p]*.2126+s.data[p+1]*.7152+s.data[p+2]*.0722);
   }return values.sort((a,b)=>a-b)[4];
  };
 }catch{return ()=>145;}
}
function tone(hex,amount){
 const v=parseInt(hex.slice(1),16);
 return 'rgb('+[v>>16,(v>>8)&255,v&255].map(c=>Math.round(clamp(c*amount,0,255))).join(',')+')';
}
function drawNail(ctx,a,s,sample,lighting){
 const c=s.perFinger[a.finger]||s.color,w=a.width*s.width,l=a.base*(.79+s.length*.68)*(a.finger===0?.91:1);
 const local=(x,y)=>sample(a.x+x*Math.cos(a.angle)-y*Math.sin(a.angle),a.y+x*Math.sin(a.angle)+y*Math.cos(a.angle));
 // Read inside the finger, away from the bright background at the fingertip.
 const skin=[local(0,a.base*.15),local(0,a.base*.29),local(0,a.base*.43),local(-w*.12,a.base*.25),local(w*.12,a.base*.25)].sort((a,b)=>a-b)[2];
 const left=local(-w*.18,a.base*.23),right=local(w*.18,a.base*.23);
 const target=clamp(.10+.96*Math.pow(skin/175,.82),.12,1.22),side=clamp((right-left)/100,-.40,.40);
 const prev=lighting.get(a.id),k=prev?clamp(.32+Math.abs(target-prev.exposure)*.65,.32,.92):1;
 const exposure=prev?prev.exposure+(target-prev.exposure)*k:target,light=prev?prev.light+(side-prev.light)*k:side;
 lighting.set(a.id,{exposure,light});
 const matte=s.finish==='matte',french=s.finish==='french';
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 // A thin contact shadow at the cuticle, not a dark sticker outline.
 ctx.save();ctx.shadowColor='rgba(38,15,18,0.17)';ctx.shadowBlur=Math.max(.7,w*.075);ctx.shadowOffsetY=w*.035;ctx.fillStyle=tone(french?'#e3b7ae':c,exposure*.88);pathNail(ctx,w,l,s.shape);ctx.fill();ctx.restore();
 pathNail(ctx,w,l,s.shape);ctx.clip();
 const main=french?'#e3b7ae':c;
 const body=ctx.createLinearGradient(-w/2,0,w/2,0);
 body.addColorStop(0,tone(main,exposure*(.79-light*.10)));
 body.addColorStop(.26,tone(main,exposure*(.98-light*.10)));
 body.addColorStop(.52,tone(main,exposure*1.045));
 body.addColorStop(.80,tone(main,exposure*(.96+light*.10)));
 body.addColorStop(1,tone(main,exposure*(.78+light*.12)));
 ctx.fillStyle=body;ctx.fillRect(-w,-l-2,w*2,l+w);
 if(french){ctx.fillStyle=tone(c,exposure);ctx.beginPath();ctx.moveTo(-w,-l-1);ctx.lineTo(w,-l-1);ctx.lineTo(w,-l*.79);ctx.quadraticCurveTo(0,-l*.57,-w,-l*.79);ctx.fill();}
 // A curved broad reflection follows the measured side lighting and fades at both ends.
 const hx=w*(-.16+light*.65);
 ctx.save();ctx.translate(hx,-l*.48);ctx.scale(w*.32,l*.58);
 const gloss=ctx.createRadialGradient(0,0,0,0,0,1);
 gloss.addColorStop(0,'rgba(255,255,255,'+((matte?.025:.21)*Math.min(1,exposure*exposure))+')');
 gloss.addColorStop(.35,'rgba(255,255,255,'+((matte?.012:.085)*Math.min(1,exposure*exposure))+')');
 gloss.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gloss;ctx.fillRect(-1,-1,2,2);ctx.restore();
 if(s.finish==='glitter'){for(let i=0;i<36;i++){const x=Math.sin(i*37.3+a.finger)*w*.48,y=-((i*17)%43)/43*l;ctx.fillStyle=i%2?tone('#ffffff',exposure*.92):tone('#edc78d',exposure*.90);ctx.beginPath();ctx.arc(x,y,Math.max(.35,w*.017),0,Math.PI*2);ctx.fill();}}
 const cuticle=ctx.createLinearGradient(0,-l*.23,0,w*.2);
 cuticle.addColorStop(0,'rgba(40,16,24,0)');cuticle.addColorStop(.75,'rgba(40,16,24,.055)');cuticle.addColorStop(1,'rgba(40,16,24,.19)');ctx.fillStyle=cuticle;ctx.fillRect(-w,-l*.23,w*2,l*.23+w*.2);
 ctx.restore();
}
const lightingCache=new WeakMap();
export function paint(canvas,source,points,settings){
 if(!canvas||!source)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
 let entry=lightingCache.get(canvas);
 if(!entry||entry.source!==source||!points.length){entry={source,values:new Map()};lightingCache.set(canvas,entry);}
 if(!points.length)return;const sample=sampleFrame(canvas,source);
 for(const id of entry.values.keys())if(!points.some(a=>a.id===id))entry.values.delete(id);
 points.forEach(a=>{const off=settings.offsets[a.id]||{x:0,y:0};drawNail(ctx,{...a,x:a.x+off.x,y:a.y+off.y},settings,sample,entry.values);});
}
