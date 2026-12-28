// ============================================================
// TESTS · MODO CREATIVO: LABORATORIO (terrenos, estrellas/evolución,
// objetos de configuración y guardado/carga de composiciones)
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo } = require('./helpers');

function mundoCreativo(extra) {
    const objetos = {};
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/objetos.js',
        'js/classes/Unidad.js',
        'js/systems/objetos.js',
        'js/creative/creativePanel.js'
    ], Object.assign({
        modoCreativo: true,
        nivelJugador: 5,
        enemyLevel: 5,
        combatiendo: false,
        tablero: [null, null, null, null, null, null],
        banquillo: [null, null, null, null, null, null],
        enemyBoard: [null, null, null, null, null, null],
        enemyBanquillo: [null, null, null, null, null, null],
        baulObjetos: [],
        enemyBaulObjetos: [],
        maxUnidadesTablero: () => 6,
        maxEnemyUnits: () => 6,
        verificarTodasLasFusiones: () => false,
        enemyVerificarTodasLasFusiones: () => false,
        aplicarSinergias() { },
        aplicarSinergiasEnemigo() { },
        actualizarInfoJugador() { },
        actualizarInfoEnemigo() { },
        addConsoleMessage() { },
        renderizar() { },
        getMovimientosPokemon: () => ([
            { nombre: 'Mov Principal', tipo: 'Normal' },
            { nombre: 'Mov Secundario', tipo: 'Normal' }
        ])
    }, extra || {}));
}

test('laboratorio: el selector de terrenos incluye creativo, mapas y extras sin duplicados', () => {
    const m = mundoCreativo({
        Logros: {
            MAPAS: [
                { id: 'auto', nombre: 'Automático', archivo: 'terreno.webp', auto: true },
                { id: 'fuego', nombre: 'Volcán', icono: '🌋', archivo: 'terreno-fuego.webp' },
                { id: 'pradera', nombre: 'Pradera', icono: '🌿', archivo: 'terreno.webp' }
            ]
        }
    });
    const lista = m.creativeListaTerrenos();
    assert.equal(lista[0].archivo, 'terreno-creativo.webp');
    const archivos = lista.map(t => t.archivo);
    assert.equal(new Set(archivos).size, archivos.length, 'sin terrenos duplicados');
    assert.ok(archivos.includes('terreno-fuego.webp'), 'incluye los mapas de Logros');
    assert.ok(archivos.includes('terreno.webp'), 'incluye la pradera');
    assert.ok(archivos.includes('terreno2.webp'), 'incluye los terrenos extra');
    assert.ok(archivos.includes('terreno-final.webp'));
    assert.ok(!lista.some(t => t.auto), 'no añade el mapa automático');
});

test('laboratorio: resolver estrellas evoluciona la cadena (Charmander 1★/2★/3★)', () => {
    const m = mundoCreativo();
    const base = m.creativeBuscarData('Charmander');
    assert.equal(m.creativeResolverPokemonEstrellas(base, 1).nombre, 'Charmander');
    assert.equal(m.creativeResolverPokemonEstrellas(base, 2).nombre, 'Charmeleon');
    assert.equal(m.creativeResolverPokemonEstrellas(base, 3).nombre, 'Charizard');
});

test('laboratorio: añadir con opciones (2★, movimiento secundario, objeto, banquillo)', () => {
    const m = mundoCreativo();
    m.creativeAñadirPokemon('Charmander', 'jugador', {
        estrellas: 2,
        movimiento: 'secundario',
        objetos: ['Restos', '', ''],
        ubicacion: 'banquillo'
    });
    const u = m.banquillo.find(Boolean);
    assert.ok(u, 'la unidad va al banquillo');
    assert.equal(u.pokemon.nombre, 'Charmeleon');
    assert.equal(u.nivel, 2);
    assert.equal(u.movimientoActivo, 'secundario');
    assert.equal(u.movSecundarioDesbloqueado, true);
    assert.deepEqual([...u.objetos], ['Restos']);
    assert.equal(m.tablero.filter(Boolean).length, 0);
});

test('laboratorio: añadir 3★ de forma base evoluciona y respeta el lado enemigo', () => {
    const m = mundoCreativo();
    m.creativeAñadirPokemon('Charmander', 'enemigo', { estrellas: 3, ubicacion: 'tablero' });
    const u = m.enemyBoard.find(Boolean);
    assert.ok(u);
    assert.equal(u.pokemon.nombre, 'Charizard');
    assert.equal(u.nivel, 3);
    assert.equal(u.equipo, 'enemy');
});

test('laboratorio: objetos de configuración (normales sin piedras/disco; disco aparte)', () => {
    const m = mundoCreativo();
    const disco = m._creativeObjetosPorTipo('disco');
    assert.deepEqual(disco, ['Disco Definitivo']);
    const normales = m._creativeObjetosPorTipo('normal');
    assert.ok(normales.includes('Restos'));
    assert.ok(!normales.includes('Disco Definitivo'));
    assert.ok(!normales.includes('Piedra Fuego'));
    assert.ok(!normales.includes('Piedra Agua'));
    assert.ok(!normales.includes('Piedra Trueno'));
});

test('laboratorio: guardar y cargar composición restaura equipos, estrellas y objetos', () => {
    const almacen = {};
    const m = mundoCreativo({
        localStorage: {
            getItem: k => (k in almacen ? almacen[k] : null),
            setItem: (k, v) => { almacen[k] = String(v); },
            removeItem: k => { delete almacen[k]; },
            clear: () => { for (const k of Object.keys(almacen)) delete almacen[k]; }
        },
        prompt: () => 'Mi compo'
    });
    m.creativeAñadirPokemon('Charmander', 'jugador', { estrellas: 2, objetos: ['Restos', '', ''], ubicacion: 'tablero' });
    m.creativeAñadirPokemon('Squirtle', 'enemigo', { estrellas: 1, ubicacion: 'banquillo' });
    // Guardar con un terreno manual
    m._terrenoForzadoCreativo = 'terreno-fuego.webp';
    m.creativeGuardarComposicionActual();

    // Limpiar todo y cargar
    m.tablero.fill(null);
    m.banquillo.fill(null);
    m.enemyBoard.fill(null);
    m.enemyBanquillo.fill(null);
    m._terrenoForzadoCreativo = null;
    m.creativeCargarComposicion('Mi compo');

    const tu = m.tablero.find(Boolean);
    assert.ok(tu, 'se restaura la unidad del jugador');
    assert.equal(tu.nivel, 2);
    assert.equal(m.enemyBanquillo.filter(Boolean).length, 1, 'se restaura el banquillo enemigo');
    assert.equal(m.enemyBanquillo.find(Boolean).pokemon.nombre, 'Squirtle');
    assert.equal(m.enemyBanquillo.find(Boolean).equipo, 'enemy');
});
