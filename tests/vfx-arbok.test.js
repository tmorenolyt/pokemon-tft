const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
const keys=new Proxy({}, {get:(_,key)=>key});
function harness(success,side='player'){
 let now=0,timers=[],icons=[],lines=[],vfx=[],damages=[],poisons=[],slows=[],heals=[];
 const a={pokemon:{nombre:'Arbok'},equipo:side,ataqueEspecial:100,hp:500,maxHp:1000,pos:{fila:2,col:side==='player'?3:4},actualizarStats(){}};
 const unit=(name,fila,col)=>({pokemon:{nombre:name},hp:1000,pos:{fila,col},actualizarStats(){}});
 const d=side==='player'?1:-1,c=a.pos.col;
 const enemies=[unit('frente',2,c+d),unit('diagonal',0,c+2*d),unit('fuera',4,c+d),unit('detras',2,c-d)];
 const ctx=mundo(['js/systems/movimientos-registro-1.js','js/systems/movimientos-registro-2.js','js/systems/ultis-registro-1.js'],{
 MOVIMIENTOS_REGISTRO:{},MOV_TIPO:keys,MOV_PRIORIDAD:keys,MOV_COLOR:keys,
 vfxFamilias:{start:(...args)=>{vfx.push(args);return success;}},
 setTimeout:(fn,delay)=>timers.push({fn,at:now+delay}),
 movDistanciaChebyshev:(u,v)=>Math.max(Math.abs(u.pos.fila-v.pos.fila),Math.abs(u.pos.col-v.pos.col)),
 movDistanciaManhattan:(u,v)=>Math.abs(u.pos.fila-v.pos.fila)+Math.abs(u.pos.col-v.pos.col),
 movObtenerPosicionGlobal:u=>u.pos,
 movMostrarEfectoVisual:(_,opts)=>icons.push(opts.icono),movMostrarLineaProyectil:()=>lines.push(1),
 movAplicarDaño:(_,u,n)=>{damages.push(n);u.hp-=n;},movAplicarVeneno:(u,n,t)=>poisons.push([u.pokemon.nombre,n,t]),
 movAplicarSlow:(u,n,t)=>slows.push([u.pokemon.nombre,n,t]),movCurar:(_,n)=>{heals.push(n);a.hp+=n;},
 });
 function advance(ms){while(timers.length){timers.sort((a,b)=>a.at-b.at);if(timers[0].at>ms)break;const x=timers.shift();now=x.at;x.fn();}now=ms;}
 return {a,enemies,ctx,advance,icons,lines,vfx,damages,poisons,slows,heals};
}
test('Arbok Bomba Ácida: daño, veneno, curación y respaldo del icono',()=>{
 for(const success of [true,false]){
 const h=harness(success);
 assert(h.ctx.MOVIMIENTOS_REGISTRO['bomba-acida'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));
 h.advance(1000);
 assert.deepEqual(h.damages,[80]);assert.deepEqual(h.poisons,[['frente',30,5]]);
 assert.deepEqual(h.heals,[380]);assert.equal(h.a.hp,880);
 assert.equal(h.icons.includes('mov:Bomba Ácida'),!success);assert.equal(h.lines.length,success?0:1);
 assert.equal(h.vfx[0][4].heal,true);
 }
});
test('Arbok Picotazo Veneno: tres objetivos distintos, cadencia real y sin duplicar imágenes',()=>{
 for(const success of [true,false]){
 const h=harness(success);
 assert(h.ctx.MOVIMIENTOS_REGISTRO['picotazo-veneno'].ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));
 h.advance(1000);assert.equal(h.vfx.length,3);assert.equal(new Set(h.vfx.map(x=>x[2])).size,3);
 assert.equal(h.poisons.length,3);assert.equal(h.damages.length,0);
 for(const args of h.vfx){assert.equal(args[2].bonusAttack,.7);assert.equal(args[2].bonusSpAttack,.7);}
 assert.equal(h.icons.includes('mov:Picotazo Veneno'),!success);assert.equal(h.lines.length,success?0:3);
 h.advance(6000);for(const args of h.vfx){assert.equal(args[2].bonusAttack,1);assert.equal(args[2].bonusSpAttack,1);}
 }
});
test('Arbok Deslumbrar: cono recortado al tablero, ambas direcciones y debuffs intactos',()=>{
 for(const side of ['player','enemy'])for(const success of [true,false]){
 const h=harness(success,side);
 assert(h.ctx.ULTIS_REGISTRO.deslumbrar.ejecutar(h.a,h.enemies[0],{enemigos:h.enemies}));
 h.advance(500);
 const call=h.vfx[0],opts=call[4],direction=side==='player'?1:-1;
 assert.equal(opts.dir,direction);assert.equal(call[3].length,2);
 assert.equal(opts.area.length,13);
 assert(opts.area.every(p=>p.fila>=0&&p.fila<5&&p.col>=0&&p.col<8&&Math.abs(p.fila-2)<=(p.col-h.a.pos.col)*direction));
 assert.deepEqual(h.slows,[['frente',1,1],['diagonal',1,1]]);
 assert.equal(h.a.bonusDamageReduction,.5);assert.equal(h.enemies[0].bonusAttack,.6);assert.equal(h.enemies[1].bonusSpAttack,.6);
 assert.equal(h.enemies[2].bonusAttack,undefined);assert.equal(h.enemies[3].bonusAttack,undefined);
 assert.equal(h.icons.includes('mov:Deslumbrar'),!success);
 h.advance(6000);assert.equal(h.a.bonusDamageReduction,1);assert.equal(h.enemies[0].bonusAttack,1);assert.equal(h.enemies[1].bonusSpAttack,1);
 }
});
