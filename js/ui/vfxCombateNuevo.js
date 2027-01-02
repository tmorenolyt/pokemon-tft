// Animaciones aprobadas en las previas HTML. Capa visual solamente.
// Sin cambios en daño, alcance, objetivos, economía, IA o lógica online.
(function () {
'use strict';
const CLAMP=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const EASE=v=>1-Math.pow(1-CLAMP(v),3);
const lerp=(a,b,t)=>a+(b-a)*t;
const R=(n)=>Number(n.toFixed(2));
const rect=(x,y,w,h,fill,stroke='none',sw=1,rx=0,extra='')=>`<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
const text=(x,y,s,size=13,color='#edf6ff',weight=700,anchor='middle')=>`<text x="${R(x)}" y="${R(y)}" fill="${color}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`;
const line=(x1,y1,x2,y2,stroke,sw,o=1)=>`<path d="M${R(x1)} ${R(y1)} L${R(x2)} ${R(y2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity="${o}"/>`;
const ellipse=(x,y,rx,ry,fill,stroke='none',sw=1,extra='')=>`<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(rx)}" ry="${R(ry)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
function star(x,y,r,fill,opacity=1){
 return `<path d="M${R(x)} ${R(y-r)} l${R(r*.26)} ${R(r*.74)} ${R(r*.74)} ${R(r*.26)} -${R(r*.74)} ${R(r*.26)} -${R(r*.26)} ${R(r*.74)} -${R(r*.26)} -${R(r*.74)} -${R(r*.74)} -${R(r*.26)} ${R(r*.74)} -${R(r*.26)} Z" fill="${fill}" opacity="${opacity}"/>`;
}

const whip=(()=>{
function curve(a,b,k,offset,sign,amp) {
 const points=[];
 for(let i=0;i<=24;i++){
   const u=i/24*k, px=lerp(a.x,b.x,u), py=lerp(a.y,b.y,u)+ Math.sin(u*Math.PI)*amp*sign + Math.sin(u*4*Math.PI+offset)*Math.sin(u*Math.PI)*4;
   points.push([px,py]);
 }
 return points;
}
const pth=pts=>pts.map((p,i)=>(i?'L':'M')+R(p[0])+' '+R(p[1])).join(' ');
function leaf(x,y,rot,size,col,opacity=1){
 return `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(rot)}) scale(${R(size)})" opacity="${R(opacity)}"><path d="M-7 0 L-4 -4 L3 -5 L8 -2 L4 3 L-2 4 Z" fill="${col}" stroke="#31523a" stroke-width=".8"/><path d="M-5 1 L6 -2" stroke="#d4eaa4" stroke-width=".8"/></g>`;
}
function leaves(x,y,t,n=10){
 if(t<0||t>680)return '';
 const k=t/680; let o='';
 for(let i=0;i<n;i++){
   const ang=i*2.39996, sp=35+(i*31%49), dx=Math.cos(ang)*sp*EASE(k), dy=Math.sin(ang)*sp*k - 22*k+42*k*k;
   o+=leaf(x+dx,y+dy,ang*57+k*(i%2?175:-165),.55+(i%3)*.17,i%3===0?'#d7e890':i%3===1?'#91ce61':'#5a9e49',Math.min(1,(1-k)*2.1));
 }
 return o;
}
// The front vine centerline is measured from the five striking frames of the supplied GIF.
const TRACE_WHIP={"21":[[62,105],[60.63,104.31],[59.25,103.63],[57.88,102.94],[56.5,102.5],[55.13,102.06],[53.75,101.5],[52.38,101.5],[51,101.5],[49.63,101],[48.25,101.38],[46.88,101.56],[45.5,102],[44.13,102],[42.75,103.13],[41.38,103.81],[40,104.5],[38.63,105.88],[37.25,107.25],[35.88,108.69],[34.5,110.5],[33.13,111.44],[31.75,112.5],[30.38,112.81],[29,113]],"22":[[62,103],[60.17,101.17],[58.33,100.17],[56.5,98.5],[54.67,97.33],[52.83,95.92],[51,95],[49.17,94.08],[47.33,93.17],[45.5,92.75],[43.67,92],[41.83,91.5],[40,91.5],[38.17,91.5],[36.33,91],[34.5,91.25],[32.67,91.5],[30.83,91.58],[29,92],[27.17,92.42],[25.33,93],[23.5,93.5],[21.67,94],[19.83,94],[18,94]],"23":[[62,114],[60.08,111.63],[58.17,109.67],[56.25,107.25],[54.33,105.33],[52.42,103.42],[50.5,101.5],[48.58,99.58],[46.67,97.83],[44.75,96.75],[42.83,94.83],[40.92,93.92],[39,92],[37.08,91.08],[35.17,90.08],[33.25,89.13],[31.33,88.67],[29.42,88],[27.5,87.25],[25.58,87],[23.67,86.83],[21.75,86.88],[19.83,86.42],[17.92,86],[16,86]],"24":[[62,124],[60.29,122.29],[58.58,120.58],[56.88,119.88],[55.17,118.17],[53.46,115.96],[51.75,114.25],[50.04,112.06],[48.33,110.33],[46.63,108.63],[44.92,106.42],[43.21,104.71],[41.5,102.75],[39.79,100.79],[38.08,99.08],[36.38,97.06],[34.67,95.17],[32.96,93.46],[31.25,91.38],[29.54,89.54],[27.83,88.33],[26.13,87.06],[24.42,84.63],[22.71,83],[21,83]],"25":[[62,124.5],[59.42,123.21],[56.83,122.42],[54.25,121.13],[51.67,120],[49.08,119],[46.5,117.25],[43.92,115.92],[41.33,114],[38.75,111.88],[36.17,110.17],[33.58,108.58],[31,106],[28.42,104.42],[25.83,101.83],[23.25,100.25],[20.67,97.67],[18.08,96],[15.5,93.5],[12.92,91],[10.33,89.33],[7.75,86.75],[5.17,84.67],[2.58,82.58],[0,81]]};
function lashReach(t){
 const keys=[[630,0],[660,.12],[690,.35],[720,.72],[750,1],[761,1],[780,.57],[810,0]];
 if(t<=keys[0][0]||t>=keys[keys.length-1][0])return 0;
 for(let i=1;i<keys.length;i++){
   if(t<=keys[i][0]){
     const [a,v]=keys[i-1],[b,w]=keys[i];const u=(t-a)/(b-a);
     return lerp(v,w,u*u*(3-2*u));
   }
 }
 return 0;
}
function taperedRibbon(points,start,end){
 const left=[],right=[];
 for(let i=0;i<points.length;i++){
   const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
   const w=lerp(start,end,Math.pow(i/(points.length-1),.85))*.5;
   left.push([p[0]-dy/l*w,p[1]+dx/l*w]);right.push([p[0]+dy/l*w,p[1]-dx/l*w]);
 }
 return pth(left)+' '+right.reverse().map(p=>'L'+R(p[0])+' '+R(p[1])).join(' ')+' Z';
}
function lashVines(a,b,t,frame,k,origin=null,rig=null){
 const trace=TRACE_WHIP[frame];
 if(!trace||k<=0)return '';
 const dir=Math.sign(b.x-a.x),S=rig?.scale??1.48,bodyX=rig?.x??97,bodyY=rig?.y??139;
 let base=trace.map(([x,y])=>[a.x+(bodyX-x)*S*dir,a.y+(y-bodyY)*S]);
 // Reutilizar la curva, nunca los frames de otra evolución.
 if(origin){const r=base[0];base=base.map(q=>[origin.x+(q[0]-r[0])*.65,origin.y+(q[1]-r[1])*.65]);}
 const tip=base[base.length-1],dest=[b.x-dir*7,b.y-7];
 // The root remains fixed to the GIF. Extension and recoil follow the source curve;
 // only the distal portion is deformed, like a flexible plant stem.
 const pts=base.map((p,i)=>{
   const u=i/(base.length-1), blend=Math.pow(u,1.22)*k;
   const flick=-Math.sin(Math.PI*u)*Math.sin(Math.PI*u*.55+.6)*20*k;
   const wave=Math.sin(Math.PI*u)*Math.sin(u*2.7*Math.PI-(t-630)*.027)*4.7*k;
   return [p[0]+(dest[0]-tip[0])*blend,p[1]+(dest[1]-tip[1])*Math.pow(u,1.55)*k+flick+wave];
 });
 // Smooth sampled pixel staircase without replacing the source silhouette.
 for(let pass=0;pass<2;pass++){const copy=pts.map(p=>p.slice());for(let i=1;i<pts.length-1;i++)pts[i]=[copy[i-1][0]*.2+copy[i][0]*.6+copy[i+1][0]*.2,copy[i-1][1]*.2+copy[i][1]*.6+copy[i+1][1]*.2];}
 const dark=taperedRibbon(pts,5.5,2.4),green=taperedRibbon(pts,3.8,1.15);
 const end=pts[pts.length-1],prev=pts[pts.length-2],ang=Math.atan2(end[1]-prev[1],end[0]-prev[0])*180/Math.PI;
 return '<g opacity="1"><path d="'+dark+'" fill="#263e30"/><path d="'+green+'" fill="#6d9d63"/><g transform="translate('+R(end[0])+' '+R(end[1])+') rotate('+R(ang)+')"><path d="M-5 -2 L-2 -3 L3 0 L-2 2 L-5 1 Z" fill="#a3d8a1" stroke="#42694a" stroke-width=".8"/></g></g>';
}
function naturalImpact(x,y,t,dir){
 if(t<0||t>360)return '';
 const z=1-CLAMP(t/145);
 let s='';
 if(z>0){
   s+=line(x-dir*(7+z*9),y+5*z,x+dir*(4+z*6),y-6*z,'#eaf6c5',2.4,z*.85);
   s+=line(x-dir*4,y-8*z,x+dir*6,y-12*z,'#a5cf78',1.8,z*.7);
 }
 for(let i=0;i<5;i++){
   const q=CLAMP(t/360),a=i*2.39996;let radius=11+q*25;
   s+=leaf(x+Math.cos(a)*radius,y+Math.sin(a)*radius-10*q+20*q*q,a*57+q*120,.40+(i%3)*.10,i%2?'#9cc77d':'#d0e6ad',(1-q)*.9);
 }
 return s;
}

return {lashReach,lashVines,naturalImpact};
})();
const sludge=(()=>{
const pth=pts=>pts.map((p,i)=>(i?'L':'M')+R(p[0])+' '+R(p[1])).join(' ');
function leaf(x,y,rot,size,col,opacity=1){
 return `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(rot)}) scale(${R(size)})" opacity="${R(opacity)}"><path d="M-7 0 L-4 -4 L3 -5 L8 -2 L4 3 L-2 4 Z" fill="${col}" stroke="#31523a" stroke-width=".8"/><path d="M-5 1 L6 -2" stroke="#d4eaa4" stroke-width=".8"/></g>`;
}
function chargeFX(x,y,t,poison){
 const k=CLAMP((t-50)/480)*(1-CLAMP((t-(poison?700:510))/210));
 if(k<=0)return '';
 let o=ellipse(x,y-8,43,38,poison?'url(#poisonCharge)':'url(#charge)','none',1,`opacity="${R(k)}"`);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+t*.006;
  const r=28-13*k; const px=x+Math.cos(a)*r,py=y-14+Math.sin(a)*r*.65;
  o+=poison?ellipse(px,py,2+i%3,2+i%3,'#ca99ed','#704299',.7,`opacity="${R(k)}"`):leaf(px,py,a*57,.6,'#bfe783',k);
 }
 return o;
}
function projectile(a,b,t){
 const f=CLAMP((t-645)/420);
 if(t<645||t>1065)return '';
 const px=lerp(a.x,b.x,f), py=lerp(a.y,b.y,f)-Math.sin(f*Math.PI)*62;
 let o='';
 for(let i=6;i>=1;i--){
   const q=f-i*.035;
   if(q<0)continue;
   const x=lerp(a.x,b.x,q),y=lerp(a.y,b.y,q)-Math.sin(q*Math.PI)*62;
   o+=ellipse(x,y,4+i*.7,4+i*.7,i%2?'#8f59ba':'#b190dd','none',1,`opacity="${R((1-i/7)*.65)}"`);
 }
 const size=.38+.62*EASE(f/.13);
 o+=ellipse(px,py,16*size,14*size,'url(#purple)','#3e215d',2.4*size);
 o+=ellipse(px-4*size,py-5*size,6*size,3*size,'#e5bef8','none',1,'opacity=".75"');
 o+=ellipse(px+6*size,py+4*size,3*size,3*size,'#592d88');
 return o;
}
function sludgeImpact(x,y,t){
 if(t<0||t>2200)return '';
 const k=CLAMP(t/470), rem=1-CLAMP((t-1350)/850);
 let o=ellipse(x,y+31,32+6*k,9+4*k,'#612d85','#9a69bd',1.3,`opacity="${R(Math.min(1,k*4)*rem*.57)}"`);
 if(t<460){
  const z=1-k, spread=EASE(k), r=12+26*spread;
  // El lodo se abre como una salpicadura breve, con bordes irregulares;
  // nunca alcanza otra carta ni sugiere daño de área.
  let pts=[];
  for(let i=0;i<20;i++){const a=i*Math.PI/10, rr=r*(i%2?.54:1+(i%3)*.10);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.68]);}
  o+=`<path d="${pth(pts)} Z" fill="#8449b5" stroke="#c18de6" stroke-width="1.5" opacity="${R(z*.76)}"/>`;
  o+=ellipse(x,y,8+38*spread,5+30*spread,'none','#d1a1f5',2.4,`opacity="${R(z)}"`);
  o+=star(x,y,20*z,'#f2d3ff',z);
 }
 for(let i=0;i<13;i++){
  const p=t/710;
  if(p>1)continue;
  const a=i*2.39996, v=32+(i*13%44);
  const dx=Math.cos(a)*v*EASE(p),dy=Math.sin(a)*v*p-39*p+64*p*p;
  o+=ellipse(x+dx,y+dy,3+(i%3)*1.5,2.7+(i%3),i%3===0?'#cc91e1':i%3===1?'#9156be':'#643b98','#4e2f71',.8,`opacity="${R(1-p)}"`);
 }
 for(let i=0;i<5;i++){
  const q=(t+i*233)%850/850;
  o+=ellipse(x-19+(i*11)%40+Math.sin(q*5+i)*4,y+9-q*50,2+q*2,2+q*2,i%2?'#dba3ee':'#a36dcb','none',1,`opacity="${R((1-q)*rem*.74*Math.min(1,t/400))}"`);
 }
 return o;
}

return {chargeFX,projectile,sludgeImpact};
})();
// El básico es el mismo Lanzallamas, reducido a la mitad en tiempo y grosor.
const FLAME_DURATION_MS=1280, FLAME_TIMELINE_RATE=2.2;
const fire=(()=>{
const smooth=x=>{x=CLAMP(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const poly=(pts,fill,opacity=1,stroke='none',sw=0)=>`<polygon points="${pts.map(([x,y])=>R(x)+','+R(y)).join(' ')}" fill="${fill}" opacity="${R(opacity)}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
function pose(mode,t,a,dir){
 let frame,shift=0,lift=0;
 if(mode==='basic'||mode==='flame'){
    // Hold the open-mouth section of the same GIF; move only through
    // adjacent frames for continuous breathing and tail animation.
    if(t<690)frame=Math.min(23,Math.floor(t/30));
    else if(t<2010){
       const k=Math.floor((t-690)/40)%24;
       frame=24+(k<=12?k:24-k);
    }else frame=Math.min(67,36+Math.floor((t-2010)/850*32));
 }else{
    // First supplied GIF: the forward-leaning strike, with a brief
    // visual lunge timed to the contact. The logical card stays fixed.
    frame=t<450?Math.floor(t/450*23):t<700?23+Math.floor((t-450)/250*12):Math.min(65,35+Math.floor((t-700)/820*31));
    const advance=smooth((t-425)/155),retreat=smooth((t-620)/245);
    shift=82*advance*(1-retreat);
    lift=5*Math.sin(Math.PI*advance)*(1-retreat)+3*Math.sin(Math.PI*retreat);
 }
 const S=1.2,cx=a.x+dir*shift,feet=a.y+28-lift;
 return {frame,dir,cx,feet,S,sheet:mode==='punch'?'sheet-punch':'sheet-breath',shift};
}
const breathAnchors=[[19,83,133],[20,79,134],[22,76,133],[24,77,133],[26,77,133],[28,77,133],[30,78,133],[32,78,133],[34,77,134],[36,77,134],[38,77,134],[40,78,135],[42,79,135]];
// Fist/forearm on the forward-leaning strike GIF.
const punchAnchors=[[20,75,137],[22,70,139],[24,73,145],[26,73,147],[28,73,147],[30,73,147],[32,74,146],[34,76,146],[36,77,145],[38,76,146],[40,76,146]];
function anchor(p,mode){
 const {frame,dir,cx,feet,S}=p;
 const anchors=mode==='punch'?punchAnchors:breathAnchors;
 let k=0;while(k<anchors.length-2&&frame>anchors[k+1][0])k++;
 const a=anchors[k],b=anchors[k+1],u=CLAMP((frame-a[0])/(b[0]-a[0]));
 const x=mix(a[1],b[1],u),y=mix(a[2],b[2],u);
 return {x:cx+dir*(91-x)*S,y:feet+(y-164)*S};
}
// Una masa de fuego cohesiva: contorno rojo, lenguas naranjas y núcleo amarillo.
// Se construye de nuevo cada fotograma para que el flujo avance, no parpadee.
function tongue(x,y,r,scale,phase,col,alpha=1){
 const pts=[[-1,-.28],[-.65,-.46],[-.52,-.96],[-.13,-.68],[.17,-1],[.31,-.52],[.69,-.61],[.64,-.25],[1,0],[.52,.25],[.5,.57],[.12,.42],[-.2,.77],[-.49,.47],[-.96,.29]];
 return `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(phase)}) scale(${R(r)} ${R(r*scale)})">${poly(pts,col,alpha)}</g>`;
}
function fireFlow(origin,dest,t,on,off,dir,strong){
 if(t<on||t>off+250)return '';
 const speed=.65,L=Math.abs(dest.x-origin.x),age=t-on,after=Math.max(0,t-off);
 const head=CLAMP(age/(L/speed)),tail=CLAMP(after/(L/speed));
 if(head<=tail)return '';
 const tailfade=1-CLAMP(after/230);
 const length=(head-tail)*L;
 const power=strong?1:.5;
 const amp=27;
 let s=`<g transform="translate(${R(origin.x)} ${R(origin.y)}) scale(${dir} 1)" opacity="${R(tailfade)}">`;
 // Continuous body uses a shared outline, each section subtly undulates.
 const top=[],bottom=[],warm=[],warm2=[],core=[],core2=[];
 const n=20;
 for(let i=0;i<=n;i++){
  const u=mix(tail,head,i/n),x=u*L;
  const rel=i/n, taper=(.24+.76*Math.sin(Math.PI*(.16+.76*u)))*(.4+.6*smooth(age/90));
  const w=(3+amp*Math.pow(u,.74))*taper*power;
  const flow=(t*.022-u*17);
  const mid=(dest.y-origin.y)*u+Math.sin(flow)*1.8*u*power;
  const edge=w*(.83+.18*Math.sin(flow+rel*8.4)+.09*(i%2));
  top.push([x,mid-edge]);bottom.push([x,mid+edge*(.86+.15*Math.sin(flow+2.7))]);
  warm.push([x,mid-edge*.70]);warm2.push([x,mid+edge*.65]);
  core.push([x,mid-edge*.32]);core2.push([x,mid+edge*.31]);
 }
 s+=poly([...top,...bottom.reverse()],'#ef5126',.95);
 s+=poly([...warm,...warm2.reverse()],'#ff972e');
 s+=poly([...core,...core2.reverse()],'#ffdc62');
 s+=line(tail*L,(dest.y-origin.y)*tail,tail*L+Math.min(length*.6,26),(dest.y-origin.y)*mix(tail,head,.6),'#fff2b0',3*power,.88);
 // Hot lobes travel along the same connected envelope.
 for(let i=0;i<(strong?11:6);i++){
   const k=((t-on)*.0029+i*.147)%1;
   if(k<tail||k>head)continue;
   const y=(dest.y-origin.y)*k+Math.sin(k*17-t*.027)*(2+5*k)*power;
   const r=(3+10*k)*power;
   s+=tongue(k*L,y,r,.68,-8+Math.sin(i+t*.01)*13,i%3===0?'#ffcd49':'#ff9229',.85);
   s+=tongue(k*L-r*.17,y,r*.54,.64,-5,'#fff180',.92);
 }
 // Discrete pixel-like embers, not a solid glow layer.
 for(let i=0;i<(strong?20:10);i++){
   const u=((t-on)*.0032+i*.097)%1;
   if(u<tail||u>head)continue;
   const y=(dest.y-origin.y)*u+(i%2?-1:1)*(6+u*amp+6*Math.sin(i*12.3+t*.013))*power;
   const r=Math.max(1.25,(i%4===0?3.5:2)*power);
   s+=rect(u*L,y,r,r,i%3===0?'#ffe77b':'#ff9b37','none',1,.4,`opacity="${R(.38+.55*(1-u))}" transform="rotate(${i*31+t*.12} ${R(u*L)} ${R(y)})"`);
 }
 return s+'</g>';
}
function impact(x,y,t,strong=false){
 if(t<0||t>410)return '';
 const u=t/410,alpha=1-u,power=strong?1:.5,r=28*power*smooth(u*2.7);
 let s=ellipse(x,y+5,Math.max(1,r),Math.max(1,r*.48),'none','#ffcc5e',2.2*power,`opacity="${R(alpha*.8)}"`);
 for(let i=0;i<(strong?14:7);i++){
  const a=i*2.39996; const dx=Math.cos(a)*r*(.8+(i%4)*.3),dy=Math.sin(a)*r*.72-12*u*power;
  const c=i%4===0?'#fff5b0':i%3===0?'#ffcc52':i%2===0?'#ff8431':'#f15a28';
  s+=tongue(x+dx,y+dy,(4+(i%4)*1.7)*(1-u*.63)*power,.65,a*57,c,alpha);
 }
 if(u<.25) s+=star(x,y,13*(1-u*2)*power,'#fff4a8',alpha);
 return s;
}
function fistFlame(origin,t){
 if(t<390||t>760)return '';
 const s= Math.min(smooth((t-390)/125),1-smooth((t-650)/110));
 const r=(11+3*Math.sin(t*.048))*s;
 if(r<=0)return '';
 let out=tongue(origin.x,origin.y,r,1.08,-25,'#f34f29');
 out+=tongue(origin.x,origin.y,r*.78,1.08,-25,'#ff9129');
 out+=tongue(origin.x,origin.y,r*.48,1.08,-25,'#fff28d');
 return out;
}
function punchArc(origin,b,dir,t){
 if(t<490||t>710)return '';
 const q=(t-490)/220,alpha=Math.sin(Math.PI*q);
 const ox=origin.x,oy=origin.y;
 let s='<g opacity="'+R(alpha)+'" transform="translate('+R(ox)+' '+R(oy)+') scale('+dir+' 1)">';
 s+='<path d="M-8 13 Q24 17 42 -12 Q33 12 11 22 Z" fill="#fd6b2b" stroke="#f59b38" stroke-width="1"/>';
 s+='<path d="M1 12 Q22 13 36 -7 Q22 17 8 17 Z" fill="#ffdd65"/>';
 for(let i=0;i<5;i++){
   const k=i/5,dx=(9+32*k)*(.6+.4*q),dy=10-18*k-8*q;
   s+=rect(dx,dy,2.4,2.4,i%2?'#ff8b31':'#ffdf67','none',1,.4);
 }
 return s+'</g>';
}
function burn(x,y,t){
 if(t<0)return '';
 const alpha=.72+.13*Math.sin(t*.013);
 let s='';
 for(let i=0;i<5;i++){
   const u=(t*.0016+i*.21)%1;
   s+=tongue(x-23+i*11+Math.sin(t*.011+i)*2,y+26-25*u,(4+4*(1-u)),1.3,-65,'#ff9b31',alpha*(1-u*.8));
 }
 return s;
}

// Llamarada: una bola de fuego compacta y una explosión terrestre, no
// otro Lanzallamas. Los efectos de área se dibujan en las casillas reales.
function blastOrb(o,b,t){
 const launch=300,hit=525;
 if(t<115||t>=hit)return '';
 const charge=t<launch, q=charge?0:smooth((t-launch)/(hit-launch));
 const x=mix(o.x,b.x,q),y=mix(o.y,b.y,q)-Math.sin(q*Math.PI)*9;
 const r=charge?3+12*smooth((t-115)/(launch-115)):15+4*q;
 const angle=Math.atan2(b.y-o.y,b.x-o.x)*180/Math.PI;
 let s='<g data-vfx="llamarada-orbe" transform="translate('+R(x)+' '+R(y)+')">';
 if(!charge){
  for(let i=4;i>=1;i--){
   const f=CLAMP(q-i*.11),xx=mix(o.x,b.x,f)-x,yy=mix(o.y,b.y,f)-Math.sin(f*Math.PI)*9-y;
   s+=tongue(xx,yy,r*(.42+.09*(4-i)),.63,angle,i%2?'#f25927':'#ff9b37',.56*(1-i/5));
  }
 }
 s+=tongue(0,0,r,1,angle,'#cf4525');
 s+=tongue(0,0,r*.78,.94,angle,'#ff912a');
 s+=tongue(0,0,r*.54,.90,angle,'#ffdd61');
 s+=ellipse(-r*.08,-r*.10,r*.29,r*.25,'#fff4bd');
 for(let i=0;i<7;i++){
  const a=i*2.39996+t*.018,rr=r*(1.15+.28*Math.sin(t*.02+i));
  s+=rect(Math.cos(a)*rr,Math.sin(a)*rr,1.8+i%3,1.8+i%3,i%2?'#ffc75e':'#f77d32','none',1,.4);
 }
 return s+'</g>';
}
function blastGround(x,y,t,w,h,main){
 const lag=main?0:65,age=t-525-lag;
 if(age<0||age>770)return '';
 const u=CLAMP(age/770), fade=1-smooth(u), spread=smooth(age/170);
 const rx=Math.max(3,Math.min(w*.43,39)),ry=Math.max(2,Math.min(h*.19,19));
 const peak=Math.min(h*.64,main?54:40);
 const lift=Math.sin(Math.PI*CLAMP(age/570));
 let s=ellipse(x,y,rx*(.35+.65*spread),ry*(.5+.5*spread),'#c2532b','none',1,`opacity="${R(fade*.23)}"`);
 s+=ellipse(x,y,rx*(.25+.75*spread),ry*(.25+.75*spread),'none','#ffb54b',main?2.8:1.55,`opacity="${R((1-smooth(age/400))*.8)}"`);
 for(let i=0;i<(main?9:5);i++){
  const f=i/(main?8:4),px=x+(f-.5)*rx*1.72*spread;
  const py=y+Math.sin(i*2.1)*ry*.35;
  const height=Math.max(1,peak*(.55+.45*Math.sin(f*Math.PI))*lift*(.85+.15*Math.sin(i*5+age*.04)));
  const ww=rx*(main?.19:.25)*(1-u*.4),alpha=fade*Math.min(1,age/55);
  if(height<1.1)continue;
  const pts=[[px-ww,py],[px-ww*.97,py-height*.38],[px-ww*.42,py-height*.60],[px-ww*.66,py-height*.80],[px+ww*.02,py-height],[px+ww*.25,py-height*.61],[px+ww*.85,py-height*.77],[px+ww*.64,py-height*.35],[px+ww,py],[px,py+ry*.17]];
  s+=poly(pts,'#e45127',alpha);
  s+=poly(pts.map(([xx,yy])=>[px+(xx-px)*.66,py+(yy-py)*.73]),'#ff982e',alpha);
  s+=poly(pts.map(([xx,yy])=>[px+(xx-px)*.36,py+(yy-py)*.44]),'#ffda5c',alpha);
 }
 for(let i=0;i<(main?15:6);i++){
  const a=i*2.39996,rr=rx*(.3+.64*spread),dx=Math.cos(a)*rr,dy=Math.sin(a)*ry-peak*.8*lift*(.45+(i%4)*.16);
  const r=(i%3+1.6)*(1-u*.62);
  s+=rect(x+dx,y+dy,r,r,i%3===0?'#fff1a0':'#ffad48','none',1,.3,`opacity="${R(fade*.9)}"`);
 }
 if(main&&age<185)s+=star(x,y-peak*.30,Math.max(1,16*(1-age/185)),'#fff4a8',1-age/185);
 return '<g data-vfx="llamarada-casilla">'+s+'</g>';
}
return {pose,anchor,fireFlow,impact,fistFlame,punchArc,blastOrb,blastGround};
})();
const solar=(()=>{
const RELEASE=940,BEAM_END=1690;
const smooth=k=>{k=CLAMP(k);return k*k*(3-2*k)};
const poly=(points,fill,alpha=1)=>`<polygon points="${points.map(([x,y])=>R(x)+','+R(y)).join(' ')}" fill="${fill}" opacity="${R(alpha)}"/>`;
const seed=i=>{const q=Math.sin(i*12.9898+78.233)*43758.5453;return q-Math.floor(q)};
const bulbPoints=[[0,102,111],[4,99,110],[8,104,109],[12,96,112],[16,93,113],[18,100,110],[19,95,105],[20,92,104],[21,92,107],[22,93,112],[23,94,114],[26,94,113],[28,94,112],[30,93,111],[32,93,112],[40,93,112],[44,100,111],[48,100,111],[52,96,111],[56,100,111],[60,101,111],[65,102,111]];
function solarPose(a,dir,t){
 let frame;
 if(t<RELEASE)frame=Math.min(21,Math.floor(t/RELEASE*22));
 else if(t<BEAM_END){const k=Math.floor((t-RELEASE)/42)%16;frame=22+(k<=8?k:16-k);}
 else frame=Math.min(65,30+Math.floor((t-BEAM_END)/1100*36));
 let idx=0;while(idx<bulbPoints.length-2&&frame>bulbPoints[idx+1][0])idx++;
 const aa=bulbPoints[idx],bb=bulbPoints[idx+1],f=CLAMP((frame-aa[0])/(bb[0]-aa[0]));
 const sx=lerp(aa[1],bb[1],f),sy=lerp(aa[2],bb[2],f)+7;
 return {frame,origin:{x:a.x+dir*(97-sx)*1.48,y:a.y+(sy-139)*1.48}};
}
function solarCharge(o,t){
 if(t<50||t>RELEASE+180)return '';
 const g=smooth((t-50)/800),fade=1-smooth((t-RELEASE)/180);
 const power=g*fade, radius=4+13*g;
 let s=ellipse(o.x,o.y,30+18*g,30+18*g,'url(#solarHalo)','none',1,`opacity="${R(.62*power)}"`);
 // Bits of sunlight arc inward, shrinking along their trajectories.
 for(let i=0;i<20;i++){
   const k=((t-50)*.0019+i*.137)%1;
   const a=seed(i+77)*Math.PI*2+k*.93;
   const r=(34+seed(i+6)*38)*(1-k)+radius;
   const x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r*.83;
   const dx=Math.cos(a)*8*(1-k),dy=Math.sin(a)*8*(1-k);
   const p=Math.sin(Math.PI*k)*power;
   s+=line(x,y,x+dx,y+dy,i%3===0?'#fdf8b1':'#c6f18c',1.7,p*.7);
   s+=star(x,y,(2.3+seed(i+9)*2.1)*p,i%3===0?'#fff5b4':'#bcf084',p);
 }
 // Nested gold/green corona around the gathering solar core.
 s+=ellipse(o.x,o.y,radius*1.6,radius*1.6,'none','#d2f39b',1.25,`opacity="${R(power*.63)}" stroke-dasharray="6 8" transform="rotate(${R(t*.09)} ${R(o.x)} ${R(o.y)})"`);
 s+=ellipse(o.x,o.y,radius,radius,'url(#solarCore)','#ecffb2',1.2,`opacity="${R(power)}"`);
 s+=star(o.x,o.y, radius*.68,'#ffffe4',power);
 return s;
}
function solarBeam(o,endX,t,dir){
 if(t<RELEASE||t>BEAM_END+430)return '';
 const len=Math.abs(endX-o.x),q=t-RELEASE,after=t-BEAM_END;
 const advance=CLAMP(q/170),tail=CLAMP(after/200);
 const x0=tail*len,x1=advance*len;
 if(x1<=x0)return '';
 const power=smooth(q/75)*(1-smooth((after-60)/370));
 const span=x1-x0;
 let s=`<g transform="translate(${R(o.x)} ${R(o.y)}) scale(${dir} 1)" opacity="${R(power)}">`;
 // Straight energy shaft: pulsating rim, golden inner band, near-white core.
 const bands=[{r:32,c:'#90e65a',a:.12},{r:22,c:'#62d653',a:.66},{r:15,c:'#b7f36b',a:.97},{r:10,c:'#f6ef95',a:1},{r:4.7,c:'#fffce5',a:1}];
 for(const band of bands){
   const top=[],bot=[];
   for(let i=0;i<=36;i++){
      const u=i/36,xx=lerp(x0,x1,u),world=xx/Math.max(1,len);
      const taper=(.5+.5*smooth(world/.07))*(.5+.5*smooth((1-u)/.04));
      const wobble=(.90+.06*Math.sin(xx*.075-t*.027)+.045*Math.sin(xx*.16+t*.019));
      const h=band.r*taper*wobble;
      const center=1.2*Math.sin(xx*.032-t*.024)*Math.sin(Math.PI*world);
      top.push([xx,center-h]);bot.push([xx,center+h]);
   }
   s+=poly([...top,...bot.reverse()],band.c,band.a);
 }
 // Streamlines and angular streaks travel inside the beam, never as separate hits.
 for(let i=0;i<28;i++){
   const u=((q*.0044+i*.083)%1),xx=x0+u*span;
   const yy=(i%2?-1:1)*(3+seed(i+45)*15),l=9+seed(i+68)*33;
   s+=line(xx,yy,Math.min(x1,xx+l),yy,i%3===0?'#ffffdf':'#bdf385',i%3===0?2.3:1.6,.68);
 }
 for(let i=0;i<24;i++){
   const u=((q*.0017+i*.117)%1),xx=x0+u*span;
   const sign=i%2?-1:1,yy=sign*(13+seed(i+99)*20+5*Math.sin(q*.015+i));
   const life=Math.sin(Math.PI*u);
   s+=star(xx,yy,(2.4+3.1*seed(i+23))*life,'#ebffa4',life*.8);
 }
 // Light swirls at the firing bulb.
 if(t<BEAM_END){
   s+=ellipse(0,0,10+4*Math.sin(q*.018),19+2*Math.cos(q*.022),'none','#efffc2',2,`opacity=".78"`);
   s+=star(0,0,12+2*Math.cos(q*.04),'#ffffdf',.9);
 }
 s+='</g>';return s;
}
function solarImpact(x,y,t){
 if(t<0||t>500)return '';
 const k=t/500,alpha=1-k,r=12+40*EASE(k);
 let s=ellipse(x,y,r*.76,r,'none','#dbfa96',2.4,`opacity="${R(alpha*.86)}"`);
 s+=star(x,y,24*(1-k),'#ffffd3',alpha*.94);
 for(let i=0;i<14;i++){
   const angle=i*2.39996,rr=r*(.6+.5*seed(i+22)),dx=Math.cos(angle)*rr,dy=Math.sin(angle)*rr;
   const p=1-k;
   s+=line(x+dx*.7,y+dy*.7,x+dx,y+dy,i%3===0?'#fff5b5':'#addf6b',2.2,p*.85);
   s+=star(x+dx,y+dy,4*p,i%3===0?'#fffbe0':'#bce788',p);
 }
 return s;
}

return {solarPose,solarCharge,solarBeam,solarImpact};
})();
const projectiles=(()=>{
let c;
const TAU=2*Math.PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u,smooth=v=>{v=clamp(v);return v*v*(3-2*v)},out=v=>1-(1-clamp(v))**3;
function poly(pts,fill,stroke,sw=1){
 c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
}
function pathline(pts,color,sw=1.5,alpha=1){
 c.save();c.globalAlpha*=alpha;c.beginPath();pts.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.lineCap='round';c.lineJoin='round';c.lineWidth=sw;c.strokeStyle=color;c.stroke();c.restore()
}
function oval(x,y,rx,ry,fill,stroke,sw=1,rot=0){
 c.beginPath();c.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),rot,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}
}
function star(x,y,r,col,n=4){const pts=[];for(let i=0;i<n*2;i++){let a=i*Math.PI/n-Math.PI/2,sz=i%2?r*.34:r;pts.push([x+Math.cos(a)*sz,y+Math.sin(a)*sz])}poly(pts,col)}
function bezier(a,b,u,kind){
 const arc=kind==='fireball'?19:kind==='leafBoom'?12:kind==='leafDart'?3:kind==='water'?5:kind==='rock'?14:kind==='bubble'?12:kind==='ember'?8:kind==='fairy'?6:0;
 const wave=kind==='dragon'||kind==='dragonRed'?Math.sin(u*Math.PI*2)*5*Math.sin(Math.PI*u):kind==='wind'?Math.sin(u*Math.PI*2)*3:0;
 return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-Math.sin(u*Math.PI)*arc+wave};
}
function theta(a,b,u,kind){const f=bezier(a,b,clamp(u-.012),kind),g=bezier(a,b,clamp(u+.012),kind);return Math.atan2(g.y-f.y,g.x-f.x)}
function tail(a,b,u,kind,pal,scale){
 const tailLength=kind==='leafBoom'||kind==='leafDart'?.11:kind==='electric'?.15:.19;
 const pts=[];for(let i=0;i<=6;i++){let k=Math.max(0,u-tailLength*(1-i/6)),pt=bezier(a,b,k,kind);pts.push([pt.x,pt.y])}
 if(kind==='electric'){
  for(let i=1;i<pts.length-1;i++){const ang=theta(a,b,u,kind)+Math.PI/2, jitter=(i%2?1:-1)*(2.2+Math.sin(u*45+i)*2)*scale;pts[i][0]+=Math.cos(ang)*jitter;pts[i][1]+=Math.sin(ang)*jitter}
  pathline(pts,pal[0],3.7*scale,.70);pathline(pts,pal[1],1.9*scale,.95);pathline(pts,pal[2],.8*scale,.9);
 }else if(kind==='leafBoom'||kind==='leafDart'){
  for(let i=0;i<3;i++){let pt=bezier(a,b,Math.max(0,u-(i+1)*.036),kind);c.save();c.globalAlpha=.42*(1-i/3);const len=(4-i)*scale;oval(pt.x,pt.y,len,1.15*scale,pal[1],null,1,theta(a,b,u,kind));c.restore()}
 }else if(kind==='wind'){
  for(let i=0;i<2;i++){const arr=pts.map((xy,j)=>[xy[0],xy[1]+(i?7:-7)*Math.sin(j/6*Math.PI)]);pathline(arr,pal[1],1.5*scale,.40)}
 }else{
  const k=kind==='water'?6:5;
  for(let i=k;i>=1;i--){
   const q=Math.max(0,u-i*.030),pt=bezier(a,b,q,kind),ang=theta(a,b,q,kind),off=Math.sin(i*3+u*19)*(kind==='fireball'?5:3.2)*scale;
   c.save();c.globalAlpha=(1-i/(k+1))*.58;oval(pt.x+Math.cos(ang+Math.PI/2)*off,pt.y+Math.sin(ang+Math.PI/2)*off,Math.max(.6,(4-i*.38)*scale),Math.max(.6,(2.9-i*.30)*scale),i%2?pal[1]:pal[2],null,1,ang);c.restore()
  }
 }
}
function leafShape(pal,len=16,width=6){
 poly([[-len*.7,0],[-len*.32,-width],[len*.5,-width*.4],[len*.8,0],[len*.32,width*.5],[-len*.25,width]],pal[1],pal[0],1.1);
 pathline([[-len*.58,0],[-len*.05,-.8],[len*.66,0]],pal[2],.9,.85);
}
function core(u,pt,ang,progress,clock,pal,k){
 const [dark,mid,light]=pal;
 c.save();c.translate(pt.x,pt.y);c.scale(k,k);c.rotate(ang);
 switch(u.kind){
 case 'leafBoom':{
  c.rotate(progress*TAU*1.75);
  c.beginPath();c.moveTo(-10,6);c.quadraticCurveTo(-11,-9,-1,-11);c.quadraticCurveTo(6,-11,11,-4);c.quadraticCurveTo(11,-1,7,-2);c.quadraticCurveTo(1,-5,-2,-3);c.quadraticCurveTo(-6,0,-6,7);c.quadraticCurveTo(-8,10,-10,6);c.fillStyle=mid;c.fill();c.strokeStyle=dark;c.lineWidth=1.4;c.stroke();
  c.beginPath();c.moveTo(-8,2);c.quadraticCurveTo(-7,-8,-1,-9);c.quadraticCurveTo(4,-9,8,-5);c.strokeStyle=light;c.lineWidth=1.1;c.stroke();break;
 }
 case 'leafDart':{
  leafShape(pal,u.id===724?20:17,u.id===724?4.7:5.2);
  if(u.id===724){poly([[-12,0],[-16,-4],[-8,-2],[-8,2],[-16,4]],dark);pathline([[-13,0],[10,0]],light,.9)}
  break;
 }
 case 'electric':{
  const shape=u.id===1008?[[-13,-3],[-4,-3],[-5,-8],[13,0],[3,3],[6,7],[-13,2]]:[[-14,-3],[-5,-4],[-3,-7],[3,-2],[14,0],[4,2],[0,7],[-5,2],[-14,3]];
  poly(shape,mid,dark,1);pathline([[-9,-.6],[-4,-1],[0,1.4],[9,0]],light,2);
  for(let i=0;i<2;i++){const yy=i?1:-1;pathline([[-1,yy*1],[-5+Math.sin(progress*22+i)*2,yy*7],[-8,yy*4],[-11,yy*8]],light,1.15,.85)}
  if(u.id===1008){oval(-1,0,5.5,8,null,light,1.1,progress*Math.PI)}
  break;
 }
 case 'psy':{
  if(u.id===196){poly([[-10,0],[0,-8],[10,0],[0,8]],mid,dark,1);poly([[-3,0],[1,-5],[6,0],[1,4]],light)}
  else{oval(0,0,8,7.3,mid,dark,1.1);oval(2,-1.7,3.8,3.6,light);oval(-1,0,11,4.2,null,u.id===720?'#edd39a':light,1.1,Math.sin(progress*TAU)*.7);if(u.id===282)oval(-1,0,5,10,null,light,1.0,progress*3)}
  break;
 }
 case 'ember':{
  const f=Math.sin(progress*TAU*2)*2;
  c.beginPath();c.moveTo(11,0);c.bezierCurveTo(6,-8,-3,-8,-9,-5);c.lineTo(-14,-4+f);c.lineTo(-9,0);c.lineTo(-16,4-f);c.bezierCurveTo(-4,8,6,8,11,0);c.fillStyle=mid;c.fill();c.strokeStyle=dark;c.lineWidth=1.1;c.stroke();oval(3,0,5,4,light);break;
 }
 case 'fireball':{
  c.beginPath();c.moveTo(-9,-5);c.lineTo(-15,-7+Math.sin(progress*24)*2);c.lineTo(-11,0);c.lineTo(-15,5);c.lineTo(-8,5);c.closePath();c.fillStyle=mid;c.fill();
  oval(0,0,8.5,8,mid,dark,1.3);
  c.save();c.rotate(progress*TAU*2);oval(-2,-2,4.9,3.2,light);pathline([[-7,.5],[-3,2],[2,1.5],[6,4]],dark,1.05,.8);c.restore();break;
 }
 case 'wind':{
  c.rotate(-ang+Math.sin(progress*TAU)*.12); // torbellino vertical
  for(let j=0;j<4;j++){const y=-10+j*5.7,w=13-j*2.7,shift=Math.sin(progress*TAU*2+j)*1.8;c.beginPath();c.ellipse(shift,y,w,3.5-j*.38,0,0,TAU);c.strokeStyle=dark;c.lineWidth=3.4;c.stroke();c.strokeStyle=j%2?mid:light;c.lineWidth=2;c.stroke()}
  pathline([[1,7],[1,11],[-3,14]],mid,2.1);break;
 }
 case 'water':{
  const len=u.id===818?16:12,wide=u.id===818?4.4:5.8;
  c.beginPath();c.moveTo(len,0);c.bezierCurveTo(7,-wide-1,-3,-wide,-10,-1);c.lineTo(-13,0);c.bezierCurveTo(-3,wide,8,wide,len,0);c.fillStyle=mid;c.fill();c.strokeStyle=dark;c.lineWidth=1.15;c.stroke();pathline([[-4,-1],[2,-3],[8,-1.5]],light,1.6);if(u.id===818)pathline([[-9,.6],[10,0]],light,1);break;
 }
 case 'ice':{
  const le=u.id===471?14:u.id===10104?12:10;
  poly([[-le,0],[-4,-6],[5,-5],[le,0],[5,5],[-4,6]],mid,dark,1.1);
  poly([[-le,0],[-4,-6],[le,0],[-4,1]],light);pathline([[-4,1],[le,0]],dark,.9,.75);
  if(u.id===10103){pathline([[0,-8],[0,8]],light,1.6);pathline([[-5,-5],[5,5]],light,1.0);pathline([[-5,5],[5,-5]],light,1.0)}
  if(u.id===10104){poly([[-8,-4],[-10,-9],[-4,-7],[-3,-3]],light,dark,.7);poly([[-8,4],[-10,9],[-4,7],[-3,3]],light,dark,.7)}
  break;
 }
 case 'dragon':case 'dragonRed':{
  oval(0,0,9,7,mid,dark,1.1);oval(2,-1,4.5,3.4,light);
  const y=Math.sin(progress*TAU*2)*4;c.beginPath();c.moveTo(-14,y);c.quadraticCurveTo(-6,-8,2,-6);c.quadraticCurveTo(9,-5,11,0);c.strokeStyle=light;c.lineWidth=1.5;c.stroke();
  c.beginPath();c.moveTo(-14,-y);c.quadraticCurveTo(-4,9,5,5);c.strokeStyle=dark;c.lineWidth=1.5;c.stroke();break;
 }
 case 'fairy':{
  c.rotate(progress*2);star(0,0,11,dark);star(0,0,9.3,mid);star(0,0,5,light);break;
 }
 case 'bubble':{
  oval(0,0,9,8,'#75c6e4aa',dark,1.1);oval(0,0,8,7,null,light,1);oval(2,-3,3,2,light);break;
 }
 case 'rock':{
  c.rotate(progress*3.1);poly([[-8,-4],[-3,-8],[6,-6],[10,1],[4,7],[-5,6],[-10,1]],mid,dark,1.2);poly([[-8,-4],[-3,-8],[6,-6],[2,-2],[-3,-1]],light);pathline([[-3,-1],[2,3],[4,7]],dark,1.2);break;
 }
 default:oval(0,0,7,6,mid,dark,1);
 }
 c.restore();
}
function proposedImpact(u,b,q,ang){
 if(q<0||q>245)return;
 const z=1-clamp(q/245),r=smooth(q/245),[dark,mid,light]=u.palette;
 c.save();c.translate(b.x,b.y);c.rotate(ang);
 if(q<85){const s=1-q/85;star(1,0,7.4*s*u.size,light);pathline([[-5*s,-5*s],[5*s,0],[-5*s,5*s]],light,1.4,s*.8)}
 if(u.kind==='psy'||u.kind==='dragon'||u.kind==='dragonRed'||u.kind==='wind'||u.kind==='bubble'){
  c.globalAlpha=z*.65;oval(0,0,5+16*r,3+10*r,null,mid,1.5);c.globalAlpha=1;
 }
 const n=u.kind==='electric'?6:5;
 for(let i=0;i<n;i++){
  const a=i*TAU/n+(.45+i%2*.18),len=(5+18*r)*(1+(i%3)*.10)*u.size,px=Math.cos(a)*len,py=Math.sin(a)*len*.85;
  c.save();c.translate(px,py);c.rotate(a+q*.007);c.globalAlpha=z*.85;const s=(.7+.3*(i%3))*(.45+.55*z)*u.size;
  if(u.kind==='electric'){pathline([[-4*s,0],[0,-2*s],[1,1*s],[5*s,0]],light,1.5,.9)}
  else if(u.kind==='ice'||u.kind==='rock'){poly([[-4*s,-2*s],[2*s,-2.5*s],[4*s,0],[-1*s,2.8*s]],i%2?mid:light,dark,.55)}
  else if(u.kind==='leafBoom'||u.kind==='leafDart'){c.scale(.36*s,.40*s);leafShape(u.palette,12,4)}
  else if(u.kind==='fairy'){star(0,0,3.6*s,light)}
  else if(u.kind==='water'||u.kind==='bubble'){oval(0,0,3.3*s,1.25*s,light)}
  else if(u.kind==='wind'){pathline([[-4*s,-1],[4*s,0]],light,1.6)}
  else{oval(0,0,2.5*s,1.8*s,i%2?mid:light)}
  c.restore();
 }
 c.restore();
}
// Scorbunny · brasa fugaz. La cola sigue la trayectoria real del proyectil,
// se extiende paulatinamente, y apunta siempre en sentido opuesto al vuelo.
function meteorTrail(a,b,u,k){
 const dist=Math.hypot(b.x-a.x,b.y-a.y),span=Math.min(u,clamp(58*k/dist,.08,.42));
 if(span<=.002)return;
 const samples=[];
 for(let i=0;i<=20;i++){
  const f=i/20,q=u-span+span*f,pt=bezier(a,b,q,'fireball'),ang=theta(a,b,q,'fireball');
  const sway=Math.sin(f*12+u*26)*Math.sin(Math.PI*f)*2.1*k;
  samples.push({x:pt.x-Math.sin(ang)*sway,y:pt.y+Math.cos(ang)*sway,ang,f});
 }
 const start=samples[0],end=samples.at(-1);
 function ribbon(width,colors,opacity,stretch=1){
  const upper=[],lower=[];
  const from=Math.floor((1-stretch)*samples.length);
  for(let i=from;i<samples.length;i++){
   const pt=samples[i],f=(i-from)/(samples.length-1-from);
   // Asymmetric flame outline, tapered to a point at its far end.
   let w=width*k*Math.pow(f,.88);
   const rip=.82+.18*Math.sin(f*22-u*25);
   const nx=-Math.sin(pt.ang),ny=Math.cos(pt.ang);
   upper.push([pt.x+nx*w*rip,pt.y+ny*w*rip]);
   lower.push([pt.x-nx*w*(1+.15*Math.sin(f*17+u*18)),pt.y-ny*w*(1+.15*Math.sin(f*17+u*18))]);
  }
  const first=samples[from],grad=c.createLinearGradient(first.x,first.y,end.x,end.y);
  colors.forEach(([stop,color])=>grad.addColorStop(stop,color));
  c.save();c.globalAlpha=opacity;poly(upper.concat(lower.reverse()),grad);c.restore();
 }
 // Narrow outline + warmer interior + a pale central jet. No oversized bloom.
 ribbon(8.7,[[0,'#e34f1800'],[.22,'#bb45255c'],[.56,'#e75225c9'],[1,'#c34425']],.95);
 ribbon(6.6,[[0,'#f77d2300'],[.23,'#f2772a83'],[.57,'#ffb13e'],[1,'#ffd174']],.97);
 ribbon(3,[[0,'#ffe69300'],[.25,'#ffc34a72'],[.72,'#ffe18e'],[1,'#fff6cf']],1,.78);
 // Fleeting incandescent grains, shed from the rear rather than orbiting.
 for(let i=0;i<8;i++){
  const f=(i+.35)/8,q=u-span*f;
  if(q<=0)continue;
  const pt=bezier(a,b,q,'fireball'),ang=theta(a,b,q,'fireball');
  const sign=i%2?1:-1,off=sign*(3+f*7+Math.sin(u*32+i*2)*2)*k;
  const x=pt.x-Math.sin(ang)*off,y=pt.y+Math.cos(ang)*off;
  const sz=(1.9-f*.95)*k*(.8+.2*Math.sin(u*45+i*3));
  c.save();c.globalAlpha=(1-f)*.9;
  if(i===2||i===5){star(x,y,sz*1.35,i===2?'#fff3ae':'#ffb04e',4)}
  else{oval(x,y,sz*1.35,sz*.7,i%3===0?'#ffe9a7':'#fda13a',null,1,ang)}
  c.restore();
 }
}
function meteorCore(pt,ang,u,k){
 c.save();c.translate(pt.x,pt.y);c.rotate(ang);c.scale(k,k);
 // Rounded, hot head. The warm outer shell is distinctly visible against grass.
 const glow=c.createRadialGradient(0,0,4,0,0,13);
 glow.addColorStop(0,'#ffc34a55');glow.addColorStop(.58,'#ff9b292c');glow.addColorStop(1,'#ff9b2900');
 oval(0,0,13,12,glow);
 c.beginPath();c.moveTo(10,0);
 c.bezierCurveTo(10,-6,5,-9,-1,-8);
 c.bezierCurveTo(-5,-8,-8,-6,-10,-3);
 c.lineTo(-14,-3+Math.sin(u*31)*2);
 c.lineTo(-9,0);
 c.lineTo(-13,4+Math.sin(u*28)*1.5);
 c.bezierCurveTo(-4,10,9,10,10,0);
 c.fillStyle='#ed6a29';c.fill();c.strokeStyle='#a6412b';c.lineWidth=.85;c.stroke();
 let hot=c.createRadialGradient(2,-1,.3,0,0,8.4);
 hot.addColorStop(0,'#fffde1');hot.addColorStop(.48,'#fff0a5');hot.addColorStop(.76,'#ffc64c');hot.addColorStop(1,'#ff9433');
 oval(.4,0,8.3,7.3,hot);
 pathline([[2,-5],[5,-3],[6,0]],'#fff9cd',1.25,.78);
 c.restore();
}
function meteorImpact(b,q,ang){
 if(q<0||q>220)return;
 const z=1-clamp(q/220),r=out(q/220);
 c.save();c.translate(b.x,b.y);c.rotate(ang);
 if(q<85){const f=1-q/85;const g=c.createRadialGradient(0,0,.4,0,0,9+4*f);g.addColorStop(0,'#fff7c0');g.addColorStop(.4,'#ffd05e');g.addColorStop(1,'#fd952500');c.save();c.globalAlpha=f;oval(0,0,13,11,g);star(0,0,7*f,'#fff6d2');c.restore()}
 for(let i=0;i<7;i++){
  const a=i*TAU/7+.24,dist=(4+r*20)*(1+i%3*.10),x=Math.cos(a)*dist,y=Math.sin(a)*dist*.8+r*r*4;
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=z*.93;
  const sz=(1.4+(i%3)*.35)*(z*.52+.48);
  pathline([[-3.4*sz,0],[0,0]],i%2?'#ef7a2c':'#ffc057',Math.max(.7,sz*.95),.85);
  oval(0,0,sz,sz*.66,i%3?'#ffc457':'#fff0aa');
  c.restore();
 }
 c.restore();
}

const units={"25":{"id":25,"name":"Pikachu","kind":"electric","palette":["#876025","#ffcd46","#fff4bb"],"anchor":[0.18,0.43],"size":0.9},"1":{"id":1,"name":"Bulbasaur","kind":"leafBoom","palette":["#274d32","#78ae52","#d4eaa1"],"anchor":[0.3,0.52],"size":0.9},"845":{"id":845,"name":"Cramorant","kind":"wind","palette":["#7294a0","#b6dce0","#f2fdf8"],"anchor":[0.27,0.45],"size":1.1},"280":{"id":280,"name":"Ralts","kind":"psy","palette":["#713866","#d879bc","#f9d1ef"],"anchor":[0.1,0.35],"size":0.86},"653":{"id":653,"name":"Fennekin","kind":"ember","palette":["#9c392b","#f17e35","#ffdfa0"],"anchor":[0.3,0.38],"size":0.88},"722":{"id":722,"name":"Rowlet","kind":"leafDart","palette":["#234e35","#6db765","#c2efa1"],"anchor":[0.12,0.47],"size":0.88},"813":{"id":813,"name":"Scorbunny","kind":"fireball","palette":["#8e3b2b","#f49337","#fff0ad"],"anchor":[0.2,0.83],"size":0.91},"10103":{"id":10103,"name":"Vulpix","kind":"ice","palette":["#377f9d","#8adbea","#efffff"],"anchor":[0.3,0.37],"size":0.87},"196":{"id":196,"name":"Espeon","kind":"psy","palette":["#783b80","#c98ad7","#ffe1fa"],"anchor":[0.32,0.3],"size":0.99},"471":{"id":471,"name":"Glaceon","kind":"ice","palette":["#317fb7","#6ec5eb","#d8fbff"],"anchor":[0.3,0.37],"size":1},"135":{"id":135,"name":"Jolteon","kind":"electric","palette":["#886025","#f5d477","#fff9bd"],"anchor":[0.35,0.42],"size":1},"145":{"id":145,"name":"Zapdos","kind":"electric","palette":["#70532c","#ffbe3c","#fff0a0"],"anchor":[0.29,0.34],"size":1.12},"816":{"id":816,"name":"Sobble","kind":"water","palette":["#1b6799","#56bde7","#dcf9ff"],"anchor":[0.2,0.37],"size":0.88},"149":{"id":149,"name":"Dragonite","kind":"dragon","palette":["#504d9b","#929cf5","#e7e1ff"],"anchor":[0.23,0.36],"size":1.04},"720":{"id":720,"name":"Hoopa","kind":"psy","palette":["#7c3f91","#ad77db","#ffe2a1"],"anchor":[0.12,0.42],"size":1.04},"700":{"id":700,"name":"Sylveon","kind":"fairy","palette":["#a65087","#f19bcd","#fff0f8"],"anchor":[0.24,0.45],"size":1},"1008":{"id":1008,"name":"Miraidon","kind":"electric","palette":["#4051a2","#83a9ff","#ebefff"],"anchor":[0.23,0.26],"size":1.1},"2":{"id":2,"name":"Ivysaur","kind":"leafBoom","palette":["#274d32","#78ae52","#d4eaa1"],"anchor":[0.25,0.48],"size":1},"3":{"id":3,"name":"Venusaur","kind":"leafBoom","palette":["#274d32","#78ae52","#d4eaa1"],"anchor":[0.26,0.55],"size":1.12},"281":{"id":281,"name":"Kirlia","kind":"psy","palette":["#713866","#d879bc","#f9d1ef"],"anchor":[0.16,0.35],"size":0.94},"282":{"id":282,"name":"Gardevoir","kind":"psy","palette":["#845a9e","#bc98e5","#f5dcff"],"anchor":[0.2,0.41],"size":1.1},"654":{"id":654,"name":"Braixen","kind":"ember","palette":["#9c392b","#f17e35","#ffdfa0"],"anchor":[0.22,0.48],"size":1},"655":{"id":655,"name":"Delphox","kind":"ember","palette":["#a84736","#f68c54","#ffe6ab"],"anchor":[0.24,0.39],"size":1.09},"723":{"id":723,"name":"Dartrix","kind":"leafDart","palette":["#234e35","#6db765","#c2efa1"],"anchor":[0.19,0.36],"size":1},"724":{"id":724,"name":"Decidueye","kind":"leafDart","palette":["#234e35","#6db765","#c2efa1"],"anchor":[0.2,0.43],"size":1.13},"814":{"id":814,"name":"Raboot","kind":"fireball","palette":["#8e3b2b","#f49337","#fff0ad"],"anchor":[0.16,0.83],"size":1},"815":{"id":815,"name":"Cinderace","kind":"fireball","palette":["#8e3b2b","#f49337","#fff0ad"],"anchor":[0.19,0.83],"size":1.1},"817":{"id":817,"name":"Drizzile","kind":"water","palette":["#1b6799","#56bde7","#dcf9ff"],"anchor":[0.2,0.47],"size":1},"818":{"id":818,"name":"Inteleon","kind":"water","palette":["#1b6799","#56bde7","#dcf9ff"],"anchor":[0.2,0.43],"size":1.1},"10104":{"id":10104,"name":"Ninetales","kind":"ice","palette":["#488cae","#b9eff7","#f6ffff"],"anchor":[0.24,0.38],"size":1.08},"752":{"id":752,"name":"Araquanid Salvaje","kind":"bubble","palette":["#246d92","#76c5e1","#d8f6ff"],"anchor":[0.2,0.36],"size":1.05},"834":{"id":834,"name":"Drednaw Salvaje","kind":"rock","palette":["#604c40","#b69971","#f2dbac"],"anchor":[0.33,0.36],"size":1.08},"895":{"id":895,"name":"Regidrago Salvaje","kind":"dragonRed","palette":["#703447","#d65d72","#ffc6c6"],"anchor":[0.18,0.37],"size":1.13}};
// La familia comparte el estilo visual; el punto de salida y tamaño
// siguen siendo los de la especie real. Las ramas elementales de Eevee no se mezclan.
const familyBase={2:1,3:1,281:280,282:280,654:653,655:653,723:722,724:722,814:813,815:813,817:816,818:816,10104:10103};
function draw(ctx,p,a,b,t,flight){
 const shared=units[familyBase[p.id]];
 if(shared)p={...p,id:shared.id,kind:shared.kind,palette:shared.palette};
 c=ctx;
 const q=t-flight;
 if(t<flight){
    const s=clamp(t/flight),u=smooth(s)*.18+s*.82;
    const pt=bezier(a,b,u,p.kind),ang=theta(a,b,u,p.kind),k=p.size*(.65+.35*out(s/.13));
    if(p.id===813){meteorTrail(a,b,u,k);meteorCore(pt,ang,u,k);}
    else {tail(a,b,u,p.kind,p.palette,k);core(p,pt,ang,u,t,p.palette,k);}
 }else if(p.id===813)meteorImpact(b,q,Math.atan2(b.y-a.y,b.x-a.x));
 else proposedImpact(p,b,q,Math.atan2(b.y-a.y,b.x-a.x));
}
return {units,draw};
})();

// Runtime: one transparent, pointer-free layer for all active attacks.
const NS='http://www.w3.org/2000/svg';
const base='assets/sprites/efectos/';
const sheets={};
for(const [key,file] of Object.entries({
 whip:'bulbasaur-latigo-sheet.webp',sludge:'bulbasaur-lodo-sheet.webp',
 punch:'charmander-puno-sheet.webp',breath:'charmander-aliento-sheet.webp',
 charmeleonPunch:'charmeleon-puno-sheet.webp',charmeleonBlast:'charmeleon-llamarada-sheet.webp',
 charizardPunch:'charizard-puno-sheet.webp',charizardBlast:'charizard-llamarada-sheet.webp'
})){
 const im=new Image();im.src=base+file;sheets[key]=im;
}
// CHARM_FX_V7: llama continua y símbolo de fuego fijo (previas aprobadas).
const fireSmooth=x=>{x=CLAMP(x);return x*x*(3-2*x)};
function fixedFlame(ctx,o,b,t){
 const age=t;if(age<0)return;
 const power=.85+.15*fireSmooth(age/25);
 if(power<.002)return;
 const dx=b.x-o.x,dy=b.y-o.y,angle=Math.atan2(dy,dx),dist=Math.hypot(dx,dy),len=dist*(.86+.14*fireSmooth(age/25))*(.90+.10*power);
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(angle);
 // A connected flame: its root never detaches; the edges flow toward the target.
 const phase=age*.047,n=68;
 function edge(u,side){
  const flame=(.5+.5*Math.sin(22*u-phase+side*2.7))**2.5;
  const detail=(.5+.5*Math.sin(48*u-phase*1.43+side*4))**3;
  const taper=Math.pow(Math.max(0,1-u),.48),spread=(2+23*Math.pow(u,.78))*taper*power;
  const tipFlare=spatialPeak(u,.77,.13)*4.0;
  return (spread*(.77+.52*flame+.15*detail)+tipFlare)*Math.min(1,.15+u*8);
 }
 function spatialPeak(u,c,w){return Math.max(0,1-Math.abs(u-c)/w)}
 const center=u=>Math.sin(17*u-phase*.8)*1.6*u*(1-u)*power;
 // The end of the jet is part of the very same filled path. Its top edge
 // bends up on contact and its lower edge flows down, like flame deflecting
 // against a surface, not like several separate flames pasted over the sprite.
 function body(f,color,length,offset=0){
  const shoulder=.83,L=len*length,scale=f*power;
  const lift=(10.5+3.5*Math.sin(phase*1.18)+1.4*Math.sin(phase*2.7))*scale;
  const run=(3.5+2.2*Math.sin(phase*.82+1))*scale;
  const lower=(6.0+2.5*Math.sin(phase*1.1+2.6))*scale;
  const x=L*shoulder,ey=center(shoulder)-edge(shoulder,0)*f+offset,by=center(shoulder)+edge(shoulder,1)*f+offset;
  ctx.beginPath();
  for(let i=0;i<=n;i++){const u=i/n*shoulder,xx=L*u,y=center(u)-edge(u,0)*f+offset;if(i===0)ctx.moveTo(xx,y);else ctx.lineTo(xx,y);}
  // All curves join seamlessly to the sampled moving edges.
  ctx.bezierCurveTo(x+L*.045,ey-1.6*scale,L*.94,-lift*.8,L+run,-lift);
  ctx.bezierCurveTo(L+run*.48,-lift*.55,L*1.035,-lift*.40,L*1.04,-lift*.13);
  ctx.bezierCurveTo(L*1.055,-lift*.02,L*.985,lower*.60,L+run*.62,lower);
  ctx.bezierCurveTo(L*.94,lower*.95,L*.91,by*.88,x,by);
  for(let i=n-1;i>=0;i--){const u=i/n*shoulder;ctx.lineTo(L*u,center(u)+edge(u,1)*f+offset);}
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 body(1,'#bd3c20',1.04);body(.84,'#ee5926',1.015);body(.66,'#ff912a',.995);body(.41,'#ffd64b',.94);body(.18,'#fff2a1',.84);
 // Internal hot streaks travel inside the flame, without splitting the silhouette.
 ctx.globalAlpha=.72*power;
 for(let i=0;i<5;i++){
  const u=(age/130+i*.2)%1;if(u<.10||u>.88)continue;
  const x=len*u,y=center(u)+Math.sin(i*2.9+age*.04)*edge(u,i%2)*.24;
  ctx.beginPath();ctx.moveTo(x-3,y);ctx.quadraticCurveTo(x+2,y-2.1,x+9,y-.5);ctx.quadraticCurveTo(x+4,y+1.5,x-3,y);ctx.fillStyle=i%2?'#ffb239':'#fff4af';ctx.fill();
 }

 ctx.restore();
}
// A little reflected light, without any extra flame or particle shape.
function contactLight(ctx,b,age,dir){
 const start=fireSmooth(age/70),x=b.x-dir*4,y=b.y+3;
 ctx.save();ctx.translate(x,y);
 const glow=ctx.createRadialGradient(0,0,1,0,0,20);
 glow.addColorStop(0,'rgba(255,195,74,.21)');glow.addColorStop(.55,'rgba(255,119,35,.08)');glow.addColorStop(1,'rgba(255,102,24,0)');
 ctx.globalAlpha=start;ctx.fillStyle=glow;ctx.fillRect(-21,-21,42,42);ctx.restore();
}
function drawVortex(ctx,target,radiusX,radiusY,elapsed){
 const tau=Math.PI*2;
function ring(a,rx,ry,span,thick,fill,t,layer=1){
 // Continuous flame ribbon. The same curved silhouette deforms both
 // colour bands; the fire is born from the rim, not separate sprites.
 const n=144;
 const wave=(u)=>{
  let w=0;
  for(let i=0;i<5;i++){
   const center=(i+1)/6+.023*Math.sin(i*2.7),d=(u-center)/.115;
   const bulb=Math.max(0,1-Math.abs(d+(d<0?.12:-.04)));
   const pulse=.35+.65*Math.pow(.5+.5*Math.sin(t*(.95+i*.07)+i*2.37),1.35);
   w+=Math.pow(bulb,1.3)*pulse*(.74+.11*(i%3));
  }
  return w;
 };
 ctx.beginPath();
 for(let side=0;side<2;side++)for(let i=0;i<=n;i++){
  const u=side?1-i/n:i/n,angle=a+span*u,sy=Math.sin(angle),cx=Math.cos(angle);
  const end=Math.pow(Math.sin(Math.PI*u),.6);
  const motion=wave(u),wiggle=.12*Math.sin(u*19)*Math.sin(t+u*5)+.07*Math.sin(u*37)*Math.cos(t*1.7);
  const w=thick*end*(1+wiggle);
  const r=1+(side?-1:1)*w;
  // Upper-facing edge stretches vertically. Lower arc's inner edge
  // also crests upwards, while its ground contact remains in place.
  const exposed=side?Math.max(0,sy):Math.max(0,-sy);
  const edgeWeight=.20+.80*exposed;
  const h=ry*.19*motion*end*edgeWeight*layer;
  const lateral=rx*.042*motion*end*cx*layer*(side?-.50:1);
  const x=rx*r*cx+lateral;
  const y=ry*r*sy-h;
  if(side===0&&i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 }
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
// Each flame has a fixed root and a different lifetime; only the tip stretches
// upwards and curls, like a small flame fed by the surrounding fire.
function livingTongue(x,y,w,h,lean,phase,scale,age){
 const cycle=190+((phase*47)%110),u=((age+phase*61)%cycle)/cycle;
 const life=Math.pow(Math.sin(Math.PI*u),1.2),height=h*(.12+.88*life)*scale;
 const width=w*(.57+.43*Math.sin(Math.PI*u))*scale;
 const curl=lean*scale*(.35+.65*u)+Math.sin(u*6+phase)*width*.36;
 function layer(f,fill){
  ctx.beginPath();ctx.moveTo(x-width*f,y+2*scale);
  ctx.bezierCurveTo(x-width*f*1.12,y-height*.36*f,x+curl*.4-width*f*.12,y-height*.58*f,x+curl*f,y-height*f);
  ctx.bezierCurveTo(x+curl*f-width*.15,y-height*.68*f,x+width*f*1.10,y-height*.42*f,x+width*f*.73,y-2*scale);
  ctx.quadraticCurveTo(x+width*.19,y+4*scale,x-width*f,y+2*scale);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 }
 layer(1,'#e55a22');layer(.77,'#ff9b32');layer(.48,'#ffe062');
}
function vortex(t){
 const age=t-525;if(age<0||age>770)return;
 const q=CLAMP(age/770),grow=.25+.75*fireSmooth(age/165),fade=fireSmooth(age/80)*(1-fireSmooth((age-360)/410)),rx=radiusX*grow,ry=radiusY*grow,flameTime=age*.016;
 ctx.save();ctx.translate(target.x,target.y);
 ctx.globalAlpha=fade*.26;ctx.fillStyle='#ff671c';ctx.beginPath();ctx.ellipse(0,0,rx*1.08,ry*1.06,0,0,tau);ctx.fill();
 ctx.globalAlpha=fade;
 for(let i=0;i<3;i++){const a=.99+i*tau/3, f=flameTime+i*2.1;ring(a,rx*1.025,ry*1.025,2.0,.10,'#d95124',f,1);ring(a,rx*1.01,ry*1.01,2.0,.067,'#ff9630',f,.82);ring(a,rx,ry,2.0,.036,'#ffd56a',f,.62);}
 // The inside is one connected, branching flame crest, not rotating spokes.
 const flick=Math.sin(age*.031)*.65+Math.sin(age*.071)*.35,left=Math.sin(age*.036+1.1)*.7+Math.sin(age*.079)*.3,right=Math.sin(age*.028+2.4)*.7+Math.sin(age*.064+1.6)*.3,top=Math.sin(age*.043+.8)*.7+Math.sin(age*.081)*.3;
 ctx.save();ctx.translate(0,-2*grow);ctx.scale(rx*.82/100,ry*.80/72);
 function crest(scale,fill,shift=0){
  ctx.save();ctx.translate(0,shift);ctx.scale(scale,scale);
  ctx.beginPath();
  ctx.moveTo(-2,-69+top*3);
  ctx.bezierCurveTo(10+top*2,-71+top*2,22,-56,16,-44);
  ctx.bezierCurveTo(13,-35,31,-31,47,-36);
  ctx.bezierCurveTo(60,-40,69,-37,83+right*2,-49+right*5);
  ctx.bezierCurveTo(90,-46,88,-35,77,-28);
  ctx.bezierCurveTo(68,-21,72,-13,95,-18);
  ctx.bezierCurveTo(88,-4,68,0,49,-6);
  ctx.bezierCurveTo(37,-9,23,-7,26,3);
  ctx.bezierCurveTo(29,13,48,17,60,31);
  ctx.bezierCurveTo(70,43,78,43,94+right*2,34-flick*4);
  ctx.bezierCurveTo(89,52,68,60,53,56);
  ctx.bezierCurveTo(35,52,15,37,5,21);
  ctx.bezierCurveTo(-3,34,-23,54,-38,58);
  ctx.bezierCurveTo(-60,64,-84,53,-94+left*2,37+left*5);
  ctx.bezierCurveTo(-78,44,-58,42,-49,30);
  ctx.bezierCurveTo(-38,16,-22,13,-21,3);
  ctx.bezierCurveTo(-19,-8,-35,-5,-49,-4);
  ctx.bezierCurveTo(-65,0,-83,-5,-96,-19);
  ctx.bezierCurveTo(-77,-14,-65,-20,-65,-28);
  ctx.bezierCurveTo(-66,-36,-78,-39,-83+left*2,-48-left*5);
  ctx.bezierCurveTo(-65,-42,-51,-37,-39,-39);
  ctx.bezierCurveTo(-23,-42,-8,-44,-12,-53);
  ctx.bezierCurveTo(-16,-60,-5,-64,-2,-69+top*3);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore();
 }
 const flameRoots=[[-76,-41,6,17,-6],[-46,-38,6,13,5],[-9,-57,8,17,-5],[10,-61,7,18,6],[44,-36,6,13,-4],[76,-41,6,17,5],[-71,41,7,16,-7],[69,42,7,16,6]];
 flameRoots.forEach(([x,y,w,h,l],i)=>livingTongue(x,y,w,h,l,i+24,1,age));
 crest(1.06,'#d95124',2);
 crest(1,'#ff9b32',0);
 crest(.89,'#ffdc56',-1);
 crest(.72,'#fff0a1',-3);
 ctx.restore();
 // Sparks rise individually from fixed points on the fire.
 for(let i=0;i<21;i++){const u=(q*1.28+i*.161)%1,a=i*2.39996,r=.35+.64*((i*7%19)/19);let x=Math.cos(a)*rx*r+3*Math.sin(u*4+i),y=Math.sin(a)*ry*r-16*u;ctx.globalAlpha=fade*Math.sin(Math.PI*u)*.85;ctx.fillStyle=i%3?'#ffb94b':'#fff1b1';let s=2+(i%3)*1.1;ctx.fillRect(x,y,s,s);}

 ctx.restore();
}

 vortex(elapsed);
}

let groundCanvas=null, groundCtx=null;
function removeFireGround(){
  groundCanvas?.remove();groundCanvas=null;groundCtx=null;
}
function prepareFireGround(){
  const arena=document.querySelector('#juegoContainer .arena-row');
  if(!arena)return null;
  if(groundCanvas?.parentNode!==arena){
    removeFireGround();
    groundCanvas=document.createElement('canvas');
    groundCanvas.className='vfx-llamarada-suelo';
    groundCanvas.setAttribute('aria-hidden','true');
    groundCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1';
    groundCtx=groundCanvas.getContext('2d');
    if(!groundCtx){removeFireGround();return null}
    arena.appendChild(groundCanvas);
  }
  const r=groundCanvas.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  const d=Math.min(2,Math.max(.7,(window.devicePixelRatio||1)*(window._resolucionRenderFactor||1)));
  const w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(groundCanvas.width!==w||groundCanvas.height!==h){groundCanvas.width=w;groundCanvas.height=h;}
  groundCtx.setTransform(1,0,0,1,0,0);groundCtx.clearRect(0,0,w,h);
  groundCtx.setTransform(w/r.width,0,0,h/r.height,-r.left*w/r.width,-r.top*h/r.height);
  return groundCtx;
}
function basicStillValid(j){
  const u=j.u,target=j.targets[0];
  if(!alive(u)||!alive(target)||u._filaGlobal!==j.fila||u._colGlobal!==j.col)return false;
  if(u._dragoniteEnVuelo||u._mewTeleportPending||u._descansoHasta>performance.now()||(!u.inmuneImpedimentos&&(u.frozen||(u._controlSlows||[]).some(e=>e.bloquea&&e.hasta>performance.now()))))return false;
  if(typeof distanciaEnRango==='function'){
    const rango=typeof esPokemonMelee==='function'&&esPokemonMelee(u)?1:(typeof obtenerRangoAtaque==='function'?obtenerRangoAtaque(u):1);
    if(!distanciaEnRango(u,target,rango))return false;
  }
  return true;
}

const active=[],casts=new Map();
let root,svg,group,canvas,ctx,raf=0,style,layout=null;
const defs='<defs><radialGradient id=" purple"><stop stop-color="#d8a1f2"/><stop offset=".35" stop-color="#b975ec"/><stop offset=".7" stop-color="#7042b5"/><stop offset="1" stop-color="#482670"/></radialGradient><radialGradient id="poisonCharge"><stop stop-color="#d1a2ed" stop-opacity=".4"/><stop offset="1" stop-color="#a44ed3" stop-opacity="0"/></radialGradient><radialGradient id="charge"><stop stop-color="#d9f5a1" stop-opacity=".3"/><stop offset="1" stop-color="#94d35a" stop-opacity="0"/></radialGradient><radialGradient id="solarHalo"><stop offset="0" stop-color="#f8f6ac" stop-opacity=".8"/><stop offset=".5" stop-color="#9fe76a" stop-opacity=".30"/><stop offset="1" stop-color="#a8e971" stop-opacity="0"/></radialGradient><radialGradient id="solarCore" cx=".35" cy=".35"><stop stop-color="#ffffea"/><stop offset=".3" stop-color="#f7f5a1"/><stop offset=".72" stop-color="#bdec73"/><stop offset="1" stop-color="#80d948"/></radialGradient></defs>'.replace('id=" purple"','id="purple"').replace(/id="/g,'id="vfx-nuevo-');
const name=u=>u?.pokemon?.nombre||'';
const id=u=>Number(u?.pokemon?.spriteId??u?.pokemon?.id);
const visualId=u=>Number(u?.spriteIdAlternativo||id(u));
// Coordenadas relativas al cuerpo visible: las familias usan el mismo
// efecto, pero cada evolución conserva su imagen y anatomía.
const plantAnchors={
 Bulbasaur:{bulb:[-.21,-.25],vine:[.02,-.05]},
 Ivysaur:{bulb:[.04,-.29],vine:[.22,-.12]},
 Venusaur:{bulb:[.04,-.30],vine:[.24,-.07]}
};
const fireAnchors={
 Charmander:{mouth:[.17,-.14],fist:[.26,.15]},
 Charmeleon:{mouth:[.18,-.20],fist:[.33,.13]},
 // Cabeza baja respecto a las alas del sprite de Charizard (133 × 140).
 Charizard:{mouth:[.30,-.045],fist:[.26,.10]}
};
// Atlas originales obtenidos de los cuatro GIF entregados. Cada pose se
// alinea por el cuerpo y los pies del sprite de su propia especie. Las
// coordenadas de mano/boca se estiman sobre los fotogramas de contacto.
const evolutionFire={
 Charmeleon:{id:5,x:93.5,feet:163,w:51,h:76,nw:.85,nh:.97,nf:.485,
   punch:{key:'charmeleonPunch',frames:60,points:[[15,57,127],[20,52,129],[23,74,139],[28,74,140],[36,73,140],[44,74,137]]},
   blast:{key:'charmeleonBlast',frames:74,hold:48,points:[[12,77,112],[18,82,111],[20,80,113],[24,80,116],[32,80,117],[48,80,117]]}},
 Charizard:{id:6,x:104,feet:150,w:114,h:122,nw:.94,nh:.84,nf:.443,
   punch:{key:'charizardPunch',frames:61,points:[[15,82,113],[20,77,132],[24,59,145],[28,62,149],[36,66,144],[44,77,135]]},
   blast:{key:'charizardBlast',frames:63,hold:42,points:[[12,80,92],[16,80,121],[20,69,111],[24,65,112],[32,61,110],[42,61,110]]}}
};
function evoRig(p,e){
 const sc=Math.min(p.w*e.nw/e.w,p.h*e.nh/e.h);
 return {sc,x:e.x,y:e.feet-p.h*e.nf/sc};
}
function atlasPoint(rig,points,f,dir,k,dx=0,dy=0){
 let i=0;while(i<points.length-2&&f>points[i+1][0])i++;
 const a=points[i],b=points[i+1],q=CLAMP((f-a[0])/(b[0]-a[0]));
 return {x:dir*(rig.x-lerp(a[1],b[1],q))*rig.sc/k+dx,
         y:(lerp(a[2],b[2],q)-rig.y)*rig.sc/k+dy};
}
function blastFrame(clip,t){
 if(t<300)return Math.floor(lerp(0,20,CLAMP(t/300)));
 if(t<820)return Math.floor(lerp(20,clip.hold,CLAMP((t-300)/520)));
 return Math.min(clip.frames-1,Math.floor(lerp(clip.hold,clip.frames-1,CLAMP((t-820)/500))));
}
function nativeAnchor(p,k,dir,point){
 const flip=Number(p.sp?.style?.getPropertyValue?.('--sprite-flip'));
 const nativeRight=typeof window._spriteMiraDerecha==='function'&&window._spriteMiraDerecha(Number(p.sp?.dataset?.spriteId));
 const facing=flip===1||flip===-1?(nativeRight?flip:-flip):dir;
 return {x:facing*p.w*point[0]/k,y:p.h*point[1]/k};
}
const shiny=u=>!!(u?.esShiny||u?.shiny||u?.pokemon?.esShiny||u?.pokemon?.shiny);
const alive=u=>!!u&&!u.muerto&&!(typeof u.hp==='number'&&u.hp<=0);
function position(u,cell){
 if(!cell && typeof obtenerPosicionUnidadActual==='function')cell=obtenerPosicionUnidadActual(u)?.elemento;
 if(!cell?.isConnected)return null;
 let sp=cell.querySelector('.unit-sprite');
 if(sp?.dataset?.spriteId && Number(sp.dataset.spriteId)!==visualId(u))sp=null;
 const r=(sp||cell).getBoundingClientRect();
 const cr=cell.getBoundingClientRect();
 if(!r.width||!r.height||!cr.width||!cr.height)return null;
 const w=Math.min(r.width,r.height*(sp?.naturalWidth&&sp?.naturalHeight?sp.naturalWidth/sp.naturalHeight:1));
 const h=Math.min(r.height,r.width*(sp?.naturalWidth&&sp?.naturalHeight?sp.naturalHeight/sp.naturalWidth:1));
 return {x:r.left+r.width/2,y:r.top+r.height/2,w,h,sp,cell,cx:cr.left+cr.width/2,cy:cr.top+cr.height/2,k:CLAMP(Math.max(w,h)/72,.32,2)};
}
// Ajuste por píxeles opacos: el atlas contiene mucho margen transparente y
// no puede escalarse usando solo el tamaño de su lienzo. Medir el cuerpo de
// reposo y el sprite real una vez por lanzamiento, sin recalcular por frame.
const whipAtlasBounds=new WeakMap();
function alphaBox(img,x,y,w,h){
 try{
  if(!w||!h||w>2048||h>2048)return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;
  g.drawImage(img,x,y,w,h,0,0,w,h);
  const bytes=g.getImageData(0,0,w,h)?.data;if(!bytes||bytes.length!==w*h*4)return null;
  let left=w,right=0,top=h,bottom=0;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(bytes[(yy*w+xx)*4+3]>16){
   left=Math.min(left,xx);right=Math.max(right,xx+1);top=Math.min(top,yy);bottom=Math.max(bottom,yy+1);
  }
  return right>left&&bottom>top?{left,right,top,bottom,w:right-left,h:bottom-top}:null;
 }catch(e){return null;}
}
function fitWhipBody(u,cell,atlas=sheets.whip){
 const p=position(u,cell),sp=p?.sp;
 if(!sp||!atlas?.naturalWidth||!sp.naturalWidth||!sp.naturalHeight)return null;
 let body=whipAtlasBounds.get(atlas);
 if(!body){body=alphaBox(atlas,0,0,192,192);if(body)whipAtlasBounds.set(atlas,body);}
 const native=alphaBox(sp,0,0,sp.naturalWidth,sp.naturalHeight);
 if(!body||!native)return null;
 const w=native.w*p.w/sp.naturalWidth,h=native.h*p.h/sp.naturalHeight;
 const sc=Math.min(w/body.w,h/body.h);
 if(!Number.isFinite(sc)||sc<=0)return null;
 const rect=sp.getBoundingClientRect();
 const nativeBottom=rect.height/2-p.h+p.h*native.bottom/sp.naturalHeight;
 return {sc,x:(body.left+body.right)/2,y:body.bottom-nativeBottom/sc};
}
function areaPoint(c){
 if(!c||!Number.isInteger(c.fila)||!Number.isInteger(c.col)||c.fila<0||c.fila>4||c.col<0||c.col>7)return null;
 const grid=document.getElementById?.(c.col<=3?'playerBoard':'enemigoBoard');
 const el=grid?.children?.[c.fila*4+c.col%4];
 const r=el?.getBoundingClientRect?.();
 return r?.width&&r?.height?{x:r.left+r.width*.5,y:r.top+r.height*.66,w:r.width,h:r.height}:null;
}
function impactCell(p){
 const r=p.cell?.getBoundingClientRect?.();
 return r?.width&&r?.height?{x:r.left+r.width*.5,y:r.top+r.height*.66,w:r.width,h:r.height}:
     {x:p.cx,y:p.cy,w:p.w,h:p.h};
}
function mount(){
 if(root?.isConnected)return true;
 const parent=document.fullscreenElement||document.webkitFullscreenElement||document.body;
 if(!parent)return false;
 if(!style){style=document.createElement('style');style.textContent='.vfx-nuevo-oculto{visibility:hidden!important}html body #juegoContainer .board-cell.vfx-nuevo-embestida{overflow:visible!important;z-index:25!important}.vfx-combate-nuevo{position:fixed;inset:0;pointer-events:none!important;z-index:99989;overflow:hidden}.vfx-combate-nuevo>canvas,.vfx-combate-nuevo>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none!important}';document.head.appendChild(style);}
 root=document.createElement('div');root.className='vfx-combate-nuevo';root.setAttribute('aria-hidden','true');
 canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(!ctx){root=null;return false;}
 svg=document.createElementNS(NS,'svg');svg.innerHTML=defs;group=document.createElementNS(NS,'g');svg.appendChild(group);
 root.append(canvas,svg);parent.appendChild(root);layout=null;return true;
}
function resize(){
 const w=window.innerWidth,h=window.innerHeight,d=Math.min(2,Math.max(.7,(window.devicePixelRatio||1)*(window._resolucionRenderFactor||1)));
 if(!layout||layout.w!==w||layout.h!==h||layout.d!==d){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);svg.setAttribute('viewBox','0 0 '+w+' '+h);layout={w,h,d};
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
}
function unhide(j){
 if(j.hidden){delete j.hidden.__vfxVisualOffset;j.hidden.classList.remove('vfx-nuevo-oculto');j.hidden=null;}
}
// Restaurar únicamente el desplazamiento visual que pertenece a este VFX.
function resetNativeMotion(j){
 const m=j.motion;if(!m)return;
 if(m.sp.style.translate===m.applied)m.sp.style.translate=m.original;
 m.cell.classList.remove('vfx-nuevo-embestida');
 j.motion=null;
}
function shiftNative(j,p,dx,dy,k){
 if(!p.sp?.style||(!dx&&!dy))return {x:0,y:0};
 const sp=p.sp,cell=p.cell,before=sp.getBoundingClientRect();
 const original=sp.style.translate||'';
 cell.classList.add('vfx-nuevo-embestida');
 // Translate is independent from transform (orientation, scale, GIF and feedback).
 const scaleX=cell.offsetWidth?cell.getBoundingClientRect().width/cell.offsetWidth:1;
 const scaleY=cell.offsetHeight?cell.getBoundingClientRect().height/cell.offsetHeight:1;
 sp.style.translate=dx*k/(scaleX||1)+'px '+dy*k/(scaleY||1)+'px';
 j.motion={sp,cell,original,applied:sp.style.translate};
 const after=sp.getBoundingClientRect();
 return {x:(after.left-before.left)/k,y:(after.top-before.top)/k};
}
function finish(j){
 resetNativeMotion(j);
 unhide(j);
 if(casts.get(j.u)===j)casts.delete(j.u);
 j.done=true;
}
function clear(){
 for(const j of active)finish(j);
 active.length=0;casts.clear();removeFireGround();if(raf)cancelAnimationFrame(raf);raf=0;
 if(root){root.remove();root=null;layout=null;}
}
function ready(key){return sheets[key]?.complete&&sheets[key]?.naturalWidth>0;}
function sprite(j,key,p,frame,dir,sc,bodyX,bodyY,crop=0,dx=0,dy=0){
 if(j.sheet!==key||shiny(j.u)||visualId(j.u)!==id(j.u)||!ready(key)||!p.sp){unhide(j);return;}
 const im=sheets[key], rows=Math.floor(im.naturalHeight/192),cols=Math.floor(im.naturalWidth/192);
 if(!rows||!cols)return;
 frame=Math.max(0,Math.min(cols*rows-1,Math.floor(frame)));
 if(j.hidden!==p.sp){unhide(j);j.hidden=p.sp;j.hidden.classList.add('vfx-nuevo-oculto');}
 p.sp.__vfxVisualOffset={x:dx,y:dy};
 ctx.save();ctx.translate(p.x+dx,p.y+dy);ctx.scale(dir>0?-1:1,1);ctx.imageSmoothingEnabled=false;
 const sw=192-crop;
 ctx.drawImage(im,(frame%cols)*192+crop,Math.floor(frame/cols)*192,sw,192,(crop-bodyX)*sc,-bodyY*sc,sw*sc,192*sc);
 ctx.restore();
}
function render(j,elapsed){
 resetNativeMotion(j);
 const p=alive(j.u)?position(j.u):null;
 if(!p){unhide(j);if(j.type!=='projectile')return ''; }
 const a=p||j.a,k=j.k;
 if(j.sheet&&(shiny(j.u)||visualId(j.u)!==id(j.u)||name(j.u)!==j.species||!a.sp)){unhide(j);j.sheet=null;}
 // Use current target while alive; preserve last impact position if killed by the existing engine.
 const bs=j.targets.map((u,i)=>{const pp=alive(u)?position(u):null;if(pp)j.points[i]=pp;return j.points[i];});
 const b=bs[0]||j.b;
 const local=v=>({x:(v.x-a.x)/k,y:(v.y-a.y)/k});
 const target=local(b),dir=target.x>=0?1:-1;
 if(j.type==='projectile'){
    const p0=j.a,p1=b,d=j.data,sgn=p1.x>=p0.x?1:-1;
    const start={x:sgn*Math.min(p0.w*.5+3,p0.h*d.anchor[0])/k,y:(p0.h*(d.anchor[1]-.5))/k};
    const end={x:(p1.x-p0.x)/k,y:(p1.y-p0.y)/k};
    ctx.save();ctx.translate(p0.x,p0.y);ctx.scale(k,k);projectiles.draw(ctx,d,start,end,elapsed,j.flight);ctx.restore();return '';
 }
 // A special effect is deliberately shorter than in the preview: combat logic does not wait for VFX.
 let s='';
 const A={x:0,y:0};
 if(j.type==='latigo'){
    const t=elapsed*750/j.impactMs;
    const frame=Math.min(37,Math.floor(t/30));
    const furthest=bs.reduce((x,v)=>Math.hypot(v.x-a.x,v.y-a.y)>Math.hypot(x.x-a.x,x.y-a.y)?v:x,b);
    const B=local(furthest);if(Math.abs(B.x)<.001)B.x=.001*dir;
    const rig=j.whipRig,useSheet=j.sheet==='whip'&&a.sp&&rig;
    if(useSheet)sprite(j,'whip',a,frame,dir,rig.sc,rig.x,rig.y,frame>=21&&frame<=25?62:0);
    const origin=useSheet?null:nativeAnchor(a,k,dir,plantAnchors[name(j.u)].vine);
    s+=whip.lashVines(A,B,t,frame,whip.lashReach(t),origin,useSheet?{scale:rig.sc/k,x:rig.x,y:rig.y}:null);
    for(const v of bs){const q=local(v);s+=whip.naturalImpact(q.x,q.y-7,t-750,dir);}
 }else if(j.type==='lodo'){
    const t=elapsed*2.35,n=name(j.u);
    let o;
    if(plantAnchors[n]){
        if(j.sheet==='sludge'&&a.sp){
            const f=Math.min(65,Math.floor(t/30));sprite(j,'sludge',a,f,dir,1.48*k,97,139);
            o={x:dir*2.96,y:-41.44};
        }else o=nativeAnchor(a,k,dir,plantAnchors[n].bulb);
    }else if(n==='Haunter')o={x:dir*a.w*.29/k,y:a.h*.24/k};
    else o={x:dir*a.w*.11/k,y:a.h*.05/k};
    s+=sludge.chargeFX(o.x,o.y+8,t,true)+sludge.projectile(o,target,t);
    for(let i=0;i<bs.length;i++){const q=local(bs[i]);s+=sludge.sludgeImpact(q.x,q.y,t-1065-i*100);}
 }else if(j.type==='solar'){
    const t=elapsed*2.45,pose=solar.solarPose(A,dir,t),useSheet=j.sheet==='sludge'&&a.sp;
    const o=useSheet?pose.origin:nativeAnchor(a,k,dir,plantAnchors[name(j.u)].bulb);
    if(useSheet)sprite(j,'sludge',a,pose.frame,dir,1.48*k,97,139);
    const far=local(bs.reduce((x,v)=>Math.hypot(v.x-a.x,v.y-a.y)>Math.hypot(x.x-a.x,x.y-a.y)?v:x,b));
    // Original straight beam: axis follows the line of cells, with no downward bend.
    const angle=useSheet?Math.atan2(far.y,far.x):Math.atan2(far.y-o.y,far.x-o.x),distance=Math.max(20,Math.hypot(far.x-o.x,far.y-o.y)+23);
    s+=solar.solarCharge(o,t);
    s+='<g transform="translate('+R(o.x)+' '+R(o.y)+') rotate('+R(angle*180/Math.PI)+')">'+solar.solarBeam(A,distance,t,1)+'</g>';
    for(let i=0;i<bs.length;i++){
      const q=local(bs[i]),projection=(q.x-o.x)*Math.cos(angle)+(q.y-o.y)*Math.sin(angle);
      s+=solar.solarImpact(o.x+projection*Math.cos(angle),o.y+projection*Math.sin(angle),t-1080-i*90);
    }
 }else if(j.type==='llamarada'){
    const evo=evolutionFire[name(j.u)],clip=evo?.blast;
    let o=nativeAnchor(a,k,dir,fireAnchors[name(j.u)].mouth);
    if(clip&&j.sheet===clip.key&&a.sp){
       const rig=evoRig(a,evo),f=blastFrame(clip,elapsed);
       sprite(j,clip.key,a,f,dir,rig.sc,rig.x,rig.y);
       o=atlasPoint(rig,clip.points,f,dir,k);
    }else if(j.sheet==='breath'&&a.sp){
       const pose=fire.pose('flame',elapsed*FLAME_TIMELINE_RATE,A,dir);
       sprite(j,'breath',a,pose.frame,dir,pose.S*k,91,136);
       o=fire.anchor(pose,'flame');
    }
    const center=(j.area[0]&&areaPoint(j.area[0]))||j.impactPoints[0],dest=local(center);
    // Fijar la explosión a las casillas seleccionadas al ejecutar la ulti,
    // aunque la unidad objetivo se haya movido o haya muerto después.
    s+=fire.blastOrb(o,dest,elapsed);
    const locations=j.area.length?j.area.map(c=>areaPoint(c)).filter(Boolean):[];
    if(name(j.u)==='Charmander'&&groundCtx&&center){
       const tiles=locations.length?locations:j.impactPoints;
       const rx=Math.max(center.w*.64,...tiles.map(v=>Math.abs(v.x-center.x)+v.w*.45));
       const ry=Math.max(center.h*.57,...tiles.map(v=>Math.abs(v.y-center.y)+v.h*.42));
       drawVortex(groundCtx,{x:center.x,y:center.y},rx,ry,elapsed);
    }else if(locations.length){
       for(const v of locations){
          const q=local(v),main=Math.hypot(v.x-center.x,v.y-center.y)<2;
          s+=fire.blastGround(q.x,q.y,elapsed,v.w/k,v.h/k,main);
       }
    }else{
       // Respaldo si no hay acceso a las casillas (por ejemplo, una vista
       // antigua o la prueba aislada): impacto en cada objetivo conocido.
       for(const [i,v] of j.impactPoints.entries()){
          const q=local(v);s+=fire.blastGround(q.x,q.y,elapsed,v.w/k,v.h/k,i===0);
       }
    }
 }else if(j.type==='charmander-basico'){
    // CHARM_FX_V8: postura visual V6; nunca cambia casilla ni tamaño durante el ataque.
    const frames=[29,30,31,32,31,30],frame=frames[Math.floor(elapsed/74)%frames.length];
    const rect=a.cell.getBoundingClientRect(),vs=Math.min(rect.width/88,rect.height/106);
    const fx=b.cx-a.cx,fy=b.cy-a.cy,distance=Math.hypot(fx,fy)||1;
    const axis=Math.abs(fx)<rect.width*.12?'vertical':Math.abs(fy)<rect.height*.12?'horizontal':'diagonal';
    const face=axis==='vertical'?1:dir, useSheet=j.sheet==='breath'&&a.sp&&ready('breath');
    const sc=Math.min(a.w/51,a.h/70),feet=a.sp?a.sp.getBoundingClientRect().bottom:a.y+a.h/2;
    const anchors={29:[[80.6,134.1],[83.1,137.6]],30:[[81.1,134.2],[83.7,138]],31:[[80.8,134.2],[83.3,137.9]],32:[[80.6,134],[83.1,137.7]]};
    const mouth=axis==='horizontal'?[frame<30?77:78,133]:anchors[frame][fy<0?0:1];
    let o=useSheet?{x:face*(91-mouth[0])*sc/k,y:(feet-a.y+(mouth[1]-164)*sc)/k}:nativeAnchor(a,k,face,fireAnchors[name(j.u)].mouth);
    const dest={x:target.x+face*(axis==='vertical'?10:2)*vs/k,y:target.y-5*vs/k};
    const verticalShift=axis==='vertical'?-12*vs:0;
    const ux=fx/distance,uy=fy/distance,vx=(dest.x-o.x)*k-verticalShift,vy=(dest.y-o.y)*k;
    const projection=vx*ux+vy*uy,perp2=Math.max(0,vx*vx+vy*vy-projection*projection);
    const desired=axis==='diagonal'?62*vs:axis==='vertical'?Math.max(0,projection-Math.sqrt(Math.max(0,(72*vs)**2-perp2))):0;
    const ease=fireSmooth(elapsed/190),lean=Math.min(desired,Math.max(0,distance-52*vs))*ease;
    const dx=ux*lean+verticalShift*ease,dy=uy*lean;
    if(useSheet){
       sprite(j,'breath',a,frame,face,sc,91,164-(feet-a.y)/sc,0,dx,dy);
       o.x+=dx/k;o.y+=dy/k;
    }else{
       const moved=shiftNative(j,a,dx/k,dy/k,k);o.x+=moved.x;o.y+=moved.y;
    }
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(k,k);
    fixedFlame(ctx,o,dest,elapsed);contactLight(ctx,target,elapsed,face);
    ctx.restore();
 }else{
    const mode=j.type==='puno'?'punch':'flame';
    const t=elapsed*(mode==='punch'?1.9:FLAME_TIMELINE_RATE*(mode==='basic'?2:1));
    const pose=fire.pose(mode,t,A,dir);
    if(mode==='punch'){
       const f=pose.shift/82,dist=Math.hypot(target.x,target.y)||1;
       const advance=Math.max(0,dist-25)*f;
       const dx=target.x/dist*advance,dy=target.y/dist*advance;
       pose.cx=dx;pose.feet+=dy;
       let o;
       const evo=evolutionFire[name(j.u)],clip=evo?.punch;
       if(clip&&j.sheet===clip.key&&a.sp){
          const rig=evoRig(a,evo),f=Math.min(clip.frames-1,Math.floor(pose.frame/65*(clip.frames-1)));
          const vertical=pose.feet-28;
          sprite(j,clip.key,a,f,dir,rig.sc,rig.x,rig.y,0,dx*k,vertical*k);
          o=atlasPoint(rig,clip.points,f,dir,k,dx,vertical);
       }else if(j.sheet==='punch'&&a.sp){
          o=fire.anchor(pose,mode);
          sprite(j,'punch',a,pose.frame,dir,pose.S*k,91,136,0,dx*k,(pose.feet-28)*k);
       }else{
          o=nativeAnchor(a,k,dir,fireAnchors[name(j.u)].fist);
          const moved=shiftNative(j,a,dx,pose.feet-28,k);
          o.x+=moved.x;o.y+=moved.y;
       }
       s+=fire.fistFlame(o,t)+fire.punchArc(o,target,dir,t)+fire.impact(target.x,target.y,t-560,true);
    }else{
       const useSheet=j.sheet==='breath'&&a.sp;
       const o=useSheet?fire.anchor(pose,mode):nativeAnchor(a,k,dir,fireAnchors[name(j.u)].mouth);
       if(useSheet)sprite(j,'breath',a,pose.frame,dir,pose.S*k,91,136);
       const strong=mode==='flame';
       const far=strong?local(bs.reduce((x,v)=>Math.hypot(v.x-a.x,v.y-a.y)>Math.hypot(x.x-a.x,x.y-a.y)?v:x,b)):target;
       const angle=Math.atan2(far.y-o.y,far.x-o.x),dist=Math.max(10,Math.hypot(far.x-o.x,far.y-o.y));
       // Misma fase de apertura, chorro continuo y cierre para los dos ataques.
       // El básico reproduce la secuencia al doble de velocidad con la mitad de grosor.
       // La longitud sigue llegando al objetivo real, sin modificar su alcance.
       s+='<g transform="translate('+R(o.x)+' '+R(o.y)+') rotate('+R(angle*180/Math.PI)+')">'+fire.fireFlow(A,{x:dist,y:0},t,690,2010,1,strong)+'</g>';
       for(const v of bs){const q=local(v);s+=fire.impact(q.x,q.y,t-900,strong);}
    }
 }
 return '<g transform="translate('+R(a.x)+' '+R(a.y)+') scale('+R(k)+')">'+s+'</g>';
}
function loop(now){
 raf=0;
 if(!root?.isConnected||(typeof combatiendo==='boolean'&&!combatiendo)||document.hidden){clear();return;}
 resize();let markup='';
 if(active.some(j=>!j.done&&j.type==='llamarada'&&name(j.u)==='Charmander'))prepareFireGround();else removeFireGround();
 for(const j of active){
  if(j.done)continue;
  const age=Math.max(0,now-j.start);
  if(age>=j.duration||(j.type==='charmander-basico'&&!basicStillValid(j))){finish(j);continue;}
  try{markup+=render(j,age);}catch(e){finish(j);console.warn('[VFX nuevo] efecto cancelado:',e);}
 }
 for(let i=active.length-1;i>=0;i--)if(active[i].done)active.splice(i,1);
 group.innerHTML=markup.replace(/url\(#/g,'url(#vfx-nuevo-');
 if(active.length)raf=requestAnimationFrame(loop);else clear();
}
function start(type,u,target,targets,opts={}){
 if(window._vfxMovimientosCerrados)return true;
 try{
  if(type!=='projectile'&&type!=='charmander-basico'){
   window.movAreas?.casillas(opts.area);
   for(const receptor of targets||[])window.movAreas?.unidad(receptor);
  }
  if(document.hidden||!alive(u)||!target)return false;
  const a=position(u,opts.origin),b=position(target,opts.target);
  if(!a||!b)return false;
  const n=name(u),data=projectiles.units[id(u)];
  const evo=evolutionFire[n];
  const key={latigo:'whip',lodo:n==='Bulbasaur'?'sludge':null,solar:'sludge',
      puno:evo?.punch.key||'punch',llamarada:evo?.blast.key||'breath',
      flame:'breath','charmander-basico':'breath'}[type];
  if(type==='projectile'&&!data)return false;
  if((type==='latigo'||type==='solar')&&!Object.hasOwn(plantAnchors,n))return false;
  if(type==='lodo'&&!Object.hasOwn(plantAnchors,n)&&!['Haunter','Gengar'].includes(n))return false;
  if(type==='charmander-basico'&&n!=='Charmander')return false;
  if(['puno','flame','charmander-basico','llamarada'].includes(type)&&!Object.hasOwn(fireAnchors,n))return false;
  // Solo usar una hoja de la especie y forma exactas. Los cuatro nuevos
  // atlas se reservan para Puño Fuego y Llamarada de sus respectivas especies;
  // shiny y alternativas conservan sus sprites con el efecto procedural.
  const ownSheet=(n==='Bulbasaur'&&id(u)===1)||(n==='Charmander'&&id(u)===4)||
      (evo?.id===id(u)&&['puno','llamarada'].includes(type));
  let sheet=ownSheet&&visualId(u)===id(u)&&!shiny(u)&&key&&ready(key)?key:null;
  const whipRig=type==='latigo'&&sheet==='whip'?fitWhipBody(u,a.cell):null;
  // Sin medición fiable, conservar el sprite original y animar solo la liana.
  if(type==='latigo'&&!whipRig)sheet=null;
  if(!mount())return false;
  const old=casts.get(u);
  if(type==='charmander-basico'&&old&&!old.done){
   if(old.type!=='charmander-basico')return true;
   if(old.targets[0]===target&&basicStillValid(old))return true;
  }
  if(type!=='projectile'&&old)finish(old);
  const ts=[target,...(targets||[]).filter(v=>v&&v!==target)];
  const points=ts.map(v=>v===target?b:position(v)).map(v=>v||b);
  const flight=CLAMP(Math.hypot(a.x-b.x,a.y-b.y)*.78,250,540);
  const impactMs=Math.max(1,opts.impactMs??690);
  const duration={projectile:flight+250,latigo:Math.max(1120,impactMs*1.6),lodo:1385,solar:1150,puno:850,llamarada:1380,flame:FLAME_DURATION_MS,'charmander-basico':Infinity}[type];
  if(!duration)return false;
  const area=type==='llamarada'&&Array.isArray(opts.area)?opts.area.map(c=>({fila:c.fila,col:c.col})):[];
  const impactPoints=type==='llamarada'?points.map(impactCell):[];
  const j={type,u,species:n,a,b,k:a.k,targets:ts,points,data,flight,impactMs,start:performance.now(),duration,sheet,whipRig,area,impactPoints,fila:u._filaGlobal,col:u._colGlobal,hidden:null,motion:null,done:false};
  active.push(j);if(type!=='projectile')casts.set(u,j);
  if(!raf)raf=requestAnimationFrame(loop);
  // Látigo already applies damage at its old animation's impact. Retain the same timing
  // and ensure exactly one call even if the visual is superseded or the tab loses focus.
  if(type==='latigo'&&typeof opts.onImpact==='function')setTimeout(()=>{try{opts.onImpact();}catch(e){console.error('[VFX Látigo Cepa] onImpact:',e);}},impactMs);
  return true;
 }catch(e){console.warn('[VFX nuevo] usando efecto anterior:',e);return false;}
}
window.vfxCombateNuevo={movimiento:start,limpiar:clear,ajustarLatigo:fitWhipBody};
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
document.addEventListener('fullscreenchange',clear);
})();
