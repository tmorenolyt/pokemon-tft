// Efectos procedurales de las previas aprobadas. Solo presentación: el motor conserva daño, selección y estados.
(function(){
'use strict';
const PI=Math.PI,TAU=PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-clamp(t),3),out=ease,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const blue={dark:'#335c74',deep:'#3e8397',mid:'#78c7d7',light:'#d7f5f8',white:'#f2ffff',aqua:'#5dbcbf'};
const rect=el=>el.r;
const earth=['#70594a','#a58a69','#d2ba92','#f2d4a0'];
const renderers={};
let ctx,canvas,raf=0,active=[];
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

renderers['cramorant']=(j,t,a,b,bs,area,friends)=>{const m=j.id,s=Math.max(18,Math.min(a.w,a.h)),dir=Math.sign(b.cx-a.cx)||1;
const k=s/72,origin={x:a.cx+dir*s*.22,y:a.cy-s*.04},dst={x:b.cx,y:b.cy}; 
if(m==='tragamisil')ultimateAura(a,t,k);
else if(m==='tragamisil-proyectil'||m==='tragamisil-rebote'){let q=clamp(t/390);if(t<390)windMissile(origin,dst,q,k*1.15,true,9*k);else hit(b.cx,b.cy,t-390,k,'water');}
else if(m==='vendaval'){charge(origin,t,k,230);if(t>=170&&t<420)windMissile(origin,dst,smooth((t-170)/250),k*.95,false,6*k);if(t>=420){tornado(b.cx,b.y+b.h*.81,t-420,k);hit(b.cx,b.cy,t-420,k,'wind');}}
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
else if(m==='tijera-x'){if(t<5000)shield(a,s,t,.82);for(let i=0;i<3;i++){const age=t-i*250;if(age>=0&&age<240){let p=age/240;slash(b.cx,b.cy,s*.77*size,p,dir,i%2?.69:-.69);slash(b.cx,b.cy,s*.77*size,(age-35)/205,dir,i%2?-.69:.69);flash(b.cx,b.cy,s*.55,(age-25)/190,'#e4f5c2');motion(j,dir*Math.sin(PI*p)*s*.16,0);}}}
else {shield(a,s,t,.85,true);const p=clamp(t/1050),fade=1-smooth((t-850)/350),radius=s*(.24+.32*ease(p))*size;if(t<1200){for(let i=0;i<3;i++){const q=(t-i*110)/700;if(q>0&&q<1)ring(a.cx,foot,s*(.21+ease(q)*.8)*size,(1-q)*.67,'#e8c78b',s*.027*(1-q));}for(let i=0;i<10;i++){let ang=i*TAU/10+t*.009,z=Math.sin(ang);rock(a.cx+Math.cos(ang)*radius,foot-s*.23+z*radius*.68,s*(.10+noise(i+7)*.07)*size*(1+z*.10),ang+.5,fade*(z>0?1:.64));}dust(a.cx,foot,s*.83,t/1100,12,true);}bs.forEach((r,i)=>{const age=t-i*100;flash(r.cx,r.cy,s*.73,(age-160)/340);dust(r.cx,r.cy,s*.75,(age-160)/360,6);});}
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
if(m==='bola-voltio'){const grow=smooth(t/320);if(t<320){bodyCharge(a,s,t,grow,dir);orb(origin.x,origin.y,s*(.045+.135*grow),t,Math.min(1,grow+.20));}else if(t<770){const p=clamp((t-320)/450),x=mix(origin.x,dest.x,ease(p)),y=mix(origin.y,dest.y,p)-Math.sin(PI*p)*s*.11;electricWind(x,y,s,t,dir,.85);orb(x,y,s*.19,t,1);}sparks(dest.x,dest.y,s,(t-770)/620,1.35);}
else if(m==='placaje-electrico'){let dx=0,dy=0;if(t<130)bodyCharge(a,s,t,ease(t/130),dir);else if(t<350){const q=smooth((t-130)/220);dx=(b.cx-a.cx-dir*s*.33)*q;dy=-Math.sin(PI*q)*s*.49;}else if(t<1250){dx=b.cx-a.cx-dir*s*.32+dir*s*.10*Math.sin(PI*((t-350)/200%1));}else if(t<1550){dx=(b.cx-a.cx-dir*s*.32)*(1-smooth((t-1250)/300));}motion(j,dx,dy);for(let i=0;i<5;i++){let age=t-350-i*200;sparks(b.cx,b.cy,s*.78,age/245,1.05);if(age>=0&&age<140)bolt(a.cx+dx+dir*s*.15,a.cy+dy,b.cx,b.cy,s*.18,i*81+Math.floor(age/38),1-age/140,s*.025,5,i%2===1);}if(t>=130&&t<1550)electricWind(a.cx+dx,a.cy+dy,s,t,dir,.9);if(t>=1300&&t<4300){speedAura(a,s,t,.88);for(const r of friends)speedAura(r,s,t,.88);}}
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
renderers.ultimas=(j,t,a,b,bs,area,friends)=>{
 const s=Math.max(18,Math.min(a.w,a.h)),id=j.id,dir=Math.sign(b.cx-a.cx)||1,angle=Math.atan2(b.cy-a.cy,b.cx-a.cx);
 const c=palette[id==='nieve-polvo'||id==='chuzos'||id==='paisaje-nevado'?'ice':id==='espada-lamento'||id==='giro-fuego'||id==='giro-fuego-remolino'||id==='nitrocarga'||id==='llamarada-fennekin'?'fire':id.startsWith('hoja')||id==='cuchilla-solar'?'leaf':'ghost'];
 if(id==='giro-fuego-remolino'){
  const alpha=Math.min(1,t/80,(1500-t)/140);if(alpha<=0)return;
  // El receptor gira en su propia casilla, sin alterar sus coordenadas reales.
  targetMotion(j,0,Math.sin(t*.02)*s*.045,Math.cos(t*.02)*s*.035,t*.24);
  for(let k=0;k<4;k++){const h=k*s*.12;ctx.save();ctx.globalAlpha=alpha*.85;ctx.strokeStyle=c[k%3];ctx.lineWidth=s*(.045-k*.005);ctx.beginPath();ctx.ellipse(b.cx,b.cy+s*.25-h,s*(.38-k*.05),s*.13,0,t*.01+k*.5,t*.01+k*.5+PI*1.35);ctx.stroke();ctx.restore();}
  for(let k=0;k<13;k++){let ang=k*TAU/13+t*.012;shard(b.cx+Math.cos(ang)*s*.38,b.cy+Math.sin(ang)*s*.15+s*.17-(k%4)*s*.12,s*.065,ang,c,alpha);}
 }else if(id==='nieve-polvo'){
  (area.length?area:bs).forEach((r,k)=>{missile(a,r,s,t,320,c,'ice',k*35);burst(r,s,t-250-k*35,c,.9);});shield(a,s,t-200,c);
 }else if(id==='chuzos'){
  (area.length?area:bs).forEach((r,k)=>{const q=(t-k*30)/360;if(q>=0&&q<1)shard(r.cx,r.cy-s*(.8*(1-q)),s*.3,PI/2,c,1);burst(r,s,t-260-k*30,c,.9);});
 }else if(id==='paisaje-nevado'){friends.forEach((r,k)=>shield(r,s,t-k*100,c));}
 else if(id==='hoja-afilada'){
  shield(a,s,t,c);for(let k=0;k<5;k++){missile(a,b,s,t,330,c,'leaf',k*100);missile(b,a,s,t,330,c,'leaf',800+k*100);}burst(b,s,t-180,c,.75);burst(b,s,t-950,c,.8);
 }else if(id==='hoja-aguda'){
  slash(a,s,t,c,t*.013,1.3);bs.forEach((r,k)=>{slash(r,s,t-100-k*55,c,angle,1);burst(r,s,t-200-k*55,c,.8);});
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

const definitions={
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
 'hoja-afilada':['ultimas',2000,'Leafeon'],'hoja-aguda':['ultimas',1200,'Leafeon'],'cuchilla-solar':['ultimas',2000,'Leafeon'],

 'bomba-acida':['arbok',1250,'Arbok'],'picotazo-veneno':['arbok',1100,'Arbok'],'deslumbrar':['arbok',5300,'Arbok'],
 'vendaval':['cramorant',1800,'Cramorant'],'tajo-aereo':['cramorant',1770,'Cramorant'],'tragamisil':['cramorant',4000,'Cramorant'],'tragamisil-proyectil':['cramorant',650,'Cramorant'],'tragamisil-rebote':['cramorant',650,'Cramorant'],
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
function clearMotion(j){restoreShell(j);for(const [sp,m] of j.motions){if(spriteOwners.get(sp)===j){if(sp.style.translate===m.applied)sp.style.translate=m.original;if(m.rotApplied!==undefined&&sp.style.rotate===m.rotApplied)sp.style.rotate=m.rotOriginal;spriteOwners.delete(sp);}}j.motions.clear();}
function moveSprite(j,u,dx,dy,rot){if(!alive(u)||(!dx&&!dy))return;const el=unitRect(u)?.el;const sp=el?.querySelector('.unit-sprite');if(!sp)return;const owner=spriteOwners.get(sp);if(owner&&owner!==j)clearMotion(owner);const original=j.motions.get(sp)?.original??sp.style.translate;const applied=dx.toFixed(2)+'px '+dy.toFixed(2)+'px';sp.style.translate=applied;const rotOriginal=j.motions.get(sp)?.rotOriginal??sp.style.rotate,rotApplied=rot===undefined?undefined:rot.toFixed(2)+'deg';if(rotApplied!==undefined)sp.style.rotate=rotApplied;j.motions.set(sp,{original,applied,rotOriginal,rotApplied});spriteOwners.set(sp,j);}
function motion(j,x,y){moveSprite(j,j.u,x,y);}
function targetMotion(j,i,x,y,rot){moveSprite(j,j.targets[i],x,y,rot);}
function clear(){if(raf)cancelAnimationFrame(raf);raf=0;for(const j of active)clearMotion(j);active=[];canvas?.remove();canvas=null;}
function loop(now){
 raf=0;if(document.hidden||(typeof combatiendo!=='undefined'&&!combatiendo)){clear();return;}
 if(!canvas?.isConnected){clear();return;}
 const w=innerWidth,h=innerHeight,d=Math.min(2,Math.max(.7,(window.devicePixelRatio||1)*(window._resolucionRenderFactor||1)));
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 // Revert our visual translation before calculating positions or refreshing the sprite.
 for(const j of active)clearMotion(j);
 active=active.filter(j=>{
  const t=now-j.start;
  if(t>j.duration||!alive(j.u))return false;
  if(j.id==='hoja-afilada-rowlet'&&(!j.u._hojaAfiladaActiva||now>=j.u._hojaAfiladaFin))return false;
  if(j.id==='cambiafuerza'&&!alive(j.targets[0]))return false;
  if(j.id==='pasen-y-vean-provocado'&&(!alive(j.targets[0])||j.targets[0].taunt?.atacante!==j.u))return false;
  if(j.id==='psiquico-inmovilizado'&&!alive(j.targets[0]))return false;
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
 if(active.length)raf=requestAnimationFrame(loop);else clear();
}
function start(id,u,target,targets=[],opts={}){
 try{
  const def=definitions[id],name=u?.pokemon?.nombre;
  if(!def||!(def[2]===name||def[2].split(' ').includes(name))||!alive(u)||document.hidden)return false;
  const a=unitRect(opts.origen||u);if(!a)return false;
  const ts=[...new Set([target,...targets].filter(Boolean))],bs=ts.map(unitRect);
  if(ts.length&&!bs[0])return false;
  if(!mount())return false;
  // Refresh only the same persistent status. Separate projectiles/pulses may coexist.
  if(id==='divide-dolor'||id==='tragamisil'||id==='hoja-afilada-rowlet'||id==='amago-guardia'||id==='giro-rapido'||id==='besito-mimir-potenciado')active=active.filter(j=>{if(j.u===u&&j.id===id){clearMotion(j);return false;}return true;});
  if(id==='martillo-hielo-estado'||id==='besito-mimir-inmovilizado')active=active.filter(j=>{if(j.id===id&&j.targets[0]===ts[0]){clearMotion(j);return false;}return true;});
  active.push({id,u,name,origin:opts.origen,dir:opts.dir,heal:opts.heal,group:def[0],duration:def[1],start:performance.now(),a:opts.anchor||a,targets:ts,bs,area:opts.area||[],friends:opts.friends||[],motions:new Map(),hiddenSprites:new Map()});
  if(!raf)raf=requestAnimationFrame(loop);
  return true;
 }catch(e){console.warn('[VFX familias] respaldo anterior:',e);return false;}
}
function area(id,u,center,radio,contexto={}){
 if(typeof movObtenerPosicionGlobal!=='function'||typeof movCasillasEnArea!=='function')return false;
 const pos=movObtenerPosicionGlobal(center||u);if(!pos)return false;
 const tiles=movCasillasEnArea(pos,radio);
 const enemies=(contexto.enemigos||[]).filter(v=>alive(v)&&(v===center&&center!==u||tiles.some(p=>{const q=movObtenerPosicionGlobal(v);return q&&q.fila===p.fila&&q.col===p.col;})));
 const principal=center!==u&&center?center:enemies[0];
 return start(id,u,principal,enemies,{area:center!==u&&center?[pos,...tiles]:tiles,friends:contexto.aliados||[]});
}
function retarget(id,u,targets,tiles){
 const jobs=active.filter(v=>v.id===id&&v.u===u),j=jobs[jobs.length-1];if(!j)return;
 const ts=[...new Set([j.targets[0],...targets].filter(Boolean))];
 j.bs=ts.map(v=>unitRect(v)||j.bs[j.targets.indexOf(v)]);j.targets=ts;
 if(tiles)j.area=tiles;
}
window.vfxFamilias={start,area,clear,retarget,capturarPosicion:unitRect};
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
document.addEventListener('fullscreenchange',clear);
})();
