// ============================================================
// TESTS · SINERGIA ELÉCTRICO Y SHOCK
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoElectrico() {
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
        mostrarRayoShock: function () { },
        actualizarShockStacksVisual: function () { },
        obtenerPosicionUnidadActual: function () { return { x: 0, y: 0, elemento: null }; },
        actualizarCopiaEstadisticas: function () { }
    });
}

function crearUnidad(m, nombre) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    assert.ok(p, 'falta ' + nombre);
    const u = new m.Unidad(p, 1, p.id, p.coste);
    u.hp = u.maxHp;
    return u;
}

test('Eléctrico: 2 unidades activan nivel 2 y 4 llegan al nivel 4', () => {
    const m = mundoElectrico();
    m.tablero = [crearUnidad(m, 'Pikachu'), crearUnidad(m, 'Zeraora')];
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Eléctrico'].nivel, 2);
    assert.equal(s.types['Eléctrico'].bonus.shockStacks, 1);
    assert.equal(s.types['Eléctrico'].bonus.shockDamageMultiplier || 1, 1);

    m.tablero = ['Pikachu', 'Zeraora', 'Zapdos'].map(n => crearUnidad(m, n));
    s = m.getSinergiasActivas();
    assert.equal(s.types['Eléctrico'].nivel, 3);
    assert.equal(s.types['Eléctrico'].bonus.shockParalysis, 0.4);

    m.tablero = ['Pikachu', 'Zeraora', 'Zapdos', 'Miraidon'].map(n => crearUnidad(m, n));
    s = m.getSinergiasActivas();
    assert.equal(s.types['Eléctrico'].nivel, 4);
    assert.equal(s.types['Eléctrico'].bonus.shockStacks, 2);
    assert.equal(s.types['Eléctrico'].bonus.shockDamageMultiplier, 2);
    assert.equal(s.types['Eléctrico'].bonus.shockParalysis, 0.75);
});

test('Eléctrico: aplicarSinergias da los stacks de Shock a los atacantes Eléctricos', () => {
    const m = mundoElectrico();
    const unidades = ['Pikachu', 'Zeraora', 'Zapdos', 'Miraidon'].map(n => crearUnidad(m, n));
    m.tablero = unidades;
    m.aplicarSinergias();
    for (const u of unidades) {
        assert.equal(u.shockStacksBonus, 2);
        assert.equal(u.shockDamageMultiplier, 2);
        assert.equal(u.shockParalysis, 0.75);
    }
});

test('Eléctrico: 6 stacks provocan daño de Shock y se reinician', () => {
    const m = mundoElectrico();
    const atacante = crearUnidad(m, 'Pikachu');
    const objetivo = crearUnidad(m, 'Charmander');
    atacante.shockStacksBonus = 1;
    atacante.shockDamageMultiplier = 1;
    const maxHp = objetivo.maxHp;
    const shockEsperado = Math.floor(maxHp * 0.08);

    for (let i = 0; i < 6; i++) objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.shockStacks, 0, 'los stacks se reinician tras el Shock');
    assert.equal(objetivo.hp, maxHp - 60 - shockEsperado);
    assert.equal(atacante.damageDealt, shockEsperado);
    assert.equal(objetivo.frozen, false, 'el nivel 2 no paraliza');
});

test('Eléctrico: nivel 4 duplica el daño del Shock (16% HP)', () => {
    const m = mundoElectrico();
    const atacante = crearUnidad(m, 'Pikachu');
    const objetivo = crearUnidad(m, 'Charmander');
    atacante.shockStacksBonus = 2;
    atacante.shockDamageMultiplier = 2;
    const maxHp = objetivo.maxHp;
    const shockEsperado = Math.floor(maxHp * 0.08 * 2);

    // 3 golpes × 2 stacks = 6 stacks → Shock
    for (let i = 0; i < 3; i++) objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.shockStacks, 0);
    assert.equal(objetivo.hp, maxHp - 30 - shockEsperado);
    assert.equal(atacante.damageDealt, shockEsperado);
});

test('Eléctrico: el Shock paraliza en nivel 3/4 y respeta el cooldown de 2,5s', () => {
    const m = mundoElectrico();
    const atacante = crearUnidad(m, 'Pikachu');
    const objetivo = crearUnidad(m, 'Charmander');
    atacante.shockStacksBonus = 2;
    atacante.shockParalysis = 0.75;

    // 3 golpes → Shock + parálisis
    for (let i = 0; i < 3; i++) objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.frozen, true);
    assert.equal(objetivo._shockParalysis, true);
    assert.equal(objetivo.frozenDuracion, 0.75);

    // Segundo Shock inmediato: sigue en cooldown, no se vuelve a paralizar
    objetivo.frozen = false;
    objetivo._shockParalysis = false;
    for (let i = 0; i < 3; i++) objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.frozen, false, 'el cooldown impide encadenar parálisis');
    assert.equal(objetivo._shockParalysis, false);
});

test('Eléctrico: la inmunidad a impedimentos bloquea los stacks de Shock', () => {
    const m = mundoElectrico();
    const atacante = crearUnidad(m, 'Pikachu');
    const objetivo = crearUnidad(m, 'Charmander');
    atacante.shockStacksBonus = 2;
    objetivo.inmuneImpedimentos = true;

    objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.shockStacks, 0, 'no debe acumular Shock');
});
