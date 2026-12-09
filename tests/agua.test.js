// ============================================================
// TESTS · SINERGIA AGUA Y OLA GIGANTE
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoAgua() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/sinergiasCombate.js',
        'js/systems/combate/combatir.js'
    ], {
        enemyBoard: [],
        fearAuraStacks: 0,
        enemyFearAuraStacks: 0,
        addConsoleMessage: function () { },
        mostrarEfectoImpacto: function () { },
        mostrarNumeroDaño: function () { },
        actualizarBarraVidaPokemon: function () { },
        obtenerPosicionUnidadActual: function () { return { x: 0, y: 0, elemento: null }; },
        actualizarCopiaEstadisticas: function () { },
        movAplicarSlow: function () { }
    });
}

test('Agua: 5 unidades llegan al nivel 5 y 6 al nivel 6', () => {
    const m = mundoAgua();
    const lista = listaPokemon(m);
    const nombres = ['Cramorant', 'Marill', 'Squirtle', 'Lapras', 'Sobble', 'Gyarados'];
    const unidades = nombres.map(n => {
        const p = lista.find(x => x.nombre === n);
        assert.ok(p, 'falta ' + n);
        return { pokemon: p, objetos: [] };
    });

    m.tablero = unidades.slice(0, 5);
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Agua'].nivel, 5);
    assert.equal(s.types['Agua'].bonus.giantWave, true);

    m.tablero = unidades;
    s = m.getSinergiasActivas();
    assert.equal(s.types['Agua'].nivel, 6);
    assert.equal(s.types['Agua'].bonus.giantWave, true);
    assert.equal(s.types['Agua'].bonus.giantWaveBoosted, true);
    assert.equal(s.types['Agua'].bonus.cleanse, true);
});

test('Agua: la Ola Gigante daña y el nivel 6 limpia estados negativos', () => {
    const m = mundoAgua();
    const enemigo = {
        hp: 1000, maxHp: 1000, muerto: false, damageTaken: 0,
        pokemon: { tipos: ['Fuego'], nombre: 'Enemigo' },
        actualizarStats: function () { }
    };
    const aliado = {
        hp: 1000, maxHp: 1000, muerto: false, damageTaken: 0,
        pokemon: { tipos: ['Agua'], nombre: 'Aliado' },
        poisonStacks: [{}], frozen: true, frozenTimer: 2, shockStacks: 3,
        frostStacks: 2, burnDamage: 0.03, _quemado: true,
        debilidadStacks: 2, _knockbackUntil: 999,
        actualizarStats: function () { }
    };

    // Nivel 5: 6% del HP máximo y no limpia
    m._lanzarOlaGigante('player', 5, [aliado], [enemigo]);
    assert.equal(enemigo.hp, 940);
    assert.equal(enemigo.damageTaken, 60);
    assert.equal(aliado.poisonStacks.length, 1);
    assert.equal(aliado.frozen, true);

    // Nivel 6: 10% del HP máximo y limpia todos los estados del aliado
    m._lanzarOlaGigante('player', 6, [aliado], [enemigo]);
    assert.equal(enemigo.hp, 840);
    assert.equal(enemigo.damageTaken, 160);
    assert.deepEqual(aliado.poisonStacks, []);
    assert.equal(aliado.frozen, false);
    assert.equal(aliado.shockStacks, 0);
    assert.equal(aliado.frostStacks, 0);
    assert.equal(aliado.burnDamage, 0);
    assert.equal(aliado._quemado, false);
    assert.equal(aliado.debilidadStacks, 0);
    assert.equal(aliado._knockbackUntil, 0);
});

test('Agua: la limpieza no quita la quemadura imborrable de Fuego nivel 5', () => {
    const m = mundoAgua();
    const u = {
        hp: 100, maxHp: 100, muerto: false,
        poisonStacks: [{}], burnDamage: 0.03, burnUnremovable: true,
        _quemado: true, healingReduction: 0.30,
        frozen: true, frozenTimer: 2, shockStacks: 3, frostStacks: 2,
        debilidadStacks: 2, _knockbackUntil: 999,
        actualizarStats: function () { }
    };
    m._limpiarEstadosNegativosOla(u);
    assert.equal(u.burnDamage, 0.03, 'la quemadura imborrable se mantiene');
    assert.equal(u._quemado, true);
    assert.equal(u.healingReduction, 0.30);
    assert.equal(u.frozen, false, 'el resto de efectos sí se limpian');
    assert.deepEqual(u.poisonStacks, []);
});
