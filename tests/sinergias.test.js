// ============================================================
// TESTS DE SINERGIAS
// Cargan el sistema real (sinergiasCombate.js) en un contexto vm.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoSinergias() {
    const ctx = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/sinergiasCombate.js'
    ]);
    return ctx;
}

function unidad(p, objetos) {
    return { pokemon: p, objetos: objetos || [] };
}

test('dos familias distintas del mismo tipo activan el nivel 2', () => {
    const m = mundoSinergias();
    const lista = listaPokemon(m);
    const pikachu = lista.find(p => p.nombre === 'Pikachu');
    const zeraora = lista.find(p => p.nombre === 'Zeraora');
    assert.ok(pikachu && zeraora);

    m.tablero = [unidad(pikachu), unidad(zeraora)];
    const s = m.getSinergiasActivas();
    assert.ok(s.types['Eléctrico'], 'Eléctrico debería estar activo');
    assert.equal(s.types['Eléctrico'].nivel, 2);
    assert.equal(s.types['Eléctrico'].bonus.shockStacks, 1);
});

test('tres familias del mismo tipo suben a nivel 3', () => {
    const m = mundoSinergias();
    const lista = listaPokemon(m);
    const nombres = ['Pikachu', 'Zeraora', 'Zapdos'];
    const unidades = nombres.map(n => lista.find(p => p.nombre === n)).filter(Boolean).map(p => unidad(p));
    assert.equal(unidades.length, 3);

    m.tablero = unidades;
    const s = m.getSinergiasActivas();
    assert.equal(s.types['Eléctrico'].nivel, 3);
    assert.equal(s.types['Eléctrico'].bonus.shockStacks, 2);
});

test('dos evoluciones de la misma familia cuentan una sola vez', () => {
    const m = mundoSinergias();
    const lista = listaPokemon(m);
    const phantump = lista.find(p => p.nombre === 'Phantump');
    const trevenant = lista.find(p => p.nombre === 'Trevenant');
    assert.ok(phantump && trevenant);

    m.tablero = [unidad(phantump), unidad(trevenant)];
    const s = m.getSinergiasActivas();
    // Misma familia → no hay 2 de Planta ni de Fantasma
    assert.equal(s.types['Planta'], undefined);
    assert.equal(s.types['Fantasma'], undefined);
});

test('las clases también cuentan y se activan a nivel 2', () => {
    const m = mundoSinergias();
    const lista = listaPokemon(m);
    const porClase = new Map();
    let pareja = null;
    for (const p of lista) {
        if (!p.clase) continue;
        const fam = m.getFamiliaEvolutiva(p);
        const prev = porClase.get(p.clase);
        if (prev && prev.fam !== fam) { pareja = [prev.p, p]; break; }
        if (!prev) porClase.set(p.clase, { p, fam });
    }
    assert.ok(pareja, 'debería existir una pareja de misma clase y distinta familia');

    m.tablero = pareja.map(p => unidad(p));
    const s = m.getSinergiasActivas();
    const clase = pareja[0].clase;
    assert.ok(s.classes[clase], `la clase ${clase} debería estar activa`);
    assert.equal(s.classes[clase].nivel, 2);
});

test('un objeto con bonus de tipo suma al conteo (Chip Hada)', () => {
    const m = mundoSinergias();
    const lista = listaPokemon(m);
    const hada = lista.find(p => (p.tipos || []).includes('Hada'));
    assert.ok(hada, 'debería haber algún Pokémon de tipo Hada');

    // Sin objeto: 1 Hada no activa la sinergia
    m.tablero = [unidad(hada)];
    let s = m.getSinergiasActivas();
    assert.equal(s.types['Hada'], undefined);

    // Con Chip Hada (+1 tipo Hada) sí llega al nivel 2
    m.tablero = [unidad(hada, ['Chip Hada'])];
    s = m.getSinergiasActivas();
    assert.ok(s.types['Hada'], 'Hada debería activarse con el chip');
    assert.equal(s.types['Hada'].nivel, 2);
});

test('Acero: dos unidades activan inmunidad y se limpia al perder la sinergia', () => {
    const m = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/sinergiasCombate.js'
    ], {
        fearAuraStacks: 0,
        enemyFearAuraStacks: 0,
        enemyBoard: [],
        baulObjetos: [],
        addConsoleMessage: function () { },
        debugLog: function () { },
        actualizarBadgeBaul: function () { }
    });
    const lista = listaPokemon(m);
    const lucario = lista.find(p => p.nombre === 'Lucario');   // Lucha/Acero
    const tinkaton = lista.find(p => p.nombre === 'Tinkaton'); // Hada/Acero
    assert.ok(lucario && tinkaton, 'deberían existir Lucario y Tinkaton');

    function uni(p, objetos) {
        return {
            pokemon: p, objetos: objetos || [], nivel: 1,
            hp: 100, maxHp: 100,
            aplicarBonus: function () { },
            actualizarStats: function () { }
        };
    }

    const u1 = uni(lucario);
    const u2 = uni(tinkaton);
    m.tablero = [u1, u2];

    const s = m.getSinergiasActivas();
    assert.ok(s.types['Acero'], 'Acero debería estar activo');
    assert.equal(s.types['Acero'].nivel, 2);
    assert.equal(s.types['Acero'].bonus.inmuneImpedimentos, true);

    m.aplicarSinergias();
    assert.equal(u1.inmuneImpedimentos, true, 'Lucario debería ser inmune con Acero');
    assert.equal(u2.inmuneImpedimentos, true, 'Tinkaton debería ser inmune con Acero');

    // Al quedarse solo una unidad de Acero se pierde la sinergia y la inmunidad
    m.tablero = [u1];
    m.aplicarSinergias();
    assert.equal(u1.inmuneImpedimentos, false, 'sin sinergia Acero no debe quedar inmune');

    // La Capa Furtiva mantiene la inmunidad por objeto aunque no haya sinergia
    const u3 = uni(lista.find(p => p.nombre === 'Pikachu'), ['Capa Furtiva']);
    m.tablero = [u3];
    m.aplicarSinergias();
    assert.equal(u3.inmuneImpedimentos, true, 'Capa Furtiva debe dar inmunidad');
});

test('Dragón: +10% Vel. de Ataque a TODOS los aliados, no solo a los Dragón', () => {
    const m = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/sinergiasCombate.js'
    ], {
        fearAuraStacks: 0,
        enemyFearAuraStacks: 0,
        enemyBoard: [],
        baulObjetos: [],
        addConsoleMessage: function () { },
        debugLog: function () { },
        actualizarBadgeBaul: function () { }
    });
    const lista = listaPokemon(m);
    const dragonite = lista.find(p => p.nombre === 'Dragonite');
    const miraidon = lista.find(p => p.nombre === 'Miraidon');
    const pikachu = lista.find(p => p.nombre === 'Pikachu');
    assert.ok(dragonite && miraidon && pikachu);

    function uni(p) {
        return {
            pokemon: p, objetos: [], nivel: 1,
            hp: 100, maxHp: 100, bonusAttackSpeed: 1,
            aplicarBonus: function (b) {
                if (b && b.attackSpeedPercent) this.bonusAttackSpeed *= (1 + b.attackSpeedPercent);
            },
            actualizarStats: function () { }
        };
    }

    const u1 = uni(dragonite);
    const u2 = uni(miraidon);
    const u3 = uni(pikachu); // no es Dragón
    m.tablero = [u1, u2, u3];

    const s = m.getSinergiasActivas();
    assert.ok(s.types['Dragón'], 'Dragón debería estar activo');
    assert.equal(s.types['Dragón'].nivel, 2);

    m.aplicarSinergias();
    assert.ok(Math.abs(u1.bonusAttackSpeed - 1.10) < 1e-9, 'Dragonite debe tener +10%');
    assert.ok(Math.abs(u2.bonusAttackSpeed - 1.10) < 1e-9, 'Miraidon debe tener +10%');
    assert.ok(Math.abs(u3.bonusAttackSpeed - 1.10) < 1e-9, 'Pikachu (no Dragón) también debe tener +10%');

    // Al perder la sinergia (solo queda 1 Dragón) el bonus desaparece
    m.tablero = [u1, u3];
    m.aplicarSinergias();
    assert.ok(Math.abs(u1.bonusAttackSpeed - 1) < 1e-9);
    assert.ok(Math.abs(u3.bonusAttackSpeed - 1) < 1e-9);
});
