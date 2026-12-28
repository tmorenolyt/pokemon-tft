const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'..','js','ui',f),'utf8');

test('el nombre vuelve tras estado, energía, limpieza y fin del combate',()=>{
 let time=100;const window={};
 const ctx=vm.createContext({window,document:{getElementById:()=>null},performance:{now:()=>time}});
 vm.runInContext(src('estadosNombreCombate.js'),ctx);
 const e=window.EstadosNombreCombate,u={hp:40,pokemon:{nombre:'Prueba'},_slowsActivos:1};
 const classes=new Set(),el={textContent:'Prueba',dataset:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},removeAttribute(){}};
 const cell={querySelector:()=>el};
 e.iniciar();e.slow(u,'Inmovilizado por Giro Fuego',1.5,.95);
 e.pintar(u,cell);assert.equal(el.textContent,'Inmovilizado');
 time=1700;u._slowsActivos=0;e.pintar(u,cell);assert.equal(el.textContent,'Prueba');
 e.energia(u,4);e.energia(u,2);e.pintar(u,cell);assert.equal(el.textContent,'−6 energía');
 u.frozen=true;e.pintar(u,cell);assert.equal(el.textContent,'Congelado');
 u.frozen=false;time=3000;u.burnDamage=.03;e.pintar(u,cell);assert.equal(el.textContent,'Quemado');
 u.burnDamage=0;e.limpiarUnidad(u);e.pintar(u,cell);assert.equal(el.textContent,'Prueba');
 u.poisonStacks=[{}];e.terminar();e.pintar(u,cell);assert.equal(el.textContent,'Prueba');
});
test('cuatro sinergias dibujan en ambas orientaciones y limpian las capas',()=>{
 for(const mirrored of [false,true]){
 let t=100,id=0,cb,draws=0,warnings=[],layers=[];
 const fn=()=>{};const grad={addColorStop:fn};
 const ctx2=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,fill(){draws++},stroke(){draws++}}, {get:(o,k)=>k in o?o[k]:fn});
 const box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
 function grid(left){return {getBoundingClientRect:()=>box(left,150,320,350),children:Array.from({length:20},(_,i)=>({getBoundingClientRect:()=>box(left+(mirrored?3-i%4:i%4)*80,150+Math.floor(i/4)*70,76,66)}))};}
 const pg=grid(mirrored?470:140),eg=grid(mirrored?140:470);
 const arena={appendChild(c){layers.push(c);c.isConnected=true;}};
 const doc={querySelector:()=>arena,getElementById:id=>id==='playerBoard'?pg:eg,body:{classList:{contains:()=>false}},createElement:()=>({style:{},setAttribute:fn,getContext:()=>ctx2,getBoundingClientRect:()=>box(20,40,890,550),remove(){this.isConnected=false;}})};
 const units=[{hp:50,_filaGlobal:2,_colGlobal:1},{hp:50,_filaGlobal:2,_colGlobal:6}];
 const window={innerWidth:mirrored?700:1400,devicePixelRatio:1,_campoHierbaCentros:{player:{fila:2,col:1}},jugadores:[units[0]],rivales:[units[1]]};
 const c=vm.createContext({window,document:doc,performance:{now:()=>t},console:{warn:(...x)=>warnings.push(x)},requestAnimationFrame:f=>{cb=f;return ++id;},cancelAnimationFrame:()=>{cb=null;}});
 vm.runInContext(src('vfxSinergias.js'),c);
 const v=window.VFXSinergias;v.iniciar();v.fuego('player');v.hielo('enemy',true);v.agua('player',6,[units[0]],[units[1]]);v.curacion(units[0]);
 for(const x of [140,300,600,900,1200,1700,2200,2700,3500]){t=x;cb(t);}
 assert.equal(warnings.length,0,warnings.map(x=>String(x[1])).join('; '));assert.ok(draws>100);
 v.terminar();t=4000;cb(t);assert.equal(v.activo(),false);assert.ok(layers.every(c=>!c.isConnected));
 }
});
