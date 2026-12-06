// ============================================================
// TESTS DEL TORNEO (rivales, simulación de rondas y fin)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { mundo } = require('./helpers');

function rivalesInfo() {
    const arr = [];
    for (let i = 1; i <= 8; i++) {
        arr.push({
            nombre: 'Rival ' + i,
            avatar: 'rojo',
            estrategia: { tipos: ['Fuego'], clases: ['Atacante'], prioridad: [] },
            frases: {}
        });
    }
    // El torneo excluye al "Rival" genérico
    arr.push({ nombre: 'Rival', avatar: 'rojo', estrategia: { tipos: [], clases: [], prioridad: [] }, frases: {} });
    return arr;
}

function mundoTorneo(opts) {
    const o = opts || {};
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/torneo.js'
    ], Object.assign({
        RIVALES_INFO: rivalesInfo(),
        fase: 2,
        nivelJugador: 5,
        vidaJugador: 50,
        tablero: [], banquillo: [], enemyBoard: [], enemyBanquillo: [],
        oro: 10, racha: 0, victorias: 0,
        _modoOnline: false,
        addConsoleMessage() { },
        mostrarVictoriaJuego() { }
    }, o.extra || {}));
}

// Fija Math.random dentro del contexto para resultados deterministas.
function fijarRandom(m, valor) {
    vm.runInContext(`Math.random = function () { return ${valor}; };`, m);
}

test('inicializarTorneo crea 7 rivales con 50 HP y sin eliminar', () => {
    const m = mundoTorneo();
    m.inicializarTorneo();

    const rivales = m.torneoRivales;
    assert.equal(rivales.length, 7);
    const nombres = new Set(rivales.map(r => r.nombre));
    assert.equal(nombres.size, 7);
    rivales.forEach(r => {
        assert.equal(r.vida, 50);
        assert.equal(r.eliminado, false);
        assert.equal(r.nivel, 1);
    });
});

test('simularCombatesRivales: cada pareja tiene un ganador y un perdedor', () => {
    const m = mundoTorneo();
    m.inicializarTorneo();
    fijarRandom(m, 0);

    const r = m.torneoRivales;
    const pares = [[r[0], r[1]], [r[2], r[3]]];
    const oroAntes = pares.map(p => p.map(x => x.oro));
    m.simularCombatesRivales(null, [[r[0].nombre, r[1].nombre], [r[2].nombre, r[3].nombre]]);

    pares.forEach((par, i) => {
        const estados = par.map(p => p._estadoRonda);
        assert.ok(estados.includes('win'), 'la pareja debe tener un ganador');
        assert.ok(estados.includes('loss'), 'la pareja debe tener un perdedor');

        par.forEach((p, j) => {
            if (p._estadoRonda === 'win') {
                assert.equal(p.vida, 50, 'el ganador no pierde HP');
                assert.ok(p.oro > oroAntes[i][j], 'el ganador recibe oro');
            } else {
                assert.ok(p.vida < 50, 'el perdedor pierde HP');
            }
        });
    });
});

test('simularCombatesRivales: perder resta HP y puede eliminar', () => {
    const m = mundoTorneo();
    m.inicializarTorneo();
    fijarRandom(m, 0.999); // siempre pierde

    const r = m.torneoRivales;
    r[0].vida = 1; // al perder, debe quedar eliminado
    m.simularCombatesRivales(null, [[r[0].nombre, r[1].nombre]]);

    assert.equal(r[0]._estadoRonda, 'loss');
    assert.equal(r[0].vida, 0);
    assert.equal(r[0].eliminado, true);
    assert.equal(r[1].vida, 50);

    const vivos = m.obtenerRivalesVivos();
    assert.equal(vivos.length, 6);
    assert.ok(!vivos.some(x => x.nombre === r[0].nombre));
});

test('el rival del jugador no participa en la simulación', () => {
    const m = mundoTorneo();
    m.inicializarTorneo();
    fijarRandom(m, 0.999);

    const r = m.torneoRivales;
    m.simularCombatesRivales(r[5], [[r[0].nombre, r[1].nombre]]);

    assert.equal(r[5]._estadoRonda, undefined); // excluido
    assert.equal(r[5].vida, 50);
});

test('comprobarFinTorneo: verdadero cuando no queda ningún rival', () => {
    let victorias = 0;
    const m = mundoTorneo({ extra: { mostrarVictoriaJuego() { victorias++; } } });
    m.inicializarTorneo();

    assert.equal(m.comprobarFinTorneo(), false);

    m.torneoRivales.forEach(r => { r.eliminado = true; r.vida = 0; });
    assert.equal(m.comprobarFinTorneo(), true);
    assert.equal(m.obtenerRivalesVivos().length, 0);
});

test('las parejas se emparejan y los sueltos combaten contra fantasma', () => {
    const m = mundoTorneo();
    m.inicializarTorneo();
    fijarRandom(m, 0.5);

    const r = m.torneoRivales;
    // Un rival con equipo guardado para que exista "fantasma"
    r[1]._equipoGuardado = { tablero: [{ pokemon: { nombre: 'X' } }] };

    const antes = r.map(x => x.vida);
    // 3 rivales vivos (resto eliminados) y ninguno emparejado → debe resolver
    r[2].eliminado = true; r[3].eliminado = true; r[4].eliminado = true;
    r[5].eliminado = true; r[6].eliminado = true;

    m.simularCombatesRivales(null, [[r[0].nombre]]); // solo uno → suelto
    // No debe lanzar y alguien debe haber cambiado de estado
    const cambio = r.some((x, i) => x._estadoRonda || x.vida !== antes[i]);
    assert.equal(cambio, true);
});
