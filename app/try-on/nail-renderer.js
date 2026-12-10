const pairs=[[4,3],[8,7],[12,11],[16,15],[20,19]];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b,w,h)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
export function anchors(landmarks,w,h,worldLandmarks){
 if(!landmarks?.length)return [];
 return landmarks.flatMap((hand,hi)=>pairs.map(([tip,joint],i)=>{
  const a=hand[tip],b=hand[joint],dx=(a.x-b.x)*w,dy=(a.y-b.y)*h,d=Math.hypot(dx,dy);
  if(d<3)return null;
  const ux=dx/d,uy=dy/d,palm=distance(hand[5],hand[17],w,h);
  const world=worldLandmarks?.[hi];
  const dist3=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z);
  // Use the 3D distal-to-palm scale to avoid treating a foreshortened
  // finger as a small flat nail. Fall back to 2D on older detectors.
  let projection=1;
  if(world?.length===21){
   const wp=dist3(world[5],world[17]),wd=dist3(world[tip],world[joint]);
   if(wp>.001&&wd>.001)projection=clamp(d/Math.max(1,palm*wd/wp),.15,1.35);
  }
  const base=d*[.70,.72,.73,.71,.68][i];
  const natural=palm*[.205,.155,.167,.155,.121][i];
  const width=clamp(natural*.58+d*[.66,.59,.61,.58,.54][i]*.42,3,Math.max(4,palm*[.24,.185,.195,.18,.15][i]));
  const visibility=clamp((projection-.18)/.36,.12,1);
  const inset=Math.min(d*.035,width*.055);
  return {id:hi*5+i,finger:i,x:a.x*w-ux*(base+inset),y:a.y*h-uy*(base+inset),angle:Math.atan2(dy,dx)+Math.PI/2,width,base,visibility,projection};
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
  const k=clamp(.26+shift/Math.max(a.base,1)*.95,.26,.95),lerp=(x,y)=>x+(y-x)*k;
  return {...a,x:lerp(old.x,a.x),y:lerp(old.y,a.y),angle:old.angle+delta*k,width:lerp(old.width,a.width),base:lerp(old.base,a.base),visibility:lerp(old.visibility??1,a.visibility??1),projection:lerp(old.projection??1,a.projection??1)};
 });
}
function pathNail(ctx,w,l,shape,bed){
 const a=w/2, shoulder=Math.min(bed*.78,l*.76), tip=Math.max(shoulder+1,l);
 // The cuticle and sidewalls stay anatomically consistent for every shape;
 // only the free edge changes as the customer chooses a shape or length.
 ctx.beginPath();ctx.moveTo(-a*.78,-bed*.035);
 ctx.bezierCurveTo(-a*.50,bed*.13,a*.50,bed*.13,a*.78,-bed*.035);
 ctx.bezierCurveTo(a*.95,-bed*.15,a,-bed*.38,a,-shoulder);
 if(shape==='square'){
  ctx.lineTo(a*.98,-tip+w*.12);ctx.quadraticCurveTo(a*.98,-tip,a*.78,-tip);
  ctx.lineTo(-a*.78,-tip);ctx.quadraticCurveTo(-a*.98,-tip,-a*.98,-tip+w*.12);
  ctx.lineTo(-a,-shoulder);
 }else if(shape==='coffin'){
  ctx.bezierCurveTo(a*.99,-shoulder,a*.72,-tip*.91,a*.57,-tip);
  ctx.lineTo(-a*.57,-tip);ctx.bezierCurveTo(-a*.72,-tip*.91,-a*.99,-shoulder,-a,-shoulder);
 }else if(shape==='stiletto'){
  ctx.bezierCurveTo(a*.86,-shoulder,a*.23,-tip*.95,0,-tip);
  ctx.bezierCurveTo(-a*.23,-tip*.95,-a*.86,-shoulder,-a,-shoulder);
 }else if(shape==='almond'){
  ctx.bezierCurveTo(a*.88,-shoulder,a*.45,-tip,0,-tip);
  ctx.bezierCurveTo(-a*.45,-tip,-a*.88,-shoulder,-a,-shoulder);
 }else{
  ctx.bezierCurveTo(a,-tip*.96,a*.57,-tip,0,-tip);
  ctx.bezierCurveTo(-a*.57,-tip,-a,-tip*.96,-a,-shoulder);
 }
 ctx.bezierCurveTo(-a,-bed*.38,-a*.95,-bed*.15,-a*.78,-bed*.035);ctx.closePath();
}
const samplers=new WeakMap();
function sampleFrame(canvas,source){
 try{
  let s=samplers.get(canvas);
  if(!s){const c=document.createElement('canvas');s={c,ctx:c.getContext('2d',{willReadFrequently:true}),at:-Infinity};samplers.set(canvas,s);}
  const now=performance.now();
  if(s.source!==source||s.w!==canvas.width||s.h!==canvas.height||now-s.at>35){
   const scale=Math.min(1,640/Math.max(canvas.width,canvas.height));
   s.c.width=Math.max(1,Math.round(canvas.width*scale));s.c.height=Math.max(1,Math.round(canvas.height*scale));
   s.ctx.drawImage(source,0,0,s.c.width,s.c.height);s.data=s.ctx.getImageData(0,0,s.c.width,s.c.height).data;
   Object.assign(s,{source,w:canvas.width,h:canvas.height,at:now});
  }
  const sample=(x,y)=>{
   const ix=clamp(Math.round(x/s.w*s.c.width),0,s.c.width-1),iy=clamp(Math.round(y/s.h*s.c.height),0,s.c.height-1);
   const values=[];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const p=(clamp(iy+dy,0,s.c.height-1)*s.c.width+clamp(ix+dx,0,s.c.width-1))*4;
    values.push(s.data[p]*.2126+s.data[p+1]*.7152+s.data[p+2]*.0722);
   }return values.sort((a,b)=>a-b)[4];
  };
  sample.rgb=(x,y)=>{
   const ix=clamp(Math.round(x/s.w*s.c.width),0,s.c.width-1),iy=clamp(Math.round(y/s.h*s.c.height),0,s.c.height-1);
   const p=(iy*s.c.width+ix)*4;return [s.data[p],s.data[p+1],s.data[p+2]];
  };
  return sample;
 }catch{return ()=>145;}
}
// Refine the landmark estimate against the real finger silhouette. Require
// two clear edges and consistent cross-sections; otherwise retain the model.
export function refineAnchors(canvas,source,points){
 if(!points.length)return points;
 const sample=sampleFrame(canvas,source),rgb=sample.rgb;
 if(!rgb)return points;
 const diff=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 return points.map(a=>{
  if(a.width<9)return a;
  const cos=Math.cos(a.angle),sin=Math.sin(a.angle);
  const at=(x,y)=>rgb(a.x+x*cos-y*sin,a.y+x*sin+y*cos);
  const rows=[.32,.48,.62].map(t=>{
   const y=-a.base*t,center=at(0,y);
   const edge=sign=>{
    let best=null;
    for(let r=.36;r<=.93;r+=.055){
     const x=sign*r*a.width,step=sign*Math.max(1.4,a.width*.085);
     const inside=at(x-step,y),outside=at(x+step,y);
     const contrast=diff(inside,outside),departure=diff(center,outside)-diff(center,inside);
     const score=contrast+departure*.65-Math.abs(r-.56)*18;
     if(contrast>=19&&departure>=9&&diff(center,inside)<55&&(!best||score>best.score))best={x,score};
    }
    return best;
   };
   const left=edge(-1),right=edge(1);
   if(!left||!right)return null;
   const width=right.x-left.x,mid=(left.x+right.x)/2;
   if(width<a.width*.78||width>a.width*1.52||Math.abs(mid)>a.width*.22)return null;
   return {width,mid,t};
  }).filter(Boolean);
  if(rows.length<2)return a;
  const widths=rows.map(r=>r.width).sort((x,y)=>x-y);
  if(widths[widths.length-1]>widths[0]*1.32)return a;
  const mid=clamp(rows.reduce((sum,r)=>sum+r.mid,0)/rows.length,-a.width*.19,a.width*.19);
  const width=clamp(widths[Math.floor(widths.length/2)]*.76,a.width*.78,a.width*1.16);
  // Conservative rotation correction reduces sideways drift of index/middle.
  const first=rows[0],last=rows[rows.length-1];
  const correction=clamp(Math.atan2(last.mid-first.mid,(last.t-first.t)*a.base),-.12,.12);
  return {...a,x:a.x+cos*mid*.8,y:a.y+sin*mid*.8,width:a.width*.22+width*.78,angle:a.angle+correction*.55};
 });
}
function tone(hex,amount){
 const v=parseInt(hex.slice(1),16);
 return 'rgb('+[v>>16,(v>>8)&255,v&255].map(c=>Math.round(clamp(c*amount,0,255))).join(',')+')';
}
function drawNail(ctx,a,s,sample,lighting){
 const c=s.perFinger[a.finger]||s.color,w=a.width*s.width,l=a.base*(1+Math.max(0,s.length-.20)*.48);
 const visibility=a.visibility??1;
 if(visibility<.18)return;
 const local=(x,y)=>sample(a.x+x*Math.cos(a.angle)-y*Math.sin(a.angle),a.y+x*Math.sin(a.angle)+y*Math.cos(a.angle));
 // Read inside the finger, away from the bright background at the fingertip.
 const skin=[local(0,a.base*.15),local(0,a.base*.29),local(0,a.base*.43),local(-w*.12,a.base*.25),local(w*.12,a.base*.25)].sort((a,b)=>a-b)[2];
 const left=local(-w*.18,a.base*.23),right=local(w*.18,a.base*.23);
 const target=clamp(.10+.96*Math.pow(skin/175,.82),.12,1.22),side=clamp((right-left)/100,-.40,.40);
 const prev=lighting.get(a.id),k=prev?clamp(.32+Math.abs(target-prev.exposure)*.65,.32,.92):1;
 const exposure=prev?prev.exposure+(target-prev.exposure)*k:target,light=prev?prev.light+(side-prev.light)*k:side;
 lighting.set(a.id,{exposure,light});
 const matte=s.finish==='matte',french=s.finish==='french';
 ctx.save();ctx.globalAlpha=visibility;ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 // A thin contact shadow at the cuticle, not a dark sticker outline.
 ctx.save();ctx.shadowColor='rgba(32,12,17,0.22)';ctx.shadowBlur=Math.max(.5,w*.065);ctx.shadowOffsetY=w*.035;ctx.fillStyle=tone(french?'#e3b7ae':c,exposure*.88);pathNail(ctx,w,l,s.shape,a.base);ctx.fill();ctx.restore();
 pathNail(ctx,w,l,s.shape,a.base);ctx.clip();
 const main=french?'#e3b7ae':c;
 const body=ctx.createLinearGradient(-w/2,0,w/2,0);
 body.addColorStop(0,tone(main,exposure*(.70-light*.13)));
 body.addColorStop(.26,tone(main,exposure*(.94-light*.10)));
 body.addColorStop(.52,tone(main,exposure*1.095));
 body.addColorStop(.80,tone(main,exposure*(.96+light*.10)));
 body.addColorStop(1,tone(main,exposure*(.73+light*.15)));
 ctx.fillStyle=body;ctx.fillRect(-w,-l-2,w*2,l+w);
 // Transfer coarse luminance from the actual nail bed to the polish.
 // Small, interpolated horizontal gradients retain camera illumination
 // and finger curvature without copying the original nail colour.
 const reference=Math.max(35,local(0,-a.base*.48));
 const bands=5;
 for(let j=0;j<bands;j++){
  const top=-l+j*l/bands,bottom=top+l/bands+.5;
  const y=clamp((top+bottom)/2,-a.base*.87,-a.base*.13);
  const texture=ctx.createLinearGradient(-w*.5,0,w*.5,0);
  for(const t of [0,.25,.5,.75,1]){
   const x=(t-.5)*w*.70;
   const deviation=clamp((local(x,y)-reference)/115,-.15,.15);
   texture.addColorStop(t,deviation>=0?'rgba(255,255,255,'+deviation+')':'rgba(20,8,14,'+(-deviation)+')');
  }
  ctx.fillStyle=texture;ctx.fillRect(-w,top,w*2,bottom-top);
 }
 // Soft distal rim catches light at the free edge, especially on gel.
 const rim=ctx.createLinearGradient(0,-l,0,-l*.78);
 rim.addColorStop(0,'rgba(255,245,237,'+(matte?.07:.19)+')');
 rim.addColorStop(1,'rgba(255,245,237,0)');
 ctx.fillStyle=rim;ctx.fillRect(-w,-l,w*2,l*.22);

 if(french){ctx.fillStyle=tone(c,exposure);ctx.beginPath();ctx.moveTo(-w,-l-1);ctx.lineTo(w,-l-1);ctx.lineTo(w,-l*.79);ctx.quadraticCurveTo(0,-l*.57,-w,-l*.79);ctx.fill();}
 // A curved broad reflection follows the measured side lighting and fades at both ends.
 const hx=w*(-.16+light*.65);
 ctx.save();ctx.translate(hx,-l*.48);ctx.scale(w*.32,l*.58);
 const gloss=ctx.createRadialGradient(0,0,0,0,0,1);
 gloss.addColorStop(0,'rgba(255,255,255,'+((matte?.035:.29)*Math.min(1,exposure*exposure))+')');
 gloss.addColorStop(.35,'rgba(255,255,255,'+((matte?.015:.115)*Math.min(1,exposure*exposure))+')');
 gloss.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gloss;ctx.fillRect(-1,-1,2,2);ctx.restore();
 // Narrow soft specular reflection follows the curved plate, rather than
 // painting a uniform white sticker; matte keeps only the diffuse highlight.
 if(!matte){
  ctx.save();ctx.translate(hx-w*.035,-l*.48);ctx.rotate(-.045+light*.12);ctx.scale(w*.062,l*.36);
  const shine=ctx.createRadialGradient(0,0,0,0,0,1);
  shine.addColorStop(0,'rgba(255,255,255,'+(.62*Math.min(1,exposure))+')');
  shine.addColorStop(.3,'rgba(255,255,255,'+(.35*Math.min(1,exposure))+')');
  shine.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=shine;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(s.finish==='glitter'){for(let i=0;i<36;i++){const x=Math.sin(i*37.3+a.finger)*w*.48,y=-((i*17)%43)/43*l;ctx.fillStyle=i%2?tone('#ffffff',exposure*.92):tone('#edc78d',exposure*.90);ctx.beginPath();ctx.arc(x,y,Math.max(.35,w*.017),0,Math.PI*2);ctx.fill();}}
 const cuticle=ctx.createLinearGradient(0,-l*.23,0,w*.2);
 cuticle.addColorStop(0,'rgba(40,16,24,0)');cuticle.addColorStop(.75,'rgba(40,16,24,.055)');cuticle.addColorStop(1,'rgba(40,16,24,.12)');ctx.fillStyle=cuticle;ctx.fillRect(-w,-l*.23,w*2,l*.23+w*.2);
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
