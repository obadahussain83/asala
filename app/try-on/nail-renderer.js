const pairs=[[4,3],[8,7],[12,11],[16,15],[20,19]];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b,w,h)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
export function anchors(landmarks,w,h,worldLandmarks){
 if(!landmarks?.length)return [];
 return landmarks.flatMap((hand,hi)=>pairs.map(([tip,joint],i)=>{
  const a=hand[tip],b=hand[joint],dx=(a.x-b.x)*w,dy=(a.y-b.y)*h,d=Math.hypot(dx,dy);
  if(d<3)return null;
  const palm=distance(hand[5],hand[17],w,h);
  const prev=hand[joint-1],px=(a.x-prev.x)*w,py=(a.y-prev.y)*h,pd=Math.hypot(px,py);
  const blend=pd>3&&(dx*px+dy*py)/(d*pd)>.72?(i===0?.07:.20):0;
  const vx=dx/d*(1-blend)+(pd>0?px/pd:0)*blend,vy=dy/d*(1-blend)+(pd>0?py/pd:0)*blend,vd=Math.hypot(vx,vy);
  const ux=vx/vd,uy=vy/vd;
  const world=worldLandmarks?.[hi];
  const dist3=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z);
  // Use the 3D distal-to-palm scale to avoid treating a foreshortened
  // finger as a small flat nail. Fall back to 2D on older detectors.
  let projection=1;
  if(world?.length===21){
   const wp=dist3(world[5],world[17]),wd=dist3(world[tip],world[joint]);
   if(wp>.001&&wd>.001)projection=clamp(d/Math.max(1,palm*wd/wp),.15,1.35);
  }
  const base=d*[.73,.84,.86,.83,.79][i];
  const natural=palm*[.191,.174,.184,.171,.136][i];
  const width=clamp(natural*.64+d*[.62,.66,.68,.64,.58][i]*.36,3,Math.max(4,palm*[.225,.205,.22,.205,.165][i]));
  const visibility=clamp((projection-.18)/.36,.12,1);
  const root=base*(i===0?.93:.88);
  return {id:hi*5+i,finger:i,x:a.x*w-ux*root,y:a.y*h-uy*root,angle:Math.atan2(uy,ux)+Math.PI/2,width,base,visibility,projection};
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
  const k=clamp(.56+shift/Math.max(a.base,1)*1.25+Math.abs(delta)*.65,.56,1),lerp=(x,y)=>x+(y-x)*k;
  const mask=a.mask&&old.mask&&old.mask.length===a.mask.length
   ?a.mask.map((v,i)=>({x:lerp(old.mask[i].x,v.x),y:lerp(old.mask[i].y,v.y)})):a.mask;
  const missed=a.mask?0:(old.missed||0)+1;
  return {...a,x:lerp(old.x,a.x),y:lerp(old.y,a.y),angle:old.angle+delta*k,width:lerp(old.width,a.width),base:lerp(old.base,a.base),visibility:lerp(old.visibility??1,a.visibility??1),projection:lerp(old.projection??1,a.projection??1),mask:mask||(!a.mask&&missed<4&&shift<a.base*.18&&Math.abs(delta)<.14?old.mask:null),missed};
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
   const scale=Math.min(1,1280/Math.max(canvas.width,canvas.height));
   const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale));if(s.c.width!==w)s.c.width=w;if(s.c.height!==h)s.c.height=h;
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
   const fx=clamp(x/s.w*s.c.width,0,s.c.width-1),fy=clamp(y/s.h*s.c.height,0,s.c.height-1);
   const ix=Math.floor(fx),iy=Math.floor(fy),jx=Math.min(ix+1,s.c.width-1),jy=Math.min(iy+1,s.c.height-1);
   const tx=fx-ix,ty=fy-iy;
   const p=(iy*s.c.width+ix)*4,q=(iy*s.c.width+jx)*4,r=(jy*s.c.width+ix)*4,t=(jy*s.c.width+jx)*4;
   return [0,1,2].map(k=>(s.data[p+k]*(1-tx)+s.data[q+k]*tx)*(1-ty)+(s.data[r+k]*(1-tx)+s.data[t+k]*tx)*ty);
  };
  return sample;
 }catch{return ()=>145;}
}
// Estimate a nail contour from the original camera pixels in an oriented ROI.
// Landmarks provide a search window only; each boundary point is chosen from
// image evidence. Reject ambiguous patches instead of painting on skin.
function contourCandidate(a,rgb,variant=0){
 if(a.width<5||a.base<6||(a.visibility??1)<.22)return null;
 const co=Math.cos(a.angle),si=Math.sin(a.angle);
 const at=(x,y)=>rgb(a.x+x*a.width*co-y*a.base*si,a.y+x*a.width*si+y*a.base*co);
 const feature=p=>[(p[0]*.299+p[1]*.587+p[2]*.114)*.78,(p[0]-p[1])*.95,(p[2]-p[1])*1.1];
 const diff=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
 const get=(x,y)=>feature(at(x,y));
 const mean=ps=>ps[0].map((_,i)=>ps.reduce((n,p)=>n+p[i],0)/ps.length);
 const skin=mean([get(-.20,.20),get(.20,.20),get(0,.32)]);
 const seed=mean([get(0,-.48),get(-.14,-.55),get(.14,-.55),get(0,-.70)]);
 const separation=diff(seed,skin),N=32;
 // A short pinky and a broad thumb need a different search prior.
 const small=a.finger===4||a.width<19;
 const cy=variant===1?-.60:variant===2?-.43:-.52;
 const rx=variant===1?.43:variant===2?.48:.50;
 const ry=variant===1?.45:variant===2?.46:.49;
 const edgeFloor=small?6:8;

 const ray=(i,r)=>{const t=i*Math.PI*2/N;return {x:Math.cos(t)*rx*r,y:cy+Math.sin(t)*ry*r}};
 const candidates=[];
 for(let i=0;i<N;i++){
  const row=[],t=i*Math.PI*2/N,tip=Math.sin(t)<-.66;
  for(let r=.64;r<=1.34;r+=.055){
   const u=ray(i,r-.10),v=ray(i,r+.10),m=ray(i,r-.23);
   const inside=get(u.x,u.y),outside=get(v.x,v.y),deeper=get(m.x,m.y);
   const edge=diff(inside,outside),coherent=diff(deeper,outside)-diff(deeper,inside);
   const likeness=diff(outside,seed)-diff(inside,seed);
   const skinEvidence=diff(inside,skin)-diff(outside,skin);
   // At the free edge the outside can be the background, not skin.
   const root=Math.sin(t)>.55;
   const skinSpill=root?Math.max(0,v.y-.035)*95:0;
   const score=Math.min(edge,45)*.68+clamp(coherent,-25,30)*.30+clamp(likeness,-24,24)*.37+
     (tip?0:clamp(skinEvidence,-20,20)*.28)-Math.abs(r-1)*15-skinSpill;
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
 const supported=chosen.filter(v=>v.edge>=edgeFloor&&v.coherent>=.5).length;
 const strong=chosen.filter(v=>v.edge>=(small?10:13)&&v.likeness>=2.5).length;
 const root=chosen.slice(4,13).filter(v=>v.edge>=edgeFloor&&v.coherent>=.5).length;
 const sides=[...chosen.slice(0,4),...chosen.slice(13,20),...chosen.slice(29)].filter(v=>v.edge>=edgeFloor&&v.likeness>=1).length;
 // A uniform patch or fingertip silhouette alone is not enough evidence.
 if(supported<(small?10:12)||strong<(small?4:5)||root<2||sides<3||(separation<4&&strong<8))return null;
 const radii=chosen.map(v=>v.r);
 const contour=radii.map((r,i)=>{
  const p=ray(i,(radii[(i+N-1)%N]+2*r+radii[(i+1)%N])/4);
  return {x:clamp(p.x,-.59,.59),y:clamp(p.y,-1.14,.065)};
 });
 return {mask:contour,confidence:clamp((supported+strong*.5)/N,0,1),quality:(supported+strong*.65+root*.4+sides*.3)/N};
}
export function detectNailContour(a,rgb){
 const first=contourCandidate(a,rgb);
 if(first&&first.quality>=.85)return first;
 const second=contourCandidate(a,rgb,1);
 const best=second&&(!first||second.quality>first.quality)?second:first;
 if(best&&best.quality>=.72)return best;
 const third=contourCandidate(a,rgb,2);
 return third&&(!best||third.quality>best.quality)?third:best;
}
// Fit a complete nail plate rather than interpreting a small reflected
// highlight as the whole nail. The model landmarks supply scale and pose;
// source pixels can refine the fit but never shrink it to an inner patch.
export function fitPlate(a,found){
 const prior=Array.from({length:32},(_,i)=>{
  const t=i*Math.PI*2/32,sy=Math.sin(t),cx=Math.cos(t);
  // Slightly fuller sidewalls and a rounded, flatter cuticle.
  const y=-.52+Math.sign(sy)*Math.pow(Math.abs(sy),.88)*.52;
  // Thumb: cover the distal edge without moving the cuticle or enlarging
  // the entire nail. Keep the other finger profiles unchanged.
  return {x:Math.sign(cx)*Math.pow(Math.abs(cx),.76)*(a.finger===0?.485:.505),
          y:a.finger===0?y-.10*Math.pow(clamp(-y/1.04,0,1),1.5):y};
 });
 if(!found?.mask?.length)return {mask:prior,confidence:.4,estimated:true};
 const xs=found.mask.map(p=>p.x),ys=found.mask.map(p=>p.y);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,w=maxX-minX,h=maxY-minY;
 // Only a complete boundary is usable: a narrow shiny region is not a nail.
 if(w<.76||h<.77||Math.abs(cx)>.20||cy<-.66||cy>-.32||maxY>.14||minY<-1.17)
  return {mask:prior,confidence:.4,estimated:true};
 const blend=clamp((found.confidence??.4)*.42,.12,.36);
 const dx=clamp(cx,-.15,.15)*.60,dy=clamp(cy+.52,-.10,.10)*.38;
 const mask=prior.map((p,i)=>{
  const q=found.mask[i];
  return {x:p.x+dx+(q.x-p.x-dx)*blend,y:p.y+dy+(q.y-p.y-dy)*blend};
 });
 return {mask,confidence:found.confidence,estimated:false};
}
export function refineAnchors(canvas,source,points){
 if(!points.length)return points;
 const rgb=sampleFrame(canvas,source).rgb;
 if(!rgb)return points.map(a=>({...a,mask:null}));
 return points.map(raw=>{
  if(raw.projection<.36||raw.visibility<.48||raw.width<5||raw.base<6)return {...raw,mask:null};
  const co=Math.cos(raw.angle),si=Math.sin(raw.angle);
  const at=(x,y)=>rgb(raw.x+x*raw.width*co-y*raw.base*si,raw.y+x*raw.width*si+y*raw.base*co);
  const diff=(u,v)=>Math.hypot(...u.map((v2,i)=>v2-v[i]));
  const center=at(0,-.48),skin=at(0,.18);
  if(diff(center,skin)>105||diff(at(0,-.75),skin)>120)return {...raw,mask:null};
  // Estimate both visible finger sidewalls at the nail centre. If the
  // surroundings are ambiguous, keep the anatomical width unchanged.
  function edge(dir,y){
   const ref=at(0,y);
   let best=null;
   for(let r=.42;r<=.99;r+=.045){
    const u=at(dir*(r-.065),y),v=at(dir*(r+.065),y);
    const score=diff(u,v),outside=diff(v,ref),inside=diff(u,ref);
    if(score>30&&outside>inside+18&&(!best||score>best.score))best={r,score};
   }
   return best;
  }
  const samples=[-.72,-.50,-.28].map(y=>{
   const l=edge(-1,y),r=edge(1,y);
   if(!l||!r||Math.abs(l.r-r.r)>.38)return null;
   return {y,center:(r.r-l.r)*.5,span:l.r+r.r};
  }).filter(Boolean);
  let a=raw;
  if(samples.length>=2){
   const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
   const span=median(samples.map(v=>v.span));
   const offset=clamp(median(samples.map(v=>v.center)),-.14,.14)*raw.width;
   const scale=clamp(span*(raw.finger===0?.68:.72),.86,raw.finger===0?1.02:1.10);
   const first=samples[0],last=samples.at(-1);
   const slope=(last.center-first.center)*raw.width/((last.y-first.y)*raw.base);
   // Rotate around the plate centre rather than the cuticle, so alignment
   // does not shift the whole nail away from the fingertip.
   const delta=clamp(-Math.atan(slope)*(raw.finger===0?.65:.50),raw.finger===0?-.15:-.11,raw.finger===0?.15:.11);
   const theta=raw.angle+delta,cc=Math.cos(theta),ss=Math.sin(theta);
   const mx=raw.x+si*raw.base*.52+co*offset;
   const my=raw.y-co*raw.base*.52+si*offset;
   a={...raw,width:raw.width*scale,angle:theta,x:mx-ss*raw.base*.52,y:my+cc*raw.base*.52};
  }
  return {...a,...fitPlate(a,detectNailContour(a,rgb))};
 });
}
function contourPath(ctx,a){
 const p=a.mask.map(v=>({x:v.x*a.width,y:v.y*a.base})),n=p.length;
 ctx.beginPath();
 ctx.moveTo((p[n-1].x+p[0].x)/2,(p[n-1].y+p[0].y)/2);
 for(let i=0;i<n;i++){const u=p[i],v=p[(i+1)%n];ctx.quadraticCurveTo(u.x,u.y,(u.x+v.x)/2,(u.y+v.y)/2);}
 ctx.closePath();
}
// A press-on nail uses the detected plate as the attachment area and
// an explicit shaped extension. The two subpaths share one material,
// so the original nail and artificial tip never appear as separate pieces.
// Preserve the measured cuticle and sidewalls. Only the distal portion
// is reshaped, with a short extension measured from the detected free edge.
export function pressOnOutline(a,s){
 const pts=a.mask.map(v=>({x:v.x*a.width,y:v.y*a.base}));
 const minY=Math.min(...pts.map(p=>p.y)),root=Math.max(...pts.map(p=>p.y));
 const left=Math.min(...pts.map(p=>p.x)),right=Math.max(...pts.map(p=>p.x));
 const h=Math.max(1,root-minY),cx=(left+right)/2,half=Math.max(.5,(right-left)/2);
 const size=clamp(Number(s.width)||1,.85,1.18);
 const extensionWidth=[.92,.96,.98,.96,.93][a.finger]??.96;
 const length=clamp(Number(s.length)||0,0,1.5),ratio=h/(half*2);
 const extensionLength=[.62,.91,.95,.90,.80][a.finger]??.90;
 const free=Math.min(h*.60,half*1.12,h*length*.46*clamp(1.40/ratio,.70,1))*extensionLength;
 // A tiny coverage margin prevents the original tip peeking through when
 // the tracking point sits inside the visible fingertip.
 const tip=minY-free-h*(a.finger===0?.050:.035),shoulder=minY+h*.43;
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const section=y=>{
  const xs=[];
  for(let i=0;i<pts.length;i++){
   const u=pts[i],v=pts[(i+1)%pts.length];
   if((u.y<=y&&v.y>y)||(v.y<=y&&u.y>y))xs.push(u.x+(v.x-u.x)*(y-u.y)/(v.y-u.y));
  }
  return xs.length?[Math.min(...xs),Math.max(...xs)]:null;
 };
 // Construct one continuous surface with a rounded tip and no abrupt
 // change at the original nail edge or at the shoulder.
 const rows=64,L=[],R=[],side=section(shoulder)||[left,right];
 const center=(side[0]+side[1])/2,w=Math.max(.5,half*1.035);
 for(let i=0;i<=rows;i++){
  const y=tip+(root-tip)*i/rows;
  const t=clamp((y-tip)/Math.max(.01,shoulder-tip),0,1);
  const back=clamp((root-y)/Math.max(.01,h*.32),0,1);
  const rootRound=Math.sqrt(Math.max(0,1-(1-back)*(1-back)));
  let f;
  if(s.shape==='square')f=.78+.22*smooth(t*5);
  else if(s.shape==='coffin')f=.52+.48*smooth(t);
  else if(s.shape==='stiletto')f=Math.pow(t,.86);
  else if(s.shape==='almond')f=Math.pow(Math.sin(t*Math.PI/2),.90);
  else f=Math.sqrt(Math.max(0,1-(1-t)*(1-t)));
  let mid=cx+(center-cx)*smooth(t)*rootRound;
  let hw=w*size*f*rootRound*(1-(1-extensionWidth)*(1-smooth((y-minY)/Math.max(1,h*.40))));
  const actual=section(y);
  if(actual){
   const m=(actual[0]+actual[1])/2,aw=(actual[1]-actual[0])/2;
   const blend=smooth((y-minY)/(h*.58))*.78;
   mid=mid+(m-mid)*blend;
   // A smooth maximum covers the plate without introducing notches
   // where the natural contour meets the artificial extension.
   const required=Math.max(Math.abs(actual[0]-mid),Math.abs(actual[1]-mid));
   const margin=half*.025*rootRound;
   const target=Math.max(aw,required)+margin;
   const e=half*.040*rootRound;
   hw=.5*(hw+target+Math.sqrt((hw-target)**2+e*e));
  }
  if(i===rows||(i===0&&s.shape!=='square'&&s.shape!=='coffin'))hw=0;
  L.push({x:mid-hw,y});R.push({x:mid+hw,y});
 }
 // Smooth the interior sidewalls without moving either tip or cuticle.
 for(const line of [L,R]){
  for(let pass=0;pass<2;pass++){
   const xs=line.map(p=>p.x);
   for(let i=2;i<rows-1;i++)line[i].x=xs[i]*.68+(xs[i-1]+xs[i+1])*.16;
  }
 }
 return {points:[...L,...R.reverse()],cx,w:half*1.06,tip,root,h,minY};
}
function pressOnPath(ctx,a,s){
 const g=pressOnOutline(a,s),p=g.points,n=p.length;
 ctx.beginPath();ctx.moveTo((p[n-1].x+p[0].x)/2,(p[n-1].y+p[0].y)/2);
 for(let i=0;i<n;i++){const u=p[i],v=p[(i+1)%n];ctx.quadraticCurveTo(u.x,u.y,(u.x+v.x)/2,(u.y+v.y)/2);}
 ctx.closePath();return g;
}
function drawPressOn(ctx,a,s,sample,lighting){
 if((a.visibility??1)<.18)return;
 const c=s.perFinger[a.finger]||s.color,matte=s.finish==='matte',french=s.finish==='french';
 const main=french?'#e3b7ae':c;
 const co=Math.cos(a.angle),si=Math.sin(a.angle);
 const local=(x,y)=>sample(a.x+x*co-y*si,a.y+x*si+y*co);
 const observed=[local(0,-a.base*.45),local(0,-a.base*.25),local(0,a.base*.15)].sort((x,y)=>x-y)[1];
 const target=clamp(.28+.80*Math.pow(observed/165,.75),.45,1.18);
 const side=clamp((local(a.width*.20,-a.base*.35)-local(-a.width*.20,-a.base*.35))/100,-.35,.35);
 const prev=lighting.get(a.id),light=prev?prev.exposure+(target-prev.exposure)*.45:target;
 lighting.set(a.id,{exposure:light,light:side});
 ctx.save();ctx.globalAlpha=clamp((a.visibility??1)*1.5,.35,1);ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 const {cx,w,tip,root,h,minY}=pressOnPath(ctx,a,s),len=root-tip;
 // Single opaque gel surface across the real nail and extension.
 const body=ctx.createLinearGradient(cx-w,0,cx+w,0);
 body.addColorStop(0,tone(main,light*(.79-side*.10)));
 body.addColorStop(.12,tone(main,light*.87));
 body.addColorStop(.32,tone(main,light*1.015));
 body.addColorStop(.53,tone(main,light*1.055));
 body.addColorStop(.78,tone(main,light*.96));
 body.addColorStop(.92,tone(main,light*.90));
 body.addColorStop(1,tone(main,light*(.80+side*.10)));
 ctx.save();ctx.shadowColor='rgba(35,15,20,.09)';ctx.shadowBlur=Math.max(.35,w*.055);ctx.shadowOffsetY=Math.max(.12,w*.018);ctx.fillStyle=body;ctx.fill();ctx.restore();
 // A thin dark edge gives the extension a visible thickness without a heavy outline.
 ctx.save();ctx.lineWidth=Math.max(.15,w*.015);ctx.strokeStyle='rgba(54,24,32,.065)';ctx.stroke();ctx.restore();
 ctx.clip();ctx.fillStyle=body;ctx.fillRect(cx-w*2,tip-2,w*4,len+4);
 const depth=ctx.createLinearGradient(0,tip,0,root);
 depth.addColorStop(0,'rgba(65,27,40,.055)');
 depth.addColorStop(.055,'rgba(255,245,235,.105)');
 depth.addColorStop(.19,'rgba(255,255,255,.035)');
 depth.addColorStop(.68,'rgba(0,0,0,0)');
 depth.addColorStop(.93,'rgba(42,15,22,.04)');
 depth.addColorStop(1,'rgba(42,15,22,.11)');
 ctx.fillStyle=depth;ctx.fillRect(cx-w*2,tip,w*4,len);
 if(french){
  const end=tip+len*.28;
  ctx.fillStyle=tone(c,light*1.04);ctx.beginPath();ctx.moveTo(cx-w*2,tip-2);ctx.lineTo(cx+w*2,tip-2);ctx.lineTo(cx+w*2,end);ctx.quadraticCurveTo(cx,end+len*.13,cx-w*2,end);ctx.closePath();ctx.fill();
 }
 const highlightX=cx+w*(-.28+side*.9);
 ctx.save();ctx.translate(highlightX,tip+len*.45);ctx.scale(w*.65,len*.62);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,matte?'rgba(255,255,255,.055)':'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 if(!matte){
  ctx.save();ctx.translate(highlightX-w*.10,tip+len*.45);ctx.rotate(-.04+side*.10);ctx.scale(w*.105,len*.25);
  const shine=ctx.createRadialGradient(0,0,0,0,0,1);
  shine.addColorStop(0,'rgba(255,255,255,.40)');shine.addColorStop(.30,'rgba(255,255,255,.19)');shine.addColorStop(.65,'rgba(255,255,255,.13)');shine.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=shine;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Secondary soft reflection near the opposite rim simulates a curved gel surface.
 if(!matte){
  ctx.save();ctx.translate(cx+w*.62,tip+len*.61);ctx.scale(w*.13,len*.24);
  const rim=ctx.createRadialGradient(0,0,0,0,0,1);
  rim.addColorStop(0,'rgba(255,245,240,.21)');rim.addColorStop(1,'rgba(255,245,240,0)');
  ctx.fillStyle=rim;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 if(s.finish==='glitter')for(let i=0;i<42;i++){
  ctx.fillStyle=i%2?'rgba(255,255,255,.55)':'rgba(243,204,153,.65)';
  ctx.beginPath();ctx.arc(cx+Math.sin(i*37.3+a.finger)*w*.95,tip+(i*17%43)/43*len,Math.max(.35,w*.035),0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function drawDetectedNail(ctx,a,s,sample,lighting){
 if(s.shape!=='natural'&&s.length>.03){drawPressOn(ctx,a,s,sample,lighting);return;}
 const c=s.perFinger[a.finger]||s.color,matte=s.finish==='matte',french=s.finish==='french';
 const w=a.width,l=a.base;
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
 const c=s.perFinger[a.finger]||s.color,w=a.width*clamp(s.width,.85,1.12),l=a.base*(1+clamp(s.length,0,1.5)*.26);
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
