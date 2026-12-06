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
