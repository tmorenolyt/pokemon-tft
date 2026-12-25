// ============================================================
// TESTS · SINERGIA EEVEE Y LLUVIA DE METEOROS
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoEevee() {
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
        baulObjetos: [],
        addConsoleMessage: function () { },
        debugLog: function () { },
        actualizarBadgeBaul: function () { },
        mostrarLluviaMeteoros: function () { },
        mostrarImpactoMeteoro: function () { },
        mostrarEfectoImpacto: function () { },
        mostrarNumeroDaño: function () { },
        actualizarBarraVidaPokemon: function () { },
        obtenerPosicionUnidadActual: function () { return { x: 0, y: 0, elemento: null }; },
        actualizarCopiaEstadisticas: function () { }
    });
}

function unidad(p) {
    return {
        pokemon: p, objetos: [], nivel: 1,
        hp: 100, maxHp: 100,
        bonusDamage: 1, bonusDamageReduction: 1, bonusMoveDamage: 1,
        extraMoveGauge: 0, extraEnergyPerAttack: 0, bonusAttackSpeed: 1,
        aplicarBonus: function (b) {
            if (b.damagePercent) this.bonusDamage *= (1 + b.damagePercent);
            if (b.damageReduction) this.bonusDamageReduction = 1 - b.damageReduction;
            if (b.extraMoveGauge) this.extraMoveGauge = b.extraMoveGauge;
            if (b.extraEnergyPerAttack) this.extraEnergyPerAttack = b.extraEnergyPerAttack;
            if (b.moveDamagePercent) this.bonusMoveDamage = (this.bonusMoveDamage || 1) * (1 + b.moveDamagePercent);
        },
        actualizarStats: function () { }
    };
}

test('Eevee: niveles 2-5 aplican daño, reducción, energía y daño de movimiento', () => {
    const m = mundoEevee();
    const lista = listaPokemon(m);
    const nombres = ['Eevee', 'Leafeon', 'Umbreon', 'Espeon', 'Glaceon'];
    const unidades = nombres.map(n => {
        const p = lista.find(x => x.nombre === n);
        assert.ok(p, 'falta ' + n);
        return unidad(p);
    });
    m.tablero = unidades;

    const s = m.getSinergiasActivas();
    assert.ok(s.types['Eevee'], 'Eevee debería estar activo');
    assert.equal(s.types['Eevee'].nivel, 5);

    m.aplicarSinergias();
    for (const u of unidades) {
        assert.ok(Math.abs(u.bonusDamage - 1.15) < 1e-9, 'Daño +15%');
        assert.ok(Math.abs(u.bonusDamageReduction - 0.85) < 1e-9, 'Reducción 15%');
        assert.equal(u.extraEnergyPerAttack, 8, '+8 energía por ataque');
        assert.equal(u.extraMoveGauge, 0, 'no debe usar el gauge genérico');
        assert.ok(Math.abs(u.bonusMoveDamage - 1.45) < 1e-9, 'Daño de movimiento +45%');
    }
});

test('Eevee: 6 unidades llegan al nivel 6 con Lluvia de Meteoros', () => {
    const m = mundoEevee();
    const lista = listaPokemon(m);
    const nombres = ['Eevee', 'Leafeon', 'Umbreon', 'Espeon', 'Glaceon', 'Sylveon'];
    m.tablero = nombres.map(n => unidad(lista.find(x => x.nombre === n)));

    const s = m.getSinergiasActivas();
    assert.equal(s.types['Eevee'].nivel, 6);
    assert.equal(s.types['Eevee'].bonus.meteorShower, true);
});

test('Eevee: con Eevee en el equipo, Jolteon/Vaporeon/Flareon cuentan como 1 para Eevee', () => {
    const m = mundoEevee();
    const lista = listaPokemon(m);
    const mk = n => unidad(lista.find(x => x.nombre === n));

    // Eevee + las 3 evoluciones con piedra + Leafeon → 2 puntos Eevee.
    // Se añaden un Fuego, un Agua y un Eléctrico extra para que sus
    // sinergias (mínimo 2) estén activas y ver que no se pierden.
    m.tablero = ['Eevee', 'Flareon', 'Vaporeon', 'Jolteon', 'Leafeon', 'Charmander', 'Squirtle', 'Pikachu'].map(mk);
    let s = m.getSinergiasActivas();
    assert.ok(s.types['Eevee'], 'Eevee activo');
    assert.equal(s.types['Eevee'].nivel, 2, 'Eevee + 3 evoluciones + Leafeon = 2');
    // Los tipos principales de cada evolución siguen contando
    assert.ok(s.types['Fuego'], 'Flareon aporta Fuego');
    assert.ok(s.types['Agua'], 'Vaporeon aporta Agua');
    assert.ok(s.types['Eléctrico'], 'Jolteon aporta Eléctrico');

    // Con Eevee + 3 evoluciones + 2 Eevee más → 3 puntos (no 6)
    m.tablero = ['Eevee', 'Flareon', 'Vaporeon', 'Jolteon', 'Leafeon', 'Glaceon'].map(mk);
    s = m.getSinergiasActivas();
    assert.equal(s.types['Eevee'].nivel, 3, 'Eevee + 3 evoluciones + Leafeon + Glaceon = 3');

    // Eevee + 1 evolución + 4 Eevee independientes = 5 → no llega a nivel 6
    m.tablero = ['Eevee', 'Flareon', 'Leafeon', 'Glaceon', 'Umbreon', 'Sylveon'].map(mk);
    s = m.getSinergiasActivas();
    assert.equal(s.types['Eevee'].nivel, 5, 'nivel 5, sin Lluvia de Meteoros');
    assert.ok(!s.types['Eevee'].bonus.meteorShower, 'no debe activar meteoros');

    // Sin Eevee base, cada evolución con piedra cuenta 1
    m.tablero = ['Flareon', 'Vaporeon', 'Jolteon'].map(mk);
    s = m.getSinergiasActivas();
    assert.equal(s.types['Eevee'].nivel, 3, 'sin Eevee base cada evolución cuenta 1');

    // Mismo conteo en el lado enemigo
    m.tablero = [];
    m.enemyBoard = ['Eevee', 'Flareon', 'Leafeon', 'Glaceon'].map(mk);
    const se = m.getSinergiasActivasEnemigo();
    assert.equal(se.types['Eevee'].nivel, 3, 'enemigo: Eevee + Flareon + Leafeon + Glaceon = 3');
});

test('Eevee: la Lluvia de Meteoros golpea a hasta 3 enemigos aleatorios', () => {
    const m = mundoEevee();
    const e1 = { hp: 1000, maxHp: 1000, muerto: false, damageTaken: 0 };
    const e2 = { hp: 500, maxHp: 500, muerto: false, damageTaken: 0 };

    // Con solo 2 enemigos, ambos reciben el 8% de su HP máximo
    m._lanzarLluviaMeteoros('player', [e1, e2]);
    assert.equal(e1.hp, 920);
    assert.equal(e1.damageTaken, 80);
    assert.equal(e2.hp, 460);
    assert.equal(e2.damageTaken, 40);

    // Con 4 enemigos solo 3 reciben impactos
    const enemigos = [1000, 900, 800, 700].map(maxHp => ({ hp: maxHp, maxHp, muerto: false, damageTaken: 0 }));
    m._lanzarLluviaMeteoros('player', enemigos);
    const tocados = enemigos.filter(e => e.damageTaken > 0);
    assert.equal(tocados.length, 3);
    tocados.forEach(e => assert.equal(e.damageTaken, Math.floor(e.maxHp * 0.08)));

    // Las unidades ya muertas no reciben daño
    const muerto = { hp: 0, maxHp: 500, muerto: true, damageTaken: 0 };
    m._lanzarLluviaMeteoros('player', [muerto]);
    assert.equal(muerto.damageTaken, 0);
});
