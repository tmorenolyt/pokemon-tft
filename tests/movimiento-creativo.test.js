// ============================================================
// TESTS DEL CAMBIO DE MOVIMIENTO EN MODO CREATIVO
// - En creativo: se puede alternar movimiento principal/secundario
//   cuando se quiera, para el equipo propio y el rival, sin límite por
//   ronda, sin exigir 2★ y también durante el combate sandbox (se
//   sincroniza el clon de combate).
// - Fuera de creativo se mantienen las reglas originales: solo equipo
//   propio, máximo un cambio por ronda, requiere 2★, nada en combate y
//   Squirtle nunca usa secundario.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { mundo } = require('./helpers');

function mundoMovimiento(extra) {
    const contador = { renders: 0, mensajes: [] };
    const ctx = mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/monstruosPvE.js',
        'js/data/movimientosPokemon.js',
        'js/data/movimientosSecundarios.js',
        'js/systems/tienda.js',
        'js/main/carta.js'
    ], Object.assign({
        tablero: [null, null, null],
        banquillo: [null, null],
        enemyBoard: [null, null, null],
        enemyBanquillo: [null, null],
        fase: 3,
        ronda: 3,
        nivelJugador: 3,
        combatiendo: false,
        modoCreativo: false,
        cambioMovimientoUsadoEstaRonda: false,
        cartaUnidadActual: null,
        cartaTipoUbicacion: null,
        cartaIndiceUbicacion: null,
        cartaHabilidadVista: null,
        ventanaMovsAbierta: false,
        renderizar() { contador.renders++; },
        playButtonSound() { },
        addConsoleMessage(msg) { contador.mensajes.push(msg); },
        getCopiasDisponibles: () => 99,
        tirarDadoShiny: () => false
    }, extra || {}));
    ctx._contador = contador;
    return ctx;
}

function unidad(m, nombre, nivel = 1, extra) {
    return Object.assign({
        pokemon: { nombre, id: nombre === 'Squirtle' ? 7 : 1, coste: 1 },
        nivel,
        movSecundarioDesbloqueado: false,
        movimientoActivo: 'principal'
    }, extra || {});
}

test('modo normal: 1★ no puede usar el secundario y 2★ solo cambia una vez por ronda', () => {
    const m = mundoMovimiento();
    const u = unidad(m, 'Bulbasaur', 1);
    assert.equal(m.cambiarMovimientoActivo(u, 'secundario'), false);
    assert.equal(u.movimientoActivo, 'principal');

    u.nivel = 2;
    assert.equal(m.cambiarMovimientoActivo(u, 'secundario'), true);
    assert.equal(u.movimientoActivo, 'secundario');
    assert.equal(m.cambioMovimientoUsadoEstaRonda, true);

    // Mismo Pokémon u otro: ya se gastó el cambio de la ronda.
    const otra = unidad(m, 'Pikachu', 2);
    assert.equal(m.cambiarMovimientoActivo(otra, 'secundario'), false);
    assert.equal(otra.movimientoActivo, 'principal');
});

test('modo normal: Squirtle no tiene secundario', () => {
    const m = mundoMovimiento();
    const sq = unidad(m, 'Squirtle', 2, { movSecundarioDesbloqueado: true });
    assert.equal(m.cambiarMovimientoActivo(sq, 'secundario'), false);
    assert.equal(sq.movimientoActivo, 'principal');
});

test('creativo: 1★ puede alternar libremente, sin límite por ronda', () => {
    const m = mundoMovimiento({ modoCreativo: true });
    const u = unidad(m, 'Bulbasaur', 1);

    assert.equal(m.cambiarMovimientoActivo(u, 'secundario'), true);
    assert.equal(u.movimientoActivo, 'secundario');
    assert.equal(u.movSecundarioDesbloqueado, true, 'creativo desbloquea el secundario');
    assert.equal(m.cambioMovimientoUsadoEstaRonda, false, 'creativo no consume el cambio por ronda');

    assert.equal(m.cambiarMovimientoActivo(u, 'principal'), true);
    assert.equal(u.movimientoActivo, 'principal');
    assert.equal(m.cambiarMovimientoActivo(u, 'secundario'), true);
    assert.equal(u.movimientoActivo, 'secundario');

    // Otra unidad distinta en la misma ronda también puede cambiar.
    const otra = unidad(m, 'Pikachu', 1);
    assert.equal(m.cambiarMovimientoActivo(otra, 'secundario'), true);
    assert.equal(otra.movimientoActivo, 'secundario');
});

test('creativo: el secundario de Squirtle sigue sin existir', () => {
    const m = mundoMovimiento({ modoCreativo: true });
    const sq = unidad(m, 'Squirtle', 3, { movSecundarioDesbloqueado: true });
    assert.equal(m.cambiarMovimientoActivo(sq, 'secundario'), false);
});

test('creativo: también cambia unidades del rival', () => {
    const m = mundoMovimiento({ modoCreativo: true });
    const enemigo = unidad(m, 'Charmander', 1, { equipo: 'enemy' });
    m.enemyBoard[1] = enemigo;
    assert.equal(m.cambiarMovimientoActivo(enemigo, 'secundario'), true);
    assert.equal(enemigo.movimientoActivo, 'secundario');
});

test('creativo + combate: sincroniza el clon de combate (propio y rival)', () => {
    const m = mundoMovimiento({ modoCreativo: true, combatiendo: true });
    const propio = unidad(m, 'Bulbasaur', 1);
    const rival = unidad(m, 'Charmander', 1, { equipo: 'enemy' });
    m.tablero[1] = propio;
    m.enemyBoard[2] = rival;
    const clonPropio = { movimientoActivo: 'principal', movSecundarioDesbloqueado: false };
    const clonRival = { movimientoActivo: 'principal', movSecundarioDesbloqueado: false };
    m.jugadores = [clonPropio];
    m.jugadoresIndices = [1];
    m.rivales = [clonRival];
    m.rivalesIndices = [2];

    assert.equal(m.cambiarMovimientoActivo(propio, 'secundario'), true);
    assert.equal(clonPropio.movimientoActivo, 'secundario');
    assert.equal(clonPropio.movSecundarioDesbloqueado, true);

    assert.equal(m.cambiarMovimientoActivo(rival, 'secundario'), true);
    assert.equal(clonRival.movimientoActivo, 'secundario');
    assert.equal(clonRival.movSecundarioDesbloqueado, true);
});

test('ficha (elegirMovimientoMini): creativo permite rival y combate sin repintar el tablero', () => {
    const m = mundoMovimiento({ modoCreativo: true, combatiendo: true });
    const rival = unidad(m, 'Charmander', 1, { equipo: 'enemy' });
    m.enemyBoard[0] = rival;
    m.rivales = [{ movimientoActivo: 'principal', movSecundarioDesbloqueado: false }];
    m.rivalesIndices = [0];

    m.abrirCarta('enemigo', 0);
    m.elegirMovimientoMini('secundario');

    assert.equal(rival.movimientoActivo, 'secundario');
    assert.equal(m.rivales[0].movimientoActivo, 'secundario');
    assert.equal(m._contador.renders, 0, 'en combate no debe llamar a renderizar()');
});

test('ficha (elegirMovimientoMini): fuera de combate en creativo sí refresca el tablero', () => {
    const m = mundoMovimiento({ modoCreativo: true, combatiendo: false });
    const propio = unidad(m, 'Bulbasaur', 1);
    m.tablero[0] = propio;

    m.abrirCarta('tablero', 0);
    m.elegirMovimientoMini('secundario');

    assert.equal(propio.movimientoActivo, 'secundario');
    assert.equal(m._contador.renders, 1);
});

test('modo normal: la ficha bloquea el cambio en combate y en el rival', () => {
    const m = mundoMovimiento({ modoCreativo: false, combatiendo: false });
    const rival = unidad(m, 'Charmander', 3, { movSecundarioDesbloqueado: true, equipo: 'enemy' });
    m.enemyBoard[0] = rival;
    m.abrirCarta('enemigo', 0);
    m.elegirMovimientoMini('secundario');
    assert.equal(rival.movimientoActivo, 'principal');

    const propio = unidad(m, 'Bulbasaur', 3, { movSecundarioDesbloqueado: true });
    m.tablero[0] = propio;
    m.combatiendo = true;
    m.abrirCarta('tablero', 0);
    m.elegirMovimientoMini('secundario');
    assert.equal(propio.movimientoActivo, 'principal');
});

test('ficha (activarMovimientoDesdeCarta): creativo permite 1★ y rival; normal exige 2★', () => {
    const m = mundoMovimiento({ modoCreativo: true });
    const rival = unidad(m, 'Charmander', 1, { equipo: 'enemy' });
    m.enemyBoard[0] = rival;
    m.abrirCarta('enemigo', 0);
    m.activarMovimientoDesdeCarta('secundario');
    assert.equal(rival.movimientoActivo, 'secundario');

    m.modoCreativo = false;
    const propio = unidad(m, 'Bulbasaur', 1);
    m.tablero[0] = propio;
    m.abrirCarta('tablero', 0);
    m.activarMovimientoDesdeCarta('secundario');
    assert.equal(propio.movimientoActivo, 'principal');
});
