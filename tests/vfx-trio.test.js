const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled=true){
 let now=0,timers=[],vfx=[],damage=[],icons=[],lines=[],poison=[],legacy=[];
 const unit=(nombre,fila,col,hp=10000)=>({pokemon:{nombre},hp,maxHp:10000,pos:{fila,col},_filaGlobal:fila,_colGlobal:col,ataqueEspecial:100,ultiLista:true,actualizarStats(){},equipo:'player'});
 const a=unit(name,2,2,8000),b=unit('rival',2,3),c=unit('lejano',2,5),f=unit('aliado',1,2,8000);
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push(args);return enabled;},capturarPosicion:u=>({...u.pos})},
 vfxCombateNuevo:{movimiento:(...args)=>{legacy.push(args);return enabled;}},
 performance:{now:()=>now},setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movObtenerPosicionGlobal:u=>({...u.pos}),movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};u._filaGlobal=fila;u._colGlobal=col;},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movCasillasEnLinea:(p,dir,r)=>{const [f,c]={derecha:[0,1],izquierda:[0,-1],arriba:[-1,0],abajo:[1,0]}[dir];return Array.from({length:r},(_,i)=>({fila:p.fila+f*(i+1),col:p.col+c*(i+1)})).filter(p=>p.fila>=0&&p.fila<5&&p.col>=0&&p.col<8);},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),actualizarEscudoVisual(){},renderizarCombate(){},
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},
 movCurar:(u,n)=>{u.hp=Math.min(u.maxHp,u.hp+n);},
 movAplicarSlow:(u,p,t,l)=>{u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);},
 movAplicarVeneno:(u,n,t,a)=>{poison.push([u,n,t]);u.poisonStacks=[{origen:a.pokemon.nombre,tiempoRestante:t}]}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 const run=(id,ult=false,enemies=[b,c],allies=[a,f])=>(ult?ctx.ULTIS_REGISTRO:ctx.MOVIMIENTOS_REGISTRO)[id].ejecutar(a,b,{enemigos:enemies,aliados:allies});
 const effects=id=>vfx.filter(v=>v[0]===id);
 ctx.EstadosNombreCombate.iniciar();return {ctx,a,b,c,f,unit,run,advance,effects,damage,icons,lines,poison,legacy};
}
test('Glaceon: esquirlas de Viento Hielo, número y tiempos originales',()=>{
 for(const enabled of [true,false]){
 const h=harness('Glaceon',enabled);h.a.esquirlasHielo=2;assert(h.run('viento-hielo'));h.advance(1000);
 assert.deepEqual(h.damage,[[0,'rival',135],[100,'rival',135],[200,'rival',135],[300,'rival',135]]);assert.equal(h.a.esquirlasHielo,0);assert.equal(h.effects('viento-hielo-glaceon').length,4);assert.equal(h.icons.length,enabled?0:5);
 }
});
test('Glaceon: Carámbano atraviesa el trayecto real',()=>{
 const h=harness('Glaceon');assert(h.run('carambano'));h.advance(1000);assert.equal(h.damage.length,4);assert(h.damage.every(v=>v[2]===150));assert.equal(h.effects('carambano-glaceon').length,2);assert.equal(h.effects('carambano-glaceon')[0][4].area.length,4);assert.equal(h.icons.length,0);
});
test('Campo Glacial: rombo, inmunidad, estado de daño recibido',()=>{
 const h=harness('Glaceon');h.c.inmuneImpedimentos=true;const fuera=h.unit('fuera',4,5);assert(h.run('campo-glacial',true,[h.b,h.c,fuera]));h.advance(200);
 assert.equal(h.damage.length,2);assert.equal(h.effects('campo-glacial-area')[0][4].area.length,13);assert(h.b.frozen);assert(!h.c.frozen);assert.equal(h.effects('campo-glacial-congelado').length,1);assert.equal(h.effects('campo-glacial-vulnerable').length,2);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Congelado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.c).texto,'Vulnerable');h.advance(1800);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.c),null);
});
for(const name of ['Gossifleur','Eldegoss']){
 test(name+': algodón protege solo a aliados adyacentes durante cuatro segundos',()=>{
 const h=harness(name);const lejos=h.unit('otro',0,0);assert(h.run('rizo-algodon',false,[h.b],[h.a,h.f,lejos]));h.advance(100);
 assert.equal(h.a.escudoActual,850);assert.equal(h.f.escudoActual,500);assert.equal(lejos.escudoActual,undefined);assert.equal(h.effects('rizo-algodon-escudo').length,2);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f).texto,'Escudo');h.advance(4100);assert.equal(h.f.escudoActual,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f),null);assert.equal(h.icons.length,0);
 });
 test(name+': ciclón aplica aceleración y solo empuja a casilla libre',()=>{
 const h=harness(name);h.f.pos={fila:2,col:4};assert(h.run('ciclon-de-hojas'));h.advance(200);assert.equal(h.b.pos.col,3);assert.equal(h.c.pos.col,6);assert.equal(h.effects('ciclon-empuje').length,1);assert.equal(h.f.bonusAttackSpeed,1.3);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f).texto,'Acelerado');h.advance(3100);assert.equal(h.f.bonusAttackSpeed,1);assert.equal(h.icons.length,0);
 });
 test(name+': danza cura y empuja en área sin mover al lanzador',()=>{
 const h=harness(name);assert(h.run('danza-pelusa',true));h.advance(200);assert.equal(h.a.pos.col,2);assert.equal(h.b.pos.col,4);assert.equal(h.c.hp,10000);assert.equal(h.a.hp,8600);assert.equal(h.f.hp,8600);assert.equal(h.effects('danza-pelusa-curacion').length,2);assert.equal(h.effects('danza-pelusa-empuje').length,1);assert.equal(h.icons.length,0);
 });
}
for(const name of ['Haunter','Gengar']){
 test(name+': Bomba Lodo mantiene animación previa y veneno real',()=>{
 const h=harness(name);h.c.inmuneImpedimentos=true;assert(h.run('bomba-lodo-'+name.toLowerCase()));h.advance(600);assert.equal(h.legacy[0][0],'lodo');assert.equal(h.poison.length,1);assert.equal(h.effects('fantasma-veneno').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Envenenado');assert.equal(h.icons.length,0);
 });
 test(name+': Comesueños teletransporta, daña y duerme',()=>{
 const h=harness(name);h.b.hp=9000;assert(h.run('comesuenos'));h.advance(300);assert.equal(h.damage.length,2);assert.equal(h.b.hp,8400);assert.equal(h.effects('fantasma-teletransporte').length,1);assert.equal(h.effects('comesuenos-dormido').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Dormido');assert.equal(h.icons.length,0);
 });
 test(name+': Sobresalto selecciona rival lejano y veneno en área',()=>{
 const h=harness(name);const junto=h.unit('junto',3,5);assert(h.run('sobresalto',true,[h.b,h.c,junto]));h.advance(1000);assert.equal(h.damage.length,2);assert.equal(h.effects('sobresalto-area')[0][2],h.c);assert.equal(h.effects('fantasma-veneno').length,2);assert.equal(h.b.hp,10000);assert.equal(h.icons.length,0);
 });
}
