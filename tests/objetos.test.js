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

test('las piedras evolutivas evolucionan Eevee 2★/3★ y se consumen sin ocupar slot', () => {
    const m = mundoObjetos();
    const casos = [
        ['Piedra Fuego', 'Flareon'],
        ['Piedra Agua', 'Vaporeon'],
        ['Piedra Trueno', 'Jolteon']
    ];
    for (const [piedra, evolucion] of casos) {
        const u = crear(m, 'Eevee', 2);
        assert.ok(u, 'falta Eevee');
        u.objetos = ['Chaleco Asalto'];
        u.baseId = 133;
        u.costeOriginal = 1;

        assert.equal(m.puedeUsarPiedraEvolutiva(u, piedra), true);
        assert.equal(m.aplicarObjeto(u, piedra), true);
        assert.equal(u.pokemon.nombre, evolucion);
        assert.equal(u.nivel, 2, 'conserva las estrellas');
        assert.equal(u.baseId, 133, 'conserva baseId de Eevee');
        assert.equal(u.costeOriginal, 1, 'conserva costeOriginal de Eevee');
        assert.deepEqual(u.objetos, ['Chaleco Asalto'], 'la piedra no se añade al equipamiento');
        assert.ok(u.maxHp > 0);
    }

    // 3★ también funciona y conserva shiny
    const u3 = crear(m, 'Eevee', 3);
    u3.esShiny = true;
    assert.equal(m.aplicarObjeto(u3, 'Piedra Trueno'), true);
    assert.equal(u3.pokemon.nombre, 'Jolteon');
    assert.equal(u3.nivel, 3);
    assert.equal(u3.esShiny, true);
});

test('las piedras evolutivas fallan en Eevee 1★ y en otras especies', () => {
    const m = mundoObjetos();
    const e1 = crear(m, 'Eevee', 1);
    const flareon = crear(m, 'Flareon', 2);
    const pikachu = crear(m, 'Pikachu', 2);
    assert.ok(e1 && flareon && pikachu);

    assert.equal(m.puedeUsarPiedraEvolutiva(e1, 'Piedra Fuego'), false);
    assert.equal(m.aplicarObjeto(e1, 'Piedra Fuego'), false);
    assert.equal(e1.pokemon.nombre, 'Eevee');

    assert.equal(m.puedeUsarPiedraEvolutiva(flareon, 'Piedra Agua'), false);
    assert.equal(m.aplicarObjeto(flareon, 'Piedra Agua'), false);
    assert.equal(flareon.pokemon.nombre, 'Flareon');

    assert.equal(m.aplicarObjeto(pikachu, 'Piedra Trueno'), false);
    assert.equal(pikachu.pokemon.nombre, 'Pikachu');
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
