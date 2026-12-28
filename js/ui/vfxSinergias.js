// Visuales de las cuatro previas aprobadas. Sin cambios de reglas.
(function(){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>1-(1-clamp(v))**3,mod=(n,m)=>((n%m)+m)%m,smooth=v=>{v=clamp(v);return v*v*(3-2*v)},fade=(t,a,b,c,d)=>clamp((t-a)/(b-a))*clamp((d-t)/(d-c));
let ctx,over,width,height,scale=1,movil=false,rect,side=0,level=5;
let canvas,fx,arena,frameId=0,running=false,ending=0,started=0,lastPaint=0,lastGeo=0,geo=null;
let fireSides=[],iceEffects=[],waves=[],heals=[],areas=[],cells=[],labelsAt=0;
let sonidos=[], viento=null;
function volumenSonido(s,fade=1){
 const ajuste=s.grito?(window._volumenPokemonActual??.20):(window._volumenEfectosActual??.50)/.50;
 s.audio.volume=clamp(s.base*ajuste*fade);
}
function sonar(nombre,base,loop=false,grito=false){
 if(typeof Audio==='undefined')return null;
 try{
  const audio=new Audio('assets/sounds/ui/'+nombre+'.mp3');
  const s={audio,base,grito};audio.loop=loop;
  volumenSonido(s);sonidos.push(s);
  const intento=audio.play();if(intento?.catch)intento.catch(()=>{detenerSonido(s);});
  return s;
 }catch(_){return null;}
}
function detenerSonido(s){
 if(!s)return;
 try{s.audio.pause();s.audio.currentTime=0;}catch(_){}
 sonidos=sonidos.filter(x=>x!==s);
 if(viento===s)viento=null;
}
let vientoIntentado=false;
function actualizarAudio(now){
 if(!ending){
  if(!vientoIntentado&&iceEffects.some(e=>e.attack!==null||now-e.start>=1250)){
   vientoIntentado=true;viento=sonar('sinergia-ventisca',.65,true);
  }
  for(const w of waves)if(!w.grito&&now-w.start>=1335&&now-w.start<3650){
   w.grito=true;sonar('sinergia-magikarp',.83,false,true);
  }
 }
 for(const s of [...sonidos]){
  if(s.audio.ended)detenerSonido(s);
  else volumenSonido(s,ending?1-clamp((now-ending)/400):1);
 }
}
let seed=524;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const particles=Array.from({length:260},()=>({x:rand(),y:rand(),s:rand(),a:rand(),b:rand(),c:rand(),p:rand(),v:rand()}));
const flora=Array.from({length:220},()=>({x:rand(),y:rand(),s:rand(),a:rand(),b:rand(),c:rand()}));
let iceSeed=379;
function iceRand(){iceSeed=(iceSeed*1664525+1013904223)>>>0;return iceSeed/4294967296;}
const iceParticles=Array.from({length:340},()=>({x:iceRand(),y:iceRand(),s:iceRand(),p:iceRand(),v:iceRand(),a:iceRand()}));
const snowflakes=Array.from({length:120},()=>({x:iceRand(),y:iceRand(),s:iceRand(),p:iceRand(),v:iceRand(),a:iceRand()}));
const col=(rgb,a)=>"rgba("+rgb+","+clamp(a)+")";
function point(q){let {x,y,w,h,r}=rect,P=2*(w+h-4*r)+2*Math.PI*r,d=mod(q,1)*P;let lengths=[w-2*r,Math.PI*r/2,h-2*r,Math.PI*r/2,w-2*r,Math.PI*r/2,h-2*r,Math.PI*r/2];let k=0;for(;k<7&&d>lengths[k];k++)d-=lengths[k];let a;switch(k){case 0:return{x:x+r+d,y,side:0};case 1:a=-Math.PI/2+d/r;return{x:x+w-r+Math.cos(a)*r,y:y+r+Math.sin(a)*r,side:0};case 2:return{x:x+w,y:y+r+d,side:1};case 3:a=d/r;return{x:x+w-r+Math.cos(a)*r,y:y+h-r+Math.sin(a)*r,side:1};case 4:return{x:x+w-r-d,y:y+h,side:2};case 5:a=Math.PI/2+d/r;return{x:x+r+Math.cos(a)*r,y:y+h-r+Math.sin(a)*r,side:2};case 6:return{x,y:y+h-r-d,side:3};default:a=Math.PI+d/r;return{x:x+r+Math.cos(a)*r,y:y+r+Math.sin(a)*r,side:3};}}
function activation(q,age){let from=side===1?.37:.87;let dist=side===2?Math.min(Math.abs(mod(q-.37+.5,1)-.5),Math.abs(mod(q-.87+.5,1)-.5)):Math.abs(mod(q-from+.5,1)-.5);return ease((age-dist*2.35)/.32);}
function color(c,a){return "rgba("+c+","+clamp(a)+")";}
// Ruido continuo: crestas de calor sin repetir siluetas de pequeñas llamas.
function noise(x){
 let i=Math.floor(x),f=x-i;const hash=n=>{let v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 return hash(i)*(1-smooth(f))+hash(i+1)*smooth(f);
}
function wallProfile(s,age,k){
 let n=noise(s*.048-age*3.1+k*19.7);
 let m=noise(s*.107+age*5.2+k*31.4);
 let r=noise(s*.018-age*1.35+k*13.8);
 return Math.max(.06,Math.pow(n,.9)*.58+Math.pow(m,2)*.28+r*.28);
}
function drawWall(k,age,alive){
 const r=rect,sc=scale;
 // Coordenadas locales por borde: x recorre el perímetro, y se aleja del tablero.
 const specs=[
   [r.x,r.y,r.w,0,-1,1,0],
   [r.x+r.w,r.y,r.h,1,0,0,1],
   [r.x+r.w,r.y+r.h,r.w,0,1,-1,0],
   [r.x,r.y+r.h,r.h,-1,0,0,-1]
 ];
 let [x,y,L,nx,ny,tx,ty]=specs[k];
 const maxH=(k===2?36:k===0?62:51)*sc;
 const P=2*(r.w+r.h),off=[0,r.w,r.w+r.h,2*r.w+r.h][k];
 ctx.save();ctx.translate(x,y);ctx.transform(tx,ty,nx,ny,0,0);
 const step=3.0*sc,N=Math.ceil(L/step),profile=[];
 for(let i=0;i<=N;i++){
   let s=L*i/N, q=(off+s)/P,a=activation(q,age)*alive;
   let u=s/sc, n=wallProfile(u,age,k);
   // Los extremos quedan unidos a las esquinas de la banda.
   let taper=.34+.66*smooth(Math.min(s,L-s)/(17*sc));let crest=(.09+.78*n)*maxH*taper, curl=(noise(u*.065-age*4.3+k*54)-.5)*12*sc;
   profile.push({s,a,crest,curl,n});
 }
 function band(mult,colors,opacity,layer){
    let grad=ctx.createLinearGradient(0,-3*sc,0,maxH*mult*1.16);
    colors.forEach(([at,c])=>grad.addColorStop(at,c));
    ctx.beginPath();ctx.moveTo(0,-1.7*sc);
    for(let i=0;i<=N;i++){
      let p=profile[i],height=p.crest*(.84+.16*noise(p.s/sc*.024+layer*7-age*2.7))*mult*p.a;
      let xx=clamp(p.s+p.curl*mult,0,L);
      if(i===0)ctx.lineTo(0,height);
      else {
        let prev=profile[i-1],prevh=prev.crest*(.84+.16*noise(prev.s/sc*.024+layer*7-age*2.7))*mult*prev.a;
        ctx.quadraticCurveTo(prev.s+prev.curl*mult,prevh,(xx+prev.s+prev.curl*mult)/2,(height+prevh)/2);
      }
    }
    ctx.lineTo(L,profile[N].crest*mult*profile[N].a);
    ctx.lineTo(L,-1.7*sc);ctx.closePath();
    ctx.fillStyle=grad;ctx.globalAlpha=opacity*alive;ctx.fill();ctx.globalAlpha=1;
 }
 // Tres espesores suaves: rojo profundo exterior, naranja, centro cálido.
 band(1.13,[[0,"#f99232bb"],[.25,"#b94124a0"],[.62,"#a52b2758"],[1,"#b3382300"]],.94,1);
 band(.89,[[0,"#ffb342ed"],[.19,"#ff8124e0"],[.48,"#e84b1faa"],[.82,"#c32e233a"],[1,"#c32e2300"]],1,2);
 band(.34,[[0,"#ffe9a1e8"],[.15,"#ffcc65e0"],[.45,"#ffa027a5"],[.79,"#f574251b"],[1,"#ff7b1300"]],.89,3);
 // Filamentos de fuego dentro de la franja, ascendentes e irregulares;
 // los destellos son cortos y no se convierten en iconos repetidos.
 for(let i=0;i<Math.floor(L/(12*sc));i++){
   const p=particles[(i+k*58)%particles.length],s=(i+p.x)*12*sc;
   const q=(off+s)/P,a=activation(q,age)*alive;
   let life=mod(age*(.74+p.b*.72)+p.a,1);
   let amp=Math.sin(life*Math.PI)*a;
   if(amp<.05)continue;
   let h=(18+p.s*45)*sc*(.32+.68*amp)*(k===2?.55:1)*a,wid=(3.6+p.y*9.5)*sc,wig=(noise(s/sc*.042-age*5)-.5)*22*sc;
   let gr=ctx.createLinearGradient(0,0,0,Math.max(1,h));
   gr.addColorStop(0,"#ffdf87d0");gr.addColorStop(.21,"#ffb147e5");gr.addColorStop(.56,"#f75c1fbc");gr.addColorStop(.84,"#db3d2340");gr.addColorStop(1,"#dc3f1900");
   ctx.fillStyle=gr;ctx.beginPath();
   ctx.moveTo(s-wid,0);ctx.bezierCurveTo(s-wid*.4,h*.3,s-wid*.5+wig*.6,h*.68,s+wig,h);
   ctx.bezierCurveTo(s+wig+wid*.2,h*.75,s+wid*.60+wig*.2,h*.48,s+wid*.65,h*.35);
   ctx.bezierCurveTo(s+wid*1.35,h*.25,s+wid*.67,h*.15,s+wid,0);ctx.closePath();ctx.fill();
   if(p.c>.48){ctx.beginPath();ctx.moveTo(s-wid*.36,0);ctx.quadraticCurveTo(s+wig*.2,h*.2,s+wig*.46,h*.64);ctx.quadraticCurveTo(s+wid*.51,h*.21,s+wid*.32,0);ctx.fillStyle="rgba(255,209,111,"+(.31*amp)+")";ctx.fill();}

 }
 ctx.restore();
}

function drawFire(age,alive){
   const {w,h}=rect,N=Math.ceil((w+h)*2/(16*scale));
   // Franja de brasas y luz cálida bajo el perímetro. Se enciende progresivamente.
   ctx.lineCap="round";ctx.lineJoin="round";
   for(let j=0;j<N;j++){let q=j/N,p=point(q),n=point((j+1)/N),a=activation(q,age)*alive;if(a<=0)continue;
     let wave=.78+.22*Math.sin(age*5+j*.52);
     ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(n.x,n.y);
     ctx.strokeStyle=color("255,97,23",.10*a);ctx.lineWidth=33*scale;ctx.stroke();
     ctx.strokeStyle=color("240,75,13",.20*a);ctx.lineWidth=16*scale;ctx.stroke();
     ctx.strokeStyle=color("255,139,37",.52*a*wave);ctx.lineWidth=6*scale;ctx.stroke();
     ctx.strokeStyle=color("255,202,79",.65*a*wave);ctx.lineWidth=2.2*scale;ctx.stroke();
   }
   // Llama continua, con oscilación de calor y gradientes de intensidad.
   for(let k=0;k<4;k++)drawWall(k,age,alive);
   for(let q of [0,rect.w/(2*(rect.w+rect.h)),.5,.5+rect.w/(2*(rect.w+rect.h))]){
      let p=point(q),a=activation(q,age)*alive;let g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,18*scale);
      g.addColorStop(0,color("255,179,65",.55*a));g.addColorStop(.35,color("240,86,24",.32*a));g.addColorStop(1,"#ff5e0000");ctx.fillStyle=g;ctx.fillRect(p.x-18*scale,p.y-18*scale,36*scale,36*scale);
   }
   // Chispas pequeñas ascendentes sobre el anillo, sin cubrir el centro.
   for(let i=0;i<93;i++){let p=particles[i+130],q=p.x,pt=point(q),a=activation(q,age)*alive,life=mod(age*(.42+p.a*.48)+p.b,1);if(a<=0)continue;
     let drift=Math.sin(life*4+p.s*13)*(4+p.c*9)*scale, rise=(19+p.y*40)*scale*life;
     let px=pt.x+drift,py=pt.y-rise; if(pt.side===1){px=pt.x+rise*.6;py=pt.y-rise*.4;}else if(pt.side===3){px=pt.x-rise*.6;py=pt.y-rise*.4;}else if(pt.side===2){py=pt.y+rise*.62;}
     // Las chispas de la parte inferior se quedan en el espacio exterior.
     if(pt.side===2)py=Math.max(rect.y+rect.h-34*scale,py);
     let alpha= Math.sin(life*Math.PI)*a*(.48+p.c*.46),r=(.8+p.s*2.0)*scale;
     over.fillStyle=color(p.b>.65?"255,240,150":"255,139,53",alpha);
     over.beginPath();over.ellipse(px,py,r,r*.75,0,0,Math.PI*2);over.fill();
     if(p.c>.84){over.strokeStyle=color("255,180,76",alpha*.65);over.lineWidth=scale;over.beginPath();over.moveTo(px,py);over.lineTo(px-drift*.08,py+5*scale);over.stroke();}
   }
}
function ellipse(c,x,y,rx,ry,fill){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function blade(c,x,y,h,sway,color,lean){c.beginPath();c.moveTo(x-h*.12,y);c.quadraticCurveTo(x+lean*.32,y-h*.62,x+lean+sway,y-h);c.quadraticCurveTo(x+lean*.6+h*.10,y-h*.33,x+h*.15,y);c.closePath();c.fillStyle=color;c.fill();}
function leaf(c,x,y,len,rot,alpha){c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=alpha;c.beginPath();c.moveTo(-len*.5,0);c.quadraticCurveTo(-len*.06,-len*.44,len*.55,0);c.quadraticCurveTo(-len*.06,len*.40,-len*.5,0);c.fillStyle="#a5da64";c.fill();c.strokeStyle="#528739";c.lineWidth=.7*scale;c.beginPath();c.moveTo(-len*.35,0);c.lineTo(len*.35,0);c.stroke();c.restore();}
function blossom(x,y,r,alpha){ctx.save();ctx.globalAlpha=alpha;for(let i=0;i<5;i++){let a=i*6.283/5;ellipse(ctx,x+Math.cos(a)*r*.7,y+Math.sin(a)*r*.63,r*.56,r*.48,"#f1e7a7");}ellipse(ctx,x,y,r*.44,r*.38,"#eab65b");ctx.restore();}
function drawField(a,age,alive){
 if(age<0||alive<=0)return;const g=ease(age/1.05),{x,y,w,h,cx,cy}=a;
 // La hierba nace desde la casilla central y se extiende hasta las nueve casillas.
 ctx.save();ctx.beginPath();ctx.roundRect(x-1,y-1,w+2,h+2,9*scale);ctx.clip();
 ctx.globalAlpha=alive;let grd=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.75);
 grd.addColorStop(0,"#a8cd4caa");grd.addColorStop(.53,"#549a45d4");grd.addColorStop(1,"#285c3acc");
 ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,w*.86*g),Math.max(.1,h*.86*g),0,0,6.283);ctx.clip();ctx.fillStyle=grd;ctx.fillRect(x,y,w,h);
 // Textura de musgo intercalada con zonas de hierba: no usar un rectángulo neón.
 for(let i=0;i<120;i++){let p=flora[i],px=x+p.x*w,py=y+p.y*h,rs=(4+p.s*13)*scale;ellipse(ctx,px,py,rs,rs*.44,p.b>.5?"#c3d76b20":"#193e322f");}
 // Ondas de crecimiento de color verde cálido.
 if(age<1.6){let q=ease(age/1.6);ctx.strokeStyle="rgba(210,241,140,"+(.67*(1-q))+")";ctx.lineWidth=3*scale;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,w*.82*q),Math.max(.1,h*.82*q),0,0,6.283);ctx.stroke();}
 ctx.restore();
 // Brotes individuales, más densos en esquinas y bordes, con vaivén sincronizado.
 for(let i=0;i<220;i++){let p=flora[i],px=x+p.x*w,py=y+p.y*h;let dist=Math.hypot((px-cx)/w,(py-cy)/h);let grow=ease((age-dist*.95-p.b*.16)/.43);if(grow<=0)continue;let edge=Math.min(p.x,1-p.x,p.y,1-p.y);let f=(edge<.13?1.18:.82);let bh=(6+p.s*11)*scale*grow*f;let sway=Math.sin(age*3.1+px*.028+py*.012)*bh*.20;
 ellipse(ctx,px,py+1*scale,bh*.6,bh*.19,"#174d3b44");
 blade(ctx,px-2*scale,py,bh*.85,sway*.6,["#357b48","#79b95a","#579a48"][i%3],-bh*.44);
 blade(ctx,px,py,bh,sway,["#82bc62","#b4d77d","#549a51"][i%3],bh*.02);
 blade(ctx,px+2*scale,py,bh*.76,sway,["#497f44","#91b956","#6cae4c"][i%3],bh*.49);
 if(i%19===0&&edge<.23&&grow>.8){let fl=bh*.7;blade(ctx,px+bh*.35,py,fl,sway,"#6ea244",0);blossom(px+bh*.35+sway,py-fl,2.7*scale,smooth((grow-.8)*5));}
 }
 // Borde fino de hierba viva, sin halos.
 if(g>.95){ctx.strokeStyle="rgba(199,226,137,"+(.75*alive)+")";ctx.lineWidth=1.5*scale;ctx.beginPath();ctx.roundRect(x+.8,y+.8,w-1.6,h-1.6,8*scale);ctx.stroke();}
 ctx.restore();
 // Semillas y hojas suaves, confinadas a la zona.
 over.save();over.beginPath();over.roundRect(x,y,w,h,7*scale);over.clip();
 for(let i=0;i<22;i++){let p=flora[i+125],q=mod(age*(.20+p.b*.09)+p.a,1);let px=x+p.x*w+Math.sin(q*5+p.b*6)*12*scale,py=y+p.y*h-q*24*scale;let al=Math.sin(q*Math.PI)*alive*g*.70;
 if(i%4===0)leaf(over,px,py,(5+p.s*5)*scale,q*4,al);else ellipse(over,px,py,(1.2+p.s*1.5)*scale,(1.2+p.s*1.5)*scale,"rgba(230,246,163,"+al+")");
 }
 over.restore();
}
function droplet(c,x,y,r,angle,alpha){c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;c.beginPath();c.moveTo(0,-r*1.25);c.quadraticCurveTo(r*.9,-r*.10,r*.74,r*.55);c.quadraticCurveTo(0,r*1.1,-r*.76,r*.55);c.quadraticCurveTo(-r*.9,-r*.12,0,-r*1.25);c.fillStyle="#a9eaff";c.fill();ellipse(c,-r*.2,-r*.1,r*.19,r*.36,"#efffff");c.restore();}
const olaAprobada=(()=>{
const W=1000,H=560,TAU=Math.PI*2;
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
let ctx,level;
let seed=36512;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const specks=Array.from({length:105},()=>({y:rnd()*H,x:rnd(),size:rnd(),v:rnd(),a:rnd(),b:rnd()}));
const splash=Array.from({length:116},()=>({y:rnd()*H,v:rnd(),height:rnd(),size:rnd(),delay:rnd(),drift:rnd(),rot:rnd()}));
function c(r,g,b,a){return 'rgba('+r+','+g+','+b+','+clamp(a)+')'}
function line(points,color,width){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function ellipse(x,y,rx,ry,col,angle=0){if(rx<=0||ry<=0)return;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);ctx.fillStyle=col;ctx.fill()}
function crest(y,t){return 9*Math.sin(y*.022-t*5)+6*Math.sin(y*.067+t*3.4)+3*Math.sin(y*.113-t*8)+8*Math.cos(y*.010+t*2)}
function frontAt(x,y,t){return x+crest(y,t)}
function rearAt(x,y,t,len){return x-len+22*Math.sin(y*.019+t*3)+9*Math.sin(y*.052-t*4)}
function outline(x,t,len){ctx.beginPath();ctx.moveTo(frontAt(x,0,t),0);for(let y=5;y<=H;y+=5)ctx.lineTo(frontAt(x,y,t),y);ctx.lineTo(rearAt(x,H,t,len),H);for(let y=H-5;y>=0;y-=5)ctx.lineTo(rearAt(x,y,t,len),y);ctx.closePath()}
function mesh(x,t,len,alpha){
 // Reflejos amplios y dispersos: curvas suaves en lugar de una malla de líneas.
 const sx=139,sy=102;
 const mini=Math.floor((x-len-x*.74)/sx)-1,maxi=Math.ceil((x-x*.74)/sx)+1;
 for(let j=-1;j<7;j++)for(let i=mini;i<=maxi;i++){
  const cx=i*sx+((j%2+2)%2)*sx*.48+x*.74+14*Math.sin(i*2.7+j*1.3+t*4);
  const cy=j*sy+15*Math.sin(i*1.7-j*2.1+t*3.4);
  const wobble=8*Math.sin(t*3+i*1.4+j*.7),strength=(.36+.32*Math.sin(i*2.1+j*1.6+t*3)**2)*alpha;
  const g=ctx.createLinearGradient(cx-55,cy,cx+55,cy);
  g.addColorStop(0,c(178,247,255,0));g.addColorStop(.45,c(195,252,255,.48*strength));g.addColorStop(1,c(178,247,255,0));
  ctx.beginPath();ctx.moveTo(cx-55,cy+18);ctx.bezierCurveTo(cx-28,cy-35+wobble,cx+16,cy-36,cx+55,cy+13+wobble);
  ctx.strokeStyle=g;ctx.lineWidth=4.5;ctx.lineCap='round';ctx.stroke();
  if((i+j)%3===0){ctx.strokeStyle=c(110,221,246,.10*strength);ctx.lineWidth=8;ctx.stroke()}
 }
}
function drawWave(x,t,len,alpha){
 if(alpha<=0)return;ctx.save();ctx.beginPath();ctx.rect(-1,0,W+2,H);ctx.clip();
 outline(x,t,len);let g=ctx.createLinearGradient(x-len-22,0,x+20,0);
 g.addColorStop(0,c(28,110,195,0));g.addColorStop(.21,c(26,144,211,.25*alpha));g.addColorStop(.56,c(15,159,221,.64*alpha));g.addColorStop(.84,c(30,209,235,.73*alpha));g.addColorStop(.96,c(113,244,251,.85*alpha));g.addColorStop(1,c(206,255,252,.86*alpha));ctx.fillStyle=g;ctx.fill();ctx.save();ctx.clip();
 mesh(x,t,len,alpha);
 // El agua mantiene reflejos que fluyen hacia la cresta.
 for(const p of specks.filter((_,i)=>i%3===0)){let vy=p.y+9*Math.sin(t*4+p.x*11);let depth=((p.x+t*(.4+p.v*.4))%1)*len;let px=x-depth,amount=(1-depth/len)*alpha;
  ellipse(px,vy,4+p.size*14,1+p.a*2.5,c(201,254,255,amount*.17),.14*Math.sin(p.b*10));
 }
 // Solo una franja suave se difunde por detrás de la cresta.
 ctx.beginPath();for(let y=0;y<=H;y+=5){const px=frontAt(x,y,t)-21-7*Math.sin(y*.041-t*5);if(!y)ctx.moveTo(px,y);else ctx.lineTo(px,y)}
 ctx.strokeStyle=c(190,251,255,.14*alpha);ctx.lineWidth=12;ctx.stroke();
 ctx.restore();
 // Cresta precisa, ondulada y segmentada en espuma blanca, con una segunda banda turquesa.
 const pts=[];for(let y=0;y<=H;y+=4)pts.push([frontAt(x,y,t),y]);
 line(pts,c(39,194,228,.27*alpha),20);
 line(pts.map(([xx,y])=>[xx-3,y]),c(118,245,249,.52*alpha),10);
 line(pts.map(([xx,y])=>[xx-1,y]),c(236,255,253,.72*alpha),3.3);
 for(let i=0;i<specks.length;i+=3){const p=specks[i],yy=p.y;let a=.35+.55*Math.sin(t*10+p.a*22)**2;const px=frontAt(x,yy,t)-p.x*18;ellipse(px,yy,2+p.size*6,1+p.v*3,c(232,255,252,a*alpha*.70),.2)}
 ctx.restore()
}
let fishAtlas=null;
const fishFrames={w:76,h:133,cols:7,times:[30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],total:1.26};
const fishGroundHold=1;
function frameAt(frames,t){let ms=Math.min(Math.max(0,t),frames.total-.001)*1000,index=0;while(index<frames.times.length-1&&ms>=frames.times[index]){ms-=frames.times[index];index++}return index}
function drawFish(age){
 const t=age-.035;
 if(t<0||t>=fishFrames.total+fishGroundHold||!fishAtlas || !fishAtlas.complete||!fishAtlas.naturalWidth)return;
 const q=clamp(t/fishFrames.total),a=ease(t/.08)*(1-ease((t-(fishFrames.total+fishGroundHold-.18))/.18));
 const x=W-9+30*ease(q),y=H*.49+3*Math.sin(q*Math.PI),scale=1.19;
 const {w,h,cols}=fishFrames;
 const groundAge=Math.max(0,t-fishFrames.total);
 // El último fotograma (41) y el primero (0) son prácticamente idénticos.
 // Los fotogramas 0–12 se mantienen a ras de suelo: repetirlos sin otro salto.
 const grounded=[0,1,2,3,4,5,6,7,8,9,10,11,12];
 const index=t<fishFrames.total?frameAt(fishFrames,t):grounded[Math.floor(groundAge/.040)%grounded.length];
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x-15*scale,y);
 ctx.globalAlpha*=a;
 ctx.drawImage(fishAtlas,(index%cols)*w,Math.floor(index/cols)*h,w,h,-w*scale/2,-h*scale,w*scale,h*scale);
 ctx.restore();
 if(q>.80&&t<fishFrames.total){const z=(q-.8)/.2;ctx.beginPath();ctx.ellipse(x,y,5+18*z,2+5*z,0,0,TAU);ctx.strokeStyle=c(169,240,255,.62*Math.sin(z*Math.PI));ctx.lineWidth=1.8;ctx.stroke()}
}
function drawBreak(t){
 // El borde de la primera ola se deshace en una lluvia de gotas sueltas.
 // Sin lenguas de espuma largas ni una segunda pared de agua.
 const life=clamp(t/.78),energy=level===6?1.12:1;
 if(life>=1)return;
 // Una hilera de espuma fina, breve, justo donde rompe la cresta.
 const baseAlpha=(1-ease(t/.29))*.60;
 if(baseAlpha>0){
   for(let j=0;j<specks.length;j++){const p=specks[j];const y=p.y;const x=W-5+11*Math.sin(y*.08+t*9);const r=(2.0+p.size*5.2)*(1+life*.45);
      ellipse(x,y,r*1.35,r*.55,c(205,251,255,baseAlpha*(.45+p.a*.55)),.15);
   }
 }
 // Gotas relativamente grandes, visibles, mezcladas con microgotas.
 // Cada gota nace en la cresta y hace una trayectoria con gravedad propia.
 for(let i=0;i<splash.length;i++){
   const p=splash[i],delay=p.delay*.15,d=.46+p.v*.19,u=(t-delay)/d;
   if(u<=0||u>=1)continue;
   const a=ease(u/.11)*(1-ease((u-.56)/.44));
   const forward=(p.v>.19?1:-.39);
   const vx=(28+p.v*88)*forward*energy;
   const lift=13+p.height*51;
   const px=W-2+vx*u;
   const py=p.y-4*lift*u*(1-u)+(p.drift-.5)*53*u;
   const radius=(1.65+p.size*p.size*4.4)*(level===6?1.07:1)*(1-.18*u);
   const vy=-4*lift*(1-2*u)+(p.drift-.5)*53;
   const angle=Math.atan2(vy,vx);
   const stretch=1.1+.75*Math.max(0,1-u);
   ctx.save();ctx.translate(px,py);ctx.rotate(angle);
   // Silueta de gota: punta hacia atrás y cabeza redondeada.
   ctx.beginPath();ctx.moveTo(-radius*stretch*1.55,0);
   ctx.bezierCurveTo(-radius*.4,-radius*.82,radius*.45,-radius*.96,radius*stretch*.82,-radius*.43);
   ctx.bezierCurveTo(radius*stretch*1.24,-radius*.12,radius*stretch*1.19,radius*.45,radius*.56,radius*.73);
   ctx.bezierCurveTo(-radius*.19,radius*.92,-radius*.80,radius*.35,-radius*stretch*1.55,0);ctx.closePath();
   ctx.fillStyle=c(47,186,233,.92*a);ctx.fill();
   ctx.strokeStyle=c(153,238,251,.76*a);ctx.lineWidth=.85;ctx.stroke();
   ellipse(radius*.40,-radius*.27,radius*.43,radius*.22,c(243,255,255,.92*a),.10);
   ctx.restore();
   if(i%3===0){const sx=px-vx*.065,sy=py-2.5-p.size*5;ellipse(sx,sy,radius*.32,radius*.25,c(192,249,255,.79*a));}
   // Al caer, algunas gotas dejan una diminuta onda circular en el suelo.
   if(u>.70&&p.size>.65){const b=(u-.70)/.30;
      ctx.beginPath();ctx.ellipse(px,p.y+(p.drift-.5)*53*u,1+b*7,1+b*2.9,0,0,TAU);ctx.strokeStyle=c(138,222,247,.35*(1-b));ctx.lineWidth=1;ctx.stroke();
   }
 }
}

 return function (ctxReal,area,dir,nivel,t,alive){
   ctx=ctxReal;level=nivel;
   if(!fishAtlas&&typeof Image!=='undefined'){fishAtlas=new Image();fishAtlas.src='assets/sprites/pokemon/efectos/magikarp-ola-frames.png';}
   const travel=1.30,breaking=.80,len=300+(level===6?35:0);
   ctx.save();
   try{
    ctx.translate(dir>0?area.x:area.x+area.w,area.y);ctx.scale(dir*area.w/W,area.h/H);ctx.globalAlpha=alive;
    if(t<travel){const q=clamp(t/travel);drawWave(-30+(W+30)*q,t,len,ease(q/.10));}
    else {const b=t-travel;if(b<breaking){drawWave(W+Math.min(100,b*170),t,len*(1-.88*ease(b/.35)),(1-ease(b/.33))*.9);drawBreak(b);}drawFish(b);}
   } finally {ctx.restore();}
 };
})();
function impact(u,age,boost){
 let b=u,pos=(b.x-rect.x)/rect.w;if(side)pos=1-pos;
 // Momento de llegada de la cresta para el efecto de salpicadura solamente.
 let hit=clamp((pos+.12)/1.28)*1.26,dt=age-hit;
 if(dt<0||dt>.58)return;let r=clamp(dt/.58),a=(1-r)*ease(dt/.08);over.save();
 over.strokeStyle=col("180,243,251",a*.9);over.lineWidth=2.2*scale;over.beginPath();over.ellipse(b.x,b.y+b.h*.25,b.w*(.14+r*.37),b.h*(.05+r*.14),0,0,6.283);over.stroke();
 for(let i=0;i<10;i++){let p=particles[i+100],ang=p.a*6.28,rad=(7+20*r)*scale*boost,px=b.x+Math.cos(ang)*rad,py=b.y+Math.sin(ang)*rad*.65-(r-r*r)*35*scale;droplet(over,px,py,(2+p.s*3.6)*scale,ang,a*(.65+p.b*.35));}
 over.restore();
}
function cleanse(u,age){let b=u,pos=(b.x-rect.x)/rect.w;if(side)pos=1-pos;let hit=clamp((pos+.12)/1.28)*1.26,dt=age-hit;if(dt<0||dt>.7)return;
 let r=clamp(dt/.7),a=Math.sin(r*Math.PI);over.strokeStyle=col("209,255,242",a*.92);over.lineWidth=2*scale;over.beginPath();over.ellipse(b.x,b.y+b.h*.24,b.w*(.22+r*.30),b.h*.13,0,0,6.283);over.stroke();for(let i=0;i<5;i++){let p=particles[180+i];ellipse(over,b.x+(p.x-.5)*b.w*.7,b.y+b.h*.15-r*b.h*.45,2*scale,2*scale,col("228,255,229",a));}
}
function line(x,y,x2,y2,c,w){over.strokeStyle=c;over.lineWidth=w;over.beginPath();over.moveTo(x,y);over.lineTo(x2,y2);over.stroke();}
function flake(x,y,r,angle,alpha){over.save();over.translate(x,y);over.rotate(angle);over.strokeStyle="rgba(232,250,255,"+alpha+")";over.lineWidth=Math.max(.55,r*.13);over.lineCap="round";for(let i=0;i<6;i++){over.rotate(Math.PI/3);over.beginPath();over.moveTo(0,0);over.lineTo(0,-r);over.moveTo(0,-r*.54);over.lineTo(r*.29,-r*.81);over.moveTo(0,-r*.54);over.lineTo(-r*.29,-r*.81);over.stroke();}over.restore();}
function shard(x,y,r,rot,a){over.save();over.translate(x,y);over.rotate(rot);over.fillStyle="rgba(184,237,255,"+a+")";over.strokeStyle="rgba(240,253,255,"+a+")";over.lineWidth=.8*scale;over.beginPath();over.moveTo(0,-r);over.lineTo(r*.36,-r*.14);over.lineTo(r*.22,r*.65);over.lineTo(-r*.35,r*.31);over.closePath();over.fill();over.stroke();over.restore();}
function iceEllipse(x,y,rx,ry,c,l){over.beginPath();over.ellipse(x,y,rx,ry,0,0,Math.PI*2);over.strokeStyle=c;over.lineWidth=l;over.stroke();}

function drawIce(effect,now,alive){
 const imp=effect.attack===null?-100:(now-effect.attack)/1000,dir=visualSide(effect.lado)?-1:1;
 const width=rect.w,height=rect.h;
 // Viento continuo: estelas de tres profundidades con una misma dirección.
 const intensity=1.45, wind=clamp(imp/.42)*alive;
 if(wind>0){
   over.save();over.beginPath();over.rect(rect.x,rect.y,width,height);over.clip();
   const strength=wind*(.94+.06*Math.sin(imp*3.1)),speed=.60+.37*intensity;
   // Filamentos largos, curvados y alternados: sin paredes blancas.
   for(let j=0;j<(movil?18:30);j++){
     const p=iceParticles[j+20], q=mod(imp*speed*(.70+p.v*.60)+j/(movil?18:30),1);
     const x=rect.x+(dir>0?(-.20+q*1.75):(1.20-q*1.75))*width;
     const y=rect.y+(.025+p.y*.95)*height+Math.sin(imp*2+j)*height*.015;
     const len=width*(.19+p.s*.30), bend=height*(.009+p.a*.025);
     over.save();over.translate(x,y);over.scale(dir,1);
     const grad=over.createLinearGradient(-len,0,len*.14,0);
     grad.addColorStop(0,"#c0f1ff00");grad.addColorStop(.28,"rgba(177,235,255,"+(.05*strength)+")");grad.addColorStop(.74,"rgba(211,246,255,"+(.34*strength*intensity)+")");grad.addColorStop(.90,"rgba(237,253,255,"+(.55*strength*intensity)+")");grad.addColorStop(1,"#eaffff00");
     over.strokeStyle=grad;over.lineCap="round";
     over.beginPath();over.moveTo(-len,bend*.35);over.bezierCurveTo(-len*.60,-bend,-len*.22,bend*.65,len*.14,-bend*.5);over.lineWidth=(1.4+p.s*2.7)*scale;over.stroke();
     if(j%3===0){over.globalAlpha=.22;over.lineWidth=(7+p.s*9)*scale;over.stroke();}
     over.restore();
   }
   for(let i=0;i<Math.round((movil?120:220)*intensity);i++){
     const p=iceParticles[i],q=mod(p.x+imp*speed*(.66+p.v*.85),1.25)/1.25;
     const x=rect.x+(dir>0?(-.13+q*1.26):(1.13-q*1.26))*width;
     const y=rect.y+mod(p.y+Math.sin(q*7+p.a*6)*.021+imp*(.004+p.s*.007),1)*height;
     const alpha=strength*(.22+p.a*.55);
     if(p.s>.94)flake(x,y,(2+p.s*3)*scale,imp*2.1+p.a*6,alpha*.8);
     else if(p.s>.86)shard(x,y,(2+p.s*3)*scale,dir*1.2+imp*2.1,alpha*.65);
     else if(p.s>.22){
       const length=(13+p.v*45)*scale*intensity;
       line(x-dir*length,y+length*.065,x,y,"rgba(224,248,255,"+alpha*.83+")",Math.max(.7,(.7+p.s*1.1)*scale));
     }else{
       over.fillStyle="rgba(239,252,255,"+alpha*.75+")";over.beginPath();over.ellipse(x,y,(1.6+p.v*2.7)*scale,(.65+p.s)*scale,-dir*.06,0,Math.PI*2);over.fill();
     }
   }
   // Copos reconocibles de seis brazos, arrastrados por el mismo flujo.
   // Los lejanos son pequeños y discretos; los cercanos tienen ramas definidas.
   for(let i=0;i<Math.round((movil?45:76)*intensity);i++){
     const p=snowflakes[i], depth=p.s, velocity=speed*(.49+p.v*.60);
     const q=mod(p.x+imp*velocity,1.30)/1.30;
     const x=rect.x+(dir>0?(-.15+q*1.30):(1.15-q*1.30))*width;
     const y=rect.y+mod(p.y+imp*(.018+depth*.020)+Math.sin(q*7+p.a*6.28)*.016,1)*height;
     const radius=(3.1+depth*5.7)*scale;
     const alpha=strength*(.34+depth*.40)*( .86+.14*Math.sin(imp*4+p.p*6.28));
     const rot=p.a*6.28+dir*imp*(.35+p.v*.70);
     flake(x,y,radius,rot,alpha);
   }
   over.restore();
 }
}

function visualSide(lado){return geo?.enemyLeft?(lado==='enemy'?0:1):(lado==='enemy'?1:0);}
function cellAt(row,col){return cells[row*8+col]||null;}
function unitPosition(u){return u?cellAt(u._filaGlobal,u._colGlobal):null;}
function createCanvas(cls,z){
 const c=document.createElement('canvas');c.className='vfx-sinergias '+cls;c.setAttribute('aria-hidden','true');
 c.style.cssText='position:absolute;inset:-48px;width:calc(100% + 96px);height:calc(100% + 96px);pointer-events:none;z-index:'+z;
 arena.appendChild(c);return c;
}
function ensureCanvas(){
 const current=document.querySelector('#juegoContainer .arena-row');if(!current)return false;
 if(current!==arena||!canvas?.isConnected||!fx?.isConnected){
   canvas?.remove();fx?.remove();arena=current;
   canvas=createCanvas('vfx-sinergias-suelo',-1);fx=createCanvas('vfx-sinergias-aire',12);ctx=canvas.getContext('2d');over=fx.getContext('2d');geo=null;
 }
 return !!(ctx&&over);
}
function geometry(now){
 if(geo&&now-lastGeo<120)return true;lastGeo=now;
 const cr=canvas.getBoundingClientRect(),pg=document.getElementById('playerBoard'),eg=document.getElementById('enemigoBoard');
 if(!pg||!eg||cr.width<30||cr.height<30)return false;
 width=cr.width;height=cr.height;movil=window.innerWidth<900;
 const dpr=Math.min(window.devicePixelRatio||1,movil?1.35:1.75),cw=Math.round(width*dpr),ch=Math.round(height*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;fx.width=cw;fx.height=ch;}
 ctx.setTransform(dpr,0,0,dpr,0,0);over.setTransform(dpr,0,0,dpr,0,0);
 cells=[];
 for(let row=0;row<5;row++)for(let col=0;col<8;col++){
   let grid=col<4?pg:eg,el=grid.children[row*4+col%4];
   if(!el){cells.push(null);continue;}
   const b=el.getBoundingClientRect();cells.push({x:b.left-cr.left+b.width/2,y:b.top-cr.top+b.height/2,w:b.width,h:b.height});
 }
 const valid=cells.filter(b=>b&&b.w>2&&b.h>2);if(valid.length<40)return false;
 const x=Math.min(...valid.map(b=>b.x-b.w/2)),y=Math.min(...valid.map(b=>b.y-b.h/2)),right=Math.max(...valid.map(b=>b.x+b.w/2)),bottom=Math.max(...valid.map(b=>b.y+b.h/2));
 scale=Math.max(.24,Math.min(1.6,(right-x)/825));geo={board:{x,y,w:right-x,h:bottom-y,r:12*scale},enemyLeft:pg.getBoundingClientRect().left>eg.getBoundingClientRect().left};return true;
}
function fieldAreas(){
 return Object.values(window._campoHierbaCentros||{}).map(c=>{
 if(!c||!Number.isInteger(c.fila)||!Number.isInteger(c.col))return null;
 let list=[];for(let row=Math.max(0,c.fila-1);row<=Math.min(4,c.fila+1);row++)for(let col=Math.max(0,c.col-1);col<=Math.min(7,c.col+1);col++){let b=cellAt(row,col);if(b)list.push(b);}
 if(!list.length)return null;
 let x=Math.min(...list.map(b=>b.x-b.w/2)),y=Math.min(...list.map(b=>b.y-b.h/2)),right=Math.max(...list.map(b=>b.x+b.w/2)),bottom=Math.max(...list.map(b=>b.y+b.h/2));return {x,y,w:right-x,h:bottom-y,cx:(x+right)/2,cy:(y+bottom)/2};
 }).filter(Boolean);
}
function paint(now){
 frameId=0;if(!running)return;
 if(now-lastPaint<(movil?40:32)){frameId=requestAnimationFrame(paint);return;}lastPaint=now;
 try {
 if(ending&&now-ending>=400){stop();return;}
 actualizarAudio(now);
 waves=waves.filter(w=>now-w.start<3650);
 if(now-labelsAt>=90&&!ending){labelsAt=now;window.EstadosNombreCombate?.actualizar();}
 if(!canvas&&!fireSides.length&&!iceEffects.length&&!waves.length&&!heals.length&&!Object.keys(window._campoHierbaCentros||{}).length){frameId=requestAnimationFrame(paint);return;}
 if(!ensureCanvas()||!geometry(now)){frameId=requestAnimationFrame(paint);return;}
 ctx.clearRect(0,0,width,height);over.clearRect(0,0,width,height);
 const alive=ending?1-clamp((now-ending)/400):1,age=(now-started)/1000;
 if(!document.body.classList.contains('sin-particulas')){
 rect=geo.board;if(!ending)areas=fieldAreas();for(const a of areas)drawField(a,age,alive);
 if(fireSides.length){side=fireSides.length>1?2:visualSide(fireSides[0]);rect={x:geo.board.x-12*scale,y:geo.board.y-9*scale,w:geo.board.w+24*scale,h:geo.board.h+19*scale,r:12*scale};drawFire(age,alive);}
 rect=geo.board;for(const e of iceEffects)drawIce(e,now,alive);
 for(const w of waves){side=visualSide(w.lado);level=w.nivel;const a=(now-w.start)/1000;olaAprobada(over,rect,side?-1:1,level,a,alive);for(const u of w.enemigos){const p=unitPosition(u);if(p)impact(p,a,level>=6?1.18:1);}if(level>=6)for(const u of w.aliados){const p=unitPosition(u);if(p)cleanse(p,a);}}
 heals=heals.filter(h=>now-h.start<700);for(const h of heals){const p=unitPosition(h.u);if(!p)continue;const q=clamp((now-h.start)/700),a=(1-q)*alive;over.strokeStyle=col("217,249,159",a*.9);over.lineWidth=1.6*scale;over.beginPath();over.ellipse(p.x,p.y+p.h*.30,p.w*(.20+q*.27),p.h*(.05+q*.07),0,0,6.283);over.stroke();}
 }
 }catch(e){if(!window._avisoVfxSinergias){window._avisoVfxSinergias=true;console.warn('VFX sinergias:',e);}}
 if(running)frameId=requestAnimationFrame(paint);
}
function stop(){for(const s of [...sonidos])detenerSonido(s);vientoIntentado=false;running=false;ending=0;if(frameId)cancelAnimationFrame(frameId);frameId=0;canvas?.remove();fx?.remove();canvas=fx=arena=geo=null;fireSides=[];iceEffects=[];waves=[];heals=[];areas=[];cells=[];lastGeo=lastPaint=labelsAt=0;}
function start(){stop();if(typeof requestAnimationFrame!=='function')return;running=true;started=performance.now();frameId=requestAnimationFrame(paint);}
function ensureRunning(){if(!running&&typeof combatiendo!=='undefined'&&!combatiendo)return false;if(!running)start();return running&&!ending;}
window.VFXSinergias={
 iniciar:start,limpiar:stop,terminar(){if(running&&!ending)ending=performance.now();},
 fuego(lado){if(!ensureRunning())return;if(!fireSides.includes(lado))fireSides.push(lado);},
 hielo(lado='player',ataque=false){if(!ensureRunning())return;let e=iceEffects.find(e=>e.lado===lado);if(!e){e={lado,start:performance.now(),attack:null};iceEffects.push(e);}if(ataque&&e.attack===null)e.attack=performance.now();},
 quitarHielo(){iceEffects=[];detenerSonido(viento);vientoIntentado=false;},
 agua(lado,nivel,aliados,enemigos){if(!ensureRunning())return;waves.push({lado,nivel,aliados:aliados||[],enemigos:enemigos||[],start:performance.now(),grito:false});sonar('sinergia-surf',.50);},
 curacion(u){if(running&&!ending)heals.push({u,start:performance.now()});},
 activo:()=>running
};
})();
