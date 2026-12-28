const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled,side){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],slow=[],moves=[];
 const col=side==='player'?3:4,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},equipo:side,ataque:100,actualizarStats(){},ultiCarga:7,ultiLista:true});
 const a=unit(name,2,col),target=unit('principal',2,col+d),near=unit('cerca',1,col+d),off=unit('fuera',0,col+d),enemies=[target,near,off],friends=[a];
 const math=Object.create(Math); math.random=()=>0;
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,Math:math,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};moves.push({fila,col});return true;},renderizarCombate(){},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarSlow:(u,p,t,l)=>{slow.push([time,u.pokemon.nombre,p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,off,enemies,friends,ctx,advance,icons,lines,vfx,damage,slow,moves,col,d,unit};
}
for(const name of ['Tinkatuff','Tinkaton'])for(const side of ['player','enemy']){
 test(name+' '+side+': Martillo Hielo, daño, inmunidad y estado reales',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);h.near.inmuneImpedimentos=true;
   assert(h.ctx.MOVIMIENTOS_REGISTRO['martillo-hielo'].ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(1000);
   assert.deepEqual(h.damage,[[0,'principal',180],[100,'cerca',180]]);assert.deepEqual(h.slow,[[0,'principal',.20,3]]);assert.equal(h.target._sinRecuperacionEnergiaHasta,3000);assert.equal(h.near._sinRecuperacionEnergiaHasta,undefined);
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Energía bloqueada');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near),null);assert.equal(h.off.hp,1000);
   assert.equal(h.icons.length,enabled?0:4);assert.equal(h.lines.length,enabled?0:1);h.target._slowsActivos=0;h.advance(3000);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);
  }
 });
 test(name+' '+side+': Martillo Colosal conserva tiempos e impactos',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO['martillo-colosal'].ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(349);assert.equal(h.damage.length,0);h.advance(600);
   assert.deepEqual(h.damage,[[350,'principal',240],[450,'cerca',240]]);assert.equal(h.off.hp,1000);assert.equal(h.slow.length,0);assert.equal(h.icons.length,enabled?0:2);assert.equal(h.lines.length,enabled?0:1);
  }
 });
 test(name+' '+side+': Besito y a Mimir salta a hueco real, inmoviliza y potencia 8s',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);const origin={...h.a.pos};h.friends.push(h.unit('bloqueo',1,h.col));
   assert(h.ctx.ULTIS_REGISTRO['besito-y-a-mimir'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));assert.equal(h.moves.length,1);assert.notDeepEqual(h.a.pos,origin);
   assert(![...h.enemies,...h.friends.slice(1)].some(u=>u.pos.fila===h.a.pos.fila&&u.pos.col===h.a.pos.col));
   const salto=h.vfx.find(v=>v[1]==='besito-mimir-salto');assert.equal(salto[5].anchor?.cx,enabled?origin.col*72:undefined);
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Potenciado');h.advance(299);assert.equal(h.damage.length,0);h.advance(300);assert.deepEqual(h.damage,[[300,'principal',320]]);assert.deepEqual(h.slow,[[300,'principal',1,2]]);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Inmovilizado');assert.equal(h.icons.length,enabled?0:2);
   h.target._slowsActivos=0;h.advance(2300);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);h.advance(7999);assert.equal(h.a._besitoMimirActivo,true);h.advance(8000);assert.equal(h.a._besitoMimirActivo,false);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.a.ultiCarga,0);
  }
 });
}
test('Besito y a Mimir sin huecos no inventa posiciones',()=>{
 const h=harness('Tinkaton',true,'player'),origin={...h.a.pos};
 for(let f=0;f<5;f++)for(let c=0;c<8;c++)if(![...h.enemies,h.a].some(u=>u.pos.fila===f&&u.pos.col===c))h.friends.push(h.unit('bloqueo',f,c));
 assert(h.ctx.ULTIS_REGISTRO['besito-y-a-mimir'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(400);assert.equal(h.moves.length,0);assert.deepEqual(h.a.pos,origin);assert.deepEqual(h.damage,[[300,'principal',320]]);
});
