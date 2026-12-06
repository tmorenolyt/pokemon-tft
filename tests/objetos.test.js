// ============================================================
// TESTS DE OBJETOS
// Aplican objetos reales sobre unidades reales (Unidad.js).
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoObjetos() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/classes/Unidad.js',
        'js/data/objetos.js',
        'js/systems/objetos.js'
    ], {
        nivelJugador: 8,
        enemyLevel: 8,
        addConsoleMessage() { }
    });
}

function crear(m, nombre, nivel) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    return p ? new m.Unidad(p, nivel || 1) : null;
}

test('Chaleco Asalto suma +800 HP y se puede quitar sin acumular', () => {
    const m = mundoObjetos();
    const u = crear(m, 'Pikachu', 1);
    assert.ok(u);
    const base = u.maxHp;

    const ok = m.aplicarObjeto(u, 'Chaleco Asalto');
    assert.equal(ok, true);
    assert.ok(u.objetos.includes('Chaleco Asalto'));
    assert.equal(u.bonusHpFijo, 800);
    assert.equal(u.maxHp, base + 800);

    // Desequipar y recalcular vuelve exactamente al HP base
    u.objetos = u.objetos.filter(o => o !== 'Chaleco Asalto');
    m.recalcularEfectosObjetos(u);
    assert.equal(u.bonusHpFijo, 0);
    assert.equal(u.maxHp, base);

    // Volver a equipar no infla el HP
    m.aplicarObjeto(u, 'Chaleco Asalto');
    m.aplicarObjeto(u, 'Chaleco Asalto'); // duplicado: no debe acumular dos veces
    assert.equal(u.bonusHpFijo, 800);
});

test('un objeto con requisito de tipo no se equipa en quien no lo cumple', () => {
    const m = mundoObjetos();
    const pikachu = crear(m, 'Pikachu', 1);   // Eléctrico, no Hada
    const clefable = crear(m, 'Clefable', 1); // Hada
    assert.ok(pikachu && clefable);

    assert.equal(m.aplicarObjeto(pikachu, 'Chip Hada'), false);
    assert.equal(pikachu.objetos.length, 0);

    assert.equal(m.aplicarObjeto(clefable, 'Chip Hada'), true);
    assert.ok(clefable.objetos.includes('Chip Hada'));
});

test('el Disco Definitivo exige 2★ o más', () => {
    const m = mundoObjetos();
    const u1 = crear(m, 'Pikachu', 1);
    const u2 = crear(m, 'Pikachu', 2);
    assert.ok(u1 && u2);

    assert.equal(m.aplicarObjeto(u1, 'Disco Definitivo'), false);
    assert.equal(m.aplicarObjeto(u2, 'Disco Definitivo'), true);
    assert.equal(u2.tieneDiscoUlti, true);
});

test('los efectos de objetos se recalculan desde cero (sin duplicar)', () => {
    const m = mundoObjetos();
    const u = crear(m, 'Pikachu', 1);
    assert.ok(u);

    const base = u.maxHp;
    m.aplicarObjeto(u, 'Chaleco Asalto');
    const hpConChaleco = u.maxHp;
    assert.equal(hpConChaleco, base + 800);

    // Recalcular varias veces no debe cambiar el resultado
    m.recalcularEfectosObjetos(u);
    m.recalcularEfectosObjetos(u);
    assert.equal(u.bonusHpFijo, 800);
    assert.equal(u.maxHp, hpConChaleco);
});
