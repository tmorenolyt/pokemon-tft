// ============================================================
// TESTS · SINERGIA HIELO
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoHielo() {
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
    m.tablero = new Array(20).fill(null);
    nombres.forEach((n, i) => { m.tablero[i] = crearUnidad(m, n); });
    if (conChip) m.tablero[0].objetos = ['Chip Hielo'];
    m.aplicarSinergias();
    return m.tablero.filter(Boolean);
}

test('Hielo: niveles 2-6 y Articuno al 6', () => {
    let m = mundoHielo();
    m.tablero = new Array(20).fill(null);
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Hielo'], undefined);

    m.tablero = new Array(20).fill(null);
    m.tablero[0] = crearUnidad(m, 'Swinub');
    m.tablero[1] = crearUnidad(m, 'Cubchoo');
    s = m.getSinergiasActivas();
    assert.equal(s.types['Hielo'].nivel, 2);
    assert.equal(s.types['Hielo'].bonus.frostDamage, 0.02);

    m.tablero = new Array(20).fill(null);
    ['Swinub', 'Cubchoo', 'Vulpix', 'Glaceon', 'Lapras'].forEach((n, i) => { m.tablero[i] = crearUnidad(m, n); });
    m.tablero[0].objetos = ['Chip Hielo'];
    s = m.getSinergiasActivas();
    assert.equal(s.types['Hielo'].nivel, 6);
    assert.equal(s.types['Hielo'].bonus.articunoBlizzard, true);
    assert.equal(s.types['Hielo'].bonus.frostReduceStats, true);
    assert.equal(s.types['Hielo'].bonus.frostDamage, 0.08);
});

test('Hielo: aplicarSinergias da escarcha solo a los Pokémon de Hielo', () => {
    const m = mundoHielo();
    const unidades = preparar(m, ['Swinub', 'Cubchoo', 'Pikachu']);
    const swinub = unidades.find(u => u.pokemon.nombre === 'Swinub');
    const pikachu = unidades.find(u => u.pokemon.nombre === 'Pikachu');
    assert.equal(swinub.frostDamageBonus, 0.02);
    assert.equal(swinub.frostReduceStats, false);
    assert.equal(pikachu.frostDamageBonus, 0);
});

test('Hielo: la Escarcha solo se aplica con ataques básicos', () => {
    const m = mundoHielo();
    const atacante = crearUnidad(m, 'Swinub');
    atacante.frostDamageBonus = 0.02;
    const objetivo = crearUnidad(m, 'Pikachu');

    // Un movimiento (no básico) no aplica Escarcha
    objetivo.recibirDaño(10, atacante, false);
    assert.equal(objetivo.frostStacks, 0);

    // Un ataque básico sí
    objetivo.recibirDaño(10, atacante, true);
    assert.equal(objetivo.frostStacks, 1);
    assert.equal(objetivo.frostVisualStacks, 1);
    assert.equal(objetivo.frostTotalStacks, 1);
    assert.equal(objetivo.frostStackBonus, 0.02);
});

test('Hielo: cada stack aumenta el daño recibido (sin límite)', () => {
    const m = mundoHielo();
    const objetivo = crearUnidad(m, 'Pikachu');
    objetivo.frostStacks = 3;
    objetivo.frostVisualStacks = 3;
    objetivo.frostTotalStacks = 3;
    objetivo.frostStackBonus = 0.08;
    const hpAntes = objetivo.hp;

    objetivo.recibirDaño(100, null);

    // 100 * (1 + 3*0.08) = 124
    assert.equal(hpAntes - objetivo.hp, 124);
});

test('Hielo: 6 stacks de Escarcha congelan y aplican -10% Atk/AtqEsp', () => {
    const m = mundoHielo();
    const atacante = crearUnidad(m, 'Swinub');
    atacante.frostDamageBonus = 0.08;
    atacante.frostReduceStats = true;

    const objetivo = crearUnidad(m, 'Pikachu');
    objetivo.frostStacks = 5;
    objetivo.frostVisualStacks = 5;
    objetivo.frostTotalStacks = 5;
    objetivo.frostStackBonus = 0.08;
    const ataqueAntes = objetivo.ataque;
    const spAntes = objetivo.ataqueEspecial;
    const hpAntes = objetivo.hp;
    const maxHp = objetivo.maxHp;

    objetivo.recibirDaño(10, atacante, true);

    // 5 stacks amplifican el golpe (10 * 1.4 = 14) y el 6º dispara Nevada
    const golpeAmpliado = 14;
    const nevada = Math.floor(maxHp * 0.04);
    assert.equal(hpAntes - objetivo.hp, golpeAmpliado + nevada);

    // El copo se queda completo (6) hasta el siguiente golpe; el ciclo
    // interno vuelve a 0 y el total acumulado sigue subiendo.
    assert.equal(objetivo.frostStacks, 0);
    assert.equal(objetivo.frostVisualStacks, 6);
    assert.equal(objetivo.frostTotalStacks, 6);
    assert.equal(objetivo.frozen, true);
    assert.equal(objetivo.frostAttackReduction, 0.10);
    assert.equal(objetivo.ataque, Math.floor(ataqueAntes * 0.90));
    assert.equal(objetivo.ataqueEspecial, Math.floor(spAntes * 0.90));
    // La reducción dura hasta el final de la ronda (sin timer de 3s)
    assert.equal(objetivo._frostDebuffTimer, null);
});
