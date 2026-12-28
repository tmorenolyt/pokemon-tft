const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled,side){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damage=[],debuff=[];
 const col=side==='player'?3:4,d=side==='player'?1:-1;
 const a={pokemon:{nombre:name},hp:1000,ataque:100,pos:{fila:2,col},bonusAttackSpeed:1,actualizarStats(){},ultiCarga:7,ultiLista:true};
 const unit=(nombre,fila,c)=>({pokemon:{nombre},hp:1000,pos:{fila,col:c}});
 const near=unit('cerca',2,col+d),tie=unit('empate',1,col+d),far=unit('lejos',0,col+d*3),path=unit('camino',1,col+d*2),off=unit('fuera',3,col+d*2);
 const enemies=[near,tie,far,path,off];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push([now,...args]);return enabled;}},
 performance:{now:()=>now},setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>u.pos,movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarReduccionDefensas:(u,p,t)=>{debuff.push([u.pokemon.nombre,p,t]);u._debuffDefensasFin=now+t*1000;}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,near,tie,far,path,off,enemies,ctx,advance,icons,lines,vfx,damage,debuff};
}
for(const name of ['Rowlet','Dartrix','Decidueye'])for(const side of ['player','enemy']){
 test(name+' '+side+': Sombra Vil mantiene selección, reducción de defensas y nombre',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO['sombra-vil'].ejecutar(h.a,h.tie,{enemigos:h.enemies}));h.advance(1000);
   assert.deepEqual(h.damage,[[0,'empate',180]]);assert.deepEqual(h.debuff,[['empate',.2,8]]);
   assert.equal(h.ctx.EstadosNombreCombate.resolver(h.tie).texto,'Defensas ↓');
   assert.equal(h.icons.includes('mov:Sombra Vil'),!enabled);assert.equal(h.lines.length,enabled?0:1);
   h.advance(8001);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.tie),null);
  }
 });
 test(name+' '+side+': Lluevehojas utiliza la ruta real y daña exclusivamente sus objetivos',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.lluevehojas.ejecutar(h.a,h.far,{enemigos:h.enemies}));h.advance(1000);
   const c=h.a.pos.col,d=side==='player'?1:-1;
   assert.deepEqual(JSON.parse(JSON.stringify(h.vfx[0][5].area)),[{fila:2,col:c+d},{fila:1,col:c+d},{fila:1,col:c+d*2},{fila:0,col:c+d*2},{fila:0,col:c+d*3}]);
   assert.deepEqual(h.damage,[[0,'cerca',240],[120,'empate',240],[240,'camino',240],[360,'lejos',240]]);
   assert.equal(h.off.hp,1000);assert.equal(h.icons.includes('mov:Lluevehojas'),!enabled);assert.equal(h.lines.length,enabled?0:1);
  }
 });
 test(name+' '+side+': Hoja Afilada preserva duración y bonificaciones',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.ULTIS_REGISTRO['hoja-afilada-rowlet'].ejecutar(h.a,h.near,{enemigos:h.enemies}));
   assert.equal(h.a.bonusAttackSpeed,1.44);assert.equal(h.a._hojaAfiladaFin,8000);assert.equal(h.a.ultiCarga,0);assert.equal(h.a.ultiLista,false);
   h.advance(7999);assert.equal(h.a._hojaAfiladaActiva,true);h.advance(8000);assert.equal(h.a._hojaAfiladaActiva,false);assert.equal(h.a.bonusAttackSpeed,1.2);
   assert.equal(h.icons.includes('mov:Hoja Afilada 2'),!enabled);
  }
 });
}
test('Hoja Afilada potencia sólo los proyectiles solicitados por el motor dentro de los 8 segundos',()=>{
 let now=1000;const actual=[],normal=[];
 const ctx=mundo(['js/ui/animaciones.js'],{
  performance:{now:()=>now},vfxFamilias:{start:(id,u,v)=>{actual.push([id,v]);return true;}},
  vfxCombateNuevo:{movimiento:(id,u,v)=>{normal.push([id,v]);return true;}}
 });
 const el={getBoundingClientRect:()=>({left:0,top:0,width:72,height:90})};
 const a={pokemon:{nombre:'Decidueye',tipos:['Planta']},_hojaAfiladaActiva:true,_hojaAfiladaFin:8000};
 const b={hp:100},c={hp:100};
 ctx.mostrarProyectilBasico(a,b,el,el);ctx.mostrarProyectilBasico(a,c,el,el);
 assert.deepEqual(actual,[['hoja-afilada-rowlet-proyectil',b],['hoja-afilada-rowlet-proyectil',c]]);assert.equal(normal.length,0);
 now=8000;ctx.mostrarProyectilBasico(a,b,el,el);assert.deepEqual(normal,[['projectile',b]]);
});
