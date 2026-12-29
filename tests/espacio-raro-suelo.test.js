const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
function entorno(mirror=false){
 let now=0,id=0,frames=new Map(),layers=[],rects=[],warn=[],hidden={},particles=false;
 const ctx=new Proxy({}, {get(o,k){return o[k]??((...args)=>{if(k==='fillRect')rects.push({args,color:o.fillStyle});if(args.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error('non-finite '+k);});},set(o,k,v){o[k]=v;return true;}});
 const arena={appendChild(el){el.isConnected=true;layers.push(el);}};
 const cell=(x,y)=>({getBoundingClientRect:()=>({left:x,top:y,width:72,height:90})});
 const grids={playerBoard:{children:Array.from({length:20},(_,i)=>cell((mirror?400:100)+(mirror?3-i%4:i%4)*74,20+Math.floor(i/4)*92))},enemigoBoard:{children:Array.from({length:20},(_,i)=>cell((mirror?100:400)+(mirror?3-i%4:i%4)*74,20+Math.floor(i/4)*92))}};
 const document={hidden:false,body:{classList:{contains:()=>particles},appendChild:arena.appendChild},querySelector:()=>arena,getElementById:id=>grids[id],createElement:()=>({style:{},setAttribute(){},getBoundingClientRect:()=>({left:0,top:0,width:800,height:500}),getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(k,f){hidden[k]=f;}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,combatiendo:true,innerWidth:800,innerHeight:500,performance:{now:()=>now},console:{warn:(...v)=>warn.push(v)},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell})});
 const u={pokemon:{nombre:'Mewtwo'},hp:100,cell:grids.playerBoard.children[0]},target={pokemon:{nombre:'rival'},hp:100,cell:grids.enemigoBoard.children[0]};
 function step(t){now=t;rects.length=0;const copy=[...frames.values()];frames.clear();for(const f of copy)f(now);}
 return {env,u,target,step,rects,layers,frames,warn,document,hidden,disableParticles(){particles=true},grids};
}
const bases=new Set(['#20234d','#3b487e','#654a99','#537faa','#302442','#55407d','#859bc8','#293967']);
const tiles=h=>h.rects.filter(r=>bases.has(r.color));
test('Espacio Raro ocupa 40 celdas, montaje por orden, capa bajo sprites y 5 segundos',()=>{
 const h=entorno();assert.equal(h.env.vfxFamilias.start('mew-espacio',h.u),true);
 assert.equal(h.layers.length,1);assert.match(h.layers[0].style.cssText,/z-index:-1/);assert.match(h.layers[0].style.cssText,/pointer-events:none/);
 h.step(105);assert.equal(tiles(h).length,1);
 h.step(800);assert(tiles(h).length>1&&tiles(h).length<40);
 h.step(1600);assert.equal(tiles(h).length,40);
 h.u.hp=0;h.target.hp=0;h.step(3000);assert.equal(tiles(h).length,40);
 h.step(4900);assert(tiles(h).length>0&&tiles(h).length<40);
 h.step(5000);assert.equal(h.layers[0].isConnected,false);assert.equal(h.frames.size,0);assert.deepEqual(h.warn,[]);
});
test('Vista invertida: el primer mosaico sigue siendo el superior izquierdo',()=>{
 const a=entorno(),b=entorno(true);for(const h of [a,b]){assert(h.env.vfxFamilias.start('mew-espacio',h.u));h.step(130);}
 assert.deepEqual(tiles(a)[0].args,tiles(b)[0].args);
});
test('Una nueva definitiva no acumula capas y fin de combate limpia',()=>{
 const h=entorno();assert(h.env.vfxFamilias.start('mew-espacio',h.u));h.step(1000);assert(h.env.vfxFamilias.start('mew-espacio',h.u));
 assert.equal(h.layers.filter(x=>x.isConnected).length,1);
 h.step(2500);assert.equal(tiles(h).length,40);h.env.vfxFamilias.clear();assert.equal(h.layers.filter(x=>x.isConnected).length,0);assert.equal(h.frames.size,0);
});
test('No deja el mosaico al acabar otro VFX o al ocultar pestaña',()=>{
 const h=entorno();assert(h.env.vfxFamilias.start('mew-espacio',h.u));assert(h.env.vfxFamilias.start('mew-portal',h.u,h.target));h.step(800);assert.equal(h.layers.filter(x=>x.isConnected&&x.className==='vfx-espacio-raro-suelo').length,1);
 h.step(1800);assert.equal(tiles(h).length,40);h.document.hidden=true;h.hidden.visibilitychange();assert.equal(h.layers.filter(x=>x.isConnected).length,0);
});
test('Ajuste sin partículas no pinta el mosaico y se limpia al finalizar combate',()=>{
 const h=entorno();assert(h.env.vfxFamilias.start('mew-espacio',h.u));h.disableParticles();h.step(1600);assert.equal(tiles(h).length,0);
 h.env.combatiendo=false;h.step(1700);assert.equal(h.layers[0].isConnected,false);assert.equal(h.frames.size,0);
});
