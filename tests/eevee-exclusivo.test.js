// ============================================================
// TESTS · LÍNEA EEVEE / JOLTEON / VAPOREON / FLAREON
// Reglas:
//  - Eevee puede convivir con UNA evolución con piedra (Jolteon, Vaporeon
//    o Flareon) como material de fusión.
//  - Nunca puede haber dos evoluciones distintas en el mismo equipo.
//  - Fusión 3★: 3 unidades 2★ de la línea con al menos una evolución →
//    esa evolución 3★ (1 evolución 2★ + 2 Eevee 2★ = 6 Eevee 1★).
//  - Sin evolución: 3× Eevee 2★ → Eevee 3★ (fusión normal).
//  - Eevee + evoluciones cuentan como 1 punto de sinergia Eevee.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo, listaPokemon } = require('./helpers');

function mundoTienda(extra) {
    return mundo(['js/config.js', 'js/data/pokemon.js', 'js/systems/tienda.js'], Object.assign({
        nivelJugador: 8, enemyLevel: 8,
        tablero: [], banquillo: [], enemyBoard: [], enemyBanquillo: [],
        baulObjetos: [], objetosEnTienda: [], tienda: [], enemyTienda: [],
        getCopiasDisponibles: () => 99,
        pokemonBloqueadoPor3Estrellas: () => false,
        addConsoleMessage() { }
    }, extra || {}));
}

function mundoObjetos() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/classes/Unidad.js',
        'js/data/objetos.js',
        'js/systems/objetos.js',
        'js/systems/enemigo/objetos.js'
    ], {
        nivelJugador: 8,
        enemyLevel: 8,
        tablero: [],
        banquillo: [],
        enemyBoard: [],
        enemyBanquillo: [],
        addConsoleMessage() { }
    });
}

function mundoFusion(extra) {
    const noop = () => { };
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/classes/Unidad.js',
        'js/data/objetos.js',
        'js/systems/objetos.js',
        'js/systems/fusiones.js'
    ], Object.assign({
        oro: 10,
        nivelJugador: 8,
        enemyLevel: 8,
        enemyBoard: [],
        enemyBanquillo: [],
        baulObjetos: [],
        objetosEnTienda: [],
        addConsoleMessage: noop,
        devolverAlPool: noop,
        renderizar: noop,
        playSound: noop,
        playFusionSound: noop,
        playPokemonCry: noop,
        playSonidoEvolucion: noop,
        actualizarCartaSinergia: noop,
        animarEvolucionPokemon: noop,
        cerrarTienda: noop,
        maxUnidadesTablero: () => 9,
        mostrarAnimacionSubidaEstrella: noop,
        mostrarFlash3EstrellasJugador: noop
    }, extra || {}));
}

function crear(m, nombre, nivel) {
    const p = listaPokemon(m).find(x => x.nombre === nombre);
    assert.ok(p, 'falta ' + nombre);
    return new m.Unidad(p, nivel || 1);
}

function tableroVacio() {
    return [null, null, null, null, null, null, null, null];
}

// ------------------------------------------------------------
// Helper central
// ------------------------------------------------------------
test('línea Eevee: Eevee convive con una evolución; nunca dos evoluciones distintas', () => {
    const m = mundoTienda();
    const u = (n) => ({ pokemon: { nombre: n } });

    // Eevee con sus evoluciones: permitido (material de fusión)
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Eevee', [u('Flareon')]), true);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Eevee', [u('Jolteon'), u('Eevee')]), true);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Flareon', [u('Eevee')]), true);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Jolteon', [u('Jolteon'), u('Eevee')]), true);

    // Dos evoluciones distintas: prohibido
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Jolteon', [u('Vaporeon')]), false);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Flareon', [u('Jolteon')]), false);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Vaporeon', [u('Flareon'), u('Eevee')]), false);

    // Misma evolución repetida: permitido
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Flareon', [u('Flareon'), u('Eevee')]), true);

    // Fuera del grupo: siempre permitido
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Pikachu', [u('Flareon'), u('Eevee')]), true);

    // ignorarUnidad: al evolucionar el propio Eevee no se cuenta a sí mismo
    const f1 = u('Flareon');
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Vaporeon', [f1], f1), true);
    assert.equal(m.puedeAnadirAlEquipoGrupoEevee('Vaporeon', [f1, u('Flareon')], f1), false);
});

test('seleccionarFusionLineaEevee: elige la evolución primero y nunca mezcla evoluciones', () => {
    const m = mundoTienda();
    const it = (nombre, nivel) => ({ nombre, nivel: nivel || 2 });

    // 1 evolución + 2 Eevee → evolución primero
    let sel = m.seleccionarFusionLineaEevee([it('Eevee'), it('Jolteon'), it('Eevee')]);
    assert.equal(sel.length, 3);
    assert.equal(sel[0].nombre, 'Jolteon');
    assert.equal(sel.filter(x => x.nombre === 'Eevee').length, 2);

    // 3 Eevee → fusión normal de Eevee
    sel = m.seleccionarFusionLineaEevee([it('Eevee'), it('Eevee'), it('Eevee')]);
    assert.ok(sel && sel.every(x => x.nombre === 'Eevee'));

    // 2 Jolteon + 1 Eevee → Jolteon 3★
    sel = m.seleccionarFusionLineaEevee([it('Eevee'), it('Jolteon'), it('Jolteon')]);
    assert.equal(sel.filter(x => x.nombre === 'Jolteon').length, 2);
    assert.equal(sel.filter(x => x.nombre === 'Eevee').length, 1);

    // Dos evoluciones distintas → no fusiona
    assert.equal(m.seleccionarFusionLineaEevee([it('Jolteon'), it('Vaporeon'), it('Eevee')]), null);

    // Menos de 3 unidades → no fusiona
    assert.equal(m.seleccionarFusionLineaEevee([it('Jolteon'), it('Eevee')]), null);
});

// ------------------------------------------------------------
// Tienda
// ------------------------------------------------------------
test('tienda: Eevee sigue saliendo aunque tengas una evolución; nunca salen evoluciones con piedra', () => {
    const m = mundoTienda();
    m.tablero = [{ pokemon: { nombre: 'Flareon' } }];
    let eevees = 0;
    for (let i = 0; i < 1500; i++) {
        const p = m.getRandomPokemonPorNivel();
        if (p.nombre === 'Eevee') eevees++;
        assert.ok(!['Jolteon', 'Vaporeon', 'Flareon'].includes(p.nombre), 'las evoluciones no se venden en tienda');
    }
    assert.ok(eevees > 0, 'Eevee debe seguir disponible para completar el 3★');

    m.tablero = [{ pokemon: { nombre: 'Jolteon' } }];
    let eeveesEnemigo = 0;
    for (let i = 0; i < 1500; i++) {
        const p = m.getRandomPokemonPorNivelEnemigo();
        if (p.nombre === 'Eevee') eeveesEnemigo++;
        assert.ok(!['Jolteon', 'Vaporeon', 'Flareon'].includes(p.nombre));
    }
    assert.ok(eeveesEnemigo > 0);
});

// ------------------------------------------------------------
// Piedras evolutivas
// ------------------------------------------------------------
test('piedra evolutiva: permite Eevee + evolución de la misma especie y bloquea otra distinta', () => {
    const m = mundoObjetos();

    // Único Eevee → permitido
    const solo = crear(m, 'Eevee', 2);
    m.tablero = [solo];
    m.banquillo = [];
    assert.equal(m.puedeUsarPiedraEvolutiva(solo, 'Piedra Fuego'), true);
    assert.equal(m.aplicarObjeto(solo, 'Piedra Fuego'), true);
    assert.equal(solo.pokemon.nombre, 'Flareon');

    // Eevee + otro Eevee → permitido (la sinergia cuenta como 1)
    const e1 = crear(m, 'Eevee', 2);
    const e2 = crear(m, 'Eevee', 1);
    m.tablero = [e1];
    m.banquillo = [e2];
    assert.equal(m.puedeUsarPiedraEvolutiva(e1, 'Piedra Agua'), true);
    assert.equal(m.aplicarObjeto(e1, 'Piedra Agua'), true);
    assert.equal(e1.pokemon.nombre, 'Vaporeon');

    // Eevee + Flareon → Piedra Fuego permitida, Piedra Agua bloqueada
    const e3 = crear(m, 'Eevee', 2);
    const flareon = crear(m, 'Flareon', 2);
    m.tablero = [e3];
    m.banquillo = [flareon];
    assert.equal(m.puedeUsarPiedraEvolutiva(e3, 'Piedra Fuego'), true);
    assert.equal(m.puedeUsarPiedraEvolutiva(e3, 'Piedra Agua'), false);
    assert.equal(m.aplicarObjeto(e3, 'Piedra Agua'), false);
    assert.equal(e3.pokemon.nombre, 'Eevee');
    assert.equal(m.aplicarObjeto(e3, 'Piedra Fuego'), true);
    assert.equal(e3.pokemon.nombre, 'Flareon');
});

test('IA: elige la piedra que coincide con la evolución que ya tiene y permite evolucionar con Eevee presente', () => {
    const m = mundoObjetos();

    const e1 = crear(m, 'Eevee', 2);
    m.enemyBoard = [e1];
    m.enemyBanquillo = [];
    assert.equal(m._unidadEeveeEvoluible(e1), true);

    // Con otro Eevee el Eevee es evolucionable (para luego fusionar a 3★)
    const e2 = crear(m, 'Eevee', 1);
    m.enemyBoard = [e1, e2];
    assert.equal(m._unidadEeveeEvoluible(e1), true);

    // Con Flareon en el equipo solo sirve la Piedra Fuego
    const e3 = crear(m, 'Eevee', 2);
    m.enemyBoard = [e3, crear(m, 'Flareon', 2)];
    const idx = m._elegirPiedraEvolutivaParaUnidad(['Piedra Agua', 'Piedra Trueno', 'Piedra Fuego'], e3, { tipos: ['Eevee'], clases: [] });
    assert.equal(idx, 2, 'debe elegir Piedra Fuego');

    // Sin evolución presente acepta cualquiera
    m.enemyBoard = [e3];
    const idx2 = m._elegirPiedraEvolutivaParaUnidad(['Piedra Agua', 'Piedra Trueno'], e3, { tipos: ['Eevee'], clases: [] });
    assert.ok(idx2 === 0 || idx2 === 1);
});

// ------------------------------------------------------------
// Fusión 3★ de la línea Eevee
// ------------------------------------------------------------
test('fusión 3★: Jolteon 2★ + 2× Eevee 2★ → Jolteon 3★', () => {
    const m = mundoFusion();
    m.tablero = [crear(m, 'Jolteon', 2), crear(m, 'Eevee', 2), null, null];
    m.banquillo = [crear(m, 'Eevee', 2), null, null, null];

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Jolteon');
    assert.equal(unidades[0].nivel, 3);
});

test('fusión 3★: Jolteon 2★ + 6 Eevee 1★ → Jolteon 3★ (el caso del jugador)', () => {
    const m = mundoFusion();
    m.tablero = [crear(m, 'Jolteon', 2), null, null, null, null];
    m.banquillo = [
        crear(m, 'Eevee', 1), crear(m, 'Eevee', 1), crear(m, 'Eevee', 1),
        crear(m, 'Eevee', 1), crear(m, 'Eevee', 1), crear(m, 'Eevee', 1),
        null, null
    ];

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Jolteon');
    assert.equal(unidades[0].nivel, 3);
});

test('fusión 3★: 3× Eevee 2★ sin evolución → Eevee 3★ (se conserva la fusión normal)', () => {
    const m = mundoFusion();
    m.tablero = [crear(m, 'Eevee', 2), crear(m, 'Eevee', 2), crear(m, 'Eevee', 2), null];
    m.banquillo = tableroVacio();

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Eevee');
    assert.equal(unidades[0].nivel, 3);
});

test('fusión 3★: 2× Jolteon 2★ + 1× Eevee 2★ → Jolteon 3★ y respeta la ocupación', () => {
    const m = mundoFusion();
    m.tablero = [crear(m, 'Jolteon', 2), crear(m, 'Jolteon', 2), null, null];
    m.banquillo = [crear(m, 'Eevee', 2), null, null, null];

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Jolteon');
    assert.equal(unidades[0].nivel, 3);
});

test('fusión 3★: no mezcla dos evoluciones distintas ni unidades que no son de la línea', () => {
    const m = mundoFusion();
    m.tablero = [crear(m, 'Jolteon', 2), crear(m, 'Vaporeon', 2), crear(m, 'Eevee', 2), null];
    m.banquillo = tableroVacio();
    m.verificarTodasLasFusiones();
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 3);
    assert.ok(!unidades.some(u => u.nivel === 3));

    const m2 = mundoFusion();
    m2.tablero = [crear(m2, 'Jolteon', 2), crear(m2, 'Eevee', 2), crear(m2, 'Pikachu', 2), null];
    m2.banquillo = tableroVacio();
    m2.verificarTodasLasFusiones();
    assert.equal([...m2.tablero, ...m2.banquillo].filter(Boolean).length, 3);
});

test('fusión 3★: conserva los objetos equipados de las unidades de la línea', () => {
    const m = mundoFusion();
    const jolteon = crear(m, 'Jolteon', 2);
    jolteon.objetos = ['Chaleco Asalto'];
    m.tablero = [jolteon, crear(m, 'Eevee', 2), null, null];
    m.banquillo = [crear(m, 'Eevee', 2), null, null, null];

    assert.equal(m.verificarTodasLasFusiones(), true);
    const unidades = [...m.tablero, ...m.banquillo].filter(Boolean);
    assert.equal(unidades.length, 1);
    assert.equal(unidades[0].pokemon.nombre, 'Jolteon');
    assert.equal(unidades[0].nivel, 3);
    assert.ok(unidades[0].objetos.includes('Chaleco Asalto'));
});
