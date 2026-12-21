// ============================================================
// TESTS DE LA TIENDA DE OBJETOS (regeneración por ronda)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo } = require('./helpers');

function mundoObjetos() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/objetos.js',
        'js/systems/tienda.js',
        'js/systems/tiendaOverlay.js'
    ], {
        addConsoleMessage() { },
        playButtonSound() { },
        baulObjetos: [],
        objetoCompradoEstaRonda: false
    });
}

test('tienda de objetos: al cambiar de ronda se generan 3 objetos nuevos (no sobrantes)', () => {
    const m = mundoObjetos();
    // Ronda 7: se compró 1 objeto y quedaron 2 sobrantes
    m.ronda = 7;
    m.objetosEnTienda = ['Incienso Condena', 'Restos'];
    m._rondaObjetosGenerada = 7;
    m.objetoCompradoEstaRonda = false;

    // Ronda 9: toca tienda de objetos → deben regenerarse 3 nuevos
    m.ronda = 9;
    m.asegurarTiendaObjetosDeRonda();

    assert.equal(m.objetosEnTienda.length, 3);
    assert.equal(m._rondaObjetosGenerada, 9);
    assert.equal(new Set(m.objetosEnTienda).size, 3, 'no debe haber objetos repetidos');
});

test('tienda de objetos: no se regenera al reabrir en la misma ronda ni tras comprar', () => {
    const m = mundoObjetos();
    m.ronda = 9;
    m._rondaObjetosGenerada = 9;
    m.objetoCompradoEstaRonda = false;
    m.objetosEnTienda = ['Restos', 'Cinta Focus', 'Chaleco Asalto'];
    const antes = m.objetosEnTienda.slice();

    m.asegurarTiendaObjetosDeRonda();
    assert.deepEqual(m.objetosEnTienda, antes, 'reabrir la tienda no debe hacer reroll gratis');

    // Tras comprar queda 1 menos y no debe rellenarse en la misma ronda
    m.objetosEnTienda = ['Restos', 'Cinta Focus'];
    m.objetoCompradoEstaRonda = true;
    m.asegurarTiendaObjetosDeRonda();
    assert.deepEqual(m.objetosEnTienda, ['Restos', 'Cinta Focus']);
});
