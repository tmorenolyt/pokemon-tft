const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/ui/vfxCombateNuevo.js'),'utf8');
function harness(){
 let now=0,id=0,frames=new Map(),timers=[],warnings=[],draws=0,html='',elements=[],listeners={},ops=[],sheetDraws=[];
 const gradient={addColorStop(){}};
 const canvas=new Proxy({}, {get(t,k){return t[k]??(k==='createLinearGradient'||k==='createRadialGradient'?()=>{ops.push(k);return gradient;}:(...args)=>{ops.push(k);if(k==='drawImage'){draws++;sheetDraws.push({src:args[0].src,x:args[1],y:args[2]});}if(args.some(x=>typeof x==='number'&&!Number.isFinite(x)))throw Error('NaN '+k);});}});
 class El{
  constructor(tag='div',rect={left:0,top:0,width:72,height:72}){this.tag=tag;this.rect=rect;this.isConnected=true;this.children=[];this.dataset={};this.style={translate:''};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};elements.push(this);}
  append(...els){this.children.push(...els);}
  appendChild(el){this.append(el);}
  remove(){this.isConnected=false;}
  setAttribute(){}
  getContext(){return canvas;}
  getBoundingClientRect(){const [x=0,y=0]=this.style.translate.split(' ').map(v=>parseFloat(v)||0);return {...this.rect,left:this.rect.left+x,top:this.rect.top+y};}
  querySelector(sel){return sel==='.unit-sprite'?this.sprite:null;}
  set innerHTML(v){if(this.tag==='g')html=v;assert(!/NaN|Infinity/.test(v),'finite SVG geometry');}
 }
 class Image{constructor(){this.complete=true;this.naturalWidth=1536;this.naturalHeight=1728;}}
 const document={body:new El(),head:new El(),hidden:false,createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),addEventListener:(n,fn)=>listeners[n]=fn};
 const env={document,Image,innerWidth:1280,innerHeight:720,devicePixelRatio:1,combatiendo:true,performance:{now:()=>now},console:{warn:(...x)=>warnings.push(x),error:(...x)=>warnings.push(x)},requestAnimationFrame:f=>{frames.set(++id,f);return id;},cancelAnimationFrame:i=>frames.delete(i),setTimeout:(fn,delay)=>{timers.push({fn,at:now+delay});},obtenerPosicionUnidadActual:u=>({elemento:u.cell})};
 env.window=env;vm.createContext(env);vm.runInContext(source,env);
 function unit(id,n,x,y,extra={}){const cell=new El('div',{left:x,top:y,width:100,height:100}),sprite=new El('img',{left:x+14,top:y+12,width:72,height:72});sprite.naturalWidth=sprite.naturalHeight=72;sprite.dataset.spriteId=id;sprite.src='native-'+id+'.gif';cell.sprite=sprite;return {pokemon:{spriteId:id,nombre:n},hp:100,cell,...extra};}
 function tick(ms){now+=ms;const due=timers.filter(t=>t.at<=now);timers=timers.filter(t=>t.at>now);for(const t of due)t.fn();const f=[...frames.values()];frames.clear();for(const fn of f)fn(now);}
 function run(ms){for(let i=0;i<ms;i+=16)tick(16);}
 function hidden(){return elements.some(e=>e.classes.has('vfx-nuevo-oculto'));}
 return {env,unit,tick,run,hidden,warnings,ops,sheetDraws,El,get draws(){return draws},get html(){return html},start:(...args)=>env.vfxCombateNuevo.movimiento(...args)};
}
test('VFX nuevo: especiales, 690 ms de impacto único, limpieza de sprites, efectos de área y ambas direcciones',()=>{
 const h=harness(),a=h.unit(1,'Bulbasaur',100,100),b=h.unit(4,'Charmander',475,100),c=h.unit(93,'Haunter',520,200),d=h.unit(94,'Gengar',260,230);
 let hits=0;
 assert(h.start('latigo',a,b,[b,c],{onImpact:()=>hits++}));
 h.run(640);assert.equal(hits,0);assert(h.hidden());h.run(64);assert.equal(hits,1);h.run(1000);assert.equal(hits,1);assert(!h.hidden());
 for(const [type,u,v,others] of [['lodo',a,b,[]],['lodo',c,a,[a,b]],['lodo',d,a,[a,b]],['solar',a,b,[b,c]],['puno',b,a,[]],['charmander-basico',b,a,[]],['flame',b,a,[a,c]]]){
   assert(h.start(type,u,v,others),type);h.run(256);assert(h.html.includes('<g'),type);h.run(1600);assert(!h.hidden(),type);
 }
 assert(h.draws>0);assert.deepEqual(h.warnings,[]);
});
test('VFX nuevo: todos los proyectiles personalizados, cancelación y shiny conservado',()=>{
 const h=harness(),b=h.unit(4,'Charmander',510,170),ids=[25,1,845,280,653,722,813,37,196,471,135,145,816,149,720,700,1008,2,3,281,282,654,655,723,724,814,815,817,818,38,752,834,895];
 // Variantes regionales identificadas por el spriteId, si existe en la lista real.
 const data=JSON.parse(source.match(/const units=(\{[^\n]+\});/)[1]);
 assert.equal(Object.keys(data).length,33);
 for(const p of Object.values(data)){const u=h.unit(p.id,p.name,100,100);assert(h.start('projectile',u,b),p.name);h.run(840);}
 const shiny=h.unit(1,'Bulbasaur',100,100,{esShiny:true});
 assert(h.start('solar',shiny,b));h.run(320);assert(!h.hidden());h.run(1500);
 const a=h.unit(4,'Charmander',100,200);assert(h.start('puno',a,b));h.run(100);assert(h.hidden());h.env.combatiendo=false;h.run(32);assert(!h.hidden());
 assert(!h.start('projectile',h.unit(99999,'Otra criatura',100,100),b));
 assert.deepEqual(h.warnings,[]);
});

test('Evoluciones: los especiales conservan la especie y solo Puño Fuego usa las nuevas hojas',()=>{
 const h=harness(),b=h.unit(25,'Pikachu',510,170);
 for(const [id,n,types] of [[2,'Ivysaur',['latigo','lodo','solar']],[3,'Venusaur',['latigo','lodo','solar']],[5,'Charmeleon',['charmander-basico','puno','flame']],[6,'Charizard',['charmander-basico','puno','flame']]]){
   const u=h.unit(id,n,100,100),src=u.cell.sprite.src;
   const sprite=u.cell.sprite,rect={...sprite.getBoundingClientRect()};
   for(const type of types){
     const draws=h.draws;
     assert(h.start(type,u,b,[b]),type+' '+n);
     h.run(type==='puno'?320:256);
     assert(h.html.includes('<g'),type+' '+n);
     if(type==='puno'){
       assert(h.hidden(),type+' '+n+' muestra su propia hoja');
       assert(h.draws>draws);
       assert(h.sheetDraws.slice(draws).every(d=>d.src.endsWith(n.toLowerCase()+'-puno-sheet.webp')));
       assert(h.html.includes('fill="#f34f29"'),'fuego del puño');
     }else{
       assert(!h.hidden(),type+' '+n);
       assert.equal(h.draws,draws,type+' '+n+' no usa hoja de otra especie');
     }
     assert.equal(sprite.src,src);
     assert.deepEqual(sprite.getBoundingClientRect(),rect);
     h.run(1600);
     assert.equal(sprite.style.translate,'');
     assert(!u.cell.classes.has('vfx-nuevo-embestida'));
     assert.deepEqual(sprite.getBoundingClientRect(),rect);
   }
 }
 assert.deepEqual(h.warnings,[]);
});
test('Las siete familias a distancia tienen la misma secuencia gráfica y preservan el sprite',()=>{
 const data=JSON.parse(source.match(/const units=(\{[^\n]+\});/)[1]);
 for(const ids of [[1,2,3],[280,281,282],[653,654,655],[722,723,724],[813,814,815],[816,817,818],[10103,10104]]){
   let signature=null;
   for(const id of ids){
     const h=harness(),u=h.unit(id,data[id].name,100,100),b=h.unit(25,'Pikachu',510,170);
     assert(h.start('projectile',u,b));
     h.tick(230);const flight=h.ops.slice();h.ops.length=0;
     h.tick(240); // impacto después de la fase de vuelo
     const impact=h.ops.slice();
     if(!signature)signature=[flight,impact];
     else assert.deepEqual([flight,impact],signature,data[id].name+' hereda geometría y efectos de su familia');
     assert(!h.hidden());assert.equal(h.draws,0);assert.equal(u.cell.sprite.src,'native-'+id+'.gif');
   }
 }
});
test('Formas alternativas y shiny: ni sustitución ni desplazamiento residual tras cancelar',()=>{
 const h=harness(),b=h.unit(25,'Pikachu',510,170);
 const a=h.unit(4,'Charmander',100,100,{spriteIdAlternativo:40004});a.cell.sprite.dataset.spriteId=40004;a.cell.sprite.src='alternativo.gif';
 assert(h.start('puno',a,b));h.run(320);
 assert.notEqual(a.cell.sprite.style.translate,'');assert(!h.hidden());assert.equal(h.draws,0);
 h.env.vfxCombateNuevo.limpiar();assert.equal(a.cell.sprite.style.translate,'');assert(!a.cell.classes.has('vfx-nuevo-embestida'));assert.equal(a.cell.sprite.src,'alternativo.gif');
 const s=h.unit(5,'Charmeleon',100,100,{esShiny:true});s.cell.sprite.src='shiny.gif';s.cell.sprite.style.translate='2px 3px';
 assert(h.start('puno',s,b));h.run(320);assert(!h.hidden());h.env.combatiendo=false;h.run(16);
 assert.equal(s.cell.sprite.style.translate,'2px 3px');assert.equal(s.cell.sprite.src,'shiny.gif');assert(!s.cell.classes.has('vfx-nuevo-embestida'));
});
test('Látigo Cepa de Ivysaur y Venusaur lanza el nuevo efecto una sola vez sin retrasar el daño',()=>{
 const registry=fs.readFileSync(path.join(__dirname,'../js/systems/movimientos-registro-1.js'),'utf8');
 // Ejecutar la entrada real del movimiento, con el motor y sus efectos aislados.
 for(const n of ['Ivysaur','Venusaur']){
   const u={pokemon:{nombre:n},ataqueEspecial:100,hp:100,pos:{fila:0,col:0}},v={pokemon:{nombre:'Objetivo'},hp:1000,pos:{fila:0,col:1}};
   let hits=0,slow=0,visual=0,legacy=0;const constants=new Proxy({},{get:(_,key)=>key});
   const env={MOVIMIENTOS_REGISTRO:{},MOV_TIPO:constants,MOV_PRIORIDAD:constants,MOV_COLOR:constants,console:{log(){}},addConsoleMessage(){},setTimeout(){},
      movObtenerPosicionGlobal:x=>x.pos,movCasillasEnLinea:()=>[v.pos],movUnidadEnPosicion:()=>v,movAplicarDaño:(a,b,d)=>{hits++;assert.equal(d,390);b.hp-=d;},movAplicarSlow:()=>slow++,
      movMostrarLineaProyectil:()=>legacy++,window:{vfxCombateNuevo:{movimiento:(type,a,b,targets)=>{visual++;assert.equal(type,'latigo');assert.equal(a,u);assert.equal(b,v);assert.equal(targets[0],v);return true;}}}};
   vm.createContext(env);vm.runInContext(registry,env);
   assert(env.MOVIMIENTOS_REGISTRO['latigo-cepa'].ejecutar(u,v,{enemigos:[v]}));
   assert.equal(hits,1);assert.equal(slow,1);assert.equal(visual,1);assert.equal(legacy,0);assert.equal(v.hp,610);
 }
});
test('Ataque básico de familia Charmander: mismo chorro del Lanzallamas a mitad de tiempo y grosor',()=>{
 const contour=html=>{
   const m=html.match(/<polygon points="([^"]+)" fill="#ef5126"/);
   assert(m,'chorro continuo visible');
   return m[1].split(' ').map(pair=>pair.split(',').map(Number));
 };
 for(const [id,n,extra] of [[4,'Charmander',{}],[5,'Charmeleon',{}],[6,'Charizard',{}],[4,'Charmander',{esShiny:true}]]){
   for(const direction of [1,-1]){
     const basic=harness(),special=harness(),x=300,y=100;
     const a=basic.unit(id,n,x,y,extra),b=basic.unit(25,'Pikachu',x+direction*100,y);
     const c=special.unit(id,n,x,y,extra),d=special.unit(25,'Pikachu',x+direction*100,y);
     const rect={...a.cell.sprite.getBoundingClientRect()};
     assert(basic.start('charmander-basico',a,b));
     assert(special.start('flame',c,d));
     basic.tick(120);special.tick(240);
     assert(!basic.html.includes('fill="#ef5126"'),'preparación, antes de emitir');
     assert(!special.html.includes('fill="#ef5126"'));
     basic.tick(136);special.tick(272);
     const small=contour(basic.html),large=contour(special.html);
     assert.equal(small.length,large.length);
     for(let i=0;i<small.length;i++){
       assert.equal(small[i][0],large[i][0],'misma longitud y avance hasta el objetivo');
       assert(Math.abs(small[i][1]-large[i][1]*.5)<=.016,'mitad del grosor del contorno');
     }
     assert.deepEqual(a.cell.sprite.getBoundingClientRect(),rect);
     assert.equal(a.cell.sprite.src,'native-'+id+'.gif');
     if(id!==4||extra.esShiny){assert(!basic.hidden());assert.equal(basic.draws,0);}
     // El básico ya se ha limpiado cuando el especial aún está en plena emisión.
     basic.tick(384);special.tick(128);
     assert.equal(basic.html,'');assert(!basic.hidden());
     assert(special.html.includes('fill="#ef5126"'));
     special.tick(640);assert.equal(special.html,'');assert(!special.hidden());
     assert.deepEqual(basic.warnings,[]);assert.deepEqual(special.warnings,[]);
   }
 }
});
test('El ataque básico no corta un Lanzallamas o Puño Fuego activo',()=>{
 const h=harness(),u=h.unit(4,'Charmander',100,100),b=h.unit(25,'Pikachu',200,100);
 assert(h.start('flame',u,b));h.tick(400);
 assert(h.start('charmander-basico',u,b));
 h.tick(240);assert(h.html.includes('fill="#ef5126"'));
 h.tick(640);assert(!h.hidden());assert.equal(h.html,'');
 assert(h.start('puno',u,b));h.tick(280);
 assert(h.start('charmander-basico',u,b));h.tick(40);
 assert(h.html.includes('fill="#f34f29"'),'continúa el fuego del puño');
 h.tick(530);assert(!h.hidden());assert.equal(h.html,'');
 assert.deepEqual(h.warnings,[]);
});

test('Puño Fuego de Charmeleon y Charizard y Llamarada usan exclusivamente las cuatro hojas correctas',()=>{
 for(const [id,n] of [[5,'Charmeleon'],[6,'Charizard']]){
   for(const direction of [1,-1]){
     for(const [type,clip] of [['puno','puno'],['llamarada','llamarada']]){
       const h=harness(),u=h.unit(id,n,400,200),v=h.unit(25,'Objetivo',400+direction*110,200);
       const src=u.cell.sprite.src,rect={...u.cell.sprite.getBoundingClientRect()};
       assert(h.start(type,u,v));
       h.run(336);
       assert(h.hidden());
       assert(h.sheetDraws.length>1);
       assert(h.sheetDraws.every(d=>d.src.endsWith(n.toLowerCase()+'-'+clip+'-sheet.webp')));
       if(type==='llamarada'){
         assert(h.html.includes('data-vfx="llamarada-orbe"'));
         h.run(270);
         assert(h.html.includes('data-vfx="llamarada-casilla"'));
         assert(!h.html.includes('data-vfx="llamarada-orbe"'));
       }
       h.run(1400);
       assert(!h.hidden());
       assert.equal(u.cell.sprite.src,src);
       assert.deepEqual(u.cell.sprite.getBoundingClientRect(),rect);
       assert.equal(h.html,'');
       assert.deepEqual(h.warnings,[]);
     }
   }
 }
});
test('Llamarada pinta el área real 3×3 aunque no haya unidades en las casillas y mantiene el centro si muere el objetivo',()=>{
 const h=harness(),area=[];
 const grids={playerBoard:{children:[]},enemigoBoard:{children:[]}};
 for(let f=0;f<5;f++)for(let c=0;c<8;c++){
   const key=c<4?'playerBoard':'enemigoBoard';
   grids[key].children.push(new h.El('div',{left:100+c*85,top:60+f*90,width:80,height:85}));
 }
 h.env.document.getElementById=k=>grids[k];
 const u=h.unit(6,'Charizard',340,200),v=h.unit(25,'Objetivo',525,245);
 // El primer elemento es el objetivo central, seguido de las ocho vecinas.
 area.push({fila:2,col:5});
 for(let f=1;f<=3;f++)for(let c=4;c<=6;c++)if(f!==2||c!==5)area.push({fila:f,col:c});
 assert(h.start('llamarada',u,v,[],{area}));
 v.hp=0;v.muerto=true;
 h.run(660);
 assert.equal((h.html.match(/data-vfx="llamarada-casilla"/g)||[]).length,9);
 assert(h.hidden());
 h.env.vfxCombateNuevo.limpiar();
 assert(!h.hidden());
 assert.deepEqual(h.warnings,[]);
});
test('Llamarada shiny y formas alternativas conservan sus propios sprites',()=>{
 for(const [id,n,extra] of [[5,'Charmeleon',{esShiny:true}],[6,'Charizard',{spriteIdAlternativo:60006}]]){
   const h=harness(),u=h.unit(id,n,100,100,extra),v=h.unit(25,'Objetivo',230,100);
   if(u.spriteIdAlternativo)u.cell.sprite.dataset.spriteId=u.spriteIdAlternativo;
   const src=u.cell.sprite.src;
   assert(h.start('llamarada',u,v));
   h.run(650);
   assert(h.html.includes('data-vfx="llamarada-casilla"'));
   assert(!h.hidden());assert.equal(h.draws,0);
   h.env.combatiendo=false;h.run(32);
   assert.equal(u.cell.sprite.src,src);assert(!h.hidden());
   assert.deepEqual(h.warnings,[]);
 }
});
test('Registro Llamarada: nuevo VFX, mismos objetivos, daño, reducción de defensa y temporizadores',()=>{
 const registry=fs.readFileSync(path.join(__dirname,'../js/systems/ultis-registro-1.js'),'utf8');
 for(const [n,useNew] of [['Charmander',true],['Charmeleon',true],['Charizard',true],['Charizard',false]]){
   const u={pokemon:{nombre:n},ataque:100,hp:500,ultiCarga:5,ultiLista:true};
   const v={pokemon:{nombre:'Objetivo'},hp:1000,pos:{fila:2,col:4}};
   const w={pokemon:{nombre:'Vecino'},hp:1000,pos:{fila:3,col:5}};
   const fuera={pokemon:{nombre:'Fuera'},hp:1000,pos:{fila:4,col:7}};
   const neighbors=[];
   for(let f=1;f<=3;f++)for(let c=3;c<=5;c++)if(f!==2||c!==4)neighbors.push({fila:f,col:c});
   let vis=0,old=0,sound=0,hits=[],marked=[],timers=[];
   const constants=new Proxy({},{get:(_,key)=>key});
   const env={window:{vfxCombateNuevo:{movimiento:(type,a,b,t,opts)=>{
       vis++;assert.equal(type,'llamarada');assert.equal(a,u);assert.equal(b,v);assert.equal(t.length,2);
       assert.equal(opts.area.length,9);assert.equal(opts.area[0],v.pos);return useNew;
   }}},MOV_COLOR:constants,MOV_TIPO:constants,MOV_PRIORIDAD:constants,
   console:{log(){}},addConsoleMessage(){},performance:{now:()=>1000},
   setTimeout:(fn,delay)=>timers.push({fn,delay}),movObtenerPosicionGlobal:x=>x.pos,
   movCasillasEnArea:()=>neighbors,movUnidadEnPosicion:(c,list)=>list.find(x=>x.pos.fila===c.fila&&x.pos.col===c.col),
   movMostrarLineaProyectil:()=>old++,movMostrarEfectoVisual(){},
   movMarcarCasillaConTipo:(f,c,type,duration)=>{marked.push([f,c]);assert.equal(type,'Fuego');assert.equal(duration,4000);},
   movAplicarDaño:(a,b,d)=>{assert.equal(a,u);hits.push(d);b.hp-=d;},
   playSonidoMovimiento:()=>sound++};
   vm.createContext(env);vm.runInContext(registry,env);
   assert(env.window.ULTIS_REGISTRO['llamarada-charmander'].ejecutar(u,v,{enemigos:[v,w,fuera]}));
   assert.equal(vis,1);assert.equal(old,useNew?0:1);assert.equal(sound,1);
   assert.equal(marked.length,9);assert.equal(u.ultiCarga,0);assert.equal(u.ultiLista,false);
   assert(timers.some(x=>x.delay===0)&&timers.some(x=>x.delay===100)&&timers.some(x=>x.delay===4000));
   timers.sort((a,b)=>a.delay-b.delay).forEach(x=>x.fn());
   assert.deepEqual(hits,[200,200]);
   for(const e of [v,w]){assert.equal(e.hp,800);assert.equal(e.bonusDefense,-120);assert.equal(e.bonusSpDefense,-120);assert.equal(e._iconoLlamaradaFin,0);}
   assert.equal(fuera.hp,1000);
 }
});
