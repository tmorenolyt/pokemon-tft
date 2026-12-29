const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');

for(const dir of [1,-1])for(const sprite of [true,false])test('Rayo Carga: origen adelantado '+dir+' sprite='+sprite,()=>{
 let now=0,frames=new Map(),seq=0,translations=[],scales=[],warnings=[];
 const ctx=new Proxy({translate:(...v)=>translations.push(v),scale:(...v)=>scales.push(v)},{get:(o,k)=>o[k]??(()=>{})});
 const cell=(x)=>({getBoundingClientRect:()=>({left:x,top:100,width:100,height:140})});
 const a={pokemon:{nombre:'Miraidon'},hp:100,cell:cell(300)};
 a.cell.querySelector=()=>sprite?{naturalWidth:100,naturalHeight:200,getBoundingClientRect:()=>({left:300,top:130,width:100,height:100})}:null;
 const b={pokemon:{nombre:'Rival'},hp:100,cell:cell(300+dir*130)};
 const document={hidden:false,body:{appendChild(el){el.isConnected=true;}},createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(){}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,innerWidth:1000,innerHeight:720,combatiendo:true,performance:{now:()=>now},console:{warn:(...v)=>warnings.push(v)},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell})});
 assert(env.vfxFamilias.start('mira-rayo',a,b,[b],{}));
 now=100;const f=[...frames.values()];frames.clear();for(const fn of f)fn(now);
 assert.equal(translations.length,1);
 assert.equal(translations[0][0],350+dir*(sprite?10:15));
 assert.equal(translations[0][1],sprite?168:164.4);
 assert.equal(Math.sign(scales[0][0]),dir);
 assert.deepEqual(warnings,[]);
 env.vfxFamilias.clear();assert.equal(frames.size,0);
});
