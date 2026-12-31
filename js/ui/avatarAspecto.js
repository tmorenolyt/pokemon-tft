// Personalización provisional de los dos entrenadores. Recursos propios de las láminas facilitadas.
(function(){
'use strict';
if(window.AspectoAvatar)return;
const assets=window.AspectoAvatarDatos;
if(!assets)return;
const directions=['frontal','izquierda','posterior','derecha'];
const names={hair:['Castaño (original)','Negro','Rubio','Pelirrojo','Azul','Rosa'],eyes:['Miel (original)','Azul','Verde','Negro','Rojo'],skin:['Claro (original)','Medio','Bronceado','Oscuro','Muy oscuro'],expression:['Original','Feliz','Enojado','Sorprendido','Triste','Determinado']};
const palette={hair:['#633d2c','#24262a','#eac35c','#dc7432','#3788bd','#ee7eaa'],eyes:['#b48137','#2a85d5','#309b58','#24262b','#ca364c'],skin:['#ffd4ae','#ecae7e','#c78653','#9c603e','#68402d']};
const styles={m:['Original con gorra','Despeinado','Corto clásico','Rizado','Coletilla','Rapado'],f:['Original con gorra','Coleta alta','Dos coletas','Melena larga','Corte bob','Trenzas']};
const cats=[['base','Entrenador'],['style','Peinado'],['hair','Color de pelo'],['eyes','Color de ojos'],['skin','Tono de piel'],['expression','Expresiones']];
const initial=()=>({style:0,hair:0,eyes:0,skin:0});
const ids=['aventurero','aventurera'];
const sexOf=id=>id==='aventurera'?'f':'m';
function normalizeOne(id,raw){const g=sexOf(id),v=initial();for(const k of Object.keys(v)){const n=raw?.[k];if(Number.isInteger(n)&&n>=0&&n<(k==='style'?styles[g].length:names[k].length)&&!(k==='style'&&n>0&&!hasFull(g,n)))v[k]=n}return v}
function normalizar(raw){return Object.fromEntries(ids.map(id=>[id,normalizeOne(id,raw?.[id])]))}
function hasFull(g,i){return !!assets.stylesFull[g]?.[i]}
function opciones(id,k){return k==='style'?styles[sexOf(id)]:names[k]||[]}
function disponible(id,k,i){return k==='style'?i===0||hasFull(sexOf(id),i):k!=='expression'}
const stripIndex={hair:[-1,0,1,2,3,4],eyes:[3,0,1,2,4],skin:[0,1,2,3,4],expression:[-1,0,1,2,3,4],style:[-1,0,1,2,3,4]};
// Láminas transparentes 1672×941, cuatro celdas iguales, pies alineados.
const sheetBoxes=[96,466,836,1206];
function styleBox(g,i,angle=0,face=false){return {src:assets.stylesFull[g][i],x:sheetBoxes[angle===2?3:angle===3?2:angle],y:98,w:350,h:face?310:745,sw:1672,sh:941,transparent:true}}
function crop(c,g,i,angle=0){const idx=stripIndex[c]?.[i];if(idx==null||idx<0)return null;if(c==='style'&&hasFull(g,i))return styleBox(g,i,angle,true);if(c==='style'){const x=g==='m'?[203,412,621]:[159,361,563],y=g==='m'?[143,341,539,737,935]:[135,335,535,734,934];const col=angle===2?2:angle===1||angle===3?1:0;return {src:assets.sheets[g][c],x:x[col]+4,y:y[idx]+4,w:(g==='m'?190:182)-8,h:171,sw:864,sh:1152,flip:angle===3&&g==='m'||angle===1&&g==='f'}}
const x=[53,306,559,812,1064];return {src:assets.sheets[g][c],x:x[idx]+2,y:c==='expression'?192:192,w:225,h:c==='expression'?425:385,sw:1344,sh:756}}

function miniatura(id,k,i){const g=sexOf(id),a=crop(k,g,i);if(!a)return {src:assets.portrait[g]};return k==='style'?a:{...a,h:Math.min(a.h,268)}}
const imageCache=new Map(),fullCache=new Map(),resultCache=new Map(),pending=new Map();
function load(url){if(imageCache.has(url))return imageCache.get(url);const pr=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo cargar la ilustración'));img.src=url});imageCache.set(url,pr);pr.catch(()=>imageCache.delete(url));return pr}
async function styleSprite(g,i,angle){
 const key=g+'-'+i+'-'+angle;if(fullCache.has(key))return fullCache.get(key);
 const img=await load(assets.stylesFull[g][i]),box=styleBox(g,i,angle);
 const result=document.createElement('canvas');result.width=350;result.height=745;
 result.getContext('2d').drawImage(img,box.x,box.y,box.w,box.h,0,0,350,745);
 fullCache.set(key,result);return result
}
function tint(ctx,w,h,sex,dir,full,s){if(!s.hair&&!s.eyes&&!s.skin)return;const d=ctx.getImageData(0,0,w,h),a=d.data;const front=dir==='frontal',back=dir==='posterior';const hairColors=[[0,0,0],[.64,.77,.9],[1.82,1.94,1.55],[1.7,1.17,.77],[.6,1.48,2.1],[1.85,1.28,1.69]];const skinColors=[[1,1,1],[.93,.84,.78],[.82,.70,.58],[.62,.49,.42],[.43,.34,.30]];const irisColors=[[1,1,1],[.42,.97,2.15],[.48,1.15,.72],[.48,.57,.67],[1.33,.6,.7]];
for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=(y*w+x)*4;if(a[k+3]<45)continue;const r=a[k],g=a[k+1],b=a[k+2];if(r<27)continue;let mul=null;const gr=g/r,br=b/r;const iris=front&&y>(full?132:137)&&y<(full?177:168)&&((Math.abs(x-159)<10)||(Math.abs(x-216)<9));if(s.eyes&&iris&&r>50&&r<199&&gr>.5&&gr<.92&&br<.75&&g-b>8)mul=irisColors[s.eyes];else if(s.hair&&y>=(full?18:78)&&y<(full?(sex==='f'&&(s.style===3||s.style===5)?292:218):(sex==='f'?224:202))&&r<(full?183:163)&&r>g+8&&g>b+5&&gr>.49&&gr<.91&&br>.22&&br<.76)mul=hairColors[s.hair];else if(s.skin&&r>124&&gr>.52&&gr<.88&&br>.32&&br<.84&&g>b+8&&(y>=128&&y<258&&!back||y>340&&y<495&&(x<110||x>235)||sex==='f'&&front&&y>348&&y<390&&x>142&&x<233))mul=skinColors[s.skin];if(mul){for(let j=0;j<3;j++)a[k+j]=Math.min(255,Math.round(a[k+j]*mul[j]));}}
ctx.putImageData(d,0,0)}

function keyFor(id,look,view,face){return id+':'+JSON.stringify(look)+':'+view+':'+(face?'face':'body')}
async function renderImage(id,raw,view='frontal',face=false){const g=sexOf(id),look=normalizeOne(id,raw),angle=Math.max(0,directions.indexOf(view));view=directions[angle];const key=keyFor(id,look,view,face);if(resultCache.has(key))return resultCache.get(key);if(pending.has(key))return pending.get(key);
const task=(async()=>{const full=hasFull(g,look.style),img=full?await styleSprite(g,look.style,angle):await load(assets.base[g][view]);const work=document.createElement('canvas');work.width=350;work.height=745;const ctx=work.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,350,745);tint(ctx,350,745,g,view,full,look);let out=work;if(face){out=document.createElement('canvas');out.width=350;out.height=310;out.getContext('2d').drawImage(work,0,0,350,310,0,0,350,310)}const url=out.toDataURL('image/webp',.94);if(resultCache.size>=64)resultCache.delete(resultCache.keys().next().value);resultCache.set(key,url);return url})();pending.set(key,task);try{return await task}finally{pending.delete(key)}}
async function referencia(id,k,i,view){const g=sexOf(id),a=crop(k,g,i,Math.max(0,directions.indexOf(view)));if(!a)return null;const img=await load(a.src),c=document.createElement('canvas');c.width=a.w;c.height=a.h;const ctx=c.getContext('2d');if(a.flip){ctx.translate(a.w,0);ctx.scale(-1,1)}ctx.drawImage(img,a.x,a.y,a.w,a.h,0,0,a.w,a.h);return c.toDataURL('image/webp',.94)}
function guardado(id){if(!ids.includes(id))return null;try{const p=JSON.parse(localStorage.getItem('pktft_perfil_v1'));if(!p||p.avatar!==id)return null;return normalizeOne(id,p.aspecto?.[id])}catch{return null}}
const refreshing=new Set();
function rutaLocal(id,face=false){const look=guardado(id);if(!look||!Object.values(look).some(Boolean))return '';const key=keyFor(id,look,'frontal',face);if(resultCache.has(key))return resultCache.get(key);if(!refreshing.has(key)){refreshing.add(key);renderImage(id,look,'frontal',face).then(url=>{if(JSON.stringify(guardado(id))!==JSON.stringify(look))return;if(window.avatarJugador===id){try{window.actualizarCapsulasPerfil?.()}catch{}try{window.actualizarSpriteJugador?.()}catch{}const el=document.getElementById(face?'avatarDisplay1':'characterImage1');if(el)el.src=url;}}).catch(()=>{}).finally(()=>refreshing.delete(key))}return ''}
window.AspectoAvatar={normalizar,opciones,disponible,miniatura,renderImage,referencia,rutaLocal,cats,palette};
})();
