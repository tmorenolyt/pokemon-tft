// ============================================================
// TESTS · MODO CREATIVO: CATÁLOGO SIN EVOLUCIONES Y FUSIÓN DEL RIVAL
// - El catálogo del panel creativo solo muestra formas base.
// - Al reunir 3 copias, el rival fusiona/evoluciona igual que el jugador
//   (también en rondas 1-2, donde el rival normal no fusiona).
// - En partida normal el rival sigue sin fusionar en ronda 2.
// - En creativo no se venden automáticamente copias base de una familia
//   que ya tiene un 3★.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoEnemigo(extra) {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/objetos.js',
        'js/classes/Unidad.js',
        'js/systems/objetos.js',
        'js/systems/enemigo/objetos.js',
        'js/systems/enemigo/evaluacion.js',
        'js/systems/enemigo/compras.js'
    ], Object.assign({
        enemyLevel: 8,
        enemyCombatiendo: false,
        enemyBoard: [null, null, null, null, null, null],
        enemyBanquillo: [null, null, null, null, null, null],
        enemyBaulObjetos: [],
        enemyObjetosEnTienda: [],
        enemyEstrategia: null,
        enemyGold: 0,
        fase: 1,
        ronda: 1,
        modoCreativo: false,
        enRondaPvE: false,
        addConsoleMessage() { },
        renderizar() { },
        aplicarSinergiasEnemigo() { },
        rivalNombre: () => 'RIVAL',
        devolverAlPool() { },
        consumirDelPool: () => true,
        getCopiasDisponibles: () => 99,
        getObjetosRecomendados: () => [],
        enemyPokemonEncaja: () => false,
        _esPokemonClave: () => false,
        maxDiscosPorNivelEquipo: () => 1,
        contarDiscosEnUnidades: () => 0
    }, extra || {}));
}

function crear(m, nombre, nivel) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    assert.ok(p, `debe existir ${nombre}`);
    return new m.Unidad(p, nivel || 1);
}

test('rival en creativo: 3 copias de Charmander → Charmeleon 2★ (también en ronda 1)', () => {
    const m = mundoEnemigo({ modoCreativo: true, fase: 1 });
    const a = crear(m, 'Charmander', 1);
    const b = crear(m, 'Charmander', 1);
    const c = crear(m, 'Charmander', 1);
    a.equipo = b.equipo = c.equipo = 'enemy';
    m.enemyBoard[0] = a;
    m.enemyBoard[2] = b;
    m.enemyBanquillo[1] = c;

    assert.equal(m.enemyVerificarTodasLasFusiones(), true);

    const enTablero = m.enemyBoard.filter(Boolean);
    const enBanco = m.enemyBanquillo.filter(Boolean);
    assert.equal(enTablero.length, 1, 'solo queda la evolución');
    assert.equal(enBanco.length, 0, 'se consumen las 3 copias');
    assert.equal(enTablero[0].pokemon.nombre, 'Charmeleon');
    assert.equal(enTablero[0].nivel, 2);
    assert.equal(enTablero[0].equipo, 'enemy');
    assert.equal(m.enemyBoard[2], null, 'la segunda casilla queda libre');
});

test('rival en creativo: 3 copias de una especie sin evolución → 2★, y luego 3×2★ → 3★', () => {
    const m = mundoEnemigo({ modoCreativo: true, fase: 1 });
    for (let i = 0; i < 3; i++) m.enemyBoard[i] = crear(m, 'Pikachu', 1);
    assert.equal(m.enemyVerificarTodasLasFusiones(), true);
    assert.equal(m.enemyBoard[0].pokemon.nombre, 'Pikachu');
    assert.equal(m.enemyBoard[0].nivel, 2);
    assert.equal(m.enemyBoard.filter(Boolean).length, 1);

    // 3 copias de 2★ → 3★
    const m2 = mundoEnemigo({ modoCreativo: true, fase: 1 });
    for (let i = 0; i < 3; i++) m2.enemyBoard[i] = crear(m2, 'Pikachu', 2);
    assert.equal(m2.enemyVerificarTodasLasFusiones(), true);
    assert.equal(m2.enemyBoard[0].nivel, 3);
    assert.equal(m2.enemyBoard.filter(Boolean).length, 1);
});

test('rival en partida normal: en ronda 2 sigue sin fusionar', () => {
    const m = mundoEnemigo({ modoCreativo: false, fase: 2 });
    for (let i = 0; i < 3; i++) m.enemyBoard[i] = crear(m, 'Charmander', 1);
    assert.equal(m.enemyVerificarTodasLasFusiones(), false);
    assert.equal(m.enemyBoard.filter(Boolean).length, 3);
});

test('rival en creativo: una copia base suelta con un 3★ de la familia no se vende sola', () => {
    const m = mundoEnemigo({ modoCreativo: true, fase: 1 });
    const charizard = crear(m, 'Charizard', 3);
    charizard.equipo = 'enemy';
    m.enemyBoard[0] = charizard;
    const charmander = crear(m, 'Charmander', 1);
    charmander.equipo = 'enemy';
    m.enemyBoard[1] = charmander;

    m.enemyVerificarTodasLasFusiones();
    assert.ok(m.enemyBoard[1], 'la copia base sigue ahí en creativo');
    assert.equal(m.enemyBoard[1].pokemon.nombre, 'Charmander');
});

test('panel creativo: el catálogo no muestra evoluciones (solo formas base)', () => {
    const m = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/objetos.js',
        'js/classes/Unidad.js',
        'js/creative/creativePanel.js'
    ], {
        modoCreativo: true,
        nivelJugador: 5,
        enemyLevel: 5,
        tablero: [], banquillo: [], enemyBoard: [], enemyBanquillo: [],
        enemyBaulObjetos: [], baulObjetos: [],
        maxUnidadesTablero: () => 6,
        maxEnemyUnits: () => 6,
        getSpriteUrl: () => 'sprite.png',
        getSpriteScale: () => 1,
        getSpriteOffsetX: () => '0px',
        getIconoTipo: () => 'icono',
        getIconoClase: () => 'icono',
        addConsoleMessage() { },
        renderizar() { },
        aplicarSinergias() { },
        aplicarSinergiasEnemigo() { }
    });

    const html = m.construirCatalogoPokemon('jugador');
    assert.ok(html.includes('data-nombre="Charmander"'), 'debe estar Charmander (forma base)');
    assert.ok(!html.includes('data-nombre="Charmeleon"'), 'no debe estar Charmeleon');
    assert.ok(!html.includes('data-nombre="Charizard"'), 'no debe estar Charizard');
    assert.ok(!html.includes('data-nombre="Ivysaur"'), 'no debe estar Ivysaur');
});

test('panel creativo: al añadir invoca la fusión del jugador y del rival', () => {
    const llamadas = { jugador: 0, enemigo: 0, sinergias: 0, sinergiasEnemigo: 0 };
    const m = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/objetos.js',
        'js/classes/Unidad.js',
        'js/creative/creativePanel.js'
    ], {
        modoCreativo: true,
        nivelJugador: 5,
        enemyLevel: 5,
        combatiendo: false,
        tablero: [null, null, null],
        banquillo: [null, null],
        enemyBoard: [null, null, null],
        enemyBanquillo: [null, null],
        enemyBaulObjetos: [], baulObjetos: [],
        maxUnidadesTablero: () => 6,
        maxEnemyUnits: () => 6,
        verificarTodasLasFusiones: () => { llamadas.jugador++; return false; },
        enemyVerificarTodasLasFusiones: () => { llamadas.enemigo++; return false; },
        aplicarSinergias: () => { llamadas.sinergias++; },
        aplicarSinergiasEnemigo: () => { llamadas.sinergiasEnemigo++; },
        addConsoleMessage() { },
        renderizar() { }
    });

    m.creativeAñadirPokemon('Charmander', 'jugador');
    m.creativeAñadirPokemon('Charmander', 'enemigo');

    assert.equal(llamadas.jugador, 1);
    assert.equal(llamadas.enemigo, 1);
    assert.equal(m.tablero.filter(Boolean).length, 1);
    assert.equal(m.enemyBoard.filter(Boolean).length, 1);
    assert.equal(m.enemyBoard.find(Boolean).equipo, 'enemy');
});
