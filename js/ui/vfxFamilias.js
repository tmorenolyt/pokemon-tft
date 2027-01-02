// Efectos procedurales de las previas aprobadas. Solo presentación: el motor conserva daño, selección y estados.
(function(){
'use strict';
const PI=Math.PI,TAU=PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-clamp(t),3),out=ease,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const blue={dark:'#335c74',deep:'#3e8397',mid:'#78c7d7',light:'#d7f5f8',white:'#f2ffff',aqua:'#5dbcbf'};
const rect=el=>el.r;
const earth=['#70594a','#a58a69','#d2ba92','#f2d4a0'];
const renderers={};
let ctx,canvas,raf=0,active=[];
const pecesTragamisil=new Map();
const rutaPezTragamisil='assets/vfx/tragamisil-pescado.gif';
let precargaPezTragamisil=null;
function prepararPezTragamisil(){
 if(!precargaPezTragamisil&&typeof Image!=='undefined'){
  precargaPezTragamisil=new Image();precargaPezTragamisil.src=rutaPezTragamisil;
 }
}
function limpiarPecesTragamisil(todos=false){
 for(const [j,img] of pecesTragamisil)if(todos||!active.includes(j)){img.remove();pecesTragamisil.delete(j);}
}
function mostrarPezTragamisil(j,pos,dir,ancho,escala=1,tilt=0){
 let img=pecesTragamisil.get(j);
 if(!pos){if(img)img.style.display='none';return;}
 if(!img||!img.isConnected){
  img=document.createElement('img');img.src=rutaPezTragamisil;img.alt='';img.setAttribute('aria-hidden','true');
  img.style.cssText='position:fixed;pointer-events:none;z-index:99989;image-rendering:pixelated;height:auto;max-width:none;max-height:none;object-fit:contain;filter:drop-shadow(0 1px 2px #09252e90)';
  (canvas?.parentNode||document.fullscreenElement||document.webkitFullscreenElement||document.body).appendChild(img);
  pecesTragamisil.set(j,img);
 }
 img.style.display='block';img.style.left=pos.x+'px';img.style.top=pos.y+'px';img.style.width=ancho+'px';
 img.style.transform='translate(-50%,-50%) rotate('+tilt+'rad) scale('+dir*escala+','+escala+')';
}
function tileRing(r,s,age,color){if(age<0||age>440)return;const q=age/440;ctx.save();ctx.globalAlpha=(1-q)*.8;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,s*.02);ctx.beginPath();ctx.ellipse(r.cx,r.cy+s*.30,s*(.12+ease(q)*.24),s*(.04+ease(q)*.09),0,0,TAU);ctx.stroke();ctx.restore();}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function ribbon(points,width,fill,alpha=1,outline=null){
 const sides=[[],[]];for(let i=0;i<points.length;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  const r=width*(.1+.9*Math.pow(Math.sin(PI*i/(points.length-1)),.63));
  sides[0].push([p[0]-dy/l*r,p[1]+dx/l*r]);sides[1].push([p[0]+dy/l*r,p[1]-dx/l*r]);
 }
 poly(sides[0].concat(sides[1].reverse()),fill,outline,outline?width*.28:0,alpha);
}
function star(x,y,r,color,alpha=1){
 if(r<=0)return;
 poly([[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],[x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]],color,null,1,alpha);
}
function shard(x,y,size,angle,color,alpha){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);poly([[-size*.7,-size*.22],[size*.75,-size*.28],[size*.15,size*.53],[-size*.55,size*.35]],color,null,1,alpha);ctx.restore();
}
function pathPoint(a,b,t,arc=0){return{x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)-Math.sin(PI*t)*arc}}
function arcAngle(a,b,t,arc=0){const p=pathPoint(a,b,clamp(t-.02),arc),q=pathPoint(a,b,clamp(t+.02),arc);return Math.atan2(q.y-p.y,q.x-p.x)}
function slash(x,y,angle,s,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 // Crescent: broad clean pale edge, thin trailing tips, no oversized glow.
 ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.moveTo(-14*s,-16*s);ctx.bezierCurveTo(10*s,-19*s,22*s,-7*s,16*s,5*s);ctx.bezierCurveTo(9*s,17*s,-10*s,17*s,-17*s,13*s);ctx.bezierCurveTo(2*s,11*s,10*s,3*s,7*s,-4*s);ctx.bezierCurveTo(4*s,-11*s,-7*s,-14*s,-14*s,-16*s);ctx.closePath();ctx.fillStyle=blue.mid;ctx.fill();ctx.strokeStyle=blue.dark;ctx.lineWidth=1.35*s;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-9*s,-15*s);ctx.bezierCurveTo(10*s,-14*s,18*s,-6*s,13*s,5*s);ctx.bezierCurveTo(7*s,14*s,-2*s,15*s,-11*s,14*s);ctx.bezierCurveTo(7*s,8*s,13*s,-1*s,6*s,-8*s);ctx.closePath();ctx.fillStyle=blue.white;ctx.fill();
 ctx.restore();
}
function windMissile(a,b,u,s,strong=false,arc=0){
 const q=pathPoint(a,b,u,arc),ang=arcAngle(a,b,u,arc);
 ctx.save();ctx.translate(q.x,q.y);ctx.rotate(ang);
 const w=strong?15:9,h=strong?8:5;
 for(let j=0;j<3;j++){
   const off=j===0?0:j===1?-5:5,pts=[];
   for(let i=0;i<=14;i++){const f=i/14;pts.push([(-w*2.9+w*3*f)*s,(off+Math.sin(f*PI*2.2+u*TAU)*(3+2*j))*s*(1-f*.65)]);}
   ribbon(pts,(strong?2.1:1.15)*s,j===0?blue.light:j===1?blue.mid:blue.aqua,.82);
 }
 ellipse(0,0,w*s,h*s,strong?'#60bfcf':'#a0d4df',blue.dark,1.2*s,1);
 ellipse(2*s,-1.7*s,w*.56*s,h*.48*s,strong?'#b7f4ed':blue.white,null,1,.95);
 // The twisted rings run around the same body, like a dense water/air bolt.
 for(let i=0;i<(strong?3:2);i++)ellipse((-w*.58+i*w*.62)*s,0,(3+1.5*Math.sin(u*TAU+i))*s,h*.96*s,null,i%2?blue.light:blue.deep,1.8*s,.75,.30+Math.sin(u*TAU+i)*.3);
 for(let i=0;i<4;i++){const f=(u*3+i*.31)%1;shard((-w*1.2-f*w*1.6)*s,(i%2?-1:1)*(h+5*f)*s,2.6*s,f*TAU,blue.light,.8*(1-f));}
 ctx.restore();
}
function hit(x,y,t,k,kind='wind'){
 if(t<0||t>360)return;const u=t/360,f=out(u),alpha=1-u,r=(kind==='water'?23:19)*k;
 ellipse(x,y,r*(.2+.8*f),r*(.2+.8*f)*.63,null,blue.light,1.6*k,alpha*.8);
 if(u<.28)star(x,y,13*k*(1-u*2),blue.white,alpha);
 for(let i=0;i<(kind==='water'?12:8);i++){
  const a=i*2.39996,rr=r*f*(.65+(i%3)*.17);
  shard(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.68-9*k*f,2.8*k*(1-u*.4),a+u*3,i%3===0?blue.white:blue.mid,alpha);
 }
}
function slashHit(x,y,t,k){
 if(t<0||t>260)return;
 const q=t/260,v=1-q,r=21*k*(.75+.25*out(q));
 ctx.save();ctx.translate(x,y);ctx.rotate(-.8+q*.5);
 ribbon([[-r,-6*k],[-r*.55,-4*k],[0,0],[r*.55,4*k],[r,6*k]],3*k*v,blue.mid,v,blue.dark);
 ribbon([[-r*.85,-5*k],[-r*.45,-3*k],[0,0],[r*.55,4*k],[r*.87,5*k]],1.3*k*v,blue.white,v);
 ctx.restore();hit(x,y,t,k*.63);
}
function tornado(x,ground,t,k){
 if(t<0||t>950)return;
 const q=clamp(t/950),amp=smooth(t/145)*(1-smooth((t-800)/150));
 const h=(69+4*Math.sin(t*.015))*k*amp,r=34*k*(.3+.7*amp);
 ellipse(x,ground,r*.64,7*k,null,blue.mid,1.7*k,amp*.72);
 ellipse(x,ground,r*.8,10*k,'#173b4b',null,1,amp*.13);
 // Layered tapered helix: increasingly broad turns toward the top.
 for(let j=0;j<6;j++){
   const z0=j/6*.86,pts=[];
   for(let i=0;i<=24;i++){
      const n=i/24,z=z0+n*.135,a=t*.014+j*.92+n*TAU*.71;
      const rx=r*(.19+.81*Math.pow(z,.78));
      pts.push([x+Math.cos(a)*rx,ground-z*h+Math.sin(a)*rx*.23]);
   }
   const w=(2.0+2.7*j/5)*k;
   ribbon(pts,w,blue.deep,amp*.83,blue.dark);ribbon(pts,w*.62,j%2?blue.mid:blue.light,amp*.88);
   // A narrow interior highlight makes each moving turn legible.
   line(pts.slice(4,17),blue.white,Math.max(.7,k*.85),amp*.69);
 }
 for(let i=0;i<18;i++){
  const p=(i/18+t*.0015)%1,a=i*2.39996+t*.018,rx=r*(.25+.8*p);
  const px=x+Math.cos(a)*rx,py=ground-p*h+Math.sin(a)*rx*.2;
  shard(px,py,(2+i%3)*k,a+PI/2,i%3===0?blue.white:blue.mid,amp*.78);
 }
}
function charge(o,t,k,duration=210){
 if(t<0||t>duration)return;
 const u=t/duration,a=Math.sin(PI*u);
 for(let i=0;i<5;i++){
  const ang=i*TAU/5+t*.027,r=(13-7*u)*k;
  ellipse(o.x+Math.cos(ang)*r,o.y+Math.sin(ang)*r*.67,3*k,1.4*k,blue.light,null,1,a*.82,ang+PI/2);
 }
 ellipse(o.x,o.y,Math.max(1,8*k*a),Math.max(1,6*k*a),null,blue.mid,1.4*k,a);
}
function ultimateAura(a,t,k){
 if(t<0||t>4000)return;
 const alpha=smooth(t/230)*(1-smooth((t-3730)/270)),r=(31+2*Math.sin(t*.012))*k;
 const x=a.cx,y=a.y+a.h*.87;
 ellipse(x,y,r,8.5*k,null,blue.deep,3*k,alpha*.74);
 ellipse(x,y,r*.92,7.3*k,null,blue.light,1.3*k,alpha*.88);
 for(let i=0;i<3;i++){
    const pts=[];
    for(let j=0;j<=16;j++){const f=j/16,ang=t*.004+i*TAU/3+f*PI*.58;pts.push([x+Math.cos(ang)*r,y+Math.sin(ang)*9*k]);}
    ribbon(pts,1.9*k,blue.white,alpha*.73);
 }
 // Short activation arcs rise around the sprite rather than covering its face.
 if(t<480){
  const u=t/480,op=Math.sin(PI*u)*.85;
  for(let i=0;i<2;i++){
   const pts=[];for(let j=0;j<=25;j++){let v=j/25,p=i*PI+v*PI*1.25+u*TAU;pts.push([x+Math.cos(p)*r*(.6+.4*v),y-v*a.h*.65*u+Math.sin(p)*8*k]);}
   ribbon(pts,2.5*k,blue.mid,op);
  }
 }
 for(let i=0;i<5;i++){const f=(t*.0007+i*.23)%1,ang=i*2.4+t*.003;shard(x+Math.cos(ang)*r*.87,y-12*k*f+Math.sin(ang)*4*k,2.2*k,ang,blue.light,alpha*(1-f)*.7);}
}

function estelaPezTragamisil(from,to,p,arc,age,alpha=1,factor=1,tailDistance=24){
 const distance=Math.hypot(to.x-from.x,to.y-from.y)||1;
 const end=clamp(p-tailDistance*factor/distance),start=Math.max(0,end-.83);
 if(end<=start+.005||alpha<=0)return;
 const pts=[],ripple=[];
 for(let i=0;i<=30;i++){
  const f=i/30,u=mix(start,end,f),q=pathPoint(from,to,u,arc),theta=arcAngle(from,to,u,arc);
  const wobble=Math.sin(f*11+age*.042)*1.5*factor*Math.sin(PI*f);
  pts.push([q.x+Math.sin(theta)*wobble,q.y-Math.cos(theta)*wobble]);
  ripple.push([q.x-Math.sin(theta)*(wobble+1.4*factor),q.y+Math.cos(theta)*(wobble+1.4*factor)]);
 }
 // Estela larga y acuática: velo azulado, corriente central y destellos pequeños.
 ribbon(pts,13*factor,'#348bd9',.23*alpha);
 ribbon(pts,7.5*factor,'#57bce8',.52*alpha);
 ribbon(ripple,3.8*factor,'#a8e9ff',.71*alpha);
 ribbon(pts,1.5*factor,'#e4faff',.80*alpha);
 for(let i=0;i<8;i++){
  const f=(i*.137+age*.005)%1,u=mix(start,end,f),q=pathPoint(from,to,u,arc),th=arcAngle(from,to,u,arc);
  const side=i%2?-1:1,offset=side*(3+(i%3)*2)*factor*Math.sin(PI*f);
  ellipse(q.x-Math.sin(th)*offset,q.y+Math.cos(th)*offset,2.1*factor,1.1*factor,i%3===0?'#f0fcff':'#83d8f6',null,1,alpha*.65*Math.sin(PI*f),th);
 }
}
function origenPezTragamisil(a,b){
 const s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
 const r=a.el?.querySelector?.('.unit-sprite')?.getBoundingClientRect?.();
 if(r?.width>0&&r?.height>0)return {x:r.left+r.width*(dir>0?.69:.31),y:r.top+r.height*.30};
 return {x:a.cx+dir*s*.112,y:a.cy-s*.112};
}
// TRAGAMISIL_RECTO_V1: trayectoria lineal, tanto lanzamiento como rebote.
function renderPezTragamisil(j,t,a,b,s,k){
 const factor=s/116,primera=255,segunda=210;
 const soloRebote=j.id==='tragamisil-rebote';
 const inicio=j.pescadoOrigen||(j.pescadoOrigen=soloRebote?{x:a.cx,y:a.cy}:origenPezTragamisil(a,b));
 const puntoActual={x:b.cx,y:b.cy};
 if(t>=(soloRebote?segunda:primera)&&!j.pescadoImpacto)j.pescadoImpacto=puntoActual;
 const impacto=j.pescadoImpacto||puntoActual;
 const rb=j.pescadoRebote?(unitRect(j.pescadoRebote)||j.pescadoReboteRect):null;
 if(rb&&t>=primera+segunda&&!j.pescadoImpacto2)j.pescadoImpacto2={x:rb.cx,y:rb.cy};
 const destino2=j.pescadoImpacto2||(rb?{x:rb.cx,y:rb.cy}:null);
 let viaje=null;
 if(soloRebote){
  if(t<segunda)viaje={from:inicio,to:impacto,p:t/segunda,arc:0};
  else estelaPezTragamisil(inicio,impacto,1,0,t,.66*(1-clamp((t-segunda)/120)),factor,0);
  hit(impacto.x,impacto.y,t-segunda,k*.74,'water');
 }else{
  if(t<primera)viaje={from:inicio,to:impacto,p:t/primera,arc:0,emerge:true};
  else if(destino2&&t<primera+segunda){viaje={from:impacto,to:destino2,p:(t-primera)/segunda,arc:0};estelaPezTragamisil(inicio,impacto,1,0,t,.55*(1-clamp((t-primera)/120)),factor,0);}
  else{
   const fin=primera+(destino2?segunda:0);
   estelaPezTragamisil(destino2?impacto:inicio,destino2||impacto,1,0,t,.66*(1-clamp((t-fin)/120)),factor,0);
  }
  hit(impacto.x,impacto.y,t-primera,k*.74,'water');
  if(destino2)hit(destino2.x,destino2.y,t-primera-segunda,k*.74,'water');
  if(t<105){
   const q=t/105,fade=1-q,th=Math.atan2(impacto.y-inicio.y,impacto.x-inicio.x);
   for(let i=0;i<5;i++){
    const angle=th+(i-2)*.28,x=inicio.x+Math.cos(angle)*(7+25*q)*factor,y=inicio.y+Math.sin(angle)*(7+25*q)*factor;
    ellipse(x,y,(2.4*(1-q)+.9)*factor,(1.5*(1-q)+.6)*factor,'#b5ebff',null,1,fade*.9,angle);
   }
  }
 }
 if(viaje){
  estelaPezTragamisil(viaje.from,viaje.to,viaje.p,viaje.arc,t,1,factor);
  const pos=pathPoint(viaje.from,viaje.to,viaje.p,viaje.arc),dir=Math.sign(viaje.to.x-viaje.from.x)||1;
  const angle=Math.atan2(viaje.to.y-viaje.from.y,viaje.to.x-viaje.from.x);
  const tilt=angle-(dir<0?(angle<0?-Math.PI:Math.PI):0);
  mostrarPezTragamisil(j,pos,dir,s*.484,viaje.emerge?mix(.55,1,smooth(viaje.p*7)):1,tilt);
 }else mostrarPezTragamisil(j,null);
}
renderers['cramorant']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const k=s/72,origin={x:a.cx+dir*s*.22,y:a.cy-s*.04},dst={x:b.cx,y:b.cy}; 
if(m==='tragamisil'){prepararPezTragamisil();ultimateAura(a,t,k);}
else if(m==='tragamisil-proyectil'||m==='tragamisil-rebote'){renderPezTragamisil(j,t,a,b,s,k);}
else if(m==='vendaval'){charge(origin,t,k,230);if(t>=170&&t<420)windMissile(origin,dst,smooth((t-170)/250),k*.95,false,6*k);if(t>=420){for(const r of bs.length?bs:[b]){const kr=Math.max(18,Math.min(r.w,r.h))/72;tornado(r.cx,r.y+r.h*.81,t-420,kr);hit(r.cx,r.cy,t-420,kr,'wind');}}}
else {charge(origin,t,k*.66,160);for(let i=0;i<5;i++){const age=t-95-i*180,q=clamp(age/300),arc=(i%2?8:-5)*k;if(age>=0&&age<300){const p=pathPoint(origin,dst,q,arc),ang=arcAngle(origin,dst,q,arc);const pts=[];for(let j=0;j<=10;j++){const v=clamp(q-(1-j/10)*.22),xy=pathPoint(origin,dst,v,arc);pts.push([xy.x,xy.y+(i%2?1:-1)*Math.sin(j/10*PI)*4*k]);}ribbon(pts,2.2*k,blue.mid,.64);line(pts,blue.white,.9*k,.73);slash(p.x,p.y,ang,k*(.72+.05*(i%3)),1);}if(age>=300)slashHit(b.cx,b.cy,age-300,k);}}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function rock(x,y,s,angle=0,alpha=1,sharp=false){
 if(s<.1||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const pts=sharp?[[-.63,.32],[-.44,-.05],[.16,-1.03],[.63,-.25],[.52,.40],[0,.58]]:[[-.73,-.1],[-.27,-.67],[.42,-.49],[.72,-.06],[.35,.61],[-.3,.46]];
 const P=pts.map(([a,b])=>[a*s,b*s]);poly(P,earth[1],'#483c32',Math.max(.7,s*.085),alpha);
 poly([P[0],P[1],P[2],[.02*s,-.08*s]],earth[2],null,1,alpha);
 poly([P[2],P[3],P[4],[.02*s,-.08*s]],earth[0],null,1,alpha);
 poly([P[0],[.02*s,-.08*s],P[4],P[5]],'#89745a',null,1,alpha);
 line([P[1],P[2]],earth[3],Math.max(.7,s*.09),alpha*.85);ctx.restore();
}
function dust(x,y,s,p,count=8,gold=false){
 if(p<=0||p>=1)return;for(let i=0;i<count;i++){
 const a=i*TAU/count+noise(i+9)*.35,r=s*(.10+ease(p)*(.48+noise(i)*.45)),z=s*(.025+noise(i+44)*.035)*(1-p);
 const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.58-p*s*.10;
 rock(xx,yy,z,a+p*2,(1-p)*.85,false);
 if(gold)ellipse(xx,yy,z*.48,z*.48,'#ffe7ac',null,0,(1-p)*.7);
 }
}
function ring(x,y,r,alpha,stroke='#e8ca85',width=2){ellipse(x,y,r,r*.44,null,stroke,width,alpha);}
function flash(x,y,s,p,color='#fff0c4'){
 if(p<0||p>=1)return;const fade=1-p;
 for(let i=0;i<6;i++){const a=i*TAU/6+.3,d=s*(.07+p*.22),l=s*.12*fade;line([[x+Math.cos(a)*d,y+Math.sin(a)*d],[x+Math.cos(a)*(d+l),y+Math.sin(a)*(d+l)]],color,Math.max(1,s*.026),fade);}
 ellipse(x,y,s*.11*fade,s*.11*fade,color,null,0,fade*.33);
}
function slash(x,y,s,p,dir,angle){
 if(p<0||p>=1)return;const alpha=Math.sin(PI*clamp(p*1.35))*(p>.75?(1-p)/.25:1);
 const length=s*(.36+ease(p)*.28),w=s*(.105-.045*p);
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(angle);
 const coords=[[-length,-w*.16],[-length*.4,-w*.75],[length*.70,-w*.52],[length,0],[length*.1,w*.52],[-length*.52,w*.36]];
 poly(coords,'#78b45d','#355039',Math.max(.6,s*.014),alpha);
 poly([[-length,-w*.16],[-length*.4,-w*.45],[length,0],[length*.1,w*.23]],'#e4f2b1',null,1,alpha);
 line([[-length*.9,-w*1.1],[length*.53,-w*1.1]],'#9bcf6b',Math.max(.8,s*.014),alpha*.38);
 ctx.restore();
}
function shield(a,s,t,alpha,permanent=false){
 const r=s*(.42+.02*Math.sin(t*.009));const y=a.cy+s*.18;
 ring(a.cx,y,r,alpha*.8,permanent?'#ffdc87':'#d7c893',Math.max(1,s*.023));
 ring(a.cx,y,r*.84,alpha*.27,'#fff0c2',Math.max(.7,s*.012));
 for(const side of [-1,1]){
 const x=a.cx+r*.82*side,cy=a.cy+s*.01;
 const pts=[[x-side*s*.05,cy-s*.22],[x+side*s*.10,cy-s*.14],[x+side*s*.11,cy+s*.07],[x,cy+s*.19],[x-side*s*.10,cy+s*.06],[x-side*s*.11,cy-s*.12]];
 poly(pts,'#c6a56733','#f4d18c',Math.max(1,s*.018),alpha*(permanent?.44:.62));
 }
}

renderers['dwebble']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const size=j.name==='Dwebble'?.86:1.04,foot=a.cy+s*.28;
if(m==='trampa-rocas'){const fade=Math.min(1,Math.max(0,(3000-t)/260));ring(a.cx,foot,s*(.32+.49*ease(t/360)),.78*(1-clamp(t/600)),'#f2d4a0',s*.025);area.forEach((r,jj)=>{const f=smooth((t-45*(jj%3))/230)*fade;if(f<=0)return;for(let i=0;i<3;i++){const x=r.cx+[-.33,.32,.03][i]*r.w,y=r.cy+[.26,.24,.43][i]*r.h,k=r.w*(.14+.047*noise(jj*5+i))*size;ellipse(x,y,k*.63,k*.26,'#211d1888',null,0,f);rock(x,y-k*.16*f,k*f,[-.28,.25,.02][i],fade,true);if(t<440)dust(x,y,k*1.8,clamp((t-jj*15)/440),4);}});for(const q of bs)flash(q.cx,q.cy,s*.72,t/300);}
else if(m==='tijera-x'){if(t<5000&&!window.EscudosEsfera)shield(a,s,t,.82);for(let i=0;i<3;i++){const age=t-i*250;if(age>=0&&age<240){let p=age/240;slash(b.cx,b.cy,s*.77*size,p,dir,i%2?.69:-.69);slash(b.cx,b.cy,s*.77*size,(age-35)/205,dir,i%2?-.69:.69);flash(b.cx,b.cy,s*.55,(age-25)/190,'#e4f5c2');motion(j,dir*Math.sin(PI*p)*s*.16,0);}}}
else {if(!window.EscudosEsfera)shield(a,s,t,.85,true);const p=clamp(t/1050),fade=1-smooth((t-850)/350),radius=s*(.24+.32*ease(p))*size;if(t<1200){for(let i=0;i<3;i++){const q=(t-i*110)/700;if(q>0&&q<1)ring(a.cx,foot,s*(.21+ease(q)*.8)*size,(1-q)*.67,'#e8c78b',s*.027*(1-q));}for(let i=0;i<10;i++){let ang=i*TAU/10+t*.009,z=Math.sin(ang);rock(a.cx+Math.cos(ang)*radius,foot-s*.23+z*radius*.68,s*(.10+noise(i+7)*.07)*size*(1+z*.10),ang+.5,fade*(z>0?1:.64));}dust(a.cx,foot,s*.83,t/1100,12,true);}bs.forEach((r,i)=>{const age=t-i*100;flash(r.cx,r.cy,s*.73,(age-160)/340);dust(r.cx,r.cy,s*.75,(age-160)/360,6);});}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#ffdfaa',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.27:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function slash(x,y,s,p,dir,angle){
 if(p<=0||p>=1)return;const alpha=Math.sin(PI*p),length=s*(.25+.42*ease(p)),w=s*(.11-.05*p);
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(angle);
 // A broad tapered sweep, two warm motion trails and a narrow luminous edge.
 const pts=[[-length,-w*.22],[-length*.36,-w*.9],[length*.5,-w*.65],[length,w*.07],[length*.06,w*.64],[-length*.54,w*.44]];
 poly(pts,'#c45e44','#773d34',Math.max(1,s*.017),alpha);
 poly([[-length,-w*.22],[-length*.36,-w*.55],[length,w*.07],[length*.06,w*.3]],'#ffd4a0',null,1,alpha);
 line([[-length*.75,-w*1.25],[length*.35,-w*1.0]],'#e99764',Math.max(1,s*.024),alpha*.67);
 ctx.restore();
}
function hit(x,y,s,p,power=1){
 if(p<0||p>=1)return;
 const q=ease(p),alpha=1-p;
 const r=s*(.10+q*.27)*power;
 ellipse(x,y,r,r*.86,null,'#f07851',Math.max(1,s*.028*alpha),alpha*.7);
 star(x,y,s*.17*(1-p)*power,alpha,'#fff1c8');
 for(let i=0;i<9;i++){
   const a=i*TAU/9+noise(i)*.27,rr=s*(.12+q*(.20+noise(i+9)*.12))*power;
   const l=s*.09*(1-p)*power;
   line([[x+Math.cos(a)*rr,y+Math.sin(a)*rr],[x+Math.cos(a)*(rr+l),y+Math.sin(a)*(rr+l)]],i%3===0?'#fff1cc':'#ef9b68',Math.max(1,s*.026*(1-p)),alpha);
 }
}
function shock(x,y,s,p,power=1){
 if(p<0||p>=1)return;const a=1-p,r=s*(.14+ease(p)*1.02)*power;
 ellipse(x,y,r,r*.38,null,'#f7ba7c',Math.max(1,s*.048*a),a*.87);
 ellipse(x,y,r*.79,r*.30,null,'#fff0c1',Math.max(1,s*.018),a*.64);
 // Angular stone chips and flat dust motes, avoiding a full-screen flash.
 for(let i=0;i<15;i++){
   const theta=i*TAU/15+noise(i+8)*.22,dist=s*(.12+ease(p)*(.42+noise(i)*.52))*power;
   const xx=x+Math.cos(theta)*dist,yy=y+Math.sin(theta)*dist*.43-Math.sin(p*PI)*s*(.12+noise(i+14)*.20);
   const v=s*(.018+noise(i+21)*.038)*(1-p);
   poly([[xx-v,yy+v*.2],[xx-v*.1,yy-v],[xx+v,yy-v*.1],[xx+v*.5,yy+v]],i%2?'#b59b83':'#f1cb9f','#765748',Math.max(.5,v*.2),a);
 }
}
function airTrail(x,y,s,p,dir,power=1){
 if(p<=0||p>=1)return;
 const a=Math.sin(PI*p),d=s*(.13+.1*ease(p))*power;
 for(let i=0;i<4;i++){const yy=y+(i-1.5)*s*.12;const xx=x-dir*(s*.15+noise(i+10)*s*.1);line([[xx-dir*d,yy],[xx,yy]],i%2?'#f7bc81':'#ffe6b4',Math.max(1,s*.021),a*.65);}
}
function speedAura(a,s,t){
 const y=a.cy+s*.30,r=s*(.35+.024*Math.sin(t*.013));
 ellipse(a.cx,y,r,r*.38,null,'#eeb476',Math.max(1,s*.020),.63);
 for(let i=0;i<5;i++){
  const p=((t+137*i)%760)/760,x=a.cx+(noise(i+33)-.5)*s*.74,yy=y-p*s*.48;
  line([[x,yy+s*.10],[x,yy]],'#f6c287',Math.max(.8,s*.014),Math.sin(PI*p)*.52);
 }
}
function restraint(q,s,t){
 // A small orbit above the target and an amber cell accent convey immobilisation.
 const x=q.cx,y=q.cy-s*.30;
 ellipse(x,y,s*.23,s*.07,null,'#edd395',Math.max(.7,s*.014),.60);
 for(let i=0;i<3;i++){const th=t*.004+i*TAU/3;star(x+Math.cos(th)*s*.22,y+Math.sin(th)*s*.065,s*.035,.8,'#ffe9a8',th);}
}

renderers['machop']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Machop'?.86:j.name==='Machoke'?1:1.13,x=b.cx,y=b.cy-s*.04,ground=b.cy+s*.30;
if(m==='tajo-cruzado'){let wind=t<85?-smooth(t/85)*s*.07:mix(-s*.07,s*.23,smooth((t-85)/95));motion(j,dir*wind*(1-smooth((t-180)/260)),0);if(t>=55&&t<355)airTrail(a.cx+dir*s*.19,a.cy,s,(t-55)/300,dir,power);slash(x,y,s*.67*power,(t-110)/265,dir,-.75);slash(x,y,s*.67*power,(t-135)/265,dir,.75);hit(x,y,s,(t-180)/330,power);if(t<4000)speedAura(a,s,t);}
else if(m==='sumision'){const rise=smooth((t-275)/170),fall=smooth((t-445)/155),lift=s*.60*rise*(1-fall)*power;motion(j,dir*s*.32*smooth(t/190)*(1-smooth((t-610)/350)),0);targetMotion(j,0,-dir*s*.31*smooth((t-175)/100)*(1-fall),-lift);hit(x,y,s*.66,(t-200)/245,power);shock(b.cx,ground,s,(t-600)/650,power*.98);hit(x,y+s*.12,s*.9,(t-600)/340,power);bs.slice(1).forEach((r,i)=>hit(r.cx,r.cy,s*.72,(t-600-(i+1)*100)/300,power));}
else{let wind=t<100?-smooth(t/100)*s*.09:mix(-s*.09,s*.31,smooth((t-100)/120));motion(j,dir*wind*(1-smooth((t-220)/370)),0);airTrail(a.cx+dir*s*.26,a.cy,s,(t-80)/260,dir,power*1.3);hit(x,y,s*1.22,(t-220)/480,power*1.24);shock(b.cx,ground,s,(t-220)/630,power*.82);if(t>=220&&t<2220)restraint(b,s,t);}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#fff0fc',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.27:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function ribbon(points,width,alpha){
 if(alpha<=0||width<=0||points.length<2)return;
 // Variable-width water ribbon: dark blue edge, transparent cyan body, bright foamy crest.
 const left=[],right=[],crest=[];
 for(let i=0;i<points.length;i++){
   const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
   const dx=next[0]-prev[0],dy=next[1]-prev[1],m=Math.hypot(dx,dy)||1;
   const spread=width*(.08+.92*Math.sin(PI*i/(points.length-1))**.68),nx=-dy/m,ny=dx/m;
   left.push([p[0]+nx*spread/2,p[1]+ny*spread/2]);right.push([p[0]-nx*spread/2,p[1]-ny*spread/2]);
   crest.push([p[0]-nx*spread*.29,p[1]-ny*spread*.29]);
 }
 poly(left.concat(right.reverse()),'#42a9d8','#24678e',Math.max(.7,width*.12),alpha*.88);
 line(crest,'#baeff8',Math.max(.8,width*.24),alpha*.94);line(points,'#74d5eb',Math.max(.8,width*.13),alpha*.74);
}
function drop(x,y,r,alpha,rot=0){
 if(r<.1||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);
 poly([[0,-r*1.35],[-r*.67,-r*.25],[-r*.68,r*.34],[0,r*.78],[r*.64,r*.35],[r*.56,-r*.28]],'#6ed2ec','#2c80aa',Math.max(.5,r*.14),alpha);
 ellipse(-r*.21,-r*.12,r*.17,r*.23,'#e1faff',null,0,alpha);ctx.restore();
}
function splash(x,y,s,p,power=1){
 if(p<=0||p>=1)return;const alpha=1-p,q=ease(p);
 ellipse(x,y,s*(.12+q*.53)*power,s*(.05+q*.22)*power,null,'#89e0f0',Math.max(.8,s*.033*(1-p)),alpha*.83);
 for(let i=0;i<12;i++){
   const theta=i*TAU/12+noise(i)*.28,r=s*(.10+q*(.28+noise(i+9)*.40))*power;
   const xx=x+Math.cos(theta)*r,yy=y+Math.sin(theta)*r*.58-Math.sin(p*PI)*s*(.12+noise(i+22)*.19);
   drop(xx,yy,s*(.025+noise(i+15)*.024)*(1-p)*power,alpha,theta+PI/2);
 }
}
function whirl(a,s,t,power){
 const p=clamp(t/1050),fade=1-smooth((t-650)/400),grow=ease(t/320);
 if(t>=1050||fade<=0)return;
 const r=s*(.24+.72*grow)*power;
 for(let i=0;i<3;i++){
   const phase=t*.010+i*TAU/3,pts=[],radius=r*(1-i*.13),y=a.cy+s*(.30-i*.13);
   for(let j=0;j<=42;j++){
     const th=phase+j/42*TAU*.78;
     pts.push([a.cx+Math.cos(th)*radius,y+Math.sin(th)*radius*.44-((j/42)-.5)*s*.085]);
   }
   ribbon(pts,s*(.13-i*.020)*power,fade*(1-i*.16));
 }
 const heel=a.cy+s*.30;splash(a.cx,heel,s,(t-30)/920,power*.85);
 // Foam droplets rise from the water ribbon rather than covering the sprite.
 for(let i=0;i<13;i++){
   const th=t*.011+i*TAU/13,rr=r*(.94+.10*noise(i)),yy=a.cy+s*.23+Math.sin(th)*rr*.47-s*(.10+.20*noise(i+7));
   drop(a.cx+Math.cos(th)*rr,yy,s*.029*power,fade*.9,th);
 }
}
function rippleTile(r,t,index,alpha){
 // Miniature animated whirlpool in each affected cell, low to the ground
 // so the sprite and health bar remain readable throughout the 5 s area effect.
 if(alpha<=0)return;
 const s=r.w, cx=r.cx, cy=r.cy+s*.18;
 const swell=1+.035*Math.sin(t*.007+index*.8), rad=s*.32*swell;
 const phase=t*.0065+index*.73, width=s*.061;
 ellipse(cx,cy+s*.035,rad*1.08,rad*.48,'#267db148',null,0,alpha*.8);
 // Two continuously revolving tapered spirals with curved foam crests.
 for(let i=0;i<2;i++){
   const pts=[];
   for(let j=0;j<=34;j++){
     const u=j/34,th=phase+i*PI+u*TAU*.79;
     const radius=rad*(.16+.84*u);
     pts.push([cx+Math.cos(th)*radius,cy+Math.sin(th)*radius*.48-u*s*.075]);
   }
   ribbon(pts,width,alpha*.8);
 }
 // Outer arc makes the vortex silhouette readable, even in occupied tiles.
 const arc=[];
 for(let j=0;j<=28;j++){
   const th=phase+.45+j/28*TAU*.63;
   arc.push([cx+Math.cos(th)*rad*1.03,cy+Math.sin(th)*rad*.51+s*.012]);
 }
 line(arc,'#8fe2f3',Math.max(.7,s*.018),alpha*.76);
 for(let i=0;i<4;i++){
   const th=phase*.82+i*TAU/4,rr=rad*(.87+.10*Math.sin(t*.007+i));
   const x=cx+Math.cos(th)*rr,y=cy+Math.sin(th)*rr*.49-s*(.025+.055*(.5+.5*Math.sin(t*.009+i)));
   drop(x,y,s*.022,alpha*.72,th);
 }
}
function heart(x,y,s,alpha,rot=0){
 if(s<=0||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=clamp(alpha);ctx.beginPath();
 ctx.moveTo(0,s*.65);ctx.bezierCurveTo(-s*.15,s*.35,-s*.85,-s*.10,-s*.63,-s*.50);ctx.bezierCurveTo(-s*.38,-s*.85,-s*.08,-s*.62,0,-s*.37);ctx.bezierCurveTo(s*.10,-s*.64,s*.43,-s*.83,s*.66,-s*.48);ctx.bezierCurveTo(s*.86,-s*.12,s*.22,s*.37,0,s*.65);ctx.closePath();ctx.fillStyle='#ffb6db';ctx.strokeStyle='#c964a7';ctx.lineWidth=Math.max(.6,s*.08);ctx.fill();ctx.stroke();ctx.restore();
}
function fairyBurst(x,y,s,p){
 if(p<=0||p>=1)return;const f=1-p,q=ease(p);
 star(x,y,s*.20*f,f,'#fff6fb');
 ellipse(x,y,s*(.12+q*.38),s*(.12+q*.27),null,'#f8b2df',Math.max(.8,s*.023*f),f*.75);
 for(let i=0;i<10;i++){
   const th=i*TAU/10+noise(i)*.30,rr=s*(.12+q*(.25+.17*noise(i+5)));
   const xx=x+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.85-q*s*.07;
   if(i%3===0)heart(xx,yy,s*.11*f,f,Math.sin(th)*.3);
   else star(xx,yy,s*.06*f,f,i%2?'#ffb3da':'#fff1f9',th);
 }
}
function fairyAura(a,s,t){
 const p=t/1000,alpha=(1-smooth((t-800)/200))*.8;
 ellipse(a.cx,a.cy+s*.31,s*.40,s*.15,null,'#f4acd3',Math.max(1,s*.020),alpha);
 for(let i=0;i<4;i++){const th=t*.005+i*TAU/4;star(a.cx+Math.cos(th)*s*.42,a.cy+s*.10+Math.sin(th)*s*.23,s*.048,alpha,'#ffcee7',th);}
}
function tailSweep(a,b,s,t,dir,idx){
 if(t<=0||t>=380)return;const p=clamp(t/380),alpha=Math.sin(PI*p),reach=ease(t/210),pts=[];
 // Arc starts behind the tail and bends toward the target; the sprite itself is unchanged.
 const startX=a.cx-dir*s*.26,endX=b.cx+dir*s*.19,startY=a.cy+s*.12;
 const alt=idx===1?-1:1;
 for(let j=0;j<=30;j++){
   const q=j/30*reach,xx=mix(startX,endX,q),yy=mix(startY,b.cy-s*.02,q)-Math.sin(q*PI)*s*(idx===2?.55:.39)*alt;
   pts.push([xx,yy]);
 }
 ribbon(pts,s*(idx===2?.20:.155),alpha);
 if(t>80&&t<300){
   const last=pts[pts.length-1];
   for(let i=0;i<5;i++){const r=s*(.035+noise(i)*.025);drop(last[0]-dir*s*.1*i,last[1]+(noise(i+idx)-.5)*s*.29,r*alpha,alpha,dir*.4);}
 }
}

renderers['marill-v2']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Marill'?.81:1.04;
if(m==='torbellino'){const alpha=Math.min(1,ease(t/280),clamp((5000-t)/300));if(t<5000)area.forEach((r,i)=>rippleTile(r,t,i,alpha));whirl(a,s,t,power);for(const r of bs)splash(r.cx,r.cy,s*.72,t/650,power);for(let i=0;i<6;i++)if(t<950){let q=((t+i*127)%740)/740;star(a.cx+(noise(i+11)-.5)*s*.65,a.cy+s*.25-q*s*.63,s*.035,Math.sin(PI*q)*(1-smooth(t/1050)),'#b8ef9b');}}
else if(m==='carantona'){motion(j,dir*s*.24*ease(t/180)*(1-smooth((t-280)/390)),-s*.12*Math.sin(PI*clamp(t/630)));if(t<1000)fairyAura(a,s,t);fairyBurst(b.cx,b.cy-s*.04,s,(t-140)/560);for(let i=0;i<4;i++){const q=(t-i*60)/550;if(q>0&&q<1)heart(mix(a.cx,b.cx,ease(q))+dir*s*.04,a.cy-s*.13-Math.sin(PI*q)*s*.32+(i%2)*s*.12,s*.08,(1-q)*.75,dir*.3);}}
else{let lunge=0;for(let i=0;i<3;i++){const age=t-i*200;if(age>0&&age<380)tailSweep(a,b,s,age,dir,i);if(age>=0&&age<280)lunge=Math.max(lunge,Math.sin(PI*age/280));bs.forEach((r,k)=>splash(r.cx,r.cy+s*.12,s*(k===0?.85:.65),(age-160)/350,i===2?1.12:1));}motion(j,dir*lunge*s*.15,0);}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#eee3ff',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.27:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function ribbon(points,width,alpha,colors=['#a494d1','#58456e','#ede4ff']){
 if(alpha<=0||width<=0||points.length<2)return;const left=[],right=[],crest=[];
 for(let i=0;i<points.length;i++){
   const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)];
   const dx=next[0]-prev[0],dy=next[1]-prev[1],m=Math.hypot(dx,dy)||1;
   const spread=width*(.12+.88*Math.sin(PI*i/(points.length-1))**.62),nx=-dy/m,ny=dx/m;
   left.push([p[0]+nx*spread/2,p[1]+ny*spread/2]);right.push([p[0]-nx*spread/2,p[1]-ny*spread/2]);crest.push([p[0]-nx*spread*.22,p[1]-ny*spread*.22]);
 }
 poly(left.concat(right.reverse()),colors[0],colors[1],Math.max(.7,width*.12),alpha*.86);line(crest,colors[2],Math.max(.7,width*.22),alpha*.9);
}
function leaf(x,y,s,ang,alpha,purple=false){
 if(s<=0||alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);
 poly([[0,-s],[-s*.52,-s*.2],[-s*.30,s*.48],[0,s*.60],[s*.50,s*.02]],purple?'#a582c8':'#85b467',purple?'#5c477e':'#425d37',Math.max(.6,s*.10),alpha);
 line([[0,s*.50],[0,-s*.69]],purple?'#e1caff':'#c8e798',Math.max(.6,s*.10),alpha);ctx.restore();
}
function root(x,y,s,dir,p,color='wood'){
 if(p<=0||p>=1)return;
 const grow=smooth(p/.40),fade=1-smooth((p-.74)/.26),h=s*grow;
 const c=color==='spectral'?['#7f609d','#48375e','#d2aae9']:['#81684a','#463d30','#bc9a6d'];
 const pts=[[x-s*.13,y],[x-dir*s*.20,y-h*.28],[x+dir*s*.04,y-h*.57],[x+dir*s*.31,y-h],[x+dir*s*.22,y-h*.53],[x+dir*s*.43,y-h*.42],[x+dir*s*.24,y-h*.27],[x+s*.21,y]];
 poly(pts,c[0],c[1],Math.max(.7,s*.045),fade);
 line([pts[1],pts[2],pts[3]],c[2],Math.max(.8,s*.033),fade*.85);
 line([[x,y],[x+dir*s*.06,y-h*.36],[x+dir*s*.17,y-h*.5]],c[1],Math.max(.7,s*.027),fade);
}
function burst(x,y,s,p,purple=true){
 if(p<=0||p>=1)return;const f=1-p,q=ease(p);
 const c=purple?'#d8b8ff':'#c2e69d';
 ellipse(x,y,s*(.12+q*.50),s*(.07+q*.26),null,c,Math.max(1,s*.026*f),f*.80);
 for(let i=0;i<10;i++){
   const th=i*TAU/10+noise(i)*.45,rr=s*(.10+q*(.28+noise(i+12)*.35));
   const xx=x+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.63-Math.sin(p*PI)*s*.20;
   if(i%3===0)leaf(xx,yy,s*.08*f,th+p*2,f,purple);else star(xx,yy,s*.045*f,f,c,th);
 }
}
function linkPath(a,b,t,q,dir){
 const pts=[];for(let i=0;i<=24;i++){const u=i/24*q;pts.push([mix(a.cx+dir*a.w*.20,b.cx-dir*b.w*.2,u),mix(a.cy,b.cy,u)+Math.sin(u*TAU*1.1+t*.004)*a.w*.05*Math.sin(PI*u)]);}
 return pts;
}
function painLink(a,b,t){
 const grow=ease(t/330),pts=linkPath(a,b,t,grow,Math.sign(b.cx-a.cx));const s=a.w;
 line(pts,'#4e4169',Math.max(1,s*.060),.76);
 line(pts,'#c7c0e2',Math.max(1,s*.029),.86);
 line(pts,'#f4effe',Math.max(.7,s*.010),.76);
 for(let i=0;i<3;i++){const p=((t+170*i)%1000)/1000*grow,k=Math.min(pts.length-1,Math.floor(p*(pts.length-1)));star(pts[k][0],pts[k][1],s*.037,.7,'#f5efff',PI/4);}
 for(const r of [a,b])ellipse(r.cx,r.cy+s*.30,s*.33,s*.13,null,'#c7b9e8',Math.max(1,s*.018),.65);
}
function transfer(a,b,t){
 if(t<=0||t>=380)return;const p=ease(t/380),pts=linkPath(a,b,t,1,Math.sign(b.cx-a.cx)),k=Math.min(pts.length-1,Math.floor(p*(pts.length-1)));
 star(pts[k][0],pts[k][1],a.w*.105*(1-.35*p),.95,'#fff0fb');for(let i=1;i<4;i++){const j=Math.max(0,k-i);ellipse(pts[j][0],pts[j][1],a.w*.028,a.w*.025,'#e3cefd',null,0,.7-i*.13);}
}
function healParticles(a,s,t){
 if(t<0||t>=780)return;const p=clamp(t/780);
 for(let i=0;i<7;i++){const q=(p+i*.16)%1;star(a.cx+(noise(i+30)-.5)*s*.66,a.cy+s*.28-q*s*.65,s*.043,Math.sin(PI*q)*(1-p),'#bce99c',0);}
}
function branchStrike(a,b,s,t,dir){
 if(t<=0||t>=560)return;
 const p=clamp(t/560),grow=ease(t/210),fade=1-smooth((t-250)/310),pts=[];
 for(let j=0;j<=20;j++){const q=j/20*grow;pts.push([mix(a.cx+dir*s*.15,b.cx+dir*s*.14,q),mix(a.cy-s*.03,b.cy-s*.08,q)-Math.sin(PI*q)*s*.18]);}
 ribbon(pts,s*.20,fade,['#7ba866','#344e32','#c9e6a3']);
 for(let i=0;i<5;i++){let q=(i+1)/6*grow;const x=mix(a.cx,b.cx,q),y=mix(a.cy,b.cy,q)-Math.sin(PI*q)*s*.18;leaf(x,y+(i%2?.13:-.13)*s,s*.12,dir*(i%2?.6:-.6),fade);}
}
function aura(a,s,t,alpha=1,shield=false){
 const r=s*(.34+.018*Math.sin(t*.01)),y=a.cy+s*.29;
 ellipse(a.cx,y,r,r*.39,null,shield?'#ead9ff':'#c7a6eb',Math.max(.8,s*.022),alpha*.84);
 if(shield){
   // Compact side segments read as a shield without overlaying the monster.
   for(const side of [-1,1]){
     const x=a.cx+side*s*.36,cy=a.cy+s*.035;
     const pts=[[x-side*s*.04,cy-s*.25],[x+side*s*.08,cy-s*.14],[x+side*s*.11,cy+s*.09],[x,cy+s*.22],[x-side*s*.08,cy+s*.09],[x-side*s*.09,cy-s*.11]];
     poly(pts,'#cbb5f633','#e3c9ff',Math.max(.8,s*.012),alpha*.7);
   }
 }
 for(let i=0;i<3;i++){const phase=t*.004+i*TAU/3;star(a.cx+Math.cos(phase)*r,a.cy+s*.08+Math.sin(phase)*s*.24,s*.04,alpha*.8,'#e9d8ff',phase);}
}
function spectralGround(r,t,i,power){
 const delay=30*(i%3),age=t-delay,p=age/1050;
 if(p<=0||p>=1)return;
 const s=r.w,alpha=Math.sin(PI*p),y=r.cy+s*.27;
 ellipse(r.cx,y,s*.34,s*.14,'#5e3d7c55','#c3a0e3',Math.max(.7,s*.014),alpha*.82);
 // Jagged spectral roots rise at the borders; the center of the sprite stays readable.
 for(let j=0;j<3;j++){const x=r.cx+[-.26,.27,.03][j]*s;root(x,y+(j===2?.07:0)*s,s*(.23+.055*noise(i*3+j))*power,j===0?-1:1,p,'spectral');}
 for(let j=0;j<3;j++){const q=(p+j*.19)%1;star(r.cx+(noise(j+15)-.5)*s*.48,y-q*s*.46,s*.034,alpha*(1-q),'#dbbdff',PI/4);}
}

renderers['phantump']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Phantump'?.82:1.04;
if(m==='divide-dolor')painLink(a,b,t);
else if(m==='divide-dolor-transfer'){if(t<380)transfer(a,b,t);else burst(b.cx,b.cy,s*.65,(t-380)/320,true);}
else if(m==='asta-drenaje'){branchStrike(a,b,s,t,dir);burst(b.cx,b.cy,s*.86,(t-160)/480,false);healParticles(a,s,t-260);}
else{if(t<4000){aura(a,s,t,.72,false);for(const r of friends)aura(r,s,t,.64);}const f=t<1000?1:clamp(1-(t-1000)/2000);if(f>0)aura(a,s,t,f,true);area.forEach((r,i)=>spectralGround(r,t,i,power));bs.forEach((r,i)=>{burst(r.cx,r.cy,s*.91,(t-i*100)/680,true);if(t>850&&t<4000)ellipse(r.cx,r.cy+s*.28,s*.28,s*.11,null,'#c9a1e4',s*.013,.48);});}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#fff5bd',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.24:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function bolt(x1,y1,x2,y2,amp,seed,alpha=1,width=2,n=7,cold=false){
 if(alpha<=0||width<=0)return;
 const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,pts=[[x1,y1]];
 for(let i=1;i<n;i++){const p=i/n,off=(noise(seed+i*13)-.5)*amp*Math.sin(PI*p);pts.push([mix(x1,x2,p)+nx*off,mix(y1,y2,p)+ny*off]);}
 pts.push([x2,y2]);line(pts,cold?'#59a9d8':'#b38624',width*2.35,alpha*.50);line(pts,cold?'#b9efff':'#ffc83f',width*1.35,alpha);line(pts,'#fff8cb',width*.55,alpha*.94);return pts;
}
function sparks(x,y,s,p,power=1){
 if(p<=0||p>=1)return;const f=1-p,q=ease(p);
 const r=s*(.10+q*.44)*power;
 ellipse(x,y,r,r*.75,null,'#f8d25f',Math.max(.7,s*.028*f),f*.73);
 star(x,y,s*.17*(1-p)*power,f,'#fff8d0');
 for(let i=0;i<9;i++){
   const th=i*TAU/9+noise(i)*.35,rr=s*(.10+q*(.24+noise(i+9)*.26))*power;
   const xx=x+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.74;
   const len=s*.10*(1-p)*power;
   if(i%3===0)bolt(xx,yy,xx+Math.cos(th)*len,yy+Math.sin(th)*len,len*.8,i+Math.floor(p*14),f,Math.max(.8,s*.014*f),3);
   else star(xx,yy,s*.04*f,f,i%2?'#ffdc75':'#fff3b1',th);
 }
}
function orb(x,y,r,t,alpha=1){
 if(r<.1||alpha<=0)return;
 // Crisp gold outline and luminous yellow core. Small jagged arcs stay attached to the ball.
 ellipse(x,y,r*1.17,r*1.17,'#e1a32129',null,0,alpha);
 ellipse(x,y,r,r,'#e8ac30','#a87c23',Math.max(.8,r*.095),alpha);
 ellipse(x-r*.04,y-r*.05,r*.82,r*.80,'#ffd85a',null,0,alpha);
 ellipse(x-r*.15,y-r*.15,r*.57,r*.54,'#fff0a0',null,0,alpha);
 ellipse(x-r*.23,y-r*.24,r*.25,r*.22,'#fffce0',null,0,alpha);
 for(let i=0;i<5;i++){
   const th=t*.013+i*TAU/5,th2=th+.66;
   bolt(x+Math.cos(th)*r*.58,y+Math.sin(th)*r*.58,x+Math.cos(th2)*r*1.4,y+Math.sin(th2)*r*1.4,r*.65,i*27+Math.floor(t/48),alpha,Math.max(.8,r*.09),4,i===4);
 }
}
function electricWind(x,y,s,t,dir,alpha=1){
 if(alpha<=0)return;
 for(let i=0;i<5;i++){const yy=y+(i-2)*s*.10,xx=x-dir*(s*.20+noise(i+11)*s*.35);
   bolt(xx-dir*s*.20,yy,xx,yy,s*.08,i+Math.floor(t/46),alpha*.63,Math.max(.7,s*.012),4,i===4);
 }
}
function bodyCharge(a,s,t,alpha,dir){
 if(alpha<=0)return;const x=a.cx+dir*s*.19,y=a.cy-s*.05,r=s*.19;
 for(let i=0;i<4;i++){const th=i*TAU/4+t*.010;bolt(x,y,x+Math.cos(th)*r*1.45,y+Math.sin(th)*r, r*.52,i+Math.floor(t/40),alpha*.9,Math.max(.8,s*.017),4,i===3);}
 ellipse(a.cx,a.cy+s*.27,s*.32,s*.11,null,'#f4cb65',Math.max(1,s*.016),alpha*.65);
}
function speedAura(a,s,t,alpha){
 ellipse(a.cx,a.cy+s*.30,s*.34,s*.13,null,'#ffde83',Math.max(.8,s*.020),alpha*.8);
 for(let i=0;i<3;i++){const p=((t+137*i)%760)/760,x=a.cx+(noise(i+40)-.5)*s*.61,yy=a.cy+s*.29-p*s*.48;
   bolt(x,yy+s*.10,x,yy,s*.025,i+Math.floor(t/70),Math.sin(PI*p)*alpha*.65,Math.max(.7,s*.013),3);
 }
}
function cloud(r,s,t,alpha){
 if(alpha<=0)return;
 const w=s*.49,x=r.cx,y=Math.max(s*.19,r.cy-s*1.30);
 // Small hand-drawn-looking storm bank, anchored above enemy cells rather than filling the screen.
 for(let i=0;i<5;i++){const xx=x+(i-2)*w*.36,yy=y+Math.sin(i*1.7)*s*.075;ellipse(xx,yy,w*.36,s*.16,'#4e4b54','#69616a',Math.max(.7,s*.01),alpha*.72);}
 for(let i=0;i<3;i++){const xx=x+(i-1)*w*.59,yy=y-s*.07;ellipse(xx,yy,w*.32,s*.15,'#737078',null,0,alpha*.50);}
 if(Math.floor(t/90)%3===0)bolt(x-w*.25,y,x+w*.25,y+s*.06,s*.10,Math.floor(t/90),alpha*.5,Math.max(.7,s*.014),5);
 return {x,y:y+s*.05};
}
function thunder(r,s,t,seed,power=1){
 if(t<0||t>=180)return;
 const p=t/180,alpha=1-smooth(p);
 const y0=Math.max(9,r.cy-s*1.25),x0=r.cx+(noise(seed)-.5)*s*.29;
 // Vertical trunk, fine independent branches, short ground flash.
 const pts=bolt(x0,y0,r.cx,r.cy+s*.06,s*.42,seed,alpha,Math.max(1,s*.053)*power,8);
 if(pts){const a=pts[2],b=pts[4];
   bolt(a[0],a[1],a[0]-s*.30,a[1]+s*.31,s*.18,seed+21,alpha*.83,Math.max(.7,s*.020)*power,4);
   bolt(b[0],b[1],b[0]+s*.27,b[1]+s*.23,s*.15,seed+56,alpha*.67,Math.max(.7,s*.017),4,true);
 }
}
function groundElectric(r,s,t,pulse,index){
 const age=t-pulse,alpha=1-clamp(age/300);
 if(age<0||age>=300)return;
 const y=r.cy+s*.28;
 ellipse(r.cx,y,s*(.13+ease(age/300)*.23),s*(.045+ease(age/300)*.09),null,'#f6d164',Math.max(.7,s*.015),alpha*.64);
 for(let i=0;i<2;i++){const th=index*.8+i*PI+age*.015;const x=r.cx+Math.cos(th)*s*.18,yy=y+Math.sin(th)*s*.07;bolt(x,yy,x+Math.cos(th)*s*.10,yy-s*.075,s*.055,index*11+i+Math.floor(age/50),alpha*.6,Math.max(.7,s*.012),3);}
}

renderers['pikachu']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const origin={x:a.cx+dir*s*.23,y:a.cy-s*.035},dest={x:b.cx,y:b.cy-s*.015};
if(m==='bola-voltio'){
 const lanzamiento=320,impacto=770,aterrizaje=660,altura=s*.56;
 // Salto vertical en su casilla; la bola se prepara durante la subida.
 const elevacion=t<lanzamiento?altura*Math.sin(PI*.5*clamp(t/lanzamiento)):
   altura*(1-Math.pow(clamp((t-lanzamiento)/(aterrizaje-lanzamiento)),2));
 motion(j,0,-elevacion);
 const carga={...a,cy:a.cy-elevacion};
 const salida={x:origin.x,y:origin.y-altura};
 if(t>=90&&t<lanzamiento){
   const grow=smooth((t-90)/(lanzamiento-90));
   bodyCharge(carga,s,t,grow,dir);
   orb(origin.x,origin.y-elevacion,s*(.045+.135*grow),t,Math.min(1,grow+.20));
 }else if(t>=lanzamiento&&t<impacto){
   const p=clamp((t-lanzamiento)/(impacto-lanzamiento)),x=mix(salida.x,dest.x,ease(p)),y=mix(salida.y,dest.y,p)-Math.sin(PI*p)*s*.11;
   electricWind(x,y,s,t,dir,.85);orb(x,y,s*.19,t,1);
 }
 sparks(dest.x,dest.y,s,(t-impacto)/620,1.35);
}
else if(m==='placaje-electrico'){
 const dxCabeza=b.cx-a.cx,dyCabeza=b.cy-a.cy-s*.74;
 const llegada=650,regreso=690,fin=930;
 const ancho=b.w*.34,base=b.cy-a.cy;
 const pieY=base+b.h*.34,altoY=base-b.h*.32;
 const cercaX=dxCabeza-dir*ancho,lejosX=dxCabeza+dir*ancho;
 const pos=(tt)=>{
  if(tt<130)return [0,0];
  // Acercamiento directo hasta el pie del rival.
  if(tt<260){const q=clamp((tt-130)/130);return [mix(0,cercaX,q),mix(0,pieY,q)-Math.sin(PI*q)*s*.08];}
  // La Z se dibuja sobre el sprite, no en el espacio entre las dos unidades.
  if(tt<365){const q=clamp((tt-260)/105);return [mix(cercaX,lejosX,q),mix(pieY,pieY-b.h*.06,q)];}
  if(tt<480){const q=clamp((tt-365)/115);return [mix(lejosX,cercaX,q),mix(pieY-b.h*.06,altoY,q)];}
  if(tt<585){const q=clamp((tt-480)/105);return [mix(cercaX,lejosX,q),mix(altoY,altoY-b.h*.035,q)];}
  // Último impulso corto para quedar centrado sobre la cabeza.
  if(tt<llegada){const q=clamp((tt-585)/(llegada-585));return [mix(lejosX,dxCabeza,q),mix(altoY-b.h*.035,dyCabeza,q)];}
  if(tt<regreso)return [dxCabeza,dyCabeza];
  if(tt<fin){const q=clamp((tt-regreso)/(fin-regreso));return [mix(dxCabeza,0,q),mix(dyCabeza,0,q)-Math.sin(PI*q)*s*.62];}
  return [0,0];
 };
 const [dx,dy]=pos(t);
 if(t<130)bodyCharge(a,s,t,ease(t/130),dir);
 motion(j,dx,dy);
 // Rastro breve de los tres tramos: se desvanece en cuanto llega al objetivo.
 if(t>=260&&t<585+230){
  const vertices=[260,365,480,585];
  for(let i=0;i<3;i++){
   const ini=vertices[i],end=vertices[i+1];
   if(t<=ini)continue;
   const p=pos(ini),q=pos(Math.min(t,end));
   const fade=1-clamp((t-Math.min(t,end))/220);
   if(fade>0&&Math.hypot(q[0]-p[0],q[1]-p[1])>1){
    line([[a.cx+p[0],a.cy+p[1]],[a.cx+q[0],a.cy+q[1]]],'#ffc83f',s*.095,fade*.23);
    bolt(a.cx+p[0],a.cy+p[1],a.cx+q[0],a.cy+q[1],s*.06,i*37+Math.floor(t/48),fade*.85,s*.042,7);
   }
  }
 }
 if(t>=regreso&&t<fin+90){
  for(let i=0;i<5;i++){
   const tt=t-i*18,prev=Math.max(regreso,tt-18);
   if(tt<=regreso||tt>fin)continue;
   const p=pos(prev),q=pos(tt),fade=(1-i/5)*.8;
   if(Math.hypot(q[0]-p[0],q[1]-p[1])>1)bolt(a.cx+p[0],a.cy+p[1],a.cx+q[0],a.cy+q[1],s*.06,i*37+Math.floor(tt/35),fade,s*.045,4);
  }
 }
 // Los cinco destellos acompañan el contacto durante la subida, sin detener el rebote.
 const golpes=[260,365,480,585,llegada];
 for(let i=0;i<5;i++){
  const age=t-golpes[i],p=pos(golpes[i]);
  sparks(a.cx+p[0],Math.max(b.cy-b.h*.40,a.cy+p[1]),s*.67,age/185,1.05);
  if(age>=0&&age<85&&t<regreso)bolt(a.cx+dx,a.cy+dy+s*.18,b.cx,b.cy-s*.24,s*.10,i*81+Math.floor(age/38),1-age/85,s*.025,5,i%2===1);
 }
 if(t>=130&&t<fin)electricWind(a.cx+dx,a.cy+dy,s,t,t<365?dir:t<480?-dir:t<regreso?dir:-dir,.9);
 if(t>=1300&&t<4300){speedAura(a,s,t,.88);for(const r of friends)speedAura(r,s,t,.88);}
}
else{bs.forEach((r,i)=>{cloud(r,s,t,smooth(t/220)*(1-smooth((t-1050)/450)));for(let k=0;k<4;k++){const age=t-300-k*200-i*80;thunder(r,s,age,k*71+i*23+4,i===0?1.18:.82);sparks(r.cx,r.cy+s*.11,s*.84,age/320,1);}});if(t>=300&&t<1130)area.forEach((r,i)=>groundElectric(r,s,t,300+Math.floor((t-300)/200)*200,i));}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#fff5ee',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.23:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function arc(x,y,rx,ry,from,to,color,width,alpha){
 if(alpha<=0||rx<=0||ry<=0)return;const pts=[];const n=24;for(let i=0;i<=n;i++){const th=mix(from,to,i/n);pts.push([x+Math.cos(th)*rx,y+Math.sin(th)*ry]);}line(pts,color,width,alpha);
}
function moonOrb(x,y,r,t,alpha=1){
 if(r<.1||alpha<=0)return;
 ellipse(x,y,r*1.35,r*1.35,'#f5a1dd32',null,0,alpha);
 ellipse(x,y,r*1.05,r*1.05,'#b44b98','#f9b9e8',Math.max(.7,r*.09),alpha);
 ellipse(x,y,r*.84,r*.84,'#ee91cf',null,0,alpha);
 ellipse(x-r*.08,y-r*.12,r*.61,r*.59,'#ffe5f7',null,0,alpha);
 ellipse(x-r*.19,y-r*.22,r*.29,r*.27,'#fffdf4',null,0,alpha);
 arc(x,y,r*1.18,r*1.18,t*.006,t*.006+PI*.85,'#fff1c8',Math.max(.65,r*.055),alpha*.9);
 for(let i=0;i<3;i++){const th=t*.009+i*TAU/3,r2=r*1.33;star(x+Math.cos(th)*r2,y+Math.sin(th)*r2,r*.20,alpha*.95,i===0?'#fff5cd':'#ffedf8',th);}
}
function psychicOrb(x,y,r,t,alpha=1){
 if(r<.1||alpha<=0)return;
 ellipse(x,y,r*1.28,r*1.28,'#9b69f147',null,0,alpha);
 ellipse(x,y,r,r,'#7044bd','#c7a6ff',Math.max(.8,r*.09),alpha);
 ellipse(x,y,r*.72,r*.72,'#b08aef',null,0,alpha);
 for(let j=0;j<2;j++){const ph=t*.008+j*PI,pts=[];for(let i=0;i<=22;i++){let p=i/22,a=ph+p*PI*1.42;pts.push([x+Math.cos(a)*r*(.15+p*.72),y+Math.sin(a)*r*(.15+p*.72)]);}line(pts,j?'#8ae6e5':'#e9d8ff',Math.max(.7,r*.10),alpha*.91);}
 poly([[x,y-r*.41],[x+r*.29,y],[x,y+r*.41],[x-r*.29,y]],'#f7e9ff','#fff3d3',Math.max(.6,r*.04),alpha);
}
function burst(x,y,s,age,kind,seed=0,scale=1){
 if(age<0||age>=560)return;
 const p=age/560,q=ease(p),f=1-p,r=s*(.10+q*.50)*scale,main=kind==='moon'?'#ffb9e5':'#bd9bf8',edge=kind==='moon'?'#fff0d6':'#a0e3ef';
 ellipse(x,y,r,r*.79,null,main,Math.max(.8,s*.033*f),f*.84);
 if(p<.23)ellipse(x,y,s*.20*(1-p)*scale,s*.20*(1-p)*scale,'#fff5ed',null,0,(1-p/.23)*.60);
 for(let i=0;i<12;i++){const th=i*TAU/12+noise(i+seed)*.39;const rr=s*(.12+q*(.28+noise(i+seed+8)*.35))*scale;const xx=x+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.82;
  if(i%3===0)star(xx,yy,s*.08*(1-p)*scale,f,edge,th);
  else if(kind==='moon')star(xx,yy,s*.043*(1-p)*scale,f,main,th+PI/4);
  else {const k=s*.036*(1-p)*scale;poly([[xx,yy-k],[xx+k*.7,yy],[xx,yy+k],[xx-k*.7,yy]],i%2?edge:main,null,1,f);}
 }
}
function sigil(r,s,t,alpha=1){
 const p=clamp(t/500),rad=s*(.44-.13*smooth(p)),y=r.cy+s*.27,phase=t*.004;
 ellipse(r.cx,y,rad,rad*.48,'#a980f32d','#c4a1f2',Math.max(.8,s*.016),alpha*.8);
 ellipse(r.cx,y,rad*.76,rad*.35,null,'#8fd4da',Math.max(.7,s*.012),alpha*.75);
 for(let j=0;j<4;j++){const a=phase+j*PI/2;arc(r.cx,y,rad*1.05,rad*.51,a,a+.85,'#ebd1ff',Math.max(.8,s*.021),alpha);const x=r.cx+Math.cos(a)*rad*.79,yy=y+Math.sin(a)*rad*.37;star(x,yy,s*.045,alpha*.9,'#def5ff',a);}
 for(let j=0;j<5;j++){const th=j*TAU/5+phase,q=(p+j*.16)%1;star(r.cx+Math.cos(th)*rad*.77,y-q*s*.57,s*.04,Math.sin(PI*q)*alpha,'#dbc5ff',th);}
}
function aura(a,s,t,alpha,kind){
 const col=kind==='moon'?'#f0a7e0':'#bca1ef';
 ellipse(a.cx,a.cy+s*.30,s*.34,s*.13,null,col,Math.max(.7,s*.015),alpha*.72);
 for(let i=0;i<6;i++){const th=i*TAU/6+t*.006;const q=(t/500+i*.17)%1;star(a.cx+Math.cos(th)*s*.36,a.cy+s*.25-q*s*.49,s*.042,alpha*Math.sin(PI*q),kind==='moon'?'#ffdcf2':'#dfceff',th);}
}
function fly(origin,dest,p,s,height,kind,t){
 const pos=q=>({x:mix(origin.x,dest.x,q),y:mix(origin.y,dest.y,q)-Math.sin(PI*q)*s*height});
 const tail=[];for(let i=0;i<16;i++){const q=p-(15-i)*.016;if(q>=0){const v=pos(q);tail.push([v.x,v.y]);}}
 if(tail.length>1){line(tail,kind==='moon'?'#dc7abf':'#926cde',s*.082,.22);line(tail,kind==='moon'?'#ffd3ec':'#d9b7ff',s*.032,.46);}
 for(let j=7;j>=1;j--){const q=p-j*.045;if(q<0)continue;const v=pos(q),r=s*(.085-j*.007);ellipse(v.x,v.y,r,r*.75,kind==='moon'?'#ffb3e8':'#b48cf4',null,0,.32-j*.035);if(j%2===0)star(v.x,v.y+s*.02,r*.5,.48-j*.04,kind==='moon'?'#fff0e6':'#d5ecff');}
 return pos(p);
}

renderers['ralts']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Ralts'?.82:j.name==='Kirlia'?1:1.13,origin={x:a.cx+dir*s*.19,y:a.cy-s*.065},dest={x:b.cx,y:b.cy};
if(m==='fuerza-lunar'){if(t<260){const q=smooth(t/260);aura(a,s,t,q,'moon');moonOrb(origin.x,origin.y,s*(.038+.13*q)*power,t,q);}else if(t<700){const v=fly(origin,dest,(t-260)/440,s,.10,'moon',t);moonOrb(v.x,v.y,s*.205*power,t);}burst(dest.x,dest.y,s,t-700,'moon',9,power);}
else if(m==='premonicion'){if(t<500){aura(a,s,t,1-smooth(t/500),'psychic');sigil(b,s,t,smooth(t/100)*.95);}if(t>=500){burst(b.cx,b.cy,s,t-500,'psychic',27,power*1.22);for(const r of bs.slice(1))burst(r.cx,r.cy,s,t-500,'psychic',11,power*.6);area.forEach((r,i)=>tileRing(r,s,t-500-i*15,'#c6a9ff'));}}
else if(m==='psicocarga-carga'){aura(a,s,t,smooth(t/150)*(1-smooth((t-650)/200)),'psychic');}
else{if(t<370){const v=fly(origin,dest,t/370,s,.32,'psychic',t);psychicOrb(v.x,v.y,s*.185*power,t);}else{burst(b.cx,b.cy,s,t-370,'psychic',3,power);bs.slice(1).forEach((r,i)=>burst(r.cx,r.cy,s,t-370-i*80,'psychic',i+5,power*.5));area.forEach(r=>tileRing(r,s,t-370,'#c6a9ff'));}}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#fff5ee',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.23:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function arc(x,y,rx,ry,from,to,color,width,alpha){
 if(alpha<=0||rx<=0||ry<=0)return;const pts=[];const n=24;for(let i=0;i<=n;i++){const th=mix(from,to,i/n);pts.push([x+Math.cos(th)*rx,y+Math.sin(th)*ry]);}line(pts,color,width,alpha);
}
function iceShard(x,y,k,angle,alpha=1){
 if(k<=0||alpha<=0)return;const ca=Math.cos(angle),sa=Math.sin(angle),p=(u,v)=>[x+u*k*ca-v*k*sa,y+u*k*sa+v*k*ca];
 poly([p(0,-1),p(.43,-.25),p(.25,.68),p(-.36,.98),p(-.48,-.10)],'#8bdbed','#e6fbff',Math.max(.7,k*.075),alpha);
 poly([p(0,-1),p(.43,-.25),p(.04,.69),p(-.10,-.18)],'#d9faff',null,1,alpha*.95);
 poly([p(-.10,-.18),p(.04,.69),p(-.36,.98),p(-.48,-.10)],'#4397c5',null,1,alpha*.88);
}
function rock(x,y,k,ang,alpha=1,cold=false){
 if(k<.1||alpha<=0)return;const c=Math.cos(ang),s=Math.sin(ang),p=(a,b)=>[x+k*(a*c-b*s),y+k*(a*s+b*c)];
 poly([p(-.9,-.15),p(-.2,-.8),p(.67,-.55),p(.9,.22),p(.08,.72),p(-.68,.46)],cold?'#668892':'#8c735a',cold?'#a7c1ca':'#c3ab85',Math.max(.7,k*.07),alpha);
 poly([p(-.9,-.15),p(-.2,-.8),p(.67,-.55),p(.17,.02)],cold?'#b4d2d7':'#d0b38b',null,1,alpha);
 poly([p(.17,.02),p(.67,-.55),p(.9,.22),p(.08,.72)],cold?'#41616e':'#615143',null,1,alpha);
}
function snowBurst(x,y,s,age,power=1){
 if(age<0||age>=560)return;
 const p=age/560,q=ease(p),alpha=1-p;
 ellipse(x,y,s*(.16+q*.45)*power,s*(.16+q*.35)*power,null,'#d7f8ff',Math.max(.8,s*.033*alpha),alpha*.85);
 for(let i=0;i<13;i++){const ph=i*TAU/13+noise(i)*.45,dist=s*(.10+q*(.28+noise(i+9)*.39))*power,xx=x+Math.cos(ph)*dist,yy=y+Math.sin(ph)*dist*.8+s*.11*p*p;
   if(i%3===0)star(xx,yy,s*.08*(1-p)*power,alpha,'#efffff',ph);
   else iceShard(xx,yy,s*(.048+noise(i+2)*.04)*(1-p)*power,ph+PI/2,alpha);
 }
}
function frostJaws(x,y,s,t,power){
 if(t<0||t>=410)return;
 const q=clamp(t/250),open=t<250?mix(.38,.09,smooth(q)):.09+smooth((t-250)/160)*.14;
 const a=smooth(t/95)*(1-smooth((t-270)/140)),r=s*.39*power;
 for(const side of [-1,1]){
  const pts=[],inner=[];
  for(let i=0;i<=22;i++){const th=PI*i/22;pts.push([x+Math.cos(th)*r,y+side*(open*s+Math.sin(th)*r*.19)]);}
  for(let i=22;i>=0;i--){const th=PI*i/22;inner.push([x+Math.cos(th)*r*.94,y+side*(open*s-Math.sin(th)*r*.025)]);}
  poly([...pts,...inner],'#76c6e8','#ddf8ff',Math.max(.8,s*.015),a*.92);
  for(let k=0;k<5;k++){const ph=PI*(k+1)/6,xx=x+Math.cos(ph)*r*.91,yy=y+side*open*s;const len=s*(k===1||k===3?.135:.082)*power;
   poly([[xx-s*.043,yy+side*s*.04],[xx+s*.043,yy+side*s*.04],[xx,yy-side*len]],'#c4f4ff','#f4ffff',Math.max(.7,s*.008),a);
   line([[xx,yy],[xx,yy-side*len*.7]],'#65b7dc',Math.max(.6,s*.007),a*.8);
  }
 }
}
function freezeCrystal(r,s,lift,alpha){
 if(alpha<=0)return;const x=r.cx,y=r.cy-lift-s*.035,w=s*.29,h=s*.32;
 // Facets are translucent; the unit stays visible inside the ice.
 const p=[[x-w,y-h*.45],[x-w*.65,y-h],[x+w*.57,y-h*.94],[x+w,y-h*.25],[x+w*.76,y+h*.73],[x-w*.62,y+h*.79]];
 poly(p,'#92dced52','#c6f7ff',Math.max(.9,s*.018),alpha*.88);
 poly([p[0],p[1],[x-.03*s,y-h*.45],[x-.06*s,y+h*.58],p[5]],'#bceeff42',null,1,alpha);
 poly([p[2],p[3],p[4],[x+.07*s,y+h*.58],[x+.1*s,y-h*.45]],'#379ec05b',null,1,alpha);
 line([[x-.06*s,y-h*.45],[x+.06*s,y+h*.58]],'#defdff',Math.max(.7,s*.011),alpha*.82);
}
function frostArmor(a,s,t,alpha,strong=false){
 if(alpha<=0)return;
 const y=a.cy+s*.30,r=s*.39;
 ellipse(a.cx,y,r,r*.25,null,'#c4f5ff',Math.max(.8,s*.024),alpha*.87);
 ellipse(a.cx,y,r*.79,r*.17,null,'#5eabc9',Math.max(.7,s*.012),alpha*.65);
 // Thin rotating plates rather than a solid glow over the sprite.
 for(let i=0;i<5;i++){const ph=t*.0023+i*TAU/5,x=a.cx+Math.cos(ph)*r,yy=a.cy+s*.08+Math.sin(ph)*s*.23;
   if(Math.sin(ph)<-.25)continue;
   const k=s*(strong?.10:.073),p=[[x,yy-k],[x+k*.65,yy-k*.25],[x+k*.53,yy+k*.59],[x,yy+k],[x-k*.53,yy+k*.59],[x-k*.65,yy-k*.25]];
   poly(p,'#83cef53c','#bdefff',Math.max(.7,s*.013),alpha*.85);line([[x,yy-k],[x,yy+k]],'#e3faff',Math.max(.6,s*.007),alpha*.42);
 }
 if(strong){for(let i=0;i<3;i++){const p=(t*.0011+i/3)%1;arc(a.cx,a.cy+s*.06,s*(.35+.10*p),s*(.42+.04*p),PI*.82,PI*1.83,'#b5efff',Math.max(.8,s*.016),alpha*(1-p)*.67);}}
}
function groundCracks(r,s,age,cold,seed,power){
 if(age<0||age>=1020)return;
 const p=age/1020,alpha=(1-smooth((p-.45)/.55)),q=ease(age/180),y=r.cy+s*.31;
 const x=r.cx,colors=cold?['#263f4c','#b0dfe8']:['#392a20','#d2ad80'];
 // Jagged radial cracks, restrained to the ground portion of each cell.
 for(let i=0;i<5;i++){const ph=i*TAU/5+noise(seed+i)*.75,pts=[[x,y]];for(let j=1;j<=4;j++){const d=s*.39*q*j/4,th=ph+(noise(seed+i*11+j)-.5)*.8;pts.push([x+Math.cos(th)*d,y+Math.sin(th)*d*.35]);}
  line(pts,colors[0],Math.max(1,s*.041*power),alpha*.92);line(pts,colors[1],Math.max(.7,s*.013*power),alpha*.82);
  const c=pts[2],z=ph+(i%2?1:-1)*.86;line([c,[c[0]+Math.cos(z)*s*.12*q,c[1]+Math.sin(z)*s*.062*q]],colors[0],Math.max(.7,s*.023),alpha*.76);
 }
}
function debris(r,s,age,cold,seed,power){
 if(age<0||age>=740)return;
 const p=age/740,q=ease(p),a=1-smooth((p-.42)/.58),y=r.cy+s*.30;
 for(let i=0;i<(cold?8:6);i++){
  const th=i*TAU/8+noise(seed+i)*.8,rr=s*(.06+q*(.15+noise(i+seed+8)*.21)),x=r.cx+Math.cos(th)*rr,
   yy=y+Math.sin(th)*rr*.3-Math.sin(PI*p)*s*(.14+noise(seed+i+2)*.34);
  const k=s*(.045+noise(i+5)*.04)*power*(1-p*.40);
  if(cold&&i%3===0)iceShard(x,yy,k*1.15,th+p*2,a);else rock(x,yy,k,th+p*2,a,cold);
 }
 for(let i=0;i<5;i++){const th=i*TAU/5+seed,rr=s*(.12+q*.25),x=r.cx+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.28-p*s*.12;ellipse(x,yy,s*(.045+.08*q),s*(.028+.045*q),cold?'#c3e7ed':'#bd9b72',null,1,a*.22);}
}
function shockwave(a,s,age,radius,cold,power){
 if(age<0||age>=570)return;const p=age/570,q=ease(p),alpha=(1-p),rr=s*(.16+q*(radius+.42));
 const y=a.cy+s*.31,col=cold?'#c5f1ff':'#e5c396';
 ellipse(a.cx,y,rr,rr*.46,null,cold?'#80bfd8':'#af8b60',Math.max(.8,s*.095*alpha*power),alpha*.35);
 ellipse(a.cx,y,rr,rr*.46,null,col,Math.max(.8,s*.035*alpha*power),alpha*.88);
 const r2=rr*.73;ellipse(a.cx,y,r2,r2*.46,null,col,Math.max(.7,s*.016),alpha*.62);
 if(p<.19)ellipse(a.cx,y,s*.52*q,s*.15*q,cold?'#e7fbff':'#f1deb2',null,1,(1-p/.19)*.55);
}

renderers['swinub']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Swinub'?.82:j.name==='Piloswine'?1:1.13;
if(m==='colmillo-hielo'){const age=t-350;motion(j,t<120?-dir*s*.08*Math.sin(PI*t/120):t<350?dir*s*.40*smooth((t-120)/230):dir*s*.40*(1-smooth(age/330)),0);frostJaws(b.cx,b.cy-s*.02,s,t-100,power);if(age>=0){if(age<600)freezeCrystal(b,s,0,1-smooth((age-420)/180));snowBurst(b.cx,b.cy-s*.01,s,age,power);if(age<3000)frostArmor(a,s,t,1-smooth((age-2700)/300));}}
else{const ultimate=m==='planca-corpulenta',radius=ultimate?2:1,impact=ultimate?450:260,age=t-impact;if(t<impact)motion(j,0,-s*(ultimate?.42:.14)*Math.sin(PI*t/impact));shockwave(a,s,age,radius,ultimate,power);area.forEach((r,i)=>{const local=age-Math.hypot(r.cx-a.cx,r.cy-a.cy)/s*55;if(local>=0&&local<1020){groundCracks(r,s,local,ultimate,i*9+1,power);debris(r,s,local,ultimate,i*17+2,power);}});if(ultimate&&t<3000)frostArmor(a,s,t,t<=1000?1:clamp(1-(t-1000)/2000),true);}
};
}
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rotation=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function poly(points,fill,stroke=null,width=1,alpha=1){
 if(points.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}ctx.restore();
}
function line(points,color,width=1,alpha=1){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function noise(i){const v=Math.sin(i*12.9898+7.13)*43758.5453;return v-Math.floor(v);}
function star(x,y,r,alpha,fill='#fff5ee',phase=0){
 if(alpha<=0||r<=0)return;const pts=[];
 for(let i=0;i<8;i++){const z=i*PI/4+phase;const k=i%2?r*.23:r;pts.push([x+Math.cos(z)*k,y+Math.sin(z)*k]);}
 poly(pts,fill,null,1,alpha);
}
function arc(x,y,rx,ry,from,to,color,width,alpha){
 if(alpha<=0||rx<=0||ry<=0)return;const pts=[];const n=24;for(let i=0;i<=n;i++){const th=mix(from,to,i/n);pts.push([x+Math.cos(th)*rx,y+Math.sin(th)*ry]);}line(pts,color,width,alpha);
}
function slash(x,y,s,t,angle,kind,power=1){
 if(t<0||t>=300)return;
 const q=clamp(t/110),fade=1-smooth((t-110)/190),span=s*.53*power,c=Math.cos(angle),sn=Math.sin(angle),p=(u,v)=>[x+u*c-v*sn,y+u*sn+v*c];
 const start=-.76,end=mix(-.40,1.08,ease(q)),outer=[],inner=[];
 for(let i=0;i<=26;i++){const u=mix(start,end,i/26),v=(u*u*.36-.23)*span;outer.push(p(u*span,v));}
 for(let i=26;i>=0;i--){const u=mix(start,end,i/26),v=(u*u*.36-.23)*span+Math.sin(PI*i/26)*s*.13*power;inner.push(p(u*span,v));}
 const col=kind==='ghost'?'#d9b2ff':'#eec0d4',deep=kind==='ghost'?'#5c368c':'#712b53';
 poly([...outer,...inner],deep,null,1,fade*.88);
 line(outer,kind==='ghost'?'#9363cf':'#a74d7b',Math.max(.7,s*.063*fade),fade*.78);
 line(outer,col,Math.max(.7,s*.024*fade),fade*.98);
}
function shard(x,y,k,th,alpha,kind){
 const c=Math.cos(th),s=Math.sin(th),p=(u,v)=>[x+k*(u*c-v*s),y+k*(u*s+v*c)];
 poly([p(0,-1),p(.26,-.1),p(.04,.75),p(-.34,.1)],kind==='ghost'?'#cfa9ff':'#e5a0be',null,1,alpha);
}
function sparks(x,y,s,age,kind,seed=1,power=1){
 if(age<0||age>=460)return;
 const q=ease(age/460),a=1-age/460,r=s*(.10+q*.40)*power,light=kind==='ghost'?'#ddc1ff':'#f3adc9',deep=kind==='ghost'?'#9570d4':'#c36898';
 ellipse(x,y,r,r*.75,null,deep,Math.max(.8,s*.032*a),a*.68);
 if(age<130)star(x,y,s*.22*(1-age/130)*power,1-age/130,'#fff0f8',.5);
 for(let i=0;i<10;i++){let th=i*TAU/10+noise(seed+i)*.45,rr=s*(.09+q*(.20+noise(seed+i+6)*.36))*power,xx=x+Math.cos(th)*rr,yy=y+Math.sin(th)*rr*.75;
  if(i%3===0)star(xx,yy,s*.04*a*power,a,light,th);else shard(xx,yy,s*.078*a*power,th+PI/2,a,kind);
 }
}
function shadowFog(x,y,s,age,kind,intensity=1){
 if(age<0||age>=540)return;const p=age/540,q=ease(p),alpha=(1-smooth(p))*intensity;
 for(let i=0;i<7;i++){const a=i*TAU/7+noise(i+2)*.40,rr=s*(.10+q*.32),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.46-p*s*.11;
  ellipse(xx,yy,s*(.052+.075*q),s*(.035+.05*q),kind==='ghost'?'#7554ba':'#75365d',null,1,alpha*.45);
 }
}
function fintaPose(t,s,dir){
 const first=220,step=250,last=first+3*step;
 let x=0,y=0;
 if(t<100){x=-dir*s*.08*Math.sin(PI*t/100);}
 else if(t<first){const q=smooth((t-100)/(first-100));x=dir*s*.50*q;y=-s*.18*Math.sin(PI*q);}
 else if(t<last){const j=Math.floor((t-first)/step),q=(t-first-j*step)/step;
  x=dir*s*(.50-.24*Math.sin(PI*q));y=(j%2?1:-1)*s*.20*Math.sin(PI*q);
 }
 else if(t<last+320){x=dir*s*.50*(1-smooth((t-last)/320));y=-s*.14*Math.sin(PI*(t-last)/320);}
 return {x,y};
}
function darkPulse(a,s,age,power){
 if(age<0||age>=390)return;
 const p=age/390,q=ease(p),a1=1-smooth(p),r=s*(.15+q*1.35),y=a.cy+s*.20;
 // Low shadow front; a brighter magenta rim makes each wave legible.
 ellipse(a.cx,y,r,r*.78,'#3b1b4755',null,1,a1*.60);
 ellipse(a.cx,y,r,r*.78,null,'#422343',Math.max(.8,s*.11*power*a1),a1*.75);
 ellipse(a.cx,y,r,r*.78,null,'#c26caa',Math.max(.8,s*.042*power*a1),a1*.92);
 ellipse(a.cx,y,r*.76,r*.59,null,'#edb0d1',Math.max(.65,s*.018*power*a1),a1*.80);
 for(let i=0;i<9;i++){const th=i*TAU/9+noise(i)*.45,xx=a.cx+Math.cos(th)*r,yy=y+Math.sin(th)*r*.78;
  // Curled shadow wisps ride the expanding front, without covering the cards.
  arc(a.cx,y,r*.94,r*.73,th-.19,th+.08,'#512447',Math.max(.7,s*.10*power*a1),a1*.68);
  shard(xx,yy,s*.085*a1,th+PI/2,a1*.9,'dark');}
}
function darkTile(cell,s,age){
 if(age<0||age>=440)return;
 const r=rect(cell),p=age/440,q=ease(p),alpha=1-p;
 cell.classList.add('darkarea');
 ellipse(r.cx,r.cy+s*.31,s*(.14+.24*q),s*(.055+.10*q),null,'#ce85b7',Math.max(.7,s*.024),alpha*.85);
 shadowFog(r.cx,r.cy+s*.27,s*.68,age,'dark',alpha*.8);
}
function chargeShadow(a,s,t,alpha){
 if(alpha<=0)return;
 const r=s*.36,y=a.cy+s*.30;
 ellipse(a.cx,y,r,r*.29,'#60284b30','#d68ab7',Math.max(.8,s*.02),alpha*.85);
 for(let i=0;i<6;i++){const p=(t*.003+i/6)%1,th=i*TAU/6+t*.008,x=a.cx+Math.cos(th)*r*(1-p*.45),yy=y+Math.sin(th)*r*.25-p*s*.45;shard(x,yy,s*.055,th,p*(1-p)*4*alpha,'dark');}
}
function heal(a,s,age,power){
 if(age<0||age>=770)return;
 const p=age/770,f=1-smooth(p),q=ease(p);
 ellipse(a.cx,a.cy+s*.30,s*(.25+.13*q),s*(.08+.05*q),null,'#a4e7a5',Math.max(.8,s*.022),f*.84);
 for(let i=0;i<9;i++){const z=(p+i*.16)%1,x=a.cx+(noise(i+16)-.5)*s*.63,y=a.cy+s*.30-z*s*.68;
  const alpha=Math.sin(PI*z)*f;
  if(i%3===0){const k=s*.047*power;line([[x-k,y],[x+k,y]],'#c5ffd0',Math.max(.8,s*.018),alpha);line([[x,y-k],[x,y+k]],'#c5ffd0',Math.max(.8,s*.018),alpha);}
  else star(x,y,s*.049*power,alpha,i%2?'#b9ffbf':'#ecfff0',0);
 }
}

renderers['zorua']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const power=j.name==='Zorua'?.82:1.1,x=b.cx,y=b.cy-s*.03;
if(m==='finta'){const pose=fintaPose(t,s,dir);motion(j,pose.x,pose.y);if(t<220)chargeShadow(a,s,t,smooth(t/220)*.55);for(let i=0;i<4;i++){const age=t-220-i*250;slash(x,y+(i%2?.09:-.06)*s,s,age,dir*[-.62,.72,-.93,.23][i],'dark',power);sparks(x,y,s*.82,age,'dark',i*19+5,power);shadowFog(x,y+s*.17,s*.72,age,'dark',.78);}}
else if(m==='garra-umbria'){const age=t-350;motion(j,dir*s*.59*(t<350?smooth((t-120)/230):1-smooth(age/350)),0);if(t<350)chargeShadow(a,s,t,.75*smooth(t/200));for(let i=0;i<3;i++)slash(x+(i-1)*s*.125,y+(i-1)*s*.07,s,t-290-i*16,dir*(-1.04),'ghost',power*1.18);sparks(x,y,s,age,'ghost',13,power*1.13);shadowFog(x,y+s*.18,s,age,'ghost',.8);}
else{if(t<210)chargeShadow(a,s,t,smooth(t/210));for(let i=0;i<3;i++){const age=t-210-i*200;darkPulse(a,s,age,power);for(const r of area)darkTile({r,classList:{add(){}}},s,age-Math.hypot(r.cx-a.cx,r.cy-a.cy)/s*45);bs.forEach((r,k)=>sparks(r.cx,r.cy,s*.72,age-k*80,'dark',k*28+i*7,power*.93));}if(t>=910)heal(a,s,t-910,power);}
};
}
// Arbok: ácido líquido, agujas de veneno y mirada en cono.
// Solo dibuja; el daño, curación, veneno, debuffs y selección pertenecen al motor.
{
function ellipse(x,y,rx,ry,fill,stroke,width=1,alpha=1,rot=0){
 if(rx<=0||ry<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}ctx.restore();
}
function poly(pts,fill,stroke,width=1,alpha=1){
 if(alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}ctx.restore();
}
function line(pts,color,width=1,alpha=1){
 if(alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.restore();
}
function noise(i){const n=Math.sin(i*12.9898+7.13)*43758.5453;return n-Math.floor(n);}
function splash(r,s,age,power=1){
 if(age<0||age>620)return;const q=age/620,fade=1-q,x=r.cx,y=r.cy+s*.18;
 ellipse(x,y+s*.12,s*(.13+.28*ease(q)),s*(.035+.08*ease(q)),'#74518c', '#c193ec',s*.015,fade*.56);
 for(let i=0;i<11;i++){const angle=i*TAU/11+.29,k=.12+noise(i)*.27,dx=Math.cos(angle)*s*k*ease(q),dy=Math.sin(angle)*s*k*.55*q-s*.25*Math.sin(PI*q);const rad=s*(.028+noise(i+9)*.025)*fade*power;ellipse(x+dx,y+dy,rad,rad*1.25,i%3===0?'#b8e288':'#a35ad3','#67348c',Math.max(.7,s*.012),fade);if(i%3===0)ellipse(x+dx-rad*.19,y+dy-rad*.3,rad*.3,rad*.27,'#f1ffd0',null,0,fade*.8);}
}
function mouth(a,dir){
 const sp=a.el?.querySelector('.unit-sprite'),r=sp?.getBoundingClientRect?.();
 // Native sprite stays untouched; originate high on the side facing the target.
 return r?.width&&r?.height?{x:r.left+r.width*(dir>0?.69:.31),y:r.top+r.height*.33}:{x:a.cx+dir*a.w*.22,y:a.cy-a.h*.17};
}
function acidBall(x,y,s,t,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const k=s*(.115+.014*Math.sin(t*.05));
 ellipse(-k*.6,0,k*1.08,k*.63,'#8248b5',null,0,.62);
 ellipse(0,0,k,k*.83,'#b568d7','#5c347d',s*.018,.98);
 ellipse(k*.15,-k*.1,k*.68,k*.58,'#b2d470',null,0,.88);
 ellipse(-k*.15,-k*.34,k*.35,k*.16,'#ebffd0',null,0,.9);ctx.restore();
}
function needle(x,y,s,angle,alpha){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 line([[-s*.29,0],[-s*.08,0]],'#bb88ef',s*.038,alpha*.65);
 poly([[-s*.13,-s*.035],[s*.14,0],[-s*.13,s*.035],[-s*.065,0]],'#ad70db','#563479',Math.max(.7,s*.012),alpha);
 line([[-s*.08,0],[s*.11,0]],'#e9d8ff',Math.max(.7,s*.012),alpha);
 ctx.restore();
}
function healParticles(a,s,t){
 if(t<0||t>950)return;for(let i=0;i<8;i++){const age=t-i*45;if(age<0||age>620)continue;const q=age/620,r=s*(.035-.016*q),x=a.cx+(noise(i+13)-.5)*s*.63,y=a.cy+s*.29-q*s*.62;line([[x-r,y],[x+r,y]],'#bfeeb0',Math.max(1,s*.016),1-q);line([[x,y-r],[x,y+r]],'#bfeeb0',Math.max(1,s*.016),1-q);}
}
function eye(r,s,alpha,scale=1){
 const x=r.cx,y=r.cy+s*.04,rx=s*.19*scale,ry=s*.085*scale;
 if(alpha<=0)return;
 poly([[x-rx,y],[x-rx*.48,y-ry*.78],[x,y-ry],[x+rx*.48,y-ry*.78],[x+rx,y],[x+rx*.48,y+ry*.78],[x,y+ry],[x-rx*.48,y+ry*.78]],'#684875','#e9c4a0',Math.max(1,s*.017),alpha);
 ellipse(x,y,ry*.68,ry*.85,'#eec987',null,0,alpha);
 poly([[x,y-ry*.86],[x+ry*.20,y],[x,y+ry*.86],[x-ry*.20,y]],'#3a2449',null,0,alpha);
}
renderers.arbok=(j,t,a,b,bs,area)=>{
 const s=Math.max(18,Math.min(a.w,a.h)),dir=j.dir||Math.sign(b.cx-a.cx)||1,origin=mouth(a,dir),dest={x:b.cx,y:b.cy+s*.02};
 const angle=Math.atan2(dest.y-origin.y,dest.x-origin.x);
 if(j.id==='bomba-acida'){
  if(t<250){const q=clamp(t/250),x=mix(origin.x,dest.x,q),y=mix(origin.y,dest.y,q)-Math.sin(PI*q)*s*.12;motion(j,dir*Math.sin(PI*q)*s*.045,0);
   for(let i=1;i<=5;i++){const z=Math.max(0,q-i*.065);ellipse(mix(origin.x,dest.x,z),mix(origin.y,dest.y,z)-Math.sin(PI*z)*s*.12,s*(.042-i*.004),s*(.036-i*.003),'#ad6ccc',null,0,.54-i*.067);}
   acidBall(x,y,s,t,angle);
  }else splash(b,s,t-250,1.1);
  if(j.heal)healParticles(a,s,t-220);
 }else if(j.id==='picotazo-veneno'){
  const flight=clamp(Math.hypot(dest.x-origin.x,dest.y-origin.y)*.65,180,430);
  if(t<flight){const q=clamp(t/flight),x=mix(origin.x,dest.x,q),y=mix(origin.y,dest.y,q);needle(x,y,s,angle,1);ellipse(origin.x,origin.y,s*.038,s*.038,'#edc9ff',null,0,(1-q)*.7);}
  else splash(b,s*.68,t-flight,.85);
 }else{
  // Discrete cells follow the exact horizontal cone used by the engine.
  const wave=clamp(t/480),fade=1-smooth((t-660)/440);
  if(t<1000){const f=Math.min(1,t/80)*(1-smooth((t-820)/180));ellipse(a.cx,a.cy+s*.27,s*.36,s*.14,null,'#e4bc83',s*.026,f*.86);ellipse(a.cx,a.cy+s*.27,s*.29,s*.10,null,'#b995d8',s*.013,f*.68);
   for(let i=0;i<3;i++){const q=(t-i*100)/520;if(q>0&&q<1)ellipse(origin.x+dir*s*.19*ease(q),origin.y,s*(.08+.38*q),s*(.04+.23*q),null,'#e6c6a9',s*.018,Math.sin(PI*q)*.76);}
  }
  for(const r of area){const distance=Math.abs(r.cx-a.cx),delay=Math.max(0,distance/s-1)*110,local=t-delay;if(local<0||local>980)continue;const alpha=smooth(local/120)*(1-smooth((local-420)/560));const pad=.13*r.w;
   poly([[r.x+pad,r.cy-s*.25],[r.x+r.w-pad,r.cy-s*.25],[r.x+r.w-pad,r.cy+s*.33],[r.x+pad,r.cy+s*.33]],'#77508d','#d5a5df',Math.max(.65,s*.01),alpha*.24);
   eye(r,s,alpha*.68,.90);
  }
  bs.forEach((r,i)=>{
   const age=t-i*100;if(age<0)return;
   if(age<950){const q=clamp(age/950);eye(r,s,(1-q)*.90,1+.17*Math.sin(PI*q));ellipse(r.cx,r.cy+s*.31,s*(.19+.13*ease(q)),s*.085,null,'#e5bf91',s*.021,(1-q)*.77);}
   // A small violet ring indicates the remaining attack debuff without obscuring HP or the sprite.
   if(age>=950&&age<5000)ellipse(r.cx,r.cy+s*.31,s*.23,s*.07,null,'#c7a2dc',s*.012,Math.min(1,(5000-age)/300)*(.27+.12*Math.sin(age*.009)));
  });
 }
};
}

// Nuevas familias: geometría dibujada en tiempo real sobre las casillas reales.
{
const palette={fire:['#b03a27','#ff8138','#ffeaa3'],ghost:['#572a8f','#ab71e5','#e9d8ff'],ice:['#3b83ad','#9ce6f3','#effbff'],leaf:['#357a49','#91d56b','#e6ee9e']};
function ring(x,y,r,h,c,alpha,width=2){
 if(alpha<=0||r<=0||h<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,TAU);ctx.stroke();ctx.restore();
}
function shard(x,y,r,ang,colors,alpha,kind){
 if(alpha<=0||r<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=clamp(alpha);
 ctx.beginPath();ctx.moveTo(-r*.7,0);ctx.quadraticCurveTo(-r*.2,-r*.48,r,0);ctx.quadraticCurveTo(-r*.1,r*.48,-r*.7,0);ctx.closePath();
 ctx.fillStyle=colors[1];ctx.fill();ctx.strokeStyle=colors[0];ctx.lineWidth=Math.max(.6,r*.12);ctx.stroke();
 ctx.beginPath();ctx.moveTo(-r*.4,0);ctx.lineTo(r*.68,0);ctx.strokeStyle=colors[2];ctx.lineWidth=Math.max(.7,r*.12);ctx.stroke();ctx.restore();
}
function burst(r,s,age,col,power=1){
 if(age<0||age>570)return;const q=age/570,a=1-q;
 ring(r.cx,r.cy+s*.18,s*(.08+q*.5)*power,s*(.055+q*.22)*power,col[1],a,2*power);
 for(let i=0;i<12;i++){let ang=i*2.39996,rr=s*(.12+q*.55)*power;shard(r.cx+Math.cos(ang)*rr,r.cy+Math.sin(ang)*rr*.7-q*s*.12,s*.07*power*(1-q*.5),ang+q*4,col,a);}
}
function slash(r,s,age,col,angle=0,power=1){
 if(age<0||age>480)return;const q=age/480;ctx.save();ctx.translate(r.cx,r.cy);ctx.rotate(angle);ctx.globalAlpha=Math.sin(Math.PI*q);
 ctx.beginPath();ctx.moveTo(-s*.5*power,-s*.28);ctx.bezierCurveTo(s*.1,-s*.7*power,s*.6*power,-s*.12,s*.52*power,s*.15);ctx.quadraticCurveTo(s*.2,s*.47*power,-s*.5*power,s*.26);ctx.quadraticCurveTo(s*.47*power,0,-s*.5*power,-s*.28);ctx.fillStyle=col[1];ctx.fill();ctx.strokeStyle=col[2];ctx.lineWidth=s*.027;ctx.stroke();ctx.restore();
}
function missile(a,b,s,t,d,col,kind,delay=0){
 const q=(t-delay)/d;if(q<0||q>1)return;
 let angle=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 for(let k=5;k>=0;k--){let p=clamp(q-k*.07);const x=mix(a.cx,b.cx,p),y=mix(a.cy,b.cy,p)-Math.sin(p*PI)*s*.13;shard(x,y,s*(.17-k*.02),angle,col,(1-k*.13),kind);}
}
function shield(r,s,t,col){
 if(t<0||t>3900)return;const a=Math.min(1,t/180,(3900-t)/300);ring(r.cx,r.cy+s*.24,s*.41,s*.15,col[1],a*.9,s*.027);ring(r.cx,r.cy+s*.23,s*.35,s*.11,col[2],a*.65,s*.011);
 for(let k=0;k<6;k++){let ang=k*TAU/6+t*.002;shard(r.cx+Math.cos(ang)*s*.35,r.cy+s*.1+Math.sin(ang)*s*.19,s*.085,ang,col,a*.7);}
}
// Las cinco hojas comparten exactamente la forma y el tamaño relativo de la previa.
function leafeonHoja(x,y,angle,alpha,k){
 if(alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k,k);ctx.globalAlpha=clamp(alpha);
 const grad=ctx.createLinearGradient(-24,-9,24,9);grad.addColorStop(0,'#1b7535');grad.addColorStop(.52,'#67c34d');grad.addColorStop(1,'#c7eb74');
 ctx.shadowColor='#327b36';ctx.shadowBlur=4*k;ctx.beginPath();ctx.moveTo(-25,0);ctx.bezierCurveTo(-11,-15,11,-14,27,0);ctx.bezierCurveTo(13,10,-8,14,-25,0);ctx.closePath();ctx.fillStyle=grad;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#286d39';ctx.lineWidth=1.5;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-22,0);ctx.quadraticCurveTo(2,2,23,0);ctx.strokeStyle='#e1f19a';ctx.lineWidth=1.4;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-7,1);ctx.lineTo(3,-7);ctx.moveTo(4,1);ctx.lineTo(10,6);ctx.strokeStyle='#e5f7ac99';ctx.lineWidth=1;ctx.stroke();ctx.restore();
}
function leafeonCentro(r){
 const sp=r.el?.querySelector('.unit-sprite'), sr=sp?.getBoundingClientRect?.();
 const h=sr?.height>0?sr.height:Math.min(r.w,r.h)*.65;
 return {x:sr?.width>0?sr.left+sr.width/2:r.cx,y:sr?.height>0?sr.top+sr.height*.62:r.cy+r.h*.13,h};
}
function hojaChispa(r,t,h){
 if(t<0||t>220)return;
 const q=t/220,p=leafeonCentro(r);ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=(1-q)*.8;ctx.strokeStyle='#f9ffc7';ctx.lineWidth=Math.max(1,h*.023);
 for(let i=0;i<6;i++){const a=i*TAU/6+.3;ctx.beginPath();ctx.moveTo(Math.cos(a)*h*(.10+.23*q),Math.sin(a)*h*(.10+.21*q));ctx.lineTo(Math.cos(a)*h*(.20+.38*q),Math.sin(a)*h*(.20+.33*q));ctx.stroke();}
 ctx.restore();
}
function hojaAfiladaVfx(j,t,a,b){
 const p=leafeonCentro(a),v=leafeonCentro(b),h=p.h,k=.68*h/92,dx=v.x-p.x,dy=v.y-p.y;
 const angle=Math.atan2(dy/.67,dx),ox=Math.cos(angle),oy=Math.sin(angle)*.67;
 const origin={x:p.x+ox*h*.29,y:p.y+oy*h*.29};
 // Se abre en abanico compacto, espera y regresa: exactamente cinco hojas.
 const distance=Math.max(h*1.6,Math.hypot(dx,dy)*2.12);
 function point(i,t){
  if(t<65||t>=1260)return null;
  let q,alpha=1,turn=0;
  if(t<425){q=smooth((t-65)/360);alpha=clamp((t-65)/55);}
  else if(t<800){q=1+Math.sin((t-425)/375*PI)*.016;turn=smooth((t-700)/100);}
  else{q=1-smooth((t-800)/460);turn=1;alpha=clamp((1260-t)/92);}
  const theta=angle+(i-2)*.25,ux=Math.cos(theta),uy=Math.sin(theta)*.67;
  return {x:origin.x+ux*distance*q,y:origin.y+uy*distance*q,angle:Math.atan2(uy,ux)+turn*PI,alpha};
 }
 if(!window.EscudosEsfera&&j.u.escudoActual>0){
  const f=clamp(t/120)*clamp((1550-t)/300);
  if(f>0){ctx.save();ctx.globalAlpha=f*.65;const g=ctx.createRadialGradient(p.x,p.y,h*.1,p.x,p.y,h*.66);g.addColorStop(0,'#bdf18b00');g.addColorStop(.78,'#9bdf5730');g.addColorStop(1,'#b3ed63a0');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(p.x,p.y,h*.66,h*.60,0,0,TAU);ctx.fill();ctx.strokeStyle='#c9f78c';ctx.lineWidth=Math.max(1,h*.02);ctx.stroke();ctx.restore();}
 }
 hojaChispa(b,t-245,h);hojaChispa(b,t-1020,h);
 for(let i=0;i<5;i++){
  const q=point(i,t);if(!q)continue;
  const prev=(t<425||t>=800)?point(i,t-36):null;
  if(prev){ctx.save();ctx.globalAlpha=q.alpha*.35;ctx.strokeStyle='#baf082';ctx.lineWidth=Math.max(1,h*.037);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.restore();}
  leafeonHoja(q.x,q.y,q.angle,q.alpha,k);
 }
}
function hojaAgudaVfx(j,t,a,b,bs){
 const p=leafeonCentro(a),h=p.h,k=.68*h/92;
 // La casilla lógica ya es la de destino. La transición del sprite vuelve
 // visualmente al origen capturado antes de mover y salta en 205 ms.
 const q=smooth(t/205),dx=(j.a.cx-a.cx)*(1-q),dy=(j.a.cy-a.cy)*(1-q)-Math.sin(q*PI)*h*29/92;
 const desired=(j.flipInicial||1)*giroLateralFactor(t);
 const base=flipSprite(j.u);
 moveSprite(j,j.u,dx,dy,undefined,desired*base);
 const alpha=clamp(t/65)*clamp((1485-t)/150),turn=t*.011*(Math.sign(b.cx-j.a.cx)||1),dir=Math.sign(b.cx-j.a.cx)||1;
 const rx=105*h/92*(.83+.17*smooth(t/140)),ry=rx*.70,cx=p.x+dx,cy=p.y+dy;
 if(alpha>0)for(let i=0;i<5;i++){
  const theta=turn+i*TAU/5+.13;
  ctx.save();ctx.lineCap='round';
  for(let n=0;n<12;n++){const u=n/12,v=(n+1)/12,a0=theta-dir*.65*(1-u),a1=theta-dir*.65*(1-v);
   ctx.beginPath();ctx.moveTo(cx+rx*Math.cos(a0),cy+ry*Math.sin(a0));ctx.lineTo(cx+rx*Math.cos(a1),cy+ry*Math.sin(a1));ctx.globalAlpha=alpha*u*.30;ctx.strokeStyle='#81db69';ctx.lineWidth=(1+3*u)*h/92;ctx.stroke();}
  ctx.restore();leafeonHoja(cx+rx*Math.cos(theta),cy+ry*Math.sin(theta),Math.atan2(dir*ry*Math.cos(theta),-dir*rx*Math.sin(theta)),alpha,k);
 }
 bs.forEach((r,i)=>hojaChispa(r,t-265-i*80,h));
}
// Cuchilla Solar: versión V7 aprobada. Coordenadas relativas al sprite real.
function cuchillaSolarVfx(j,t,a,b,bs){
 const hitTime=1575;
 // El mismo perfil de aceleración que en la previa (105 ms de barrido).
 const smoothSolar=x=>{x=clamp(x);return x*x*(3-2*x)};
 const p=leafeonCentro(a),h=Math.max(18,p.h),k=h/92;
 const targetRects=bs.length?bs:[b];
 const far=targetRects.reduce((best,r)=>Math.hypot(r.cx-a.cx,r.cy-a.cy)>Math.hypot(best.cx-a.cx,best.cy-a.cy)?r:best,targetRects[0]);
 const end=leafeonCentro(far);
 const dir=Math.sign(end.x-p.x)||flipSprite(j.u);
 const strike=clamp((t-1470)/105)**1.65,recover=smoothSolar((t-hitTime)/420);
 const lunge=22*strike*(1-recover);
 const lift=7*smoothSolar((t-1130)/280)*(1-strike);
 // leafeonCentro is sampled after the previous frame's transform is cleared.
 // The orb and the rising beam have the exact same fixed anchor.
 const floorY=p.y+h*.38;
 const pivot={x:dir*mix(11,24,strike)+dir*lunge,y:-mix(96,50,strike)};
 const target={x:(end.x-p.x)/k,y:(end.y-floorY)/k};
 const sameRow=Math.abs(far.cy-a.cy)<Math.min(a.h,far.h)*.35;
 const angleFinal=sameRow?0:Math.atan2(target.y-pivot.y,dir*(target.x-pivot.x));
 // Dos casillas de longitud visual mínima, independientemente del tamaño
 // del sprite. No se crean objetivos ni impactos en la prolongación.
 const cellSpan=Math.hypot(a.w*Math.cos(angleFinal),a.h*Math.sin(angleFinal));
 const minBeamLength=2*cellSpan/k;
 const hitLength=Math.max(minBeamLength,Math.hypot(target.x-pivot.x,target.y-pivot.y)+28);
 const available=Math.max(35,(floorY-96*k-8)/k);
 const raiseLength=Math.min(255,Math.max(145,hitLength*1.18),available);
 const s={pivot,dir,strike,angle:mix(-PI/2,angleFinal,strike),raiseLength,hitLength};
 // Move only for the short attack pose, never change the physical cell.
 if(t<1995)motion(j,dir*lunge*k,-lift*k);
 ctx.save();ctx.translate(p.x,floorY);ctx.scale(k,k);
 // Local versions of the exact V7 effects.
 const ease=smoothSolar;
 function glow(x,y,r,alpha,inner='#fffce0'){
 if(r<=0||alpha<=0)return; ctx.save();ctx.globalAlpha=clamp(alpha);let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,inner);g.addColorStop(.24,'#f8ed90');g.addColorStop(.55,'#95d84868');g.addColorStop(1,'#80bf4e00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}
function leaf(x,y,angle,size,alpha){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.moveTo(-14,0);ctx.quadraticCurveTo(-1,-10,15,0);ctx.quadraticCurveTo(0,8,-14,0);ctx.fillStyle='#9dd95c';ctx.fill();ctx.strokeStyle='#e7f6aa';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(12,0);ctx.stroke();ctx.restore();
}
function seed(i){const q=Math.sin(i*12.9898+78.233)*43758.5453;return q-Math.floor(q)}
function star(x,y,r,color,alpha=1){
 if(r<.1)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,sz=i%2?r*.27:r;const px=x+Math.cos(a)*sz,py=y+Math.sin(a)*sz;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}
 ctx.closePath();ctx.fill();ctx.restore();
}
function charge(s,t){
 if(t<90||t>=1120)return;
 const power=ease(clamp((t-90)/365))*ease(clamp((1120-t)/80)),x=s.pivot.x,y=s.pivot.y,r=5+16*power;
 glow(x,y,36+22*power,power*.85);
 ctx.save();
 for(let i=0;i<20;i++){
   const k=((t-90)*.0019+i*.137)%1,a=seed(i+77)*TAU+k*.93,rr=(42+seed(i+6)*44)*(1-k)+r;
   const xp=x+Math.cos(a)*rr,yp=y+Math.sin(a)*rr*.83,p=Math.sin(Math.PI*k)*power;
   ctx.globalAlpha=p*.7;ctx.strokeStyle=i%3===0?'#fdf8b1':'#c6f18c';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(xp,yp);ctx.lineTo(xp+Math.cos(a)*8*(1-k),yp+Math.sin(a)*8*(1-k));ctx.stroke();
   ctx.globalAlpha=1;star(xp,yp,(2.3+seed(i+9)*2.1)*p,i%3===0?'#fff5b4':'#bcf084',p);
 }
 ctx.globalAlpha=power*.7;ctx.strokeStyle='#d2f39b';ctx.lineWidth=1.3;ctx.setLineDash([6,8]);ctx.lineDashOffset=-t*.035;ctx.beginPath();ctx.arc(x,y,r*1.6,0,TAU);ctx.stroke();ctx.setLineDash([]);
 ctx.globalAlpha=power;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffe4');g.addColorStop(.52,'#f8ed95');g.addColorStop(1,'#a5e15a');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();star(x,y,r*.68,'#ffffe4');ctx.restore();
}
function beamAt(s,t,angle,length,alpha,ghost=false){
 ctx.save();ctx.translate(s.pivot.x,s.pivot.y);ctx.scale(s.dir,1);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha);
 const retract=ease(clamp((t-hitTime-95)/260)),x0=retract*length,x1=length,span=x1-x0;
 if(span<=.1){ctx.restore();return;}
 // Same chromatic bands as the project's Rayo Solar effect.
 const widthScale=1.42*clamp(length/66,.22,1);
 const bands=[{r:32,c:'#90e65a',a:.12},{r:22,c:'#62d653',a:.66},{r:15,c:'#b7f36b',a:.97},{r:10,c:'#f6ef95',a:1},{r:4.7,c:'#fffce5',a:1}];
 function boundary(u,r,sign){
  const x=mix(x0,x1,u),world=x/Math.max(1,length);
  const taper=(.5+.5*ease(clamp(world/.07)))*(.5+.5*ease(clamp((1-u)/.04)));
  const wobble=.90+.06*Math.sin(x*.075-t*.027)+.045*Math.sin(x*.16+t*.019);
  return [x,1.2*Math.sin(x*.032-t*.024)*Math.sin(Math.PI*world)+sign*r*taper*wobble*widthScale];
 }
 for(const band of bands){
  ctx.globalAlpha=clamp(alpha)*band.a;ctx.fillStyle=band.c;ctx.beginPath();
  for(let i=0;i<=36;i++){const xy=boundary(i/36,band.r,-1);i?ctx.lineTo(...xy):ctx.moveTo(...xy)}
  for(let i=36;i>=0;i--)ctx.lineTo(...boundary(i/36,band.r,1));ctx.closePath();ctx.fill();
 }
 if(!ghost&&length>35){
  ctx.lineCap='round';
  for(let i=0;i<28;i++){
   const u=((t*.0044+i*.083)%1),x=x0+u*span,yy=(i%2?-1:1)*(4+seed(i+45)*21),l=9+seed(i+68)*33;
   ctx.globalAlpha=alpha*.68;ctx.strokeStyle=i%3===0?'#ffffdf':'#bdf385';ctx.lineWidth=i%3===0?2.3:1.6;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(Math.min(x1,x+l),yy);ctx.stroke();
  }
  ctx.globalAlpha=alpha;
  for(let i=0;i<24;i++){
   const u=((t*.0017+i*.117)%1),x=x0+u*span,yy=(i%2?-1:1)*(18+seed(i+99)*28+6*Math.sin(t*.015+i)),life=Math.sin(Math.PI*u);
   star(x,yy,(2.4+3.1*seed(i+23))*life,'#ebffa4',life*.8);
  }
  if(retract===0){ctx.strokeStyle='#efffc2';ctx.lineWidth=2;ctx.globalAlpha=alpha*.78;ctx.beginPath();ctx.ellipse(0,0,10+4*Math.sin(t*.018),19+2*Math.cos(t*.022),0,0,TAU);ctx.stroke();star(0,0,12+2*Math.cos(t*.04),'#ffffdf',.9)}
 }
 ctx.restore();
}
function blade(s,t){
 if(t<1040||t>hitTime+355)return;
 const grow=ease(clamp((t-1040)/340)),alpha=ease(clamp((t-1040)/75))*clamp((hitTime+355-t)/240);
 const len=mix(3,mix(s.raiseLength,s.hitLength,s.strike),grow);
 if(t>1470&&t<hitTime+45){
   const trail=clamp((t-1470)/50)*clamp((hitTime+45-t)/100);
   for(let j=4;j>=1;j--)beamAt(s,t,s.angle-j*.07*trail,len,alpha*trail*(5-j)*.033,true);
 }
 beamAt(s,t,s.angle,len,alpha);
 glow(s.pivot.x,s.pivot.y,22,alpha*.45*clamp((hitTime+155-t)/100));
}
function impact(s,t){
 if(t<hitTime||t>hitTime+570)return;
 const p=clamp((t-hitTime)/570),x=s.b.x,y=s.b.y-18,flash=clamp((1-p)*2.1);
 glow(x,y-20,62*(.55+p*.7),flash*(1-p)*.9);
 ctx.save();ctx.translate(x,y+15);ctx.scale(1,.49);
 ctx.globalAlpha=(1-p)*.82;ctx.strokeStyle='#e7f59a';ctx.lineWidth=3*(1-p)+.7;
 ctx.beginPath();ctx.arc(0,0,18+99*ease(p),0,TAU);ctx.stroke();
 ctx.globalAlpha=(1-p)*.32;ctx.beginPath();ctx.arc(0,0,9+69*ease(p),0,TAU);ctx.stroke();ctx.restore();
 for(let i=0;i<9;i++){
   const a=i*TAU/9+.3,r=12+(39+15*Math.sin(i*6.8))*ease(p);
   leaf(x+Math.cos(a)*r,y+Math.sin(a)*r*.66-10*Math.sin(p*Math.PI),a+i*.45+p*1.6,.38*(1-.35*p),(1-p)*.88);
 }
 if(p<.28){
   ctx.save();ctx.translate(x,y-12);ctx.globalAlpha=(1-p/.28)*.83;ctx.strokeStyle='#ffffda';ctx.lineWidth=2.2;
   for(let i=0;i<6;i++){const a=i*TAU/6+.19,r=9+p*65;ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)*(r+23),Math.sin(a)*(r+23));ctx.stroke()}ctx.restore();
 }
}

 charge(s,t);blade(s,t);
 targetRects.forEach((r,i)=>{
  const v=leafeonCentro(r),q={x:(v.x-p.x)/k,y:(v.y-floorY)/k+18};
  ctx.save();ctx.translate(q.x,q.y-18);ctx.scale(1.22,1.22);impact({b:{x:0,y:18}},t-i*120);ctx.restore();
 });
 ctx.restore();
}
renderers.ultimas=(j,t,a,b,bs,area,friends)=>{
 const s=Math.max(18,Math.min(a.w,a.h)),id=j.id,dir=Math.sign(b.cx-a.cx)||1,angle=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 const c=palette[id==='nieve-polvo'||id==='chuzos'||id==='paisaje-nevado'?'ice':id==='espada-lamento'||id==='giro-fuego'||id==='giro-fuego-remolino'||id==='nitrocarga'||id==='llamarada-fennekin'?'fire':id.startsWith('hoja')||id==='cuchilla-solar'?'leaf':'ghost'];
 if(id==='giro-fuego-remolino'){
  const alpha=Math.min(1,t/80,(1500-t)/140);if(alpha<=0)return;
  // El receptor gira en su propia casilla, sin alterar sus coordenadas reales.
  moveSprite(j,j.targets[0],0,0,undefined,giroLateralFactor(t));
  for(let k=0;k<4;k++){const h=k*s*.12;ctx.save();ctx.globalAlpha=alpha*.85;ctx.strokeStyle=c[k%3];ctx.lineWidth=s*(.045-k*.005);ctx.beginPath();ctx.ellipse(b.cx,b.cy+s*.25-h,s*(.38-k*.05),s*.13,0,t*.01+k*.5,t*.01+k*.5+PI*1.35);ctx.stroke();ctx.restore();}
  for(let k=0;k<13;k++){let ang=k*TAU/13+t*.012;shard(b.cx+Math.cos(ang)*s*.38,b.cy+Math.sin(ang)*s*.15+s*.17-(k%4)*s*.12,s*.065,ang,c,alpha);}
 }else if(id==='nieve-polvo'){
  (area.length?area:bs).forEach((r,k)=>{missile(a,r,s,t,320,c,'ice',k*35);burst(r,s,t-250-k*35,c,.9);});if(!window.EscudosEsfera)shield(a,s,t-200,c);
 }else if(id==='chuzos'){
  (area.length?area:bs).forEach((r,k)=>{const q=(t-k*30)/360;if(q>=0&&q<1)shard(r.cx,r.cy-s*(.8*(1-q)),s*.3,PI/2,c,1);burst(r,s,t-260-k*30,c,.9);});
 }else if(id==='paisaje-nevado'){if(!window.EscudosEsfera)friends.forEach((r,k)=>shield(r,s,t-k*100,c));}
 else if(id==='hoja-afilada'){
  hojaAfiladaVfx(j,t,a,b);
 }else if(id==='hoja-aguda'){
  hojaAgudaVfx(j,t,a,b,bs);
 }else if(id==='cuchilla-solar'){
  cuchillaSolarVfx(j,t,a,b,bs);
 }else if(id==='giro-fuego'||id==='nitrocarga'||id==='psicocorte'){
  missile(a,b,s,t,id==='giro-fuego'?350:280,c,id);burst(b,s,t-265,c,.8);
 }else if(id==='espada-lamento'){
  (area.length?area:bs).forEach((r,k)=>{slash(r,s,t-k*55,c,angle,.95);burst(r,s,t-145-k*45,c,.85);});
 }else{
  const path=area.length?area:bs;path.forEach((r,k)=>{if(id==='llamarada-fennekin'){missile(a,r,s,t,240+k*45,c,'fire');burst(r,s,t-360-k*75,c,1.1);burst(r,s,t-620-k*65,c,1.3);}else{slash(r,s,t-k*70,c,angle,1.3);burst(r,s,t-180-k*55,c,.85);}});
 }
};
}

// Lucario: golpes físicos de aura. No cambia el GIF, el daño ni las casillas.
{
const steel=['#245b85','#56bde7','#c7f5ff','#fff'];
const warm=['#ab5429','#f3b35b','#fff0c1','#fff'];
function stroke(points,color,w,a=1){
 if(a<=0||points.length<2)return;ctx.save();ctx.globalAlpha=clamp(a);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 points.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function arc(x,y,r,angle,alpha,k,palette){
 if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha);
 ctx.beginPath();ctx.ellipse(0,0,r,r*.62,0,-1.3,1.3);ctx.strokeStyle=palette[0];ctx.lineWidth=7*k;ctx.stroke();
 ctx.strokeStyle=palette[1];ctx.lineWidth=4*k;ctx.stroke();ctx.strokeStyle=palette[2];ctx.lineWidth=1.5*k;ctx.stroke();ctx.restore();
}
function flash(x,y,t,k,palette){
 if(t<0||t>=300)return;const q=t/300,a=1-q,r=(5+20*ease(q))*k;
 for(let i=0;i<8;i++){const ang=i*TAU/8+.15,rx=r*(.65+i%3*.15),dx=Math.cos(ang),dy=Math.sin(ang);stroke([[x+dx*rx*.34,y+dy*rx*.34],[x+dx*rx,y+dy*rx]],palette[i%2?1:2],Math.max(.7,(2.3-q)*k),a);}
 if(q<.45){ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-q/.45;ctx.fillStyle=palette[3];ctx.beginPath();for(let i=0;i<8;i++){let th=i*PI/4,rr=(i%2?3:12)*k*(1-q);i?ctx.lineTo(Math.cos(th)*rr,Math.sin(th)*rr):ctx.moveTo(Math.cos(th)*rr,Math.sin(th)*rr);}ctx.closePath();ctx.fill();ctx.restore();}
}
function streak(a,b,t,k,palette){
 const dx=b.cx-a.cx,dy=b.cy-a.cy,len=Math.hypot(dx,dy)||1,ux=-dy/len,uy=dx/len;
 const fade=1-clamp(t/280);
 for(let i=0;i<7;i++){const offset=(i-3)*3.2*k,from=.10+i*.035,to=.91+(i%2)*.07;stroke([[a.cx+dx*from+ux*offset,a.cy+dy*from+uy*offset],[b.cx-dx*(1-to)+ux*offset,b.cy-dy*(1-to)+uy*offset]],palette[i%3],(i===3?3.5:1.15)*k,fade*(i===3?.9:.55));}
}
function bone(x,y,angle,k,alpha){
 if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha);
 const r=21*k;ctx.strokeStyle='#447ca7';ctx.lineWidth=7*k;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.stroke();ctx.strokeStyle='#d5f7ff';ctx.lineWidth=4*k;ctx.stroke();
 for(const sign of [-1,1])for(const off of [-1,1]){ctx.beginPath();ctx.arc(sign*r,off*2.7*k,3.8*k,0,TAU);ctx.fillStyle='#cdf6ff';ctx.fill();ctx.strokeStyle='#77cfee';ctx.lineWidth=k;ctx.stroke();}
 ctx.restore();
}
renderers.lucario=(j,t,a,b,bs,area,friends)=>{
 const s=Math.max(18,Math.min(a.w,a.h)),k=s/72;
 const origin=j.id==='ataque-oseo-salto'?j.a:a,dx=b.cx-origin.cx,dy=b.cy-origin.cy,angle=Math.atan2(dy,dx),dist=Math.hypot(dx,dy)||1;
 if(j.id==='velocidad-extrema'){
  streak(a,b,t,k,steel);flash(b.cx,b.cy,t,k*1.04,steel);
  // Viaje de ida y vuelta puramente visual entre ataques de 150 ms.
  const f=t<52?ease(t/52):t<86?1:1-ease((t-86)/58);
  if(t<144){const travel=Math.max(0,dist-s*.43);motion(j,dx/dist*travel*f,dy/dist*travel*f);}
 }else if(j.id==='a-bocajarro'){
  // Cada golpe coincide con el daño del motor; sólo los objetivos afectados.
  for(let i=0;i<bs.length;i++){const r=bs[i],age=t-200-i*100,ang=Math.atan2(r.cy-a.cy,r.cx-a.cx);
    if(age>=-130&&age<260){const q=clamp((age+130)/130),f=1-clamp(age/260);arc(mix(a.cx,r.cx,q),mix(a.cy,r.cy,q),(13+q*12)*k,ang,f,k,warm);flash(r.cx,r.cy,age,k*1.3,warm);}
  }
  const f=Math.sin(PI*clamp(t/310));if(t<310)motion(j,dx/dist*s*.22*f,dy/dist*s*.22*f);
 }else if(j.id==='ataque-oseo-golpe'){
  const f=clamp(t/180),dir=j.dir||1;
  bone(b.cx-Math.cos(angle)*s*.26,b.cy-Math.sin(angle)*s*.26,angle+dir*(-1.3+f*2.7),k*1.1,1-clamp((t-110)/130));
  arc(b.cx,b.cy,(16+15*ease(f))*k,angle+dir*(f-.5),1-clamp(t/250),k,steel);flash(b.cx,b.cy,t,k,steel);
 }else if(j.id==='ataque-oseo-lanzamiento'){
  const q=ease(t/260),from=j.a,to=j.bs[0]||b,ang=Math.atan2(to.cy-from.cy,to.cx-from.cx);streak(from,to,t,k*.87,steel);
  bone(mix(from.cx,to.cx,q),mix(from.cy,to.cy,q)-Math.sin(PI*q)*12*k,ang+t*.028,k*1.15,1-clamp((t-290)/130));
 }else if(j.id==='ataque-oseo-salto'){
  // La casilla física ya cambió. Interpolación visual desde la posición previa.
  const q=ease(t/220),ox=j.a.cx-a.cx,oy=j.a.cy-a.cy;
  if(t<220)motion(j,ox*(1-q),oy*(1-q));
  streak(j.a,a,t,k,steel);arc(a.cx,a.cy,(20+25*q)*k,angle,1-clamp(t/380),k,steel);
 }else if(j.id==='ataque-oseo-final'){
  flash(b.cx,b.cy,t,k*1.45,steel);arc(b.cx,b.cy,(17+28*ease(t/380))*k,angle,1-clamp(t/380),k,steel);
 }
};
}
// Mr. Mime: magia psíquica dibujada a partir de las casillas reales del combate.
{
const mind={dark:'#4d347e',violet:'#a78aea',light:'#e6cbff',white:'#fff2ff',pink:'#ec8bc7',gold:'#f3d695'};
function seg(points,color,w,alpha){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 points.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,col,w,alpha,fill=false){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=col;ctx.fill();}else{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function diamond(x,y,r,ang,alpha,color=mind.light){
 if(alpha<=0||r<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.translate(x,y);ctx.rotate(ang);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.48,0);ctx.lineTo(0,r);ctx.lineTo(-r*.48,0);ctx.closePath();ctx.fill();ctx.restore();
}
function tilePulse(r,k,alpha,color,t){
 // Un velo tenue y cuatro esquinas en la casilla de juego, sin tapar la carta.
 if(alpha<=0)return;const x=r.x+2*k,y=r.y+2*k,w=r.w-4*k,h=r.h-4*k;if(w<=0||h<=0)return;
 ctx.save();ctx.globalAlpha=.10*clamp(alpha);ctx.fillStyle=color;ctx.fillRect(x,y,w,h);ctx.restore();
 const l=Math.min(w,h)*.18;
 for(const [a,b,dx,dy] of [[x,y,1,1],[x+w,y,-1,1],[x+w,y+h,-1,-1],[x,y+h,1,-1]])
   seg([[a+dx*l,b],[a,b],[a,b+dy*l]],color,1.5*k,alpha*(.65+.35*Math.sin(t*.012)**2));
}
function flash(r,t,k,palette=mind.light){
 if(t<0||t>360)return;const q=t/360,f=ease(q),a=1-q,x=r.cx,y=r.cy;
 oval(x,y,(5+24*f)*k,(5+18*f)*k,palette,2*k,a*.8);
 for(let i=0;i<8;i++){const ang=i*TAU/8,rad=(7+20*f)*k;diamond(x+Math.cos(ang)*rad,y+Math.sin(ang)*rad*.74,3.8*k*(1-q*.5),ang+q*2,a,i%2?palette:mind.white);}
 if(q<.30)diamond(x,y,12*k*(1-q),PI/4,1-q/.30,mind.white);
}
function link(a,b,t,k){
 const dx=a.cx-b.cx,dy=a.cy-b.cy,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const fade=clamp((1320-t)/150),pts=[];
 // Dos hebras psíquicas siguen a los personajes. Los seis pulsos viajan
 // del rival hacia Mr. Mime, sincronizados con los seis golpes del motor.
 for(let strand=0;strand<2;strand++){
  pts.length=0;
  for(let i=0;i<=26;i++){const q=i/26,amp=Math.sin(q*PI)*5.5*k,off=Math.sin(q*TAU*1.6-t*.012+strand*PI)*amp;pts.push([b.cx+dx*q+nx*off,b.cy+dy*q+ny*off]);}
  seg(pts,mind.dark,4.2*k,fade*.56);seg(pts,strand?mind.pink:mind.violet,2.0*k,fade*.9);
 }
 for(let i=0;i<6;i++){
   const age=t-i*200;if(age<0||age>240)continue;
   const q=clamp(age/205),f=ease(q),x=mix(b.cx,a.cx,f),y=mix(b.cy,a.cy,f);
   oval(x,y,4.5*k,4*k,mind.violet,1,fade*.8,true);diamond(x,y,4*k,age*.012,fade,mind.white);
   if(age<95)oval(b.cx,b.cy,(5+age*.12)*k,(4+age*.07)*k,mind.light,1.45*k,1-age/95);
 }
}
function field(a,area,t,k,ultimate){
 // Bounds from the exact selected tiles, including the caster at center.
 const tiles=[a,...area],left=Math.min(...tiles.map(r=>r.x)),right=Math.max(...tiles.map(r=>r.x+r.w)),top=Math.min(...tiles.map(r=>r.y)),bottom=Math.max(...tiles.map(r=>r.y+r.h));
 const x=(left+right)/2,y=(top+bottom)/2,rx=Math.max(1,(right-left)*.49),ry=Math.max(1,(bottom-top)*.48);
 const duration=ultimate?900:690,alpha=clamp((duration-t)/230);
 const q=clamp(t/(ultimate?290:300)),col=ultimate?mind.pink:mind.violet;
 for(const r of area)tilePulse(r,k,alpha*.65,col,t);
 // La onda exterior está confinada al área válida; elipses de energía baja.
 oval(x,y,rx*(.15+.85*ease(q)),ry*(.15+.85*ease(q)),col,2.4*k,alpha*.88);
 oval(x,y,rx*(.15+.85*ease(q))*.95,ry*(.15+.85*ease(q))*.95,mind.light,1.0*k,alpha*.88);
 if(ultimate){
   // Círculo de espectáculo: rombos dorados y arcos rosa/violeta,
   // como un escenario mágico y distinto al campo de Psíquico.
   for(let i=0;i<12;i++){const ang=i*TAU/12+t*.0015;diamond(x+Math.cos(ang)*rx*.92,y+Math.sin(ang)*ry*.92,4.2*k,ang,alpha*.88,i%2?mind.gold:mind.light);}
   if(t<300){const f=1-t/300;oval(a.cx,a.cy,Math.min(rx,(12+40*q)*k),Math.min(ry,(8+27*q)*k),mind.pink,4*k,f*.8);}
 }else if(t>=300&&t<=540){
   const f=(t-300)/240;oval(x,y,rx*(.7+.3*f),ry*(.7+.3*f),mind.white,3*k,1-f);
 }
}
renderers.mime=(j,t,a,b,bs,area)=>{
 const k=Math.max(18,Math.min(a.w,a.h))/72;
 if(j.id==='cambiafuerza')link(a,b,t,k);
 else if(j.id==='cambiafuerza-curacion'){
  const q=clamp(t/550),alpha=1-q;oval(a.cx,a.y+a.h*.81,(9+16*ease(q))*k,(4+5*q)*k,'#b9f4ba',1.8*k,alpha);
  for(let i=0;i<6;i++){const x=a.cx+Math.cos(i*TAU/6)*a.w*.23,y=a.cy+13*k-q*35*k+Math.sin(i*TAU/6)*4*k;diamond(x,y,3.2*k,0,alpha,'#dcffcf');}
 }else if(j.id==='psiquico')field(j.a,area,t,k,false);
 else if(j.id==='psiquico-inmovilizado'){
  const q=clamp(t/1000);flash(b,t,k);const alpha=clamp((1-q)*4);
  // Barrera de cuatro planos psíquicos en torno al afectado.
  const x=b.cx,y=b.cy,rx=b.w*.39,ry=b.h*.35;
  for(let i=0;i<4;i++){const ang=PI/4+i*PI/2;diamond(x+Math.cos(ang)*rx,y+Math.sin(ang)*ry,5*k,ang+t*.001,alpha*.8,mind.light);}
  oval(x,y+b.h*.30,b.w*.38,b.h*.10,mind.violet,1.6*k,alpha*.8);
 }else if(j.id==='pasen-y-vean')field(j.a,area,t,k,true);
 else if(j.id==='pasen-y-vean-impacto')flash(b,t,k*1.45,mind.pink);
 else if(j.id==='pasen-y-vean-provocado'){
  const efecto=j.targets[0]?.taunt,alpha=clamp(((efecto?.duracion??3)-(efecto?.timer??0))/.20);oval(b.cx,b.y+b.h*.34,b.w*.36,b.h*.10,mind.pink,1.45*k,alpha*.7);
  for(let i=0;i<3;i++){const ang=i*TAU/3+t*.004;diamond(b.cx+Math.cos(ang)*b.w*.36,b.y+b.h*.29+Math.sin(ang)*b.h*.09,3*k,ang,alpha*.75,mind.gold);}
 }
};
}
// Rowlet, Dartrix y Decidueye: plumas espectrales, hojas cortantes y ráfaga potenciada.
// Sólo presentación; las rutas, impactos y proyectiles adicionales proceden del motor.
{
const leaf=['#245b42','#77c96a','#d5f7a3','#f5ffd5'];
const shadow=['#312544','#986dc5','#d7bbf8','#f4e5ff'];
function line(p,c,w,alpha){
 if(p.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function feather(x,y,ang,k,alpha,pal){
 if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(k,k);ctx.globalAlpha=clamp(alpha);
 ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(5,-5);ctx.lineTo(-5,-6);ctx.lineTo(-12,-2);ctx.lineTo(-8,0);ctx.lineTo(-12,3);ctx.lineTo(-4,6);ctx.lineTo(6,4);ctx.closePath();ctx.fillStyle=pal[1];ctx.fill();ctx.strokeStyle=pal[0];ctx.lineWidth=1.6;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(12,0);ctx.lineTo(1,-2);ctx.lineTo(-5,-4);ctx.strokeStyle=pal[2];ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
}
function ring(x,y,r,k,c,alpha){
 if(alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,r,r*.44,0,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=1.4*k;ctx.stroke();ctx.restore();
}
function hit(r,t,k,pal){
 if(t<0||t>360)return;const q=t/360,f=ease(q),alpha=1-q;
 for(let i=0;i<7;i++){const ang=i*TAU/7+.3,rad=(3+22*f)*k;feather(r.cx+Math.cos(ang)*rad,r.cy+Math.sin(ang)*rad*.82,ang+q*2,k*.29*(1-q*.5),alpha,pal);}
 ring(r.cx,r.cy+5*k,(5+23*f)*k,k,pal[2],alpha*.8);
}
function dart(from,to,t,k,pal,fast=false){
 const dur=fast?245:220,q=smooth(t/dur),angle=Math.atan2(to.cy-from.cy,to.cx-from.cx),dx=Math.cos(angle),dy=Math.sin(angle),x=mix(from.cx,to.cx,q),y=mix(from.cy,to.cy,q);
 const alpha=1-clamp((t-dur)/95);
 if(t<dur+95){line([[x-dx*22*k*q,y-dy*22*k*q],[x,y]],pal[0],5*k,alpha*.5);line([[x-dx*17*k*q,y-dy*17*k*q],[x,y]],pal[2],1.6*k,alpha);feather(x,y,angle,k*(fast?.69:1),alpha,pal);}
 hit(to,t-dur,k*.8,pal);
}
function pathPoint(path,q){
 const z=clamp(q)*(path.length-1),i=Math.min(path.length-2,Math.floor(z)),f=z-i;const a=path[i],b=path[i+1];
 return {x:mix(a.cx,b.cx,f),y:mix(a.cy,b.cy,f),angle:Math.atan2(b.cy-a.cy,b.cx-a.cx)};
}
renderers.rowlet=(j,t,a,b,bs,area)=>{
 const k=Math.max(18,Math.min(a.w,a.h))/72;
 if(j.id==='sombra-vil'){
  const origin={cx:a.cx,cy:a.cy-a.h*.12};dart(origin,b,t,k,shadow);
 }else if(j.id==='lluevehojas'){
  const path=[{cx:j.a.cx,cy:j.a.cy-j.a.h*.12},...(area.length?area:bs)];if(path.length<2)path.push(b);
  const dur=Math.min(680,160+75*(path.length-1));
  for(let i=0;i<12;i++){
   const age=t-i*37;if(age<0||age>dur+100)continue;const q=clamp(age/dur),p=pathPoint(path,q),off=Math.sin(i*2.7+q*3)*9*k,alpha=clamp((dur+100-age)/100);
   feather(p.x-Math.sin(p.angle)*off,p.y+Math.cos(p.angle)*off,p.angle+Math.sin(i)*.24,k*(.50+i%3*.17),alpha,leaf);
  }
  for(let i=0;i<area.length;i++){const age=t-i*dur/Math.max(1,area.length);if(age>=0&&age<260){const r=area[i];ring(r.cx,r.cy+r.h*.26,r.w*.32,k,leaf[1],(1-age/260)*.48);}}
 }else if(j.id==='lluevehojas-impacto')hit(b,t,k,leaf);
 else if(j.id==='hoja-afilada-rowlet'){
  const alpha=clamp((j.u._hojaAfiladaFin-performance.now())/220),x=a.cx,y=a.y+a.h*.79,r=a.w*.34;
  ring(x,y,r,k,leaf[2],alpha*.65);
  for(let i=0;i<5;i++){const p=i*TAU/5+t*.006;feather(x+Math.cos(p)*r,y+Math.sin(p)*r*.38,p+PI/2,k*.36,alpha*.86,leaf);}
  if(t<400){const q=t/400;for(let i=0;i<8;i++){const p=i*TAU/8,rad=(8+31*ease(q))*k;feather(a.cx+Math.cos(p)*rad,a.cy+Math.sin(p)*rad*.7,p,k*.50,1-q,leaf);}}
 }else if(j.id==='hoja-afilada-rowlet-proyectil'){
  dart({cx:a.cx,cy:a.cy-a.h*.12},b,t,k,['#416c31','#c5dc6e','#f3ffb5','#fff'],true);
 }
};
}
// Scorbunny, Raboot y Cinderace. Brasa fugaz potente y golpes ígneos originales.
// El sprite, las casillas, la cronología de daño y los multiplicadores siguen en el motor.
{
const red='#98382c',orange='#ef732d',light='#ffc85c',core='#fff1bc';
function stroke(pts,col,width,alpha){
 if(pts.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function shape(pts,col,alpha){
 if(pts.length<3||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.restore();
}
function oval(x,y,rx,ry,col,alpha,w=0){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}else{ctx.fillStyle=col;ctx.fill();}ctx.restore();
}
function spark(x,y,r,angle,alpha,col=light){
 if(r<=0||alpha<=0)return;const cs=Math.cos(angle),sn=Math.sin(angle);shape([[x+cs*r,y+sn*r],[x-sn*r*.35,y+cs*r*.35],[x-cs*r,y-sn*r],[x+sn*r*.35,y-cs*r*.35]],col,alpha);
}
function flare(r,t,k,power=1){
 if(t<0||t>=380)return;const q=t/380,f=ease(q),alpha=1-q,x=r.cx,y=r.cy;
 oval(x,y+5*k,(5+26*f)*k*power,(3+17*f)*k*power,orange,alpha*.85,2*k);
 for(let i=0;i<9;i++){const a=i*TAU/9+.2,rad=(5+29*f)*k*power;const dx=Math.cos(a),dy=Math.sin(a);
  stroke([[x+dx*rad*.55,y+dy*rad*.55],[x+dx*rad,y+dy*rad]],i%2?light:orange,Math.max(.7,(3-q*2)*k),alpha);
  spark(x+dx*rad,y+dy*rad,3.8*k*(1-q*.5),a,alpha,i%2?core:light);
 }
 if(q<.24){const a=1-q/.24;oval(x,y,12*k*power,10*k*power,light,a*.65);oval(x,y,6*k*power,5*k*power,core,a);}
}
function ball(x,y,ang,k,alpha,t,power){
 if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);
 const r=10*k*power,tail=r*(3.0+.2*Math.sin(t*.02));
 // Capas opacas y puntas irregulares, no una esfera con halo difuso.
 shape([[-tail,0],[-r*1.35,-r*.55],[-r*.9,-r],[-r*.3,-r*.66],[r*.2,-r],[r*.9,-r*.65],[r*1.1,0],[r*.77,r*.8],[r*.08,r],[-r*.55,r*.65],[-r*1.1,r*.70],[-r*1.7,r*.3]],red,alpha*.95);
 shape([[-tail*.83,0],[-r,-r*.48],[-r*.2,-r*.78],[r*.65,-r*.5],[r*.89,0],[r*.56,r*.64],[-r*.12,r*.74],[-r*.95,r*.35]],orange,alpha);
 shape([[-r*1.9,0],[-r*.3,-r*.48],[r*.45,-r*.43],[r*.67,0],[r*.38,r*.46],[-r*.3,r*.45]],light,alpha);
 oval(r*.28,0,r*.39,r*.42,core,alpha);
 for(let i=0;i<5;i++){const q=(i+1)/6;const px=-tail*q,py=Math.sin(i*2.7+t*.02)*r*.8;spark(px,py,Math.max(1,r*.23*(1-q*.5)),0,alpha*(1-q*.6),i%2?light:orange);}
 ctx.restore();
}
function comet(a,b,t,k,power,dur){
 const from={x:a.cx+Math.sign(b.cx-a.cx)*a.w*.12,y:a.y+a.h*.76},q=clamp(t/dur),dx=b.cx-from.x,dy=b.cy-from.y,arc=15*k*power;
 const x=mix(from.x,b.cx,q),y=mix(from.y,b.cy,q)-Math.sin(PI*q)*arc,ang=Math.atan2(dy-PI*arc*Math.cos(PI*q),dx);
 if(t<dur+65)ball(x,y,ang,k,1-clamp((t-dur)/65),t,power);
 flare(b,t-dur,k,power*.85);
}
function dash(j,t,a,k,returning){
 const q=smooth(t/190),ox=j.a.cx-a.cx,oy=j.a.cy-a.cy;
 if(Math.hypot(ox,oy)<2)return;
 const x=mix(j.a.cx,a.cx,q),y=mix(j.a.cy,a.cy,q)-Math.sin(q*PI)*11*k;
 if(t<190)motion(j,x-a.cx,y-a.cy);
 const alpha=1-clamp(t/310);
 for(let i=0;i<5;i++){const f=Math.max(0,q-i*.12),sx=mix(j.a.cx,a.cx,f),sy=mix(j.a.cy,a.cy,f)+a.h*.30;
  stroke([[sx+ox*.08,sy+oy*.08],[sx,sy]],i%2?light:orange,(3-i*.36)*k,alpha*.68);
  spark(sx,sy,2.7*k,Math.atan2(-oy,-ox),alpha*.7,orange);
 }
 if(!returning)oval(a.cx,a.y+a.h*.81,a.w*.28,a.h*.08,orange,alpha*.7,2*k);
}
function kick(a,b,t,k){
 if(t>=320)return;const q=t/320,alpha=1-q,angle=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 const pts=[],r=(16+13*ease(q))*k;
 // Arco del golpe centrado en el rival, orientado hacia el contacto.
 for(let i=0;i<=12;i++){const th=angle-1.42+2.84*i/12;pts.push([b.cx+Math.cos(th)*r,b.cy+Math.sin(th)*r*.83]);}
 stroke(pts,red,9*k,alpha*.8);stroke(pts,orange,5.5*k,alpha);stroke(pts,light,2*k,alpha);
 flare(b,t,k,.9);
}
renderers.scorbunny=(j,t,a,b)=>{
 const k=Math.max(18,Math.min(a.w,a.h))/72*({Scorbunny:.91,Raboot:1,Cinderace:1.10}[j.name]||1);
 if(j.id==='ascuas-scorbunny')comet(j.a,b,t,k,1.08,260);
 else if(j.id==='patada-ignea-entrada')dash(j,t,a,k,false);
 else if(j.id==='patada-ignea-vuelta')dash(j,t,a,k,true);
 else if(j.id==='patada-ignea-impacto'){
  kick(a,b,t,k);const dx=b.cx-a.cx,dy=b.cy-a.cy,len=Math.hypot(dx,dy)||1;
  if(len<=Math.hypot(a.w,a.h)*1.25&&t<150){const f=Math.sin(PI*clamp(t/150));motion(j,dx/len*7*k*f,dy/len*7*k*f);}
 }else if(j.id==='amago-bola'||j.id==='amago-bola-secundaria'){
  comet(j.a,b,t,k,j.id==='amago-bola'?1.65:1.12,310);
 }else if(j.id==='amago-guardia'){
  const alpha=clamp((4000-t)/180),x=a.cx,y=a.y+a.h*.80,r=a.w*.31;
  // Velocidad: una corona baja de chispas. Guardia: dos arcos cálidos, sólo 1.5s.
  oval(x,y,r,a.h*.075,light,alpha*.65,1.7*k);
  for(let i=0;i<6;i++){const ang=i*TAU/6+t*.008;const sx=x+Math.cos(ang)*r,sy=y+Math.sin(ang)*a.h*.075;
   spark(sx,sy,3.7*k,ang+PI/2,alpha*.9,i%2?light:orange);
  }
  if(t<1500){const f=clamp((1500-t)/180);for(const side of [-1,1]){
    const pts=[];for(let i=0;i<=12;i++){const th=-1.05+i*2.1/12;pts.push([a.cx+side*Math.cos(th)*a.w*.42,a.cy+Math.sin(th)*a.h*.30]);}
    stroke(pts,red,4*k,f*.58);stroke(pts,light,1.8*k,f*.92);
  }}
  if(t<320)flare(a,t,k,.7);
 }
};
}

// Familia Squirtle: agua en el tablero y caparazón recortado de los GIF aportados.
{
const shellData={"normal":{"w":30,"h":34,"colors":[[0,0,0,0],[39,36,34,255],[83,74,72,255],[192,133,110,255],[166,113,92,255],[128,80,60,255],[187,191,206,255],[140,96,75,255]],"pixels":"000000000000001111100000000000000000000001112222211000000000000000000011133341222110000000000000000115333333312221100000000000001153333333333126210000000000011323343333333322621000000000114442744444444332262100000001144447577774444444122100000011477777727777777444716210000114777777775751177777712210001147777777777777777777771621001177777777771777777777771621011777777777777777777777771621011777777777757777777777771621117777777777727777777777771621117777777777777777777777771621117777777777277777777777771621117777777777577777777777716621117777777775777777777777716121117777777771777777777777716210117777777557177777777777166210011777725777717777777777161210001772277777772777777771662100001777777777777577777716622100001777777777777777777166221000001127777777777777171662221000000177777777777777116221110000000177777777777711661110000000000112777777111166210000000000000011111111666662100000000000000001266666662221000000000000000000126666223322100000000000000000012222112211000000000000000000001111111100000000000000"},"shiny":{"w":30,"h":34,"colors":[[0,0,0,0],[33,38,34,255],[55,67,74,255],[79,120,85,255],[121,180,128,255],[51,62,44,255],[53,88,56,255],[99,150,104,255],[168,172,184,255],[161,155,107,255]],"pixels":"000000000000011111000000000000000000000001123332101000000000000000000111144533313111000000000000001114444444133132100000000000011444444444446333210000000000114544444444444413321000000001137773777777777441331000000011477773533777777777521100000011733333333333333777711210000113333333333333113333311210001133333333335133333333312210001133333333331333333333331821011333333333333333333333331821011333333333363333333333331821113333333333363333333333331821113333333333333333333333331821113333333333633333333333318821011333333333133333333333318821001133333333333333333333318210000113333336333333333333318210000133333313533333333333188210000011336633353333333333183510000016333333335333333331882100000001133333333133333318825100000000133333333363333118251000000000133333333333631882251000000000133333333333118821110000000000133333333311882210000000000000133333331188821100000000000000133311118883210000000000000000111188888221100000000000000000012888822995100000000000000000012222215551000000000000000000001111111110000000000000"}};
const shellCache={};
function getShell(shiny){
 const key=shiny?'shiny':'normal';if(shellCache[key])return shellCache[key];
 const p=shellData[key],c=document.createElement('canvas');c.width=p.w;c.height=p.h;
 const cc=c.getContext('2d');const image=cc.createImageData(p.w,p.h);
 for(let i=0;i<p.pixels.length;i++)image.data.set(p.colors[parseInt(p.pixels[i],36)],i*4);
 cc.putImageData(image,0,0);return shellCache[key]=c;
}
function oval(x,y,rx,ry,col,alpha,w=0){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=col;ctx.fill()}ctx.restore();
}
function stroke(pts,col,w,alpha){
 if(alpha<=0||pts.length<2)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function arc(x,y,rx,ry,start,end,col,w,alpha){
 const pts=[];for(let i=0;i<=24;i++){const a=mix(start,end,i/24);pts.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry])}stroke(pts,col,w,alpha);
}
function drop(x,y,s,ang,alpha){
 if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha*=clamp(alpha);ctx.fillStyle='#b8effb';ctx.strokeStyle='#4c8eb5';ctx.lineWidth=Math.max(.5,s*.16);ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.55,0);ctx.lineTo(s*.32,s*.55);ctx.lineTo(-s*.32,s*.55);ctx.lineTo(-s*.55,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function impact(r,t,k){
 if(t<0||t>480)return;const q=t/480,rad=(3+21*ease(q))*k;for(let i=0;i<10;i++){const a=i*TAU/10;drop(r.cx+Math.cos(a)*rad,r.cy+Math.sin(a)*rad*.75-8*k*Math.sin(PI*q),4*k*(1-q*.7),a,1-q);}
 oval(r.cx,r.cy,(4+22*ease(q))*k,(5+16*ease(q))*k,'#d7f8ff',(1-q)*.7,1.7*k);
}
function heal(r,t,k){
 if(t<0||t>850)return;const q=t/850,alpha=1-q;oval(r.cx,r.y+r.h*.76,(10+21*ease(q))*k,(5+9*q)*k,'#a4f5bd',alpha*.8,2*k);
 for(let i=0;i<5;i++){const a=i*TAU/5,x=r.cx+Math.cos(a)*r.w*.28,y=r.cy+11*k-q*38*k+Math.sin(a)*5*k;stroke([[x-3*k,y],[x+3*k,y]],'#c5ffd2',1.8*k,alpha);stroke([[x,y-3*k],[x,y+3*k]],'#c5ffd2',1.8*k,alpha);}
}
renderers.squirtle=(j,t,a,b,bs,area,friends)=>{
 const k=Math.max(16,Math.min(a.w,a.h))/83,side=j.u.equipo==='enemy'?-1:1;
 if(j.id==='giro-rapido'){
  if(t<5000){
   const im=getShell(j.u.esShiny===true);if(!im)return;
   // Wartortle = escala anterior de Squirtle; Blastoise = escala anterior de Wartortle.
   hideForShell(j);
   const size=2.15*k*(j.name==='Wartortle'?.82:.95)*(.86+.14*Math.min(smooth(t/100),smooth((5000-t)/120)));
   const x=a.cx,y=a.y+a.h*.51,angle=side*t*.016,wobble=Math.sin(t*.031)*1.1*k,pulse=.55+.45*Math.min(smooth(t/120),smooth((5000-t)/180));
   for(let i=0;i<2;i++)arc(x,y+3*k,(35+i*6)*k,(18+i*4)*k,angle+i*PI,angle+i*PI+1.65,i?'#72c8df':'#d6f8ff',(2.4-i*.5)*k,pulse*.68);
   ctx.save();ctx.translate(x,y+wobble);ctx.scale(1,.82);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
   ctx.drawImage(im,-im.width*size/2,-im.height*size/2,im.width*size,im.height*size);ctx.restore();
   for(let i=0;i<6;i++){const th=angle*.72+i*TAU/6,rad=(40+(i%2)*5)*k;drop(x+Math.cos(th)*rad,y+Math.sin(th)*rad*.52,2.4*k,th+PI/2,pulse*.65);}
  }
  if(t<5000){
   const f=clamp((5000-t)/220),x=a.cx,y=a.cy;
   for(const sign of [-1,1]){const start=sign===1?-1.03:PI-1.03;arc(x,y,a.w*.41,a.h*.30,start,start+2.06,'#96deee',1.8*k,f*.75);}
   oval(x,a.y+a.h*.77,a.w*.34,a.h*.09,'#b7edfb',f*.65,1.7*k);
  }
  bs.forEach(r=>impact(r,t-150,k*.75));
 }else if(j.id==='hidrobomba-squirtle'){
  if(t<=700){const q=clamp(t/170),alpha=1-clamp((t-380)/320),x=a.cx+(Math.sign(b.cx-a.cx)||side)*a.w*.22,y=a.cy-a.h*.07,dx=b.cx-x,dy=b.cy-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   for(let jx=0;jx<(j.name==='Blastoise'?2:1);jx++){const off=j.name==='Blastoise'?(jx?1:-1)*10*k:0;
    for(let n=0;n<3;n++){const pts=[];for(let i=0;i<=20;i++){const f=i/20*q,w=(n-1)*4.8*k+Math.sin(f*24-t*.033+n)*2*k;pts.push([x+dx*f+nx*(off+w),y+dy*f+ny*(off+w)]);}stroke(pts,n===1?'#e1fbff':'#8de0f3',(n===1?6:5)*k,alpha);}
   }impact(b,t-130,k);
  }
 }else if(j.id==='hidrobomba-inmovilizado'){
  const alpha=clamp((1500-t)/200);if(alive(j.targets[0]))oval(b.cx,b.y+b.h*.76,b.w*.38,b.h*.10,'#b8eaff',alpha*.85,2*k);
 }else if(j.id==='salpicar-squirtle'){
  if(t<=850){const q=clamp(t/240),alpha=1-clamp((t-280)/570),x=a.cx,y=a.y+a.h*.74,h=66*k*ease(q);
   for(let n=0;n<7;n++){const f=(n-3)/3,pts=[];for(let i=0;i<=12;i++){const p=i/12;pts.push([x+f*(6+p*17)*k+Math.sin(p*8+t*.02+n)*2*k,y-p*h]);}stroke(pts,n%3===0?'#e6fdff':'#6ac9e6',(n%2?4:6)*k,alpha*.82);}
   for(let i=0;i<12;i++){const ang=i*TAU/12,rad=(9+56*ease(q))*k;drop(x+Math.cos(ang)*rad,y+Math.sin(ang)*rad*.48-h*.65*Math.sin(q*PI/2),5*k*(1-q*.4),ang,alpha);}
   const z=clamp(t/700),rad=(6+52*ease(z))*k;oval(x,y,rad,rad*.48,'#93e4f7',(1-z)*.85,2*k);
  }
  for(const [i,r] of bs.entries())impact(r,t-i*100,k);
  heal(a,t,k);for(const [i,r] of friends.entries())heal(r,t-i*80,k);
 }
};
}


// Tinkatuff / Tinkaton: golpes de martillo usando su sprite original.
{
function oval(x,y,rx,ry,c,alpha,w=0){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}ctx.restore();
}
function stroke(pts,c,w,alpha){
 if(alpha<=0||pts.length<2)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function frag(x,y,s,ang,c,alpha){
 if(alpha<=0||s<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha*=clamp(alpha);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.5,-s*.2);ctx.lineTo(s*.32,s*.62);ctx.lineTo(-s*.48,s*.37);ctx.closePath();ctx.fill();ctx.restore();
}
function star(x,y,s,c,alpha){
 if(alpha<=0)return;stroke([[x-s,y],[x+s,y]],c,1.4,alpha);stroke([[x,y-s],[x,y+s]],c,1.4,alpha);
}
function smash(r,t,k,palette,power=1){
 if(t<0||t>=520)return;const q=t/520,f=1-q,x=r.cx,y=r.y+r.h*.70,rad=(7+31*ease(q))*k*power;
 oval(x,y,rad,rad*.40,palette[1],f*.78,2.4*k);
 oval(x,y,rad*.72,rad*.28,palette[2],f*.60,1.1*k);
 for(let i=0;i<9;i++){const a=i*TAU/9+.31;const rr=rad*(.7+(i%3)*.10);
  frag(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.49-14*k*Math.sin(PI*q),Math.max(1.1,(4.8-i%3)*k*f),a+q*3,palette[i%3],f);
 }
 if(t<110)oval(r.cx,r.cy,13*k*(1-t/150),10*k*(1-t/150),palette[2],.32*(1-t/110));
}
function swing(j,t,a,b,k,palette,charge=0){
 const dir=Math.sign(b.cx-a.cx)|| (j.u.equipo==='enemy'?-1:1);
 const reach=Math.min(a.w*.18,Math.abs(b.cx-a.cx)*.15);
 const q=clamp((t-charge)/250),wind=charge?Math.sin(PI/2*clamp(t/charge)):0;
 if(t<charge){
  moveSprite(j,j.u,-dir*5*k*wind,-3*k*wind,-dir*12*wind);
  // Brief anticipation ring, no extra hammer over the real sprite.
  oval(a.cx,a.y+a.h*.77,a.w*.22*(.6+.4*wind),a.h*.065,palette[1],wind*.6,2*k);
  for(let i=0;i<4;i++){const ang=i*TAU/4+t*.012;star(a.cx+Math.cos(ang)*a.w*.30,a.cy-6*k+Math.sin(ang)*a.h*.30,3*k,palette[2],wind*.9);}
  return;
 }
 if(q>=1)return;
 const f=Math.sin(PI*q);moveSprite(j,j.u,dir*reach*f,-2*k*f,dir*16*f);
 // Broad curved trail from the existing weapon, following the attack direction.
 const x=a.cx+dir*a.w*.22,y=a.cy+3*k,pts=[],radius=a.w*(j.name==='Tinkaton'?.48:.40);
 for(let i=0;i<=15;i++){const p=i/15,ang=-1.38+2.55*p+q*.48;pts.push([x+dir*Math.cos(ang)*radius,y+Math.sin(ang)*radius*.85]);}
 stroke(pts,palette[0],8*k,(1-q)*.72);stroke(pts,palette[1],4*k,1-q);stroke(pts,palette[2],1.7*k,(1-q)*.9);
}
const ice=['#5299ba','#98e4f5','#e7fcff'],metal=['#62738a','#c8d6e5','#fff1d2'],fairy=['#a85b95','#ed9aca','#fff0d6'];
renderers.tinkatuff=(j,t,a,b,bs)=>{
 const k=Math.max(16,Math.min(a.w,a.h))/78*(j.name==='Tinkaton'?1.09:.90);
 switch(j.id){
 case 'martillo-hielo':swing(j,t,a,b,k,ice);break;
 case 'martillo-colosal':swing(j,t,a,b,k,metal,350);break;
 case 'martillo-hielo-impacto':smash(b,t,k,ice);break;
 case 'martillo-colosal-impacto':smash(b,t,k,metal,1.12);break;
 case 'martillo-hielo-estado':{
  if(!alive(j.targets[0]))break;
  const x=b.cx,y=b.y+b.h*.76,f=.72+.18*Math.sin(t*.012);oval(x,y,b.w*.30,b.h*.085,ice[1],f,1.7*k);
  for(let i=0;i<5;i++){const ang=i*TAU/5;frag(x+Math.cos(ang)*b.w*.30,y+Math.sin(ang)*b.h*.085-2*k,3.8*k,ang,ice[i%3],f);}
  break;
 }
 case 'besito-mimir-salto':{
  const q=clamp(t/300),f=smooth(q),x=mix(j.a.cx,a.cx,f),y=mix(j.a.cy,a.cy,f),height=Math.sin(PI*q)*a.h*.46;
  if(q<1){
   motion(j,x-a.cx,y-a.cy-height);
   oval(x,y+a.h*.31,a.w*.24*(1-.35*Math.sin(PI*q)),a.h*.075,'#181e32',.42);
   for(let i=0;i<5;i++){const p=clamp(q-i*.07),px=mix(j.a.cx,a.cx,smooth(p)),py=mix(j.a.cy,a.cy,smooth(p))-Math.sin(PI*p)*a.h*.46;star(px,py,3.6*k,fairy[i%3],(1-q)*.84);}
  }
  smash(a,t-300,k,fairy,1.15);break;
 }
 case 'besito-mimir-impacto':smash(b,t,k,fairy,1.25);break;
 case 'besito-mimir-inmovilizado':
  if(alive(j.targets[0])){const f=clamp((2000-t)/180);oval(b.cx,b.y+b.h*.77,b.w*.34,b.h*.10,fairy[1],f*.78,2*k);
   for(let i=0;i<4;i++){const a0=i*TAU/4+t*.004;star(b.cx+Math.cos(a0)*b.w*.34,b.y+b.h*.74+Math.sin(a0)*b.h*.10,3*k,fairy[2],f*.80);}
  }break;
 case 'besito-mimir-potenciado':{
  const x=a.cx,y=a.y+a.h*.79,r=a.w*.28;oval(x,y,r,a.h*.07,fairy[1],.72,1.9*k);
  for(let i=0;i<4;i++){const th=i*TAU/4+t*.007;star(x+Math.cos(th)*r,y+Math.sin(th)*a.h*.08,3*k,fairy[2],.85);}
  break;
 }
 case 'besito-mimir-basico':
  // The actual primary and secondary targets only; no fictitious hits.
  smash(b,t,k,fairy,.78);for(const r of bs.slice(1))smash(r,t,k,fairy,.62);break;
 }
};
}


// Umbreon: ondas sombrías, provocación, eclipse y robo de escudos reales.
{
const purple=['#332344','#7151a0','#b18ae6','#e8d0ff'],gold=['#9d7842','#e1b866','#ffe6ab'];
function oval(x,y,rx,ry,c,alpha,w=0){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}ctx.restore();
}
function stroke(pts,c,w,alpha){
 if(alpha<=0||pts.length<2)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function arc(x,y,rx,ry,from,to,c,w,alpha){
 const pts=[];for(let i=0;i<=30;i++){const a=mix(from,to,i/30);pts.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry]);}stroke(pts,c,w,alpha);
}
function mote(x,y,r,angle,c,alpha){
 if(alpha<=0||r<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=clamp(alpha);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.36,0);ctx.lineTo(0,r);ctx.lineTo(-r*.36,0);ctx.closePath();ctx.fill();ctx.restore();
}
function ripple(r,t,k,palette,rad=42){
 if(t<0||t>500)return;const q=t/500,f=1-q,x=r.cx,y=r.y+r.h*.66,rr=(7+rad*ease(q))*k;
 oval(x,y,rr,rr*.43,palette[0],f*.78,3.8*k);
 oval(x,y,rr,rr*.43,palette[2],f*.88,1.8*k);
 for(let i=0;i<8;i++){const h=i*TAU/8+.17;mote(x+Math.cos(h)*rr,y+Math.sin(h)*rr*.47-8*k*Math.sin(PI*q),(4.5-i%3)*k*f,h,palette[2],f*.9);}
}
function field(area,t,k,palette){
 const f=(1-clamp(t/500))*.65;if(f<=0)return;
 for(const r of area){const x=r.cx,y=r.y+r.h*.71,rad=r.w*.30;oval(x,y,rad,r.h*.09,palette[1],f*.45);arc(x,y,rad,r.h*.09,.5,PI+1.85,palette[2],1.2*k,f);}
}
function shell(a,t,k){
 // Only while the actual shield exists. No extra icon or sprite changes.
 const x=a.cx,y=a.cy,rx=a.w*.41,ry=a.h*.32;
 for(let i=0;i<2;i++){const ang=t*.003+i*PI;arc(x,y,rx,ry,ang,ang+1.45,purple[0],4*k,.75);arc(x,y,rx,ry,ang,ang+1.45,purple[2],1.9*k,.88);mote(x+Math.cos(ang+1.45)*rx,y+Math.sin(ang+1.45)*ry,3.8*k,ang,gold[2],.9);}
 oval(x,a.y+a.h*.77,a.w*.31,a.h*.085,gold[1],.78,1.4*k);
}
function gaze(a,b,t,k){
 if(t>=420)return;const q=clamp(t/170),alpha=1-clamp((t-170)/250);
 const x=a.cx,y=a.cy-a.h*.08,tx=b.cx,ty=b.cy,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 for(const dir of [-1,1]){const pts=[];for(let i=0;i<=14;i++){const p=i/14*q,f=Math.sin(PI*p)*dir*(4+Math.sin(t*.023+p*10)*1.5)*k;pts.push([x+dx*p+nx*f,y+dy*p+ny*f]);}stroke(pts,purple[1],3.7*k,alpha*.8);stroke(pts,purple[3],1.1*k,alpha);}
}
function steal(a,b,t,k){
 if(t>600)return;const q=ease(t/570),alpha=1-clamp((t-470)/130);
 if(t<220){
  for(let i=0;i<6;i++){const theta=i*TAU/6,rr=(9+15*ease(t/220))*k;mote(b.cx+Math.cos(theta)*rr,b.cy+Math.sin(theta)*rr*.76,5*k*(1-t/240),theta,purple[3],1-t/220);}
 }
 for(let i=0;i<7;i++){const f=clamp(q-i*.055),x=mix(b.cx,a.cx,f),y=mix(b.cy,a.cy,f)-Math.sin(PI*f)*(18+i*2)*k;
  mote(x,y,(5-i*.43)*k,Math.atan2(a.cy-b.cy,a.cx-b.cx)+PI/2,i%2?purple[3]:gold[2],alpha);
 }
 if(t>390)oval(a.cx,a.cy,a.w*.32,a.h*.23,purple[3],(1-clamp((t-390)/210))*.69,2*k);
}
renderers.umbreon=(j,t,a,b,bs,area)=>{
 const k=Math.max(16,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'alarido-umbreon':
  for(let i=0;i<3;i++)ripple(a,t-i*95,k,purple,46);
  field(area,t,k,purple);if(t<240)motion(j,0,-Math.sin(PI*t/240)*5*k);break;
 case 'alarido-impacto':ripple(b,t,k,purple,21);break;
 case 'umbreon-escudo':shell(a,t,k);break;
 case 'mal-de-ojo-umbreon':{
  const f=1-clamp(t/650);field(area,t,k,purple);oval(a.cx,a.cy,a.w*.28,a.h*.21,purple[1],f*.26);
  for(let i=0;i<2;i++)arc(a.cx,a.cy,a.w*.36,a.h*.27,t*.005+i*PI,t*.005+i*PI+1.9,purple[3],2*k,f*.8);
  break;
 }
 case 'mal-de-ojo-impacto':gaze(a,b,t,k);ripple(b,t,k,purple,24);break;
 case 'mal-de-ojo-provocado':{
  const f=clamp((3000-t)/180),x=b.cx,y=b.y+b.h*.76,rx=b.w*.34,ry=b.h*.105;
  oval(x,y,rx,ry,purple[1],f*.18);oval(x,y,rx,ry,purple[2],f*.85,1.8*k);
  for(let i=0;i<4;i++){const ang=i*TAU/4+t*.007;mote(x+Math.cos(ang)*rx,y+Math.sin(ang)*ry,3.9*k,ang,purple[3],f*.82);}
  break;
 }
 case 'pirueta-eclipse':{
  // Visual spin in place, never moves a unit to a different cell.
  const q=clamp(t/780),f=1-q,x=a.cx,y=a.y+a.h*.69;
  field(area,t,k,purple);
  if(t<430)moveSprite(j,j.u,0,-Math.sin(PI*t/430)*3*k,Math.sin(TAU*t/430)*19);
  for(let i=0;i<3;i++){
   const age=t-i*110;if(age<0||age>600)continue;const z=ease(age/600),rad=(13+70*z)*k,ang=age*.012+i*TAU/3;
   arc(x,y,rad,rad*.48,ang,ang+2.35,purple[0],8*k,(1-z)*.9);arc(x,y,rad,rad*.48,ang,ang+2.25,purple[2],3.8*k,(1-z)*.9);
   arc(x,y,rad*.91,rad*.43,ang+.15,ang+2.18,gold[2],1.4*k,(1-z)*.85);
   for(let p=0;p<4;p++){const theta=ang+p*.59;mote(x+Math.cos(theta)*rad,y+Math.sin(theta)*rad*.48,(5-p*.7)*k*(1-z),theta+PI/2,purple[3],f);}
  }
  // dark moon symbol formed from arcs, not an icon covering the unit
  const rr=a.w*.23;
  arc(x,y,rr,rr*.41,-PI*.28,PI*1.22,gold[2],2.2*k,f*.86);
  break;
 }
 case 'pirueta-eclipse-impacto':ripple(b,t,k,purple,29);break;
 case 'pirueta-eclipse-robo':steal(a,b,t,k);break;
 }
};
}


// Vulpix y Ninetales de hielo: ráfagas localizadas, alud y velo protector.
{
const ice=['#5299c7','#a1def3','#edfbff'],aurora=['#7ddbc8','#a6b8f5','#d8c2fa'];
function oval(x,y,rx,ry,c,alpha,w=0){
 if(alpha<=0||rx<=0||ry<=0)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}ctx.restore();
}
function stroke(pts,c,w,alpha){
 if(alpha<=0||pts.length<2)return;ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.strokeStyle=c;ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=w;ctx.beginPath();pts.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.restore();
}
function chip(x,y,s,ang,c,alpha){
 if(alpha<=0||s<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha*=clamp(alpha);ctx.fillStyle=c;ctx.strokeStyle=ice[0];ctx.lineWidth=Math.max(.65,s*.11);ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.44,-s*.2);ctx.lineTo(s*.34,s*.62);ctx.lineTo(-s*.48,s*.37);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function flake(x,y,s,ang,alpha){
 if(alpha<=0||s<=0)return;
 for(let i=0;i<3;i++){const a=ang+i*PI/3,dx=Math.cos(a)*s,dy=Math.sin(a)*s;stroke([[x-dx,y-dy],[x+dx,y+dy]],ice[2],Math.max(.7,s*.25),alpha);}
}
function blast(b,t,k,power=1){
 if(t<0||t>=500)return;const q=t/500,f=1-q,x=b.cx,y=b.y+b.h*.71,rad=(5+25*ease(q))*k*power;
 oval(x,y,rad,rad*.42,ice[1],f*.78,2*k);oval(x,y,rad*.72,rad*.30,ice[2],f*.60,1*k);
 for(let i=0;i<9;i++){const th=i*TAU/9+.3;chip(x+Math.cos(th)*rad,y+Math.sin(th)*rad*.52-12*k*Math.sin(PI*q),(4.1-i%3)*k*f,th+q*3,ice[i%3],f);}
}
function gust(a,b,t,k){
 if(t>400)return;const q=clamp(t/250),f=1-clamp((t-250)/150),x=a.cx,y=a.cy-a.h*.06,dx=b.cx-x,dy=b.cy-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 for(let n=0;n<5;n++){const pts=[],off=(n-2)*4.5*k;for(let i=0;i<=22;i++){let p=i/22*q,w=off+Math.sin(p*15-t*.026+n)*2.5*k;pts.push([x+dx*p+nx*w,y+dy*p+ny*w]);}stroke(pts,n%2?ice[2]:ice[1],(n%2?2.1:4.2)*k,f*.80);}
 for(let i=0;i<9;i++){const p=clamp(q-i*.09),off=(i%3-1)*8*k;flake(x+dx*p+nx*off,y+dy*p+ny*off,2.7*k,i*.6,f*.85);}
}
function stormTile(r,t,k,i){
 if(t<0||t>1500)return;const f=clamp(t/100)*clamp((1500-t)/300),x=r.cx,y=r.y+r.h*.70;
 oval(x,y,r.w*.36,r.h*.115,'#83cce8',f*.15);oval(x,y,r.w*.34,r.h*.105,ice[1],f*.46,1.3*k);
 for(let n=0;n<7;n++){const p=(t*.00092+n*.143+i*.17)%1,th=n*TAU/7+p*TAU;const rr=r.w*.33*(.60+.35*Math.sin(PI*p));flake(x+Math.cos(th)*rr,y+Math.sin(th)*r.h*.13-p*r.h*.42,2.4*k,th,f*Math.sin(PI*p)*.88);}
}
function avalancheTile(r,t,k,i){
 if(t<0||t>720)return;
 const q=clamp(t/220),fade=1-clamp((t-350)/370),x=r.cx,y=r.y+r.h*.70;
 oval(x,y,r.w*.36,r.h*.12,ice[1],fade*.25);oval(x,y,r.w*.35,r.h*.1,ice[2],fade*.58,1.3*k);
 for(let n=0;n<6;n++){const p=clamp((t-n*19)/210);if(t<n*19)continue;const d=(n-2.5)*r.w*.11,yy=y-(1-p)*(34+(n%3)*12)*k;
  chip(x+d,yy,(6.2+n%3)*k*(1-clamp((t-220)/500)),.16+n*.31,ice[n%3],fade);}
 if(t>100)blast(r,t-100,k,.74);
}
function ribbon(r,t,k,persistent){
 const x=r.cx,y=r.y+r.h*.77,rx=r.w*.32,ry=r.h*.083;
 const f=persistent?.62:clamp((1300-t)/450)*clamp(t/160);
 oval(x,y,rx,ry,aurora[0],f*.42,1.7*k);
 for(let n=0;n<3;n++){
  const pts=[],ph=t*.004+n*TAU/3;
  for(let i=0;i<=22;i++){const p=i/22,xx=x+(p-.5)*r.w*.69,yy=y-r.h*(persistent?.06:.22)-Math.sin(p*PI)*r.h*(persistent?.08:.19)+Math.sin(p*9+ph)*(persistent?2:4)*k;pts.push([xx,yy]);}
  stroke(pts,aurora[n],(persistent?1.5:3.3)*k,f*(persistent?.68:.84));
 }
 for(let i=0;i<4;i++){const th=t*.004+i*TAU/4;flake(x+Math.cos(th)*rx,y+Math.sin(th)*ry-3*k,(persistent?1.8:3.1)*k,th,f);}
}
renderers.vulpix=(j,t,a,b,bs,area)=>{
 const k=Math.max(16,Math.min(a.w,a.h))/78*(j.name==='Ninetales'?1.06:.93);
 switch(j.id){
 case 'ventisca-vulpix':gust(a,b,t,k);break;
 case 'ventisca-vulpix-impacto':blast(j.bs[0]||b,t,k);break;
 case 'ventisca-vulpix-empuje':{
  const q=clamp(t/220),f=1-ease(q),origin=j.a,dx=(origin.cx-b.cx)*f,dy=(origin.cy-b.cy)*f;
  if(q<1)targetMotion(j,0,dx,dy,(Math.sign(b.cx-origin.cx)||1)*6*Math.sin(q*PI));
  if(t<400)blast(b,t,k,.74);break;
 }
 case 'ventisca-vulpix-tormenta':
  for(let i=0;i<area.length;i++)stormTile(area[i],t,k,i);break;
 case 'alud-vulpix-aviso':{
  const q=clamp(t/600),x=b.cx,y=b.y+b.h*.70;
  oval(x,y,b.w*.38,b.h*.13,ice[1],.25+.35*q,1.5*k);
  for(let i=0;i<4;i++){const px=x+(i-1.5)*b.w*.17,py=b.y+5*k+Math.sin(t*.012+i)*3*k;flake(px,py,3*k, i,.65*q);}
  if(t>370){const fall=clamp((t-370)/230);for(let i=0;i<5;i++){const dx=(i-2)*b.w*.12,yy=y-(1-ease(fall))*(52+i%2*10)*k;chip(x+dx,yy,(7.5+i%2*2)*k,.18+i*.31,ice[i%3],.93);}}
  break;
 }
 case 'alud-vulpix-caida':
  for(let i=0;i<area.length;i++)avalancheTile(area[i],t,k,i);
  break;
 case 'alud-vulpix-impacto':blast(b,t,k,.95);break;
 case 'alud-vulpix-inmovilizado':{
  const f=clamp((1500-t)/200);oval(b.cx,b.y+b.h*.76,b.w*.32,b.h*.10,ice[1],f*.70,1.6*k);
  for(let i=0;i<4;i++){const a0=i*TAU/4;chip(b.cx+Math.cos(a0)*b.w*.30,b.y+b.h*.77+Math.sin(a0)*b.h*.08,3.8*k,a0,ice[2],f);}
  break;
 }
 case 'velo-aurora-inicio':ribbon(a,t,k,false);break;
 case 'velo-aurora-aliado':{
  // Visual remains on the recipient after the caster dies.
  if(t<1300)ribbon(b,t,k,false);else ribbon(b,t,k,true);
  break;
 }
 }
};
}


{
// Zeraora: compact, angular electric effects with gold edges and cyan-white cores.
const gold='#f5cb4e', pale='#fff2ac', cyan='#9ceeff', white='#f9ffff', deep='#946023';
function stroke(p,c,w,alpha){
 if(p.length<2||w<=0||alpha<=0)return;
 ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,c,w,f){
 if(rx<=0||ry<=0||f<=0)return;
 ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.stroke();ctx.restore();
}
function bolt(x,y,xx,yy,k,t,alpha=1,amp=7,weight=1){
 const dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy);if(len<.1)return;
 const nx=-dy/len,ny=dx/len,n=Math.max(2,Math.min(18,Math.ceil(len/(13*k)))),pts=[];
 for(let i=0;i<=n;i++){const p=i/n,off=(i===0||i===n?0:Math.sin(i*2.7+Math.floor(t/48)*1.57)*amp*k*(.5+.5*Math.sin(p*PI)));pts.push([mix(x,xx,p)+nx*off,mix(y,yy,p)+ny*off]);}
 stroke(pts,deep,5*k*weight,alpha*.45);stroke(pts,gold,3.2*k*weight,alpha*.89);stroke(pts,pale,1.8*k*weight,alpha);stroke(pts,white,.7*k*weight,alpha*.9);
}
function spark(x,y,r,f,c=gold){
 if(r<=0||f<=0)return;
 ctx.save();ctx.globalAlpha=clamp(f);ctx.fillStyle=c;ctx.beginPath();
 ctx.moveTo(x,y-r);ctx.lineTo(x+r*.26,y-r*.24);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.24,y+r*.24);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.24,y+r*.24);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.24,y-r*.24);ctx.closePath();ctx.fill();ctx.restore();
}
function discharge(r,t,k,power=1){
 const q=clamp(t/410),f=1-q,x=r.cx,y=r.cy,radius=(8+23*ease(q))*k*power;
 if(q>=1)return;
 oval(x,y+5*k,radius,radius*.61,gold,1.6*k,f*.58);
 if(t<130)spark(x,y,13*k*power*(1-t/180),f,pale);
 for(let i=0;i<7;i++){const a=i*TAU/7+.25,rr=radius*(.75+i%3*.14),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.74;
 bolt(x+Math.cos(a)*rr*.33,y+Math.sin(a)*rr*.23,xx,yy,k,t,f*.93,3.8,.65);
 spark(xx,yy,(2.5+i%2)*k*(1-q*.5),f,i%3?gold:cyan);}
}
function dash(j,t,a,b,k){
 const from=j.a,moved=j.moved===true,to=moved?a:b;
 const q=clamp(t/180),p=ease(q),f=1-clamp((t-150)/230);
 const x=mix(from.cx,to.cx,p),y=mix(from.cy,to.cy,p);
 if(moved&&q<1)motion(j,x-a.cx,y-a.cy);
 // The sprite itself remains unchanged. Lightning trails linger after arrival.
 for(let i=0;i<3;i++){const start=Math.max(0,p-(.38+i*.16)),xx=mix(from.cx,to.cx,start),yy=mix(from.cy,to.cy,start)+(i-1)*6*k;
 bolt(xx,yy,x,y+(i-1)*3*k,k,t+i*29,f*(1-i*.20),8-i*1.6,i===0?1:.6);}
 if(t<180)spark(x,y,11*k*(.5+.5*Math.sin(q*PI)),f,cyan);
 if(t>=120&&moved)discharge(a,t-120,k,.65);
}
function slash(a,b,t,k){
 const q=clamp(t/260),f=1-q,x=b.cx,y=b.cy,ang=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 const points=[];for(let i=0;i<=14;i++){const p=i/14,th=ang-1.0+p*2.0+q*.5,rr=(19+8*Math.sin(p*PI))*k;points.push([x+Math.cos(th)*rr,y+Math.sin(th)*rr*.85]);}
 stroke(points,deep,5*k,f*.55);stroke(points,gold,3.5*k,f);stroke(points,white,1.3*k,f);
 discharge(b,t,k,.68);
}
function haste(a,t,k){
 const f=clamp((5000-t)/300)*clamp(t/100),x=a.cx,y=a.y+a.h*.80;
 oval(x,y,a.w*.31,a.h*.085,gold,1.6*k,.65*f);
 for(let i=0;i<4;i++){const ph=i*TAU/4+t*.009,xx=x+Math.cos(ph)*a.w*.32,yy=y+Math.sin(ph)*a.h*.09;
 bolt(xx,yy,xx+Math.sin(ph)*5*k,yy-9*k,k,t,f*.79,1.8,.55);}
}
renderers.zeraora=(j,t,a,b,bs,area)=>{
 const k=Math.max(15,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'voltiocambio-ida':case 'voltiocambio-vuelta':dash(j,t,a,b,k);break;
 case 'voltiocambio-impacto':discharge(b,t,k,.9);break;
 case 'voltiocambio-acelerado':haste(a,t,k);break;
 case 'voltio-cruel-golpe':slash(a,b,t,k);break;
 case 'voltio-cruel-energia':{
  const q=clamp(t/430),f=1-q;
  for(let i=0;i<5;i++){const angle=i*TAU/5,rr=(7+20*ease(q))*k;const x=b.cx+Math.cos(angle)*rr,y=b.cy+Math.sin(angle)*rr*.6+q*7*k;spark(x,y,3.2*k*(1-q*.5),f,i%2?cyan:pale);}
  break;
 }
 case 'chispazo-zeraora':{
  const q=clamp(t/520),f=1-q,x=a.cx,y=a.y+a.h*.72,rx=a.w*(.14+.88*ease(q)),ry=a.h*(.10+.62*ease(q));
  oval(x,y,rx,ry*.58,deep,5*k,.40*f);oval(x,y,rx,ry*.58,gold,2.4*k,.85*f);oval(x,y,rx*.93,ry*.53,cyan,1.1*k,.72*f);
  for(let i=0;i<10;i++){const angle=i*TAU/10+t*.0015;bolt(x+Math.cos(angle)*rx*.24,y+Math.sin(angle)*ry*.14,x+Math.cos(angle)*rx,y+Math.sin(angle)*ry*.58,k,t,.8*f,4,.65);}
  for(const r of area)tileRing(r,Math.min(r.w,r.h),t,gold);
  break;
 }
 case 'chispazo-impacto':discharge(b,t,k,1.06);break;
 case 'chispazo-curacion':{
  const q=clamp(t/650),f=Math.sin(q*PI),x=a.cx,y=a.y+a.h*.76;
  oval(x,y,a.w*.32,a.h*.10,'#86e2a8',2*k,.8*f);
  for(let i=0;i<7;i++){const angle=i*TAU/7+t*.006,rr=a.w*.28*(1-q*.65);
    spark(x+Math.cos(angle)*rr,y-q*a.h*.45+Math.sin(angle)*8*k,3.7*k,f,i%2?'#aaf4b5':pale);}
  break;
 }
 }
};
}


{
// Absol: narrow crescent-shaped blades, dark violet with a silver edge.
const dark='#35304b', violet='#8d69c9', silver='#e6d9fc', white='#f9f4ff', rose='#c382ad';
function stroke(p,c,w,f){
 if(p.length<2||f<=0||w<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,c,w,f){
 if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.stroke();ctx.restore();
}
function shard(x,y,r,angle,c,f){
 if(r<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=c;ctx.beginPath();
 ctx.moveTo(-r*.36,0);ctx.lineTo(0,-r*1.6);ctx.lineTo(r*.36,0);ctx.lineTo(0,r*.75);ctx.closePath();ctx.fill();ctx.restore();
}
function crescent(x,y,r,angle,span,thick,f,k,flat=.78){
 if(f<=0||r<=0)return;
 const edge=[],inner=[];
 for(let i=0;i<=24;i++){const u=i/24,v=angle+(u-.5)*span,depth=thick*Math.pow(Math.sin(u*PI),.73);
 edge.push([x+Math.cos(v)*r,y+Math.sin(v)*r*flat]);inner.push([x+Math.cos(v)*(r-depth),y+Math.sin(v)*(r-depth)*flat]);}
 ctx.save();ctx.globalAlpha=clamp(f);ctx.fillStyle=dark;ctx.strokeStyle=violet;ctx.lineWidth=1.2*k;ctx.beginPath();edge.concat(inner.reverse()).forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 stroke(edge,silver,1.8*k,f*.95);stroke(edge.slice(6,19),white,.7*k,f*.85);
}
function slash(b,t,k,angle=-.5,power=1){
 const q=clamp(t/330),f=1-q,x=b.cx,y=b.cy;
 if(q>=1)return;
 crescent(x,y,(16+15*ease(q))*k*power,angle+q*1.2,2.1,10*k*power,f,k);
 for(let i=0;i<6;i++){const th=angle+i*TAU/6,rr=(7+20*ease(q))*k*power;shard(x+Math.cos(th)*rr,y+Math.sin(th)*rr*.68,3.8*k*(1-q*.5),th+PI/2,i%2?violet:silver,f);}
}
function arc(a,t,k){
 const q=clamp(t/440),f=clamp(t/55)*(1-clamp((t-250)/190)),x=a.cx,y=a.y+a.h*.65,r=a.w*(.38+.48*ease(q));
 for(let i=0;i<2;i++)crescent(x,y,r*(1-i*.12),-1.6+q*TAU+i*PI,PI*1.19,13*k,f*(1-i*.24),k,.60);
}
function dash(j,t,a,b,k){
 const q=clamp(t/210),p=ease(q),f=1-clamp((t-160)/200),o=j.a,end=j.moved?a:b;
 const x=mix(o.cx,end.cx,p),y=mix(o.cy,end.cy,p),ang=Math.atan2(end.cy-o.cy,end.cx-o.cx);
 if(j.moved&&q<1)motion(j,x-a.cx,y-a.cy);
 for(let i=0;i<3;i++){const u=Math.max(0,p-.23-i*.18),xx=mix(o.cx,end.cx,u),yy=mix(o.cy,end.cy,u);
 stroke([[xx,yy+(i-1)*7*k],[x,y+(i-1)*3*k]],i===1?silver:violet,(i===1?2.2:3.8)*k,f*(1-i*.18));}
 crescent(x,y,21*k,ang,2.2,10*k,f,k);
}
function guard(a,b,t,k,ulti=false,duration=3000,charged=false){
 const f=clamp(t/130)*clamp((duration-t)/170),x=a.cx,y=a.y+a.h*.79,r=a.w*.34;
 oval(x,y,r,a.h*.095,violet,2.7*k,f*.7);
 for(let i=0;i<3;i++){const phase=i*TAU/3+t*.0035;
 crescent(x,y-5*k,r,phase,1.12,6*k,f*.66,k,.35);}
 if(ulti){for(let i=0;i<4;i++){const th=i*PI/2+t*.008;shard(x+Math.cos(th)*r,y+Math.sin(th)*7*k-14*k,3*k,th,silver,f*.83);}}
 else if(b!==a){const g=.5+.3*Math.sin(t*.009);oval(b.cx,b.y+b.h*.76,b.w*.30,b.h*.08,charged?silver:rose,1.9*k,f*g);
 for(let i=0;i<4;i++){const th=i*PI/2;shard(b.cx+Math.cos(th)*b.w*.27,b.y+b.h*.76+Math.sin(th)*b.h*.07,3.2*k,th,rose,f*.65);}}
}
renderers.absol=(j,t,a,b,bs,area)=>{
 const k=Math.max(15,Math.min(a.w,a.h))/78;
 const ang=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 switch(j.id){
 case 'tajo-umbrio-arco':arc(a,t,k);for(const r of area)tileRing(r,Math.min(r.w,r.h),t,violet);break;
 case 'tajo-umbrio-desplazamiento':case 'golpe-bajo-desplazamiento':dash(j,t,a,b,k);break;
 case 'tajo-umbrio-impacto':slash(b,t,k,ang);break;
 case 'absol-ejecucion':{
  const c=j.bs[0]||b,q=clamp(t/550),f=1-q;
  const x=c.cx,y=c.cy,r=(20+12*ease(q))*k;
  stroke([[x-r,y-r*.8],[x+r,y+r*.8]],dark,7*k,f);stroke([[x-r,y-r*.8],[x+r,y+r*.8]],silver,2.3*k,f);
  stroke([[x-r,y+r*.8],[x+r,y-r*.8]],dark,7*k,f);stroke([[x-r,y+r*.8],[x+r,y-r*.8]],silver,2.3*k,f);
  for(let i=0;i<8;i++){const th=i*TAU/8;shard(x+Math.cos(th)*r*q,y+Math.sin(th)*r*q,4*k,th,violet,f);}
  break;
 }
 case 'golpe-bajo-guardia':guard(a,alive(j.targets[0])?b:a,t,k,false,3000,j.u._golpeBajo?.golpeado);break;
 case 'golpe-bajo-impacto':{
  slash(b,t,k,ang,1.3);
  if(!j.moved){const q=clamp(t/170),x=mix(a.cx,b.cx,ease(q)),y=mix(a.cy,b.cy,ease(q));crescent(x,y,23*k,ang,2.35,12*k,1-clamp(t/300),k);}
  break;
 }
 case 'golpe-bajo-inmovilizado':{
  const f=clamp((1000-t)/170),x=b.cx,y=b.y+b.h*.77;
  oval(x,y,b.w*.32,b.h*.10,violet,2*k,f*.75);
  for(let i=0;i<4;i++){const th=i*PI/2;shard(x+Math.cos(th)*b.w*.29,y+Math.sin(th)*b.h*.075,4*k,th,silver,f);}
  break;
 }
 case 'cercenador-proteccion':guard(a,a,t,k,true,j.duration);break;
 case 'cercenador-oleada':{
  const q=clamp(t/230),f=1-q;
  const c=area[0]||b,r=c.w*(.6+1.6*ease(q));crescent(c.cx,c.cy,r,Math.atan2(c.cy-a.cy,c.cx-a.cx)+(j.phase||0)*1.25,PI*1.22,15*k,f,k,.72);
  for(const r of area)tileRing(r,Math.min(r.w,r.h),t,violet);break;
 }
 case 'cercenador-impacto':slash(b,t,k,ang+(j.phase||0)*.9,.75);break;
 case 'cercenador-cuchilla':{
  const q=clamp(t/180),f=1-clamp((t-130)/250),x=mix(a.cx,b.cx,ease(q)),y=mix(a.cy,b.cy,ease(q));
  crescent(x,y,30*k,ang,2.45,14*k,f,k);
  stroke([[mix(a.cx,b.cx,Math.max(0,q-.3)),mix(a.cy,b.cy,Math.max(0,q-.3))],[x,y]],silver,1.7*k,f*.72);
  slash(b,t,k,ang,1.3);break;
 }
 case 'cercenador-coste':{
  const q=clamp(t/460),f=1-q;
  for(let i=0;i<6;i++){const th=i*TAU/6,rr=(8+24*ease(q))*k;shard(a.cx+Math.cos(th)*rr,a.cy+Math.sin(th)*rr*.65,4*k*(1-q*.5),th,rose,f);}
  break;
 }
 }
};
}


{
// Clefable: delicate fairy particles, pastel pink, warm moonlight and mint healing.
const pink='#eaa0cb', rose='#c368a0', pale='#ffe3f1', gold='#ffe5ad', white='#fff9ee', mint='#a2e8c1';
function line(p,c,w,f){
 if(p.length<2||f<=0||w<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,c,w,f,fill=false){
 if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=c;ctx.fill();}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function star(x,y,r,c,f){
 if(r<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.fillStyle=c;ctx.beginPath();
 ctx.moveTo(x,y-r);ctx.lineTo(x+r*.24,y-r*.24);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.24,y+r*.24);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.24,y+r*.24);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.24,y-r*.24);ctx.closePath();ctx.fill();ctx.restore();
}
function heart(x,y,r,f,healing=false){
 if(r<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.translate(x,y);ctx.scale(r,r);
 ctx.beginPath();ctx.moveTo(0,.92);ctx.bezierCurveTo(-.21,.65,-1.05,.20,-1.0,-.38);ctx.bezierCurveTo(-.94,-1.04,-.23,-1.03,0,-.47);ctx.bezierCurveTo(.23,-1.03,.94,-1.04,1.0,-.38);ctx.bezierCurveTo(1.05,.20,.21,.65,0,.92);ctx.closePath();
 ctx.fillStyle=healing?'#f7b7da':pink;ctx.fill();ctx.strokeStyle=healing?gold:rose;ctx.lineWidth=.10;ctx.stroke();ctx.beginPath();ctx.ellipse(-.40,-.44,.19,.12,-.28,0,TAU);ctx.fillStyle=white;ctx.fill();ctx.restore();
}
function moon(x,y,r,f){
 if(r<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.translate(x,y);ctx.scale(r,r);ctx.beginPath();ctx.arc(0,0,1,-1.15,4.65);ctx.quadraticCurveTo(-.3,-.55,.41,-.91);ctx.closePath();ctx.fillStyle=gold;ctx.fill();ctx.strokeStyle=white;ctx.lineWidth=.08;ctx.stroke();ctx.restore();
}
function burst(b,t,k,heal=false){
 const q=clamp(t/650),f=1-q,x=b.cx,y=b.y+b.h*.76,rx=b.w*(.14+.24*ease(q));
 oval(x,y,rx,rx*.26,heal?mint:pink,1.8*k,f*.75);
 for(let i=0;i<7;i++){const th=i*TAU/7,xx=x+Math.cos(th)*rx,yy=y+Math.sin(th)*rx*.26-q*b.h*.39;
 star(xx,yy,(2.3+i%2*1.6)*k*(1-q*.5),heal?(i%2?mint:gold):(i%2?pink:pale),f*.9);}
 if(heal&&q<.45){const y0=y-b.h*.22-q*7*k;line([[x-4*k,y0],[x+4*k,y0]],mint,2*k,f);line([[x,y0-4*k],[x,y0+4*k]],mint,2*k,f);}
}
function shock(a,t,k,area){
 const q=clamp(t/650),f=1-q,x=a.cx,y=a.y+a.h*.76,rx=a.w*(.10+.95*ease(q));
 oval(x,y,rx,rx*.42,pink,2.4*k,f*.75);oval(x,y,rx*.91,rx*.37,gold,1*k,f*.72);
 for(let i=0;i<8;i++){const th=i*TAU/8;star(x+Math.cos(th)*rx,y+Math.sin(th)*rx*.42,3.8*k*(1-q*.52),i%2?gold:pale,f);}
 for(const r of area)tileRing(r,Math.min(r.w,r.h),t,pink);
}
function shield(a,t,k){
 const x=a.cx,y=a.cy+4*k,rx=a.w*.34,ry=a.h*.34,q=clamp(t/230),f=clamp((3000-t)/350)*(.45+.55*q);
 oval(x,y,rx,ry,pale,1,f*.10,true);oval(x,y,rx,ry,rose,2.5*k,f*.48);oval(x,y,rx*.94,ry*.95,gold,1.7*k,f*.82);
 for(let i=0;i<5;i++){const th=t*.004+i*TAU/5;star(x+Math.cos(th)*rx,y+Math.sin(th)*ry,3.5*k,i%2?pink:gold,f);}
}
function flyHeart(a,b,t,k,healing){
 const q=clamp(t/(healing?300:200)),p=smooth(q),f=healing?1:1-clamp((t-150)/170),x=mix(a.cx,b.cx,p),y=mix(a.cy,b.cy,p)-Math.sin(p*PI)*18*k;
 for(let i=1;i<=5;i++){const v=Math.max(0,p-i*.05);star(mix(a.cx,b.cx,v),mix(a.cy,b.cy,v)-Math.sin(v*PI)*18*k,2.5*k*(1-i*.11),healing?gold:pink,f*(1-i*.13));}
 heart(x,y,(healing?11:7)*k*(.85+.15*Math.sin(t*.02)),f,healing);
 if(!healing&&t>140)burst(b,t-140,k*.7);
}
renderers.clefable=(j,t,a,b,bs,area)=>{
 const k=Math.max(15,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'senuelo-clefable':shock(a,t,k,area);break;
 case 'senuelo-escudo':shield(a,t,k);break;
 case 'senuelo-provocado':{
  const x=b.cx,y=b.y+b.h*.77,r=b.w*.28,f=.55+.23*Math.sin(t*.009);
  oval(x,y,r,b.h*.10,pink,2*k,f);
  for(let i=0;i<3;i++){const th=t*.005+i*TAU/3;star(x+Math.cos(th)*r,y+Math.sin(th)*b.h*.10,3.0*k,gold,f);}
  if(t<350){const p=clamp(t/350);const x0=mix(a.cx,b.cx,p),y0=mix(a.cy,b.cy,p);heart(x0,y0,5*k,1-p*.6);}
  break;
 }
 case 'luz-lunar-clefable':{
  const q=clamp(t/2900),f=clamp(t/160)*clamp((3000-t)/550);
  moon(a.cx,a.y-11*k,11*k,f*.86);
  for(let i=0;i<3;i++){const age=t-i*1000;if(age>=0&&age<650)shock(a,age,k,area);}
  for(let i=0;i<5;i++){const th=t*.002+i*TAU/5;star(a.cx+Math.cos(th)*a.w*.32,a.cy+Math.sin(th)*a.h*.19,2.7*k,gold,f*.78);}
  break;
 }
 case 'luz-lunar-curacion':{
  const q=clamp(t/900),f=1-q;
  moon(b.cx,b.y+5*k,7*k,f*.65);burst(b,t,k,true);break;
 }
 case 'beso-drenaje-clefable':shock(a,t,k,area);break;
 case 'beso-drenaje-impacto':flyHeart(a,b,t,k,false);break;
 case 'beso-drenaje-corazon':{
  // Exactly the same minimum-current-HP fallback as the heal callback.
  const objetivo=alive(j.targets[0])?j.targets[0]:j.friends.filter(alive).sort((u,v)=>u.hp-v.hp)[0];
  const destino=unitRect(objetivo)||b;
  flyHeart(j.a,destino,t,k,true);break;
 }
 case 'beso-drenaje-curacion':burst(b,t,k*1.15,true);break;
 }
};
}


{
// Espeon: compact psychic spheres and a geometric, expanding psychic field.
const dark='#594377', violet='#9367cd', magenta='#d58ec8', light='#e7d2ff', white='#f9efff';
function line(p,c,w,f){
 if(p.length<2||f<=0||w<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,c,w,f,fill=false){
 if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=c;ctx.fill();}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function diamond(x,y,r,c,f,ang=0){
 if(r<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.translate(x,y);ctx.rotate(ang);ctx.fillStyle=c;ctx.beginPath();
 ctx.moveTo(0,-r);ctx.lineTo(r*.62,0);ctx.lineTo(0,r);ctx.lineTo(-r*.62,0);ctx.closePath();ctx.fill();ctx.restore();
}
function orb(x,y,r,t,k,f,ultimate=false){
 if(r<=0||f<=0)return;
 oval(x,y,r,r,dark,1,f*.92,true);oval(x,y,r*.84,r*.84,ultimate?magenta:violet,1,f,true);
 oval(x,y,r*.94,r*.94,light,1.3*k,f*.85);
 oval(x-r*.20,y-r*.25,r*.35,r*.26,white,1,f*.82,true);
 for(let i=0;i<2;i++){const ph=i*PI+t*.022,rx=r*1.35;diamond(x+Math.cos(ph)*rx,y+Math.sin(ph)*rx*.54,2.1*k,white,f*.8,ph);}
}
function head(a,b){
 const dir=Math.sign(b.cx-a.cx)||1;
 return {x:a.cx+dir*a.w*.14,y:a.y+a.h*.32};
}
function splash(b,t,k,power=1){
 const q=clamp(t/340),f=1-q,x=b.cx,y=b.cy,rr=(7+20*ease(q))*k*power;
 if(q>=1)return;
 oval(x,y,rr,rr*.75,violet,2.5*k,f*.66);oval(x,y,rr*.88,rr*.68,light,1*k,f*.65);
 for(let i=0;i<6;i++){const th=i*TAU/6+q,px=x+Math.cos(th)*rr,py=y+Math.sin(th)*rr*.74;diamond(px,py,3.8*k*(1-q*.5),i%2?magenta:light,f,th);}
 if(t<90)diamond(x,y,8*k*power*(1-t/100),white,f);
}
function shot(j,a,b,t,k,ultimate){
 const o=head(j.a,b),dst=j.bs[0]||b,travel=ultimate?140:175,p=ease(clamp(t/travel)),sgn=(j.phase||0)%2?1:-1,arc=ultimate?13:7;
 const point=u=>({x:mix(o.x,dst.cx,u),y:mix(o.y,dst.cy,u)+sgn*Math.sin(u*PI)*arc*k});
 if(t<travel){const q=point(p),path=[];for(let i=0;i<=12;i++){const u=Math.max(0,p-(1-i/12)*.35),v=point(u);path.push([v.x,v.y]);}
 line(path,dark,4.0*k,.55);line(path,ultimate?magenta:violet,2.7*k,.86);line(path,light,.9*k,.9);orb(q.x,q.y,(ultimate?5.4:7.6)*k,t,k,1,ultimate);
 }
 // Immediate contact cue at the engine hit, followed by the larger arrival ripple.
 if(t<90)diamond(dst.cx,dst.cy,3.2*k*(1-t/100),light,.75);
 if(t>=travel)splash(dst,t-travel,k,ultimate?.65:.90);
}
function marker(r,t,k){
 const q=clamp(t/500),x=r.cx,y=r.y+r.h*.76,rx=r.w*.36,ry=r.h*.10;
 oval(x,y,rx,ry,dark,3*k,.30);oval(x,y,rx,ry,magenta,1.6*k,.38+.45*q);
 for(let i=0;i<4;i++){const th=i*PI/2+t*.008;diamond(x+Math.cos(th)*rx,y+Math.sin(th)*ry,3.3*k,light,.5+.3*q,th);}
 // The psychic energy gathers progressively above the marked target.
 orb(r.cx,r.y+r.h*.16,Math.max(1,(3+7*ease(q))*k),t,k,.3+.67*q);
}
function blastTile(r,t,k,i){
 const q=clamp(t/520),f=1-q,x=r.cx,y=r.y+r.h*.76,ry=r.h*.12;
 oval(x,y,r.w*.36*(.5+.5*ease(q)),ry,magenta,1.5*k,f*.67);
 oval(x,y,r.w*.30,ry,violet,1,f*.09,true);
 if(t<300){for(let n=0;n<3;n++){const th=n*TAU/3+i,rr=r.w*.23,px=x+Math.cos(th)*rr,py=y+Math.sin(th)*ry-q*23*k;diamond(px,py,3.5*k*(1-q*.5),n%2?light:magenta,f,th);}}
}
function reserve(a,t,k){
 const f=clamp(t/85)*clamp((1550-t)/225),x=a.cx,y=a.y+a.h*.35,r=a.w*.34;
 oval(x,y,r,r*.44,violet,1.5*k,f*.53);
 for(let i=0;i<4;i++){const th=t*.009+i*TAU/4,px=x+Math.cos(th)*r,py=y+Math.sin(th)*r*.44;orb(px,py,3.5*k,t+i*29,k,f*.93,true);}
}
renderers.espeon=(j,t,a,b,bs,area)=>{
 const k=Math.max(15,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'psicocarga-espeon':shot(j,a,b,t,k,false);break;
 case 'premonicion-espeon-aviso':marker(b,t,k);break;
 case 'premonicion-espeon-area':{
  for(let i=0;i<area.length;i++)blastTile(area[i],t,k,i);
  const c=area[0]||b,q=clamp(t/520),f=1-q,x=c.cx,y=c.y+c.h*.70,r=c.w*(.28+1.6*ease(q));
  oval(x,y,r,r*.46,dark,4*k,f*.38);oval(x,y,r,r*.46,magenta,2*k,f*.8);oval(x,y,r*.92,r*.41,light,1*k,f*.67);
  break;
 }
 case 'premonicion-espeon-impacto':splash(b,t,k,1.13);break;
 case 'premonicion-espeon-slow':{
  const f=clamp((1500-t)/230),x=b.cx,y=b.y+b.h*.76,r=b.w*.28;
  oval(x,y,r,b.h*.10,violet,1.8*k,f*.70);
  for(let i=0;i<3;i++){const th=i*TAU/3-t*.0025;diamond(x+Math.cos(th)*r,y+Math.sin(th)*b.h*.1,3.1*k,magenta,f*.85,th);}
  break;
 }
 case 'poder-reserva-espeon':reserve(a,t,k);break;
 case 'poder-reserva-proyectil':shot(j,a,b,t,k,true);break;
 }
};
}

{
// Three original elemental effects: crystalline ice, cotton/leaf wind, spectral smoke.
const ice=['#407c9f','#80d7ee','#d7faff'],plant=['#4f9563','#91d8a1','#f5f1d4'],ghost=['#493956','#9970bc','#e5baf5'];
function line(p,c,w,f){
 if(p.length<2||f<=0||w<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function poly(p,c,f,edge=null,w=1){
 if(p.length<3||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function oval(x,y,rx,ry,c,w,f,fill=false){
 if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=c;ctx.fill();}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function crystal(x,y,r,ang,f,long=false){
 if(r<=0||f<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);const h=(long?2.3:1.35)*r;
 poly([[0,-h],[r*.67,-r*.25],[r*.47,r*.82],[-r*.45,r*.82],[-r*.67,-r*.25]],ice[1],f,ice[0],.9);
 poly([[0,-h],[r*.67,-r*.25],[r*.47,r*.82],[0,r*.60]],ice[0],f*.68);
 line([[0,-h],[0,r*.60]],ice[2],.9,f);ctx.restore();
}
function leaf(x,y,r,ang,f){
 if(r<=0||f<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=clamp(f);ctx.fillStyle=plant[1];ctx.strokeStyle=plant[0];ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(-r*.2,-r*.9,r,0);ctx.quadraticCurveTo(r*.12,r*.83,-r,0);ctx.fill();ctx.stroke();ctx.restore(); 
}
function cotton(x,y,r,f){
 if(r<=0||f<=0)return;
 oval(x-r*.43,y,r*.54,r*.48,plant[2],1,f,true);oval(x+r*.36,y,r*.55,r*.49,plant[2],1,f,true);oval(x,y-r*.36,r*.59,r*.55,'#fffdf1',1,f,true);
}
function smoke(x,y,r,f,c=ghost[1]){
 if(r<=0||f<=0)return;
 oval(x-r*.42,y+r*.13,r*.63,r*.48,c,1,f*.75,true);oval(x+r*.34,y,r*.55,r*.60,c,1,f*.66,true);oval(x,y-r*.32,r*.65,r*.64,c,1,f*.48,true);
}
function burst(b,t,k,palette,kind,power=1){
 const q=clamp(t/500),f=1-q,x=b.cx,y=b.y+b.h*.71,rx=(8+23*ease(q))*k*power;
 if(q>=1)return;oval(x,y,rx,rx*.44,palette[1],2*k,f*.75);
 for(let i=0;i<8;i++){const th=i*TAU/8,xx=x+Math.cos(th)*rx,yy=y+Math.sin(th)*rx*.6-q*9*k;
 if(kind==='ice')crystal(xx,yy,(3+i%2)*k*(1-q*.5),th+PI/2,f);
 else if(kind==='plant')leaf(xx,yy,(4+i%2)*k,th+t*.005,f);
 else smoke(xx,yy,(4+i%2)*k,f*.76);}
}
function flight(j,a,b,t,k,kind,area){
 const q=clamp(t/(kind==='lance'?270:180)),p=ease(q),f=1-clamp((t-150)/230),o=j.a,end=kind==='lance'?(area[area.length-1]||j.bs[0]||b):(j.bs[0]||b);
 const x=mix(o.cx,end.cx,p),y=mix(o.cy,end.cy,p),ang=Math.atan2(end.cy-o.cy,end.cx-o.cx);
 if(t<350){
 const tr=[];for(let i=0;i<12;i++){const u=Math.max(0,p-(1-i/11)*.4);tr.push([mix(o.cx,end.cx,u),mix(o.cy,end.cy,u)]);}
 const pal=kind==='ghost'?ghost:ice;line(tr,pal[0],4*k,f*.45);line(tr,pal[1],2.7*k,f*.9);line(tr,pal[2],1.1*k,f*.9);
 if(kind==='ghost'){smoke(x,y,8*k,f);oval(x,y,5*k,5*k,ghost[2],1.2*k,f);}
 else crystal(x,y,(kind==='lance'?9:5.8)*k,ang+PI/2,f,kind==='lance');
 }
 if(kind==='ice'&&t>=130)burst(end,t-130,k,ice,'ice',.7);
}
function field(area,t,k,pal,kind){
 for(let i=0;i<area.length;i++){const r=area[i],q=clamp((t-i%4*22)/670),f=1-q;
 if(t<i%4*22)continue;const x=r.cx,y=r.y+r.h*.77;
 oval(x,y,r.w*.36,r.h*.18,pal[0],1,f*.17,true);oval(x,y,r.w*.35,r.h*.13,pal[1],1.6*k,f*.68);
 for(let n=0;n<3;n++){const th=n*TAU/3+i,xx=x+Math.cos(th)*r.w*.21,yy=y+Math.sin(th)*r.h*.09;
 if(kind==='ice')crystal(xx,yy-5*k*q,(5+n%2*3)*k*clamp(q*7),th*.3,f);
 else if(kind==='plant')cotton(xx,yy-12*k*q,6*k,f*.8);
 else smoke(xx,yy-12*k*q,8*k,f*.65);}
 }
}
function push(j,b,t,k){
 const q=clamp(t/230),f=1-ease(q);if(q<1)targetMotion(j,0,(j.a.cx-b.cx)*f,(j.a.cy-b.cy)*f);
 burst(b,t,k,plant,'plant',.7);
}
function portal(r,t,k,f){
 const x=r.cx,y=r.y+r.h*.77,rx=r.w*.36,ry=r.h*.12;
 oval(x,y,rx,ry,ghost[0],1,f*.37,true);oval(x,y,rx,ry,ghost[1],2.4*k,f*.86);oval(x,y,rx*.83,ry*.78,ghost[2],1.1*k,f*.75);
 for(let i=0;i<5;i++){const th=i*TAU/5+t*.01;smoke(x+Math.cos(th)*rx,y+Math.sin(th)*ry-7*k,6*k,f*.8);}
}
renderers.trio=(j,t,a,b,bs,area)=>{
 const k=Math.max(15,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'viento-hielo-glaceon':flight(j,a,b,t,k,'ice',area);break;
 case 'carambano-glaceon':flight(j,a,b,t,k,'lance',area);break;
 case 'glaceon-impacto':burst(b,t,k,ice,'ice');break;
 case 'campo-glacial-area':field(area,t,k,ice,'ice');break;
 case 'campo-glacial-congelado':{
  const f=clamp((1500-t)/180),x=b.cx,y=b.y+b.h*.80;
  oval(x,y,b.w*.34,b.h*.13,ice[1],1.7*k,f*.7);
  for(let i=0;i<5;i++){const th=i*TAU/5;crystal(x+Math.cos(th)*b.w*.27,y+Math.sin(th)*b.h*.075,7*k,th*.17,f);}
  break;
 }
 case 'campo-glacial-vulnerable':{
  if(!j.targets[0]?.frozen){const f=clamp((1500-t)/180);oval(b.cx,b.y+b.h*.76,b.w*.29,b.h*.085,ice[0],1.8*k,f*.64);for(let i=0;i<3;i++){const th=i*TAU/3+t*.003;crystal(b.cx+Math.cos(th)*b.w*.27,b.y+b.h*.76+Math.sin(th)*b.h*.08,3.8*k,th,f);}}break;
 }
 case 'rizo-algodon-escudo':{
  const f=clamp(t/170)*clamp((4000-t)/350),x=b.cx,y=b.cy,rx=b.w*.34,ry=b.h*.34;
  oval(x,y,rx,ry,plant[2],1,f*.11,true);oval(x,y,rx,ry,plant[1],2.3*k,f*.7);
  for(let i=0;i<6;i++){const th=i*TAU/6+t*.002;cotton(x+Math.cos(th)*rx,y+Math.sin(th)*ry,5*k,f*.78);}
  break;
 }
 case 'ciclon-hojas':{
  const q=clamp(t/580),f=1-clamp((t-470)/280),end=area[area.length-1]||b;
  for(let i=0;i<18;i++){const p=clamp(q-i*.034),ang=t*.014+i*1.6,x=mix(a.cx,end.cx,p),y=mix(a.cy,end.cy,p),r=(8+12*p)*k;
   if(p>0){leaf(x+Math.cos(ang)*r,y+Math.sin(ang)*r,5.2*k,ang,f*.86);line([[x-5*k,y],[x,y-4*k],[x+5*k,y]],plant[2],1.2*k,f*.55);}
  }
  for(const r of area)tileRing(r,Math.min(r.w,r.h),t,plant[1]);break;
 }
 case 'ciclon-impacto':case 'danza-pelusa-impacto':burst(b,t,k,plant,'plant');break;
 case 'ciclon-empuje':case 'danza-pelusa-empuje':push(j,b,t,k);break;
 case 'ciclon-acelerado':{
  const x=b.cx,y=b.y+b.h*.77,f=clamp((3000-t)/220);
  oval(x,y,b.w*.30,b.h*.085,plant[1],1.7*k,f*.7);
  for(let i=0;i<4;i++){const th=t*.008+i*TAU/4;leaf(x+Math.cos(th)*b.w*.28,y+Math.sin(th)*b.h*.08,4.4*k,th,f);}
  break;
 }
 case 'danza-pelusa-salto':{
  const q=clamp(t/230),h=Math.sin(q*PI)*a.h*.20;
  if(q<1)motion(j,0,-h);
  const x=a.cx,y=a.y+a.h*.77;oval(x,y,a.w*.22*(1-.18*Math.sin(q*PI)),a.h*.07,plant[0],1,.20,true);
  if(t>120){field(area,t-120,k,plant,'plant');burst(a,t-120,k,plant,'plant',1.25);}
  break;
 }
 case 'danza-pelusa-curacion':{
  const q=clamp(t/650),f=1-q,x=b.cx,y=b.y+b.h*.76;
  oval(x,y,b.w*.35*ease(q),b.h*.13*ease(q),plant[1],1.8*k,f*.85);
  for(let i=0;i<6;i++){const th=i*TAU/6+t*.004;cotton(x+Math.cos(th)*b.w*.28,y+Math.sin(th)*b.h*.08-q*b.h*.45,4.0*k,f*.85);}
  break;
 }
 case 'fantasma-veneno':{
  const x=b.cx,y=b.y+b.h*.78,f=.45+.13*Math.sin(t*.007);
  oval(x,y,b.w*.30,b.h*.095,ghost[1],1.4*k,f);
  for(let i=0;i<3;i++){const q=(t*.0009+i*.33)%1,th=i*TAU/3+t*.003;oval(x+Math.cos(th)*b.w*.23,y-q*18*k+Math.sin(th)*5*k,2.7*k,2.7*k,ghost[1],1,f*(1-q),true);}
  break;
 }
 case 'comesuenos-carga':flight(j,a,b,t,k,'ghost',area);break;
 case 'fantasma-teletransporte':{
  const q=clamp(t/470);if(t<115)hideForShell(j);
  portal(j.a,t,k,1-clamp(t/260));portal(a,t,k,clamp(t/80)*(1-q));break;
 }
 case 'comesuenos-impacto':burst(b,t,k,ghost,'ghost');break;
 case 'comesuenos-dormido':{
  const f=clamp((1000-t)/180),x=b.cx,y=b.cy;
  oval(x,b.y+b.h*.75,b.w*.27,b.h*.08,ghost[2],1.4*k,f*.76);
  for(let i=0;i<3;i++){const q=(t/850+i*.33)%1,xx=x+(i-1)*6*k,yy=y-q*22*k,r=3.0*k;line([[xx-r,yy-r],[xx+r,yy-r],[xx-r,yy+r],[xx+r,yy+r]],ghost[2],1.25*k,f*(1-q));}
  break;
 }
 case 'sobresalto-area':field(area,t,k,ghost,'ghost');break;
 case 'sobresalto-impacto':burst(b,t,k,ghost,'ghost',1.1);break;
 }
};
}

{
// Original procedural water and electrical FX, independent of character artwork.
const agua=['#255a84','#62b9df','#d6fbff'],trueno=['#9d6929','#f6c55c','#fff6bb'],canto=['#4d6d96','#9fc9e5','#e3e1ff'];
function stroke(points,color,w,alpha){
 if(points.length<2||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();
}
function oval(x,y,rx,ry,c,w,f,fill=false){
 if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=c;ctx.fill();}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();
}
function drop(x,y,r,angle,f){
 if(r<=0||f<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(f);ctx.fillStyle=agua[1];ctx.strokeStyle=agua[0];ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,-r*1.6);ctx.quadraticCurveTo(r,r*.25,0,r*.75);ctx.quadraticCurveTo(-r,r*.25,0,-r*1.6);ctx.fill();ctx.stroke();ctx.restore();
}
function splash(b,t,k,pal=agua,power=1){
 const q=clamp(t/420),f=1-q,x=b.cx,y=b.y+b.h*.73,r=(7+25*ease(q))*k*power;
 oval(x,y,r,r*.44,pal[1],2.2*k,f*.85);
 for(let i=0;i<8;i++){const a=i*TAU/8,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.55-q*12*k;if(pal===agua)drop(xx,yy,(3+i%2)*k,a,f);else{stroke([[xx-4*k,yy-3*k],[xx,yy],[xx+4*k,yy-6*k]],pal[2],1.6*k,f);}}
}
function waves(a,area,t,k,pal=agua,power=1){
 const q=clamp(t/420),f=1-q,x=a.cx,y=a.y+a.h*.75,r=a.w*(.14+ease(q)*1.12*power);
 oval(x,y,r,r*.62,pal[0],5*k,f*.5);oval(x,y,r,r*.62,pal[1],3*k,f*.85);oval(x,y,r*.92,r*.55,pal[2],1.4*k,f*.86);
 for(let i=0;i<10;i++){const th=i*TAU/10+t*.002,xx=x+Math.cos(th)*r,yy=y+Math.sin(th)*r*.62;if(pal===agua)drop(xx,yy,4*k,th+PI/2,f*.85);else{oval(xx,yy,3*k,3*k,pal[2],1.2*k,f);}}
 for(const r of area)tileRing(r,Math.min(r.w,r.h),t,pal[1]);
}
function punch(j,a,b,t,k,hard){
 const q=clamp(t/450),f=1-q,dx=b.cx-a.cx,dy=b.cy-a.cy,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
 if(t<160)motion(j,ux*Math.sin(PI*t/160)*a.w*.14,uy*Math.sin(PI*t/160)*a.h*.14);
 const x=b.cx,y=b.y+b.h*.66,r=(hard?28:17)*k;
 for(let h=0;h<2;h++){const pts=[];for(let i=0;i<=12;i++){const th=-1.05+2.10*i/12+(h?-.13:.13);pts.push([x+(ux*Math.cos(th)+nx*Math.sin(th))*r*(.5+q),y+(uy*Math.cos(th)+ny*Math.sin(th))*r*(.5+q)]);}stroke(pts,h?agua[2]:agua[1],(h?1.6:4.5)*k,f*.92);}
 splash(b,t,k,agua,hard?1.3:.8);
}
function shield(b,t,k,pal=agua){
 const f=clamp(t/130)*(.63+.10*Math.sin(t*.004)),x=b.cx,y=b.cy,rx=b.w*.34,ry=b.h*.35;
 oval(x,y,rx,ry,pal[1],1,f*.14,true);oval(x,y,rx,ry,pal[0],4*k,f*.48);oval(x,y,rx,ry,pal[2],1.6*k,f*.82);
 for(let i=0;i<4;i++){const th=i*TAU/4+t*.003;oval(x+Math.cos(th)*rx,y+Math.sin(th)*ry,2.4*k,2.4*k,pal[2],1,f,true);}
}
function waterShot(j,a,b,t,k,long){
 const q=clamp(t/(long?290:180)),p=ease(q),f=1-clamp((t-(long?250:130))/170),o=j.a,end=j.bs[0]||b,dx=end.cx-o.cx,dy=end.cy-o.cy,ang=Math.atan2(dy,dx);
 const x=mix(o.cx,end.cx,p),y=mix(o.cy,end.cy,p);
 const pts=[];for(let i=0;i<10;i++){const u=Math.max(0,p-(1-i/9)*(long?.50:.24));pts.push([o.cx+dx*u,o.cy+dy*u]);}
 stroke(pts,agua[0],(long?8:4.4)*k,f*.65);stroke(pts,agua[1],(long?5.4:3)*k,f*.88);stroke(pts,agua[2],1.4*k,f);
 drop(x,y,(long?7.2:4.5)*k,ang+PI/2,f);
 if(t>140&&!long)splash(end,t-140,k,agua,.52);
}
function bolt(a,b,t,k,f,seed=0){
 const pts=[],dx=b.cx-a.cx,dy=b.cy-a.cy,l=Math.hypot(dx,dy)||1;
 for(let i=0;i<=12;i++){const u=i/12,r=(i===0||i===12)?0:Math.sin(i*2.7+Math.floor(t/48)*1.7+seed)*9*k;pts.push([a.cx+dx*u-dy/l*r,a.cy+dy*u+dx/l*r]);}
 stroke(pts,trueno[0],5*k,f*.46);stroke(pts,trueno[1],3*k,f*.93);stroke(pts,trueno[2],1.2*k,f);
}
renderers.quad=(j,t,a,b,bs,area)=>{
 const k=Math.max(14,Math.min(a.w,a.h))/78;
 switch(j.id){
 case 'kubfu-golpe':case 'kubfu-remate':punch(j,a,b,t,k,j.id==='kubfu-remate');break;
 case 'kubfu-torrente':waves(a,[],t%460,k,agua,.72);break;
 case 'kubfu-hidroariete':case 'lapras-hidropulso':case 'lapras-ola':waves(a,area,t,k,agua,j.id==='lapras-ola'?1.17:1);break;
 case 'agua-impacto':splash(b,t,k);break;
 case 'agua-empuje':{const f=1-ease(t/230);if(t<230)targetMotion(j,0,(j.a.cx-b.cx)*f,(j.a.cy-b.cy)*f);splash(b,t,k);break;}
 case 'kubfu-escudo':case 'lapras-escudo':shield(b,t,k);break;
 case 'lapras-canto':{waves(a,area,t,k,canto);const f=1-clamp(t/480);for(let i=0;i<3;i++){const x=a.cx+(i-1)*15*k,y=a.cy-16*k-t*.025;oval(x,y,3.8*k,2.7*k,canto[2],1,f,true);stroke([[x+3*k,y],[x+3*k,y-10*k],[x+8*k,y-7*k]],canto[2],1.5*k,f);}break;}
 case 'lapras-armadura':{const y=b.y+b.h*.81;oval(b.cx,y,b.w*.30,b.h*.09,canto[1],1.6*k,.48);break;}
 case 'lapras-silencio':{const f=.7,x=b.cx,y=b.y+b.h*.78;oval(x,y,b.w*.28,b.h*.08,canto[1],1.6*k,f);stroke([[x-5*k,y-4*k],[x+5*k,y+4*k]],canto[2],2*k,f);break;}
 case 'lapras-cura':{const q=clamp(t/550),f=1-q;oval(b.cx,b.y+b.h*.78,b.w*.33*ease(q),b.h*.11*ease(q),'#a6e3af',2*k,f);for(let i=0;i<5;i++){const th=i*TAU/5,x=b.cx+Math.cos(th)*b.w*.24,y=b.cy+8*k-q*25*k;stroke([[x-3*k,y],[x+3*k,y]],'#d6f5bb',1.8*k,f);stroke([[x,y-3*k],[x,y+3*k]],'#d6f5bb',1.8*k,f);}break;}
 case 'sobble-pistola':case 'sobble-hidroariete':waterShot(j,a,b,t,k,j.id==='sobble-pistola');break;
 case 'sobble-dash':{const q=clamp(t/260),f=1-q,dx=j.a.cx-a.cx,dy=j.a.cy-a.cy;if(q<1)motion(j,dx*(1-ease(q)),dy*(1-ease(q)));stroke([[j.a.cx,j.a.cy],[a.cx,a.cy]],agua[1],3*k,f*.55);for(let i=0;i<6;i++)drop(mix(j.a.cx,a.cx,i/5),mix(j.a.cy,a.cy,i/5),3*k,PI/2,f*.75);break;}
 case 'sobble-critico':{const f=.7,x=b.cx,y=b.y+b.h*.74;oval(x,y,b.w*.29,b.h*.09,agua[1],1.5*k,f);for(let i=0;i<4;i++){const th=i*TAU/4+t*.003;oval(x+Math.cos(th)*b.w*.30,y+Math.sin(th)*b.h*.09,2*k,2*k,agua[2],1,f,true);}break;}
 case 'zapdos-bola':{const p=ease(t/250),f=1-clamp((t-250)/110),x=mix(j.a.cx,b.cx,p),y=mix(j.a.cy,b.cy,p),r=9*k;oval(x,y,r,r,trueno[1],1,f*.8,true);oval(x,y,r*.70,r*.70,trueno[2],1,f*.85,true);for(let i=0;i<4;i++){const th=i*TAU/4+t*.01;stroke([[x,y],[x+Math.cos(th)*r,y+Math.sin(th)*r],[x+Math.cos(th+.6)*r*1.6,y+Math.sin(th+.6)*r*1.6]],trueno[2],1.5*k,f);}break;}
 case 'zapdos-explosion':waves(area[0]||b,area,t,k,trueno,1.1);break;
 case 'zapdos-impacto':splash(b,t,k,trueno);break;
 case 'zapdos-cono':{const q=clamp(t/500),f=1-q;for(const r of area)tileRing(r,Math.min(r.w,r.h),t,trueno[1]);for(const r of bs)bolt(a,r,t,k,f*.8,r.cx);break;}
 case 'zapdos-debilidad':{const x=b.cx,y=b.y+b.h*.77,f=.58;oval(x,y,b.w*.29,b.h*.09,trueno[1],1.4*k,f);for(let i=0;i<Math.min(4,j.targets[0]?._rayoCargaStacks||1);i++){const xx=x+(i-1.5)*5*k;stroke([[xx-2*k,y-9*k],[xx,y-6*k],[xx+2*k,y-9*k]],trueno[2],1.6*k,f);}break;}
 case 'zapdos-rayo':bolt(a,b,t,k,1-clamp(t/330));splash(b,t,k,trueno,.75);break;
 }
};
}

{
// Elemental effects with compact shapes and soft edges, no replacement sprites.
const colors={dragon:['#504d8b','#a795e7','#f2d8ab'],water:['#245e80','#68c9e6','#e6fcff'],portal:['#60447d','#cf9ae5','#ffe1a0'],sleep:['#6d7196','#b0c9e9','#ffefd2'],fairy:['#995d98','#f5a9cc','#fff0e3'],stone:['#775c40','#c3a475','#f5e1b5'],rage:['#9e4735','#e79452','#ffe1a6'],heal:['#458b66','#a4e1b0','#ecffd8'],energy:['#3f7b95','#83d5ee','#effdff']};
function stroke(p,c,w,f){if(p.length<2||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
function oval(x,y,rx,ry,c,w,f,fill=false){if(rx<=0||ry<=0||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){ctx.fillStyle=c;ctx.fill();}else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();}
function poly(p,c,f,edge){if(p.length<3||f<=0)return;ctx.save();ctx.globalAlpha=clamp(f);ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();}ctx.restore();}
function star(x,y,r,c,f){poly([[x,y-r],[x+r*.23,y-r*.23],[x+r,y],[x+r*.23,y+r*.23],[x,y+r],[x-r*.23,y+r*.23],[x-r,y],[x-r*.23,y-r*.23]],c,f);}
function rock(x,y,r,angle,p,f){if(r<=0||f<=0)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);poly([[-r*.7,r*.65],[-r,-r*.15],[-r*.23,-r],[r*.75,-r*.36],[r*.85,r*.55]],p[1],f,p[0]);poly([[0,-r],[r*.75,-r*.36],[r*.85,r*.55],[0,r*.26]],p[0],f*.75);ctx.restore();}
function pulse(b,t,k,p,power=1){const q=clamp(t/470),f=1-q,x=b.cx,y=b.y+b.h*.76,r=(8+25*ease(q))*k*power;oval(x,y,r,r*.44,p[0],4*k,f*.40);oval(x,y,r,r*.44,p[1],2.2*k,f*.85);for(let i=0;i<8;i++){const th=i*TAU/8,xx=x+Math.cos(th)*r,yy=y+Math.sin(th)*r*.60-q*9*k;star(xx,yy,(3+i%2)*k,p[2],f);}}
function areaFX(area,t,k,p,rocks=false){for(let i=0;i<area.length;i++){const r=area[i],age=t-(i%3)*25;if(age<0)continue;tileRing(r,Math.min(r.w,r.h),age,p[1]);const q=clamp(age/480),f=1-q,x=r.cx,y=r.y+r.h*.79;if(rocks){const h=Math.sin(PI*q)*r.h*.23;rock(x,y-h,8*k,0,p,f);rock(x-8*k,y-h*.65,5*k,-.3,p,f);}else{oval(x,y,r.w*.32*ease(q),r.h*.12*ease(q),p[1],1.6*k,f*.73);for(let n=0;n<3;n++)star(x+Math.cos(n*TAU/3+i)*r.w*.21,y+Math.sin(n*TAU/3+i)*r.h*.10-q*7*k,3*k,p[2],f*.78);}}}
function aura(b,t,k,p,mode=0){const x=b.cx,y=b.y+b.h*.77,r=b.w*.34,f=clamp(t/140)*(.65+.09*Math.sin(t*.005));oval(x,y,r,b.h*.10,p[1],2*k,f*.8);for(let i=0;i<6;i++){const th=i*TAU/6+t*.004,xx=x+Math.cos(th)*r,yy=y+Math.sin(th)*b.h*.09-(mode?((t*.0009+i*.17)%1)*b.h*.26:0);if(mode===2)rock(xx,yy,3.8*k,th,p,f*.9);else star(xx,yy,4*k,p[2],f*.9);}}
function ring(b,t,k,p,vertical=false){const f=clamp(t/100)*.8,x=b.cx,y=vertical?b.cy:b.y+b.h*.76;oval(x,y,b.w*.30,b.h*(vertical?.32:.12),p[0],4*k,f*.66);oval(x,y,b.w*.30,b.h*(vertical?.32:.12),p[2],2*k,f);oval(x,y,b.w*.25,b.h*(vertical?.27:.09),p[1],1.2*k,f*.64);}
function jump(j,a,t,k,p,water=false){const duration=j.duration,q=clamp(t/duration),f=1-ease(q),x=(j.a.cx-a.cx)*f,y=(j.a.cy-a.cy)*f-Math.sin(q*PI)*a.h*(water?.09:.52);if(q<1)motion(j,x,y);const xx=mix(j.a.cx,a.cx,ease(q)),yy=mix(j.a.cy,a.cy,ease(q))+a.h*.26;oval(xx,yy,a.w*.22,a.h*.07,p[0],1,.23,true);for(let i=0;i<6;i++){const u=Math.max(0,ease(q)-i*.09);star(mix(j.a.cx,a.cx,u),mix(j.a.cy,a.cy,u)+a.h*.17,4*k,p[2],f*.8);}if(water)oval(xx,yy,a.w*.30,a.h*.10,p[1],2.6*k,f);}
function projectile(j,b,t,k,p,flame=false){const q=clamp(t/270),f=1-clamp((t-250)/190),o=j.a,end=j.bs[0]||b,x=mix(o.cx,end.cx,ease(q)),y=mix(o.cy,end.cy,ease(q));for(let i=0;i<6;i++){const u=Math.max(0,ease(q)-i*.055),xx=mix(o.cx,end.cx,u),yy=mix(o.cy,end.cy,u)+Math.sin(i*1.6)*3*k;oval(xx,yy,(6-i*.65)*k,(5-i*.55)*k,p[1],1,f*(1-i*.11),true);}oval(x,y,(flame?7:10)*k,(flame?6:9)*k,p[0],1,f*.9,true);oval(x,y,5*k,4*k,p[2],1,f,true);if(t>260)pulse(b,t-260,k,p,.6);}
// Las dos habilidades comparten exactamente el mismo pincel de Z.
function sleepZ(x,y,t,k,rise=22*k){
 for(let i=0;i<3;i++){
  const q=(t/900+i*.33)%1,xx=x+(i-1)*7*k,yy=y-q*rise,r=3.5*k;
  stroke([[xx-r,yy-r],[xx+r,yy-r],[xx-r,yy+r],[xx+r,yy+r]],colors.sleep[2],1.6*k,1-q);
 }
}
function sleep(b,t,k){ring(b,t,k,colors.sleep);sleepZ(b.cx,b.cy,t,k);}
// Descanso conserva el anclaje elevado a la derecha de la cabeza.
// Limita solo el recorrido vertical si la barra queda demasiado cerca.
function sleepSnorlax(b,t,k){
 ring(b,t,k,colors.sleep);
 const sp=b.el?.querySelector('.unit-sprite'),r=sp?.getBoundingClientRect?.();
 const w=b.w,h=b.h;
 const x=clamp(r?.width>0?r.left+r.width*.76:b.cx+w*.27,b.cx+w*.23,b.cx+w*.33);
 const y=clamp(r?.height>0?r.top+r.height*.30:b.y+h*.46,b.y+h*.44,b.y+h*.49);
 const rise=Math.max(0,Math.min(22*k,y-b.y-h*.31-3.5*k-.8*k));
 sleepZ(x,y,t,k,rise);
}
function recovery(b,t,k,p){const q=clamp(t/620),f=1-q;oval(b.cx,b.y+b.h*.78,b.w*.34*ease(q),b.h*.12*ease(q),p[1],1.9*k,f*.85);for(let i=0;i<6;i++){const x=b.cx+Math.cos(i*TAU/6)*b.w*.24,y=b.cy+8*k-q*25*k;star(x,y,4*k,p[2],f);}}
renderers.seis=(j,t,a,b,bs,area)=>{
 const k=Math.max(14,Math.min(a.w,a.h))/78,p=colors;
 switch(j.id){
 case 'dragon-danza':aura(a,t,k,p.dragon,1);break;
 case 'dragon-enfado':aura(a,t,k,p.rage,1);break;
 case 'dragon-lateral':jump(j,a,t,k,p.dragon,true);break;
 case 'dragon-salto':jump(j,a,t,k,p.dragon);break;
 case 'dragon-escudo':ring(b,t,k,p.dragon,true);break;
 case 'dragon-impacto':{const q=clamp(t/470);oval(b.cx,b.y+b.h*.76,b.w*.30*ease(q),b.h*.11*ease(q),'#d9edff',1.4*k,(1-q)*.65);break;}
 case 'dragon-area':{
  const q=clamp(t/700),f=1-q,x=a.cx,y=a.y+a.h*.79;
  // El perímetro sigue exactamente las casillas que contiene el radio.
  if(area.length){
   const l=Math.min(...area.map(r=>r.x)),r=Math.max(...area.map(r=>r.x+r.w)),top=Math.min(...area.map(r=>r.y)),bot=Math.max(...area.map(r=>r.y+r.h));
   ctx.save();ctx.globalAlpha=f*.09;ctx.fillStyle='#ffe2a1';ctx.fillRect(l,top,r-l,bot-top);ctx.globalAlpha=f*.48;ctx.lineWidth=1.6*k;ctx.strokeStyle='#ffdc94';ctx.strokeRect(l+1,top+1,r-l-2,bot-top-2);ctx.restore();
  }
  for(let i=0;i<2;i++){const u=clamp((t-i*95)/520);if(t>=i*95&&u<1)oval(x,y,a.w*(.14+1.00*ease(u)),a.h*(.05+.31*ease(u)),i?'#d7f5ff':'#ffe6b4',2.2*k,(1-u)*.85);}
  for(let i=0;i<12;i++){const th=i*TAU/12,rr=a.w*(.12+q*.7);rock(x+Math.cos(th)*rr,y+Math.sin(th)*rr*.37-Math.sin(q*PI)*22*k,(3+i%3)*k,th+q,p.stone,f*.75);}
  break;
 }
 case 'dragon-meteoro':{const q=clamp(t/260),f=1-clamp((t-260)/350),x=b.cx+66*k*(1-q),y=b.y+b.h*.73-(b.y+b.h*.73+38)*Math.pow(1-q,1.25);if(t<260){stroke([[x+32*k,y-82*k],[x,y]],p.rage[0],13*k,.48);stroke([[x+24*k,y-62*k],[x,y]],p.rage[1],8*k,.86);stroke([[x+13*k,y-37*k],[x,y]],p.rage[2],3*k,.92);rock(x,y,10*k,q*2,p.rage,1);}else{pulse(b,t-260,k,p.rage,1.1);for(let n=0;n<6;n++){const th=n*TAU/6,rr=25*k*(1-f);rock(x+Math.cos(th)*rr,y+Math.sin(th)*rr*.6,3*k,th,p.stone,f);}}break;}
 case 'gyarados-salto':jump(j,a,t,k,p.water);break;
 case 'gyarados-inmersion':{const q=clamp(t/400);oval(a.cx,a.y+a.h*.75,a.w*.35,a.h*.14,p.water[1],2*k,1-q);if(t<330)hideForShell(j);break;}
 case 'gyarados-nado':jump(j,a,t,k,p.water,true);break;
 case 'gyarados-cola':{const q=clamp(t/420),f=1-q;for(const r of bs){const pts=[];for(let i=0;i<=12;i++){const u=i/12;pts.push([mix(a.cx,r.cx,u),mix(a.cy,r.cy,u)+Math.sin(u*PI)*a.h*.24]);}stroke(pts,p.water[0],8*k,f*.55);stroke(pts,p.water[1],5*k,f*.85);stroke(pts,p.water[2],1.5*k,f);}areaFX(area,t,k,p.water);break;}
 case 'gyarados-area':areaFX(area,t,k,p.water);pulse(area[0]||b,t,k,p.water,1.5);break;
 case 'gyarados-impacto':pulse(b,t,k,p.water);break;
 case 'gyarados-dispersion':{const f=1-ease(t/250);if(t<250)targetMotion(j,0,(j.a.cx-b.cx)*f,(j.a.cy-b.cy)*f);pulse(b,t,k,p.water);break;}
 case 'hoopa-truco':ring(a,t,k,p.portal);ring(b,t,k,p.portal,true);break;
 case 'hoopa-enlace':ring(b,t,k,p.portal);break;
 case 'hoopa-escudo':ring(b,t,k,p.portal,true);break;
 case 'hoopa-sombra':projectile(j,b,t,k,p.portal);break;
 case 'hoopa-vulnerable':aura(b,t,k,p.portal,0);break;
 case 'hoopa-replica':projectile(j,b,t,k,p.portal);break;
 case 'hoopa-portal':{const q=clamp(t/520),pal=j.phase===0?p.heal:j.phase===1?p.energy:j.phase===2?p.rage:p.portal,x=b.cx,y=b.y+b.h*.75-q*b.h*.45;oval(x,y,5*k,5*k,pal[1],1,1-q*.65,true);star(x,y,3*k,pal[2],1-q);break;}
 case 'hoopa-potenciado':aura(b,t,k,p.rage,1);break;
 // Descanso comparte las Z de Bostezo, solo sobre el propio Snorlax.
 case 'snorlax-descanso':sleepSnorlax(a,t,k);break;
 case 'snorlax-bostezo':areaFX(area,t,k,p.sleep);break;
 case 'snorlax-dormido':sleep(b,t,k);break;
 case 'snorlax-regenera':aura(a,t,k,p.heal,1);break;
 case 'snorlax-golpe':{const q=clamp(t/230);if(q<1)motion(j,0,-Math.sin(q*PI)*a.h*.11);areaFX(area,t,k,p.sleep);pulse(a,t,k,p.sleep,1.5);break;}
 case 'snorlax-rodada':{const q=clamp(t/330);if(q<1)moveSprite(j,j.u,Math.sin(q*TAU)*a.w*.14,-Math.sin(q*PI)*a.h*.10,Math.sin(q*TAU)*15);areaFX(area,t,k,p.stone);pulse(a,t,k,p.stone,1.4);break;}
 case 'snorlax-impacto':pulse(b,t,k,p.sleep);break;
 case 'sylveon-llama':projectile(j,b,t,k,p.fairy,true);break;
 case 'sylveon-voz':{areaFX(area,t,k,p.fairy);const q=clamp(t/440),f=1-q;for(let i=0;i<3;i++){const x=a.cx+(j.dir||1)*a.w*(.25+q+i*.26),y=a.cy+a.h*.08;stroke([[x,y-14*k],[x+(j.dir||1)*5*k,y],[x,y+14*k]],p.fairy[i],2.2*k,f); }break;}
 case 'sylveon-salto':jump(j,a,t,k,p.fairy);break;
 case 'sylveon-area':areaFX(area,t,k,p.fairy);pulse(area[0]||b,t,k,p.fairy,1.4);break;
 case 'sylveon-impacto':pulse(b,t,k,p.fairy);break;
 case 'tyranitar-rocas':areaFX(area,t,k,p.stone,true);break;
 case 'tyranitar-impacto':pulse(b,t,k,p.stone);break;
 case 'tyranitar-arena':aura(a,t,k,p.stone,2);for(let i=0;i<14;i++){const th=i*TAU/14+t*.008;rock(a.cx+Math.cos(th)*a.w*.52,a.cy+Math.sin(th)*a.h*.33,2.1*k,th,p.stone,.55);}break;
 case 'tyranitar-colera':aura(a,t,k,p.rage,2);break;
 case 'seis-aire':{const f=1-clamp(t/j.duration);oval(b.cx,b.y+b.h*.76,b.w*.28,b.h*.09,p.sleep[2],1.7*k,f);for(let i=0;i<3;i++)star(b.cx+(i-1)*7*k,b.cy-t*.018,3*k,p.sleep[2],f);break;}
 case 'seis-curacion':recovery(b,t,k,p.heal);break;
 case 'seis-energia':recovery(b,t,k,p.energy);break;
 }
};
}

// Rayo Carga: guardar la geometría antes de aplicar el daño de cada pulso.
function miraRayoAnclas(a,bs){
 const targets=bs.filter(Boolean);
 if(!targets.length)return null;
 const dir=targets[0].cx>=a.cx?1:-1;
 const r=a.el?.querySelector('.unit-sprite')?.getBoundingClientRect?.();
 const sp=a.el?.querySelector('.unit-sprite');
 let x=a.cx+dir*a.w*.15,y=a.cy-a.h*.04;
 if(r&&r.width>0&&r.height>0){
  let w=r.width,h=r.height;
  if(sp.naturalWidth>0&&sp.naturalHeight>0){
   const f=Math.min(w/sp.naturalWidth,h/sp.naturalHeight);
   w=sp.naturalWidth*f;h=sp.naturalHeight*f;
  }
  // Desplazar el origen hacia el hocico, en la direccion del disparo.
  x=r.left+r.width/2+dir*w*.20;
  y=r.top+r.height/2-h*.12;
 }
 const scale=Math.max(.35,Math.min(a.w,a.h)/43.5);
 const hits=targets.map(b=>(b.cx-x)*dir/scale).filter(v=>v>0);
 return hits.length?{x,y,dir,scale,hits,end:Math.max(...hits)}:null;
}
function pintarMiraRayo(j,t){
 const g=j.miraRayo;if(!g)return;
 const strength=t<36?smooth(t/36):t<218?1:1-smooth((t-218)/145);
 const span=g.end*smooth(t/44);
 if(strength<.02||span<1)return;
 ctx.save();ctx.translate(g.x,g.y);ctx.scale(g.dir*g.scale,g.scale);
 function pix(x,y,w,h,c,alpha=1){ctx.globalAlpha=clamp(alpha);ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
 // Un trazado por capa, sin acumular opacidad al solapar píxeles.
 function pixelLine(points,c,width,alpha){
  ctx.globalAlpha=clamp(alpha);ctx.fillStyle=c;ctx.beginPath();
  const used=new Set();
  for(let i=1;i<points.length;i++){
   const [x0,y0]=points[i-1],[x1,y1]=points[i],n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));
   for(let k=0;k<=n;k++){
    const x=Math.round(mix(x0,x1,k/n)),y=Math.round(mix(y0,y1,k/n)),key=x+','+y;
    if(used.has(key))continue;used.add(key);ctx.rect(x-Math.floor(width/2),y-Math.floor(width/2),width,width);
   }
  }
  ctx.fill();
 }
 function cross(x,y,alpha){
  pix(x-1,y-3,3,7,'#6faeff',alpha*.8);pix(x-3,y-1,7,3,'#6faeff',alpha*.8);
  pix(x,y-2,1,5,'#eafcff',alpha);pix(x-2,y,5,1,'#eafcff',alpha);pix(x,y,1,1,'#ffffff',alpha);
 }
 const rand=n=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);};
 const points=[[0,0]];
 for(let i=1;i<=12;i++){const f=i/12;points.push([span*f,Math.round(Math.sin(f*12+Math.floor(t/45)*.7)*1.3*Math.sin(f*PI))]);}
 pix(0,-6,span,13,'#5386e4',.16*strength);
 pixelLine(points,'#335bb8',7,strength);pixelLine(points,'#60a6ef',5,strength);
 pixelLine(points,'#a2edff',3,strength);pixelLine(points,'#f1ffff',1,strength);
 for(let i=0;i<6;i++){
  const bx=span*((i/6+t*.003)%1),sign=i%2?1:-1,by=sign*(4+Math.round(rand(i)*2));
  pixelLine([[Math.max(0,bx-6),by],[Math.max(0,bx-2),by],[Math.min(span,bx+1),sign*2],[Math.min(span,bx+5),sign*2]],i%3?'#7ecbff':'#e6f4ff',1,strength*.76);
 }
 pix(-2,-2,5,5,'#5d85ea',strength*.65);pix(-1,-1,3,3,'#e5f7ff',strength);
 for(let i=0;i<5;i++){const ang=i*TAU/5+1.8;pix(Math.cos(ang)*3.5,Math.sin(ang)*2.45,2,1,i%2?'#8ce9ff':'#fff4a8',strength*.75);}
 cross(span,0,.7*strength);
 if(t>42&&t<245){
  const p=(t-42)/203,f=smooth(p),alpha=(1-p)*(1-f),r=3+10*f;
  for(const x of g.hits){
   cross(x,0,alpha);
   for(let i=0;i<8;i++){const ang=i*PI/4+.2,rr=r*(.65+rand(i+9)*.35);pix(x+Math.cos(ang)*rr,Math.sin(ang)*rr*.74,2,1,i%3===0?'#ffe9a7':'#9ceaff',alpha);}
  }
 }
 ctx.restore();
}

{
 // Four distinct elemental palettes; all shapes are procedural and use board-relative coordinates.
const gold=['#ac4c2b','#ef883a','#ffd176','#fff2c3'],psi=['#59418d','#9160d8','#d9a8ff','#fff1ff'],volt=['#315baf','#61baff','#ffe36b','#f4ffff'],steel=['#526b90','#8db6dc','#f9d782','#fff7db'];
function oval(x,y,rx,ry,c,w,alpha){ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.stroke();ctx.restore();}
function path(pts,c,w,alpha){ctx.save();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
function gem(x,y,r,c,angle,alpha){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.48,0);ctx.lineTo(0,r);ctx.lineTo(-r*.48,0);ctx.closePath();ctx.fill();ctx.restore();}
function burst(x,y,s,p,pal){if(p<0||p>1)return;const f=ease(p);oval(x,y,s*(.12+.65*f),s*(.08+.39*f),pal[2],Math.max(1,s*.025),(1-p)*.85);for(let i=0;i<9;i++){const a=i*TAU/9;gem(x+Math.cos(a)*s*f*.72,y+Math.sin(a)*s*f*.5,s*.06*(1-p*.45),pal[i%4],a,(1-p));}}
function aura(r,t,pal,power=1){const s=Math.min(r.w,r.h);oval(r.cx,r.cy+s*.30,s*.43,s*.17,pal[1],s*.025,.55*power);for(let i=0;i<6;i++){let p=(t/850+i/6)%1;gem(r.cx+Math.cos(i*2.4+t*.003)*s*.36,r.cy+s*(.34-p*.85),s*.055,pal[2+i%2],p*2,Math.sin(PI*p)*.8*power);}}
function bolt(x,y,xx,yy,s,t,pal){const dx=xx-x,dy=yy-y,l=Math.hypot(dx,dy)||1;const pts=Array.from({length:10},(_,i)=>{let f=i/9,z=(i===0||i===9)?0:Math.sin(i*12.7+Math.floor(t/48)*2.1)*s*.13;return[x+dx*f-dy/l*z,y+dy*f+dx/l*z]});path(pts,pal[0],s*.1,.65);path(pts,pal[1],s*.055,.9);path(pts,pal[3],s*.018,.96);}
function slash(r,t,s,pal,large){let q=clamp(t/420),f=1-q;const x=r.cx,y=r.cy;for(let i=0;i<(large?3:2);i++){const angle=-.8+i*.55+q*.5;const pts=Array.from({length:17},(_,j)=>{let a=-1.25+j/16*2.5;return[x+Math.cos(a+angle)*s*(large?.75:.55)-s*.20,y+Math.sin(a+angle)*s*.52]});path(pts,pal[0],s*.12,f*.8);path(pts,pal[2],s*.075,f);path(pts,pal[3],s*.024,f);}burst(x,y,s*.7,q,pal);}
renderers.legendarios=(j,t,a,b)=>{
 const s=Math.min(a.w,a.h),bs=Math.min(b.w,b.h),p=Number.isFinite(j.duration)?clamp(t/j.duration):0,fade=1-p;
 switch(j.id){
 case 'hooh-renacer':case 'hooh-curar':{
 const r=b,rev=j.id==='hooh-renacer';aura(r,t,gold,fade);const q=ease(p);
 for(let i=0;i<11;i++){let z=(p+i/11)%1,ang=i*2.4;gem(r.cx+Math.cos(ang+z)*bs*(.28+z*.27),r.cy+bs*(.35-z*(rev?1.18:.82)),bs*(rev?.095:.06),gold[i%4],ang,Math.sin(PI*z)*fade);}
 if(rev){oval(r.cx,r.cy+bs*.22,bs*(.14+.6*q),bs*(.05+.22*q),gold[2],bs*.035,fade);burst(r.cx,r.cy,bs,p,gold);}break;}
 case 'hooh-giro':{
 for(let i=0;i<12;i++){const ang=i*TAU/12+t*.005,x=a.cx+Math.cos(ang)*s*.68,y=a.cy+s*.28+Math.sin(ang)*s*.26,h=s*(.20+.12*Math.sin(t*.013+i));path([[x-s*.05,y],[x+s*.04,y-h*.52],[x,y-h]],gold[0],s*.13,.5);path([[x,y],[x+s*.025,y-h*.50],[x,y-h*.90]],gold[1],s*.075,.9);gem(x,y-h*.6,s*.07,gold[2],ang,.8);}break;}
 case 'hooh-impacto':burst(b.cx,b.cy,bs,p,gold);break;
 case 'hooh-viento':{const d=j.dir||1;for(let i=0;i<12;i++){let f=(p*1.6+i*.083)%1,x=a.cx+d*(f*innerWidth*.65-s*.65),y=a.cy+Math.sin(i*2.4)*s*2.1;path([[x-d*s*.85,y+4],[x-d*s*.45,y],[x,y-3]],i%2?'#bcf4e8':'#78cedc',s*.025,Math.sin(PI*f)*fade*.8);}break;}
 case 'hooh-afin':aura(b,t,j.phase===1?['#445a80','#7e98bb','#a6b6cf','#e0ecff']:['#287f99','#6dd9ce','#b3f5e6','#efffff'],.55);break;
 case 'mew-portal':{const old=j.a||a;for(const [r,alpha] of [[old,fade],[a,Math.sin(PI*p)]]){oval(r.cx,r.cy,s*.36*(.4+p),s*.56,psi[1],s*.06,alpha);oval(r.cx,r.cy,s*.25,s*.44,psi[3],s*.022,alpha);burst(r.cx,r.cy,s,p,psi);}break;}
 case 'mew-critico':aura(a,t,psi,.7);break;
 case 'mew-onda':{const q=ease(clamp(t/250)),x=mix(a.cx,b.cx,q),y=mix(a.cy,b.cy,q);for(let i=0;i<3;i++){let f=clamp(q-i*.14);oval(mix(a.cx,b.cx,f),mix(a.cy,b.cy,f),s*(.10+i*.035),s*(.18+i*.06),psi[2-i%2],s*.035,fade);}gem(x,y,s*.12,psi[3],p*TAU,fade);burst(b.cx,b.cy,bs,clamp((t-250)/330),psi);break;}
 case 'mew-defensa':aura(b,t,psi,.49);break;
 case 'mira-cometa':{const q=ease(clamp(t/165)),x=b.cx-bs*.40*(1-q),y=b.cy-bs*2.5*(1-q);if(t<200){path([[x-bs*.36,y-bs*.8],[x,y]],psi[1],bs*.18,fade);gem(x,y,bs*.20,volt[2],-.35,fade);gem(x,y,bs*.11,psi[3],-.35,fade);}burst(b.cx,b.cy,bs*1.4,clamp((t-150)/340),psi);break;}
 case 'mira-cometa-area':burst(b.cx,b.cy,bs*.65,p,psi);break;
 case 'mira-rayo':pintarMiraRayo(j,t);break;
 case 'mira-motor':aura(b,t,volt,.85);break;
 case 'mira-aturdido':bolt(b.cx-bs*.35,b.cy-bs*.95,b.cx,b.cy,bs,t,volt);burst(b.cx,b.cy,bs,p,volt);break;
 case 'zac-garra':case 'zac-tajo':{slash(b,t,bs,steel,j.id==='zac-tajo');break;}
 case 'zac-escudo':burst(b.cx,b.cy,bs*.85,p,steel);for(let i=0;i<6;i++){const ang=i*TAU/6;gem(b.cx+Math.cos(ang)*bs*p*.8,b.cy+Math.sin(ang)*bs*p*.5,bs*.08,volt[1],ang,fade);}break;
 }
};
}
const definitions={
 'hooh-renacer':['legendarios',1300,'Ho-Oh'],'hooh-curar':['legendarios',900,'Ho-Oh'],'hooh-giro':['legendarios',3000,'Ho-Oh'],'hooh-impacto':['legendarios',400,'Ho-Oh'],'hooh-viento':['legendarios',1200,'Ho-Oh'],'hooh-afin':['legendarios',Infinity,'Ho-Oh'],
 'mew-portal':['legendarios',650,'Mewtwo'],'mew-critico':['legendarios',5000,'Mewtwo'],'mew-onda':['legendarios',580,'Mewtwo'],'mew-defensa':['legendarios',Infinity,'Mewtwo'],'mew-espacio':['legendarios',5000,'Mewtwo'],
 'mira-cometa':['legendarios',500,'Miraidon'],'mira-cometa-area':['legendarios',370,'Miraidon'],'mira-rayo':['legendarios',365,'Miraidon'],'mira-motor':['legendarios',5000,'Miraidon'],'mira-aturdido':['legendarios',700,'Miraidon'],
 'zac-garra':['legendarios',420,'Zacian'],'zac-tajo':['legendarios',420,'Zacian'],'zac-escudo':['legendarios',450,'Zacian'],

 'dragon-danza':['seis',5000,'Dragonite'],'dragon-enfado':['seis',8000,'Dragonite'],'dragon-lateral':['seis',300,'Dragonite'],'dragon-salto':['seis',400,'Dragonite'],'dragon-escudo':['seis',3000,'Dragonite'],'dragon-impacto':['seis',470,'Dragonite'],'dragon-area':['seis',700,'Dragonite'],'dragon-meteoro':['seis',610,'Dragonite'],
 'gyarados-salto':['seis',400,'Gyarados'],'gyarados-inmersion':['seis',400,'Gyarados'],'gyarados-nado':['seis',320,'Gyarados'],'gyarados-cola':['seis',420,'Gyarados'],'gyarados-area':['seis',600,'Gyarados'],'gyarados-impacto':['seis',470,'Gyarados'],'gyarados-dispersion':['seis',470,'Gyarados'],
 'hoopa-truco':['seis',540,'Hoopa'],'hoopa-enlace':['seis',5000,'Hoopa'],'hoopa-escudo':['seis',Infinity,'Hoopa'],'hoopa-sombra':['seis',500,'Hoopa'],'hoopa-vulnerable':['seis',4000,'Hoopa'],'hoopa-replica':['seis',420,'Hoopa'],'hoopa-portal':['seis',650,'Hoopa'],'hoopa-potenciado':['seis',4000,'Hoopa'],
 'snorlax-descanso':['seis',4000,'Snorlax'],'snorlax-bostezo':['seis',600,'Snorlax'],'snorlax-dormido':['seis',3500,'Snorlax'],'snorlax-regenera':['seis',5000,'Snorlax'],'snorlax-golpe':['seis',600,'Snorlax'],'snorlax-rodada':['seis',600,'Snorlax'],'snorlax-impacto':['seis',470,'Snorlax'],
 'sylveon-llama':['seis',500,'Sylveon'],'sylveon-voz':['seis',480,'Sylveon'],'sylveon-salto':['seis',400,'Sylveon'],'sylveon-area':['seis',650,'Sylveon'],'sylveon-impacto':['seis',470,'Sylveon'],
 'tyranitar-rocas':['seis',650,'Tyranitar'],'tyranitar-impacto':['seis',470,'Tyranitar'],'tyranitar-arena':['seis',3000,'Tyranitar'],'tyranitar-colera':['seis',6000,'Tyranitar'],
 'seis-aire':['seis',1000,'Dragonite Gyarados Snorlax Tyranitar'],'seis-curacion':['seis',620,'Gyarados Hoopa Snorlax Sylveon'],'seis-energia':['seis',620,'Hoopa Sylveon'],

 'kubfu-golpe':['quad',450,'Kubfu Urshifu'],'kubfu-remate':['quad',500,'Kubfu Urshifu'],'kubfu-torrente':['quad',Infinity,'Kubfu Urshifu'],'kubfu-hidroariete':['quad',500,'Kubfu Urshifu'],'kubfu-escudo':['quad',Infinity,'Kubfu Urshifu'],
 'agua-impacto':['quad',420,'Kubfu Urshifu Lapras Sobble Drizzile Inteleon'],'agua-empuje':['quad',420,'Kubfu Urshifu Lapras'],
 'lapras-hidropulso':['quad',480,'Lapras'],'lapras-ola':['quad',550,'Lapras'],'lapras-canto':['quad',480,'Lapras'],'lapras-armadura':['quad',Infinity,'Lapras'],'lapras-silencio':['quad',4000,'Lapras'],'lapras-escudo':['quad',5000,'Lapras'],'lapras-cura':['quad',550,'Lapras'],
 'sobble-pistola':['quad',450,'Sobble Drizzile Inteleon'],'sobble-hidroariete':['quad',330,'Sobble Drizzile Inteleon'],'sobble-dash':['quad',350,'Sobble Drizzile Inteleon'],'sobble-critico':['quad',Infinity,'Sobble Drizzile Inteleon'],
 'zapdos-bola':['quad',360,'Zapdos'],'zapdos-explosion':['quad',550,'Zapdos'],'zapdos-impacto':['quad',420,'Zapdos'],'zapdos-cono':['quad',500,'Zapdos'],'zapdos-debilidad':['quad',Infinity,'Zapdos'],'zapdos-rayo':['quad',420,'Zapdos'],

 'viento-hielo-glaceon':['trio',470,'Glaceon'],'carambano-glaceon':['trio',380,'Glaceon'],'glaceon-impacto':['trio',500,'Glaceon'],'campo-glacial-area':['trio',760,'Glaceon'],'campo-glacial-congelado':['trio',1500,'Glaceon'],'campo-glacial-vulnerable':['trio',1500,'Glaceon'],
 'rizo-algodon-escudo':['trio',4000,'Gossifleur Eldegoss'],'ciclon-hojas':['trio',750,'Gossifleur Eldegoss'],'ciclon-impacto':['trio',500,'Gossifleur Eldegoss'],'ciclon-empuje':['trio',500,'Gossifleur Eldegoss'],'ciclon-acelerado':['trio',3000,'Gossifleur Eldegoss'],'danza-pelusa-salto':['trio',880,'Gossifleur Eldegoss'],'danza-pelusa-impacto':['trio',500,'Gossifleur Eldegoss'],'danza-pelusa-empuje':['trio',500,'Gossifleur Eldegoss'],'danza-pelusa-curacion':['trio',650,'Gossifleur Eldegoss'],
 'fantasma-veneno':['trio',Infinity,'Haunter Gengar'],'comesuenos-carga':['trio',380,'Haunter Gengar'],'fantasma-teletransporte':['trio',470,'Haunter Gengar'],'comesuenos-impacto':['trio',500,'Haunter Gengar'],'comesuenos-dormido':['trio',1000,'Haunter Gengar'],'sobresalto-area':['trio',760,'Haunter Gengar'],'sobresalto-impacto':['trio',500,'Haunter Gengar'],
 
 'psicocarga-espeon':['espeon',515,'Espeon'],
 'premonicion-espeon-aviso':['espeon',500,'Espeon'],'premonicion-espeon-area':['espeon',520,'Espeon'],'premonicion-espeon-impacto':['espeon',340,'Espeon'],'premonicion-espeon-slow':['espeon',1500,'Espeon'],
 'poder-reserva-espeon':['espeon',1550,'Espeon'],'poder-reserva-proyectil':['espeon',480,'Espeon'],

 'senuelo-clefable':['clefable',650,'Clefable'],'senuelo-escudo':['clefable',3000,'Clefable'],'senuelo-provocado':['clefable',Infinity,'Clefable'],
 'luz-lunar-clefable':['clefable',3000,'Clefable'],'luz-lunar-curacion':['clefable',900,'Clefable'],
 'beso-drenaje-clefable':['clefable',650,'Clefable'],'beso-drenaje-impacto':['clefable',510,'Clefable'],'beso-drenaje-corazon':['clefable',300,'Clefable'],'beso-drenaje-curacion':['clefable',650,'Clefable'],

 'tajo-umbrio-arco':['absol',440,'Absol'],'tajo-umbrio-desplazamiento':['absol',360,'Absol'],'tajo-umbrio-impacto':['absol',330,'Absol'],'absol-ejecucion':['absol',550,'Absol'],
 'golpe-bajo-guardia':['absol',3000,'Absol'],'golpe-bajo-desplazamiento':['absol',360,'Absol'],'golpe-bajo-impacto':['absol',330,'Absol'],'golpe-bajo-inmovilizado':['absol',1000,'Absol'],
 'cercenador-proteccion':['absol',1700,'Absol'],'cercenador-oleada':['absol',230,'Absol'],'cercenador-impacto':['absol',330,'Absol'],'cercenador-cuchilla':['absol',380,'Absol'],'cercenador-coste':['absol',460,'Absol'],

 'voltiocambio-ida':['zeraora',380,'Zeraora'],'voltiocambio-vuelta':['zeraora',380,'Zeraora'],'voltiocambio-impacto':['zeraora',410,'Zeraora'],'voltiocambio-acelerado':['zeraora',5000,'Zeraora'],
 'voltio-cruel-golpe':['zeraora',260,'Zeraora'],'voltio-cruel-energia':['zeraora',430,'Zeraora'],
 'chispazo-zeraora':['zeraora',520,'Zeraora'],'chispazo-impacto':['zeraora',410,'Zeraora'],'chispazo-curacion':['zeraora',650,'Zeraora'],

 'ventisca-vulpix':['vulpix',400,'Vulpix Ninetales'],'ventisca-vulpix-impacto':['vulpix',500,'Vulpix Ninetales'],'ventisca-vulpix-empuje':['vulpix',400,'Vulpix Ninetales'],'ventisca-vulpix-tormenta':['vulpix',1500,'Vulpix Ninetales'],
 'alud-vulpix-aviso':['vulpix',600,'Vulpix Ninetales'],'alud-vulpix-caida':['vulpix',740,'Vulpix Ninetales'],'alud-vulpix-impacto':['vulpix',500,'Vulpix Ninetales'],'alud-vulpix-inmovilizado':['vulpix',1500,'Vulpix Ninetales'],
 'velo-aurora-inicio':['vulpix',1300,'Vulpix Ninetales'],'velo-aurora-aliado':['vulpix',Infinity,'Vulpix Ninetales'],

 'alarido-umbreon':['umbreon',700,'Umbreon'],'alarido-impacto':['umbreon',500,'Umbreon'],'umbreon-escudo':['umbreon',3000,'Umbreon'],
 'mal-de-ojo-umbreon':['umbreon',650,'Umbreon'],'mal-de-ojo-impacto':['umbreon',500,'Umbreon'],'mal-de-ojo-provocado':['umbreon',3000,'Umbreon'],
 'pirueta-eclipse':['umbreon',820,'Umbreon'],'pirueta-eclipse-impacto':['umbreon',500,'Umbreon'],'pirueta-eclipse-robo':['umbreon',600,'Umbreon'],

 'martillo-hielo':['tinkatuff',270,'Tinkatuff Tinkaton'],'martillo-colosal':['tinkatuff',620,'Tinkatuff Tinkaton'],'martillo-hielo-impacto':['tinkatuff',520,'Tinkatuff Tinkaton'],'martillo-colosal-impacto':['tinkatuff',520,'Tinkatuff Tinkaton'],'martillo-hielo-estado':['tinkatuff',3000,'Tinkatuff Tinkaton'],
 'besito-mimir-salto':['tinkatuff',820,'Tinkatuff Tinkaton'],'besito-mimir-impacto':['tinkatuff',520,'Tinkatuff Tinkaton'],'besito-mimir-inmovilizado':['tinkatuff',2000,'Tinkatuff Tinkaton'],'besito-mimir-potenciado':['tinkatuff',Infinity,'Tinkatuff Tinkaton'],'besito-mimir-basico':['tinkatuff',520,'Tinkatuff Tinkaton'],

 'hidrobomba-squirtle':['squirtle',700,'Squirtle Wartortle Blastoise'],'hidrobomba-inmovilizado':['squirtle',1500,'Squirtle Wartortle Blastoise'],'giro-rapido':['squirtle',5000,'Wartortle Blastoise'],'salpicar-squirtle':['squirtle',1500,'Squirtle Wartortle Blastoise'],

 'ascuas-scorbunny':['scorbunny',650,'Scorbunny Raboot Cinderace'],'patada-ignea-entrada':['scorbunny',250,'Scorbunny Raboot Cinderace'],'patada-ignea-impacto':['scorbunny',380,'Scorbunny Raboot Cinderace'],'patada-ignea-vuelta':['scorbunny',310,'Scorbunny Raboot Cinderace'],'amago-guardia':['scorbunny',4000,'Scorbunny Raboot Cinderace'],'amago-bola':['scorbunny',700,'Scorbunny Raboot Cinderace'],'amago-bola-secundaria':['scorbunny',700,'Scorbunny Raboot Cinderace'],
 'sombra-vil':['rowlet',600,'Rowlet Dartrix Decidueye'],'lluevehojas':['rowlet',1250,'Rowlet Dartrix Decidueye'],'lluevehojas-impacto':['rowlet',360,'Rowlet Dartrix Decidueye'],'hoja-afilada-rowlet':['rowlet',Infinity,'Rowlet Dartrix Decidueye'],'hoja-afilada-rowlet-proyectil':['rowlet',605,'Rowlet Dartrix Decidueye'],
 'cambiafuerza':['mime',1320,'Mr. Mime'],'cambiafuerza-curacion':['mime',550,'Mr. Mime'],'psiquico':['mime',690,'Mr. Mime'],'psiquico-inmovilizado':['mime',1000,'Mr. Mime'],'pasen-y-vean':['mime',900,'Mr. Mime'],'pasen-y-vean-impacto':['mime',360,'Mr. Mime'],'pasen-y-vean-provocado':['mime',Infinity,'Mr. Mime'],
 'velocidad-extrema':['lucario',330,'Lucario'],'a-bocajarro':['lucario',1100,'Lucario'],'ataque-oseo-golpe':['lucario',260,'Lucario'],'ataque-oseo-lanzamiento':['lucario',430,'Lucario'],'ataque-oseo-salto':['lucario',420,'Lucario'],'ataque-oseo-final':['lucario',400,'Lucario'],

 'espada-lamento':['ultimas',1200,'Ceruledge'],'psicocorte':['ultimas',900,'Ceruledge'],'espadazo-espectral':['ultimas',1800,'Ceruledge'],
 'nieve-polvo':['ultimas',4300,'Cubchoo Beartic'],'chuzos':['ultimas',1600,'Cubchoo Beartic'],'paisaje-nevado':['ultimas',4500,'Cubchoo Beartic'],
 'giro-fuego':['ultimas',700,'Fennekin Braixen Delphox'],'giro-fuego-remolino':['ultimas',1500,'Fennekin Braixen Delphox'],'nitrocarga':['ultimas',850,'Fennekin Braixen Delphox'],'llamarada-fennekin':['ultimas',2000,'Fennekin Braixen Delphox'],
 'hoja-afilada':['ultimas',2000,'Leafeon'],'hoja-aguda':['ultimas',1485,'Leafeon'],'cuchilla-solar':['ultimas',3000,'Leafeon'],

 'bomba-acida':['arbok',1250,'Arbok'],'picotazo-veneno':['arbok',1100,'Arbok'],'deslumbrar':['arbok',5300,'Arbok'],
 'vendaval':['cramorant',1800,'Cramorant'],'tajo-aereo':['cramorant',1770,'Cramorant'],'tragamisil':['cramorant',4000,'Cramorant'],'tragamisil-proyectil':['cramorant',860,'Cramorant'],'tragamisil-rebote':['cramorant',650,'Cramorant'],
 'trampa-rocas':['dwebble',3400,'Dwebble Crustle'],'tijera-x':['dwebble',5000,'Dwebble Crustle'],'remolino-petreo':['dwebble',2000,'Dwebble Crustle'],
 'tajo-cruzado':['machop',4000,'Machop Machoke Machamp'],'sumision':['machop',1700,'Machoke Machamp'],'somanta-epica':['machop',2450,'Machop Machoke Machamp'],
 'torbellino':['marill-v2',5000,'Marill Azumarill'],'carantona':['marill-v2',1500,'Azumarill'],'acua-cola':['marill-v2',1550,'Azumarill'],
 'divide-dolor':['phantump',Infinity,'Phantump Trevenant'],'divide-dolor-transfer':['phantump',710,'Phantump Trevenant'],'asta-drenaje':['phantump',1900,'Trevenant'],'bosquridad-espectral':['phantump',4000,'Trevenant'],
 'bola-voltio':['pikachu',1700,'Pikachu'],'placaje-electrico':['pikachu',4300,'Pikachu'],'trueno':['pikachu',2000,'Pikachu'],
 'fuerza-lunar':['ralts',1900,'Ralts Kirlia Gardevoir'],'premonicion':['ralts',1580,'Kirlia Gardevoir'],'psicocarga-carga':['ralts',850,'Kirlia Gardevoir'],'psicocarga-bomba':['ralts',1100,'Kirlia Gardevoir'],
 'colmillo-hielo':['swinub',3450,'Swinub Piloswine Mamoswine'],'terremoto':['swinub',2200,'Piloswine Mamoswine'],'planca-corpulenta':['swinub',3350,'Swinub Piloswine Mamoswine'],
 'finta':['zorua',1550,'Zorua Zoroark'],'garra-umbria':['zorua',1500,'Zoroark'],'pulso-medianoche':['zorua',1950,'Zoroark']
};
function cellRect(el){const r=el?.getBoundingClientRect?.();return r&&r.width>0&&r.height>0?{x:r.left,y:r.top,w:r.width,h:r.height,cx:r.left+r.width/2,cy:r.top+r.height/2,el}:null;}
function unitRect(u){return u&&typeof obtenerPosicionUnidadActual==='function'?cellRect(obtenerPosicionUnidadActual(u)?.elemento):null;}
function tileRect(p){if(!p)return null;return cellRect(document.getElementById(p.col<4?'playerBoard':'enemigoBoard')?.children[p.fila*4+p.col%4]);}
const alive=u=>u&&!u.muerto&&u.hp>0;
// Espacio Raro: mosaico de suelo pixel art. Una capa de arena, nunca una carta
// ni un efecto superpuesto a las unidades. Geometría real de ambas mitades.
let espacioSuelo=null;
const espacioPaleta=[
 ['#20234d','#101731','#56658e',.76],['#3b487e','#252e56','#7384b2',.72],
 ['#654a99','#392d68','#9a85c4',.73],['#537faa','#354e74','#a1bdd8',.62],
 ['#302442','#1a2039','#655779',.74],['#55407d','#2c2d50','#8874ad',.70],
 ['#859bc8','#4b658d','#c3d6e8',.64],['#293967','#19294b','#5874a6',.72]
];
const espacioPatron=[[0,2,1,6,0,3,5,4],[4,3,0,5,2,0,6,1],[2,0,6,1,4,3,0,5],[1,5,4,3,0,2,6,0],[6,0,3,4,1,5,0,2]];
function espacioRandom(n){const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);}
function limpiarEspacioSuelo(){
 if(!espacioSuelo)return;
 if(espacioSuelo.raf)cancelAnimationFrame(espacioSuelo.raf);
 espacioSuelo.canvas?.remove();
 espacioSuelo=null;
}
function espacioMontar(j){
 const arena=document.querySelector?.('#juegoContainer .arena-row');
 if(!arena)return false;
 if(j.arena!==arena||!j.canvas?.isConnected){
  j.canvas?.remove();
  const c=document.createElement('canvas');
  c.className='vfx-espacio-raro-suelo';
  c.setAttribute('aria-hidden','true');
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;image-rendering:pixelated';
  const g=c.getContext('2d');if(!g)return false;
  arena.appendChild(c);j.arena=arena;j.canvas=c;j.ctx=g;j.geoAt=-Infinity;
 }
 return true;
}
function espacioGeometria(j,now){
 if(j.tiles&&now-j.geoAt<100)return true;
 const cr=j.canvas.getBoundingClientRect(),rows=[];
 for(let r=0;r<5;r++){
  const row=[];
  for(let col=0;col<8;col++){
   const b=tileRect({fila:r,col});
   if(!b)return false;
   row.push(b);
  }
  row.sort((a,b)=>a.x-b.x);rows.push(row);
 }
 rows.sort((a,b)=>a[0].y-b[0].y);
 const all=rows.flat(),left=Math.min(...all.map(b=>b.x)),right=Math.max(...all.map(b=>b.x+b.w));
 if(cr.width<2||cr.height<2||right<=left)return false;
 // 348 píxeles lógicos para el ancho del tablero, igual que la previa.
 const pixel=Math.max(.5,(right-left)/348);
 const width=Math.max(1,Math.round(cr.width/pixel)),height=Math.max(1,Math.round(cr.height/pixel));
 if(j.canvas.width!==width||j.canvas.height!==height){j.canvas.width=width;j.canvas.height=height;}
 const sx=width/cr.width,sy=height/cr.height;
 j.tiles=rows.flatMap((row,r)=>row.map((b,c)=>{
  const x=Math.round((b.x-cr.left)*sx),y=Math.round((b.y-cr.top)*sy);
  const w=Math.max(1,Math.round((b.x+b.w-cr.left)*sx)-x),h=Math.max(1,Math.round((b.y+b.h-cr.top)*sy)-y);
  const order=r*8+(r%2?7-c:c);
  const texture=Array.from({length:7},(_,i)=>({x:4+Math.floor(espacioRandom(order*31+i*5+1)*Math.max(0,w-14)/2)*2,y:4+Math.floor(espacioRandom(order*31+i*5+2)*Math.max(0,h-12)/2)*2,w:2+Math.floor(espacioRandom(order*31+i*5+3)*4)*2,h:2+Math.floor(espacioRandom(order*31+i*5+4)*3)*2,d:i%3===0}));
  return {r,c,x,y,w,h,order,texture,p:espacioPaleta[espacioPatron[r][c]]};
 }));
 j.geoAt=now;return true;
}
function espacioEstrella(g,x,y,a){
 if(a<=.01)return;
 g.save();g.globalAlpha=a;g.fillStyle='#b8c5ed';g.fillRect(x-1,y-3,3,7);g.fillRect(x-3,y-1,7,3);
 g.fillStyle='#e2e8fa';g.fillRect(x,y-1,1,3);g.fillRect(x-1,y,3,1);g.restore();
}
function espacioPintar(j,t){
 const g=j.ctx;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,j.canvas.width,j.canvas.height);g.imageSmoothingEnabled=false;
 for(const {order,x,y,w,h,p,texture} of j.tiles){
  const age=t-100-order*26,on=smooth(age/220),off=1-smooth((t-4380-(39-order)*8)/290),a=on*off;
  if(a<=0||w<5||h<5)continue;
  g.save();g.beginPath();g.rect(x+2,y,w-4,h);g.rect(x,y+2,w,h-4);g.clip();
  g.globalAlpha=a*p[3];g.fillStyle=p[0];g.fillRect(x,y,w,h);
  g.globalAlpha=a*.26;g.fillStyle=p[1];g.fillRect(x,y+h-3,w,3);g.fillRect(x+w-2,y+2,2,h-4);
  for(const q of texture){
   g.globalAlpha=a*(q.d?.17:.16);g.fillStyle=q.d?p[1]:p[2];
   g.fillRect(x+q.x,y+q.y,q.w,q.h);if(q.w>4)g.fillRect(x+q.x+2,y+q.y-2,q.w-4,2);
  }
  const flash=Math.sin(PI*clamp(age/340))*off;
  if(flash>0){
   g.globalAlpha=flash*.30;g.fillStyle=p[2];g.fillRect(x+2,y+1,w-4,2);g.fillRect(x+1,y+3,2,Math.floor(h*.38));
   g.globalAlpha=flash*.22;g.fillRect(x+3,y+3,w-6,h-6);
  }
  g.restore();
  if(order%7===1)espacioEstrella(g,x+w-3,y+3,Math.sin(PI*clamp((age-60)/420))*off*.72);
 }
 const active=smooth((t-1200)/250)*(1-smooth((t-4300)/550));
 if(active>0)for(let i=0;i<5;i++){
  const c=[1,3,5,7,2][i],r=[1,3,1,4,4][i],b=j.tiles[r*8+c];
  if(b)espacioEstrella(g,b.x,b.y,Math.max(0,Math.sin(t*.004+i*2.35))**14*active*.52);
 }
}
function espacioFrame(now){
 const j=espacioSuelo;if(!j)return;
 j.raf=0;const t=now-j.start;
 if(t>=5000||document.hidden||(typeof combatiendo!=='undefined'&&!combatiendo)){limpiarEspacioSuelo();return;}
 try{
  if(!espacioMontar(j)){limpiarEspacioSuelo();return;}
  if(espacioGeometria(j,now)){
   if(document.body?.classList?.contains('sin-particulas'))j.ctx.clearRect(0,0,j.canvas.width,j.canvas.height);
   else espacioPintar(j,t);
  }else j.ctx.clearRect(0,0,j.canvas.width,j.canvas.height);
  j.raf=requestAnimationFrame(espacioFrame);
 }catch(e){limpiarEspacioSuelo();console.warn('[VFX Espacio Raro]',e);}
}
function iniciarEspacioSuelo(u){
 if(!alive(u)||document.hidden)return false;
 // Una segunda definitiva vuelve a activar el terreno, sin duplicar la opacidad.
 limpiarEspacioSuelo();
 const j={start:performance.now(),raf:0,canvas:null,arena:null,geoAt:-Infinity};
 try{
  if(!espacioMontar(j)||!espacioGeometria(j,j.start)){j.canvas?.remove();return false;}
  espacioSuelo=j;j.raf=requestAnimationFrame(espacioFrame);return true;
 }catch(e){j.canvas?.remove();console.warn('[VFX Espacio Raro]',e);return false;}
}

function mount(){if(canvas?.isConnected)return true;canvas=document.createElement('canvas');canvas.className='vfx-familias';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99988';ctx=canvas.getContext('2d');if(!ctx)return false;(document.fullscreenElement||document.webkitFullscreenElement||document.body).appendChild(canvas);return true;}
const spriteOwners=new Map();
// Restaurar la visibilidad incluso si se reconstruye la carta o acaba el combate.
function hideForShell(j){
 const sp=unitRect(j.u)?.el?.querySelector('.unit-sprite');if(!sp)return;
 if(!j.hiddenSprites.has(sp))j.hiddenSprites.set(sp,sp.style.visibility??'');
 sp.style.visibility='hidden';
}
function restoreShell(j){
 for(const [sp,original] of j.hiddenSprites){if(sp.style.visibility==='hidden')sp.style.visibility=original;}
 j.hiddenSprites.clear();
}
function clearMotion(j){
 restoreShell(j);
 for(const [sp,m] of j.motions){
  if(spriteOwners.get(sp)!==j)continue;
  if(sp.style.removeProperty){
   for(const prop of ['--vfx-familia-x','--vfx-familia-y','--vfx-familia-rot'])sp.style.removeProperty(prop);
  }else{sp.style.translate=m.original;sp.style.rotate=m.rotOriginal;}
  if(m.flipped)sp.style.scale=m.scaleOriginal;
  spriteOwners.delete(sp);
 }
 j.motions.clear();
}
// Factor horizontal: 250 ms por orientación, sin rotación ni escala vertical.
const giroLateralFactor=t=>Math.floor(Math.max(0,t)/250)%2?-1:1;
function flipSprite(u){const sp=unitRect(u)?.el?.querySelector('.unit-sprite');return Number(sp?.style?.getPropertyValue?.('--sprite-flip'))===-1?-1:1;}
function moveSprite(j,u,dx,dy,rot,flip){
 if(!alive(u))return;
 const el=unitRect(u)?.el;const sp=el?.querySelector('.unit-sprite');if(!sp)return;
 const owner=spriteOwners.get(sp);if(owner&&owner!==j)clearMotion(owner);
 if(!dx&&!dy&&rot===undefined&&flip===undefined)return;
 const rect=el.getBoundingClientRect();
 const sx=el.offsetWidth?rect.width/el.offsetWidth:1;
 const sy=el.offsetHeight?rect.height/el.offsetHeight:1;
 const x=(dx/(sx||1)).toFixed(2)+'px',y=(dy/(sy||1)).toFixed(2)+'px';
 const original=j.motions.get(sp)?.original??sp.style.translate;
 const rotOriginal=j.motions.get(sp)?.rotOriginal??sp.style.rotate;
 if(sp.style.setProperty){
  sp.style.setProperty('--vfx-familia-x',x);sp.style.setProperty('--vfx-familia-y',y);
  if(rot!==undefined)sp.style.setProperty('--vfx-familia-rot',rot.toFixed(2)+'deg');
 }else{sp.style.translate=x+' '+y;if(rot!==undefined)sp.style.rotate=rot.toFixed(2)+'deg';}
 const previous=j.motions.get(sp),scaleOriginal=previous?.scaleOriginal??sp.style.scale??'';
 if(flip!==undefined)sp.style.scale=flip+' 1';
 j.motions.set(sp,{original,rotOriginal,scaleOriginal,flipped:flip!==undefined||previous?.flipped});spriteOwners.set(sp,j);
}
function motion(j,x,y){moveSprite(j,j.u,x,y);}
function targetMotion(j,i,x,y,rot){moveSprite(j,j.targets[i],x,y,rot);}
function clearFamily(){if(raf)cancelAnimationFrame(raf);raf=0;for(const j of active)clearMotion(j);active=[];limpiarPecesTragamisil(true);canvas?.remove();canvas=null;}
// El portal de Hoopa pertenece al suelo de la casilla, por debajo del sprite.
const portalesHoopa = new Map();
const bayasHoopa = [
 ['Baya_Zidra_EP.webp','#a3f174'],
 ['Baya_Zanama_EP.webp','#a8e8ff'],
 ['Baya_Lichi_EP.webp','#ffcf81']
];
const recursosBayasHoopa = new Map();
function prepararBayaHoopa(tipo){
 const [archivo]=bayasHoopa[tipo];
 if(!recursosBayasHoopa.has(archivo)){
  const img=new Image();img.src='assets/icons/objetos/'+archivo;recursosBayasHoopa.set(archivo,img);
 }
 return recursosBayasHoopa.get(archivo);
}
let rafPortalHoopa = 0;
const suavizarPortal = x => { x = clamp(x); return x*x*(3-2*x); };
function quitarPortalHoopa(u,j){
 j.el?.remove();j.baya?.remove();portalesHoopa.delete(u);
}
function limpiarPortalesHoopa(){
 if(rafPortalHoopa)cancelAnimationFrame(rafPortalHoopa);rafPortalHoopa=0;
 for(const [u,j] of portalesHoopa)quitarPortalHoopa(u,j);
}
function pintarPortalHoopa(u,j,now){
 const t=now-j.inicio;
 if(!alive(u)||t>=j.duracion){quitarPortalHoopa(u,j);return;}
 const cell=unitRect(u)?.el, img=cell?.querySelector('img.unit-sprite');
 if(!cell?.isConnected||!cell.classList.contains('has-unit')||!img){
  j.el?.remove();j.el=null;j.baya?.remove();j.baya=null;return;
 }
 if(!j.el?.isConnected||j.el.parentNode!==cell){
  j.el?.remove();j.el=document.createElement('span');j.el.className='portal-hoopa-suelo';
  j.el.setAttribute('aria-hidden','true');
  j.el.innerHTML='<i class="portal-hoopa-disco"><i class="portal-hoopa-vortice"><b></b><b></b><b></b></i></i>';
  cell.prepend(j.el);
 }
 const r=img.getBoundingClientRect(),c=cell.getBoundingClientRect();
 if(!r.width||!r.height||!c.width||!c.height){j.el.style.opacity='0';if(j.baya)j.baya.style.opacity='0';return;}
 const sx=cell.offsetWidth/c.width,sy=cell.offsetHeight/c.height;
 const nw=img.naturalWidth||r.width,nh=img.naturalHeight||r.height;
 const w=nw*Math.min(r.width/nw,r.height/nh);
 const d=Math.max(c.width*.48,Math.min(c.width*.94,w*1.25+c.width*.16));
 const q=t/j.duracion,entrada=suavizarPortal(q/.18),salida=1-suavizarPortal((q-.64)/.36);
 const escala=Math.max(.04,entrada*salida);
 j.el.style.left=((r.left+r.width*.5-c.left)*sx-cell.clientLeft)+'px';
 j.el.style.top=((r.bottom+c.height*.035-c.top)*sy-cell.clientTop)+'px';
 j.el.style.width=d*sx+'px';j.el.style.height=d*sy+'px';
 j.el.style.opacity=String(Math.min(1,entrada*1.6)*salida);
 j.el.style.setProperty('--portal-hoopa-escala',String(escala));
 j.el.style.setProperty('--portal-hoopa-giro',(-t*.31)+'deg');
 if(j.tipo!==null){
  // La baya conserva su progreso cuando la unidad se mueve o se reconstruye la casilla.
  if(!j.baya?.isConnected||j.baya.parentNode!==cell){
   j.baya?.remove();
   j.baya=document.createElement('span');j.baya.className='portal-hoopa-baya';
   j.baya.setAttribute('aria-hidden','true');
   const fruta=document.createElement('img');fruta.className='portal-hoopa-fruta';fruta.alt='';
   fruta.src=prepararBayaHoopa(j.tipo).src;
   fruta.addEventListener('error',()=>{fruta.style.visibility='hidden';},{once:true});
   const particulas=document.createElement('span');particulas.className='portal-hoopa-particulas';
   for(let i=0;i<7;i++){
    const punto=document.createElement('i'),ang=i*Math.PI*2/7;
    punto.style.setProperty('--dx',(Math.cos(ang)*1.12)+'em');
    punto.style.setProperty('--dy',(Math.sin(ang)*.92)+'em');particulas.appendChild(punto);
   }
   j.baya.append(fruta,particulas);cell.appendChild(j.baya);
   j.fruta=fruta;j.particulas=particulas;
  }
  j.baya.style.opacity='1';
  j.baya.style.left=j.el.style.left;j.baya.style.top=j.el.style.top;
  j.baya.style.fontSize=Math.max(14,Math.min(42,c.width*.31*sx))+'px';
  j.baya.style.setProperty('--baya-color',bayasHoopa[j.tipo][1]);
  // 180 ms de apertura, subida de la baya, consumo a los 700 ms y chispas.
  const subir=suavizarPortal((t-180)/390),aparecer=suavizarPortal((t-180)/140),consumir=suavizarPortal((t-610)/90);
  j.fruta.style.opacity=String(aparecer*(1-consumir));
  const altura=(r.height*.76*sy+4)*subir;
  j.fruta.style.transform='translate(-50%,calc(-35% - '+altura+'px)) scale('+(.2+.8*aparecer)*(1-.9*consumir)+') rotate('+(-8*subir)+'deg)';
  const explosion=clamp((t-700)/330);
  j.particulas.style.opacity=t<700?'0':String(1-explosion);
  j.particulas.style.transform='translate(-50%,-'+altura+'px) scale('+(.15+.85*explosion)+')';
 }
}
function tickPortalesHoopa(now){
 rafPortalHoopa=0;
 if(document.hidden||(typeof combatiendo!=='undefined'&&!combatiendo)){limpiarPortalesHoopa();return;}
 for(const [u,j] of portalesHoopa)pintarPortalHoopa(u,j,now);
 if(portalesHoopa.size)rafPortalHoopa=requestAnimationFrame(tickPortalesHoopa);
}
function abrirPortalHoopa(u,duracion=850,tipo=null){
 if(!alive(u)||document.hidden||!unitRect(u)?.el)return false;
 const anterior=portalesHoopa.get(u);if(anterior)quitarPortalHoopa(u,anterior);
 const j={inicio:performance.now(),duracion,el:null,baya:null,tipo:Number.isInteger(tipo)&&bayasHoopa[tipo]?tipo:null};portalesHoopa.set(u,j);
 pintarPortalHoopa(u,j,j.inicio);
 if(!rafPortalHoopa)rafPortalHoopa=requestAnimationFrame(tickPortalesHoopa);
 return true;
}
// Salto Sideral: una capa independiente permite salir por encima de la arena
// sin recortar el GIF ni modificar su tamaño, orientación o las cartas.
const vuelosDragonite = new Map();
function anclarDragonite(j) {
 const celda=unitRect(j.u)?.el, sp=celda?.querySelector('img.unit-sprite');
 if(!sp)return false;
 const r=sp.getBoundingClientRect();
 if(!(r.width>0&&r.height>0))return false;
 if(j.celda!==celda){j.celda?.classList.remove('dragonite-en-vuelo');j.celda=celda;}
 celda.classList.add('dragonite-en-vuelo');
 const cs=getComputedStyle(sp);
 j.rect={x:r.left,y:r.top,w:r.width,h:r.height,flip:Number(cs.getPropertyValue('--sprite-flip'))<0?-1:1};
 if(j.img.src!==sp.src)j.img.src=sp.src;
 j.img.style.objectFit=cs.objectFit||'contain';
 j.img.style.objectPosition=cs.objectPosition||'center bottom';
 return true;
}
function terminarVueloDragonite(u){
 const j=vuelosDragonite.get(u);if(!j)return;
 cancelAnimationFrame(j.raf);j.celda?.classList.remove('dragonite-en-vuelo');
 j.root.remove();vuelosDragonite.delete(u);
}
function tickDragonite(j,now){
 if(!alive(j.u)||!j.u._dragoniteEnVuelo||document.hidden||(typeof combatiendo!=='undefined'&&!combatiendo)){terminarVueloDragonite(j.u);return;}
 if(!anclarDragonite(j)){terminarVueloDragonite(j.u);return;}
 const r=j.rect,t=now-j.inicio,desc=j.descenso!==null;
 const q=desc?clamp((now-j.descenso)/550):clamp(t/550);
 // Aceleración al despegar y descenso rápido con frenado breve en el suelo.
 const elev=desc?Math.pow(1-q,1.30):q*q;
 const altura=(r.y+r.h+40)*elev;
 const visible=desc||t<550;
 j.img.style.visibility=visible?'visible':'hidden';
 Object.assign(j.img.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px',transform:'translate3d(0,'+(-altura)+'px,0) scaleX('+r.flip+') scale('+(1-.13*elev)+')'});
 const shadow=desc?q:1-q;
 j.sombra.style.left=(r.x+r.w/2)+'px';j.sombra.style.top=(r.y+r.h*.86)+'px';
 j.sombra.style.width=(r.w*.48)+'px';j.sombra.style.height=(r.h*.12)+'px';
 j.sombra.style.transform='translate(-50%,-50%) scale('+(.45+.55*shadow)+')';
 j.sombra.style.opacity=String(visible?.32*shadow:0);
 j.viento.style.left=(r.x+r.w*.5)+'px';j.viento.style.top=(r.y+r.h*.86-altura)+'px';
 j.viento.style.width=(r.w*.8)+'px';j.viento.style.height=(r.h*.37)+'px';
 j.viento.style.opacity=String(visible?Math.sin(Math.PI*q)*.55:0);
 j.raf=requestAnimationFrame(n=>tickDragonite(j,n));
}
function iniciarVueloDragonite(u){
 if(!alive(u)||document.hidden)return false;
 terminarVueloDragonite(u);
 const root=document.createElement('div'),img=document.createElement('img'),sombra=document.createElement('div'),viento=document.createElement('div');
 root.className='dragonite-vuelo-capa';root.setAttribute('aria-hidden','true');
 img.className='dragonite-vuelo-sprite';sombra.className='dragonite-vuelo-sombra';viento.className='dragonite-vuelo-viento';
 root.append(sombra,viento,img);
 const j={u,root,img,sombra,viento,celda:null,rect:null,inicio:performance.now(),descenso:null,raf:0};
 if(!anclarDragonite(j))return false;
 (document.fullscreenElement||document.webkitFullscreenElement||document.body).append(root);
 vuelosDragonite.set(u,j);tickDragonite(j,j.inicio);return true;
}
function descenderDragonite(u){
 const j=vuelosDragonite.get(u);if(!j)return;
 j.descenso=performance.now();
 // Posición y orientación definitivas antes de volver a ser visible.
 anclarDragonite(j);
}
function limpiarVuelosDragonite(){for(const u of vuelosDragonite.keys())terminarVueloDragonite(u);}
function clear(){clearFamily();limpiarEspacioSuelo();limpiarPortalesHoopa();limpiarVuelosDragonite();}
const clefableHeal=id=>id==='luz-lunar-curacion'||id==='beso-drenaje-curacion';
const receptorLegend=id=>['hooh-renacer','hooh-curar','hooh-afin','mew-defensa','mira-motor','mira-aturdido'].includes(id);
const receptorSeis=id=>["dragon-escudo","hoopa-enlace","hoopa-escudo","hoopa-vulnerable","hoopa-portal","hoopa-potenciado","snorlax-dormido","seis-aire","seis-curacion","seis-energia"].includes(id);
const receptorQuad=id=>["kubfu-escudo","lapras-escudo","lapras-armadura","lapras-silencio","lapras-cura","sobble-critico","zapdos-debilidad"].includes(id);
const receptorTrio=id=>['campo-glacial-congelado','campo-glacial-vulnerable','rizo-algodon-escudo','ciclon-acelerado','danza-pelusa-curacion','fantasma-veneno','comesuenos-dormido'].includes(id);
function loop(now){
 raf=0;if(document.hidden||(typeof combatiendo!=='undefined'&&!combatiendo)){clear();return;}
 if(!canvas?.isConnected){clearFamily();return;}
 const w=innerWidth,h=innerHeight,d=Math.min(2,Math.max(.7,(window.devicePixelRatio||1)*(window._resolucionRenderFactor||1)));
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 // Revert our visual translation before calculating positions or refreshing the sprite.
 for(const j of active)clearMotion(j);
 active=active.filter(j=>{
  const t=now-j.start;
  if(t>j.duration||!(j.id==='beso-drenaje-corazon'?(alive(j.targets[0])||j.friends.some(alive)):(j.id==='velo-aurora-aliado'||clefableHeal(j.id)||receptorTrio(j.id)||receptorQuad(j.id)||receptorSeis(j.id)||receptorLegend(j.id)?alive(j.targets[0]):alive(j.u))))return false;
  if(j.id==='hoja-afilada-rowlet'&&(!j.u._hojaAfiladaActiva||now>=j.u._hojaAfiladaFin))return false;
  if(j.id==='cambiafuerza'&&!alive(j.targets[0]))return false;
  if(j.id==='pasen-y-vean-provocado'&&(!alive(j.targets[0])||j.targets[0].taunt?.atacante!==j.u))return false;
  if(j.id==='psiquico-inmovilizado'&&!alive(j.targets[0]))return false;
  if(j.id==='golpe-bajo-guardia'&&!j.u._golpeBajo?.activo)return false;
  if(j.id==='golpe-bajo-inmovilizado'&&(!alive(j.targets[0])||!(j.targets[0]._slowsActivos>0)))return false;
  if(j.id==='alud-vulpix-inmovilizado'&&!alive(j.targets[0]))return false;
  if(j.id==='dragon-danza'&&!j.u._danzaDragTimer)return false;
  if(j.id==='dragon-enfado'&&!j.u._enfadoTimer)return false;
  if((j.id==='dragon-escudo'||j.id==='hoopa-escudo')&&!(j.targets[0]?.escudoActual>0))return false;
  if(j.id==='hoopa-enlace'&&(!(j.u._anilloTrucoHasta>now)||j.u._anilloTrucoAliado!==j.targets[0]))return false;
  if(j.id==='hoopa-vulnerable'&&!(j.targets[0]?._dañoAmplificadoHasta>now||j.targets[0]?._curacionBloqueadaHasta>now))return false;
  if((j.id==='snorlax-dormido'||j.id==='seis-aire')&&!(j.targets[0]?._slowsActivos>0))return false;
  if(j.id==='tyranitar-colera'&&!j.u._tyranitarBerserkActivo)return false;
  if(j.id==='kubfu-torrente'&&!j.u._torrenteFuriosoActivo)return false;
  if((j.id==='kubfu-escudo'||j.id==='lapras-escudo')&&!(j.targets[0]?.escudoActual>0))return false;
  if(j.id==='lapras-armadura'&&!(j.targets[0]?.bonusDefense>0))return false;
  if(j.id==='lapras-silencio'&&!(j.targets[0]?._silenciadoHasta>now))return false;
  if(j.id==='sobble-critico'&&!j.targets[0]?._siguienteMovCritico)return false;
  if(j.id==='zapdos-debilidad'&&!(j.targets[0]?._rayoCargaStacks>0&&j.targets[0]?.reduccionSpDefPct>0))return false;
  if(j.id==='campo-glacial-congelado'&&!j.targets[0]?.frozen)return false;
  if(j.id==='campo-glacial-vulnerable'&&!(j.targets[0]?._dañoAmplificadoHasta>now))return false;
  if(j.id==='rizo-algodon-escudo'&&(!(j.targets[0]?.escudoActual>0)||(j.token&&!j.targets[0]?._escudosTemporales?.includes(j.token))))return false;
  if(j.id==='fantasma-veneno'&&!j.targets[0]?.poisonStacks?.some(s=>s.origen===j.name&&s.tiempoRestante>0))return false;
  if(j.id==='comesuenos-dormido'&&!(j.targets[0]?._slowsActivos>0))return false;
  if(j.id==='premonicion-espeon-slow'&&(!alive(j.targets[0])||!(j.targets[0]._slowsActivos>0)))return false;
  if(j.id==='senuelo-escudo'&&!(j.u.escudoActual>0))return false;
  if(j.id==='senuelo-provocado'&&(!alive(j.targets[0])||j.targets[0].taunt?.atacante!==j.u))return false;
  if(j.id==='umbreon-escudo'&&!(j.u.escudoActual>0))return false;
  if(j.id==='mal-de-ojo-provocado'&&(!alive(j.targets[0])||j.targets[0].taunt?.atacante!==j.u))return false;
  if(j.id==='martillo-hielo-estado'&&(!alive(j.targets[0])||!(j.targets[0]._sinRecuperacionEnergiaHasta>now)))return false;
  if(j.id==='besito-mimir-potenciado'&&(!j.u._besitoMimirActivo||!(j.u._besitoMimirHasta>now)))return false;
  if(j.id==='besito-mimir-inmovilizado'&&!alive(j.targets[0]))return false;
  if(j.id==='divide-dolor'&&(!j.u.enlaceDolor?.activo||j.u.enlaceDolor.objetivo!==j.targets[0]||!alive(j.targets[0])))return false;
  const a=unitRect(j.origin||j.u)||j.a;
  const bs=j.targets.map((u,i)=>unitRect(u)||j.bs[i]).filter(Boolean);
  const b=bs[0]||a;
  const area=j.area.map(tileRect).filter(Boolean);
  const friends=j.friends.filter(alive).map(unitRect).filter(Boolean);
  ctx.save();
  try{renderers[j.group](j,t,a,b,bs,area,friends);}
  catch(e){console.warn('[VFX familias]',j.id,e);clearMotion(j);return false;}
  finally{ctx.restore();}
  return true;
 });
 limpiarPecesTragamisil();
 if(active.length)raf=requestAnimationFrame(loop);else clearFamily();
}
function start(id,u,target,targets=[],opts={}){
 // Consumir llamadas tardías sin activar el efecto antiguo de respaldo.
 if(window._vfxMovimientosCerrados)return true;
 try{
  window.movAreas?.casillas(opts.area);
  for(const receptor of targets||[])window.movAreas?.unidad(receptor);
  if(id==='dragon-salto'&&u?.pokemon?.nombre==='Dragonite')return iniciarVueloDragonite(u);
  if(u?.pokemon?.nombre==='Hoopa'){
   if(id==='hoopa-truco')return abrirPortalHoopa(target,850);
   // El anillo de réplica sigue existiendo en la lógica; no queda un arco bajo el escudo.
   if(id==='hoopa-enlace')return true;
   if(id==='hoopa-portal'&&Number.isInteger(opts.phase)&&bayasHoopa[opts.phase])return abrirPortalHoopa(target||u,1250,opts.phase);
   if(id==='hoopa-portal')return abrirPortalHoopa(target||u,650);
  }
  if(window.EscudosEsfera && ['umbreon-escudo','senuelo-escudo','rizo-algodon-escudo','kubfu-escudo','lapras-escudo','dragon-escudo','hoopa-escudo'].includes(id)){
   const receptor=opts.origen||target||u;
   if(receptor?.escudoActual>0){
    const color={'umbreon-escudo':'dark','senuelo-escudo':'fairy','rizo-algodon-escudo':'cotton','kubfu-escudo':'water','lapras-escudo':'water','dragon-escudo':'dragon','hoopa-escudo':'hoopa'}[id];
    window.EscudosEsfera.fuente(receptor,color);
    if(typeof actualizarEscudoVisual==='function')actualizarEscudoVisual(receptor);
    return true;
   }
  }
  const def=definitions[id],name=u?.pokemon?.nombre;
  if(id==='mew-espacio')return name==='Mewtwo'&&iniciarEspacioSuelo(u);
  if(!def||!(def[2]===name||def[2].split(' ').includes(name))||!((id==='velo-aurora-aliado'||clefableHeal(id)||receptorTrio(id)||receptorQuad(id)||receptorSeis(id)||receptorLegend(id)||id==='beso-drenaje-corazon')?alive(target):alive(u))||document.hidden)return false;
  // El motor pide el proyectil y el rebote en el mismo ataque. Unimos ambos en un
  // solo trabajo visual, de modo que el mismo GIF hace los dos recorridos.
  if(id==='tragamisil-rebote'&&opts.origen&&target){
   const previo=[...active].reverse().find(j=>j.id==='tragamisil-proyectil'&&j.u===u&&j.targets[0]===opts.origen&&!j.pescadoRebote&&performance.now()-j.start<255);
   const destino=unitRect(target);
   if(previo&&destino){previo.pescadoRebote=target;previo.pescadoReboteRect=destino;return true;}
  }
  const a=unitRect(opts.origen||u)||(id==='beso-drenaje-corazon'?opts.anchor:null);if(!a)return false;
  const ts=[...new Set([target,...targets].filter(Boolean))],bs=ts.map(unitRect);
  if(ts.length&&!bs[0])return false;
  const miraRayo=id==='mira-rayo'?miraRayoAnclas(a,bs):null;
  if(id==='mira-rayo'&&!miraRayo)return false;
  if(!mount())return false;
  // Refresh only the same persistent status. Separate projectiles/pulses may coexist.
  if(id==='hoja-aguda'||id==='divide-dolor'||id==='tragamisil'||id==='hoja-afilada-rowlet'||id==='amago-guardia'||id==='giro-rapido'||id==='besito-mimir-potenciado'||id==='umbreon-escudo'||id==='voltiocambio-acelerado'||id==='senuelo-escudo')active=active.filter(j=>{if(j.u===u&&j.id===id){clearMotion(j);return false;}return true;});
  if(id==='martillo-hielo-estado'||id==='besito-mimir-inmovilizado'||id==='mal-de-ojo-provocado'||id==='alud-vulpix-inmovilizado'||id==='velo-aurora-aliado'||id==='senuelo-provocado'||id==='premonicion-espeon-slow'||receptorTrio(id)||receptorQuad(id)||receptorSeis(id)||receptorLegend(id)||["dragon-danza","dragon-enfado","snorlax-descanso","snorlax-regenera","tyranitar-arena","tyranitar-colera"].includes(id))active=active.filter(j=>{if(j.id===id&&j.targets[0]===ts[0]&&(ts[0]||j.u===u)&&(id!=='fantasma-veneno'||j.name===name)){clearMotion(j);return false;}return true;});
  active.push({id,u,name,flipInicial:id==='hoja-aguda'?flipSprite(u):null,miraRayo,origin:opts.origen,token:opts.token,moved:opts.moved,phase:opts.phase,dir:opts.dir,heal:opts.heal,group:def[0],duration:['cercenador-proteccion','seis-aire','mira-motor'].includes(id)&&Number.isFinite(opts.duration)&&opts.duration>0?opts.duration:def[1],start:performance.now(),a:opts.anchor||a,targets:ts,bs,area:opts.area||[],friends:opts.friends||[],motions:new Map(),hiddenSprites:new Map()});
  if(!raf)raf=requestAnimationFrame(loop);
  return true;
 }catch(e){console.warn('[VFX familias] respaldo anterior:',e);return false;}
}
function area(id,u,center,radio,contexto={}){
 if(window._vfxMovimientosCerrados)return true;
 if(typeof movObtenerPosicionGlobal!=='function'||typeof movCasillasEnArea!=='function')return false;
 const pos=movObtenerPosicionGlobal(center||u);if(!pos)return false;
 const tiles=movCasillasEnArea(pos,radio);
 const enemies=(contexto.enemigos||[]).filter(v=>alive(v)&&(v===center&&center!==u||tiles.some(p=>{const q=movObtenerPosicionGlobal(v);return q&&q.fila===p.fila&&q.col===p.col;})));
 const principal=center!==u&&center?center:enemies[0];
 return start(id,u,principal,enemies,{area:center!==u&&center?[pos,...tiles]:tiles,friends:contexto.aliados||[]});
}
function retarget(id,u,targets,tiles){
 if(window._vfxMovimientosCerrados)return;
 window.movAreas?.casillas(tiles);
 for(const receptor of targets||[])window.movAreas?.unidad(receptor);
 const jobs=active.filter(v=>v.id===id&&v.u===u),j=jobs[jobs.length-1];if(!j)return;
 const ts=[...new Set([j.targets[0],...targets].filter(Boolean))];
 j.bs=ts.map(v=>unitRect(v)||j.bs[j.targets.indexOf(v)]);j.targets=ts;
 if(tiles)j.area=tiles;
}
window.vfxFamilias={start,area,clear,retarget,capturarPosicion:unitRect,descenderDragonite,terminarVueloDragonite};
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
document.addEventListener('fullscreenchange',clear);
})();
