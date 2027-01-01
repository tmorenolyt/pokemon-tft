// Los estados sustituyen temporalmente el nombre en la carta; no cambian la unidad.
(function(){
'use strict';
let activos=new WeakMap(),enCombate=false;
const nombres={'velocidad-tajo':'+ Velocidad','baya-ataque':'Ataque y At. Esp. ↑','baya-vida':'Vida','baya-energia':'Energía','proteccion-hooh':'Protegiendo','critico-mew':'Crítico garant.','dano-reducido':'Daño ↓','proteccion-mew':'Protegido','energia-maxima':'Coste mov. +50','viento-lento':'Vel. ataque ↓','enfurecido':'Enfurecido','descanso-defensa':'Defensa ↑','curacion-bloqueada':'Sin curación','drenaje-arena':'Drenaje','escudo-agua':'Escudo','armadura-lapras':'Defensa ↑','critico-sobble':'Crítico listo','defensa-zapdos':'Def. Esp. ↓',aire:'Por los aires',paralizado:'Paralizado',congelado:'Congelado',dormido:'Dormido',aturdido:'Aturdido',inmovilizado:'Inmovilizado',silenciado:'Silenciado',empujado:'Empujado',ralentizado:'Ralentizado',provocado:'Provocado',envenenado:'Envenenado',quemado:'Quemado',debilitado:'Debilitado',defensas:'Defensas ↓',miedo:'Atemorizado',escarcha:'Escarcha',electrizado:'Electrizado',guardia:'En guardia','proteccion-absol':'Protegido',acelerado:'Acelerado',giro:'En giro','defensa-giro':'Defensa ↑','energia-bloqueada':'Energía bloqueada',potenciado:'Potenciado','escudo-umbreon':'Escudo','escudo-clefable':'Escudo','escudo-algodon':'Escudo','vulnerable-glaceon':'Vulnerable','regenerando-clefable':'Regenerando','escudo-robado':'Escudo robado','velo-aurora':'Velo Aurora'};
const orden=['aire','paralizado','congelado','dormido','aturdido','inmovilizado','silenciado','empujado','energia','provocado','energia-bloqueada','energia-maxima','ralentizado','viento-lento','dano-reducido','envenenado','quemado','debilitado','curacion-bloqueada','defensas','defensa-zapdos','vulnerable-glaceon','miedo','escarcha','electrizado','enfurecido','guardia','proteccion-absol','proteccion-hooh','critico-mew','proteccion-mew','velocidad-tajo','acelerado','escudo-robado','giro','defensa-giro','baya-vida','baya-energia','baya-ataque','potenciado','escudo-umbreon','escudo-clefable','escudo-algodon','escudo-agua','armadura-lapras','descanso-defensa','drenaje-arena','critico-sobble','regenerando-clefable','velo-aurora'];
const now=()=>performance.now();
function registrar(u,tipo,ms,valor=0,dependeSlow=false,retardo=0){
 if(!enCombate||!u||u.muerto||u.hp<=0||!(ms>0))return;
 let m=activos.get(u);if(!m){m=new Map();activos.set(u,m);}
 const old=m.get(tipo),t=now();m.set(tipo,{desde:old?.hasta>t&&old.desde<=t?t:t+Math.max(0,retardo),hasta:Math.max(t+ms,old?.hasta||0),valor:tipo==='energia'&&old?.hasta>t?old.valor+valor:valor,dependeSlow});
}
function slow(u,etiqueta,seg,pct){
 const s=String(etiqueta||'').toLowerCase(),tipo=s.includes('aires')?'aire':s.includes('paralizado')?'paralizado':s.includes('dormido')?'dormido':s.includes('aturdido')?'aturdido':s.includes('inmovilizado')||pct>=.95?'inmovilizado':'ralentizado';
 registrar(u,tipo,seg*1000,0,true);
}
function energia(u,v){if(v>0)registrar(u,'energia',1050,v);}
function resolver(u,t=now()){
 if(!enCombate||!u||u.muerto||u.hp<=0)return null;
 const e=new Map(),m=activos.get(u);if(m)for(const[k,v]of m){if(v.hasta<=t||((k==='escudo-umbreon'||k==='escudo-clefable'||k==='escudo-algodon'||k==='escudo-agua')&&!(u.escudoActual>0))||(k==='vulnerable-glaceon'&&!(u._dañoAmplificadoHasta>t))||(k==='critico-sobble'&&!u._siguienteMovCritico)||(k==='armadura-lapras'&&!(u.bonusDefense>0))||(k==='defensa-zapdos'&&!(u._rayoCargaStacks>0&&u.reduccionSpDefPct>0))||(k==='curacion-bloqueada'&&!(u._curacionBloqueadaHasta>t))||(v.dependeSlow&&!(u._slowsActivos>0))){m.delete(k);continue;}if(v.desde>t)continue;e.set(k,k==='energia'?'−'+Math.round(v.valor)+' energía':k==='baya-vida'?'+'+Math.round(v.valor)+' vida':k==='baya-energia'?'+'+Math.round(v.valor)+' energía':nombres[k]);}
 const add=(k,c)=>{if(c&&!e.has(k))e.set(k,nombres[k]);};
 add('paralizado',u.frozen&&u._shockParalysis);add('congelado',u.frozen&&!u._shockParalysis&&!e.has('aturdido'));add('silenciado',u._silenciadoHasta>t);add('empujado',u._knockbackUntil>t);add('ralentizado',u._slowsActivos>0);add('provocado',u.taunt);add('envenenado',u.poisonStacks?.length>0);add('quemado',u._quemado||u.burnDamage>0);add('debilitado',u.debilidadStacks>0||u.stacksDebilidad>0);add('defensas',u._debuffDefensasFin>t||u._iconoEscudoRotoFin>t||u.frostAttackReduction>0);add('miedo',u.fearReductionAtk>0||u.fearReductionSpAtk>0||u.fearReductionDefPct>0||u.fearReductionDefFlat>0);add('escarcha',u.frostStacks>0);add('electrizado',u.shockStacks>0);
 add('energia-bloqueada',u._sinRecuperacionEnergiaHasta>t);add('potenciado',u._besitoMimirActivo&&u._besitoMimirHasta>t);
 const tipo=orden.find(k=>e.has(k));return tipo?{tipo,texto:e.get(tipo)}:null;
}
function pintar(u,c){
 if(!u?.pokemon||!c)return;if(u._spriteUid!==undefined&&c.dataset?.spriteUid&&!c.dataset.spriteUid.startsWith(u._spriteUid+':'))return;
 const el=c.querySelector('.unit-name');if(!el)return;const e=resolver(u),texto=e?.texto||u.pokemon.nombre;if(el.textContent!==texto)el.textContent=texto;
 if(e){el.classList.add('estado-nombre-combate');el.dataset.estadoNombre=e.tipo;el.title=u.pokemon.nombre+' · '+texto;}
 else if(el.classList.contains('estado-nombre-combate')){el.classList.remove('estado-nombre-combate');delete el.dataset.estadoNombre;el.removeAttribute('title');}
}
function actualizar(){
 for(const u of [...(window.jugadores||[]),...(window.rivales||[])]){
 if(!u?.pokemon)continue;const r=u._filaGlobal,c=u._colGlobal;if(!Number.isInteger(r)||!Number.isInteger(c)||r<0||r>=5||c<0||c>=8)continue;pintar(u,document.getElementById(c<4?'playerBoard':'enemigoBoard')?.children[r*4+c%4]);
 }
}
window.EstadosNombreCombate={iniciar(){activos=new WeakMap();enCombate=true;},terminar(){enCombate=false;actualizar();activos=new WeakMap();},limpiarUnidad(u){activos.delete(u);},registrar,slow,energia,resolver,pintar,actualizar};
})();
