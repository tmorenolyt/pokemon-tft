const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled,side){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],slow=[],moves=[],marks=[],bumps=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,sp=20,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},equipo:side,ataqueEspecial:sp,actualizarStats(){},bonusAttackSpeed:1,bonusDamageReduction:1,ultiCarga:1,ultiLista:true});
 const a=unit(name,2,col,100),target=unit('principal',2,col+d*2,50),near=unit('cerca',1,col+d*3,80),off=unit('fuera',0,col+d*3,15),enemies=[target,near,off],friends=[a];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};moves.push({fila,col});return true;},renderizarCombate(){},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movMarcarCasillaGlobal:(f,c)=>marks.push([f,c]),animarTambaleoKnockback:u=>bumps.push(u.pokemon.nombre),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarSlow:(u,p,t,l)=>{slow.push([time,u.pokemon.nombre,p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,off,enemies,friends,ctx,advance,icons,lines,vfx,damage,slow,moves,col,d,unit,marks,bumps};
}
for(const name of ['Vulpix','Ninetales'])for(const side of ['player','enemy']){
 test(name+' '+side+': Ventisca empuja a casilla libre y la tormenta sigue el destino real',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side),origin={...h.target.pos};
   assert(h.ctx.MOVIMIENTOS_REGISTRO.ventisca.ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(249);assert.equal(h.damage.length,0);h.advance(250);assert.deepEqual(h.target.pos,{fila:2,col:h.col+h.d*3});assert.equal(h.target._knockbackUntil,1750);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Empujado');
   h.advance(900);assert.deepEqual(h.damage,[[250,'principal',100],[600,'principal',240],[700,'cerca',240]]);assert.equal(h.off.hp,1000);assert.equal(h.icons.length,enabled?0:4);assert.equal(h.lines.length,enabled?0:1);assert.equal(h.bumps.length,enabled?0:1);
   const v=h.vfx.find(v=>v[1]==='ventisca-vulpix-tormenta');assert.equal(v[5].area[0].col,h.target.pos.col);assert.equal(h.marks.length,enabled?0:1);assert.notDeepEqual(h.target.pos,origin);
  }
 });
 test(name+' '+side+': Ventisca sin hueco no desplaza ni aplica Empujado',()=>{
  const h=harness(name,true,side);const origin={...h.target.pos};h.friends.push(h.unit('bloqueo',2,h.col+h.d*3));
  assert(h.ctx.MOVIMIENTOS_REGISTRO.ventisca.ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(900);assert.deepEqual(h.target.pos,origin);assert.equal(h.moves.length,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);assert(!h.vfx.some(v=>v[1]==='ventisca-vulpix-empuje'));
 });
 test(name+' '+side+': Alud apunta al mayor Ataque Esp. y respeta inmunidad',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);h.target.inmuneImpedimentos=true;
   assert(h.ctx.MOVIMIENTOS_REGISTRO.alud.ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(599);assert.equal(h.damage.length,0);h.advance(900);
   assert.equal(h.damage.length,3);assert.equal(h.damage[0][1],'cerca');assert(h.damage.every(v=>v[2]===260));assert.equal(h.slow.length,2);assert(h.slow.every(v=>v[2]===1&&v[3]===1.5));assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near).texto,'Inmovilizado');assert.equal(h.icons.length,enabled?0:3);assert.equal(h.marks.length,enabled?0:1);
  }
 });
 test(name+' '+side+': Velo Aurora solo aliados vivos, efecto hasta fin de ronda',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side),ally=h.unit('aliado',3,h.col),dead=h.unit('derrotado',4,h.col,20,0),outside=h.unit('fuera alcance',20,h.col),buffs=[h.a,ally,dead,outside];assert(h.ctx.ULTIS_REGISTRO['velo-aurora'].ejecutar(h.a,null,{aliados:buffs}));
   h.advance(1000);for(const u of [h.a,ally]){assert.equal(u.bonusAttackSpeed,1.25);assert.equal(u.bonusDamageReduction,.75);assert.equal(h.ctx.EstadosNombreCombate.resolver(u).texto,'Velo Aurora');}
   for(const u of [dead,outside]){assert.equal(u.bonusAttackSpeed,1);assert.equal(u.bonusDamageReduction,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(u),null);}
   assert.equal(h.icons.length,enabled?0:3);assert.equal(h.a.ultiCarga,0);h.a.hp=0;h.advance(20000);assert.equal(h.ctx.EstadosNombreCombate.resolver(ally).texto,'Velo Aurora');h.ctx.EstadosNombreCombate.terminar();assert.equal(h.ctx.EstadosNombreCombate.resolver(ally),null);
  }
 });
}
test('Velo Aurora visual no desaparece por muerte de la invocadora, sí cuando cae el aliado',()=>{
 let time=0,frames=new Map(),seq=0,draws=0,warnings=[];
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{draws++}),set:(o,k,v)=>(o[k]=v,true)});
 const cell=(x,y)=>({querySelector:()=>({style:{}}),getBoundingClientRect:()=>({left:x,top:y,width:83,height:90})});
 const document={hidden:false,body:{appendChild(el){el.isConnected=true;}},getElementById:()=>null,createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(){}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,innerWidth:1000,innerHeight:720,combatiendo:true,performance:{now:()=>time},console:{warn:(...v)=>warnings.push(v)},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell})});
 const advance=ms=>{time+=ms;const f=[...frames.values()];frames.clear();f.forEach(fn=>fn(time));};
 const a={pokemon:{nombre:'Vulpix'},hp:100,cell:cell(160,260)},b={pokemon:{nombre:'aliado'},hp:100,cell:cell(250,260)};
 assert(env.vfxFamilias.start('velo-aurora-aliado',a,b,[],{origen:b}));advance(1500);a.hp=0;const before=draws;advance(1500);assert(draws>before);assert(frames.size>0);b.hp=0;advance(16);assert.equal(frames.size,0);assert.deepEqual(warnings,[]);
});
