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
    const ctx=mundo(['js/config.js','js/systems/movimientos.js','js/systems/movimientos-registro-3.js'],{
        setTimeout(){}, orientarUnidadCombate:(u,v)=>orientaciones.push([u,v]),
        repintarCombateCompleto:()=>repintados.push([mew._filaGlobal,mew._colGlobal]),
        vfxFamilias:{
            capturarPosicion:u=>({fila:u._filaGlobal,col:u._colGlobal}),
            start:(id,u,v,area,opts)=>{if(id==='mew-portal')portales.push([opts.anchor,{fila:u._filaGlobal,col:u._colGlobal}]);return true;}
        },
        getMovimientosPokemon:()=>[{nombre:'Teletransporte'}]
    });
    const agregar=(f,c,enemigo=true)=>{const u=unidad('Unidad',enemigo?rival:lado,f,c);(enemigo?enemigos:aliados).push(u);return u;};
    const ejecutar=(objetivo=enemigos[0])=>ctx.ejecutarMovimiento(mew,objetivo,0,enemigos,aliados);
    const distancia=u=>Math.max(Math.abs(mew._filaGlobal-u._filaGlobal),Math.abs(mew._colGlobal-u._colGlobal));
    return {mew,aliados,enemigos,agregar,ejecutar,distancia,orientaciones,portales,repintados};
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
        assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
        assert.equal(h.mew.critGuaranteed,true);
        assert.deepEqual(h.portales[0][0],origen);
        assert.deepEqual(h.portales[0][1],{fila:2,col:h.mew._colGlobal});
        assert.deepEqual(h.repintados.at(-1),[2,h.mew._colGlobal]);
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
    assert.equal(h.mew.spriteIdAlternativo,'mega-mewtwo-x');
});
