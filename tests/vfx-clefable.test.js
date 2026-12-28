const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(side,enabled=true){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],heals=[],shields=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000,maxHp=1000)=>({pokemon:{nombre},hp,maxHp,pos:{fila,col:c},ataqueEspecial:100,escudoActual:0,ultiCarga:8,ultiLista:true,actualizarStats(){}});
 const a=unit('Clefable',2,col,800),near=unit('cerca',2,col+d),adj=unit('adyacente',1,col,1000),far=unit('lejos',2,col+d*4),second=unit('radio2',0,col+d*2),enemies=[near,adj,far,second];
 const ally=unit('aliado',3,col,100,1000),full=unit('lleno',3,col+d,1000),outside=unit('fuera',4,col,150,200),dead=unit('caido',1,col+d,0),friends=[a,ally,full,outside,dead];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);const real=Math.min(u.hp,n);u.hp-=real;return real;},
 movCurar:(u,n)=>{heals.push([time,u.pokemon.nombre,n]);const hp=u.hp;u.hp=Math.min(u.maxHp,hp+n);return u.hp-hp;},
 aplicarEscudoConFade:(u,n)=>{shields.push(n);u.escudoActual+=n;}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,near,adj,far,second,enemies,ally,full,outside,dead,friends,ctx,advance,icons,lines,vfx,damage,heals,shields,col,d,unit};
}
for(const side of ['player','enemy']){
 test(side+' Señuelo: escudo 40%/120%, provocación real y etiqueta desaparece al romper escudo',()=>{
  for(const enabled of [true,false])for(const nivel of [1,3]){
   const h=harness(side,enabled);h.a.nivel=nivel;
   assert(h.ctx.MOVIMIENTOS_REGISTRO.senuelo.ejecutar(h.a,h.near,{enemigos:h.enemies,aliados:h.friends}));h.advance(500);
   assert.deepEqual(h.shields,[nivel===3?1200:400]);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Escudo');
   for(const e of [h.near,h.adj]){assert.equal(e.taunt.atacante,h.a);assert.equal(e.taunt.duracion,3);assert.equal(h.ctx.EstadosNombreCombate.resolver(e).texto,'Provocado');}
   assert.equal(h.far.taunt,undefined);assert.equal(h.second.taunt,undefined);assert.equal(h.icons.length,enabled?0:6);assert.equal(h.lines.length,enabled?0:2);
   h.a.escudoActual=0;assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);h.near.taunt=null;assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near),null);
  }
 });
 test(side+' Luz Lunar: tres pulsos, solo aliados seleccionados y curación efectiva',()=>{
  for(const enabled of [true,false]){
   const h=harness(side,enabled);assert(h.ctx.MOVIMIENTOS_REGISTRO['luz-lunar'].ejecutar(h.a,null,{enemigos:h.enemies,aliados:h.friends}));h.advance(0);
   assert.equal(h.ally.hp,126);assert.equal(h.a.hp,826);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.ally).texto,'Regenerando');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.full),null);
   h.advance(2000);assert.equal(h.a.hp,878);assert.equal(h.ally.hp,178);assert.equal(h.outside.hp,150);assert.equal(h.dead.hp,0);assert.equal(h.full.hp,1000);
   assert.equal(h.heals.length,9);assert.equal(h.vfx.filter(v=>v[1]==='luz-lunar-curacion').length,6);assert.equal(h.icons.length,enabled?0:1);h.advance(3000);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.ally),null);
  }
 });
 test(side+' Luz Lunar continúa curando al aliado si Clefable muere',()=>{
   const h=harness(side);assert(h.ctx.MOVIMIENTOS_REGISTRO['luz-lunar'].ejecutar(h.a,null,{enemigos:h.enemies,aliados:h.friends}));h.advance(500);h.a.hp=0;h.a.muerto=true;h.advance(2000);assert.equal(h.ally.hp,178);assert.equal(h.a.hp,0);
   assert.equal(h.vfx.filter(v=>v[1]==='luz-lunar-curacion'&&v[3]===h.ally).length,3);
 });
 test(side+' Beso Drenaje usa radio 2 y cura a menor HP actual no porcentaje',()=>{
  for(const enabled of [true,false])for(const nivel of [1,3]){
   const h=harness(side,enabled);h.a.nivel=nivel;assert(h.ctx.ULTIS_REGISTRO['beso-drenaje'].ejecutar(h.a,null,{enemigos:h.enemies,aliados:h.friends}));
   h.advance(499);assert.equal(h.damage.length,3);assert(h.damage.every(v=>v[2]===80));assert.equal(h.far.hp,1000);
   h.advance(500);assert.equal(h.vfx.find(v=>v[1]==='beso-drenaje-corazon')[3],h.ally);
   h.advance(800);assert.equal(h.ally.hp,nivel===3?1000:450);assert.equal(h.outside.hp,150);assert.deepEqual(h.heals,[[800,'aliado',nivel===3?1050:350]]);
   assert.equal(h.a.ultiCarga,0);assert.equal(h.icons.length,enabled?0:5);assert.equal(h.lines.length,enabled?0:4);
  }
 });
 test(side+' Beso Drenaje redirige curación si muere el destinatario durante vuelo',()=>{
  const h=harness(side);assert(h.ctx.ULTIS_REGISTRO['beso-drenaje'].ejecutar(h.a,null,{enemigos:h.enemies,aliados:h.friends}));h.advance(500);h.ally.hp=0;h.ally.muerto=true;h.advance(800);
  assert.equal(h.outside.hp,200);assert.equal(h.ally.hp,0);assert.equal(h.vfx.find(v=>v[1]==='beso-drenaje-curacion')[3],h.outside);
 });
 test(side+' Beso Drenaje sin curación efectiva no dibuja curación',()=>{
  const h=harness(side);for(const u of h.friends)if(u.hp>0)u.hp=u.maxHp;assert(h.ctx.ULTIS_REGISTRO['beso-drenaje'].ejecutar(h.a,null,{enemigos:h.enemies,aliados:h.friends}));h.advance(800);
  assert(!h.vfx.some(v=>v[1]==='beso-drenaje-curacion'));
 });
}
