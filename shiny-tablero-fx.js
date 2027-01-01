/* SHINY_TABLERO_FX_V2 · Shiny y Disco Definitivo; solo tablero, nunca tienda ni banco. */
(function(g){
 'use strict';
 if(g.ShinyTableroFX)return;
 const TAU=Math.PI*2, GOLDEN=2.39996323;
 const palette=['#82f5ff','#49d9fa','#fff0a0','#fffde8','#81f4ff','#ffe16f','#5edfff','#fff2a1','#f5ffff'];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const discoPalette=["#ffe35c","#fff39a","#ffcd38","#fff4b1","#ffe66b","#fffbe1"];
 function draw(ctx,x,y,w,h,seconds,seed=0,front=true,disco=false,alphaFactor=1){
  if(!(w>0&&h>0))return;
  const rx=Math.max(w*.5+7,h*.47),ry=h*.5+6,scale=clamp(h/88,.62,1.30),phase=seconds*TAU;
  ctx.save();
  for(let i=0;i<31;i++){
   const lat=Math.asin(1-2*(i+.5)/31),phi=i*GOLDEN+seconds*.60+seed;
   const c=Math.cos(lat),depth=c*Math.cos(phi),sx=c*Math.sin(phi),sy=Math.sin(lat);
   if((depth>=0)!==front)continue;
   const xx=x+rx*sx,yy=y+ry*sy+2*scale*Math.sin(phase*.48+i*1.7+seed);
   const twinkle=.55+.45*(.5+.5*Math.sin(phase*.92+i*2.7+seed))**1.8;
   const central=front&&Math.abs(sx)<.50&&Math.abs(sy)<.65;
   const alpha=twinkle*(front?.98:.84)*(central?.27:1)*.92*alphaFactor;
   const r=(i%7===0?6.0:i%5===0?4.7:i%3===0?3.4:2.45)*scale*(front?1:.86)*(.8+.35*twinkle);
   const colors=disco?discoPalette:palette;
   const color=colors[i%colors.length];
   ctx.save();ctx.translate(xx,yy);ctx.rotate(i%3===0?.34:0);ctx.globalAlpha=alpha;
   if(i%7===0||i%5===0){ctx.shadowColor=color;ctx.shadowBlur=4*scale;}
   ctx.fillStyle=color;ctx.beginPath();
   for(let j=0;j<8;j++){const v=j*Math.PI/4-Math.PI/2,rr=j%2?r*.23:r;ctx.lineTo(Math.cos(v)*rr,Math.sin(v)*rr);}
   ctx.closePath();ctx.fill();ctx.restore();
  }
  ctx.restore();
 }
 const active=new Map(),events=new Map(),boardIds=['playerBoard','enemigoBoard'];
 let raf=0,timer=0,observer=null,started=false,lastDraw=-Infinity;
 function hash(s){let h=0;for(const c of String(s||''))h=(Math.imul(h,31)+c.charCodeAt(0))|0;return ((h>>>0)%1000)/1000*TAU}
 function layer(z){const c=document.createElement('canvas');c.className='shiny-tablero-estrellas';c.setAttribute('aria-hidden','true');c.style.cssText='position:absolute;pointer-events:none;z-index:'+z+';transform:translate(-50%,-50%);margin:0;padding:0;border:0;display:block;max-width:none;max-height:none;';return c}
 function drop(cell,e){e.back.remove();e.front.remove();active.delete(cell)}
 function uid(u){if(!u)return null;if(u._spriteUid===undefined)u._spriteUid=(g._spriteUidCounter=(g._spriteUidCounter||0)+1);return String(u._spriteUid)}
 function cellKey(cell){return String(cell.dataset.spriteUid||'').split(':')[0]}
 function eventFor(u){const key=uid(u);if(key===null)return null;let ev=events.get(key);if(!ev){ev={};events.set(key,ev);}return ev}
 function isOnBoard(u){const key=uid(u);return boardIds.some(id=>Array.from(document.getElementById(id)?.children||[]).some(c=>cellKey(c)===key&&c.classList.contains('has-unit')))}
 function equipar(u){if(!u||!isOnBoard(u))return;const ev=eventFor(u);ev.equip=performance.now();scan()}
 function charge(u,anticipating=false){if(!u)return null;const ev=eventFor(u),now=performance.now();
  if(anticipating){if(ev.charge!==undefined&&now-ev.charge<620)return ev;ev.charge=now;ev.anticipated=true;}
  else{if(!ev.anticipated||now-ev.charge>440)ev.charge=now;ev.anticipated=false;}
  scan();return ev}
 function scan(){
  const found=new Set();
  for(const id of boardIds){
   const b=document.getElementById(id);if(!b)continue;
   for(const cell of b.children){
    if(!cell.classList.contains('board-cell')||!cell.classList.contains('has-unit'))continue;
    const sprite=cell.querySelector('img.unit-sprite');if(!sprite)continue;
    const shiny=sprite.dataset.spriteShiny==='1',disco=!!cell.querySelector('[data-objeto-nombre="Disco Definitivo"]');
    const event=events.get(cellKey(cell)),charging=event?.charge!==undefined&&performance.now()-event.charge<650;
    if(!shiny&&!disco&&!charging)continue;
    found.add(cell);let e=active.get(cell);
    const seed=hash(cell.dataset.spriteUid||sprite.dataset.spriteId||cell.dataset.indice);
    if(e&&e.sprite===sprite&&e.back.isConnected&&e.front.isConnected){e.seed=seed;e.shiny=shiny;e.disco=disco;e.event=event;continue;}
    if(e)drop(cell,e);
    const back=layer(1),front=layer(3);cell.prepend(back,front);
    active.set(cell,{sprite,back,front,seed,shiny,disco,event});
   }
  }
  for(const [cell,e] of active)if(!found.has(cell))drop(cell,e);
  if(active.size&&!raf&&!timer)raf=requestAnimationFrame(tick);
 }
 function geometry(cell,e){
  const img=e.sprite;
  if(!cell.isConnected||!img.isConnected||cell.classList.contains('drag-origen')||img.classList.contains('faint-fade-out')||img.classList.contains('recall-suck'))return null;
  if(document.body?.classList.contains('sin-particulas'))return null;
  const style=getComputedStyle(img);
  const proxy=img.__vfxVisualOffset;
  if(style.display==='none'||(style.visibility==='hidden'&&!proxy)||Number(style.opacity)<.13)return null;
  const r=img.getBoundingClientRect(),c=cell.getBoundingClientRect();
  if(!r.width||!r.height||!c.width||!c.height)return null;
  const nw=img.naturalWidth||r.width,nh=img.naturalHeight||r.height;
  const fit=Math.min(r.width/nw,r.height/nh),w=nw*fit,h=nh*fit;
  const sx=cell.offsetWidth/c.width,sy=cell.offsetHeight/c.height;
  if(!sx||!sy)return null;
  return {x:(r.left+r.width/2-c.left+(proxy?.x||0))*sx-cell.clientLeft,y:(r.bottom-h/2-c.top+(proxy?.y||0))*sy-cell.clientTop,w:w*sx,h:h*sy};
 }
 function star(ctx,x,y,r,color,a){if(a<=0||r<=0)return;ctx.save();ctx.translate(x,y);ctx.globalAlpha=a;ctx.fillStyle=color;ctx.beginPath();for(let j=0;j<8;j++){const v=j*Math.PI/4-Math.PI/2,rr=j%2?r*.24:r;ctx.lineTo(Math.cos(v)*rr,Math.sin(v)*rr)}ctx.closePath();ctx.fill();ctx.restore()}
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function equipFX(ctx,x,y,w,h,t,front){
  const ringA=smooth(t/.12)*(1-smooth((t-.87)/.22)),progress=smooth((t-.11)/.78);
  if(ringA<=0)return;
  const r=Math.max(w*.53,h*.49)+4,ry=r*.31,base=y+h*.49,top=base-(h+8)*progress,theta=t*4.8;
  ctx.save();ctx.lineCap='round';
  for(let i=0;i<3;i++){
   const a=theta+i*TAU/3+.15,b=a+TAU/3-.30;
   for(let j=0;j<32;j++){
    const a0=a+(b-a)*j/32,a1=a+(b-a)*(j+1)/32;
    if((Math.sin((a0+a1)*.5)>0)!==front)continue;
    const x0=x+r*Math.cos(a0),x1=x+r*Math.cos(a1),y0=base+ry*Math.sin(a0),y1=base+ry*Math.sin(a1);
    if(progress>0){
     const g=ctx.createLinearGradient(0,top,0,base+ry);g.addColorStop(0,'rgba(255,244,153,0)');g.addColorStop(.24,'rgba(255,232,92,.42)');g.addColorStop(1,'rgba(255,213,50,.05)');
     ctx.globalAlpha=ringA*smooth((t-.11)/.15);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.lineTo(x1,top+ry*Math.sin(a1));ctx.lineTo(x0,top+ry*Math.sin(a0));ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=ringA;ctx.strokeStyle='#ffdf55';ctx.shadowColor='#ffd441';ctx.shadowBlur=6;ctx.lineWidth=3.3;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.shadowBlur=0;
   }
  }
  ctx.restore();
 }
 function chargeFX(ctx,x,y,w,h,t,front){
  const q=clamp(t/.60,0,1),strength=Math.sin(Math.PI*q)**.68;if(strength<=0)return;
  const rx=Math.max(w*.64,h*.62),ry=h*.64;
  if(!front){const glow=ctx.createRadialGradient(x,y,0,x,y,Math.max(rx,ry));glow.addColorStop(0,'rgba(220,245,255,.21)');glow.addColorStop(1,'rgba(150,225,255,0)');ctx.save();ctx.globalAlpha=strength;ctx.fillStyle=glow;ctx.fillRect(x-rx,y-ry,rx*2,ry*2);ctx.restore();}
  for(let i=0;i<12;i++){
   const a=i*TAU/12+t*2.7;if((Math.sin(a)>0)!==front)continue;
   const sx=x+Math.cos(a)*rx*(.78+.22*q),sy=y+Math.sin(a)*ry*(.78+.22*q);
   star(ctx,sx,sy,(i%3===0?6:3.3)*strength,i%3===0?'#ffffff':'#a9ecff',strength);
   if(i%3===0){ctx.save();ctx.globalAlpha=strength*.65;ctx.strokeStyle='#e2f8ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x+Math.cos(a)*rx*1.15,y+Math.sin(a)*ry*1.15);ctx.stroke();ctx.restore();}
  }
 }
 function render(e,p,seconds){
  for(const [canvas,front] of [[e.back,false],[e.front,true]]){
   if(!p){canvas.style.visibility='hidden';continue;}
   canvas.style.visibility='visible';
   const width=Math.ceil(Math.max(p.w+66,p.h+62)),height=Math.ceil(p.h+62);
   const dpr=clamp(g.devicePixelRatio||1,1,1.5),cw=Math.round(width*dpr),ch=Math.round(height*dpr);
   canvas.style.left=p.x+'px';canvas.style.top=p.y+'px';canvas.style.width=width+'px';canvas.style.height=height+'px';
   if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
   const cx=canvas.getContext('2d');if(!cx)continue;
   cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,width,height);
   const now=seconds*1000,age=e.event?.equip===undefined?Infinity:(now-e.event.equip)/1000;
   const chargeAge=e.event?.charge===undefined?Infinity:(now-e.event.charge)/1000;
   if(e.disco&&age>=0&&age<1.15)equipFX(cx,width/2,height/2,p.w,p.h,age,front);
   // Un solo conjunto cuando coinciden ambos efectos: colores shiny conservados.
   if(e.shiny||e.disco){const a=e.shiny?1:smooth((age-.96)/.25);draw(cx,width/2,height/2,p.w,p.h,seconds,e.seed,front,e.disco&&!e.shiny,a);}
   if(chargeAge>=0&&chargeAge<.60)chargeFX(cx,width/2,height/2,p.w,p.h,chargeAge,front);
  }
 }
 function tick(now){
  raf=0;if(!active.size)return;
  if(now-lastDraw<31){raf=requestAnimationFrame(tick);return}
  lastDraw=now;
  const jobs=[];
  for(const [cell,e] of active){if(!cell.isConnected||!e.sprite.isConnected||(!e.shiny&&!e.disco&&now-(e.event?.charge??-Infinity)>650)){drop(cell,e);continue}jobs.push([e,geometry(cell,e)]);}
  for(const [key,ev] of events)if(now-(ev.equip??-Infinity)>2500&&now-(ev.charge??-Infinity)>2500)events.delete(key);
  let visible=false;for(const [e,p] of jobs){render(e,p,now/1000);visible=visible||!!p;}
  if(active.size){if(visible)raf=requestAnimationFrame(tick);else timer=setTimeout(()=>{timer=0;if(active.size&&!raf)raf=requestAnimationFrame(tick)},250);}
 }
 function init(){
  if(started||!boardIds.some(id=>document.getElementById(id)))return;started=true;
  observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>!(n.nodeType===1&&n.classList.contains('shiny-tablero-estrellas')))))scan()});
  for(const id of boardIds){const b=document.getElementById(id);if(b)observer.observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:['data-sprite-shiny','data-objeto-nombre','data-sprite-uid']})}
  scan();
  installUltis();
 }
 let card=null,cardTimer=0;
 function showCard(u,movement){
  if(!u?.pokemon||document.body?.classList.contains('sin-particulas'))return;
  const key=uid(u),cells=boardIds.flatMap(id=>Array.from(document.getElementById(id)?.children||[])),cell=cells.find(c=>cellKey(c)===key);
  if(!cell)return;
  const boards=boardIds.map(id=>document.getElementById(id)?.getBoundingClientRect()).filter(r=>r?.width>0);
  if(!boards.length)return;
  const left=Math.min(...boards.map(r=>r.left)),right=Math.max(...boards.map(r=>r.right)),top=Math.min(...boards.map(r=>r.top));
  const spaceLeft=left,spaceRight=innerWidth-right,side=spaceRight>=spaceLeft?'right':'left',room=Math.max(spaceRight,spaceLeft);
  if(card)card.remove();clearTimeout(cardTimer);
  const c=document.createElement('div');card=c;c.setAttribute('aria-hidden','true');
  c.style.cssText='position:fixed;pointer-events:none;z-index:99980;display:flex;align-items:center;gap:7px;box-sizing:border-box;padding:8px 10px;background:linear-gradient(125deg,#142c48ef,#152038ed);border:1px solid #e8c962;border-radius:10px;box-shadow:0 3px 14px #0007;color:#fff4c4;font:700 12px system-ui;transition:opacity .22s,transform .22s;opacity:0;transform:translateY(7px)';
  const width=Math.min(166,Math.max(112,room-16));c.style.width=width+'px';
  if(room>=125){c.style.left=(side==='right'?right+8:left-width-8)+'px';c.style.top=Math.min(innerHeight-74,Math.max(70,top+12))+'px';}
  else {c.style.left=Math.max(8,innerWidth-width-8)+'px';c.style.top='12px';}
  const img=document.createElement('img'),src=cell.querySelector('img.unit-sprite')?.src;if(src){img.src=src;img.alt='';img.style.cssText='width:43px;height:43px;object-fit:contain;image-rendering:pixelated;flex-shrink:0';c.append(img);}
  const lines=document.createElement('div'),label=document.createElement('div'),move=document.createElement('div');label.textContent=u.pokemon.nombre;move.textContent=movement||'Definitiva';move.style.cssText='font-size:11px;color:#c9e8ff;margin-top:3px;overflow-wrap:anywhere;';lines.append(label,move);c.append(lines);
  (document.fullscreenElement||document.webkitFullscreenElement||document.body).append(c);
  requestAnimationFrame(()=>{if(c.isConnected){c.style.opacity='1';c.style.transform='translateY(0)'}});
  cardTimer=setTimeout(()=>{c.style.opacity='0';c.style.transform='translateY(-5px)';setTimeout(()=>{c.remove();if(card===c)card=null},240)},1150);
 }
 function installUltis(){
  for(const entry of Object.values(g.ULTIS_REGISTRO||{})){
   if(typeof entry?.ejecutar!=='function'||entry.ejecutar.__discoFX)continue;
   const original=entry.ejecutar;
   const wrapped=function(...args){
    const u=args[0];let ev=null;
    try{ev=charge(u)}catch(e){}
    let result;try{result=original.apply(this,args)}catch(e){if(ev)delete ev.charge;throw e}
    if(result===false){if(ev)delete ev.charge;}
    else try{showCard(u,g.ULTIS_POKEMON?.[u?.pokemon?.nombre]?.nombre||entry.nombre)}catch(e){}
    return result;
   };
   wrapped.__discoFX=true;entry.ejecutar=wrapped;
  }
 }
 g.DiscoDefinitivoFX={equipar,anticipar:u=>charge(u,true),instalar:installUltis};
 g.ShinyTableroFX={dibujar:draw,iniciar:init};
 if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()}
})(window);
