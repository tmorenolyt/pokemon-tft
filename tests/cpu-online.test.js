const test = require('node:test');
const assert = require('node:assert/strict');
const { crearMotorCPU } = require('../motor-cpu-online');
function rng(seed) { return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
function sala(n, seed) {
    const motor = crearMotorCPU({random:rng(seed)});
    const cpus = motor.seleccionar(8-n).map((r,i) => {
        const p = {id:'ia'+i,nombre:r.nombre,racha:0,victorias:0,derrotas:0};
        motor.inicializar(p,r);
        return p;
    });
    return {motor,cpus};
}
for (const n of [2,3,4]) {
    test('CPU persistente: '+n+' humanos, 30 rondas', () => {
        const {motor,cpus} = sala(n, 27 + n);
        assert.equal(cpus.length,8-n);
        assert.equal(new Set(cpus.map(p=>p.nombre)).size,cpus.length);
        let evolucion=0, items=0, discos=0, persistencias=0;
        for (const p of cpus) {
            assert.equal(p.board.length,1);
            const inicial = p.board[0].uid;
            motor.avanzar(p,2,0);
            assert.equal(p.nivel,2);
            assert.equal(p.board.length,2);
            assert.ok(p.board.some(u=>u.uid===inicial));
            assert.ok(p.oro===8 || p.oro===9);
        }
        for(let r=3;r<=30;r++) for(const p of cpus) {
            const anterior = new Set([...p.board,...p.bench].map(u=>u.uid));
            motor.avanzar(p,r,9);
            assert.equal(p.equipoRonda,r);
            assert.ok(Number.isInteger(p.oro) && p.oro>=0 && p.oro<=65);
            assert.ok(p.nivel>=2 && p.nivel<=8);
            assert.ok(p.board.length>=1 && p.board.length<=p.slots);
            assert.ok(p.bench.length<=8);
            const unidades = [...p.board,...p.bench];
            assert.equal(new Set(unidades.map(u=>u.uid)).size,unidades.length);
            assert.equal(new Set(p.board.map(u=>u.pos)).size,p.board.length);
            assert.equal(new Set(p.bench.map(u=>u.pos)).size,p.bench.length);
            for (const u of unidades) {
                assert.ok(u.nombre && u.spriteId && u.nivel>=1 && u.nivel<=3);
                assert.equal(typeof u.shiny,'boolean');
                assert.ok(Array.isArray(u.objetos));
                persistencias += Number(anterior.has(u.uid));
            }
            const objetos = [...p.baul,...unidades.flatMap(u=>u.objetos)];
            items += objetos.filter(o=>o!=='Disco Definitivo').length;
            const nd = objetos.filter(o=>o==='Disco Definitivo').length;
            assert.ok(nd <= (p.nivel===8 ? 2 : p.nivel>=5 ? 1 : 0));
            discos += nd;
            evolucion += p.evoluciones.length;
            const antes = JSON.stringify(p);
            motor.avanzar(p,r,100); // no preparar dos veces por reconexión
            assert.equal(JSON.stringify(p),antes);
        }
        assert.ok(evolucion>0 && items>0 && discos>0 && persistencias>0, JSON.stringify({evolucion,items,discos,persistencias}));
        const p=cpus[0]; p.eliminado=true;
        const antes=JSON.stringify(p);
        motor.avanzar(p,31,20);
        assert.equal(JSON.stringify(p),antes);
    });
}
test('Aislamiento de salas y shiny de nacimiento sin reconstruir el equipo',()=>{
    const a=sala(2,70), b=sala(2,70);
    assert.deepEqual(JSON.parse(JSON.stringify(a.cpus)),JSON.parse(JSON.stringify(b.cpus)));
    const antes=JSON.stringify(b.cpus);
    a.cpus.forEach(p=>a.motor.avanzar(p,2,0));
    assert.equal(JSON.stringify(b.cpus),antes);
    const motor=crearMotorCPU({random:()=>0});
    const p={id:'ia1',nombre:'Prueba'};
    motor.inicializar(p,motor.seleccionar(1)[0]);
    assert.equal(p.board[0].shiny,true);
    const uid=p.board[0].uid;
    motor.avanzar(p,2,0);
    assert.ok(p.board.some(u=>u.uid===uid && u.shiny));
});

test('El cliente carga el tablero, banco, objetos y shiny exactos de la CPU del servidor',()=>{
    const {mundo}=require('./helpers');
    const {motor,cpus}=sala(4,812);
    for(let r=2;r<=30;r++) for(const p of cpus) motor.avanzar(p,r,r===2?0:10);
    const m=mundo([
        'js/config.js','js/data/sinergias.js','js/data/objetos.js',
        'js/data/objetosRecomendados.js','js/data/pokemon.js',
        'js/data/movimientosPokemon.js','js/data/movimientosSecundarios.js',
        'js/data/ultisPokemon.js','js/classes/Unidad.js',
        'js/systems/pool.js','js/systems/tienda.js','js/systems/fusiones.js',
        'js/systems/objetos.js','js/systems/enemigo/evaluacion.js',
        'js/systems/enemigo/tablero.js','js/systems/enemigo/objetos.js',
        'js/systems/enemigo/compras.js','js/systems/enemigo.js','js/online/amistoso.js'
    ],{
        URLSearchParams,location:{search:''},fase:30,ronda:30,
        enemyBoard:Array(20).fill(null),enemyBanquillo:Array(8).fill(null),
        enemyBaulObjetos:[],enemyLevel:1,nivelJugador:1,
        tablero:[],banquillo:[],addConsoleMessage(){},renderizar(){},actualizarInfoEnemigo(){},
        setTimeout(){return 0;},clearTimeout(){}
    });
    const simple=snap=>JSON.parse(JSON.stringify(snap.map(u=>({
        pos:u.pos,nombre:u.nombre,nivel:u.nivel,baseId:u.baseId,costeOriginal:u.costeOriginal,
        shiny:u.shiny,objetos:u.objetos
    }))));
    for(const p of cpus) {
        m.amistoso.cargarEnemigo(p.board,p.bench,p.baul,true,p.nivel);
        const serial=lista=>lista.map((u,pos)=>u&&({
            pos,nombre:u.pokemon.nombre,nivel:u.nivel,baseId:u.baseId,costeOriginal:u.costeOriginal,
            shiny:u.esShiny===true,objetos:u.objetos
        })).filter(Boolean);
        assert.deepEqual(simple(serial(m.enemyBoard)),simple(p.board));
        assert.deepEqual(simple(serial(m.enemyBanquillo)),simple(p.bench));
        assert.deepEqual(Array.from(m.enemyBaulObjetos),Array.from(p.baul));
    }
});
