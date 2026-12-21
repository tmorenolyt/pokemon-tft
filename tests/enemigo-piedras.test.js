// ============================================================
// TESTS · PIEDRAS EVOLUTIVAS EN LA IA RIVAL
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoIA(extra) {
    const noop = () => { };
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/classes/Unidad.js',
        'js/data/objetos.js',
        'js/systems/objetos.js',
        'js/systems/enemigo/objetos.js'
    ], Object.assign({
        enemyLevel: 8,
        enemyCombatiendo: false,
        enemyBoard: [],
        enemyBanquillo: [],
        enemyBaulObjetos: [],
        enemyObjetosEnTienda: [],
        enemyEstrategia: null,
        addConsoleMessage: noop,
        renderizar: noop,
        aplicarSinergiasEnemigo: noop,
        rivalNombre: () => 'BLAINE',
        getObjetosRecomendados: () => [],
        enemyPokemonEncaja: () => false,
        _esPokemonClave: () => false,
        maxDiscosPorNivelEquipo: () => 1,
        contarDiscosEnUnidades: () => 0
    }, extra || {}));
}

function crear(m, nombre, nivel) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    return p ? new m.Unidad(p, nivel || 1) : null;
}

test('IA: cada estrategia elige su piedra evolutiva correspondiente', () => {
    const m = mundoIA();

    const fuego = { tipos: ['Fuego'], clases: ['Atacante'], prioridad: ['Flareon'] };
    assert.equal(m._piedraAptaParaEstrategia('Piedra Fuego', fuego), true);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Agua', fuego), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Trueno', fuego), false);

    const agua = { tipos: ['Agua'], clases: ['Auxiliar'], prioridad: ['Vaporeon'] };
    assert.equal(m._piedraAptaParaEstrategia('Piedra Fuego', agua), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Agua', agua), true);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Trueno', agua), false);

    const electrico = { tipos: ['Eléctrico'], clases: ['Ágil'], prioridad: ['Jolteon'] };
    assert.equal(m._piedraAptaParaEstrategia('Piedra Fuego', electrico), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Agua', electrico), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Trueno', electrico), true);

    const eevee = { tipos: ['Eevee'], clases: ['Auxiliar'], prioridad: ['Eevee'] };
    assert.equal(m._piedraAptaParaEstrategia('Piedra Fuego', eevee), true);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Agua', eevee), true);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Trueno', eevee), true);

    const lucha = { tipos: ['Lucha'], clases: ['Atacante'], prioridad: ['Machop'] };
    assert.equal(m._piedraAptaParaEstrategia('Piedra Fuego', lucha), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Agua', lucha), false);
    assert.equal(m._piedraAptaParaEstrategia('Piedra Trueno', lucha), false);
});

test('IA: el rival Fuego usa Piedra Fuego en su Eevee 2★ y la consume', () => {
    const m = mundoIA({ enemyEstrategia: { tipos: ['Fuego'], clases: ['Atacante'], prioridad: ['Flareon'] } });
    const eevee = crear(m, 'Eevee', 2);
    eevee.equipo = 'enemy';
    m.enemyBoard = [eevee];
    m.enemyBanquillo = [];
    m.enemyBaulObjetos = ['Piedra Fuego', 'Chaleco Asalto'];

    const equipado = m.enemyEquiparObjetos();
    assert.equal(equipado, true);
    assert.equal(eevee.pokemon.nombre, 'Flareon');
    assert.equal(eevee.nivel, 2);
    assert.equal(m.enemyBaulObjetos.includes('Piedra Fuego'), false, 'la piedra se consume');
    // El Chaleco sigue disponible (no hay hueco? Flareon tiene huecos → se equipa)
    assert.equal(eevee.objetos.includes('Chaleco Asalto'), true);
    assert.equal(m.enemyBaulObjetos.includes('Piedra Fuego'), false);
});

test('IA: no usa la piedra en Eevee 1★ y la conserva en el baúl', () => {
    const m = mundoIA({ enemyEstrategia: { tipos: ['Fuego'], clases: ['Atacante'], prioridad: ['Flareon'] } });
    const eevee = crear(m, 'Eevee', 1);
    eevee.equipo = 'enemy';
    m.enemyBoard = [eevee];
    m.enemyBanquillo = [];
    m.enemyBaulObjetos = ['Piedra Fuego'];

    m.enemyEquiparObjetos();
    assert.equal(eevee.pokemon.nombre, 'Eevee');
    assert.equal(m.enemyBaulObjetos.includes('Piedra Fuego'), true);
});

test('IA: _enemigoQuierePiedraEvolutiva exige Eevee 2★ y estrategia compatible', () => {
    const m = mundoIA({ enemyEstrategia: { tipos: ['Eléctrico'], clases: ['Ágil'], prioridad: ['Jolteon'] } });
    const eevee1 = crear(m, 'Eevee', 1);
    m.enemyBoard = [eevee1];
    m.enemyBanquillo = [];
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Trueno'), false);

    const eevee2 = crear(m, 'Eevee', 2);
    m.enemyBoard = [eevee2];
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Trueno'), true);
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Fuego'), false);
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Agua'), false);
});

test('IA: estrategia Eevee puro acepta cualquiera de las 3 piedras', () => {
    const m = mundoIA({ enemyEstrategia: { tipos: ['Eevee'], clases: ['Auxiliar'], prioridad: ['Eevee'] } });
    const eevee = crear(m, 'Eevee', 2);
    eevee.equipo = 'enemy';
    m.enemyBoard = [eevee];
    m.enemyBanquillo = [];
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Fuego'), true);
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Agua'), true);
    assert.equal(m._enemigoQuierePiedraEvolutiva('Piedra Trueno'), true);
    // Si hay varias, prefiere la que encaja por clase (Vaporeon Auxiliar)
    m.enemyBaulObjetos = ['Piedra Fuego', 'Piedra Agua'];
    const idx = m._elegirPiedraEvolutivaParaUnidad(m.enemyBaulObjetos, eevee, m.enemyEstrategia);
    assert.equal(m.enemyBaulObjetos[idx], 'Piedra Agua');
});
