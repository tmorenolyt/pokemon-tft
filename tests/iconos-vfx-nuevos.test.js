const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,key)=>key});
const moves=[
 ['latigo-cepa','Bulbasaur','Látigo Cepa'],
 ['latigo-cepa','Ivysaur','Látigo Cepa'],
 ['lanzallamas','Charmander','Lanzallamas'],
 ['puno-fuego','Charizard','Puño Fuego'],
 ['bomba-lodo','Venusaur','Bomba Lodo'],
 ['bomba-lodo-haunter','Haunter','Bomba Lodo'],
 ['bomba-lodo-gengar','Gengar','Bomba Lodo'],
 ['rayo-solar','Venusaur','Rayo Solar',true],
 ['llamarada-charmander','Charmeleon','Llamarada',true]
];
for(const [id,nombre,icono,ulti] of moves){
 test(id+' / '+nombre+': solo icono antiguo si falla la animación',()=>{
  const results=[];
  for(const nuevo of [true,false]){
   let time=0, queue=[], icons=[], hits=0, statuses=0, legacyLines=0;
   const a={pokemon:{nombre},ataque:100,ataqueEspecial:100,hp:5000, pos:{fila:0,col:0},actualizarStats(){}};
   const b={pokemon:{nombre:'Objetivo'},hp:5000,pos:{fila:0,col:1},actualizarStats(){}};
   const c=mundo(['js/systems/movimientos-registro-1.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js'],{
    MOVIMIENTOS_REGISTRO:{}, MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
    performance:{now:()=>time},
    setTimeout:(fn,delay)=>queue.push({fn,at:time+(delay||0)}),
    vfxCombateNuevo:{movimiento:()=>nuevo},
    reproducirVfxLatigoCepa:(_a,_b,opts)=>{if(nuevo)queue.push({fn:opts.onImpact,at:690});return nuevo;},
    movObtenerPosicionGlobal:u=>u.pos,movDistanciaChebyshev:()=>1,movDistanciaManhattan:()=>1,
    movCasillasEnLinea:()=>[b.pos],movCasillasEnArea:()=>[b.pos],movUnidadEnPosicion:()=>b,
    movMostrarEfectoVisual:(_u,opts)=>icons.push(opts.icono),
    movMostrarLineaProyectil:()=>legacyLines++,
    movAplicarDaño:()=>hits++,
    movAplicarSlow:()=>statuses++,movAplicarVeneno:()=>statuses++,movAplicarQuemadura:()=>statuses++,
    movAplicarReduccionDefensas:()=>statuses++,mostrarIconoEscudoRoto:()=>statuses++,aplicarEscudoConFade:()=>statuses++,
   });
   assert.equal((ulti?c.ULTIS_REGISTRO:c.MOVIMIENTOS_REGISTRO)[id].ejecutar(a,b,{enemigos:[b],aliados:[a]}),true);
   let persistent;
   while(queue.length){queue.sort((a,b)=>a.at-b.at);const event=queue.shift();time=event.at;event.fn();if(time<4000)persistent=b._iconoLlamaradaFin;}
   assert.equal(icons.includes('mov:'+icono),!nuevo);
   assert.equal(legacyLines>0,!nuevo);
   if(id==='llamarada-charmander')assert.equal(persistent>0,!nuevo);
   results.push({hits,statuses,def:b.bonusDefense});
  }
  assert.deepEqual(results[0],results[1],'daño y estados iguales');
 });
}
