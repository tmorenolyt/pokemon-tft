const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const cases={
 'Ho-Oh':['hooh-renacer','hooh-curar','hooh-giro','hooh-impacto','hooh-viento','hooh-afin'],
 Mewtwo:['mew-portal','mew-critico','mew-onda','mew-defensa','mew-espacio'],
 Miraidon:['mira-cometa','mira-cometa-area','mira-rayo','mira-motor','mira-aturdido'],
 Zacian:['zac-garra','zac-tajo','zac-escudo'],

 Dragonite:['dragon-danza','dragon-enfado','dragon-lateral','dragon-salto','dragon-escudo','dragon-impacto','dragon-area','dragon-meteoro','seis-aire'],
 Gyarados:['gyarados-salto','gyarados-inmersion','gyarados-nado','gyarados-cola','gyarados-area','gyarados-impacto','gyarados-dispersion','seis-aire','seis-curacion'],
 Hoopa:['hoopa-truco','hoopa-enlace','hoopa-escudo','hoopa-sombra','hoopa-vulnerable','hoopa-replica','hoopa-portal','hoopa-potenciado','seis-curacion','seis-energia'],
 Snorlax:['snorlax-descanso','snorlax-bostezo','snorlax-dormido','snorlax-regenera','snorlax-golpe','snorlax-rodada','snorlax-impacto','seis-aire','seis-curacion'],
 Sylveon:['sylveon-llama','sylveon-voz','sylveon-salto','sylveon-area','sylveon-impacto','seis-curacion','seis-energia'],
 Tyranitar:['tyranitar-rocas','tyranitar-impacto','tyranitar-arena','tyranitar-colera','seis-aire'],
 Kubfu:['kubfu-golpe','kubfu-remate','kubfu-torrente','kubfu-hidroariete','kubfu-escudo','agua-impacto','agua-empuje'],
 Urshifu:['kubfu-golpe','kubfu-remate','kubfu-torrente','kubfu-hidroariete','kubfu-escudo','agua-impacto','agua-empuje'],
 Lapras:['lapras-hidropulso','lapras-ola','lapras-canto','lapras-armadura','lapras-silencio','lapras-escudo','lapras-cura','agua-impacto','agua-empuje'],
 Sobble:['sobble-pistola','sobble-hidroariete','sobble-dash','sobble-critico','agua-impacto'],
 Drizzile:['sobble-pistola','sobble-hidroariete','sobble-dash','sobble-critico','agua-impacto'],
 Inteleon:['sobble-pistola','sobble-hidroariete','sobble-dash','sobble-critico','agua-impacto'],
 Zapdos:['zapdos-bola','zapdos-explosion','zapdos-impacto','zapdos-cono','zapdos-debilidad','zapdos-rayo'],
 Glaceon:['viento-hielo-glaceon','carambano-glaceon','glaceon-impacto','campo-glacial-area','campo-glacial-congelado','campo-glacial-vulnerable'],
 Gossifleur:['rizo-algodon-escudo','ciclon-hojas','ciclon-impacto','ciclon-empuje','ciclon-acelerado','danza-pelusa-salto','danza-pelusa-impacto','danza-pelusa-empuje','danza-pelusa-curacion'],
 Eldegoss:['rizo-algodon-escudo','ciclon-hojas','ciclon-impacto','ciclon-empuje','ciclon-acelerado','danza-pelusa-salto','danza-pelusa-impacto','danza-pelusa-empuje','danza-pelusa-curacion'],
 Haunter:['fantasma-veneno','comesuenos-carga','fantasma-teletransporte','comesuenos-impacto','comesuenos-dormido','sobresalto-area','sobresalto-impacto'],
 Gengar:['fantasma-veneno','comesuenos-carga','fantasma-teletransporte','comesuenos-impacto','comesuenos-dormido','sobresalto-area','sobresalto-impacto'],
 Espeon:['psicocarga-espeon','premonicion-espeon-aviso','premonicion-espeon-area','premonicion-espeon-impacto','premonicion-espeon-slow','poder-reserva-espeon','poder-reserva-proyectil'],
 Clefable:['senuelo-clefable','senuelo-escudo','senuelo-provocado','luz-lunar-clefable','luz-lunar-curacion','beso-drenaje-clefable','beso-drenaje-impacto','beso-drenaje-corazon','beso-drenaje-curacion'],
 Absol:['tajo-umbrio-arco','tajo-umbrio-desplazamiento','tajo-umbrio-impacto','absol-ejecucion','golpe-bajo-guardia','golpe-bajo-desplazamiento','golpe-bajo-impacto','golpe-bajo-inmovilizado','cercenador-proteccion','cercenador-oleada','cercenador-impacto','cercenador-cuchilla','cercenador-coste'],
 Zeraora:['voltiocambio-ida','voltiocambio-vuelta','voltiocambio-impacto','voltiocambio-acelerado','voltio-cruel-golpe','voltio-cruel-energia','chispazo-zeraora','chispazo-impacto','chispazo-curacion'],
 Vulpix:['ventisca-vulpix','ventisca-vulpix-impacto','ventisca-vulpix-empuje','ventisca-vulpix-tormenta','alud-vulpix-aviso','alud-vulpix-caida','alud-vulpix-impacto','alud-vulpix-inmovilizado','velo-aurora-inicio','velo-aurora-aliado'],
 Ninetales:['ventisca-vulpix','ventisca-vulpix-impacto','ventisca-vulpix-empuje','ventisca-vulpix-tormenta','alud-vulpix-aviso','alud-vulpix-caida','alud-vulpix-impacto','alud-vulpix-inmovilizado','velo-aurora-inicio','velo-aurora-aliado'],
 Umbreon:['alarido-umbreon','alarido-impacto','umbreon-escudo','mal-de-ojo-umbreon','mal-de-ojo-impacto','mal-de-ojo-provocado','pirueta-eclipse','pirueta-eclipse-impacto','pirueta-eclipse-robo'],
 Tinkatuff:['martillo-hielo','martillo-colosal','martillo-hielo-impacto','martillo-colosal-impacto','martillo-hielo-estado','besito-mimir-salto','besito-mimir-impacto','besito-mimir-inmovilizado','besito-mimir-potenciado','besito-mimir-basico'],
 Tinkaton:['martillo-hielo','martillo-colosal','martillo-hielo-impacto','martillo-colosal-impacto','martillo-hielo-estado','besito-mimir-salto','besito-mimir-impacto','besito-mimir-inmovilizado','besito-mimir-potenciado','besito-mimir-basico'],
 Squirtle:['hidrobomba-squirtle','hidrobomba-inmovilizado'],
 Wartortle:['hidrobomba-squirtle','giro-rapido','salpicar-squirtle'],
 Blastoise:['hidrobomba-squirtle','giro-rapido','salpicar-squirtle'],
 Scorbunny:["ascuas-scorbunny","patada-ignea-entrada","patada-ignea-impacto","patada-ignea-vuelta","amago-guardia","amago-bola","amago-bola-secundaria"],
 Raboot:["ascuas-scorbunny","patada-ignea-impacto","amago-guardia","amago-bola"],
 Cinderace:["ascuas-scorbunny","patada-ignea-impacto","amago-guardia","amago-bola"],
 Decidueye:["sombra-vil","lluevehojas","lluevehojas-impacto","hoja-afilada-rowlet","hoja-afilada-rowlet-proyectil"],
 Rowlet:["sombra-vil","lluevehojas","hoja-afilada-rowlet"],
 Dartrix:["sombra-vil","lluevehojas","hoja-afilada-rowlet"],
 'Mr. Mime':['cambiafuerza','cambiafuerza-curacion','psiquico','psiquico-inmovilizado','pasen-y-vean','pasen-y-vean-impacto','pasen-y-vean-provocado'],
 Lucario:['velocidad-extrema','a-bocajarro','ataque-oseo-golpe','ataque-oseo-lanzamiento','ataque-oseo-salto','ataque-oseo-final'],
 Ceruledge:['espada-lamento','psicocorte','espadazo-espectral'],Beartic:['nieve-polvo','chuzos','paisaje-nevado'],Delphox:['giro-fuego','giro-fuego-remolino','nitrocarga','llamarada-fennekin'],Leafeon:['hoja-afilada','hoja-aguda','cuchilla-solar'],
 Arbok:['bomba-acida','picotazo-veneno','deslumbrar'],
 Cramorant:['vendaval','tajo-aereo','tragamisil','tragamisil-proyectil','tragamisil-rebote'],Crustle:['trampa-rocas','tijera-x','remolino-petreo'],Machamp:['tajo-cruzado','sumision','somanta-epica'],Azumarill:['torbellino','carantona','acua-cola'],Trevenant:['divide-dolor','divide-dolor-transfer','asta-drenaje','bosquridad-espectral'],Pikachu:['bola-voltio','placaje-electrico','trueno'],Gardevoir:['fuerza-lunar','premonicion','psicocarga-carga','psicocarga-bomba'],Mamoswine:['colmillo-hielo','terremoto','planca-corpulenta'],Zoroark:['finta','garra-umbria','pulso-medianoche']
};
for(const [name,ids] of Object.entries(cases))test('Familia '+name+': animaciones y limpieza',()=>{
 let time=0,frames=new Map(),seq=0,draws=0,warnings=[];
 const grad={addColorStop(){}};
 const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})}, {get(o,k){return o[k]??(k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:(...args)=>{if(args.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error('non-finite '+k);if(k==='ellipse'&&(args[2]<0||args[3]<0))throw Error('negative radius');draws++;});}});
 const cell=(x,y)=>{const vars=new Map();const sp={style:{translate:'',setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)},vars};return {sp,offsetWidth:72,offsetHeight:90,querySelector:()=>sp,getBoundingClientRect:()=>({left:x,top:y,width:72,height:90})}};
 const tiles=Array.from({length:20},(_,i)=>cell(100+i%4*72,40+Math.floor(i/4)*90));
 const arena={appendChild(el){el.isConnected=true;}};
 const document={hidden:false,body:{appendChild(el){el.isConnected=true;}},querySelector:()=>arena,getElementById:id=>({children:id==='enemigoBoard'?tiles.map((_,i)=>cell(388+i%4*72,40+Math.floor(i/4)*90)):tiles}),createElement:()=>({style:{},setAttribute(){},getBoundingClientRect:()=>({left:0,top:0,width:1000,height:720}),getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(){}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,innerWidth:1000,innerHeight:720,combatiendo:true,performance:{now:()=>time},console:{warn:(...v)=>warnings.push(v)},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell}),movObtenerPosicionGlobal:u=>u.pos,movCasillasEnArea:()=>[{fila:1,col:1},{fila:1,col:2}]});
 const a={pokemon:{nombre:name},hp:100,cell:cell(160,260),pos:{fila:1,col:1}},b={pokemon:{nombre:'Target'},hp:100,cell:cell(310,260),pos:{fila:1,col:2}};
 a.escudoActual=100;a._golpeBajo={activo:true,golpeado:true};b._slowsActivos=1;
 a._besitoMimirActivo=true;a._besitoMimirHasta=1000000;b._sinRecuperacionEnergiaHasta=1000000;
 a._hojaAfiladaActiva=true;a._hojaAfiladaFin=1000000;
 a.enlaceDolor={activo:true,objetivo:b};b.taunt={atacante:a};
 for(const id of ids){
  b.frozen=id==='campo-glacial-congelado';b._dañoAmplificadoHasta=1000000;b.escudoActual=100;b.poisonStacks=[{origen:name,tiempoRestante:5}];
  a._torrenteFuriosoActivo=true;b.bonusDefense=2200;b._silenciadoHasta=1e6;b._siguienteMovCritico=true;b._rayoCargaStacks=2;b.reduccionSpDefPct=.4;
  a._danzaDragTimer=1;a._enfadoTimer=1;a._tyranitarBerserkActivo=true;a._anilloTrucoAliado=b;a._anilloTrucoHasta=1e6;b._curacionBloqueadaHasta=1e6;
  const before=draws;
  const dash=id==='patada-ignea-entrada'||id==='patada-ignea-vuelta'||id==='voltiocambio-ida'||id==='voltiocambio-vuelta'||id==='tajo-umbrio-desplazamiento'||id==='golpe-bajo-desplazamiento';
  const anchor=dash?{cx:68,cy:305,w:72,h:90,x:32,y:260}:undefined;
  assert.equal(env.vfxFamilias.start(id,a,b,[b],{area:[{fila:1,col:1}],friends:[a],heal:true,dir:-1,anchor,moved:dash}),true,id);
  for(let i=0;i<100;i++){time+=50;let f=[...frames.values()];frames.clear();for(const fn of f)fn(time);if(dash&&i===0)assert(a.cell.sp.vars.has('--vfx-familia-x'),id);}
  assert(draws>before,id);
  env.vfxFamilias.clear();
  assert.equal(a.cell.sp.vars.size,0,id);assert.equal(b.cell.sp.vars.size,0,id);assert.equal(a.cell.sp.style.translate,'',id);assert.equal(b.cell.sp.style.translate,'',id);assert.notEqual(a.cell.sp.style.visibility,'hidden',id);
 }
 assert.deepEqual(warnings,[]);
 assert.equal(env.vfxFamilias.start('fuerza-lunar',{...a,pokemon:{nombre:'Otro'}},b),false);
});

test('Descanso de Snorlax dibuja Z claras hacia la cabeza y evita las barras',()=>{
 let time=0,frames=new Map(),seq=0,points=[],strokes=[],warnings=[];
 const ctx=new Proxy({beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},stroke(){if(this.strokeStyle==='#ffefd2'&&points.length===4)strokes.push(points.slice());}}, {get(o,k){return o[k]??(()=>{});}});
 const cell={querySelector:()=>({getBoundingClientRect:()=>({left:206,top:145,width:72,height:90})}),getBoundingClientRect:()=>({left:190,top:100,width:104,height:150})};
 const document={hidden:false,body:{appendChild(el){el.isConnected=true;}},createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(){}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,innerWidth:1000,innerHeight:720,combatiendo:true,performance:{now:()=>time},console:{warn:(...v)=>warnings.push(v)},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell})});
 const a={pokemon:{nombre:'Snorlax'},hp:100,cell};
 assert(env.vfxFamilias.start('snorlax-descanso',a,null));
 function frame(t){time=t;const pending=[...frames.values()];frames.clear();for(const f of pending)f(t);}
 frame(500);assert.equal(strokes.length,3);
 const descanso=strokes.slice();
 assert(Math.abs(descanso[1][0][0]-descanso[0][0][0]-7*104/78)<.00001);
 for(const pts of descanso)assert(Math.abs(pts[1][0]-pts[0][0]-7*104/78)<.00001);
 for(const pts of strokes)for(const [x,y] of pts){assert(x>242,'a la derecha del centro');assert(y>=146.5&&y<180,'cerca de la cabeza, debajo de las barras');}
 // El mismo efecto de dormir por Bostezo tiene idéntico tamaño y espaciado horizontal.
 env.vfxFamilias.clear();strokes=[];
 const rival={pokemon:{nombre:'Rival'},hp:100,cell,_slowsActivos:1};
 assert(env.vfxFamilias.start('snorlax-dormido',a,rival,[],{origen:rival}));
 frame(1000);assert.equal(strokes.length,3);
 for(let i=0;i<3;i++){
  assert(Math.abs((strokes[i][1][0]-strokes[i][0][0])-(descanso[i][1][0]-descanso[i][0][0]))<.00001);
  if(i)assert(Math.abs((strokes[i][0][0]-strokes[i-1][0][0])-(descanso[i][0][0]-descanso[i-1][0][0]))<.00001);
 }
 env.vfxFamilias.clear();strokes=[];
 assert(env.vfxFamilias.start('snorlax-descanso',a,null));
 frame(4990);assert(strokes.length>0);
 strokes=[];frame(5100);assert.equal(strokes.length,0);assert.equal(frames.size,0);
 assert.deepEqual(warnings,[]);
});
