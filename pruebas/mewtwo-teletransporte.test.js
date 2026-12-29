const test = require('node:test');
const assert = require('node:assert/strict');
const {mundo}=require('./helpers');

function escena(lado='player', fila=2, col=lado==='player'?0:7) {
    const rival=lado==='player'?'enemy':'player';
    const unidad=(nombre,equipo,f,c)=>({
        pokemon:{nombre}, equipo,hp:100, nivel:1, _filaGlobal:f, _colGlobal:c,
        _indiceTablero:equipo, _indiceActual:f*4+c%4, actualizarStats(){}
    });
    const mew=unidad('Mewtwo',lado,fila,col);
    const aliados=[mew], enemigos=[], orientaciones=[], portales=[], repintados=[];
    let ahora=0, timers=[];
    const ctx=mundo(['js/config.js','js/classes/Unidad.js','js/data/pokemon.js','js/data/movimientosInfo.js','js/systems/movimientos.js','js/systems/movimientos-registro-3.js'],{
        performance:{now:()=>ahora}, setTimeout:(fn,ms)=>timers.push({fn,at:ahora+ms}),
        orientarUnidadCombate:(u,v)=>orientaciones.push([u,v]),
        repintarCombateCompleto:()=>repintados.push([mew._filaGlobal,mew._colGlobal,mew.spriteIdAlternativo]),
        vfxFamilias:{
            capturarPosicion:u=>({fila:u._filaGlobal,col:u._colGlobal}),
            start:(id,u,v,area,opts)=>{if(id==='mew-portal')portales.push([opts.anchor,{fila:u._filaGlobal,col:u._colGlobal}]);return true;}
        },
        getMovimientosPokemon:()=>[{nombre:'Teletransporte'}]
    });
    function avanzar(ms) {
        while(timers.length) {
            timers.sort((a,b)=>a.at-b.at);
            if(timers[0].at>ms) break;
            const t=timers.shift();ahora=t.at;t.fn();
        }
        ahora=ms;
    }
    const agregar=(f,c,enemigo=true)=>{const u=unidad('Unidad',enemigo?rival:lado,f,c);(enemigo?enemigos:aliados).push(u);return u;};
    const ejecutar=(objetivo=enemigos[0])=>ctx.ejecutarMovimiento(mew,objetivo,0,enemigos,aliados);
    const distancia=u=>Math.max(Math.abs(mew._filaGlobal-u._filaGlobal),Math.abs(mew._colGlobal-u._colGlobal));
    return {mew,aliados,enemigos,agregar,ejecutar,distancia,orientaciones,portales,repintados,avanzar,ctx};
}

for (const lado of ['player','enemy']) {
    test('Teletransporte: cruza la arena hacia el rival más lejano ('+lado+')',()=>{
        const h=escena(lado);
        const cercano=h.agregar(2,lado==='player'?4:3);
        const lejano=h.agregar(2,lado==='player'?7:0);
        const origen={fila:h.mew._filaGlobal,col:h.mew._colGlobal};
        assert(h.ejecutar(cercano)); // El laboratorio puede haber seleccionado otro objetivo.
        assert.equal(h.distancia(lejano),1);
        assert.equal(h.mew._colGlobal,lado==='player'?6:1);
        assert.equal(h.mew.equipo,lado);
        assert.equal(h.mew._indiceTablero,lado);
        assert.equal(h.mew._indiceActual,-1);
        assert.equal(h.orientaciones.at(-1)[1],lejano);
        assert.equal(h.mew.spriteIdAlternativo,undefined);
        assert.equal(h.mew.critGuaranteed,undefined);
        assert.deepEqual(h.repintados.at(-1),[2,h.mew._colGlobal,undefined]);
        h.avanzar(350);
        assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
        assert.equal(h.mew.critGuaranteed,true);
        assert.deepEqual(h.portales[0][0],origen);
        assert.deepEqual(h.portales[0][1],{fila:2,col:h.mew._colGlobal});
        assert.deepEqual(h.repintados.at(-1),[2,h.mew._colGlobal,'mega-mewtwo-x']);
    });
}

test('desempata distancia diagonal y omite muertos',()=>{
    const h=escena('player',0,0);
    h.agregar(0,6);
    const lejano=h.agregar(4,6);
    h.agregar(4,7).hp=0;
    assert(h.ejecutar());
    assert.equal(h.orientaciones.at(-1)[1],lejano);
    assert.equal(h.distancia(lejano),1);
});

test('salta a una alternativa adyacente cuando hay casillas ocupadas',()=>{
    const h=escena('player',2,0);
    const lejano=h.agregar(2,7);
    h.agregar(2,6,false);
    h.agregar(1,7,false);
    h.agregar(3,7,false);
    h.agregar(1,6,false);
    const libre=h.agregar(3,6,false);
    libre.hp=0;
    assert(h.ejecutar());
    assert.equal(h.distancia(lejano),1);
    assert.deepEqual([h.mew._filaGlobal,h.mew._colGlobal],[3,6]);
});

test('si todo el anillo adyacente está ocupado, usa el hueco más cercano',()=>{
    const h=escena('player',2,0);
    const lejano=h.agregar(2,7);
    for(let f=1;f<=3;f++) for(let c=6;c<=7;c++) if(f!==2||c!==7) h.agregar(f,c,false);
    assert(h.ejecutar());
    assert.equal(h.distancia(lejano),2);
    assert.deepEqual([h.mew._filaGlobal,h.mew._colGlobal],[2,5]);
});

test('arena llena: no superpone unidades y conserva transformación',()=>{
    const h=escena('player',2,0);
    const lejano=h.agregar(2,7);
    for(let f=0;f<5;f++) for(let c=0;c<8;c++) if(!(f===2&&(c===0||c===7))) h.agregar(f,c,false);
    assert(h.ejecutar(lejano));
    assert.deepEqual([h.mew._filaGlobal,h.mew._colGlobal],[2,0]);
    h.avanzar(350);
    assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
});

test('reproduce captura: D4 a G1 junto a Sobble, no H3 Cramorant',()=>{
    const h=escena('player',3,3);
    h.agregar(2,0,false).pokemon.nombre='Ralts';
    h.agregar(2,3,false).pokemon.nombre='Charmander';
    const marill=h.agregar(3,4);marill.pokemon.nombre='Marill';
    h.agregar(2,4).pokemon.nombre='Squirtle';
    h.agregar(2,7).pokemon.nombre='Cramorant';
    const sobble=h.agregar(0,7);sobble.pokemon.nombre='Sobble';
    assert(h.ejecutar(marill));
    assert.deepEqual([h.mew._filaGlobal,h.mew._colGlobal],[0,6]);
    assert.equal(h.orientaciones.at(-1)[1],sobble);
    assert.equal(h.mew.spriteIdAlternativo,undefined);
    assert.equal(h.mew._mewTeleportPending,true);
    h.avanzar(349);assert.equal(h.mew.spriteIdAlternativo,undefined);
    h.avanzar(350);assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
    assert.equal(h.mew._mewTeleportPending,false);
});

for (const nivel of [1,2,3]) test('estadísticas reales de Unidad a '+nivel+'★, críticos desde la llegada y sin acumular',()=>{
    const h=escena('player',3,3);
    // Usar datos reales de la especie y el cálculo de estadísticas del juego.
    const datos=require('node:vm').runInContext("TODOS_POKEMONS.find(p=>p.nombre==='Mewtwo')",h.ctx);
    const real=new h.ctx.Unidad(datos,nivel);
    Object.assign(h.mew,real,{equipo:'player',_filaGlobal:3,_colGlobal:3,_indiceTablero:'player',_indiceActual:15,actualizarStats:h.ctx.Unidad.prototype.actualizarStats});
    const rival=h.agregar(0,7);
    const stats=()=>[h.mew.ataque,h.mew.velocidadAtaque,h.mew.defensa,h.mew.defensaEspecial,h.mew.ataqueEspecial];
    const antes=stats();
    const [atk,vel,def,spdef,spatk]=antes;
    const bonus=nivel===3?4000:400;
    const esperado=[Math.floor(atk*(nivel===3?4:1.3)),vel*(nivel===3?3:2),def+bonus,spdef+bonus,spatk];
    assert(h.ejecutar(rival));assert.deepEqual(stats(),antes);
    assert.equal(h.mew.critGuaranteed,false);
    h.avanzar(350);assert.deepEqual(stats(),esperado);assert.equal(h.mew.critGuaranteed,true);
    h.avanzar(2500);assert(h.ejecutar(rival));
    h.avanzar(2850);assert.deepEqual(stats(),esperado);
    h.avanzar(5350);assert.equal(h.mew.critGuaranteed,true);
    h.avanzar(7849);assert.equal(h.mew.critGuaranteed,true);
    h.avanzar(7850);assert.equal(h.mew.critGuaranteed,false);
    assert.deepEqual(stats(),esperado);assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
});

test('la transformación pendiente se cancela al cambiar de combate',()=>{
    const h=escena();h.ctx._combateSeq=1;h.agregar(0,7);
    assert(h.ejecutar());h.ctx._combateSeq=2;h.avanzar(350);
    assert.equal(h.mew.spriteIdAlternativo,undefined);
    assert.equal(h.mew.critGuaranteed,undefined);
    assert.equal(h.mew._mewTeleportPending,false);
});

test('no elimina un crítico garantizado que ya tenía por otra fuente',()=>{
    const h=escena();h.mew.critGuaranteed=true;h.agregar(0,7);
    assert(h.ejecutar());h.avanzar(5350);
    assert.equal(h.mew.critGuaranteed,true);
});
