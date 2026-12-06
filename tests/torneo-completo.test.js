// ============================================================
// TEST · TORNEO COMPLETO
// Simula un torneo de 8 (jugador + 7 IA) ronda a ronda usando
// las funciones reales de torneo.js hasta que quede un campeón.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { mundo } = require('./helpers');

function rivalesInfo() {
    const arr = [];
    for (let i = 1; i <= 8; i++) {
        arr.push({
            nombre: 'Rival ' + i,
            avatar: 'rojo',
            estrategia: { tipos: ['Fuego'], clases: ['Atacante'], prioridad: [] },
            frases: {}
        });
    }
    return arr;
}

function mundoTorneoCompleto() {
    return mundo([
        'js/config.js',
        'js/data/pokemon.js',
        'js/data/sinergias.js',
        'js/data/objetos.js',
        'js/systems/torneo.js'
    ], {
        RIVALES_INFO: rivalesInfo(),
        fase: 2,
        nivelJugador: 8,
        vidaJugador: 50,
        tablero: [], banquillo: [], enemyBoard: [], enemyBanquillo: [],
        oro: 10, racha: 0, victorias: 0,
        nombreJugador: 'Tú',
        _modoOnline: false,
        addConsoleMessage() { },
        mostrarVictoriaJuego() { }
    });
}

function fijarRandom(m, valor) {
    vm.runInContext(`Math.random = function () { return ${valor}; };`, m);
}

test('torneo completo: el jugador gana todas las rondas y se corona', () => {
    const m = mundoTorneoCompleto();
    fijarRandom(m, 0.5);
    m.inicializarTorneo();

    const rivales = m.torneoRivales;
    assert.equal(rivales.length, 7);

    const vivosPorRonda = [m.obtenerRivalesVivos().length];
    let rondas = 0;
    const MAX_RONDAS = 40;

    // El jugador gana siempre: su rival de turno recibe daño real.
    while (!m.comprobarFinTorneo() && rondas < MAX_RONDAS) {
        rondas++;
        m.fase = 1 + rondas;

        const vivos = m.obtenerRivalesVivos();
        assert.ok(vivos.length > 0, 'debe quedar algún rival al empezar la ronda');

        // Eliminados ANTES de esta ronda (no deben emparejarse)
        const eliminadosAntes = rivales.filter(r => r.eliminado).map(r => r.nombre);

        // Rival de turno (determinista): el primero vivo
        const rivalTurno = vivos[0];
        m.rivalActual = { nombre: rivalTurno.nombre };

        // Emparejamientos reales de la ronda (incluye al jugador)
        m.prepararParejasRanking();
        const parejas = m._parejasRanking;
        assert.ok(Array.isArray(parejas) && parejas.length > 0);

        const enParejas = parejas.flat();
        eliminadosAntes.forEach(n => {
            assert.ok(!enParejas.includes(n), `el eliminado ${n} no debe emparejarse`);
        });

        // El jugador gana: daño real por derrota con 3 unidades vivas
        const daño = m.getDañoRealPorDerrota(3, m.fase - 1);
        rivalTurno.vida = Math.max(0, rivalTurno.vida - daño);
        if (rivalTurno.vida <= 0) rivalTurno.eliminado = true;

        // Simular el resto de combates IA vs IA
        m.simularCombatesRivales(rivalTurno, parejas);

        assert.equal(m.vidaJugador, 50, 'el jugador no pierde HP si gana siempre');
        vivosPorRonda.push(m.obtenerRivalesVivos().length);
    }

    assert.equal(m.comprobarFinTorneo(), true, 'el torneo debe terminar');
    assert.equal(m.obtenerRivalesVivos().length, 0, 'no debe quedar ningún rival');
    assert.ok(rondas > 0 && rondas < MAX_RONDAS, `rondas razonables (${rondas})`);

    // Los vivos nunca suben de una ronda a otra
    for (let i = 1; i < vivosPorRonda.length; i++) {
        assert.ok(vivosPorRonda[i] <= vivosPorRonda[i - 1]);
    }

    // Todos acabaron eliminados con vida 0
    rivales.forEach(r => {
        assert.equal(r.eliminado, true, `${r.nombre} debería estar eliminado`);
        assert.equal(r.vida, 0, `${r.nombre} debería tener 0 HP`);
    });
});

test('torneo completo: un rival puede ser eliminado por la simulación IA', () => {
    const m = mundoTorneoCompleto();
    fijarRandom(m, 0.999); // la IA pierde siempre
    m.inicializarTorneo();

    const rivales = m.torneoRivales;
    // Deja a todos con 1 HP para que cualquier derrota los elimine
    rivales.forEach(r => { r.vida = 1; });

    m.fase = 2;
    m.rivalActual = { nombre: rivales[0].nombre };
    m.prepararParejasRanking();
    m.simularCombatesRivales(rivales[0], m._parejasRanking);

    const eliminados = rivales.filter(r => r.eliminado);
    assert.ok(eliminados.length >= 1, 'al menos un rival debe caer en la simulación');

    eliminados.forEach(r => {
        assert.equal(r.vida, 0);
    });
});
