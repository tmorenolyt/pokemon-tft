const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled=true){
 let now=0,timers=[],vfx=[],damage=[],icons=[],lines=[],poison=[],legacy=[],random=0;
 const schedule=(fn,delay,interval=0)=>{const job={fn,at:now+delay,interval,cancelled:false};timers.push(job);return job;};
 const unit=(nombre,fila,col,hp=10000)=>({pokemon:{nombre},hp,maxHp:10000,pos:{fila,col},_filaGlobal:fila,_colGlobal:col,ataqueEspecial:100,ataque:100,ultiLista:true,actualizarStats(){},equipo:'player'});
 const a=unit(name,2,2,8000),b=unit('rival',2,3),c=unit('lejano',2,5),f=unit('aliado',1,2,8000);
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-1.js','js/systems/movimientos-registro-2.js','js/systems/movimientos-registro-3.js','js/systems/ultis-registro-1.js','js/systems/ultis-registro-2.js','js/systems/ultis-registro-3.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
 vfxFamilias:{start:(...args)=>{vfx.push(args);return enabled;},capturarPosicion:u=>({...u.pos})},
 vfxCombateNuevo:{movimiento:(...args)=>{legacy.push(args);return enabled;}},
 Math:Object.assign(Object.create(Math),{random:()=>random}),performance:{now:()=>now},setTimeout:schedule,clearTimeout:x=>{if(x)x.cancelled=true;},setInterval:(fn,ms)=>schedule(fn,ms,ms),clearInterval:x=>{if(x)x.cancelled=true;},
 aplicarEscudoConFade:(u,n)=>{u.escudoActual=(u.escudoActual||0)+n;},movKnockup:(u,t)=>{u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,'lanzado por los aires',t,1);},
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movAsegurarPosicionGlobal(){},movObtenerPosicionGlobal:u=>({...u.pos}),movSetPosicionGlobal:(u,fila,col)=>{u.pos={fila,col};u._filaGlobal=fila;u._colGlobal=col;},
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movCasillasEnLinea:(p,dir,r)=>{const [f,c]={derecha:[0,1],izquierda:[0,-1],arriba:[-1,0],abajo:[1,0]}[dir];return Array.from({length:r},(_,i)=>({fila:p.fila+f*(i+1),col:p.col+c*(i+1)})).filter(p=>p.fila>=0&&p.fila<5&&p.col>=0&&p.col<8);},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),actualizarEscudoVisual(){},renderizarCombate(){},
 movAplicarDaño:(_,u,n)=>{damage.push([now,u.pokemon.nombre,n]);u.hp-=n;},
 movCurar:(u,n)=>{u.hp=Math.min(u.maxHp,u.hp+n);},
 movAplicarSlow:(u,p,t,l)=>{u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);},
 movAplicarVeneno:(u,n,t,a)=>{poison.push([u,n,t]);u.poisonStacks=[{origen:a.pokemon.nombre,tiempoRestante:t}]}
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;if(!x.cancelled){x.fn();if(x.interval&&!x.cancelled){x.at=now+x.interval;timers.push(x);}}}now=ms;}
 const run=(id,ult=false,enemies=[b,c],allies=[a,f])=>(ult?ctx.ULTIS_REGISTRO:ctx.MOVIMIENTOS_REGISTRO)[id].ejecutar(a,b,{enemigos:enemies,aliados:allies});
 const effects=id=>vfx.filter(v=>v[0]===id);
 ctx.jugadores=[a,f];ctx.rivales=[b,c];ctx.EstadosNombreCombate.iniciar();return {ctx,a,b,c,f,unit,run,advance,effects,damage,icons,lines,poison,legacy,setRandom:v=>{random=v;}};
}

test('Ho-Oh resucita al aliado, vuelve a su mitad y muestra renacer',()=>{
 const h=harness('Ho-Oh');h.f.hp=0;h.f.muerto=true;h.f.pos={fila:1,col:5};h.f._colGlobal=5;assert(h.run('llama-reavivadora'));h.advance(1500);assert.equal(h.f.hp,10000);assert.equal(h.f.muerto,false);assert(h.f._colGlobal<4);assert.equal(h.effects('hooh-renacer').length,1);assert.equal(h.icons.length,0);
});
test('Ho-Oh cura solo al aliado real',()=>{
 const h=harness('Ho-Oh');h.f.hp=2000;assert(h.run('llama-reavivadora'));h.advance(500);assert.equal(h.f.hp,6500);assert.equal(h.effects('hooh-curar')[0][2],h.f);assert.equal(h.icons.length,0);
});
test('Ho-Oh Giro Fuego: escudo y tres impactos cercanos',()=>{
 const h=harness('Ho-Oh');assert(h.run('giro-fuego-hooh'));h.advance(2100);assert.equal(h.a.escudoActual,10000);assert.equal(h.damage.length,3);assert.equal(h.damage[0][2],75);assert.equal(h.effects('hooh-impacto').length,3);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Protegiendo');h.advance(3100);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Escudo');assert.equal(h.icons.length,0);
});
test('Ho-Oh Viento Afín: mejora y ralentización reales',()=>{
 const h=harness('Ho-Oh');assert(h.run('viento-afin',true));h.advance(5100);assert.equal(h.f.bonusAttackSpeed,1.3);assert.equal(h.b.bonusAttackSpeed,.7);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f).texto,'Acelerado');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Vel. ataque ↓');assert.equal(h.effects('hooh-afin').length,4);assert.equal(h.icons.length,0);
});
test('Mewtwo conserva transformación y crítico de 5s',()=>{
 const h=harness('Mewtwo');assert(h.run('teletransporte'));h.advance(1000);assert.equal(h.a.spriteIdAlternativo,'mega-mewtwo-x');assert.equal(h.a.critGuaranteed,true);assert(h.effects('mew-portal').length);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Crítico garant.');h.advance(5350);assert.equal(h.a.critGuaranteed,false);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
test('Mewtwo Psicoonda: daño y reducción persistente',()=>{
 const h=harness('Mewtwo');assert(h.run('psicoonda'));h.advance(500);assert.equal(h.b.bonusDamage,.8);assert.equal(h.a.bonusDamageReduction,.3);assert.equal(h.damage[0][2],250);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Daño ↓');assert.equal(h.icons.length,0);
});
test('Mewtwo Espacio Raro: no simula drenaje, restaura máximo',()=>{
 const h=harness('Mewtwo');h.b.energyGauge=70;h.c.energyGauge=100;assert(h.run('espacio-raro',true));h.advance(100);assert.equal(h.b.energyGauge,120);assert.equal(h.c.energyGauge,150);assert.equal(h.effects('mew-espacio').length,1);assert.equal(h.effects('mew-espacio')[0][1],h.a);assert.equal(h.effects('mew-espacio')[0][2],undefined);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Coste mov. +50');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.c).texto,'Coste mov. +50');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f),null);h.advance(5100);assert.equal(h.b.energyGauge,70);assert.equal(h.c.energyGauge,100);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b),null);assert.equal(h.icons.length,0);
});
test('Miraidon Cometa Draco: cinco meteoros y área real',()=>{
 const h=harness('Miraidon');const vecino=h.unit('vecino',1,3);assert(h.run('cometa-draco',false,[h.b,vecino]));h.advance(1100);assert.equal(h.effects('mira-cometa').length,5);assert.equal(h.effects('mira-cometa-area').length,5);assert.equal(h.damage.length,10);assert.equal(h.icons.length,0);
});
test('Miraidon Rayo Carga: pulsos hasta eliminar al objetivo',()=>{
 const h=harness('Miraidon');h.b.hp=60;const fuera=h.unit('fuera',1,3);
 assert(h.run('rayo-carga-miraidon',false,[h.b,h.c,fuera]));h.advance(1000);
 assert.deepEqual(h.damage,[[0,'rival',35],[0,'lejano',35],[400,'rival',35],[400,'lejano',35]]);
 const pulsos=h.effects('mira-rayo');assert.equal(pulsos.length,2);
 for(const pulso of pulsos){assert.equal(pulso[2],h.c);assert.equal(pulso[3].length,2);assert(pulso[3].includes(h.b));assert(pulso[3].includes(h.c));}
 assert.equal(h.icons.length,0);assert.equal(h.lines.length,0);assert.equal(fuera.hp,10000);
});
test('Miraidon Rayo Carga: un enemigo y respaldo visual',()=>{
 const h=harness('Miraidon',false);h.b.hp=20;assert(h.run('rayo-carga-miraidon',false,[h.b]));h.advance(1000);
 assert.deepEqual(h.damage,[[0,'rival',35]]);assert.equal(h.effects('mira-rayo').length,1);assert.equal(h.lines.length,1);assert.equal(h.icons.length,1);
});
test('Miraidon Motor Hadrónico: duración y respeto de inmunidad',()=>{
 const h=harness('Miraidon');h.c.inmuneImpedimentos=true;assert(h.run('motor-hadronico',true));h.advance(100);assert.equal(h.a.bonusMoveDamage,1.15);assert.equal(h.effects('mira-aturdido').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Aturdido');assert.equal(h.ctx.EstadosNombreCombate.resolver(h.c),null);h.advance(5100);assert.equal(h.a.bonusMoveDamage,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
test('Zacian Garra Metal: extra solo si el escudo sigue activo',()=>{
 const h=harness('Zacian');h.b.escudoActual=1000;assert(h.run('garra-metal'));h.advance(500);assert.equal(h.damage.length,2);assert.equal(h.damage[0][2],365);assert.equal(h.effects('zac-escudo').length,1);assert.equal(h.icons.length,0);
});
for(const [id,ulti] of [['tajo-supremo',false],['tajo-supremo-zacian',true]])test('Zacian '+id+': todos los objetivos y extra de escudo',()=>{
 const h=harness('Zacian');h.c.escudoActual=1000;assert(h.run(id,ulti));h.advance(500);assert.equal(h.damage.length,3);assert.equal(h.damage[0][2],550);assert.equal(h.effects('zac-tajo').length,2);assert.equal(h.effects('zac-escudo').length,1);assert.equal(h.icons.length,0);
});
test('Miraidon Rayo Carga: también dispara desde la mitad rival',()=>{
 const h=harness('Miraidon');h.a.equipo='enemy';h.a.pos={fila:2,col:6};h.b.pos={fila:2,col:5};h.c.pos={fila:2,col:2};h.b.hp=20;
 assert(h.run('rayo-carga-miraidon'));h.advance(1000);
 assert.deepEqual(h.damage,[[0,'rival',35],[0,'lejano',35]]);
 assert.equal(h.effects('mira-rayo').length,1);assert.equal(h.effects('mira-rayo')[0][2],h.c);
});
