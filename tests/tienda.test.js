// ============================================================
// TESTS DE LA TIENDA (selección ponderada de coste)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo } = require('./helpers');

function mundoTienda() {
    return mundo(['js/config.js', 'js/data/pokemon.js']);
}

// RNG determinista (LCG) para pruebas estadísticas.
function lcg(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

test('costePorOdds respeta los límites [0,1)', () => {
    const m = mundoTienda();
    const odds = m.getShopOdds(1);
    assert.equal(m.costePorOdds(odds, 0), 1);
    assert.equal(m.costePorOdds(odds, 0.999), 1);

    const odds8 = m.getShopOdds(8);
    assert.equal(m.costePorOdds(odds8, 0), 1);
    assert.equal(m.costePorOdds(odds8, 0.999), 5);
});

test('a nivel 7 el 5-coste es alcanzable', () => {
    const m = mundoTienda();
    const odds = m.getShopOdds(7);
    const costes = new Set();
    const rnd = lcg(12345);
    for (let i = 0; i < 5000; i++) costes.add(m.costePorOdds(odds, rnd()));
    assert.ok(costes.has(5), 'debería salir algún 5-coste');
});

test('la distribución de costes sigue las probabilidades', () => {
    const m = mundoTienda();
    const nivel = 6;
    const odds = m.getShopOdds(nivel);
    const rnd = lcg(987654321);
    const N = 40000;
    const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    for (let i = 0; i < N; i++) cuenta[m.costePorOdds(odds, rnd())]++;

    for (let coste = 1; coste <= 5; coste++) {
        const observado = cuenta[coste] / N;
        const esperado = odds[coste] || 0;
        assert.ok(Math.abs(observado - esperado) < 0.02,
            `coste ${coste}: observado ${observado.toFixed(3)} vs esperado ${esperado.toFixed(3)}`);
    }
});

test('a nivel 1 solo salen Pokémon de coste 1', () => {
    const m = mundoTienda();
    const odds = m.getShopOdds(1);
    const rnd = lcg(42);
    for (let i = 0; i < 2000; i++) {
        assert.equal(m.costePorOdds(odds, rnd()), 1);
    }
});

test('la tienda real a nivel 1 reparte solo unidades de coste 1', () => {
    const m = mundo(['js/config.js', 'js/data/pokemon.js', 'js/systems/tienda.js'], {
        nivelJugador: 1, enemyLevel: 1,
        tablero: [], banquillo: [], enemyBoard: [], enemyBanquillo: [],
        baulObjetos: [], objetosEnTienda: [], tienda: [], enemyTienda: [],
        getCopiasDisponibles: () => 99,
        pokemonBloqueadoPor3Estrellas: () => false,
        addConsoleMessage() { }
    });

    for (let i = 0; i < 20; i++) {
        const p = m.getRandomPokemonPorNivel();
        assert.ok(p && p.nombre, 'debería devolver un Pokémon válido');
        assert.equal(p.coste, 1, `${p.nombre} debería ser de coste 1`);
    }
});
