// ============================================================
// TESTS · SINERGIA FANTASMA
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoFantasma() {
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

test('Fantasma: niveles 2, 3 y 4 con sus bonus', () => {
    const m = mundoFantasma();
    // Familias distintas: Phantump, Ceruledge, Haunter y Hoopa
    const nombres = ['Phantump', 'Ceruledge', 'Haunter', 'Hoopa'];

    m.tablero = nombres.slice(0, 2).map(n => crearUnidad(m, n));
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Fantasma'].nivel, 2);
    assert.equal(s.types['Fantasma'].bonus.ghostAttackSpeed, 0.40);
    assert.equal(s.types['Fantasma'].bonus.ghostActivationTime, 2);

    m.tablero = nombres.slice(0, 3).map(n => crearUnidad(m, n));
    s = m.getSinergiasActivas();
    assert.equal(s.types['Fantasma'].nivel, 3);
    assert.equal(s.types['Fantasma'].bonus.ghostAttackSpeed, 0.50);

    m.tablero = nombres.map(n => crearUnidad(m, n));
    s = m.getSinergiasActivas();
    assert.equal(s.types['Fantasma'].nivel, 4);
    assert.equal(s.types['Fantasma'].bonus.ghostAttackSpeed, 0.55);
    assert.equal(s.types['Fantasma'].bonus.ghostPermanent, true);
    assert.equal(s.types['Fantasma'].bonus.ghostIntervalo, 5);
});

test('Fantasma: aplicarSinergias configura el estado Fantasma', () => {
    const m = mundoFantasma();
    const unidades = ['Phantump', 'Ceruledge', 'Haunter', 'Hoopa'].map(n => crearUnidad(m, n));
    m.tablero = unidades;
    m.aplicarSinergias();
    for (const u of unidades) {
        assert.equal(u.ghostPermanent, true);
        assert.equal(u.ghostIntervalo, 5);
        assert.equal(u.ghostActivationTime, 2);
        assert.equal(u.ghostBonuses.attackSpeed, 0.55);
        assert.equal(u.ghostBonuses.damageReduction, 0.50);
    }
});

test('Fantasma: entrarGhost aplica bonus y salirGhost los quita (niveles 2-3)', () => {
    const m = mundoFantasma();
    const u = crearUnidad(m, 'Phantump');
    u.ghostPermanent = false;
    u.ghostBonuses = { attackSpeed: 0.40, attackPercent: 0.40, spAttackPercent: 0.40, damageReduction: 0.50 };
    const asBase = u.bonusAttackSpeed, atkBase = u.bonusAttack, spBase = u.bonusSpAttack, drBase = u.bonusDamageReduction;

    u.entrarGhost();
    assert.equal(u.ghostState, true);
    assert.ok(u.bonusAttackSpeed > asBase);
    assert.ok(u.bonusAttack > atkBase);
    assert.ok(u.bonusSpAttack > spBase);
    assert.ok(u.bonusDamageReduction < drBase);

    u.salirGhost();
    assert.equal(u.ghostState, false);
    assert.ok(Math.abs(u.bonusAttackSpeed - asBase) < 1e-9);
    assert.ok(Math.abs(u.bonusAttack - atkBase) < 1e-9);
    assert.ok(Math.abs(u.bonusSpAttack - spBase) < 1e-9);
    assert.ok(Math.abs(u.bonusDamageReduction - drBase) < 1e-9);
});

test('Fantasma: el daño rompe el estado (niveles 2-3) y reinicia el temporizador', () => {
    const m = mundoFantasma();
    const u = crearUnidad(m, 'Phantump');
    u.ghostPermanent = false;
    u.ghostBonuses = { attackSpeed: 0.40, attackPercent: 0.40, spAttackPercent: 0.40, damageReduction: 0.50 };
    u.entrarGhost();
    u.ghostTimer = 1.5;

    u.recibirDaño(100, null);
    assert.equal(u.ghostState, false, 'el daño quita el estado Fantasma');
    assert.equal(u.ghostTimer, 0, 'el temporizador de 2s se reinicia');
});

test('Fantasma: en nivel 4 el estado es permanente y no se rompe con daño', () => {
    const m = mundoFantasma();
    const u = crearUnidad(m, 'Hoopa');
    u.ghostPermanent = true;
    u.ghostBonuses = { attackSpeed: 0.55, attackPercent: 0.55, spAttackPercent: 0.55, damageReduction: 0.50 };
    u.entrarGhost();
    const asGhost = u.bonusAttackSpeed;

    u.recibirDaño(100, null);
    assert.equal(u.ghostState, true, 'el nivel 4 no sale del estado Fantasma');
    assert.ok(Math.abs(u.bonusAttackSpeed - asGhost) < 1e-9, 'mantiene los bonus');
});

test('Fantasma: aplicarSinergias no borra el estado Fantasma al repintar', () => {
    const m = mundoFantasma();
    const u1 = crearUnidad(m, 'Phantump');
    const u2 = crearUnidad(m, 'Ceruledge');
    m.tablero = [u1, u2];
    m.aplicarSinergias();

    u1.entrarGhost();
    const antes = u1.bonusAttackSpeed;
    assert.equal(u1.ghostState, true);

    // Simula un repintado/re-render durante el combate
    m.aplicarSinergias();
    assert.equal(u1.ghostState, true, 'el estado Fantasma debe persistir');
    assert.ok(Math.abs(u1.bonusAttackSpeed - antes) < 1e-9, 'los bonus deben mantenerse');
});
