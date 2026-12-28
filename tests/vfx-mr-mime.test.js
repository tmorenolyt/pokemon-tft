const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(success,side='player'){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damage=[],heals=[],energy=[],slows=[];
 const a={pokemon:{nombre:'Mr. Mime'},equipo:side,ataqueEspecial:100,hp:500,maxHp:1000,pos:{fila:2,col:side==='player'?3:4},ultiCarga:6,ultiLista:true};
 const d=side==='player'?1:-1,c=a.pos.col;
 const unit=(name,fila,col,extra={})=>({pokemon:{nombre:name},hp:1000,energy:5,pos:{fila,col},...extra});
 const enemies=[unit('frente',2,c+d),unit('diagonal',1,c+d,{inmuneImpedimentos:true}),unit('fuera',0,c+d)];
 const ctx=mundo(['js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push([now,...args]);return success;}},
 EstadosNombreCombate:{energia:(u,n)=>{if(n>0)energy.push([now,u.pokemon.nombre,n]);}},
 setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>u.pos,
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++){if(df||dc)a.push({fila:p.fila+df,col:p.col+dc});}return a;},
 movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),movMostrarLineaProyectil:()=>lines.push(1),
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},movCurar:(_,n)=>{heals.push(n);a.hp+=n;},movAplicarSlow:(u,p,t,tag)=>slows.push([u.pokemon.nombre,p,t,tag]),
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 return {a,enemies,ctx,advance,icons,lines,vfx,damage,heals,energy,slows};
}
for(const side of ['player','enemy']){
 test('Mr. Mime Cambiafuerza: '+side+' seis golpes, drenaje real y curación',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.cambiafuerza.ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));h.advance(1500);
   assert.deepEqual(h.damage,Array.from({length:6},(_,i)=>[i*200,'frente',12]));assert.deepEqual(h.energy,[[0,'frente',2],[200,'frente',2],[400,'frente',1]]);assert.deepEqual(h.heals,[100]);assert.equal(h.enemies[0].energy,0);
   assert.equal(h.icons.includes('mov:Cambiafuerza'),!enable);assert.equal(h.lines.length,enable?0:1);assert(h.vfx.some(v=>v[1]==='cambiafuerza-curacion'));
  }
 });
 test('Mr. Mime Psíquico: '+side+' área de 8 casillas e inmunidad',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.psiquico.ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));h.advance(1500);
   assert.deepEqual(h.damage,[[0,'diagonal',160],[0,'frente',160]]);assert.deepEqual(h.slows,[['frente',1,1,'(Inmovilizado por Psíquico)']]);
   assert.equal(h.icons.includes('mov:Psíquico'),!enable);assert.equal(h.vfx[0][5].area.length,8);assert.equal(h.vfx.filter(v=>v[1]==='psiquico-inmovilizado').length,1);
  }
 });
 test('Mr. Mime Pasen y Vean: '+side+' daño, ralentización y provocación intactos',()=>{
  for(const enable of [true,false]){
   const h=harness(enable,side);assert(h.ctx.ULTIS_REGISTRO['pasen-y-vean'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));h.advance(1500);
   assert.deepEqual(h.damage,[[0,'diagonal',345],[100,'frente',345]]);assert.equal(h.slows.length,2);assert.equal(h.enemies[0].taunt.atacante,h.a);assert.equal(h.enemies[1].taunt.duracion,3);assert.equal(h.enemies[2].taunt,undefined);
   assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.icons.includes('mov:Pasen y Vean'),!enable);assert.equal(h.vfx.filter(v=>v[1]==='pasen-y-vean-impacto').length,2);
  }
 });
}
test('Provocado sustituye temporalmente el nombre antes que Ralentizado',()=>{
 const env=mundo(['js/ui/estadosNombreCombate.js'],{performance:{now:()=>1000}});const u={hp:100,_slowsActivos:1,taunt:{atacante:{hp:100}}};
 env.EstadosNombreCombate.iniciar();env.EstadosNombreCombate.slow(u,'(Pasen y Vean)',3,.30);
 assert.equal(env.EstadosNombreCombate.resolver(u).texto,'Provocado');u.taunt=null;
 assert.equal(env.EstadosNombreCombate.resolver(u).texto,'Ralentizado');u._slowsActivos=0;assert.equal(env.EstadosNombreCombate.resolver(u),null);
});
