const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(side,enabled=true){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],slows=[],marks=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},ataqueEspecial:100,ultiCarga:8,ultiLista:true,actualizarStats(){}});
 const a=unit('Espeon',2,col,800),target=unit('principal',2,col+d*2),near=unit('cerca',1,col+d),next=unit('nuevo',1,col+d*4),old=unit('antiguo',0,col),far=unit('lejos',4,col+d*5),enemies=[target,near,next,old,far],friends=[a];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 Math:Object.assign(Object.create(Math),{random:()=>0}),
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;}},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),movMarcarCasillaGlobal:(f,c)=>marks.push([f,c]),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);const real=Math.min(u.hp,n);u.hp-=real;return real;},
 movAplicarSlow:(u,p,t,l)=>{slows.push([time,u.pokemon.nombre,p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);timers.push({fn:()=>{u._slowsActivos=0;},at:time+t*1000});}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,next,old,far,enemies,friends,ctx,advance,icons,lines,vfx,damage,slows,marks,col,d,unit};
}
for(const side of ['player','enemy']){
 test(side+' Psicocarga conserva objetivo, cinco impactos y tiempos de 120ms',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);assert(h.ctx.MOVIMIENTOS_REGISTRO.psicocarga.ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(480);
   assert.deepEqual(h.damage,[[0,'principal',100],[120,'principal',100],[240,'principal',100],[360,'principal',100],[480,'principal',100]]);
   assert(h.vfx.every(v=>v[1]==='psicocarga-espeon'&&v[3]===h.target));assert.equal(h.icons.length,enabled?0:5);assert.equal(h.lines.length,enabled?0:5);
  }
 });
 test(side+' Psicocarga no dibuja disparos sobre unidades derrotadas',()=>{
   const h=harness(side);h.target.hp=150;assert(h.ctx.MOVIMIENTOS_REGISTRO.psicocarga.ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(1000);assert.equal(h.damage.length,2);assert.equal(h.vfx.length,2);
 });
 test(side+' Premonición sigue la casilla de destino y ralentiza únicamente supervivientes reales',()=>{
  for(const enabled of [true,false])for(const nivel of [1,3]){
   const h=harness(side,enabled);h.a.nivel=nivel;h.near.hp=150;
   assert(h.ctx.MOVIMIENTOS_REGISTRO['premonicion-espeon'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(499);assert.equal(h.damage.length,0);h.target.pos.col=h.col+h.d*3;h.advance(900);
   assert.equal(h.damage.length,4);assert(h.damage.every(v=>v[2]===210));assert.equal(h.old.hp,1000);assert.equal(h.far.hp,790);assert.equal(h.near.hp,0);
   assert.equal(h.slows.length,3);assert(h.slows.every(v=>v[2]===(nivel===3?.30:.10)&&v[3]===1.5));
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Ralentizado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near),null);assert.equal(h.marks.length,enabled?0:1);assert.equal(h.icons.length,enabled?0:4);
   const area=h.vfx.find(v=>v[1]==='premonicion-espeon-area')[5].area;assert.equal(area[0].col,h.target.pos.col);h.advance(3000);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);
  }
 });
 test(side+' Poder Reserva sigue el objetivo aleatorio real de cada uno de los 15 golpes',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);h.target.hp=45;assert(h.ctx.ULTIS_REGISTRO['poder-reserva'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(1400);
   assert.equal(h.damage.length,15);assert.deepEqual(h.damage[0],[0,'principal',45]);assert(h.damage.slice(1).every((v,i)=>v[0]===(i+1)*100&&v[1]==='cerca'&&v[2]===45));
   assert.equal(h.far.hp,1000);assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.icons.length,enabled?0:16);assert.equal(h.lines.length,enabled?0:15);
   const shots=h.vfx.filter(v=>v[1]==='poder-reserva-proyectil');assert.equal(shots.length,15);assert.equal(shots[0][3],h.target);assert(shots.slice(1).every(v=>v[3]===h.near));
  }
 });
 test(side+' Poder Reserva no hace ataques nuevos cuando no quedan enemigos alcanzables',()=>{
   const h=harness(side);h.target.hp=45;h.near.hp=h.next.hp=h.old.hp=0;assert(h.ctx.ULTIS_REGISTRO['poder-reserva'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(2000);assert.equal(h.damage.length,1);assert.equal(h.vfx.filter(v=>v[1]==='poder-reserva-proyectil').length,1);assert.equal(h.far.hp,1000);
 });
}
