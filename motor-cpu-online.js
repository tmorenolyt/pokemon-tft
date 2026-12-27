// Motor de preparación CPU online. Reutiliza el código clásico de partida
// rápida sin modificarlo. Cada sala posee contexto, pool y unidades propios.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const archivos = [
    'js/config.js', 'js/data/sinergias.js', 'js/data/objetos.js',
    'js/data/objetosRecomendados.js', 'js/data/pokemon.js',
    'js/data/movimientosPokemon.js', 'js/data/movimientosSecundarios.js',
    'js/data/ultisPokemon.js', 'js/classes/Unidad.js',
    'js/systems/pool.js', 'js/systems/tienda.js', 'js/systems/fusiones.js',
    'js/systems/objetos.js', 'js/systems/enemigo/evaluacion.js',
    'js/systems/enemigo/tablero.js', 'js/systems/enemigo/objetos.js',
    'js/systems/enemigo/compras.js', 'js/systems/enemigo.js',
    'js/main/rivales.js', 'js/systems/torneo.js'
];
const scripts = archivos.map(f => new vm.Script(fs.readFileSync(path.join(__dirname, f), 'utf8'), { filename: f }));
const menu = fs.readFileSync(path.join(__dirname, 'js/ui/menu.js'), 'utf8');
const inicio = menu.indexOf('const RIVALES_INFO = [');
const fin = menu.indexOf('\n];', inicio);
if (inicio < 0 || fin < 0) throw new Error('No se encuentra el catálogo de rivales');
const catalogo = new vm.Script(menu.slice(inicio, fin + 3) + '\nwindow.RIVALES_INFO = RIVALES_INFO;');

function crearMotorCPU(opciones = {}) {
    const random = typeof opciones.random === 'function' ? opciones.random : Math.random;
    const c = {
        window: null, console: { log() {}, warn() {}, error() {}, info() {} },
        performance: { now: () => 0 },
        document: {
            getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
            createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {} }),
            addEventListener() {},
            body: { classList: { add() {}, remove() {}, contains: () => false }, style: { setProperty() {} }, appendChild() {} }
        },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} },
        setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
        fase: 1, ronda: 1, enemyLevel: 1, enemyGold: 10,
        enemyBoard: Array(20).fill(null), enemyBanquillo: Array(8).fill(null),
        enemyBaulObjetos: [], enemyTienda: [], enemyTiendaBloqueada: false,
        enemyEstrategia: {}, enemyEstiloActual: 'equilibrado', enemyObjetivos: [], enemyCombatiendo: false,
        nivelJugador: 1, tablero: [], banquillo: [],
        addConsoleMessage() {}, renderizar() {}, actualizarInfoEnemigo() {},
        _modoOnline: false, enRondaPvE: false,
        _randomCPU: random
    };
    c.window = c;
    vm.createContext(c);
    vm.runInContext('Math.random = _randomCPU;', c);
    for (let i = 0; i < scripts.length; i++) { scripts[i].runInContext(c); if (i === 0) c.precargarSprites = () => {}; }
    catalogo.runInContext(c);
    c.inicializarPool();
    const limites = vm.runInContext('TABLA_MAX_UNIDADES', c);
    const objetos = vm.runInContext('OBJETOS', c);
    // Las cartas adquiridas por CPU tienen la misma tirada shiny que el jugador.
    // Una evolución no recibe una nueva tirada: hereda la variante de sus copias.
    let contador = 0;
    c._nuevoUidCPU = () => 'cpu-u' + (++contador);
    vm.runInContext(`
        const UnidadOriginalCPU = Unidad;
        Unidad = class UnidadCPU extends UnidadOriginalCPU {
            constructor(pokemon, nivel = 1, baseId = null, costeOriginal = null) {
                const datos = nivel === 1 && pokemon.shiny === undefined
                    ? {...pokemon, shiny: tirarDadoShiny()} : pokemon;
                super(datos, nivel, baseId, costeOriginal);
                this._uidCPU = window._nuevoUidCPU();
            }
        };
        window.Unidad = Unidad;
    `, c);
    const internos = new Map();
    const costeOriginalNivel = c._costeSubirNivelRival;
    c._costeSubirNivelRival = nivel => nivel >= 8 ? Infinity : costeOriginalNivel(nivel);
    let activo = null;
    let previas = new Set();
    const tiendaOriginal = c.generarTiendaEnemigo;
    c.generarTiendaEnemigo = function() {
        if (activo) c.enemyLevel = activo.nivel;
        tiendaOriginal();
        c.enemyTienda = c.enemyTienda.map(p => p ? {...p, shiny: c.tirarDadoShiny()} : p);
    };

    function equipo(r) { return [...r._equipoGuardado.tablero, ...r._equipoGuardado.banquillo].filter(Boolean); }
    function idUnidad(u) {
        if (!u._uidCPU) u._uidCPU = c._nuevoUidCPU();
        return u._uidCPU;
    }
    function serializar(lista) {
        return Array.from(lista, (u, pos) => u && ({
            pos, uid: idUnidad(u), nombre: u.pokemon.nombre,
            nivel: u.nivel, baseId: u.baseId, spriteId: u.pokemon.spriteId || u.pokemon.id,
            costeOriginal: u.costeOriginal, objetos: Array.from(u.objetos || []),
            shiny: u.esShiny === true, movimientoActivo: u.movimientoActivo || 'principal',
            movSecundarioDesbloqueado: !!u.movSecundarioDesbloqueado
        })).filter(Boolean);
    }
    function publicar(p, r, ronda) {
        p.nivel = r.nivel;
        p.oro = r.oro;
        p.slots = limites[r.nivel] || 1;
        p.board = serializar(r._equipoGuardado.tablero);
        p.bench = serializar(r._equipoGuardado.banquillo);
        p.baul = Array.from(r.objetosAcumulados || []);
        p.equipoRonda = ronda;
        p.evoluciones = r._avisos.slice();
    }
    function contexto(r, ronda) {
        c.fase = c.ronda = ronda;
        c.enemyLevel = r.nivel;
        c.enemyGold = r.oro;
        c.enemyEstrategia = r.estrategia;
        c.enemyEstiloActual = r.estrategia.estilo || 'equilibrado';
        c.enemyObjetivos = r.estrategia.prioridad || [];
        c.enemyBoard = r._equipoGuardado.tablero;
        c.enemyBanquillo = r._equipoGuardado.banquillo;
        c.enemyBaulObjetos = r.objetosAcumulados;
        c.enemyTienda = [];
        c.enemyTiendaBloqueada = false;
        c._enemyTiendaForzarNombre = null;
        c.rivalActual = r;
        c._rivalEvolucionActual = r;
        for (const u of equipo(r)) u._nivelEquipoRival = r.nivel;
    }
    c.notificarEvolucionRival = function(_r, data, nivel, shiny) {
        if (!activo || !data) return;
        const actual = equipo(activo);
        const u = actual.find(x => !previas.has(x) && x.pokemon.nombre === data.nombre && x.nivel === nivel);
        if (u) {
            const consumidas = [...previas].filter(x => !actual.includes(x) && x.baseId === u.baseId);
            if (shiny || consumidas.some(x => x.esShiny)) {
                u.esShiny = u.pokemon.shiny = true;
                u.actualizarStats();
            }
        }
        activo._avisos.push({
            id: activo.id + ':' + c.ronda + ':' + activo._avisos.length,
            nombre: data.nombre, spriteId: data.spriteId || data.id,
            nivel, shiny: !!(shiny || (u && u.esShiny))
        });
        previas = new Set(actual);
    };
    // El método común del torneo rellena con el límite anterior a una subida.
    // Completar los nuevos huecos sin regenerar el equipo ni regalar unidades.
    function rolInicial(p) {
        const alcance = Number(p && p.rangoAtaque);
        return alcance > 0 ? (alcance > 1 ? 'backline' : 'melee') : c.rolColocacionDesdePokemonData(p);
    }
    function colocarPrimerasRondas(r, ronda) {
        contexto(r, ronda);
        const tab = c.enemyBoard;
        const unidades = tab.filter(Boolean);
        tab.fill(null);
        const usados = { melee: 0, backline: 0 };
        for (const u of unidades) {
            const rol = rolInicial(u.pokemon);
            let pos = c.obtenerIndiceColocacionInicial('enemy', rol, usados[rol]++);
            if (pos < 0 || pos >= tab.length || tab[pos]) pos = tab.findIndex(x => !x);
            if (pos >= 0) tab[pos] = u;
        }
    }
    function rellenar(r, ronda) {
        contexto(r, ronda);
        const tab = c.enemyBoard, banco = c.enemyBanquillo;
        const tipos = r.estrategia.tipos || [];
        const max = limites[r.nivel] || 1;
        let intentos = 0;
        while (tab.filter(Boolean).length < max && intentos++ < 8) {
            const candidatos = banco.map((u, i) => ({u, i})).filter(x => x.u)
                .sort((a, b) => b.u.nivel - a.u.nivel);
            let u = candidatos.length ? candidatos[0].u : null;
            if (u) {
                banco[candidatos[0].i] = null;
            } else {
                if (r.oro < 1) break;
                c.generarTiendaEnemigo();
                const familia = p => c.getFamiliaEvolutivaEnemigo(p);
                const familias = new Set(tab.filter(Boolean).map(x => familia(x.pokemon)));
                const opciones = c.enemyTienda.filter(p => p && p.coste <= r.oro &&
                    c.getCopiasDisponibles(p) > 0 &&
                    c.puedeAnadirAlEquipoGrupoEevee(p.nombre, equipo(r)));
                opciones.sort((a, b) => {
                    const score = p => (p.tipos || []).some(t => tipos.includes(t)) * 4 + (!familias.has(familia(p))) * 3;
                    return score(b) - score(a);
                });
                const p = opciones[0];
                if (!p || !c.consumirDelPool(p.id)) break;
                u = new c.Unidad(p, 1, p.id, p.coste);
                u.equipo = 'enemy';
                r.oro -= p.coste;
                c.enemyGold = r.oro;
            }
            const rol = rolInicial(u.pokemon);
            const n = tab.filter(x => x && rolInicial(x.pokemon) === rol).length;
            let pos = c.obtenerIndiceColocacionInicial('enemy', rol, n);
            if (pos < 0 || pos >= tab.length || tab[pos]) pos = tab.findIndex(x => !x);
            if (pos < 0) throw new Error('Sin hueco para CPU ' + r.id);
            tab[pos] = u;
        }
    }
    function liberarBanco(r) {
        const banco = r._equipoGuardado.banquillo;
        if (banco.filter(Boolean).length < 7) return;
        const todas = equipo(r);
        const opciones = banco.map((u, i) => ({u, i})).filter(({u}) => u && u.nivel === 1 &&
            !u.esShiny && !(u.objetos || []).length &&
            todas.filter(x => x.baseId === u.baseId).length === 1);
        // No vender parejas de fusión ni unidades mejoradas; quitar la copia
        // suelta de menor utilidad para que la CPU no bloquee su tienda.
        opciones.sort((a,b) => c.evaluarPokemon(a.u.pokemon) - c.evaluarPokemon(b.u.pokemon));
        if (opciones.length) {
            const {u,i} = opciones[0];
            banco[i] = null;
            c.devolverAlPool(u.baseId);
            r.oro = Math.min(65, r.oro + u.costeOriginal);
        }
    }
    function buscarFusion(r, ronda) {
        const costeNivel = c._costeSubirNivelRival(r.nivel);
        const reserva = Number.isFinite(costeNivel) ? Math.max(10, Math.ceil(costeNivel / 2)) : 10;
        if (ronda < 4 || r.oro < reserva + 5) return;
        contexto(r, ronda);
        const banco = r._equipoGuardado.banquillo;
        const hueco = banco.findIndex(x => !x);
        if (hueco < 0) return;
        const objetivo = c._enemyElegirEspecieSesgo(equipo(r));
        if (!objetivo) return;
        c._enemyTiendaForzarNombre = objetivo;
        c.generarTiendaEnemigo();
        r.oro -= 2; // coste real de cambiar la tienda
        const base = c._baseAncestroEspecie(objetivo);
        const carta = base && c.enemyTienda.find(p => p && p.id === base.id && p.coste <= r.oro - reserva);
        if (carta && c.consumirDelPool(carta.id)) {
            const u = new c.Unidad(carta, 1, carta.id, carta.coste);
            u.equipo = 'enemy';
            banco[hueco] = u;
            r.oro -= carta.coste;
        }
        contexto(r, ronda);
        previas = new Set(equipo(r));
        c.enemyVerificarTodasLasFusiones();
        r.oro = c.enemyGold;
        r.objetosAcumulados = c.enemyBaulObjetos;
    }
    function inicializar(p, info) {
        const r = { id: p.id, nombre: p.nombre, avatar: p.avatar, nivel: 1, oro: 10,
            estrategia: info.estrategia || { tipos: [], clases: [], prioridad: [] },
            objetosAcumulados: [], _avisos: [], victorias: 0, derrotas: 0, racha: 0 };
        r._equipoGuardado = c.generarEquipoPlaceholderRival(r);
        colocarPrimerasRondas(r, 1);
        for (const u of equipo(r)) c.consumirDelPool(u.baseId);
        internos.set(p.id, r);
        p.estrategia = JSON.parse(JSON.stringify(r.estrategia));
        publicar(p, r, 1);
    }
    function avanzar(p, ronda, ingreso) {
        const r = internos.get(p.id);
        if (!r || p.eliminado || p.equipoRonda >= ronda) return;
        const inventario = () => [...r.objetosAcumulados, ...equipo(r).flatMap(u => Array.from(u.objetos || []))];
        const antesObjetos = inventario();
        r._avisos = [];
        r.oro = Math.min(65, Math.max(0, r.oro + Math.floor(ingreso || 0)));
        r.victorias = p.victorias; r.derrotas = p.derrotas; r.racha = p.racha;
        contexto(r, ronda);
        activo = r;
        previas = new Set(equipo(r));
        try {
            if (ronda === 2) {
                r.nivel = 2; // la primera subida es gratuita, como en partida rápida
            } else {
                // Registrar compras directas que el algoritmo clásico no descuenta
                // del pool. Las compras de tienda ya se descuentan en su origen.
                liberarBanco(r);
                contexto(r, ronda);
                const antes = new Set(equipo(r).map(idUnidad));
                const consumidas = new Map();
                const consumir = c.consumirDelPool;
                c.consumirDelPool = function(id, cantidad = 1) {
                    const ok = consumir(id, cantidad);
                    if (ok) consumidas.set(id, (consumidas.get(id) || 0) + cantidad);
                    return ok;
                };
                try { c.avanzarRivalUnTurno(r); }
                finally { c.consumirDelPool = consumir; }
                for (const u of equipo(r)) {
                    if (antes.has(idUnidad(u)) || u.nivel !== 1) continue;
                    const n = consumidas.get(u.baseId) || 0;
                    if (n > 0) consumidas.set(u.baseId, n - 1);
                    else c.consumirDelPool(u.baseId);
                }
                contexto(r, ronda);
                previas = new Set(equipo(r));
                c.enemyVerificarTodasLasFusiones();
                r.oro = c.enemyGold;
                r.objetosAcumulados = c.enemyBaulObjetos;
            }
            rellenar(r, ronda);
            if (ronda === 2) colocarPrimerasRondas(r, ronda);
            if (ronda > 2) {
                contexto(r, ronda);
                // Las mismas decisiones de sustitución, banco y colocación
                // que utiliza la CPU activa de partida rápida.
                c._rivalYaSustituyoEstaRonda = false;
                if (c.enemyBanquillo.every(Boolean)) c.enemyDecidirQueVender();
                c.intentarSustituirUnidadMalaDelTablero(limites[r.nivel] || 1);
                c.enemyMoverMejoresAlTablero();
                r.oro = c.enemyGold;
                r.objetosAcumulados = c.enemyBaulObjetos;
                rellenar(r, ronda);
                buscarFusion(r, ronda);
                contexto(r, ronda);
                c.enemyPosicionarUnidadesInteligente();
                r.oro = Math.min(65, c.enemyGold);
                r.objetosAcumulados = c.enemyBaulObjetos;
                rellenar(r, ronda);
            }
            // En una fusión un objeto incompatible no desaparece: vuelve
            // al baúl si hay hueco. Las piedras son consumibles.
            const despues = inventario();
            for (const obj of antesObjetos) {
                if (typeof c.esPiedraEvolutiva === 'function' && c.esPiedraEvolutiva(obj)) continue;
                const i = despues.indexOf(obj);
                if (i >= 0) despues.splice(i, 1);
                else if (r.objetosAcumulados.length < 8) r.objetosAcumulados.push(obj);
            }
            // Si el disco ya se obtuvo por nivel, equiparlo a un portador válido.
            for (let i = r.objetosAcumulados.length - 1; i >= 0; i--) {
                const obj = r.objetosAcumulados[i];
                if (!(objetos[obj] && objetos[obj].efecto && objetos[obj].efecto.esDiscoUlti)) continue;
                if (c.contarDiscosEnUnidades(equipo(r)) >= c.maxDiscosPorNivelEquipo(r.nivel)) continue;
                const candidatos = equipo(r).filter(u => u.nivel >= 2).sort((a,b) => b.nivel-a.nivel);
                for (const u of candidatos) {
                    u._nivelEquipoRival = r.nivel;
                    if (c.aplicarObjeto(u, obj)) { r.objetosAcumulados.splice(i, 1); break; }
                }
            }
            const discosMax = c.maxDiscosPorNivelEquipo(r.nivel);
            let discos = c.contarDiscosEnUnidades(equipo(r));
            r.objetosAcumulados = r.objetosAcumulados.filter(obj => {
                if (!(objetos[obj] && objetos[obj].efecto && objetos[obj].efecto.esDiscoUlti)) return true;
                return discos++ < discosMax;
            });
            publicar(p, r, ronda);
        } finally {
            activo = null;
            previas.clear();
            c._rivalEvolucionActual = null;
            c._equipoRivalEnProceso = undefined;
        }
    }
    return {
        seleccionar: n => c.seleccionarRivalesPonderados(c.RIVALES_INFO.filter(r => r.nombre !== 'Rival' && r.nombre !== 'Entrenador'), n),
        inicializar, avanzar,
        posicionInicialHumana(nombre) {
            const datos = c.getPokemonPorNombre(nombre);
            return c.obtenerIndiceColocacionInicial('player', rolInicial(datos), 0);
        }
    };
}
module.exports = { crearMotorCPU };
