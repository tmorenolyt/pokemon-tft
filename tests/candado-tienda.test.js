// ============================================================
// TESTS DEL CANDADO DE LA TIENDA
// - Con la tienda bloqueada, las cartas que quedan se conservan.
// - La recompensa PvE (ronda 6/12/18) NO debe regenerar la tienda si
//   el candado está activo (antes la reemplazaba y parecía desbloquearse).
// - Si no queda ninguna carta (se compraron todas), sí se genera una nueva.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo } = require('./helpers');

function mundoCandado() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/monstruosPvE.js',
        'js/systems/tienda.js',
        'js/systems/pve.js'
    ], {
        nivelJugador: 3,
        nivel: 3,
        fase: 6,
        ronda: 6,
        tienda: [],
        tiendaBloqueada: false,
        tablero: [],
        banquillo: [],
        tiendaRonda2Comprada: true,
        ronda2Comprada: true,
        getCopiasDisponibles: () => 99,
        pokemonEn3Estrellas: () => false,
        tirarDadoShiny: () => false,
        addConsoleMessage() { },
        enemyBaulObjetos: [],
        enemyObjetosEnTienda: [],
        enemyObjetoCompradoEstaRonda: false,
        enemyTiendaBloqueada: false,
        enemyPrimerCombateRealizado: false
    });
}

const nombres = (m) => m.tienda.map(p => (p ? p.nombre : null));

test('candado + PvE: la recompensa PvE conserva las cartas restantes', () => {
    const m = mundoCandado();
    m.tienda = [{ nombre: 'Eevee' }, null, { nombre: 'Marill' }, { nombre: 'Zorua' }];
    m.tiendaBloqueada = true;

    m.aplicarRecompensasPvE(6, true);

    assert.deepEqual(nombres(m), ['Eevee', null, 'Marill', 'Zorua']);
});

test('candado desactivado + PvE: la recompensa PvE regenera la tienda', () => {
    const m = mundoCandado();
    m.tienda = [{ nombre: 'Eevee' }, null, { nombre: 'Marill' }, { nombre: 'Zorua' }];
    m.tiendaBloqueada = false;

    m.aplicarRecompensasPvE(6, true);

    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre), 'debería tener 4 cartas reales');
});

test('candado + PvE: si no queda ninguna carta se rellena la tienda', () => {
    const m = mundoCandado();
    m.tienda = [null, null, null, null];
    m.tiendaBloqueada = true;

    m.aplicarRecompensasPvE(6, true);

    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre), 'debería rellenarse con 4 cartas');
});

test('generarTienda: bloqueada conserva las cartas; bloqueada y vacía genera', () => {
    const m = mundoCandado();
    m.tienda = [{ nombre: 'Eevee' }, null];
    m.tiendaBloqueada = true;

    m.generarTienda();
    assert.deepEqual(nombres(m), ['Eevee', null]);

    m.tienda = [null, null];
    m.generarTienda();
    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre), 'debería generar 4 cartas');

    // Desbloqueada: siempre regenera
    m.tiendaBloqueada = false;
    m.tienda = [{ nombre: 'Eevee' }];
    m.generarTienda();
    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre));
});
