const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled,side){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damage=[],debuff=[],moves=[];
 const col=side==='player'?1:6,d=side==='player'?1:-1;
 const a={pokemon:{nombre:name},hp:1000,maxHp:1000,ataque:100,pos:{fila:2,col},bonusAttackSpeed:1,bonusDamageReduction:1,actualizarStats(){},ultiCarga:5,ultiLista:true};
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c}});
 const target=unit('principal',2,col+d*3),near=unit('cerca',1,col+d*3,400),low=unit('bajo',3,col+d*3,200),off=unit('fuera',0,col+d*3);
 const enemies=[target,near,low,off];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push([now,...args]);return enabled;},capturarPosicion:u=>enabled?{cx:u.pos.col*72,cy:u.pos.fila*90}:null},
 performance:{now:()=>now},setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};moves.push([now,fila,col]);return true;},renderizarCombate(){},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarReduccionDefensas:(u,p,t)=>{debuff.push([u.pokemon.nombre,p,t]);u._debuffDefensasFin=now+t*1000;}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,low,off,enemies,ctx,advance,icons,lines,vfx,damage,debuff,moves,col,d,unit};
}
for(const name of ['Scorbunny','Raboot','Cinderace'])for(const side of ['player','enemy']){
 test(name+' '+side+': Ascuas conserva el objetivo, el daño y respaldo',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.ascuas.ejecutar(h.a,h.target,{enemigos:h.enemies}));h.advance(1000);
   assert.deepEqual(h.damage,[[0,'principal',200]]);assert.equal(h.icons.includes('mov:Ascuas'),!enabled);assert.equal(h.lines.length,enabled?0:1);assert.equal(h.moves.length,0);
  }
 });
 test(name+' '+side+': Patada Ígnea entra por casilla libre, golpea y vuelve si puede',()=>{
  for(const enabled of [true,false])for(const blockReturn of [true,false]){
   const h=harness(name,enabled,side);const allies=[h.a,h.unit('bloqueo destino',2,h.col+h.d*2)];
   assert(h.ctx.MOVIMIENTOS_REGISTRO['patada-ignea'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:allies}));
   const dest={fila:1,col:h.col+h.d*2};assert.deepEqual(h.a.pos,dest);
   h.advance(250);assert.deepEqual(h.damage,[[250,'principal',150]]);assert.deepEqual(h.debuff,[['principal',.25,5]]);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Defensas ↓');
   if(blockReturn)allies.push(h.unit('bloqueo regreso',2,h.col));
   h.advance(600);assert.deepEqual(h.a.pos,blockReturn?dest:{fila:2,col:h.col});
   assert.equal(h.vfx.some(v=>v[1]==='patada-ignea-vuelta'),enabled&&!blockReturn);
   assert.equal(h.vfx.filter(v=>v[1]==='patada-ignea-impacto').length,1);assert.equal(h.icons.includes('mov:Patada Ígnea'),!enabled);assert.equal(h.lines.length,enabled?0:1);
   h.advance(5250);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target),null);
  }
 });
 test(name+' '+side+': Amago mantiene los impactos reales, guardia y velocidad',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.ULTIS_REGISTRO.amago.ejecutar(h.a,h.target,{enemigos:h.enemies}));assert.equal(h.a.bonusAttackSpeed,1.3);assert.equal(h.a.bonusDamageReduction,.5);assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'En guardia');
   h.advance(1000);assert.deepEqual(h.damage,[[0,'principal',180],[100,'cerca',229],[200,'bajo',280]]);assert.equal(h.off.hp,1000);
   assert.equal(h.vfx.filter(v=>v[1]==='amago-bola').length,1);assert.equal(h.vfx.filter(v=>v[1]==='amago-bola-secundaria').length,2);
   assert.equal(h.icons.includes('mov:Amago'),!enabled);assert.equal(h.lines.length,enabled?0:3);
   h.advance(1500);assert.equal(h.a.bonusDamageReduction,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Acelerado');
   h.advance(4000);assert.equal(h.a.bonusAttackSpeed,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
  }
 });
}
test('Patada Ígnea sin huecos no inventa desplazamiento',()=>{
 const h=harness('Cinderace',true,'player'),allies=[h.a];
 for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(dr||dc)allies.push(h.unit('bloqueo',h.target.pos.fila+dr,h.target.pos.col+dc));
 assert(h.ctx.MOVIMIENTOS_REGISTRO['patada-ignea'].ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:allies}));h.advance(1000);
 assert.equal(h.moves.length,0);assert.deepEqual(h.damage,[[250,'principal',150]]);assert(!h.vfx.some(v=>v[1]==='patada-ignea-vuelta'));
});
