const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(side,enabled=true){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],moves=[],heals=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},ataque:100,energy:10,bonusAttackSpeed:1,ultiCarga:5,ultiLista:true,actualizarStats(){}});
 const a=unit('Zeraora',2,col,500),near=unit('cerca',2,col+d),far=unit('lejos',2,col+d*4),off=unit('fuera',0,col+d*2),enemies=[near,far,off],friends=[a];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};moves.push([time,fila,col]);return true;},renderizarCombate(){},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);const real=Math.min(u.hp,n);u.hp-=real;return real;},
 movCurar:(u,n)=>{heals.push([time,n]);const hp=u.hp;u.hp=Math.min(u.maxHp,hp+n);return u.hp-hp;}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,near,far,off,enemies,friends,ctx,advance,icons,lines,vfx,damage,moves,heals,col,d,unit};
}
for(const side of ['player','enemy']){
 test(side+' Voltiocambio golpea la ruta real, regresa y acelera durante 5 segundos',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);
   assert(h.ctx.MOVIMIENTOS_REGISTRO.voltiocambio.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
   assert.deepEqual(h.a.pos,{fila:2,col:h.col+h.d*5});
   h.advance(399);assert.deepEqual(h.damage,[[0,'cerca',100],[100,'lejos',100]]);
   h.advance(400);assert.deepEqual(h.a.pos,{fila:2,col:h.col});assert.equal(h.a.bonusAttackSpeed,1.2);
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Acelerado');
   assert.equal(h.vfx.find(v=>v[1]==='voltiocambio-ida')[5].moved,enabled);
   assert.equal(h.vfx.some(v=>v[1]==='voltiocambio-vuelta'),enabled);
   assert.equal(h.icons.length,enabled?0:6);assert.equal(h.lines.length,enabled?0:3);
   h.advance(5400);assert.equal(h.a.bonusAttackSpeed,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
  }
 });
 test(side+' Voltiocambio no vuelve si ocupan su casilla original',()=>{
  const h=harness(side);assert(h.ctx.MOVIMIENTOS_REGISTRO.voltiocambio.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
  h.friends.push(h.unit('bloqueo',2,h.col));h.advance(400);assert.equal(h.moves.length,1);assert.equal(h.a.pos.col,h.col+h.d*5);
  assert(!h.vfx.some(v=>v[1]==='voltiocambio-vuelta'));
 });
 test(side+' Voltiocambio no desplaza si todas las casillas de destino están ocupadas',()=>{
  const h=harness(side);for(let f=-1;f<=1;f++)for(let c=-1;c<=1;c++)if(f||c)h.friends.push(h.unit('bloqueo',h.far.pos.fila+f,h.far.pos.col+c));
  assert(h.ctx.MOVIMIENTOS_REGISTRO.voltiocambio.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.advance(500);
  assert.equal(h.moves.length,0);assert.equal(h.vfx.find(v=>v[1]==='voltiocambio-ida')[5].moved,false);
  assert(!h.vfx.some(v=>v[1]==='voltiocambio-vuelta'));assert.equal(h.damage.length,2);
 });
 test(side+' Voltio Cruel da tres impactos y solo muestra energía realmente perdida',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);h.near.energy=6;
   assert(h.ctx.MOVIMIENTOS_REGISTRO['voltio-cruel'].ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
   h.advance(500);assert.deepEqual(h.damage,[[0,'cerca',53],[250,'cerca',53],[500,'cerca',53]]);
   assert.equal(h.near.energy,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near).texto,'−6 energía');
   assert.equal(h.vfx.filter(v=>v[1]==='voltio-cruel-energia').length,2);
   assert.equal(h.icons.length,enabled?0:3);assert.equal(h.lines.length,enabled?0:1);
   h.advance(1301);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near),null);
  }
 });
 test(side+' Chispazo golpea solamente el área y cura el 50% del daño real',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled),extra=h.unit('adyacente',1,h.col,40);h.enemies.push(extra);
   assert(h.ctx.ULTIS_REGISTRO.chispazo.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));
   h.advance(500);assert.equal(h.damage.length,2);assert(h.damage.every(v=>v[2]===95));assert.equal(h.a.hp,567);assert.deepEqual(h.heals,[[300,67]]);
   assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.icons.length,enabled?0:3);
   assert.equal(h.vfx.filter(v=>v[1]==='chispazo-curacion').length,1);assert.equal(h.far.hp,1000);assert.equal(h.off.hp,1000);
  }
 });
 test(side+' Chispazo a vida llena no muestra curación inexistente',()=>{
  const h=harness(side);h.a.hp=1000;assert(h.ctx.ULTIS_REGISTRO.chispazo.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.advance(500);
  assert.equal(h.a.hp,1000);assert(!h.vfx.some(v=>v[1]==='chispazo-curacion'));
 });
}
