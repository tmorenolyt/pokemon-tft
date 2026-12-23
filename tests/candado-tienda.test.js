// ============================================================
// TESTS DEL CANDADO DE LA TIENDA
// - Con la tienda bloqueada, las cartas que quedan se conservan y los
//   huecos de las compradas siguen vacíos.
// - La recompensa PvE (ronda 6/12/18) NO debe regenerar la tienda si
//   el candado está activo (antes la reemplazaba y parecía desbloquearse).
// - Bloqueada NO se renueva sola ni aunque esté vacía; solo la renovación
//   manual (generarTienda(true), usada por CAMBIAR) cambia las cartas.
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

test('candado + PvE: si no queda ninguna carta NO se rellena mientras esté bloqueada', () => {
    const m = mundoCandado();
    m.tienda = [null, null, null, null];
    m.tiendaBloqueada = true;

    m.aplicarRecompensasPvE(6, true);

    assert.deepEqual(nombres(m), [null, null, null, null]);
});

test('generarTienda: bloqueada conserva las cartas (también si está vacía); forzar y desbloqueada renuevan', () => {
    const m = mundoCandado();
    m.tienda = [{ nombre: 'Eevee' }, null];
    m.tiendaBloqueada = true;

    m.generarTienda();
    assert.deepEqual(nombres(m), ['Eevee', null]);

    // Bloqueada y vacía: no se renueva sola
    m.tienda = [null, null];
    m.generarTienda();
    assert.deepEqual(nombres(m), [null, null]);

    // Renovación manual (CAMBIAR): sí cambia la tienda aunque esté bloqueada
    m.generarTienda(true);
    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre), 'debería generar 4 cartas');
    assert.equal(m.tiendaBloqueada, true, 'el candado no se modifica al renovar a mano');

    // Desbloqueada: siempre regenera
    m.tiendaBloqueada = false;
    m.tienda = [{ nombre: 'Eevee' }];
    m.generarTienda();
    assert.equal(m.tienda.length, 4);
    assert.ok(m.tienda.every(p => p && p.nombre));
});
