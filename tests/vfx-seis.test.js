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
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;if(!x.cancelled){x.fn();if(x.interval&&!x.cancelled){x.at=now+x.interval;timers.push(x);}}}now=ms;}
 const run=(id,ult=false,enemies=[b,c],allies=[a,f])=>(ult?ctx.ULTIS_REGISTRO:ctx.MOVIMIENTOS_REGISTRO)[id].ejecutar(a,b,{enemigos:enemies,aliados:allies});
 const effects=id=>vfx.filter(v=>v[0]===id);
 ctx.EstadosNombreCombate.iniciar();return {ctx,a,b,c,f,unit,run,advance,effects,damage,icons,lines,poison,legacy,setRandom:v=>{random=v;}};
}
test('Dragonite Danza Dragón: desplazamiento real, mejora y expiración',()=>{
 const h=harness('Dragonite');assert(h.run('danza-dragon'));h.advance(1000);assert.equal(h.a.pos.fila,3);assert.equal(h.a.bonusAttackSpeed,1.4);assert.equal(h.a.dañoPorcentajeMaxHPObjetivo,.05);assert.equal(h.effects('dragon-lateral').length,1);assert.equal(h.effects('dragon-danza').length,1);h.advance(5100);assert.equal(h.a.bonusAttackSpeed,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
test('Dragonite Enfado: conserva 8s y daño básico en área',()=>{
 const h=harness('Dragonite');assert(h.run('enfado'));h.advance(1000);assert(h.a.areaDamage);assert.equal(h.a.basicAttackDamageMultiplier,1.8);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Enfurecido');h.advance(8100);assert(!h.a.areaDamage);assert.equal(h.a.basicAttackDamageMultiplier,1);assert.equal(h.icons.length,0);
});
test('Dragonite Salto Sideral: escudo, radio 2 y 5 meteoros a 3 estrellas',()=>{
 const h=harness('Dragonite');h.a.nivel=3;assert(h.run('salto-sideral',true));h.advance(1700);assert.equal(h.a.escudoActual,1650);assert.equal(h.effects('dragon-meteoro').length,5);assert.equal(h.damage.length,7);assert.equal(h.effects('seis-aire').length,2);assert.equal(h.icons.length,0);
});
test('Gyarados Bote: salto y aire solo en objetivo',()=>{
 const h=harness('Gyarados');const cerca=h.unit('cerca',1,3);assert(h.run('bote',false,[h.b,h.c,cerca]));h.advance(1100);assert.equal(h.damage.length,2);assert.equal(h.effects('seis-aire').length,1);assert.equal(h.effects('seis-aire')[0][2],h.b);assert.equal(h.icons.length,0);
});
test('Gyarados Acua Cola: 3 impactos y cura real',()=>{
 const h=harness('Gyarados');assert(h.run('acua-cola'));h.advance(900);assert.equal(h.damage.length,6);assert.equal(h.a.hp,8540);assert.equal(h.effects('gyarados-cola').length,3);assert.equal(h.effects('seis-curacion').length,3);assert.equal(h.icons.length,0);
});
test('Gyarados Chapuzón: inmersión, destinos permitidos y dispersión',()=>{
 const h=harness('Gyarados');h.b.equipo='enemy';h.c.equipo='enemy';assert(h.run('chapuzon-del-dragon',true));h.advance(700);assert.equal(h.effects('gyarados-inmersion').length,1);assert.equal(h.effects('gyarados-dispersion').length,1);assert(h.b.pos.col>=4);assert.equal(h.damage.length,1);assert.equal(h.icons.length,0);
});
test('Hoopa Truco: escudo y cinco ticks de energía, vínculo expira',()=>{
 const h=harness('Hoopa');h.f.energy=0;assert(h.run('truco'));h.advance(5000);assert.equal(h.f.escudoActual,650);assert.equal(h.f.energy,20);assert.equal(h.effects('seis-energia').length,5);assert.equal(h.a._anilloTrucoAliado,null);assert.equal(h.icons.length,0);
});
test('Hoopa Bola Sombra: bloqueo de curación y vulnerabilidad',()=>{
 const h=harness('Hoopa');assert(h.run('bola-sombra'));h.advance(500);assert.equal(h.b._curacionBloqueadaHasta,4250);assert.equal(h.b._dañoAmplificadoFactor,1.2);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Sin curación');assert.equal(h.icons.length,0);h.advance(4300);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b),null);
});
for(const tipo of [0,1,2])test('Hoopa Portal: efecto '+tipo+' sigue selección real',()=>{
 const h=harness('Hoopa');h.setRandom((tipo+.1)/3);h.f.energy=10;assert(h.run('portal-desatado',true));h.advance(300);
 assert.equal(h.effects('hoopa-portal').at(-1)[4].phase,tipo);
 if(tipo===0){assert.equal(h.f.hp,9500);assert.equal(h.effects('seis-curacion').length,2);}
 if(tipo===1){assert.equal(h.f.energy,25);assert.equal(h.effects('seis-energia').length,2);}
 if(tipo===2){assert.equal(h.f.bonusAttack,1.25);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.f).texto,'Potenciado');h.advance(4300);assert.equal(h.f.bonusAttack,1);}
 assert.equal(h.icons.length,0);
});
test('Snorlax Descanso: cura y defensa, sin inventar sueño',()=>{
 const h=harness('Snorlax');assert(h.run('descanso'));h.advance(500);assert.equal(h.a.hp,8190);assert.equal(h.a.bonusDefense,2200);assert.equal(h.a.bonusSpDefense,2200);assert.equal(h.effects('snorlax-descanso').length,1);assert.equal(h.effects('snorlax-descanso')[0][1],h.a);assert.equal(h.effects('snorlax-bostezo').length,0);assert.equal(h.effects('snorlax-dormido').length,0);assert.equal(h.b._slowsActivos,undefined);assert.equal(h.c._slowsActivos,undefined);assert.equal(h.damage.length,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Defensa ↑');h.advance(4100);assert.equal(h.a.bonusDefense,0);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
test('Snorlax Bostezo: sueño solo en rivales sin inmunidad',()=>{
 const h=harness('Snorlax');const inmune=h.unit('inmune',1,3);inmune.inmuneImpedimentos=true;assert(h.run('bostezo',false,[h.b,inmune]));h.advance(400);assert.equal(h.effects('snorlax-dormido').length,1);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.b).texto,'Dormido');assert.equal(h.ctx.EstadosNombreCombate.resolver(inmune),null);assert.equal(h.icons.length,0);
});
test('Snorlax Remolón: vida máxima, regeneración y rodadas 3 estrellas',()=>{
 const h=harness('Snorlax');h.a.nivel=3;assert(h.run('remolon-sin-parangon',true));h.advance(5300);assert.equal(h.a.maxHp,11000);assert.equal(h.a.hp,11000);assert.equal(h.effects('snorlax-rodada').length,2);assert.equal(h.damage.length,3);assert.equal(h.effects('seis-aire').length,3);assert.equal(h.icons.length,0);
});
test('Sylveon Llama: 4 proyectiles, aumentan a 6 y después 8',()=>{
 const h=harness('Sylveon');assert(h.run('llama-embrujada'));h.advance(1000);assert.equal(h.effects('sylveon-llama').length,4);assert(h.run('llama-embrujada'));h.advance(2000);assert.equal(h.effects('sylveon-llama').length,10);assert.equal(h.icons.length,0);
});
test('Sylveon Vozarrón: tres pulsos, dirección y enemigos reales',()=>{
 const h=harness('Sylveon');const atras=h.unit('atras',2,1);assert(h.run('vozarron',false,[h.b,h.c,atras]));h.advance(1600);assert.equal(h.effects('sylveon-voz').length,3);assert.equal(h.damage.length,6);assert.equal(atras.hp,10000);assert.equal(h.icons.length,0);
});
test('Sylveon Donaire: área, cura y energía',()=>{
 const h=harness('Sylveon');assert(h.run('donaire-feerico',true));h.advance(800);assert.equal(h.a.hp,10000);assert.equal(h.a.energy,50);assert.equal(h.effects('sylveon-area').length,1);assert.equal(h.damage.length,2);assert.equal(h.icons.length,0);
});
test('Tyranitar Roca Afilada: ciclo de 1, 2, 3 casillas',()=>{
 const h=harness('Tyranitar');for(let i=0;i<3;i++){assert(h.run('roca-afilada'));h.advance((i+1)*500);}assert.deepEqual(h.effects('tyranitar-rocas').map(v=>v[4].area.length),[3,6,9]);assert.equal(h.damage.filter(v=>v[1]==='lejano').length,1);assert.equal(h.icons.length,0);
});
test('Tyranitar Tormenta: drenaje 3s y tres ticks',()=>{
 const h=harness('Tyranitar');assert(h.run('tormenta-de-arena'));h.advance(2500);assert.equal(h.a.lifesteal,.5);assert.equal(h.damage.length,3);h.advance(3100);assert.equal(h.a.lifesteal,0);assert.equal(h.icons.length,0);
});
test('Tyranitar Cólera: aura y bonus 6s, sin duplicar definitiva',()=>{
 const h=harness('Tyranitar');assert(h.run('colera-titanica',true));h.advance(600);assert.equal(h.a.bonusAttackSpeed,1.8);assert(h.a.critGuaranteed&&h.a.inmuneImpedimentos);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'Enfurecido');assert.equal(h.run('colera-titanica',true),false);h.advance(6100);assert.equal(h.a.bonusAttackSpeed,1);assert(!h.a._tyranitarBerserkActivo);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);assert.equal(h.icons.length,0);
});
