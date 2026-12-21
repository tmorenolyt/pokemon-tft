// ============================================================
// TESTS DE FUSIONES (reglas reales de fusiones.js)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoFusion(extra) {
    const noop = () => { };
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/classes/Unidad.js',
        'js/data/objetos.js',
        'js/systems/objetos.js',
        'js/systems/fusiones.js'
    ], Object.assign({
        oro: 10,
        nivelJugador: 8,
        enemyLevel: 8,
        enemyBoard: [],
        enemyBanquillo: [],
        baulObjetos: [],
        objetosEnTienda: [],
        addConsoleMessage: noop,
        devolverAlPool: noop,
        renderizar: noop,
        playSound: noop,
        playFusionSound: noop,
        playPokemonCry: noop,
        playSonidoEvolucion: noop,
        actualizarCartaSinergia: noop,
        animarEvolucionPokemon: noop,
        cerrarTienda: noop,
        maxUnidadesTablero: () => 9,
        mostrarAnimacionSubidaEstrella: noop,
        mostrarFlash3EstrellasJugador: noop
    }, extra || {}));
}

function unidad(m, nombre, nivel) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    return p ? new m.Unidad(p, nivel || 1) : null;
}

function tableroVacio() {
    return [null, null, null, null, null, null, null, null];
}

test('3 copias iguales de 1★ suben a 2★', () => {
    const m = mundoFusion();
    m.tablero = [unidad(m, 'Pikachu', 1), unidad(m, 'Pikachu', 1), unidad(m, 'Pikachu', 1)];
    m.banquillo = tableroVacio();

    const fusiono = m.verificarTodasLasFusiones();
    assert.equal(fusiono, true);

    const unidades = m.tablero.filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Pikachu');
    assert.equal(unidades[0].nivel, 2);
});

test('3 copias de 2★ suben a 3★', () => {
    const m = mundoFusion();
    m.tablero = [unidad(m, 'Pikachu', 2), unidad(m, 'Pikachu', 2), unidad(m, 'Pikachu', 2)];
    m.banquillo = tableroVacio();

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = m.tablero.filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].nivel, 3);
});

test('la evolución se aplica al fusionar (Phantump → Trevenant)', () => {
    const m = mundoFusion();
    m.tablero = [unidad(m, 'Phantump', 1), unidad(m, 'Phantump', 1), unidad(m, 'Phantump', 1)];
    m.banquillo = tableroVacio();

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = m.tablero.filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Trevenant');
    assert.equal(unidades[0].nivel, 2);
});

test('especies distintas no se fusionan', () => {
    const m = mundoFusion();
    m.tablero = [unidad(m, 'Pikachu', 1), unidad(m, 'Pikachu', 1), unidad(m, 'Zeraora', 1)];
    m.banquillo = tableroVacio();

    m.verificarTodasLasFusiones();
    const unidades = m.tablero.filter(Boolean);
    assert.equal(unidades.length, 3);
    assert.ok(unidades.some(u => u.pokemon.nombre === 'Zeraora'));
});

test('fusiona entre tablero y banquillo y conserva los objetos', () => {
    const m = mundoFusion();
    const a = unidad(m, 'Pikachu', 1);
    const b = unidad(m, 'Pikachu', 1);
    const c = unidad(m, 'Pikachu', 1);
    a.objetos = ['Chaleco Asalto'];
    b.objetos = ['Cinta Focus'];

    m.tablero = [a, null, null, null, null, null, null, null];
    m.banquillo = [b, c, null, null, null, null, null, null];

    assert.equal(m.verificarTodasLasFusiones(), true);

    const resultante = m.tablero.filter(Boolean)[0] || m.banquillo.filter(Boolean)[0];
    assert.ok(resultante);
    assert.equal(resultante.pokemon.nombre, 'Pikachu');
    assert.equal(resultante.nivel, 2);
    assert.ok(resultante.objetos.includes('Chaleco Asalto'));
    assert.ok(resultante.objetos.includes('Cinta Focus'));
    // El Chaleco aplica su HP extra sobre las estadísticas de 2★
    assert.ok(resultante.maxHp > 0);
    assert.equal(resultante.bonusHpFijo, 800);
});

test('Eevee: 3 copias de 1★ fusionan en Eevee 2★ normal (sin evolucionar)', () => {
    const m = mundoFusion();
    m.tablero = [unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1)];
    m.banquillo = tableroVacio();

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = m.tablero.filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Eevee');
    assert.equal(unidades[0].nivel, 2);
});

test('Eevee: 9 copias de 1★ forman un Eevee 3★', () => {
    const m = mundoFusion();
    m.tablero = [
        unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1),
        unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1),
        unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1), unidad(m, 'Eevee', 1)
    ];
    m.banquillo = tableroVacio();

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = m.tablero.filter(Boolean).concat(m.banquillo.filter(Boolean));
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Eevee');
    assert.equal(unidades[0].nivel, 3);
});
