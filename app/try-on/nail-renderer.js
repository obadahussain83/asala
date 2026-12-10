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
  const mask=a.mask&&old.mask&&old.mask.length===a.mask.length
   ?a.mask.map((v,i)=>({x:lerp(old.mask[i].x,v.x),y:lerp(old.mask[i].y,v.y)})):a.mask;
  const missed=a.mask?0:(old.missed||0)+1;
  return {...a,x:lerp(old.x,a.x),y:lerp(old.y,a.y),angle:old.angle+delta*k,width:lerp(old.width,a.width),base:lerp(old.base,a.base),visibility:lerp(old.visibility??1,a.visibility??1),projection:lerp(old.projection??1,a.projection??1),mask:mask||(!a.mask&&missed<3?old.mask:null),missed};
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
   const scale=Math.min(1,900/Math.max(canvas.width,canvas.height));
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
// Estimate a nail contour from the original camera pixels in an oriented ROI.
// Landmarks provide a search window only; each boundary point is chosen from
// image evidence. Reject ambiguous patches instead of painting on skin.
export function detectNailContour(a,rgb){
 if(a.width<7||a.base<7||(a.visibility??1)<.22)return null;
 const co=Math.cos(a.angle),si=Math.sin(a.angle);
 const at=(x,y)=>rgb(a.x+x*a.width*co-y*a.base*si,a.y+x*a.width*si+y*a.base*co);
 const feature=p=>[(p[0]*.299+p[1]*.587+p[2]*.114)*.78,(p[0]-p[1])*.95,(p[2]-p[1])*1.1];
 const diff=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
 const get=(x,y)=>feature(at(x,y));
 const mean=ps=>ps[0].map((_,i)=>ps.reduce((n,p)=>n+p[i],0)/ps.length);
 const skin=mean([get(-.20,.20),get(.20,.20),get(0,.32)]);
 const seed=mean([get(0,-.48),get(-.14,-.55),get(.14,-.55),get(0,-.70)]);
 const separation=diff(seed,skin),N=32,cy=-.52,rx=.5,ry=.52;
 const ray=(i,r)=>{const t=i*Math.PI*2/N;return {x:Math.cos(t)*rx*r,y:cy+Math.sin(t)*ry*r}};
 const candidates=[];
 for(let i=0;i<N;i++){
  const row=[],t=i*Math.PI*2/N,tip=Math.sin(t)<-.66;
  for(let r=.64;r<=1.39;r+=.055){
   const u=ray(i,r-.10),v=ray(i,r+.10),m=ray(i,r-.23);
   const inside=get(u.x,u.y),outside=get(v.x,v.y),deeper=get(m.x,m.y);
   const edge=diff(inside,outside),coherent=diff(deeper,outside)-diff(deeper,inside);
   const likeness=diff(outside,seed)-diff(inside,seed);
   const skinEvidence=diff(inside,skin)-diff(outside,skin);
   // At the free edge the outside can be the background, not skin.
   const score=edge*.75+coherent*.28+clamp(likeness,-24,24)*.29+
     (tip?0:clamp(skinEvidence,-20,20)*.22)-Math.abs(r-1)*13;
   row.push({r,score,edge,coherent,likeness});
  }
  candidates.push(row);
 }
 // Dynamic programming with a circular smoothness constraint. This stops
 // individual strong background edges from pulling the mask off the nail.
 const M=candidates[0].length,penalty=4.5;
 let best=null;
 for(let start=0;start<M;start++){
  let prev=Array(M).fill(-Infinity);prev[start]=candidates[0][start].score;
  const back=[];
  for(let i=1;i<N;i++){
   const next=Array(M).fill(-Infinity),from=Array(M).fill(-1);
   for(let j=0;j<M;j++)for(let k=Math.max(0,j-3);k<=Math.min(M-1,j+3);k++){
    const v=prev[k]+candidates[i][j].score-penalty*Math.abs(k-j);
    if(v>next[j]){next[j]=v;from[j]=k;}
   }
   prev=next;back.push(from);
  }
  for(let end=Math.max(0,start-3);end<=Math.min(M-1,start+3);end++){
   const score=prev[end]-penalty*Math.abs(end-start);
   if(!best||score>best.score){
    let j=end;const ids=[j];
    for(let i=N-2;i>=0;i--){j=back[i][j];ids.push(j);}
    best={score,ids:ids.reverse()};
   }
  }
 }
 if(!best)return null;
 const chosen=best.ids.map((j,i)=>candidates[i][j]);
 const supported=chosen.filter(v=>v.edge>=9&&v.coherent>=1).length;
 const strong=chosen.filter(v=>v.edge>=16&&v.likeness>=4).length;
 const root=chosen.slice(5,12).filter(v=>v.edge>=8&&v.coherent>=1).length;
 // A uniform patch or fingertip silhouette alone is not enough evidence.
 if(supported<13||strong<5||root<2||(separation<5&&strong<9))return null;
 const radii=chosen.map(v=>v.r);
 const contour=radii.map((r,i)=>ray(i,(radii[(i+N-1)%N]+2*r+radii[(i+1)%N])/4));
 return {mask:contour,confidence:clamp((supported+strong*.5)/N,0,1)};
}
export function refineAnchors(canvas,source,points){
 if(!points.length)return points;
 const rgb=sampleFrame(canvas,source).rgb;
 if(!rgb)return points.map(a=>({...a,mask:null}));
 return points.map(a=>{const found=detectNailContour(a,rgb);return {...a,mask:found?.mask||null,confidence:found?.confidence||0};});
}
function contourPath(ctx,a){
 const p=a.mask.map(v=>({x:v.x*a.width,y:v.y*a.base})),n=p.length;
 ctx.beginPath();
 ctx.moveTo((p[n-1].x+p[0].x)/2,(p[n-1].y+p[0].y)/2);
 for(let i=0;i<n;i++){const u=p[i],v=p[(i+1)%n];ctx.quadraticCurveTo(u.x,u.y,(u.x+v.x)/2,(u.y+v.y)/2);}
 ctx.closePath();
}
function drawDetectedNail(ctx,a,s,sample,lighting){
 const c=s.perFinger[a.finger]||s.color,matte=s.finish==='matte',french=s.finish==='french';
 const w=a.width,l=a.base;
 // Optional extensions are limited to the free-edge side; the actual nail
 // bed remains covered irrespective of the selected extension shape.
 if(s.shape!=='natural'&&s.length>.35){
  const distal=Math.min(...a.mask.map(v=>v.y))*l;
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);
  ctx.beginPath();ctx.rect(-w*2,-l*3,w*4,Math.max(0,l*3+distal+l*.13));ctx.clip();
  ctx.rotate(-a.angle);ctx.translate(-a.x,-a.y);
  drawNail(ctx,a,s,sample,lighting);ctx.restore();
 }
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 contourPath(ctx,a);ctx.clip();
 const minY=Math.min(...a.mask.map(v=>v.y))*l,maxY=Math.max(...a.mask.map(v=>v.y))*l;
 const range=maxY-minY;
 const main=french?'#e3b7ae':c;
 // Color blend replaces chroma while retaining the camera's real shadows,
 // skin-adjacent texture, and original specular detail within the mask.
 ctx.globalCompositeOperation='color';ctx.fillStyle=main;
 ctx.fillRect(-w*2,minY-2,w*4,range+4);
 ctx.globalCompositeOperation='source-over';
 const local=(x,y)=>sample(a.x+x*Math.cos(a.angle)-y*Math.sin(a.angle),a.y+x*Math.sin(a.angle)+y*Math.cos(a.angle));
 const original=local(0,-l*.5),light=clamp(.40+.64*original/160,.50,1.13);
 const base=ctx.createLinearGradient(-w*.65,0,w*.65,0);
 base.addColorStop(0,tone(main,light*.76));base.addColorStop(.48,tone(main,light*1.03));base.addColorStop(1,tone(main,light*.82));
 const v=parseInt(main.slice(1),16),brightness=((v>>16)+((v>>8)&255)+(v&255))/3;
 ctx.globalAlpha=brightness<45||brightness>215?.68:.36;
 ctx.fillStyle=base;ctx.fillRect(-w*2,minY-2,w*4,range+4);ctx.globalAlpha=1;
 if(french){
  ctx.fillStyle=tone(c,light);ctx.beginPath();ctx.moveTo(-w,minY-2);ctx.lineTo(w,minY-2);ctx.lineTo(w,minY+range*.22);ctx.quadraticCurveTo(0,minY+range*.37,-w,minY+range*.22);ctx.closePath();ctx.fill();
 }
 // Reflections are weak and follow the measured illumination rather than
 // replacing the source nail with a solid, brightly lit sticker.
 if(!matte){
  const side=clamp((local(w*.19,-l*.5)-local(-w*.19,-l*.5))/100,-.35,.35);
  ctx.save();ctx.translate(w*(-.13+side),minY+range*.46);ctx.scale(w*.10,range*.34);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(255,255,255,.30)');g.addColorStop(.45,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(s.finish==='glitter'){for(let i=0;i<30;i++){ctx.fillStyle=i%2?'rgba(255,255,255,.65)':'rgba(246,205,148,.7)';ctx.beginPath();ctx.arc(Math.sin(i*37.3+a.finger)*w*.5,minY+(i*17%43)/43*range,Math.max(.35,w*.018),0,Math.PI*2);ctx.fill();}}
 ctx.restore();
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
 points.forEach(a=>{const off=settings.offsets[a.id]||{x:0,y:0};const adjusted={...a,x:a.x+off.x,y:a.y+off.y};if(a.mask)drawDetectedNail(ctx,adjusted,settings,sample,entry.values);else if(a.manual)drawNail(ctx,adjusted,settings,sample,entry.values);});
}
