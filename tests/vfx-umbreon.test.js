const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(enabled,side){
 let time=0,timers=[],icons=[],lines=[],vfx=[],damage=[],slow=[],escudos=[],updated=[];
 const col=side==='player'?3:4,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,escudoActual=0)=>({pokemon:{nombre},hp:1000,maxHp:1000,pos:{fila,col:c},equipo:side,ataque:100,escudoActual,ultiCarga:5,ultiLista:true});
 const a=unit('Umbreon',2,col,50),target=unit('principal',2,col+d,110),near=unit('cerca',1,col+d,0),far=unit('distancia2',2,col+d*2,220),off=unit('fuera',2,col+d*3,330),enemies=[target,near,far,off];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push([time,...args]);return enabled;}},
 performance:{now:()=>time},setTimeout:(fn,delay)=>timers.push({fn,at:time+delay}),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([time,u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarSlow:(u,p,t,l)=>{slow.push([time,u.pokemon.nombre,p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);},
 aplicarEscudoConFade:(u,n)=>{escudos.push(n);u.escudoActual+=n;},actualizarEscudoVisual:u=>updated.push(u.pokemon.nombre)
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();time=x.at;x.fn();}time=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,far,off,enemies,ctx,advance,icons,lines,vfx,damage,slow,escudos,updated};
}
for(const side of ['player','enemy']){
 test('Umbreon '+side+': Alarido conserva escudo y daño de radio 1',()=>{
  for(const enabled of [true,false]){
   const h=harness(enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.alarido.ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(1000);
   assert.deepEqual(h.escudos,[900]);assert.equal(h.a.escudoActual,950);assert.equal(h.damage.length,2);assert(h.damage.every(v=>v[2]===13));assert.deepEqual(h.damage.map(v=>v[1]).sort(),['cerca','principal']);assert.equal(h.far.hp,1000);assert.equal(h.off.hp,1000);assert.equal(h.icons.length,enabled?0:3);assert.equal(h.lines.length,enabled?0:2);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Escudo');h.a.escudoActual=0;assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
  }
 });
 test('Umbreon '+side+': Mal de Ojo mantiene estados, inmunidad y área',()=>{
  for(const enabled of [true,false]){
   const h=harness(enabled,side);h.near.inmuneImpedimentos=true;assert(h.ctx.MOVIMIENTOS_REGISTRO['mal-de-ojo'].ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(600);
   assert.deepEqual(h.escudos,[650]);assert.equal(h.a.escudoActual,700);assert.equal(h.damage.length,0);assert.equal(h.slow.length,1);assert.deepEqual(h.slow[0].slice(1),['principal',1,3]);assert.equal(h.target.taunt.atacante,h.a);assert.equal(h.near.taunt.atacante,h.a);assert.equal(h.far.taunt,undefined);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Inmovilizado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near).texto,'Provocado');assert.equal(h.icons.length,enabled?0:5);
   h.target.taunt=null;h.target._slowsActivos=0;h.advance(3100);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);
  }
 });
 test('Umbreon '+side+': Eclipse roba exclusivamente escudos reales de radio 2',()=>{
  for(const enabled of [true,false]){
   const h=harness(enabled,side);const pos={...h.a.pos};assert(h.ctx.ULTIS_REGISTRO['pirueta-del-eclipse'].ejecutar(h.a,h.target,{enemigos:h.enemies}));
   assert.deepEqual(h.a.pos,pos);assert.deepEqual(h.escudos,[600]);assert.equal(h.a.escudoActual,980);assert.equal(h.target.escudoActual,0);assert.equal(h.far.escudoActual,0);assert.equal(h.off.escudoActual,330);
   assert.deepEqual(h.vfx.filter(v=>v[1]==='pirueta-eclipse-robo').map(v=>v[3].pokemon.nombre).sort(),['distancia2','principal']);
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Escudo robado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.near),null);
   h.advance(900);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);assert.equal(h.damage.length,3);assert(h.damage.every(v=>v[2]===80));assert.equal(h.off.hp,1000);assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.icons.length,enabled?0:6);
  }
 });
}
test('Eclipse sin escudos robables no inicia el efecto de transferencia',()=>{
 const h=harness(true,'player');h.target.escudoActual=0;h.far.escudoActual=0;
 assert(h.ctx.ULTIS_REGISTRO['pirueta-del-eclipse'].ejecutar(h.a,h.target,{enemigos:h.enemies}));assert.equal(h.a.escudoActual,650);assert(!h.vfx.some(v=>v[1]==='pirueta-eclipse-robo'));assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);
});
