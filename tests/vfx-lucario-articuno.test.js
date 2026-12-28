const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(success,side='player'){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damage=[],heals=[];
 const a={pokemon:{nombre:'Lucario'},equipo:side,ataque:100,hp:500,maxHp:1000,pos:{fila:2,col:side==='player'?3:4},ultiCarga:5,ultiLista:true,actualizarStats(){}};
 const d=side==='player'?1:-1,c=a.pos.col;
 const unit=(name,fila,col)=>({pokemon:{nombre:name},hp:1000,pos:{fila,col}});
 const enemies=[unit('frente',2,c+d),unit('diagonal',1,c+d),unit('detras',2,c-d)];
 const ctx=mundo(['js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push([now,...args]);return success;},capturarPosicion:()=>success?{cx:1,cy:1}:null},
 setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>u.pos,movSetPosicionGlobal:(u,fila,col)=>u.pos={fila,col},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movCasillasEnArea:(p,r)=>enemies.map(e=>e.pos).filter(q=>Math.max(Math.abs(q.fila-p.fila),Math.abs(q.col-p.col))<=r),
 movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),movMostrarLineaProyectil:()=>lines.push(1),
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},movCurar:(_,n)=>{heals.push(n);a.hp+=n;},
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 return {a,enemies,ctx,advance,icons,lines,vfx,damage,heals};
}
for(const side of ['player','enemy']) {
 test('Lucario velocidad extrema: '+side+' todos los golpes reales y curación',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.MOVIMIENTOS_REGISTRO['velocidad-extrema'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));h.advance(1500);
   assert.deepEqual(h.damage,[[0,'frente',100],[150,'diagonal',100],[300,'detras',100]]);
   assert.deepEqual(h.heals,[40]);assert.equal(h.vfx.length,3);assert.equal(h.icons.includes('mov:Velocidad Extrema'),!enable);assert.equal(h.lines.length,enable?0:3);
  }
 });
 test('Lucario a bocajarro: '+side+' sólo enemigos del frente',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.MOVIMIENTOS_REGISTRO['a-bocajarro'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));h.advance(1500);
   assert.deepEqual(h.damage,[[200,'diagonal',200],[300,'frente',200]]);assert.deepEqual(h.heals,[200]);assert.equal(h.icons.includes('mov:A Bocajarro'),!enable);assert.equal(h.lines.length,enable?0:2);assert.equal(h.vfx[0][4].length,2);
  }
 });
 test('Lucario ataque óseo: '+side+' cuatro golpes, lanzamiento, salto y área final',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.ULTIS_REGISTRO['ataque-oseo'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies,aliados:[h.a]}));h.advance(2000);
   assert.deepEqual(h.damage.slice(0,4),[[0,'frente',114],[200,'frente',114],[400,'frente',114],[600,'frente',114]]);
   assert.equal(h.damage.length,6);assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.icons.includes('mov:Ataque Óseo'),!enable);
   assert(h.vfx.some(v=>v[1]==='ataque-oseo-lanzamiento'));assert.equal(h.vfx.some(v=>v[1]==='ataque-oseo-salto'),enable);
   assert(!h.enemies.some(e=>e.pos.fila===h.a.pos.fila&&e.pos.col===h.a.pos.col));
  }
 });
}
test('Articuno: posición trasera libre, ambos lados, y cambio si se ocupa',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/ui/render.js'),'utf8');
 const fn=source.slice(source.indexOf('function _indiceCeldaArticuno(lado,'),source.indexOf('function mostrarArticunoEnCasilla('));
 const window={jugadores:[],rivales:[]};const c=vm.createContext({window});vm.runInContext(fn,c);
 const unit=(r,col,extra={})=>({_filaGlobal:r,_colGlobal:col,hp:100,...extra});
 for(const side of ['player','enemy']){
  const col=side==='enemy'?7:0, local=col%4,arr=side==='enemy'?window.rivales:window.jugadores;arr.length=0;
  assert.equal(c._indiceCeldaArticuno(side),8+local);
  arr.push(unit(2,col));assert.equal(c._indiceCeldaArticuno(side),4+local);
  assert.equal(c._indiceCeldaArticuno(side,8+local),4+local);
  for(const r of [0,1,3,4])arr.push(unit(r,col));assert.equal(c._indiceCeldaArticuno(side),8+(side==='enemy'?2:1));
  for(let r=0;r<5;r++)for(let x=side==='enemy'?4:0;x<(side==='enemy'?8:4);x++)arr.push(unit(r,x));
  assert.equal(c._indiceCeldaArticuno(side),-1);
  arr.length=0;arr.push(unit(2,col,{muerto:true}),unit(2,col,{hp:0}));
  assert.equal(c._indiceCeldaArticuno(side),8+local);
  arr.length=0;
 }
 window.rivales.push(unit(2,0));assert.equal(c._indiceCeldaArticuno('player'),4);
});
test('Articuno: descenso, casilla libre, ocultación sin espacio y limpieza de sombra',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/ui/render.js'),'utf8');
 const fn=source.slice(source.indexOf('function _indiceCeldaArticuno(lado,'),source.indexOf('function renderizarUnidadesVirtuales()'));
 const box=(left,top,width,height)=>({left,top,width,height});
 const grids={playerBoard:{getBoundingClientRect:()=>box(100,160,320,400)},enemigoBoard:{getBoundingClientRect:()=>box(440,160,320,400)}};
 for(const [id,g] of Object.entries(grids)){const left=g.getBoundingClientRect().left;g.children=Array.from({length:20},(_,i)=>({getBoundingClientRect:()=>box(left+i%4*80,160+Math.floor(i/4)*80,80,80)}))}
 const nodes=[],frames=new Map();let seq=0,now=0;
 const document={getElementById:id=>grids[id],createElement:()=>({style:{},setAttribute(){},remove(){this.isConnected=false;}}),body:{append(...els){for(const e of els){e.isConnected=true;nodes.push(e);}}}};
 const window={innerWidth:1000,innerHeight:720,jugadores:[{hp:100,_filaGlobal:2,_colGlobal:0}],rivales:[]};
 const context=vm.createContext({window,document,getSpriteUrl:()=>'/sprite',performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id)});
 vm.runInContext(fn,context);
 const tick=t=>{now=t;const jobs=[...frames.values()];frames.clear();for(const f of jobs)f(t);};
 context.mostrarArticunoEnCasilla('player');tick(100);
 const img=window._articunoFlotantePlayer;
 assert.equal(img.style.left,'60px'); // size 160, center 140 -> 60
 assert.equal(img.style.opacity,'1');
 const high=img.style.transform;tick(1400);assert.notEqual(img.style.transform,high);
 window.jugadores.push({hp:100,_filaGlobal:1,_colGlobal:0});tick(1500);assert.equal(img.style.top,'345.6px');
 window.jugadores=Array.from({length:20},(_,i)=>({hp:100,_filaGlobal:Math.floor(i/4),_colGlobal:i%4}));tick(1600);assert.equal(img.style.opacity,'0');
 context.ocultarArticunoEnCasilla();assert.equal(window._articunoFlotantePlayer,null);assert.equal(frames.size,0);assert(nodes.every(e=>!e.isConnected));
});
