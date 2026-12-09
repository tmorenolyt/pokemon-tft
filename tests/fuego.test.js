// ============================================================
// TESTS · SINERGIA FUEGO
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoFuego() {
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

test('Fuego: niveles 2-4 queman al 1% y 5-6 al 3%', () => {
    const m = mundoFuego();
    const nombres = ['Charmander', 'Ceruledge', 'Fennekin', 'Scorbunny', 'Ho-Oh'];
    m.tablero = nombres.slice(0, 2).map(n => crearUnidad(m, n));
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Fuego'].nivel, 2);
    assert.equal(s.types['Fuego'].bonus.burnDamage, 0.01);

    m.tablero = nombres.map(n => crearUnidad(m, n));
    s = m.getSinergiasActivas();
    assert.equal(s.types['Fuego'].nivel, 5);
    assert.equal(s.types['Fuego'].bonus.burnDamage, 0.03);
});

test('Fuego: aplicarSinergias pone burnRate en los atacantes (sin quemarse a sí mismos)', () => {
    const m = mundoFuego();
    const unidades = ['Charmander', 'Ceruledge'].map(n => crearUnidad(m, n));
    m.tablero = unidades;
    m.aplicarSinergias();
    for (const u of unidades) { assert.equal(u.burnRate, 0.01); assert.equal(u.burnDamage, 0); assert.ok(!u._quemado); }
});

test('Fuego: un golpe de Fuego quema al objetivo y reduce su curación', () => {
    const m = mundoFuego();
    const atacante = crearUnidad(m, 'Charmander');
    const objetivo = crearUnidad(m, 'Pikachu');
    atacante.burnRate = 0.01;

    objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.burnDamage, 0.01);
    assert.equal(objetivo._quemado, true);
    assert.equal(objetivo.healingReduction, 0.30);

    // Curación reducida un 30%: 100 → 70
    objetivo.hp = objetivo.maxHp - 500;
    const antes = objetivo.hp;
    objetivo.curar(100);
    assert.equal(objetivo.hp - antes, 70);
});

test('Fuego: la quemadura hace 1% del HP máximo por segundo', () => {
    const m = mundoFuego();
    const u = crearUnidad(m, 'Pikachu');
    const maxHp = u.maxHp;
    const daño = u.aplicarQuemadura(0.01);
    assert.equal(daño, Math.floor(maxHp * 0.01));
});

test('Fuego: Último Aliento da +30%/-50% durante 3s y luego se retira', async () => {
    const m = mundoFuego();
    const u = crearUnidad(m, 'Charmander');
    u.hasLastStand = true;
    u.lastStandActive = false;
    u.hp = Math.floor(u.maxHp * 0.1);
    const atkBase = u.bonusAttack;
    const drBase = u.bonusDamageReduction;

    u.recibirDaño(1, null);
    assert.equal(u.lastStandActive, true);
    assert.ok(u.bonusAttack > atkBase);
    assert.ok(u.bonusDamageReduction < drBase);

    await new Promise(r => setTimeout(r, 3200));
    assert.ok(Math.abs(u.bonusAttack - atkBase) < 1e-9);
    assert.ok(Math.abs(u.bonusDamageReduction - drBase) < 1e-9);
});

test('Fuego: con Chip Fuego se alcanza el nivel 6 sin cambiar el umbral', () => {
    const m = mundoFuego();
    const nombres = ['Charmander', 'Ceruledge', 'Fennekin', 'Scorbunny', 'Ho-Oh'];
    const unidades = nombres.map(n => crearUnidad(m, n));
    unidades[0].objetos = ['Chip Fuego'];
    m.tablero = unidades;

    const s = m.getSinergiasActivas();
    assert.equal(s.types['Fuego'].nivel, 6);
    assert.equal(s.types['Fuego'].bonus.lastStand, true);
    assert.equal(s.types['Fuego'].bonus.burnDamage, 0.03);

    m.aplicarSinergias();
    assert.equal(unidades[0].hasLastStand, true);
});

test('Fuego: la quemadura de nivel 5 (3%) es imborrable', () => {
    const m = mundoFuego();
    const atacante = crearUnidad(m, 'Charmander');
    const objetivo = crearUnidad(m, 'Pikachu');
    atacante.burnRate = 0.03;
    objetivo.recibirDaño(10, atacante);
    assert.equal(objetivo.burnUnremovable, true);
    assert.equal(objetivo.burnDamage, 0.03);
});
