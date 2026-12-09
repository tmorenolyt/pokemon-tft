// ============================================================
// TESTS · SINERGIA HADA (Zacian)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoHada() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/classes/Unidad.js',
        'js/systems/sinergiasCombate.js'
    ], {
        enemyBoard: [],
        fearAuraStacks: 0,
        enemyFearAuraStacks: 0,
        baulObjetos: [],
        addConsoleMessage: function () { },
        debugLog: function () { },
        actualizarBadgeBaul: function () { },
        mostrarNumeroDaño: function () { },
        obtenerPosicionUnidadActual: function () { return { x: 0, y: 0, elemento: null }; },
        actualizarCopiaEstadisticas: function () { },
        mostrarSinergiasConChips: function () { }
    });
}

function crearUnidad(m, nombre) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    assert.ok(p, 'falta ' + nombre);
    const u = new m.Unidad(p, 1, p.id, p.coste);
    u.actualizarStats();
    u.hp = u.maxHp;
    return u;
}

function preparar(m, nombres, conChip) {
    // El tablero real tiene 20 casillas: las vacías son null.
    m.tablero = new Array(20).fill(null);
    nombres.forEach((n, i) => { m.tablero[i] = crearUnidad(m, n); });
    if (conChip) m.tablero[0].objetos = ['Chip Hada'];
    m.aplicarSinergias();
    return m.tablero.find(u => u && u.esZacian);
}

test('Hada: niveles 2-6 invocan al Zacian correcto', () => {
    // Nivel 2 → Zacian 1★ sin habilidades
    let m = mundoHada();
    let z = preparar(m, ['Marill', 'Mr. Mime']);
    assert.equal(m.getSinergiasActivas().types['Hada'].nivel, 2);
    assert.ok(z);
    assert.equal(z.nivel, 1);
    assert.equal(!!z.metalClaw, false);
    assert.equal(!!z.crowned, false);
    assert.equal(!!z.drainCrown, false);
    assert.equal(!!z.behemothBlade, false);
    assert.equal(z.pokemon.spriteId, 888); // 1★: sprite normal

    // Nivel 3 → 2★ + Garra Metál
    m = mundoHada();
    z = preparar(m, ['Marill', 'Mr. Mime', 'Tinkatuff']);
    assert.equal(z.nivel, 2);
    assert.equal(z.metalClaw, true);
    assert.equal(z.pokemon.spriteId, 888); // 2★: sprite normal

    // Nivel 4 → 3★ + Corona + Garra Metál
    m = mundoHada();
    z = preparar(m, ['Marill', 'Mr. Mime', 'Tinkatuff', 'Clefable']);
    assert.equal(z.nivel, 3);
    assert.equal(z.crowned, true);
    assert.equal(z.drainCrown, false);
    assert.equal(z.pokemon.spriteId, 10188); // 3★: sprite coronado

    // Nivel 5 → Corona Drenaje
    m = mundoHada();
    z = preparar(m, ['Marill', 'Mr. Mime', 'Tinkatuff', 'Clefable', 'Sylveon']);
    assert.equal(m.getSinergiasActivas().types['Hada'].nivel, 5);
    assert.equal(z.drainCrown, true);
    assert.ok(z.objetos && z.objetos.includes('Corona Drenaje'));
    assert.equal(z.behemothBlade, false);
    assert.equal(z.pokemon.spriteId, 10188); // 3★: sprite coronado

    // Nivel 6 → + Hoja Colosal (Disco virtual)
    m = mundoHada();
    z = preparar(m, ['Marill', 'Mr. Mime', 'Tinkatuff', 'Clefable', 'Sylveon'], true);
    assert.equal(m.getSinergiasActivas().types['Hada'].nivel, 6);
    assert.equal(z.behemothBlade, true);
    assert.equal(z.tieneDiscoUlti, true);
    assert.ok(z.objetos && z.objetos.includes('Disco Definitivo'));
    assert.equal(z.pokemon.spriteId, 10188); // 3★: sprite coronado
});

test('Hada: +5% de estadísticas por Hada y HP escalable con los aliados', () => {
    const m = mundoHada();
    const z = preparar(m, ['Marill', 'Mr. Mime']);
    // 2 Hadas: Atk/AtqEsp +10%
    assert.equal(z.bonusAttack, 1.10);
    assert.equal(z.bonusSpAttack, 1.10);
    assert.equal(z.ataque, Math.floor(80 * 1.10));
    assert.equal(z.ataqueEspecial, Math.floor(30 * 1.10));

    // HP = 800 base + 25% del HP de los aliados + 100 por Hada
    const sumaAliados = m.tablero.filter(u => u && !u.esZacian).reduce((a, u) => a + u.maxHp, 0);
    assert.equal(z.maxHp, 800 + Math.floor(sumaAliados * 0.25) + 2 * 100);
    assert.equal(z.hp, z.maxHp);
});

test('Hada: Corona Drenaje usa los valores del objeto de la tienda', () => {
    const m = mundoHada();
    const z = preparar(m, ['Marill', 'Mr. Mime', 'Tinkatuff', 'Clefable', 'Sylveon']);
    // Valores del objeto: Def/DefEsp +100, RoboVida 25%, Atk/AtqEsp +10%
    assert.equal(z.lifesteal, 0.25);
    assert.equal(z.bonusDefense, 100);
    assert.equal(z.bonusSpDefense, 100);
    assert.equal(z.bonusHp, 1); // Corona Drenaje NO da HP adicional
    assert.equal(z.bonusAttack, +(1 + 5 * 0.05) * 1.10);
    assert.equal(z.bonusSpAttack, +(1 + 5 * 0.05) * 1.10);

    // Defensa final = base 280 + 100
    assert.strictEqual(z.defensa, 380);
    assert.strictEqual(z.defensaEspecial, 380);
});

test('Hada: Zacian desaparece si la sinergia baja de nivel 2', () => {
    const m = mundoHada();
    preparar(m, ['Marill', 'Mr. Mime']);
    assert.ok(m.tablero.some(u => u && u.esZacian));

    m.tablero = new Array(20).fill(null);
    m.tablero[0] = crearUnidad(m, 'Marill');
    m.aplicarSinergias();
    assert.equal(m.tablero.some(u => u && u.esZacian), false);
});
