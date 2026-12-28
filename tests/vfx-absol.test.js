const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(side,enabled=true){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],moves=[],slows=[],bumps=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},ataque:100,bonusDamageReduction:1,damageTaken:0,damageDealt:0,ultiCarga:12,ultiLista:true,actualizarStats(){}});
 const a=unit('Absol',2,col,800),near=unit('cerca',2,col+d,550),adj=unit('adyacente',1,col,320),far=unit('lejos',2,col+d*4,900),enemies=[near,adj,far],friends=[a];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};moves.push([time,fila,col]);return true;},renderizarCombate(){},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),animarTambaleoKnockback:u=>bumps.push(u),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);const real=Math.min(u.hp,n);u.hp-=real;return real;},
 movAplicarSlow:(u,p,t,l)=>{slows.push([time,u,p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,near,adj,far,enemies,friends,ctx,advance,icons,lines,vfx,damage,moves,slows,bumps,col,d,unit};
}
for(const side of ['player','enemy']){
 test(side+' Tajo Umbrío respeta los dos impactos, el desplazamiento y el umbral estricto del 15%',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);h.near.hp=560;
   assert(h.ctx.MOVIMIENTOS_REGISTRO['tajo-umbrio'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
   h.advance(449);assert.equal(h.damage.length,2);assert.equal(h.moves.length,0);
   h.advance(450);assert.deepEqual(h.moves,[[450,2,h.col+h.d*2]]);assert.equal(h.near.hp,140);
   h.advance(900);assert.equal(h.near.hp,0);assert(h.near.muerto);assert.equal(h.adj.hp,0);assert(h.adj.muerto);assert.equal(h.far.hp,900);
   assert.equal(h.damage.length,3);assert.equal(h.vfx.filter(v=>v[1]==='absol-ejecucion').length,2);
   assert.equal(h.icons.length,enabled?0:6);assert.equal(h.lines.length,enabled?0:3);assert.equal(h.bumps.length,enabled?0:1);
  }
  const h=harness(side);h.near.hp=570;assert(h.ctx.MOVIMIENTOS_REGISTRO['tajo-umbrio'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.advance(1000);assert.equal(h.near.hp,150);assert(!h.near.muerto);
 });
 test(side+' Tajo Umbrío no simula un salto si se ocupa el destino',()=>{
  const h=harness(side);assert(h.ctx.MOVIMIENTOS_REGISTRO['tajo-umbrio'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.friends.push(h.unit('bloqueo',2,h.col+h.d*2));h.advance(900);assert.equal(h.moves.length,0);assert(!h.vfx.some(v=>v[1]==='tajo-umbrio-desplazamiento'));
 });
 test(side+' Golpe Bajo: guardia tres segundos y contraataque solo si recibe un golpe',()=>{
  for(const counter of [true,false])for(const enabled of [true,false]){
   const h=harness(side,enabled);h.adj.hp=650;h.near.hp=700;h.far.hp=600;
   assert(h.ctx.MOVIMIENTOS_REGISTRO['golpe-bajo'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));assert.equal(h.a.bonusDamageReduction,.5);assert.equal(h.a._golpeBajo.objetivo,h.far);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'En guardia');
   h.advance(2000);h.a._golpeBajo.golpeado=counter;h.advance(2999);assert.equal(h.damage.length,0);h.advance(3000);
   assert.equal(h.a.bonusDamageReduction,1);assert.equal(h.a._golpeBajo,null);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
   assert.deepEqual(h.damage,[[3000,'lejos',counter?550:450]]);
   assert.equal(h.moves.length,counter?1:0);assert.equal(h.slows.length,counter?1:0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.far)?.texto,counter?'Inmovilizado':undefined);
   h.advance(3500);assert.equal(h.icons.length,enabled?0:counter?3:2);assert.equal(h.lines.length,enabled?0:1);
  }
 });
 test(side+' Cercenador: cinco oleadas, cuchilla final, ejecución estricta y coste de vida',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);h.near.hp=700;h.adj.hp=710;h.far.hp=1000;
   assert(h.ctx.ULTIS_REGISTRO['cercenador-umbrio'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
   assert.equal(h.a.bonusDamageReduction,.01);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Protegido');h.advance(899);assert.equal(h.damage.length,10);assert(h.damage.every(v=>v[2]===57||v[2]===58));h.advance(1299);
   assert.equal(h.damage.length,12);assert.equal(h.a.bonusDamageReduction,.01);h.advance(1300);
   assert.equal(h.a.bonusDamageReduction,1);assert.equal(h.a.hp,700);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
   assert.equal(h.vfx.filter(v=>v[1]==='cercenador-oleada').length,5);assert.equal(h.vfx.filter(v=>v[1]==='cercenador-cuchilla').length,2);assert.equal(h.vfx.filter(v=>v[1]==='cercenador-coste').length,1);assert.equal(h.far.hp,1000);assert.equal(h.a.ultiCarga,0);assert.equal(h.near.hp,0);assert(h.near.muerto);assert(h.adj.hp>=300);assert(!h.adj.muerto);
   assert.equal(h.icons.length,enabled?0:13+h.vfx.filter(v=>v[1]==='absol-ejecucion').length);
  }
 });
 test(side+' Cercenador no aplica falso coste visual con 1 HP',()=>{
  const h=harness(side);h.a.hp=1;assert(h.ctx.ULTIS_REGISTRO['cercenador-umbrio'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.advance(2000);assert.equal(h.a.hp,1);assert(!h.vfx.some(v=>v[1]==='cercenador-coste'));
 });
}
