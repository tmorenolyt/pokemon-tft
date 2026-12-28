// Visuales de las cuatro previas aprobadas. Sin cambios de reglas.
(function(){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>1-(1-clamp(v))**3,mod=(n,m)=>((n%m)+m)%m,smooth=v=>{v=clamp(v);return v*v*(3-2*v)},fade=(t,a,b,c,d)=>clamp((t-a)/(b-a))*clamp((d-t)/(d-c));
let ctx,over,width,height,scale=1,movil=false,rect,side=0,level=5;
let canvas,fx,arena,frameId=0,running=false,ending=0,started=0,lastPaint=0,lastGeo=0,geo=null;
let fireSides=[],iceEffects=[],waves=[],heals=[],areas=[],cells=[],labelsAt=0;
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
function curve(y,age,travel){let u=y/rect.h;return Math.sin(u*7.9+age*7.5)*17*scale+Math.sin(u*17.6-age*10.4)*8*scale+Math.sin(u*Math.PI)*37*scale+Math.sin(u*4.2+travel*3.5)*10*scale;}
function drawWave(age){
 if(age<0||age>1.92)return;
 const q=clamp(age/1.26),dir=side?-1:1,boost=level>=6?1.18:1,flow=smooth(age/.18),life=fade(age,0,.12,1.34,1.90);
 const X=rect.x+rect.w*(-.12+q*1.28),Y=rect.y,h=rect.h,depth=rect.w*.28*boost*(.72+.28*flow),x=side?width-X:X;
 // Se dibuja en sistema local: el mismo frente se puede reflejar hacia el lado rival.
 ctx.save();ctx.translate(x,Y);ctx.scale(dir,1);
 let grad=ctx.createLinearGradient(-depth,0,26*scale,0);
 grad.addColorStop(0,"#2b8ea500");grad.addColorStop(.21,col("27,121,165",life*.24));grad.addColorStop(.61,col("26,149,192",life*.75));grad.addColorStop(.88,col("72,210,227",life*.83));grad.addColorStop(1,col("176,245,248",life*.76));
 ctx.beginPath();ctx.moveTo(-depth*.20,0);
 for(let i=0;i<=100;i++){let y=h*i/100;ctx.lineTo(curve(y,age,q),y);}
 ctx.quadraticCurveTo(-depth*.1,h+14*scale,-depth*.30,h);
 for(let i=100;i>=0;i--){let y=h*i/100;ctx.lineTo(curve(y,age,q)-depth*(.76+.16*Math.sin(i*.085+age*4)),y);}
 ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 // Corrientes interiores: líneas curvas de distintas profundidades.
 for(let i=0;i<15;i++){let p=particles[i],dy=p.y*h,dx=-depth*(.16+p.x*.72),len=depth*(.22+p.s*.58);let g=ctx.createLinearGradient(dx-len,0,dx+18*scale,0);g.addColorStop(0,"#a4e9f800");g.addColorStop(.6,col("121,225,237",life*.42));g.addColorStop(1,col("220,253,250",life*.6));ctx.beginPath();ctx.moveTo(dx-len,dy+14*scale);ctx.bezierCurveTo(dx-len*.5,dy-22*scale,dx-len*.22,dy+14*scale,dx+16*scale,dy-4*scale);ctx.lineWidth=(1.2+p.s*3.6)*scale;ctx.strokeStyle=g;ctx.lineCap="round";ctx.stroke();}
 // Superficie del oleaje: vetas anchas de azul profundo bajo la espuma.
 for(let i=0;i<5;i++){let p=particles[i+45],d=-depth*(.18+i*.105);ctx.beginPath();
 for(let j=0;j<=60;j++){let y=h*j/60,x=curve(y,age,q)+d+Math.sin(y/(22*scale)+age*7+i)*9*scale;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 ctx.strokeStyle=col(i%2?"101,222,230":"13,105,159",life*.16);ctx.lineWidth=(8+p.s*18)*scale;ctx.stroke();}
 ctx.restore();
 // Cresta móvil translúcida por encima de las cartas, con borde irregular de espuma.
 over.save();over.translate(x,Y);over.scale(dir,1);
 let front=over.createLinearGradient(-depth*.23,0,25*scale,0);
 front.addColorStop(0,"#72d5e400");front.addColorStop(.47,col("65,193,221",life*.29));front.addColorStop(.82,col("172,245,249",life*.64));front.addColorStop(1,col("229,254,255",life*.43));
 over.beginPath();for(let i=0;i<=100;i++){let y=h*i/100,px=curve(y,age,q);i?over.lineTo(px+9*scale,y):over.moveTo(px+9*scale,y);}
 for(let i=100;i>=0;i--){let y=h*i/100;over.lineTo(curve(y,age,q)-depth*.27,y);}
 over.closePath();over.fillStyle=front;over.fill();
 // Irregularidad de espuma: crestas curvas conectadas, no un borde de luz rígido.
 over.lineCap="round";over.lineJoin="round";
 over.beginPath();for(let i=0;i<=110;i++){let y=h*i/110,px=curve(y,age,q)+Math.sin(i*.67-age*22)*3.1*scale;i?over.lineTo(px,y):over.moveTo(px,y);}
 over.strokeStyle=col("123,219,232",life*.75);over.lineWidth=12*scale*boost;over.stroke();over.strokeStyle=col("234,255,255",life*.92);over.lineWidth=3.2*scale*boost;over.stroke();
 // Espuma con masas cortas de formas variables junto a la línea del oleaje.
 for(let i=0;i<43;i++){let p=particles[i+147],yy=(i+.18+p.y*.55)*h/43,px=curve(yy,age,q),swell=(.67+.33*Math.sin(age*12+p.a*6)),r=(4+p.s*10)*scale*boost*swell;
 over.beginPath();over.moveTo(px-r*1.35,yy-r*.55);over.bezierCurveTo(px-r*.55,yy-r*1.15,px+r*.7,yy-r*.8,px+r*.47,yy);over.bezierCurveTo(px+r*.92,yy+r*.62,px-r*.42,yy+r*.99,px-r*1.1,yy+r*.35);over.closePath();over.fillStyle=col("235,255,255",life*(.32+p.b*.48));over.fill();}

 for(let i=0;i<21;i++){let p=particles[i+22],yy=(i+.10+p.y*.75)*h/21,px=curve(yy,age,q),sz=(7+p.s*13)*scale*boost,roll=Math.sin(age*12+p.a*6);
   over.beginPath();over.moveTo(px-sz*1.65,yy+sz*.45);over.bezierCurveTo(px-sz*.7,yy-sz*.87,px+sz*.55,yy-sz*.75,px+sz*.43,yy+sz*.12);over.bezierCurveTo(px+sz*.28,yy+sz*.67,px-sz*.55,yy+sz*.47,px-sz*.42,yy+roll*sz*.25);
   over.lineWidth=(2.0+p.s*1.5)*scale;over.strokeStyle=col("228,255,255",life*(.32+p.s*.43));over.stroke();
 }
 // Rocío y burbujas desprendidos del frente.
 for(let i=0;i<100;i++){let p=particles[i+62],u=mod(age*(1.9+p.a*.8)+p.b,1),y=p.y*h+Math.sin(u*5+p.s*8)*14*scale,dx=curve(clamp(y,0,h),age,q)+(8+u*(24+p.x*49))*scale;let a=Math.sin(u*Math.PI)*life*(.46+p.c*.48);
   if(p.s>.63)droplet(over,dx,y,(1.8+p.s*4)*scale,1.1+u*.8,a);else ellipse(over,dx,y,(.9+p.s*2.1)*scale,(.9+p.s*1.5)*scale,col("235,255,255",a));
 }
 over.restore();
}
function drawWake(age){
 if(age<0||age>2.65)return;
 let q=clamp(age/1.26),dir=side?-1:1,len=rect.w*clamp(q*1.32-.12),a=fade(age,0,.24,1.45,2.65);
 let x=dir>0?rect.x:rect.x+rect.w;ctx.save();ctx.translate(x,rect.y);ctx.scale(dir,1);
 ctx.beginPath();ctx.rect(0,0,Math.max(1,len),rect.h);ctx.clip();
 let g=ctx.createLinearGradient(0,0,Math.max(1,len),0);g.addColorStop(0,col("62,163,193",.04*a));g.addColorStop(.7,col("54,160,197",.24*a));g.addColorStop(1,col("104,219,231",.38*a));ctx.fillStyle=g;ctx.fillRect(0,0,len,rect.h);
 for(let i=0;i<42;i++){let p=particles[i],x=p.x*rect.w,y=p.y*rect.h,rx=(8+p.s*24)*scale;
  if(x>len)continue;ctx.beginPath();ctx.ellipse(x+Math.sin(age*3+p.a*6)*4*scale,y,rx*(1+age*.10),rx*.24,0,.1,Math.PI*1.34);ctx.strokeStyle=col("205,247,251",a*(.17+p.b*.25));ctx.lineWidth=1.2*scale;ctx.stroke();}
 ctx.restore();
}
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
 if(now-labelsAt>=90&&!ending){labelsAt=now;window.EstadosNombreCombate?.actualizar();}
 if(!canvas&&!fireSides.length&&!iceEffects.length&&!waves.length&&!heals.length&&!Object.keys(window._campoHierbaCentros||{}).length){frameId=requestAnimationFrame(paint);return;}
 if(!ensureCanvas()||!geometry(now)){frameId=requestAnimationFrame(paint);return;}
 ctx.clearRect(0,0,width,height);over.clearRect(0,0,width,height);
 const alive=ending?1-clamp((now-ending)/400):1,age=(now-started)/1000;
 if(!document.body.classList.contains('sin-particulas')){
 rect=geo.board;if(!ending)areas=fieldAreas();for(const a of areas)drawField(a,age,alive);
 if(fireSides.length){side=fireSides.length>1?2:visualSide(fireSides[0]);rect={x:geo.board.x-12*scale,y:geo.board.y-9*scale,w:geo.board.w+24*scale,h:geo.board.h+19*scale,r:12*scale};drawFire(age,alive);}
 rect=geo.board;for(const e of iceEffects)drawIce(e,now,alive);
 waves=waves.filter(w=>now-w.start<2700);
 for(const w of waves){side=visualSide(w.lado);level=w.nivel;const a=(now-w.start)/1000;drawWake(a);drawWave(a);for(const u of w.enemigos){const p=unitPosition(u);if(p)impact(p,a,level>=6?1.18:1);}if(level>=6)for(const u of w.aliados){const p=unitPosition(u);if(p)cleanse(p,a);}}
 heals=heals.filter(h=>now-h.start<700);for(const h of heals){const p=unitPosition(h.u);if(!p)continue;const q=clamp((now-h.start)/700),a=(1-q)*alive;over.strokeStyle=col("217,249,159",a*.9);over.lineWidth=1.6*scale;over.beginPath();over.ellipse(p.x,p.y+p.h*.30,p.w*(.20+q*.27),p.h*(.05+q*.07),0,0,6.283);over.stroke();}
 }
 }catch(e){if(!window._avisoVfxSinergias){window._avisoVfxSinergias=true;console.warn('VFX sinergias:',e);}}
 if(running)frameId=requestAnimationFrame(paint);
}
function stop(){running=false;ending=0;if(frameId)cancelAnimationFrame(frameId);frameId=0;canvas?.remove();fx?.remove();canvas=fx=arena=geo=null;fireSides=[];iceEffects=[];waves=[];heals=[];areas=[];cells=[];lastGeo=lastPaint=labelsAt=0;}
function start(){stop();if(typeof requestAnimationFrame!=='function')return;running=true;started=performance.now();frameId=requestAnimationFrame(paint);}
function ensureRunning(){if(!running&&typeof combatiendo!=='undefined'&&!combatiendo)return false;if(!running)start();return running&&!ending;}
window.VFXSinergias={
 iniciar:start,limpiar:stop,terminar(){if(running&&!ending)ending=performance.now();},
 fuego(lado){if(!ensureRunning())return;if(!fireSides.includes(lado))fireSides.push(lado);},
 hielo(lado='player',ataque=false){if(!ensureRunning())return;let e=iceEffects.find(e=>e.lado===lado);if(!e){e={lado,start:performance.now(),attack:null};iceEffects.push(e);}if(ataque&&e.attack===null)e.attack=performance.now();},
 quitarHielo(){iceEffects=[];},
 agua(lado,nivel,aliados,enemigos){if(!ensureRunning())return;waves.push({lado,nivel,aliados:aliados||[],enemigos:enemigos||[],start:performance.now()});},
 curacion(u){if(running&&!ending)heals.push({u,start:performance.now()});},
 activo:()=>running
};
})();
