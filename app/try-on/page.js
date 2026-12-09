'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import './studio.css';

const COLORS=[['وردي','#d99aaa'],['نيود','#c99f91'],['أحمر','#b92543'],['عنابي','#6d243c'],['أبيض','#f8eeea'],['موف','#a38cba'],['أسود','#29242a'],['أزرق','#6587bb'],['ذهبي','#d0ad72']];
const SHAPES=[['almond','لوزي'],['square','مربع'],['oval','بيضاوي'],['coffin','باليرينا'],['stiletto','مدبب']];
const FINISH=[['gloss','لامع'],['matte','مطفي'],['french','فرنش'],['glitter','جليتر']];
const FINGERS=['الإبهام','السبابة','الوسطى','البنصر','الخنصر'];
const pairs=[[4,3],[8,7],[12,11],[16,15],[20,19]];
const MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const WASM='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';

function anchors(landmarks,w,h){
 if(!landmarks?.length)return [];
 return landmarks.flatMap((hand,hi)=>pairs.map(([tip,joint],i)=>{
  const a=hand[tip],b=hand[joint],dx=(a.x-b.x)*w,dy=(a.y-b.y)*h,d=Math.hypot(dx,dy);
  if(d<2)return null;
  const ux=dx/d,uy=dy/d,base=d*(i===0?.9:1);
  return {id:hi*5+i,finger:i,x:a.x*w-ux*base*.72,y:a.y*h-uy*base*.72,angle:Math.atan2(dy,dx)+Math.PI/2,width:Math.max(5,d*(i===0?.85:.66)),base};
 }).filter(Boolean));
}
function pathNail(ctx,w,l,shape){
 const a=w/2,b=l*.13;ctx.beginPath();ctx.moveTo(-a,0);
 ctx.quadraticCurveTo(-a,b,0,b);ctx.quadraticCurveTo(a,b,a,0);
 if(shape==='square'){ctx.lineTo(a,-l*.88);ctx.quadraticCurveTo(a,-l,a*.76,-l);ctx.lineTo(-a*.76,-l);ctx.quadraticCurveTo(-a,-l,-a,-l*.88);}
 else if(shape==='coffin'){ctx.lineTo(a*.65,-l);ctx.lineTo(-a*.65,-l);}
 else if(shape==='stiletto'){ctx.bezierCurveTo(a,-l*.42,a*.35,-l*.83,0,-l);ctx.bezierCurveTo(-a*.35,-l*.83,-a,-l*.42,-a,0);}
 else if(shape==='almond'){ctx.bezierCurveTo(a,-l*.55,a*.38,-l,0,-l);ctx.bezierCurveTo(-a*.38,-l,-a,-l*.55,-a,0);}
 else{ctx.bezierCurveTo(a,-l*.68,a*.8,-l,0,-l);ctx.bezierCurveTo(-a*.8,-l,-a,-l*.68,-a,0);}
 ctx.closePath();
}
function drawNail(ctx,a,s){
 const c=s.perFinger[a.finger]||s.color,w=a.width*s.width,l=a.base*(.75+s.length)*s.width;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 pathNail(ctx,w,l,s.shape);ctx.fillStyle=s.finish==='french'?'#e3b7ae':c;ctx.fill();ctx.clip();
 if(s.finish==='french'){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-w,-l);ctx.lineTo(w,-l);ctx.lineTo(w,-l*.78);ctx.quadraticCurveTo(0,-l*.52,-w,-l*.78);ctx.fill();}
 if(s.finish==='glitter'){for(let i=0;i<45;i++){const x=Math.sin(i*37.3)*w*.5,y=-((i*17)%43)/43*l;ctx.fillStyle=i%2?'#ffffffb0':'#edc78dbb';ctx.beginPath();ctx.arc(x,y,Math.max(.5,w*.025),0,Math.PI*2);ctx.fill();}}
 const g=ctx.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,'#00000030');g.addColorStop(.22,s.finish==='matte'?'#ffffff05':'#ffffff65');g.addColorStop(.43,'#ffffff00');g.addColorStop(.75,'#ffffff00');g.addColorStop(1,'#00000035');ctx.fillStyle=g;ctx.fillRect(-w,-l-2,w*2,l*1.3+4);
 ctx.restore();
}
function paint(canvas,source,points,settings){
 if(!canvas||!source)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
 points.forEach(a=>{const off=settings.offsets[a.id]||{x:0,y:0};drawNail(ctx,{...a,x:a.x+off.x,y:a.y+off.y},settings);});
}
export default function Studio(){
 const [mode,setMode]=useState('idle'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[count,setCount]=useState(0),[color,setColor]=useState(COLORS[0][1]),[shape,setShape]=useState('almond'),[finish,setFinish]=useState('gloss'),[length,setLength]=useState(.6),[width,setWidth]=useState(1),[finger,setFinger]=useState(-1),[perFinger,setPerFinger]=useState({}),[offsets,setOffsets]=useState({}),[manual,setManual]=useState(false),[manualBase,setManualBase]=useState(null);
 const canvas=useRef(null),video=useRef(null),stream=useRef(null),frame=useRef(0),detector=useRef(null),source=useRef(null),points=useRef([]),active=useRef(true),generation=useRef(0),drag=useRef(null),file=useRef(null),settings=useRef(null);
 settings.current={color,shape,finish,length,width,perFinger,offsets};
 function stop(){generation.current++;cancelAnimationFrame(frame.current);stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;}
 useEffect(()=>{active.current=true;return()=>{active.current=false;stop();detector.current?.close();detector.current=null;}},[]);
 useEffect(()=>{if(mode==='photo')paint(canvas.current,source.current,points.current,settings.current)},[mode,color,shape,finish,length,width,perFinger,offsets,count]);
 async function model(runningMode){
  if(!detector.current){
   const {HandLandmarker,FilesetResolver}=await import('@mediapipe/tasks-vision');
   const files=await FilesetResolver.forVisionTasks(WASM);
   const options={baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode,numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5};
   const result=await HandLandmarker.createFromOptions(files,options);
   if(!active.current){result.close();throw Error('closed');}detector.current=result;
  }else await detector.current.setOptions({runningMode});
  return detector.current;
 }
 function size(w,h){const scale=Math.min(1,1280/Math.max(w,h));canvas.current.width=Math.round(w*scale);canvas.current.height=Math.round(h*scale);}
 function reset(){stop();setManual(false);setManualBase(null);source.current=null;points.current=[];setCount(0);setOffsets({});setMode('idle');setNotice('');}
 async function camera(){
  if(busy)return;reset();const id=generation.current;setBusy(true);setNotice('جاري تشغيل الكاميرا وتحميل التتبع...');
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('الكاميرا تحتاج اتصال HTTPS أو localhost.');
   const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
   if(!active.current||id!==generation.current){s.getTracks().forEach(t=>t.stop());return;}
   stream.current=s;const v=video.current;v.srcObject=s;await v.play();
   const d=await model('VIDEO');if(!active.current||id!==generation.current)return;
   size(v.videoWidth,v.videoHeight);setMode('camera');setNotice('وجّهي ظهر يدك نحو الكاميرا وافتحي أصابعك.');let last=-1,lastAt=-Infinity,lastCount=-1;
   const loop=now=>{if(!active.current||id!==generation.current)return;try{
    if(v.readyState>=2){if(now-lastAt>=65&&last!==v.currentTime){last=v.currentTime;lastAt=now;const r=d.detectForVideo(v,now);points.current=anchors(r.landmarks,canvas.current.width,canvas.current.height);if(points.current.length!==lastCount){lastCount=points.current.length;setCount(lastCount);}}
    paint(canvas.current,v,points.current,settings.current);}
    frame.current=requestAnimationFrame(loop);
   }catch(e){stop();setMode('idle');setNotice('تعذر تتبع اليد. جربي رفع صورة بدلاً من الكاميرا.');}};
   frame.current=requestAnimationFrame(loop);
  }catch(e){if(active.current&&id===generation.current){stop();setMode('idle');setNotice(e.name==='NotAllowedError'?'اسمحي باستخدام الكاميرا من إعدادات المتصفح.':(e.message?.includes('HTTPS')?e.message:'تعذر تشغيل الكاميرا أو تحميل نموذج التتبع. تحققي من الإنترنت وجربي الصورة.'));}}finally{if(active.current)setBusy(false);}
 }
 async function photo(e){
  const f=e.target.files?.[0];e.target.value='';if(!f||busy)return;if(!f.type.startsWith('image/')){setNotice('اختاري ملف صورة.');return;}
  reset();const id=generation.current;setBusy(true);setNotice('جاري تحديد الأصابع...');const url=URL.createObjectURL(f);
  try{const img=new Image();img.src=url;await img.decode();if(!active.current||id!==generation.current)return;
   size(img.naturalWidth,img.naturalHeight);const copy=document.createElement('canvas');copy.width=canvas.current.width;copy.height=canvas.current.height;copy.getContext('2d').drawImage(img,0,0,copy.width,copy.height);source.current=copy;setMode('photo');paint(canvas.current,copy,[],settings.current);
   const d=await model('IMAGE');if(!active.current||id!==generation.current)return;const r=d.detect(copy);points.current=anchors(r.landmarks,copy.width,copy.height);setCount(points.current.length);paint(canvas.current,copy,points.current,settings.current);setNotice(points.current.length?'اسحبي أي ظفر لتعديل مكانه إذا لزم.':'لم يتم التعرف على اليد. اختاري صورة واضحة لظهر اليد مع أصابع متباعدة.');
  }catch{if(active.current&&id===generation.current)setNotice('تعذر تحليل الصورة. تحققي من الاتصال أو جربي صورة JPG/PNG أخرى.');}finally{URL.revokeObjectURL(url);if(active.current)setBusy(false);}
 }
 function pos(e){const rect=canvas.current.getBoundingClientRect();return {x:(e.clientX-rect.left)*canvas.current.width/rect.width,y:(e.clientY-rect.top)*canvas.current.height/rect.height};}
 function startDrag(e){if(mode!=='photo'||busy)return;const p=pos(e);if(manual){if(!manualBase){setManualBase(p);setNotice('اضغطي الآن على طرف الظفر.');return;}const dx=p.x-manualBase.x,dy=p.y-manualBase.y,d=Math.hypot(dx,dy);if(d<4){setNotice('اختاري طرف الظفر بعيداً عن قاعدته قليلاً.');return;}const i=points.current.length;points.current=[...points.current,{id:i,finger:i,x:manualBase.x,y:manualBase.y,angle:Math.atan2(dy,dx)+Math.PI/2,width:d*.68,base:d}];setCount(i+1);setManualBase(null);paint(canvas.current,source.current,points.current,settings.current);if(i===4){setManual(false);setNotice('تم تحديد الأظافر. اسحبي أي ظفر لتعديل مكانه.');}else setNotice('اضغطي على قاعدة ظفر '+FINGERS[i+1]+' ثم طرفه.');return;}let best=null,dist=Infinity;for(const a of points.current){const o=settings.current.offsets[a.id]||{x:0,y:0};const d=Math.hypot(p.x-a.x-o.x,p.y-a.y-o.y);if(d<dist&&d<a.base*2){best=a;dist=d;}}if(best){drag.current={a:best,start:p,original:settings.current.offsets[best.id]||{x:0,y:0}};e.currentTarget.setPointerCapture(e.pointerId);}}
 function moveDrag(e){const d=drag.current;if(!d)return;const p=pos(e);setOffsets(o=>({...o,[d.a.id]:{x:d.original.x+p.x-d.start.x,y:d.original.y+p.y-d.start.y}}));}
 function startManual(){points.current=[];setOffsets({});setCount(0);setManualBase(null);setManual(true);paint(canvas.current,source.current,[],settings.current);setNotice('اضغطي على قاعدة ظفر الإبهام ثم طرفه، وكرري لباقي الأصابع.');}
 function save(){canvas.current?.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='enas-nails-design.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);},'image/png');}
 function choose(c){if(finger<0){setColor(c);setPerFinger({});}else setPerFinger(o=>({...o,[finger]:c}));}
 return <><header><div className="headerinner"><Link href="/" className="brand"><img className="brand-icon" src="/icon-192.png" alt="" width="46" height="46"/><div><strong>Enas Nails</strong><small>NAIL STUDIO</small></div></Link><Link className="secondary" href="/">بطاقة الولاء ←</Link></div></header><main className="nail-studio">
 <div className="studio-title"><span className="eyebrow">ENAS NAILS · VIRTUAL STUDIO</span><h1>جربي أظافرك <span>♡</span></h1><p>اختاري الشكل واللون وشوفي التصميم على إيدك قبل زيارتك للصالون.</p></div>
 <div className="studio-grid"><section className="studio-preview panel"><div className="studio-actions"><button disabled={busy||mode==='camera'} onClick={camera}>فتح الكاميرا</button><button disabled={busy} className="secondary" onClick={()=>file.current?.click()}>اختيار صورة</button></div>
 <input ref={file} type="file" accept="image/*" hidden onChange={photo}/><video ref={video} playsInline muted style={{position:'absolute',width:1,height:1,opacity:0,pointerEvents:'none'}}/>
 <div className={'studio-stage '+(mode==='idle'?'empty':'')}><canvas ref={canvas} style={{display:mode==='idle'?'none':'block',touchAction:mode==='photo'?'none':'auto'}} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}/>{mode==='idle'&&<div className="studio-empty"><span>♡</span><h3>مساحتك الخاصة للتجربة</h3><p>صوري ظهر يدك بإضاءة جيدة، أو افتحي الكاميرا لتجربة مباشرة.</p></div>}</div>
 <p role="status" className="studio-status">{notice||'الصور والفيديو تُعالَج على جهازك ولا تُرفع إلى الخادم.'}{mode==='camera'&&' · '+(count?'تم تحديد '+count+' أصابع':'ضعي يدك داخل الإطار')}</p>
 <div className="studio-actions">{mode!=='idle'&&<>{mode==='photo'&&<button className="secondary" disabled={busy} onClick={manual?()=>{setManual(false);setManualBase(null);setNotice('يمكنك الآن تعديل مواضع الأظافر المحددة.');}:startManual}>{manual?'إنهاء التحديد':'تحديد يدوي'}</button>}<button className="secondary" disabled={busy} onClick={reset}>إعادة البدء</button><button disabled={busy||!count} onClick={save}>حفظ التصميم</button></>}</div></section>
 <section className="panel studio-controls"><h3>صممي أظافرك</h3><label>الشكل</label><div className="studio-options">{SHAPES.map(([v,t])=><button type="button" key={v} aria-pressed={shape===v} className={'studio-option '+(shape===v?'selected':'')} onClick={()=>setShape(v)}><i className={'nail-sample '+v} style={{background:color}}/>{t}</button>)}</div>
 <label>اللون</label><div className="finger-select"><button className={finger===-1?'selected':''} onClick={()=>setFinger(-1)}>الكل</button>{FINGERS.map((f,i)=><button key={f} className={finger===i?'selected':''} onClick={()=>setFinger(i)}>{f}</button>)}</div>
 <div className="studio-colors">{COLORS.map(([name,c])=><button type="button" key={c} title={name} aria-label={name} aria-pressed={(finger<0?color:perFinger[finger]||color)===c} onClick={()=>choose(c)} style={{background:c}} className={(finger<0?color:perFinger[finger]||color)===c?'selected':''}/>)}<input type="color" aria-label="اختاري لون مخصص" value={finger<0?color:perFinger[finger]||color} onChange={e=>choose(e.target.value)}/></div>
 <label>التشطيب</label><div className="studio-options">{FINISH.map(([v,t])=><button key={v} className={'studio-option '+(finish===v?'selected':'')} onClick={()=>setFinish(v)}>{t}</button>)}</div>
 <label>طول الظفر<input type="range" min=".2" max="1.5" step=".05" value={length} onChange={e=>setLength(+e.target.value)}/></label><label>عرض الظفر<input type="range" min=".65" max="1.45" step=".05" value={width} onChange={e=>setWidth(+e.target.value)}/></label>
 <p>المعاينة تقريبية وقد تختلف عن النتيجة الحقيقية. للحصول على أفضل تطابق استخدمي صورة واضحة لظهر اليد.</p></section></div></main></>;
}
