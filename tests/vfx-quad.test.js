const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled=true){
 let now=0,timers=[],vfx=[],damage=[],icons=[],lines=[],poison=[],legacy=[];
 const unit=(nombre,fila,col,hp=10000)=>({pokemon:{nombre},hp,maxHp:10000,pos:{fila,col},_filaGlobal:fila,_colGlobal:col,ataqueEspecial:100,ataque:100,ultiLista:true,actualizarStats(){},equipo:'player'});
 const a=unit(name,2,2,8000),b=unit('rival',2,3),c=unit('lejano',2,5),f=unit('aliado',1,2,8000);
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-1.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push(args);return enabled;},capturarPosicion:u=>({...u.pos})},
 vfxCombateNuevo:{movimiento:(...args)=>{legacy.push(args);return enabled;}},
 performance:{now:()=>now},setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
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
for(const name of ['Kubfu','Urshifu']){
 test(name+' Azote: tres golpes, crítico y empuje real',()=>{
  const h=harness(name);assert(h.run('azote-torrencial'));h.advance(700);
  assert.deepEqual(h.damage,[[0,'rival',130],[200,'rival',130],[400,'rival',195]]);
  assert.equal(h.b.pos.col,4);assert.equal(h.effects('agua-empuje').length,1);assert.equal(h.effects('kubfu-remate').length,1);assert.equal(h.icons.length,0);
 });
 test(name+' Hidroariete: escudo y daño solo a adyacentes',()=>{
  const h=harness(name);assert(h.run('hidroariete-kubfu'));h.advance(500);
  assert.equal(h.a.escudoActual,450);assert.equal(h.damage.length,1);assert.equal(h.b.hp,9790);
  assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Escudo');h.a.escudoActual=0;assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
 });
 test(name+' Torrente: golpe potenciado y tres golpes con área final',()=>{
  const h=harness(name);const cerca=h.unit('cerca',1,3);assert(h.run('torrente-furioso',true,[h.b,h.c,cerca]));h.advance(2200);
  assert.equal(h.damage.length,5);assert.deepEqual(h.damage.map(v=>v[2]),[150,130,130,195,195]);assert.equal(h.b.pos.col,4);assert.equal(h.a._torrenteFuriosoActivo,false);assert.equal(h.icons.length,0);
 });
}
test('Lapras: Hidropulso conserva 3 olas y curación a aliados reales',()=>{
 const h=harness('Lapras');h.f.hp=10000;assert(h.run('hidropulso'));h.advance(1000);
 assert.equal(h.damage.length,3);assert.equal(h.a.hp,9080);assert.equal(h.f.hp,10000);assert.equal(h.effects('lapras-hidropulso').length,3);assert.equal(h.effects('lapras-cura').length,3);assert.equal(h.icons.length,0);
});
test('Lapras: Canto Mortal conserva defensa y silencio 4s',()=>{
 const h=harness('Lapras');assert(h.run('canto-mortal'));h.advance(700);assert.equal(h.a.bonusDefense,2200);assert.equal(h.a.bonusSpDefense,2200);assert.equal(h.damage.length,3);assert.equal(h.effects('lapras-canto').length,3);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Silenciado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Defensa ↑');h.advance(4100);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b),null);assert.equal(h.icons.length,0);
});
test('Lapras: definitiva empuja y conserva escudo 5s',()=>{
 const h=harness('Lapras');assert(h.run('a-todo-lapras',true));h.advance(700);assert.equal(h.damage.length,1);assert.equal(h.b.pos.col,4);assert.equal(h.a.escudoActual,3600);assert.equal(h.effects('agua-empuje').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Escudo');h.advance(5100);assert.equal(h.a.escudoActual,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
for(const name of ['Sobble','Drizzile','Inteleon']){
 test(name+' Pistola Agua: reparto y trayectoria de los dos enemigos',()=>{
 const h=harness(name);assert(h.run('pistola-agua'));h.advance(700);assert.equal(h.damage.length,2);assert(h.damage.every(v=>v[2]===265));assert.equal(h.effects('sobble-pistola')[0][2],h.c);assert.equal(h.icons.length,0);
 });
 test(name+' Hidroariete: 8 proyectiles al rival con más HP',()=>{
 const h=harness(name);h.b.hp=5000;assert(h.run('hidroariete-'+name.toLowerCase()));h.advance(1000);assert.equal(h.damage.length,16);assert.equal(h.effects('sobble-hidroariete').length,8);assert(h.damage.every(v=>v[1]==='lejano'));assert.deepEqual(h.damage.slice(0,2).map(v=>v[2]),[40,250]);assert.equal(h.icons.length,0);
 });
 test(name+' Aguijón Letal: destino libre, energía y crítico hasta consumo',()=>{
 const h=harness(name);h.a.energy=5;assert(h.run('aguijon-letal',true));h.advance(20);assert.equal(h.a.pos.col,0);assert.equal(h.a.energy,50);assert.equal(h.effects('sobble-dash').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Crítico listo');h.a._siguienteMovCritico=false;assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
 });
}
test('Zapdos: bola y explosión 3 golpes por rival de área',()=>{
 const h=harness('Zapdos');const cerca=h.unit('cerca',1,3);assert(h.run('bola-voltio-zapdos',false,[h.b,h.c,cerca]));h.advance(1000);assert.equal(h.damage.length,7);assert.equal(h.damage[0][2],120);assert(h.damage.slice(1).every(v=>v[2]===60));assert.equal(h.effects('zapdos-explosion').length,1);assert.equal(h.icons.length,0);
});
test('Zapdos: cono hacia delante, reducción acumulable real',()=>{
 const h=harness('Zapdos');const atras=h.unit('atras',2,1);assert(h.run('rayo-carga-zapdos',false,[h.b,h.c,atras]));h.advance(500);assert.equal(h.damage.length,2);assert.equal(atras.hp,10000);assert.equal(h.b.reduccionSpDefPct,.2);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Def. Esp. ↓');assert.equal(h.icons.length,0);
});
test('Zapdos: rayo conecta a cada rival una vez',()=>{
 const h=harness('Zapdos');assert(h.run('rayo-zapdos',true));h.advance(500);assert.deepEqual(h.damage,[[0,'rival',65],[80,'lejano',65]]);assert.equal(h.effects('zapdos-rayo').length,2);assert.equal(h.effects('zapdos-rayo')[1][4].origen,h.b);assert.equal(h.icons.length,0);
});
