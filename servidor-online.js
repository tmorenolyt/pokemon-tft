// ============================================================
// SERVIDOR ONLINE (prototipo) - sin dependencias
// Sirve el juego + gestiona salas (2–4 jugadores humanos) por SSE + POST.
// Uso:  node servidor-online.js   (PORT=xxxx opcional)
// ============================================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { crearMotorCPU } = require('./motor-cpu-online');

const ROOT = __dirname;
// Revisar las imágenes reales de ESTE servidor al arrancar.
const REVISION_TERRENOS = require('./tools/version-terrenos').versionTerrenos(ROOT);

// Nombre de jugador: sin caracteres de control y con tope de longitud
function nombreSeguro(v) {
    var limpio = String(v == null ? '' : v).split('').filter(function (c) { var n = c.charCodeAt(0); return n >= 32 && n !== 127; }).join('');
    return limpio.trim().slice(0, 24) || 'Jugador';
}
const PORT = process.env.PORT || 8000;
// 🔒 Acceso privado opcional: si defines ACCESS_KEY en el entorno (Render),
//    solo entra quien tenga el enlace con ?clave=...
//    Si NO está definida, el servidor queda abierto como siempre.
const ACCESS_KEY = String(process.env.ACCESS_KEY || '').trim();
// 🕵️ Panel de administración (quién está jugando / tiempo jugado).
//    Si defines ADMIN_KEY, solo se entra con /admin?admin=CLAVE.
//    Si no, /admin queda detrás de ACCESS_KEY (o abierto en local).
const ADMIN_KEY = String(process.env.ADMIN_KEY || '').trim();
const ONLINE_MS = 8000;
const MIN_HUMANOS = 2;
const MAX_HUMANOS = 4;
const TOTAL_TORNEO = 8;
// Cuenta atras automatica de preparacion (igual que en 1 jugador)
const AUTO_PREP_SEG = 29;
const AUTO_PREP_PRIMERA_SEG = 10;
// Tiempo maximo de una ronda de combate antes de cerrarla sola
const AUTO_FIN_RONDA_SEG = Math.max(5, Number(process.env.AUTO_FIN_RONDA_SEG || 75) || 75);

// 🏷️ Versión desplegada (para ver si Render se ha actualizado)
const APP_VERSION = (() => { try { return require('./package.json').version || '0.0.0'; } catch (e) { return '0.0.0'; } })();
const BOOT_AT = Date.now();
const COMMIT = (() => {
    const env = String(process.env.RENDER_GIT_COMMIT || '').trim();
    if (env) return env.slice(0, 7);
    try {
        const head = fs.readFileSync(path.join(ROOT, '.git', 'HEAD'), 'utf8').trim();
        if (head.startsWith('ref:')) {
            const sha = fs.readFileSync(path.join(ROOT, '.git', head.replace('ref:', '').trim()), 'utf8').trim();
            return sha.slice(0, 7);
        }
        return head.slice(0, 7);
    } catch (e) { return 'dev'; }
})();
const BRANCH = String(process.env.RENDER_GIT_BRANCH || '').trim();
function compilacionDesplegada() {
    try {
        const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
        const js = html.match(/src="js\/bundle\.js\?v=([a-f0-9]{10})"/i);
        const css = html.match(/href="css\/bundle\.css\?v=([a-f0-9]{10})"/i);
        return js && css && js[1] === css[1] ? js[1] : '';
    } catch (e) { return ''; }
}

const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
    '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
    '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

const rooms = new Map();
function getRoom(code) {
    code = String(code || '').toUpperCase();
    if (!rooms.has(code)) rooms.set(code, { players: Object.create(null), clients: new Set(), seed: null, started: false, results: {}, round: 1, phase: 'prep', done: {} });
    return rooms.get(code);
}
// Solamente IDs de arenas conocidas; nunca aceptar rutas enviadas por clientes.
const MAPAS_ONLINE = new Set(['auto','pradera','fuego','agua','planta','electrico','psiquico','siniestro','hada','fantasma','lucha','veneno','hielo','dragon','roca','volador','acero','eevee','salvaje']);
function mapaOnlineSeguro(v) { return MAPAS_ONLINE.has(v) ? v : 'auto'; }

function roomState(room) {
    return {
        chat: Array.isArray(room.chat) ? room.chat.slice(-40) : [],
        host: room.host || null,
        minHumanos: MIN_HUMANOS, maxHumanos: MAX_HUMANOS, totalParticipantes: TOTAL_TORNEO,
        cpuPrevistas: Math.max(0, TOTAL_TORNEO - Object.keys(room.players).length),
        round: room.round || 1,
        phase: room.phase || 'prep',
        started: room.started === true,
        prepUntil: room.prepUntil || 0,
        allReady: (function () {
            const act = Object.keys(room.players || {}).filter(x => !_humanoEliminado(room, x));
            return act.length >= (room.started ? 1 : MIN_HUMANOS) && act.every(x => room.players[x].ready);
        })(),
        players: Object.entries(room.players).map(([pid, p]) => ({
            pid, name: p.name, avatar: p.avatar || null, mapa: mapaOnlineSeguro(p.mapa),
            hp: (typeof p.hp === 'number' ? p.hp : null),
            nivel: (typeof p.nivel === 'number' ? p.nivel : null),
            racha: (typeof p.racha === 'number' ? p.racha : null), xp: (typeof p.xp === 'number' ? p.xp : null),
            oro: (typeof p.oro === 'number' ? p.oro : null),
            ready: !!p.ready, board: p.board || null,
            bench: p.bench || null, baul: p.baul || null
        })),
        started: room.started, seed: room.seed, results: room.results,
        torneo: room.torneo || null,
        resultadosCombate: room._resultadosVisuales || {},
        resolucion: room.phase === 'combat' ? (room._resolucionActual || null) : null
    };
}

// ============================================================
// 🏆 TORNEO ONLINE (2–4 humanos + CPU hasta 8)
// ============================================================

function _esRondaPvETorneo(r) {
    return [1, 6, 12, 18].includes(Number(r));
}

function _danoBaseTorneo(r) {
    // Misma tabla que el modo 1 jugador (config.js -> getDañoBasePorRonda):
    //   R2-4 +1 · R5-8 +2 · R9-11 +3 · R13-15 +4 · R16-17 +5
    //   R19 +7 · R20-21 +8 · R22-23 +10 (y +10 en adelante)
    if (r <= 1) return 0;
    if (r <= 4) return 1;
    if (r <= 8) return 2;
    if (r <= 11) return 3;
    if (r <= 15) return 4;
    if (r <= 17) return 5;
    if (r === 18) return 5;
    if (r === 19) return 7;
    if (r <= 21) return 8;
    return 10;
}

// Mantiene el nombre/avatar del humano al día dentro del torneo.
// (El torneo se crea al entrar y el nombre puede cambiarse después.)
function actualizarParticipanteHumano(room, pid, name, avatar) {
    const t = room.torneo;
    if (!t || !Array.isArray(t.participantes)) return;
    const p = t.participantes.find(x => x.id === pid && x.tipo === 'humano');
    if (!p) return;
    if (name) p.nombre = nombreSeguro(name);
    if (avatar) p.avatar = avatar;
    // Nivel/HP/racha: el cliente los manda cada segundo. Sin esto el torneo
    // se quedaba con nivel 1 y el banco del amigo mostraba "3/1".
    const pl = room.players && room.players[pid];
    if (pl) {
        p.mapa = mapaOnlineSeguro(pl.mapa);
        if (typeof pl.nivel === 'number') p.nivel = pl.nivel;
        if (typeof pl.hp === 'number' && !p.eliminado) p.hp = pl.hp;
        if (typeof pl.racha === 'number') p.racha = pl.racha;
        if (typeof pl.oro === 'number') p.oro = pl.oro;
    }
}

// Coloca exactamente la unidad que ya posee el jugador, sin regalar otra.
function colocarInicialOnline(room, pl) {
    if ((room.round || 1) !== 1 || (pl.board || []).some(Boolean)) return null;
    const bench = Array.isArray(pl.bench) ? pl.bench : [];
    const unidad = bench.find(u => u && typeof u.nombre === 'string');
    if (!unidad) return null;
    const pos = room._motorCPU ? room._motorCPU.posicionInicialHumana(unidad.nombre) : 11;
    pl.board = [{...unidad, pos}];
    pl.bench = bench.filter(u => u !== unidad);
    return { desde: unidad.pos, hasta: pos, nombre: unidad.nombre };
}

// Los avisos son independientes de los snapshots del tablero y no alteran estadísticas.
function registrarEvolucionesOnline(room, pid, eventos) {
    if (!room.started || !room.torneo || _humanoEliminado(room, pid)) return [];
    const p = room.torneo.participantes.find(u => u.id === pid && u.tipo === 'humano');
    if (!p || !Array.isArray(eventos)) return [];
    p.evoluciones = p.evoluciones || [];
    const ids = [];
    for (const ev of eventos.slice(0, 30)) {
        if (!ev || typeof ev.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(ev.id) ||
            !Number.isInteger(ev.ronda) || ev.ronda !== room.round ||
            !Number.isInteger(ev.nivel) || ev.nivel < 1 || ev.nivel > 3 ||
            typeof ev.nombre !== 'string' || !ev.nombre.trim() || ev.nombre.length > 40 ||
            !Number.isInteger(ev.spriteId) || ev.spriteId < 1 || ev.spriteId > 10000) continue;
        const id = pid + ':' + ev.id;
        ids.push(ev.id);
        if (p.evoluciones.some(e => e.id === id)) continue;
        p.evoluciones.push({id, ronda: ev.ronda, nombre: nombreSeguro(ev.nombre), spriteId: ev.spriteId, nivel: ev.nivel, shiny: ev.shiny === true});
    }
    p.evoluciones = p.evoluciones.filter(ev => ev.ronda === room.round).slice(-100);
    return ids;
}

function crearTorneoOnline(room) {
    room._equiposHistorial = Object.create(null);
    const partes = [];
    Object.entries(room.players).forEach(([pid, p]) => {
        partes.push({
            id: pid, tipo: 'humano',
            nombre: p.name || 'Jugador', avatar: p.avatar || 'rojo', mapa: mapaOnlineSeguro(p.mapa),
            hp: (typeof p.hp === 'number' ? p.hp : 50),
            nivel: (typeof p.nivel === 'number' ? p.nivel : 1),
            victorias: 0, derrotas: 0, eliminado: false
        });
    });
    room._motorCPU = crearMotorCPU();
    room._motorCPU.seleccionar(Math.max(0, TOTAL_TORNEO - partes.length)).forEach((ia, i) => {
        const p = {
            id: 'ia' + (i + 1), tipo: 'ia',
            nombre: ia.nombre, avatar: ia.avatar,
            hp: 50, nivel: 1, victorias: 0, derrotas: 0, eliminado: false,
            oro: 10, racha: 0, slots: 1,
            seed: Math.floor(Math.random() * 1e9) + 1
        };
        room._motorCPU.inicializar(p, ia);
        partes.push(p);
    });
    room.torneo = {
        ronda: room.round || 1,
        maxHp: 50,
        participantes: partes,
        parejas: [],
        resultados: []
    };
    emparejarTorneoOnline(room);
    return room.torneo;
}

function emparejarTorneoOnline(room) {
    const t = room.torneo;
    if (!t) return;

    const esPvP = (typeof _esRondaPvETorneo === 'function') ? !_esRondaPvETorneo(t.ronda) : true;
    if (!esPvP) {
        // En PvE no hay cruces: cada uno pelea contra el monstruo.
        t.parejas = [];
        t.sueltos = [];
        t.rivales = {};
        return;
    }

    const vivos = t.participantes.filter(p => !p.eliminado);
    if (vivos.length < 2) {
        t.parejas = [];
        t.sueltos = [];
        t.rivales = {};
        return;
    }

    const clave = vivos.map(p => p.id).sort().join(',');
    if (t._rrUltimaRonda === t.ronda && t._rrClave === clave && Array.isArray(t.parejas) && t.parejas.length > 0) {
        return;
    }

    const mapa = new Map(t.participantes.map(p => [p.id, p]));
    const historial = t._historialRivales || (t._historialRivales = {});
    const ultimoRival = t._ultimoRival || {};

    function esHumano(id) {
        const p = mapa.get(id);
        return !!(p && p.tipo === 'humano');
    }

    function veces(aId, bId) {
        const arr = historial[aId] || [];
        let n = 0;
        for (const x of arr) if (x === bId) n++;
        return n;
    }

    // Métricas de una combinación, en orden de prioridad:
    //   1) revanchas inmediatas de humanos
    //   2) humanos que repiten rival
    //   3) humanos sin pareja real
    //   4) repeticiones totales de humanos
    //   5) repeticiones entre IA
    //   6) revanchas inmediatas totales
    function stats(pares, byeId) {
        let hr = 0, hrt = 0, ar = 0, imm = 0, immHum = 0;
        for (const par of pares) {
            const a = par[0], b = par[1];
            const v = veces(a, b);
            if (esHumano(a) || esHumano(b)) {
                if (v > 0) hr++;
                hrt += v;
            } else {
                ar += v;
            }
            if (ultimoRival[a] === b || ultimoRival[b] === a) {
                imm++;
                if (esHumano(a) || esHumano(b)) immHum++;
            }
        }
        const hb = (byeId && esHumano(byeId)) ? 1 : 0;
        return [immHum, hr, hb, hrt, ar, imm];
    }

    function cmpStats(A, B) {
        for (let i = 0; i < A.length; i++) {
            if (A[i] !== B[i]) return A[i] - B[i];
        }
        return 0;
    }

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // Mejor emparejamiento de una lista PAR (objetos participantes).
    function mejorMatching(lista) {
        const n = lista.length;
        if (n % 2 !== 0) return null;
        const orden = shuffle(lista.slice());
        const usados = new Set();
        const actual = [];
        let mejor = null;
        let mejorStats = null;

        function bt() {
            if (actual.length === n / 2) {
                const ids = actual.map(p => [p[0].id, p[1].id]);
                const st = stats(ids, null);
                if (!mejorStats || cmpStats(st, mejorStats) < 0) {
                    mejorStats = st;
                    mejor = ids;
                }
                return;
            }
            let ia = -1;
            for (let i = 0; i < n; i++) {
                if (!usados.has(orden[i].id)) { ia = i; break; }
            }
            if (ia < 0) return;
            const a = orden[ia];
            usados.add(a.id);
            for (let ib = ia + 1; ib < n; ib++) {
                const b = orden[ib];
                if (usados.has(b.id)) continue;
                usados.add(b.id);
                actual.push([a, b]);
                bt();
                actual.pop();
                usados.delete(b.id);
            }
            usados.delete(a.id);
        }

        bt();
        return mejor ? { parejas: mejor, bye: null, stats: mejorStats } : null;
    }

    // Mejor emparejamiento con un descanso (lista IMPAR).
    function mejorConSuelto(lista) {
        let mejor = null;
        const candidatosBye = lista.some(p => p.tipo === 'ia') ? lista.filter(p => p.tipo === 'ia') : lista;
        const orden = shuffle(candidatosBye.slice());
        for (const s of orden) {
            const resto = lista.filter(x => x.id !== s.id);
            const m = mejorMatching(resto);
            if (!m) continue;
            const st = stats(m.parejas, s.id);
            if (!mejor || cmpStats(st, mejor.stats) < 0) {
                mejor = { parejas: m.parejas, bye: s.id, stats: st };
            }
        }
        return mejor;
    }

    function mejorGlobal() {
        return (vivos.length % 2 === 0) ? mejorMatching(vivos) : mejorConSuelto(vivos);
    }

    // 📅 Calendario round-robin (todos contra todos) para que en el ciclo
    // completo cada uno vea a todos una vez antes de repetir.
    let sched = t._rrSchedule;
    if (!sched || sched.clave !== clave || !Array.isArray(sched.rondas) || sched.index >= sched.rondas.length) {
        const arr = shuffle(vivos.map(p => p.id));
        if (arr.length % 2 === 1) arr.push(null);
        const n = arr.length;
        const rondas = [];
        for (let r = 0; r < n - 1; r++) {
            const pares = [];
            for (let i = 0; i < n / 2; i++) {
                const a = arr[i], b = arr[n - 1 - i];
                if (a && b) pares.push([a, b]);
            }
            rondas.push(pares);
            arr.splice(1, 0, arr.pop());
        }
        shuffle(rondas);
        // Las rondas con menos repeticiones de humanos, primero.
        rondas.sort((A, B) => {
            const byeA = vivos.find(p => !A.some(par => par.includes(p.id)));
            const byeB = vivos.find(p => !B.some(par => par.includes(p.id)));
            return cmpStats(stats(A, byeA && byeA.id), stats(B, byeB && byeB.id));
        });
        sched = { clave, rondas, index: 0 };
        t._rrSchedule = sched;
    }

    let pares = (sched.rondas[sched.index++] || []).map(par => par.slice());
    let byeId = null;
    {
        const enPareja = new Set(pares.flat());
        const libres = vivos.filter(p => !enPareja.has(p.id));
        byeId = libres.length ? libres[0].id : null;
    }

    // 🔎 Comprobación por ronda: solo se cambia el calendario si con ello se
    // consigue que NINGÚN humano repita rival (0 human repeats) y el calendario
    // sí repetía. Después de agotar el ciclo (todo son repeticiones) se
    // mantiene el round-robin para que los humanos no se enfrenten siempre.
    try {
        const stSchedule = stats(pares, byeId);
        const mejor = mejorGlobal();
        if (mejor && ((byeId && esHumano(byeId) && mejor.bye && !esHumano(mejor.bye)) || mejor.stats[0] < stSchedule[0] ||
                (mejor.stats[0] === stSchedule[0] && mejor.stats[1] === 0 && stSchedule[1] > 0))) {
            pares = mejor.parejas;
            byeId = mejor.bye;
        }
    } catch (e) { }

    const enParejaFinal = new Set(pares.flat());
    const sueltos = vivos.filter(p => !enParejaFinal.has(p.id)).map(p => p.id);

    t.parejas = pares;
    t.sueltos = sueltos;

    // 🔗 Log de cruces para poder comprobarlos desde la consola del servidor.
    try {
        const _nom = (id) => { const p = mapa.get(id); return (p && p.nombre) ? p.nombre : id; };
        console.log(`🔗 [TORNEO ONLINE] Ronda ${t.ronda}: ` +
            pares.map(par => `${_nom(par[0])} vs ${_nom(par[1])}`).join(' | ') +
            (sueltos.length ? ` (descansa ${_nom(sueltos[0])})` : ''));
    } catch (e) { }

    // Semilla por pareja (equipo de IA determinista si hace falta)
    t.seeds = t.seeds || {};
    pares.forEach(par => {
        const k = par.join('|');
        if (!t.seeds[k]) t.seeds[k] = Math.floor(Math.random() * 1e9) + 1;
    });

    // Rival de cada participante
    t.rivales = {};
    pares.forEach(par => {
        t.rivales[par[0]] = par[1];
        t.rivales[par[1]] = par[0];
    });

    // 📝 Registrar los cruces (solo PvP) para futuros calendarios.
    if (t._historialRegistradoRonda !== t.ronda) {
        pares.forEach(par => {
            const [a, b] = par;
            (historial[a] = historial[a] || []).push(b);
            (historial[b] = historial[b] || []).push(a);
            ultimoRival[a] = b;
            ultimoRival[b] = a;
        });
        t._ultimoRival = ultimoRival;
        t._historialRegistradoRonda = t.ronda;
    }

    t._rrUltimaRonda = t.ronda;
    t._rrClave = clave;
}

function simularTorneoOnline(room, rondaJugada) {
    const t = room.torneo;
    if (!t) return;
    const r = (typeof rondaJugada === 'number') ? rondaJugada : t.ronda;
    const mapa = new Map(t.participantes.map(p => [p.id, p]));
    const pve = _esRondaPvETorneo(r);

    const vivosInicio = new Set(t.participantes.filter(p => !p.eliminado).map(p => p.id));
    t.participantes.forEach(p => { p.danoRonda = 0; p.estadoRonda = null; });

    // HP de los humanos: la que ha reportado el cliente
    t.participantes.forEach(p => {
        if (p.tipo !== 'humano' || !vivosInicio.has(p.id)) return;
        const pl = room.players[p.id];
        if (pl && typeof pl.hp === 'number') p.hp = pl.hp;
        const dano = (room._danoReportado && room._danoReportado[p.id]) || 0;
        p.danoRonda = Math.max(0, dano);
        // ✔/✖ de la ronda (mismo sistema que el ranking de 1J)
        if (room._won && Object.prototype.hasOwnProperty.call(room._won, p.id)) {
            p.estadoRonda = room._won[p.id] ? 'win' : 'loss';
            if (room._won[p.id]) p.victorias++; else p.derrotas++;
        }
        if (p.hp <= 0) marcarEliminadoTorneo(t, p);
    });
    room._danoReportado = {};

    // IA vs IA (en PvE no se pegan entre ellas)
    if (!pve) {
        t.parejas.forEach(par => {
            const a = mapa.get(par[0]), b = mapa.get(par[1]);
            if (!a || !b || !vivosInicio.has(a.id) || !vivosInicio.has(b.id)) return;
            if (a.tipo === 'humano' || b.tipo === 'humano') {
                // Humano vs IA: el ✔/✖ del humano ya se puso arriba; la IA
                // recibe el resultado contrario.
                const h = (a.tipo === 'humano') ? a : b;
                const ia = (a.tipo === 'humano') ? b : a;
                const ganoHumano = !!(room._won && room._won[h.id]);
                if (ia.tipo === 'ia') {
                    ia.estadoRonda = ganoHumano ? 'loss' : 'win';
                    if (ganoHumano) {
                        ia.racha = (ia.racha < 0) ? ia.racha - 1 : -1;
                        ia.derrotas++;
                        const vivas = room._vivas && Number.isFinite(room._vivas[h.id]) ? room._vivas[h.id] : 1;
                        const dano = Math.min(20, _danoBaseTorneo(r) + vivas);
                        ia.hp = Math.max(0, ia.hp - dano);
                        ia.danoRonda = dano;
                        if (ia.hp <= 0) marcarEliminadoTorneo(t, ia);
                        t.resultados.push({ ronda: r, ganador: h.nombre, perdedor: ia.nombre, dano });
                    } else {
                        ia.racha = (ia.racha > 0) ? ia.racha + 1 : 1;
                        ia.victorias++;
                        t.resultados.push({ ronda: r, ganador: ia.nombre, perdedor: h.nombre, dano: h.danoRonda });
                    }
                }
                return;
            }

            const pa = a.nivel * 100 + a.victorias * 50 + a.derrotas * 20;
            const pb = b.nivel * 100 + b.victorias * 50 + b.derrotas * 20;
            const ganaA = Math.random() < (pa / (pa + pb || 1));
            const gan = ganaA ? a : b;
            const per = ganaA ? b : a;
            const vivas = 1 + Math.floor(Math.random() * 4);
            const dano = Math.min(20, _danoBaseTorneo(r) + vivas);
            per.hp = Math.max(0, per.hp - dano);
            per.danoRonda = dano;
            gan.estadoRonda = 'win';
            per.estadoRonda = 'loss';
            gan.victorias++;
            per.derrotas++;
            gan.racha = (gan.racha > 0) ? gan.racha + 1 : 1;
            per.racha = (per.racha < 0) ? per.racha - 1 : -1;
            if (per.hp <= 0) marcarEliminadoTorneo(t, per);
            t.resultados.push({ ronda: r, ganador: gan.nombre, perdedor: per.nombre, dano });
        });

        // 👻 IA que se queda sin pareja (descansa) → combate contra el EQUIPO
        // FANTASMA de un humano vivo. El fantasma es una copia: el humano real
        // sigue su propio combate y NO pierde HP. Si la IA pierde, recibe daño
        // (y puede quedar eliminada); si gana, no pierde HP.
        try {
            const humanosVivos = t.participantes.filter(p => p.tipo === 'humano' && !p.eliminado);
            const sueltosIA = (t.sueltos || []).map(id => mapa.get(id)).filter(p => p && p.tipo === 'ia' && !p.eliminado);
            sueltosIA.forEach(ia => {
                if (!humanosVivos.length) return;
                const fantasma = humanosVivos[Math.floor(Math.random() * humanosVivos.length)];
                const boardF = (room.players && room.players[fantasma.id] && Array.isArray(room.players[fantasma.id].board))
                    ? room.players[fantasma.id].board : [];
                const unidadesF = boardF.filter(Boolean).length;
                const pa = ia.nivel * 100 + ia.victorias * 50 + ia.derrotas * 20;
                const pb = fantasma.nivel * 100 + fantasma.victorias * 50 + fantasma.derrotas * 20 + unidadesF * 20;
                const ganaIA = Math.random() < (pa / (pa + pb || 1));

                if (ganaIA) {
                    ia.estadoRonda = 'win';
                    ia.victorias++;
                    ia.racha = (ia.racha > 0) ? ia.racha + 1 : 1;
                    // El fantasma es una copia: no se toca el HP del humano real.
                    t.resultados.push({ ronda: r, ganador: ia.nombre, perdedor: fantasma.nombre, dano: 0, fantasma: true });
                    console.log(`👻 [TORNEO ONLINE] ${ia.nombre} gana al EQUIPO FANTASMA de ${fantasma.nombre} (sin daño)`);
                } else {
                    // El daño depende de la ronda y de las unidades vivas del
                    // equipo fantasma (como el daño real de TFT).
                    const vivas = Math.max(1, Math.min(6, unidadesF || 4));
                    const dano = Math.min(20, _danoBaseTorneo(r) + vivas);
                    ia.hp = Math.max(0, ia.hp - dano);
                    ia.danoRonda = dano;
                    ia.estadoRonda = 'loss';
                    ia.derrotas++;
                    ia.racha = (ia.racha < 0) ? ia.racha - 1 : -1;
                    if (ia.hp <= 0) marcarEliminadoTorneo(t, ia);
                    t.resultados.push({ ronda: r, ganador: fantasma.nombre, perdedor: ia.nombre, dano, fantasma: true });
                    console.log(`👻 [TORNEO ONLINE] ${ia.nombre} pierde contra el EQUIPO FANTASMA de ${fantasma.nombre} (-${dano} HP)`);
                }
            });
        } catch (e) { }
    } else {
        // PvE: todos se enfrentan al monstruo, no hay daño entre rivales.
        // Todas las IA vivas cobran su recompensa (como en 1J).
        t.participantes.forEach(p => {
            if (p.tipo === 'ia' && !p.eliminado) {
                p.estadoRonda = 'win';   // todos ganan al monstruo, como en 1J
                p.victorias++;
            }
        });
        t.resultados.push({ ronda: r, pve: true });
    }

    // Resultado autoritativo de cada combate humano, antes de preparar las
    // nuevas parejas. Los espectadores no aplican el resultado de su replay.
    room._resultadosVisuales = {};
    for (const id of vivosInicio) {
        const h = mapa.get(id);
        if (!h || h.tipo !== 'humano') continue;
        const asig = room._asignaciones?.[id];
        const rival = asig && mapa.get(asig.rivalId);
        const victoria = room._won?.[id] === true;
        const jugadorAntes = room._hpInicioRonda?.[id] ?? h.hp;
        const rivalAntes = rival ? (asig.hp ?? room._hpParticipantesInicioRonda?.[rival.id] ?? rival.hp) : null;
        room._resultadosVisuales[id] = {
            ronda:r, id, victoria, pve, rivalId:rival?.id || null, fantasma:!!asig?.fantasma,
            jugadorAntes, jugadorDespues:h.hp, rivalAntes,
            // Una copia fantasma no pierde la vida del participante real.
            rivalDespues:rival ? (asig.fantasma ? rivalAntes : rival.hp) : null
        };
    }

    // No preparar otro equipo si ya se ha terminado el torneo: conservar
    // exactamente el tablero con el que jugó cada participante.
    const vivos = t.participantes.filter(p => !p.eliminado);
    if (vivos.length <= 1 || !vivos.some(p => p.tipo === 'humano')) return;

    const nivelJugadorMax = Math.max(1, ...vivos.filter(p => p.tipo === 'humano').map(p => p.nivel || 1));
    for (const p of vivos) {
        if (p.tipo !== 'ia') continue;
        let ingreso = 0;
        if (r > 1) {
            ingreso = 5 + Math.min(3, Math.floor(p.oro / 10));
            const racha = p.racha || 0;
            if (racha >= 5) ingreso += 3;
            else if (racha >= 3) ingreso += 2;
            else if (racha >= 2) ingreso += 1;
            else if (racha <= -4) ingreso += 2;
            else if (racha <= -2) ingreso += 1;
            ingreso += Math.max(0, nivelJugadorMax - p.nivel);
            if (p.estadoRonda === 'win') ingreso++;
        }
        try {
            room._motorCPU.avanzar(p, r + 1, ingreso);
        } catch (e) {
            console.error('[CPU ONLINE] Error preparando ' + p.nombre + ' R' + (r+1), e);
        }
    }

    t.ronda = r + 1;
    emparejarTorneoOnline(room);
}

// ¿Está eliminado este humano? (modo espectador)
function _humanoEliminado(room, pid) {
    const t = room.torneo;
    if (!t) return false;
    const p = (t.participantes || []).find(x => x.id === pid);
    return !!(p && p.eliminado);
}

// Marca a alguien como eliminado guardando el orden de caída
function marcarEliminadoTorneo(t, p) {
    if (!t || !p || p.eliminado) return;
    p.eliminado = true;
    t._contadorElim = (t._contadorElim || 0) + 1;
    p.orden = t._contadorElim;
}

// Instantánea de la última formación con la que cada humano entró en combate.
// No se vuelve a actualizar al quedar eliminado, ni se borra al salir de la sala.
function _guardarEquipoHistorial(room, pid, jugador, ronda) {
    if (!jugador) return;
    if (!room._equiposHistorial) room._equiposHistorial = Object.create(null);
    const copia = datos => Array.isArray(datos) ? JSON.parse(JSON.stringify(datos)) : [];
    room._equiposHistorial[pid] = {
        board: copia(jugador.board), bench: copia(jugador.bench), baul: copia(jugador.baul),
        nivel: Number(jugador.nivel) || 1, ronda: Number(ronda) || 1
    };
}

// Si los dos humanos han caído → fin del torneo (opción A)
function finalizarTorneoSiProcede(room) {
    const t = room.torneo;
    if (!t || t.finalizado) return;
    const vivosHumanos = (t.participantes || []).filter(p => p.tipo === 'humano' && !p.eliminado);
    const vivosTotales = (t.participantes || []).filter(p => !p.eliminado);
    // Opción A: el torneo acaba cuando ya no queda ningún humano vivo,
    // o cuando solo queda UN participante vivo (ese gana el torneo).
    // Así, si un humano cae y el otro sigue, la partida continúa con el que
    // queda vivo (el caído pasa a espectador).
    if (vivosHumanos.length > 0 && vivosTotales.length > 1) return;

    t.finalizado = true;
    const vivos = (t.participantes || []).filter(p => !p.eliminado).sort((a, b) => b.hp - a.hp);
    const caidos = (t.participantes || []).filter(p => p.eliminado).sort((a, b) => (b.orden || 0) - (a.orden || 0));
    const orden = vivos.concat(caidos);
    t.posiciones = orden.map((p, i) => {
        const pl = room.players[p.id] || null;
        const ultimo = p.tipo === 'humano' && room._equiposHistorial && room._equiposHistorial[p.id];
        const eq = ultimo || pl || {};
        return {
            pos: i + 1, id: p.id, nombre: p.nombre, tipo: p.tipo, avatar: p.avatar,
            hp: Math.max(0, p.hp),
            nivel: ultimo ? ultimo.nivel : (p.nivel || 1),
            seed: p.seed || 0,                 // semilla estable del equipo de IA
            board: p.tipo === 'ia' ? p.board : (Array.isArray(eq.board) ? eq.board : []),
            bench: p.tipo === 'ia' ? p.bench : (eq.bench || []),
            baul: p.tipo === 'ia' ? p.baul : (eq.baul || []),
            equipoRonda: ultimo ? ultimo.ronda : (p.equipoRonda || t.ronda)
        };
    });

    broadcast(room, { type: 'torneoFin', round: room.round || t.ronda, torneo: t, posiciones: t.posiciones, resultadosCombate: room._resultadosVisuales || {} });
}

function send(res, obj, code) {
    try { res.writeHead(code || 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
    catch (e) { try { res.end(); } catch (_) { } }
}
function broadcast(room, obj) {
    const payload = `data: ${JSON.stringify(obj)}\n\n`;
    for (const client of room.clients) { try { client.write(payload); } catch (e) { } }
}
function readBody(req, cb) {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 2e6) req.destroy(); });
    req.on('end', () => { try { cb(JSON.parse(data || '{}')); } catch (e) { cb({}); } });
}
function cookieVal(req, name) {
    const raw = req.headers.cookie || '';
    for (const part of raw.split(';')) {
        const i = part.indexOf('=');
        if (i < 0) continue;
        if (part.slice(0, i).trim() === name) {
            const v = part.slice(i + 1).trim();
            try { return decodeURIComponent(v); } catch (e) { return v; }
        }
    }
    return '';
}

function adminAuthorized(req, url) {
    if (!ADMIN_KEY) return true;
    const clave = (url.searchParams.get('admin') || '').trim();
    return (clave === ADMIN_KEY) || (cookieVal(req, 'pktft_admin') === ADMIN_KEY);
}

function adminState() {
    const now = Date.now();
    const out = [];
    for (const [code, room] of rooms) {
        const players = Object.entries(room.players).map(([pid, pl]) => ({
            pid,
            name: pl.name || 'Jugador',
            avatar: pl.avatar || null,
            hp: (typeof pl.hp === 'number') ? pl.hp : null,
            nivel: (typeof pl.nivel === 'number') ? pl.nivel : null,
            round: (typeof pl.round === 'number') ? pl.round : null,
            ready: !!pl.ready,
            online: (now - (pl.lastSeen || 0)) < ONLINE_MS,
            segundos: Math.max(0, Math.floor((now - (pl.joinedAt || now)) / 1000)),
            vistoHace: Math.max(0, Math.round((now - (pl.lastSeen || 0)) / 1000))
        }));
        if (!players.length) continue;
        players.sort((a, b) => (b.online - a.online) || (b.segundos - a.segundos));
        const online = players.filter(p => p.online).length;
        out.push({ code, round: room.round || 1, phase: room.phase || 'prep', online, total: players.length, players });
    }
    out.sort((a, b) => (b.online - a.online) || (b.total - a.total));
    return { now, rooms: out, activos: out.reduce((n, r) => n + r.online, 0) };
}

function adminPage() {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pokémon TFT — Jugadores</title>
<style>
  *{box-sizing:border-box} body{margin:0;padding:20px;background:#070c16;color:#e6eefc;font-family:Inter,system-ui,sans-serif}
  h1{font-size:1.2rem;margin:0 0 4px} .sub{color:#8fb0d6;font-size:.82rem;margin-bottom:16px}
  .room{background:#0f172a;border:1px solid #2a4066;border-radius:12px;padding:12px;margin-bottom:14px}
  .room h2{font-size:.9rem;margin:0 0 8px;color:#7fd4ff;display:flex;justify-content:space-between}
  table{width:100%;border-collapse:collapse;font-size:.82rem}
  th{text-align:left;color:#6b8aaa;font-weight:600;padding:6px 8px;border-bottom:1px solid #1d2c47}
  td{padding:7px 8px;border-bottom:1px solid #13203a}
  tr:last-child td{border-bottom:none}
  .on{color:#4ade80;font-weight:700} .off{color:#6b8aaa}
  .hp{color:#f87171} .r{color:#fbbf24;font-weight:700}
  .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
</style></head><body>
  <h1>🕵️ Jugadores en vivo</h1>
  <div class="sub" id="sub">Cargando…</div>
  <div id="list"></div>
<script>
function fmt(s){var h=Math.floor(s/3600),m=Math.floor((s%3600)/60),x=s%60;return (h?h+'h ':'')+(m?m+'m ':'')+x+'s';}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
async function tick(){
  try{
    var r=await fetch('/api/admin',{cache:'no-store'});
    if(!r.ok) throw new Error('HTTP '+r.status);
    var d=await r.json();
    document.getElementById('sub').textContent=d.activos+' jugador(es) conectados ahora · actualizado '+new Date().toLocaleTimeString();
    var html='';
    if(!d.rooms.length) html='<div class="sub">Nadie conectado todavía.</div>';
    d.rooms.forEach(function(room){
      html+='<div class="room"><h2><span>Sala '+esc(room.code)+'</span><span>Ronda '+room.round+'</span></h2><table><thead><tr><th>Estado</th><th>Nick</th><th>Ronda</th><th>Nivel</th><th>HP</th><th>Tiempo jugado</th><th>Últ. señal</th></tr></thead><tbody>';
      room.players.forEach(function(p){
        var on=p.online;
        html+='<tr><td><span class="dot" style="background:'+(on?'#4ade80':'#4a5a72')+'"></span><span class="'+(on?'on':'off')+'">'+(on?'Jugando':'Desconectado')+'</span></td>'+
          '<td><b>'+esc(p.name)+'</b></td>'+
          '<td class="r">'+(p.round!=null?p.round:'—')+'</td>'+
          '<td>'+(p.nivel!=null?p.nivel:'—')+'</td>'+
          '<td class="hp">'+(p.hp!=null?p.hp:'—')+'</td>'+
          '<td>'+fmt(p.segundos)+'</td>'+
          '<td class="off">'+(on?'ahora':'hace '+p.vistoHace+'s')+'</td></tr>';
      });
      html+='</tbody></table></div>';
    });
    document.getElementById('list').innerHTML=html;
  }catch(e){
    document.getElementById('sub').textContent='Error cargando datos: '+e.message;
  }
}
tick(); setInterval(tick, 2500);
</script></body></html>`;
}

function loginPage(res, mensaje, modo) {
    const esAdmin = (modo === 'admin');
    const param = esAdmin ? 'admin' : 'clave';
    const titulo = esAdmin ? '🕵️ Administración' : '🔒 Pokémon TFT';
    const texto = esAdmin ? 'Introduce la clave de administrador.' : 'Acceso privado. Introduce la clave que te ha pasado el organizador.';
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pokémon TFT — Acceso privado</title>
<style>
  *{box-sizing:border-box} body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 20%,#15315c,#070c16 70%);font-family:Inter,system-ui,sans-serif;color:#e6eefc}
  .card{width:92%;max-width:420px;background:#0f172a;border:1px solid #2a4066;border-radius:18px;padding:28px;text-align:center;
  box-shadow:0 20px 60px rgba(0,0,0,.55)}
  h1{font-size:1.25rem;margin:0 0 6px} p{color:#8fb0d6;font-size:.85rem;margin:0 0 18px}
  input{width:100%;padding:12px;border-radius:10px;border:1px solid #2a4066;background:#0b1626;color:#fff;font-size:1rem;margin-bottom:10px}
  button{width:100%;padding:12px;border:none;border-radius:10px;font-weight:800;cursor:pointer;
  background:linear-gradient(180deg,#2f6bd8,#1f4fa8);color:#fff}
  .err{color:#f87171;font-size:.82rem;margin-bottom:10px}
</style></head><body>
  <form class="card" onsubmit="event.preventDefault();var v=document.getElementById('k').value.trim();if(v)location.href='${esAdmin ? '/admin?admin=' : '/?clave='}'+encodeURIComponent(v);">
    <h1>${titulo}</h1>
    <p>${texto}</p>
    ${mensaje ? `<div class="err">${mensaje}</div>` : ''}
    <input id="k" type="password" placeholder="Clave de acceso" autofocus autocomplete="current-password">
    <button type="submit">Entrar</button>
  </form>
</body></html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
}

// ============================================================
// 📦 CACHÉ Y COMPRESIÓN DE ESTÁTICOS
// Antes todo iba con `no-store`: cada visita descargaba ~22 MB
// otra vez (fondos, sprites, JS...). Ahora:
//   · HTML  -> no-store; bundles con ?v=<hash compilado>, otros JS/CSS con ?v=<commit>
//   · JS/CSS -> 7 días (la URL cambia en cada deploy, así no se queda viejo)
//   · imágenes/sonidos/fuentes -> 7 días
//   · JS/CSS/HTML/SVG/JSON -> brotli o gzip (bundle minificado: ~265 KB en br)
// ============================================================
const COMPRIMIBLES = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt']);
const gzipCache = new Map(); // fp -> { mtimeMs, size, gz }
const brCache = new Map();   // fp -> { mtimeMs, size, br }

function cacheHeaderFor(ext, fp) {
    if (ext === '.html') return 'no-store';
    if (path.basename(fp || '').toLowerCase() === 'sw.js') return 'no-cache';
    if (fp && fp.includes(path.join('assets', 'backgrounds') + path.sep)) return 'no-cache';
    if (ext === '.js' || ext === '.css') return 'public, max-age=604800';
    return 'public, max-age=604800'; // imágenes, audio, fuentes
}

function gzipDeCache(fp, buf) {
    let mtimeMs = 0;
    try { mtimeMs = fs.statSync(fp).mtimeMs; } catch (e) { }
    const hit = gzipCache.get(fp);
    if (hit && hit.mtimeMs === mtimeMs && hit.size === buf.length) return hit.gz;
    const gz = zlib.gzipSync(buf, { level: 6 });
    gzipCache.set(fp, { mtimeMs, size: buf.length, gz });
    return gz;
}

// Brotli: mejor ratio que gzip (~15-20% menos). Se cachea por archivo.
function brotliDeCache(fp, buf) {
    let mtimeMs = 0;
    try { mtimeMs = fs.statSync(fp).mtimeMs; } catch (e) { }
    const hit = brCache.get(fp);
    if (hit && hit.mtimeMs === mtimeMs && hit.size === buf.length) return hit.br;
    const br = zlib.brotliCompressSync(buf, {
        params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 10,
            [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length
        }
    });
    brCache.set(fp, { mtimeMs, size: buf.length, br });
    return br;
}

// Sirve un .br/.gz pregenerado en el build si es más reciente que el original.
function servirPrecomprimido(res, req, base, fp, ext) {
    if (ext === '.html') return false; // el HTML se transforma en memoria
    try {
        const stFp = fs.statSync(fp);
        const acepta = String(req.headers['accept-encoding'] || '');
        const candidatos = [];
        if (/\bbr\b/.test(acepta)) candidatos.push({ sufijo: '.br', enc: 'br' });
        if (/\bgzip\b/.test(acepta)) candidatos.push({ sufijo: '.gz', enc: 'gzip' });
        for (const c of candidatos) {
            const f = fp + c.sufijo;
            if (!fs.existsSync(f)) continue;
            if (fs.statSync(f).mtimeMs < stFp.mtimeMs) continue;
            const datos = fs.readFileSync(f);
            res.writeHead(200, { ...base, 'Content-Encoding': c.enc, 'Content-Length': datos.length });
            if (req.method === 'HEAD') { res.end(); return true; }
            res.end(datos);
            return true;
        }
    } catch (e) { }
    return false;
}

function serveStatic(req, res, pathname) {
    let rel = decodeURIComponent(pathname);
    if (rel === '/') rel = '/index.html';
    if (rel === '/online' || rel === '/online/') rel = '/online.html';
    const fp = path.normalize(path.join(ROOT, rel));
    if (fp !== ROOT && !fp.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    fs.readFile(fp, (err, buf) => {
        if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404'); return; }
        const ext = path.extname(fp).toLowerCase();

        // Mantener el hash que genera build-bundle.js para los dos bundles.
        // Es el identificador real que el menú compara con /api/version.
        // Los demás JS/CSS conservan el cache-busting por commit de siempre.
        if (ext === '.html') {
            let s = buf.toString('utf8').replace(
                /(\b(?:src|href)=")((?:js|css)\/[^"#]+\.(?:js|css))(\?[^"]*)?(")/g,
                (m, pre, url, query, post) => {
                    const esBundle = url === 'js/bundle.js' || url === 'css/bundle.css';
                    if (esBundle && /^\?v=[a-f0-9]{10}$/i.test(query || '')) return m;
                    return pre + url + '?v=' + encodeURIComponent(COMMIT) + post;
                }
            );
            if (path.basename(fp) === 'index.html') {
                const meta = '<meta name="arena-revision" content="' + REVISION_TERRENOS + '" />';
                if (/<meta name="arena-revision" content="[^"]*"\s*\/?\s*>/.test(s)) {
                    s = s.replace(/<meta name="arena-revision" content="[^"]*"\s*\/?\s*>/, meta);
                } else s = s.replace('<head>', '<head>\n    ' + meta);
            }
            buf = Buffer.from(s, 'utf8');
        }
        const base = {
            'Content-Type': MIME[ext] || 'application/octet-stream',
            'Cache-Control': cacheHeaderFor(ext, fp),
            'Vary': 'Accept-Encoding',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer',
            'X-Frame-Options': 'SAMEORIGIN'
        };
        const ae = String(req.headers['accept-encoding'] || '');
        const aceptaGzip = /\bgzip\b/.test(ae);
        const aceptaBr = /\bbr\b/.test(ae);
        if (COMPRIMIBLES.has(ext) && buf.length > 1024) {
            // 1º ficheros precomprimidos en el build (.br / .gz)
            if (servirPrecomprimido(res, req, base, fp, ext)) return;
            // 2º compresión al vuelo (cacheada)
            if (aceptaBr) {
                const br = brotliDeCache(fp, buf);
                res.writeHead(200, { ...base, 'Content-Encoding': 'br', 'Content-Length': br.length });
                if (req.method === 'HEAD') { res.end(); return; }
                res.end(br);
                return;
            }
            if (aceptaGzip) {
                const gz = gzipDeCache(fp, buf);
                res.writeHead(200, { ...base, 'Content-Encoding': 'gzip', 'Content-Length': gz.length });
                if (req.method === 'HEAD') { res.end(); return; }
                res.end(gz);
                return;
            }
        }
        res.writeHead(200, { ...base, 'Content-Length': buf.length });
        if (req.method === 'HEAD') { res.end(); return; }
        res.end(buf);
    });
}

const social = require('./social-store');

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;

    // Social (presencia / solicitudes de amistad) sin ntfy
    if (p.indexOf('/api/social') === 0) {
        social.handle(req, res, url).catch(function () {
            try { res.writeHead(500); res.end('{}'); } catch (e) { }
        });
        return;
    }

    // Panel de administración: si hay ADMIN_KEY, se entra con /admin?admin=CLAVE
    const adminOk = ADMIN_KEY && ((url.searchParams.get('admin') || '').trim() === ADMIN_KEY || cookieVal(req, 'pktft_admin') === ADMIN_KEY);

    // -------- 🔒 Puerta de acceso privada (solo si ACCESS_KEY está definida) --------
    const _esRutaAdmin = (p === '/admin' || p === '/admin/' || p === '/api/admin');
    if (ACCESS_KEY && !adminOk && !_esRutaAdmin) {
        const clave = (url.searchParams.get('clave') || url.searchParams.get('k') || '').trim();
        const okCookie = (cookieVal(req, 'pktft_key') === ACCESS_KEY);
        if (!okCookie) {
            if (clave && clave !== ACCESS_KEY) { loginPage(res, 'Clave incorrecta. Revísala e inténtalo otra vez.'); return; }
            if (!clave) { loginPage(res, ''); return; }
            // Clave correcta → guardar cookie 30 días y limpiar la clave de la URL
            const q = new URLSearchParams(url.search);
            q.delete('clave'); q.delete('k');
            const qs = q.toString();
            res.writeHead(302, {
                'Set-Cookie': `pktft_key=${encodeURIComponent(ACCESS_KEY)}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax`,
                'Location': p + (qs ? ('?' + qs) : ''),
                'Cache-Control': 'no-store'
            });
            res.end();
            return;
        }
    }

    // -------- 🏷️ Versión desplegada --------
    if (p === '/api/version') {
        send(res, {
            ok: true,
            version: APP_VERSION,
            commit: COMMIT,
            build: compilacionDesplegada(),
            terrenos: REVISION_TERRENOS,
            branch: BRANCH,
            bootedAt: BOOT_AT,
            now: Date.now(),
            uptimeSeg: Math.floor((Date.now() - BOOT_AT) / 1000),
            env: process.env.RENDER ? 'render' : 'local'
        });
        return;
    }

    // -------- 🕵️ Admin: jugadores en vivo / tiempo jugado --------
    if (p === '/admin' || p === '/admin/') {
        if (!adminAuthorized(req, url)) { loginPage(res, '', 'admin'); return; }
        const claveAdmin = (url.searchParams.get('admin') || '').trim();
        if (ADMIN_KEY && claveAdmin === ADMIN_KEY && cookieVal(req, 'pktft_admin') !== ADMIN_KEY) {
            res.writeHead(302, {
                'Set-Cookie': `pktft_admin=${encodeURIComponent(ADMIN_KEY)}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax`,
                'Location': '/admin', 'Cache-Control': 'no-store'
            });
            res.end(); return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(adminPage());
        return;
    }
    if (p === '/api/admin') {
        if (!adminAuthorized(req, url)) { send(res, { ok: false, error: 'no autorizado' }, 401); return; }
        send(res, { ok: true, ...adminState() });
        return;
    }

    // -------- SSE: canal de eventos de la sala --------
    if (p === '/api/events') {
        const code = url.searchParams.get('room');
        const pid = url.searchParams.get('pid');
        if (!code || !pid) { res.writeHead(400); res.end('room/pid required'); return; }
        const room = getRoom(code);
        if (!room.players[pid]) { send(res, { ok: false, error: 'no join' }, 403); return; }
        res.writeHead(200, {
            'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache',
            'Connection': 'keep-alive', 'Access-Control-Allow-Origin': '*'
        });
        res.write(': connected\n\n');
        room.clients.add(res);
        res.write(`data: ${JSON.stringify({ type: 'state', ...roomState(room) })}\n\n`);
        const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) { } }, 15000);
        req.on('close', () => { clearInterval(ping); room.clients.delete(res); });
        return;
    }

    // -------- POST: unirse --------
    if (p === '/api/join' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!pid || /^ia[0-9]+$/i.test(pid)) { send(res, { ok: false, error: 'pid' }, 400); return; }
            const _esNuevoJugador = !room.players[pid];
            // Una reconexión con el mismo PID nunca reinicia un torneo.
            if (_esNuevoJugador && room.started) {
                send(res, { ok: false, error: 'La partida ya ha empezado' }, 409); return;
            }
            if (_esNuevoJugador) {
                // Solo en el lobby se pueden liberar plazas de clientes ausentes.
                const ahora = Date.now();
                Object.keys(room.players).forEach(k => {
                    const pl = room.players[k];
                    if (pl.lastSeen && ahora - pl.lastSeen > 30000) delete room.players[k];
                });
                if (Object.keys(room.players).length >= MAX_HUMANOS) {
                    send(res, { ok: false, error: 'Sala llena (4 jugadores)' }, 409); return;
                }
                room.players[pid] = { name: nombreSeguro(body.name), avatar: body.avatar || 'rojo', mapa: mapaOnlineSeguro(body.mapa),
                    ready: false, team: null, joinedAt: ahora, lastSeen: ahora, round: null };
                // La composición aún no es definitiva: CPUs dinámicas hasta ocho.
                room.torneo = Object.keys(room.players).length >= MIN_HUMANOS ? crearTorneoOnline(room) : null;
            } else {
                if (body.name) room.players[pid].name = nombreSeguro(body.name);
                if (body.avatar) room.players[pid].avatar = body.avatar;
                if (body.mapa != null) room.players[pid].mapa = mapaOnlineSeguro(body.mapa);
                room.players[pid].lastSeen = Date.now();
            }
            if (!room.host || !room.players[room.host]) room.host = pid;
            actualizarParticipanteHumano(room, pid, body.name, body.avatar);
            // Aviso en el chat cuando alguien entra en la sala
            if (_esNuevoJugador) {
                _chatSistema(room, nombreSeguro(body.name) + ' se ha unido a la sala');
            }


            broadcast(room, { type: 'state', ...roomState(room) });
            send(res, { ok: true, room: String(body.room || '').toUpperCase(), ...roomState(room) });
        });
        return;
    }

    // -------- POST: salir de la sala (lobby) --------
    if (p === '/api/leave' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            const _nombreSale = (pid && room.players[pid]) ? room.players[pid].name : '';
            if (pid && room.players[pid]) {
                // Si aún no combatió, preservar la formación propia al abandonar.
                if (room.started && !(room._equiposHistorial && room._equiposHistorial[pid])) {
                    _guardarEquipoHistorial(room, pid, room.players[pid], room.round);
                }
                delete room.players[pid];
            }
            if (_nombreSale) {
                try { _chatSistema(room, _nombreSale + ' ha salido de la sala'); } catch (e) { }
            }
            if (!room.host || !room.players[room.host]) {
                const resto = Object.keys(room.players);
                room.host = resto.length ? resto[0] : null;
            }
            if (Object.keys(room.players).length === 0) {
                _cancelarAutoPrep(room);
                if (room._autoFinTimer) clearTimeout(room._autoFinTimer);
                room.phase = 'ended';
                room.started = false;
                room.prepUntil = 0;
                rooms.delete(String(body.room || '').toUpperCase());
            } else if (room.started && room.torneo) {
                // Una salida voluntaria elimina a ese participante, no a toda la sala.
                const participante = room.torneo.participantes.find(x => x.id === pid);
                if (participante && !room.torneo.finalizado && !participante.eliminado) {
                    participante.hp = 0;
                    marcarEliminadoTorneo(room.torneo, participante);
                }
                finalizarTorneoSiProcede(room);
                if (room.torneo.finalizado) {
                    room.phase = 'ended';
                    room.prepUntil = 0;
                    _cancelarAutoPrep(room);
                    if (room._autoFinTimer) { clearTimeout(room._autoFinTimer); room._autoFinTimer = null; }
                } else if (room.phase === 'prep') {
                    emparejarTorneoOnline(room);
                    _resolverRondaPrep(room);
                } else if (room.phase === 'combat') {
                    _cerrarRondaServidor(room);
                }
            } else {
                room.round = 1;
                room.phase = 'prep';
                room.started = false;
                room.torneo = Object.keys(room.players).length >= MIN_HUMANOS ? crearTorneoOnline(room) : null;
                _cancelarAutoPrep(room);
                room.done = {}; room.matchHp = {}; room._won = {}; room._vivas = {}; room._resultadosVisuales = {}; room._resolucionActual = null;
            }
            broadcast(room, { type: 'state', ...roomState(room) });
            send(res, { ok: true });
        });
        return;
    }

    // -------- Resolver la ronda cuando todos estan listos (o por tiempo) --------
    function _resolverRondaPrep(room) {
        if (!room || !room.started || room.phase !== 'prep') return false;
        const pids = Object.keys(room.players);
        const pidsActivos = pids.filter(x => !_humanoEliminado(room, x));
        if (pidsActivos.length === 0) return false;
        if (!pidsActivos.every(x => room.players[x].ready)) return false;
        _cancelarAutoPrep(room);
            room.started = true;
            room.phase = 'combat';
            room.prepUntil = 0;
            const r = room.round || 1;
            const pve = _esRondaPvETorneo(r);
            room._roundType = pve ? 'pve' : 'pvp';
            const boards = {}, jugadores = {};
            room._hpInicioRonda = {};
            room._hpParticipantesInicioRonda = Object.fromEntries((room.torneo?.participantes || []).map(p => [p.id, p.hp]));
            room._resultadosVisuales = {};
            pids.forEach(x => {
                const pl = room.players[x];
                const pt = (room.torneo && room.torneo.participantes || []).find(p => p.id === x);
                const hp = typeof pl.hp === 'number' ? pl.hp : 50;
                room._hpInicioRonda[x] = hp;
                const colocacionInicial = pidsActivos.includes(x) ? colocarInicialOnline(room, pl) : null;
                pl._colocacionInicial = colocacionInicial;
                boards[x] = pl.board || [];
                jugadores[x] = { id: x, nombre: pl.name, avatar: pl.avatar, mapa: mapaOnlineSeguro(pl.mapa), hp,
                    nivel: pl.nivel, racha: pl.racha, oro: pl.oro, xp: pl.xp,
                    board: boards[x], bench: pl.bench || [], baul: pl.baul || [], colocacionInicial,
                    eliminado: !!(pt && pt.eliminado) };
                if (pidsActivos.includes(x)) _guardarEquipoHistorial(room, x, jugadores[x], r);
            });

            // 🏆 ¿Contra quién juega cada humano? (rival del torneo)
            const asignaciones = {};
            try {
                if (room.torneo && room.torneo.rivales) {
                    pidsActivos.forEach(hpid => {
                        const rid = room.torneo.rivales[hpid];
                        const rv = (room.torneo.participantes || []).find(p => p.id === rid);
                        if (!rv) return;
                        // Semilla del PROPIO participante: equipo estable
                        // en todas las rondas y en ambos clientes.
                        const seed = rv.seed || 1;
                        asignaciones[hpid] = {
                            tipo: rv.tipo, rivalId: rv.id, nombre: rv.nombre, avatar: rv.avatar,
                            nivel: rv.nivel || 1, seed, hp: rv.tipo === 'humano' ? room._hpInicioRonda[rv.id] : rv.hp, racha: rv.racha, oro: rv.oro, estrategia: rv.estrategia,
                            ...(rv.tipo === 'ia' ? {board: rv.board, bench: rv.bench, baul: rv.baul, equipoRonda: rv.equipoRonda} : {})
                        };
                    });
                }
                // Si un humano no tiene pareja (numero impar de vivos), se
                // le empareja con un rival FANTASMA pero real: se usa el
                // equipo de otro participante que siga en la partida (misma
                // semilla que en su combate real), nunca un equipo inventado.
                if (!pve) {
                    const vivos = (room.torneo && Array.isArray(room.torneo.participantes))
                        ? room.torneo.participantes.filter(p => p && !p.eliminado)
                        : [];
                    pidsActivos.forEach(hpid => {
                        if (asignaciones[hpid]) return;
                        const usados = Object.keys(asignaciones).map(k => asignaciones[k] && asignaciones[k].rivalId);
                        let cands = vivos.filter(p => p.id !== hpid);
                        const ultimo = room.torneo._ultimoRival && room.torneo._ultimoRival[hpid];
                        const alternos = cands.filter(p => p.id !== ultimo);
                        if (alternos.length) cands = alternos;
                        const libres = cands.filter(p => usados.indexOf(p.id) === -1);
                        if (libres.length) cands = libres;
                        if (!cands.length) cands = vivos.slice();
                        const rv = cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
                        if (rv && room.torneo) {
                            const ult = room.torneo._ultimoRival || (room.torneo._ultimoRival = {});
                            const hist = room.torneo._historialRivales || (room.torneo._historialRivales = {});
                            ult[hpid] = rv.id;
                            (hist[hpid] = hist[hpid] || []).push(rv.id);
                        }
                        if (rv) {
                            asignaciones[hpid] = {
                                tipo: rv.tipo, rivalId: rv.id, nombre: rv.nombre, avatar: rv.avatar,
                                nivel: rv.nivel || Math.max(2, Math.min(8, room.round || 2)),
                                seed: rv.seed || 1, fantasma: true, hp: rv.tipo === 'humano' ? room._hpInicioRonda[rv.id] : rv.hp, racha: rv.racha, oro: rv.oro, estrategia: rv.estrategia,
                                ...(rv.tipo === 'ia' ? {board: rv.board, bench: rv.bench, baul: rv.baul, equipoRonda: rv.equipoRonda} : {})
                            };
                        } else {
                            asignaciones[hpid] = {
                                tipo: 'ia', rivalId: null, nombre: 'Rival Fantasma', avatar: 'rojo',
                                nivel: Math.max(2, Math.min(8, room.round || 2)),
                                seed: 7919 + (room.round || 1), fantasma: true, board: [], bench: [], baul: []
                            };
                        }
                    });
                }
            } catch (e) { }

            room._asignaciones = asignaciones;
            room._resolucionActual = { type: 'resolve', round: r, roundType: pve ? 'pve' : 'pvp', boards, jugadores, players: pids, asignaciones };
            broadcast(room, room._resolucionActual);
            // Si algun jugador no termina la ronda, se cierra sola pasado un tiempo
            try {
                if (room._autoFinTimer) { clearTimeout(room._autoFinTimer); room._autoFinTimer = null; }
                room._autoFinTimer = setTimeout(function () {
                    room._autoFinTimer = null;
                    if (!room || room.phase !== 'combat') return;
                    try { _cerrarRondaServidor(room, true); } catch (e) { }
                }, AUTO_FIN_RONDA_SEG * 1000);
            } catch (e) { }
        return true;
    }

    // -------- Cuenta atras del servidor (como en 1 jugador) --------

    function _cancelarAutoPrep(room) {
        if (room && room._autoPrepTimer) {
            clearTimeout(room._autoPrepTimer);
            room._autoPrepTimer = null;
        }
    }

    function _programarAutoPrep(room) {
        if (!room) return;
        _cancelarAutoPrep(room);
        if (room.phase !== 'prep') return;
        // En la sala de espera no hay cuenta atras: la partida empieza cuando
        // los dos pulsan Listo/Jugar.
        if (room.started !== true) return;
        const lista = Object.keys(room.players || {});
        if (!lista.some(x => !_humanoEliminado(room, x))) return;
        const seg = ((room.round || 1) === 1) ? AUTO_PREP_PRIMERA_SEG : AUTO_PREP_SEG;
        room._autoPrepTimer = setTimeout(function () {
            room._autoPrepTimer = null;
            if (room.phase !== 'prep') return;
            Object.keys(room.players || {}).forEach(function (pid) {
                if (room.players[pid]) room.players[pid].ready = true;
            });
            try { broadcast(room, { type: 'state', ...roomState(room) }); } catch (e) { }
            try { _resolverRondaPrep(room); } catch (e) { }
        }, seg * 1000);
    }

    // -------- POST: listo (ambos listos -> resolver ronda) --------
    if (p === '/api/ready' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!room.players[pid]) { send(res, { ok: false, error: 'no join' }, 400); return; }
            if (room.started && (room.phase !== 'prep' || _humanoEliminado(room, pid) ||
                (Number.isInteger(body.round) && body.round !== room.round))) {
                send(res, { ok: true, ignorado: true }); return;
            }
            // Quitar el "Listo" (toggle desde la sala de espera)
            if (body.ready === false) {
                room.players[pid].ready = false;
                room.players[pid].lastSeen = Date.now();
                try { broadcast(room, { type: 'state', ...roomState(room) }); } catch (e) { }
                send(res, { ok: true, ready: false });
                return;
            }
            if (Array.isArray(body.team)) room.players[pid].board = body.team;
            if (Number.isFinite(body.nivel) && body.nivel > 0) room.players[pid].nivel = body.nivel;
            if (Array.isArray(body.bench)) room.players[pid].bench = body.bench;
            if (Array.isArray(body.baul)) room.players[pid].baul = body.baul;
            room.players[pid].ready = true;
            room.players[pid].lastSeen = Date.now();
            actualizarParticipanteHumano(room, pid, room.players[pid].name, room.players[pid].avatar);

            // 🏆 Torneo online: crear si falta y refrescar emparejamiento de la ronda
            if (Object.keys(room.players).length >= MIN_HUMANOS) {
                if (!room.torneo) {
                    crearTorneoOnline(room);
                } else {
                    // (ya existe desde que entró el 2º jugador)
                    if (room.torneo.ronda !== (room.round || 1)) room.torneo.ronda = room.round || 1;
                    if (!room.torneo.parejas || room.torneo.parejas.length === 0) emparejarTorneoOnline(room);
                }
            }

            broadcast(room, { type: 'state', ...roomState(room) });
            // Con la partida ya empezada, cuando estan todos listos se resuelve la ronda.
            if (room.started === true) _resolverRondaPrep(room);

            send(res, { ok: true });
        });
        return;
    }


    // -------- Cerrar la ronda (cuando ambos reportan o por tiempo) --------
    function _cerrarRondaServidor(room, forzar) {
        if (!room || room.phase !== 'combat') return false;
        if (forzar !== true && !Object.keys(room.players).filter(x => !_humanoEliminado(room, x)).every(x => room.done[x])) return false;
        if (room._autoFinTimer) { clearTimeout(room._autoFinTimer); room._autoFinTimer = null; }
        const pids = Object.keys(room.players);
        const pidsActivos = pids.filter(x => !_humanoEliminado(room, x));
        if (pidsActivos.length === 0) return false;
        // Los que no hayan reportado: se rellena con su ultimo estado conocido
        pidsActivos.forEach(function (x) {
            if (!room.done[x]) {
                room.done[x] = true;
                room._won = room._won || {};
                room._won[x] = false;
                const tab = Array.isArray(room.players[x].board) ? room.players[x].board : [];
                room._vivas = room._vivas || {};
                room._vivas[x] = tab.length || 1;
            }
        });
            // 🏆 Cerrar la ronda del torneo (IA vs IA, HP de los humanos)
            try { simularTorneoOnline(room, room.round || 1); } catch (e) { console.error('[TORNEO ONLINE] Error cerrando ronda', e); }

            // 🏆 Fin del torneo: solo cuando no queda ningún humano vivo
            // o cuando solo queda un participante vivo (opción A).
            try { finalizarTorneoSiProcede(room); } catch (e) { }
            const torneoFinalizado = !!(room.torneo && room.torneo.finalizado);

            room.done = {};
            room.matchHp = room.matchHp || {};
            // HP = la que reporta cada cliente (el juego YA aplicó el daño; no restar otra vez)
            pids.forEach(x => {
                const rep = (typeof room.players[x].hp === 'number') ? room.players[x].hp : room.matchHp[x];
                room.matchHp[x] = (typeof rep === 'number') ? rep : 50;
            });
            room._won = {};
            const hpArr = pids.map(x => ({ pid: x, hp: room.matchHp[x] }));
            const dead = pids.filter(x => room.matchHp[x] <= 0);
            if (torneoFinalizado) {
                // La pantalla final la pinta 'torneoFin' con las 8 posiciones.
                room.phase = 'ended';
            } else if (room.torneo) {
                // 🏆 Modo torneo: si un humano cae, el torneo sigue con el
                // que queda vivo (el caído pasa a espectador).
                room.round = (room.round || 1) + 1;
                room.phase = 'prep';
                room.prepUntil = Date.now() + (((room.round || 1) === 1) ? 10000 : 29000);
                _programarAutoPrep(room);
                pids.forEach(x => { room.players[x].ready = false; room.players[x].hp = room.matchHp[x]; });
                broadcast(room, { type: 'nextRound', round: room.round, hp: hpArr, torneo: room.torneo, prepUntil: room.prepUntil || 0, resultadosCombate: room._resultadosVisuales || {} });
            } else if (dead.length >= 1) {
                room.phase = 'ended';
                const win = (dead.length === 1) ? pids.find(x => x !== dead[0]) : null;
                broadcast(room, { type: 'matchEnd', winner: win, players: pids, hp: hpArr, round: room.round || 1 });
            } else {
                room.round = (room.round || 1) + 1;
                room.phase = 'prep';
                room.prepUntil = Date.now() + (((room.round || 1) === 1) ? 10000 : 29000);
                _programarAutoPrep(room);
                pids.forEach(x => { room.players[x].ready = false; room.players[x].hp = room.matchHp[x]; });
                broadcast(room, { type: 'nextRound', round: room.round, hp: hpArr, torneo: room.torneo, prepUntil: room.prepUntil || 0, resultadosCombate: room._resultadosVisuales || {} });
            }
        return true;
    }

    // -------- POST: empezar la partida (solo el anfitrion, con todos listos) --------
    if (p === '/api/start' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!room.players[pid]) { send(res, { ok: false, error: 'no join' }, 400); return; }
            if (room.host && room.host !== pid) { send(res, { ok: false, error: 'solo el anfitrion puede empezar' }, 403); return; }
            const pidsActivos = Object.keys(room.players).filter(x => !_humanoEliminado(room, x));
            if (room.started) { send(res, { ok: false, error: 'La partida ya ha empezado' }, 409); return; }
            if (pidsActivos.length < MIN_HUMANOS) { send(res, { ok: false, error: 'Se necesitan al menos 2 jugadores' }, 409); return; }
            if (!pidsActivos.every(x => room.players[x].ready)) { send(res, { ok: false, error: 'faltan listos' }, 409); return; }
            crearTorneoOnline(room);
            room.started = true;
            room.phase = 'prep';
            room.prepUntil = Date.now() + (((room.round || 1) === 1) ? 10000 : 29000);
            // El "Listo" de la sala de espera no cuenta para la ronda 1: cada
            // jugador avisa desde el tablero cuando acaba su preparacion.
            Object.keys(room.players).forEach(function (x) { room.players[x].ready = false; });
            _programarAutoPrep(room);
            try { broadcast(room, { type: 'state', ...roomState(room) }); } catch (e) { }
            send(res, { ok: true, prepUntil: room.prepUntil || 0 });
        });
        return;
    }

    // -------- POST: fin de ronda (ambos reportan -> siguiente ronda o fin) --------
    if (p === '/api/roundEnd' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!room.players[pid]) { send(res, { ok: false }, 400); return; }
            if (!room.started || room.phase !== 'combat' || _humanoEliminado(room, pid) || room.done[pid] ||
                (Number.isInteger(body.round) && body.round !== room.round)) { send(res, { ok: true, ignorado: true }); return; }
            // 🩸 Guardar el daño real de la ronda (HP anterior - HP reportado)
            const hpAnterior = (room._hpInicioRonda && room._hpInicioRonda[pid] != null) ? room._hpInicioRonda[pid] : room.players[pid].hp;
            if (typeof body.hp === 'number') room.players[pid].hp = body.hp;
            room._danoReportado = room._danoReportado || {};
            room._danoReportado[pid] = (typeof hpAnterior === 'number' && typeof body.hp === 'number')
                ? Math.max(0, hpAnterior - body.hp) : 0;
            room.done = room.done || {}; room.done[pid] = true;
            room._won = room._won || {}; room._won[pid] = (body.won === true);
            room._vivas = room._vivas || {}; room._vivas[pid] = Number.isFinite(body.vivas) ? Math.max(0, Math.min(20, Math.floor(body.vivas))) : 1;
            _cerrarRondaServidor(room);
            send(res, { ok: true });
        });
        return;
    }

    // -------- POST: sincronizar tablero/HP/identidad --------
    if (p === '/api/evolution' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!room.players[pid]) { send(res, {ok:false, error:'no join'}, 403); return; }
            const recibidos = registrarEvolucionesOnline(room, pid, body.eventos);
            if (recibidos.length) broadcast(room, {type:'state', ...roomState(room)});
            send(res, {ok:true, recibidos, ronda:room.round});
        });
        return;
    }

    if (p === '/api/board' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!pid) { send(res, { ok: false, error: 'pid' }, 400); return; }
            if (!room.players[pid]) { send(res, { ok: false, error: 'no join' }, 403); return; }
            const pl = room.players[pid];
            pl.lastSeen = Date.now();
            if (!pl.joinedAt) pl.joinedAt = Date.now();
            if (_humanoEliminado(room, pid)) { send(res, { ok: true, espectador: true }); return; }
            if (body.name) pl.name = nombreSeguro(body.name);
            if (body.avatar) pl.avatar = body.avatar;
            if (body.mapa != null) pl.mapa = mapaOnlineSeguro(body.mapa);
            if (typeof body.hp === 'number' && !_humanoEliminado(room, pid) && !(room.phase === 'combat' && room.done?.[pid]) && (!Number.isInteger(body.round) || body.round >= room.round)) pl.hp = body.hp;
            if (typeof body.nivel === 'number') pl.nivel = body.nivel;
            if (typeof body.xp === 'number') pl.xp = body.xp;
            if (typeof body.racha === 'number') pl.racha = body.racha;
            if (typeof body.oro === 'number') pl.oro = body.oro;
            if (typeof body.round === 'number') pl.round = body.round;
            // No dejar que un heartbeat anterior a resolve deshaga la colocación del servidor.
            const inicialPendiente = room.round === 1 && room.phase === 'combat' && pl._colocacionInicial &&
                (!Array.isArray(body.board) || !body.board.some(Boolean));
            if (!inicialPendiente) {
                if (Array.isArray(body.board)) pl.board = body.board;
                if (Array.isArray(body.bench)) pl.bench = body.bench;
            }
            if (Array.isArray(body.baul)) pl.baul = body.baul;
            actualizarParticipanteHumano(room, pid, body.name, body.avatar);
            broadcast(room, { type: 'state', ...roomState(room) });
            send(res, { ok: true });
        });
        return;
    }

    // -------- POST: resultado --------
    // -------- Mensajes de sistema del chat (union/salida) --------
    function _chatSistema(room, texto) {
        try {
            room.chat = Array.isArray(room.chat) ? room.chat : [];
            const msg = {
                id: 's' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
                sistema: true, pid: '', nick: '', texto: String(texto).slice(0, 160), ts: Date.now()
            };
            room.chat.push(msg);
            if (room.chat.length > 60) room.chat = room.chat.slice(-60);
            try { broadcast(room, { type: 'chat', msg: msg, chat: room.chat.slice(-40) }); } catch (e) { }
        } catch (e) { }
    }

    // -------- POST: mensaje de chat de la sala --------
    if (p === '/api/chat' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            if (!room.players[pid]) { send(res, { ok: false, error: 'no join' }, 403); return; }
            const texto = String(body.texto || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 160);
            if (!texto) { send(res, { ok: false, error: 'vacio' }, 400); return; }
            const nombre = (room.players[pid] && room.players[pid].name) || nombreSeguro(body.name || 'Jugador');
            room.chat = Array.isArray(room.chat) ? room.chat : [];
            const msg = { id: 'c' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), pid: pid, nick: nombre, texto: texto, ts: Date.now() };
            room.chat.push(msg);
            if (room.chat.length > 60) room.chat = room.chat.slice(-60);
            try { broadcast(room, { type: 'chat', msg: msg, chat: room.chat.slice(-40) }); } catch (e) { }
            send(res, { ok: true, msg: msg });
        });
        return;
    }

    if (p === '/api/result' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            const pid = String(body.pid || '');
            room.results[pid] = body.result || null;
            broadcast(room, { type: 'result', pid, result: body.result, results: room.results });
            send(res, { ok: true });
        });
        return;
    }

    // -------- POST: reiniciar ronda --------
    if (p === '/api/reset' && req.method === 'POST') {
        readBody(req, body => {
            const room = getRoom(body.room);
            if (!room.players[String(body.pid || '')]) { send(res, { ok: false, error: 'no join' }, 403); return; }
            room.started = false; room.seed = null; room.results = {};
            room.torneo = null;
            room._equiposHistorial = Object.create(null);
            room._motorCPU = null;
            room.round = 1; room.phase = 'prep';
 _programarAutoPrep(room);
            room.done = {}; room.matchHp = {}; room._won = {}; room._vivas = {}; room._resultadosVisuales = {}; room._resolucionActual = null;
            Object.values(room.players).forEach(pl => { pl.ready = false; pl.team = null; pl.hp = null; pl.board = null; });
            broadcast(room, { type: 'torneoReset' });
            broadcast(room, { type: 'state', ...roomState(room) });
            send(res, { ok: true });
        });
        return;
    }

    if (p === '/api/state') {
        // Presencia: si el cliente se identifica, cuenta como senal de vida
        try {
            const _pidQ = String(url.searchParams.get('pid') || '');
            if (_pidQ) {
                const _roomQ = getRoom(url.searchParams.get('room') || '');
                if (_roomQ.players[_pidQ]) _roomQ.players[_pidQ].lastSeen = Date.now();
            }
        } catch (e) { }
        const room = getRoom(url.searchParams.get('room'));
        send(res, roomState(room));
        return;
    }

    // -------- estáticos --------
    serveStatic(req, res, p);
});

// 🔄 Red de seguridad: regenerar js/bundle.js y css/bundle.css con el
// contenido actual de los archivos fuente. Así, aunque se olvide ejecutar
// `node tools/build-bundle.js`, el servidor sirve siempre la versión buena.
// Si el disco es de solo lectura, se avisa y se usa el bundle ya generado.
try {
    require('child_process').execFileSync(
        process.execPath,
        [path.join(__dirname, 'tools', 'build-bundle.js')],
        { stdio: 'ignore', timeout: 20000 }
    );
    console.log('🔄 Bundle JS/CSS regenerado al arrancar');
} catch (e) {
    console.warn('⚠️ No se pudo regenerar el bundle (se usa el existente):', e.message);
}


// ============================================================
// VIGILANCIA DEL ANFITRION
// Si el anfitrion deja de dar señales (cierra la pestaña, pierde la
// conexion...), el siguiente jugador activo pasa a ser anfitrion.
// ============================================================
const HOST_TIMEOUT_MS = Math.max(10000, Number(process.env.HOST_TIMEOUT_MS || 25000) || 25000);

function _chatSistemaRoom(room, texto) {
    try {
        room.chat = Array.isArray(room.chat) ? room.chat : [];
        const msg = {
            id: 's' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            sistema: true, pid: '', nick: '', texto: String(texto).slice(0, 160), ts: Date.now()
        };
        room.chat.push(msg);
        if (room.chat.length > 60) room.chat = room.chat.slice(-60);
        try { broadcast(room, { type: 'chat', msg: msg, chat: room.chat.slice(-40) }); } catch (e) { }
    } catch (e) { }
}

function _vigilarAnfitrion() {
    const ahora = Date.now();
    rooms.forEach(function (room) {
        try {
            const pids = Object.keys(room.players || {});
            if (!pids.length) return;
            // Sin anfitrion valido: pasa al primero que haya
            if (!room.host || !room.players[room.host]) {
                const nuevo = pids.find(x => (ahora - (room.players[x].lastSeen || 0)) < HOST_TIMEOUT_MS) || pids[0];
                if (nuevo && nuevo !== room.host) {
                    room.host = nuevo;
                    _chatSistemaRoom(room, room.players[nuevo].name + ' es el nuevo anfitrión de la sala');
                    try { broadcast(room, { type: 'state', ...roomState(room) }); } catch (e) { }
                }
                return;
            }
            const host = room.players[room.host];
            const visto = host.lastSeen || 0;
            if (visto && (ahora - visto) > HOST_TIMEOUT_MS) {
                // El anfitrion lleva mucho sin dar señales: buscar relevo
                const relevo = pids
                    .filter(x => x !== room.host)
                    .filter(x => (ahora - (room.players[x].lastSeen || 0)) < HOST_TIMEOUT_MS)
                    .sort((a, b) => (room.players[b].lastSeen || 0) - (room.players[a].lastSeen || 0))[0];
                if (relevo) {
                    const nombreViejo = host.name;
                    room.host = relevo;
                    _chatSistemaRoom(room, nombreViejo + ' se ha desconectado. ' + room.players[relevo].name + ' es el nuevo anfitrión');
                    try { broadcast(room, { type: 'state', ...roomState(room) }); } catch (e) { }
                }
            }
        } catch (e) { }
    });
}

setInterval(_vigilarAnfitrion, 5000);

server.listen(PORT, '0.0.0.0', () => {
    console.log('============================================================');
    console.log('  Pokémon TFT - servidor ONLINE (prototipo)');
    console.log(`  Local:  http://localhost:${PORT}/online`);
    console.log('  Comparte la URL pública (túnel) con tu amigo para jugar.');
    console.log('============================================================');
});
