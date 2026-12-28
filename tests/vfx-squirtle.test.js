const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,k)=>k});
function harness(name,enabled,side){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damage=[],heals=[],slow=[],shield=[];
 const col=side==='player'?3:4,d=side==='player'?1:-1;
 const unit=(nombre,fila,c,hp=1000)=>({pokemon:{nombre},hp,maxHp:1000,pos:{fila,col:c},equipo:side,ataqueEspecial:100,actualizarStats(){},bonusDefense:20,bonusSpDefense:30,ultiCarga:7,ultiLista:true});
 const a=unit(name,2,col,500),target=unit('principal',2,col+d),near=unit('cerca',1,col+d),off=unit('fuera',0,col+d),friend=unit('aliado',3,col,100);
 const enemies=[target,near,off],friends=[a,friend];
 const ctx=mundo(['js/ui/estadosNombreCombate.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js','js/data/movimientosPokemon.js','js/data/movimientosSecundarios.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push(args);return enabled;}},performance:{now:()=>now},setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>({...u.pos}),
 movCasillasEnArea:(p,r)=>{const a=[];for(let df=-r;df<=r;df++)for(let dc=-r;dc<=r;dc++)if((df||dc)&&p.fila+df>=0&&p.fila+df<5&&p.col+dc>=0&&p.col+dc<8)a.push({fila:p.fila+df,col:p.col+dc});return a;},
 movUnidadEnPosicion:(p,units)=>units.find(u=>u.pos.fila===p.fila&&u.pos.col===p.col),
 movMostrarLineaProyectil:()=>lines.push(1),movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),
 movAplicarDaño:(_,u,n)=>{damage.push([u.pokemon.nombre,n]);u.hp-=n;},
 movAplicarSlow:(u,p,t,l)=>{slow.push([p,t]);u._slowsActivos=1;ctx.EstadosNombreCombate.slow(u,l,t,p);},
 movCurar:(u,n)=>{heals.push([u.pokemon.nombre,n]);u.hp=Math.min(u.maxHp,u.hp+n);},
 aplicarEscudoConFade:(_,n)=>shield.push(n)
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 ctx.EstadosNombreCombate.iniciar();
 return {a,target,near,off,friend,enemies,friends,ctx,advance,icons,lines,vfx,damage,heals,slow,shield};
}
for(const name of ['Squirtle','Wartortle','Blastoise'])for(const side of ['player','enemy']){
 test(name+' '+side+': Hidrobomba, misma selección y daño e inmovilización',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.MOVIMIENTOS_REGISTRO.hidrobomba.ejecutar(h.a,h.near,{enemigos:h.enemies}));h.advance(700);
   assert.deepEqual(h.damage,[['principal',168]]);assert.deepEqual(h.slow,[[1,1.5]]);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.target).texto,'Inmovilizado');assert.equal(h.icons.length,enabled?0:2);assert.equal(h.lines.length,enabled?0:1);
  }
 });
 test(name+' '+side+': Giro Rápido disponible solo en las evoluciones',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side),movs=h.ctx.MOVIMIENTOS_POKEMON[name];assert.equal(movs.length,name==='Squirtle'?1:2);
   const result=h.ctx.MOVIMIENTOS_REGISTRO['giro-rapido'].ejecutar(h.a,h.target,{enemigos:h.enemies});
   if(name==='Squirtle'){assert.equal(result,false);assert.equal(h.damage.length,0);assert.equal(h.ctx.MOVIMIENTOS_SECUNDARIOS[name],undefined);continue;}
   assert.equal(result,true);assert.equal(h.a.bonusDefense,1520);assert.equal(h.a.bonusSpDefense,1530);assert.deepEqual(h.shield,[300]);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'En giro');
   h.advance(4999);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a).texto,'En giro');assert.deepEqual(h.damage,[['principal',40],['cerca',40]].sort((a,b)=>h.damage.findIndex(x=>x[0]===a[0])-h.damage.findIndex(x=>x[0]===b[0])));assert.equal(h.icons.length,enabled?0:3);
   h.advance(5000);assert.equal(h.a.bonusDefense,20);assert.equal(h.a.bonusSpDefense,30);assert.equal(h.ctx.EstadosNombreCombate.resolver(h.a),null);
  }
 });
 if(name!=='Squirtle')test(name+' '+side+': Salpicar daña y cura solo unidades de la zona',()=>{
  for(const enabled of [true,false]){
   const h=harness(name,enabled,side);assert(h.ctx.ULTIS_REGISTRO.salpicar.ejecutar(h.a,h.target,{enemigos:h.enemies,aliados:h.friends}));h.advance(900);
   assert.equal(h.a.hp,920);assert.equal(h.friend.hp,520);assert.equal(h.off.hp,1000);assert.equal(h.target.hp,928);assert.equal(h.near.hp,928);assert.equal(h.a.ultiCarga,0);assert.equal(h.icons.length,enabled?0:3);
  }
 });
}
test('Caparazón: ambos colores, escalas, restauración inmediata en muerte/fin/reconstrucción',()=>{
 let time=0,frames=new Map(),seq=0,draws=[],warnings=[];
 const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){this.image=img;},drawImage(im,x,y,w,h){draws.push({im,w,h});}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const cell=()=>{const sp={style:{visibility:''}};return {sp,querySelector:()=>sp,getBoundingClientRect:()=>({left:160,top:260,width:83,height:90})}};
 const document={hidden:false,body:{appendChild(el){el.isConnected=true;}},getElementById:()=>null,createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(){}};
 const env=mundo(['js/ui/vfxFamilias.js'],{document,innerWidth:1000,innerHeight:720,combatiendo:true,performance:{now:()=>time},console:{warn:(...v)=>warnings.push(v)},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id),obtenerPosicionUnidadActual:u=>({elemento:u.cell})});
 const advance=ms=>{time+=ms;const f=[...frames.values()];frames.clear();f.forEach(fn=>fn(time));};
 let sample=[];
 for(const shiny of [false,true])for(const name of ['Wartortle','Blastoise']){
  const a={pokemon:{nombre:name},hp:100,esShiny:shiny,cell:cell()};
  assert(env.vfxFamilias.start('giro-rapido',a));advance(250);assert.equal(a.cell.sp.style.visibility,'hidden');sample.push(draws.at(-1));
  const old=a.cell;a.cell=cell();advance(100);assert.equal(old.sp.style.visibility,'');assert.equal(a.cell.sp.style.visibility,'hidden');
  advance(4649);assert.equal(a.cell.sp.style.visibility,'hidden');advance(1);assert.equal(a.cell.sp.style.visibility,'');
  env.vfxFamilias.clear();assert.equal(a.cell.sp.style.visibility,'');
  assert(env.vfxFamilias.start('giro-rapido',a));advance(250);a.hp=0;advance(16);assert.equal(a.cell.sp.style.visibility,'');
 }
 assert(sample[0].w<sample[1].w);assert(sample[2].w<sample[3].w);assert.notEqual(sample[0].im,sample[2].im);
 assert.equal(env.vfxFamilias.start('giro-rapido',{pokemon:{nombre:'Squirtle'},hp:100,cell:cell()}),false);assert.deepEqual(warnings,[]);
});
