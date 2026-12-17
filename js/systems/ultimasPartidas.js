// ============================================================
// ÚLTIMAS PARTIDAS
// Archivo: js/systems/ultimasPartidas.js
// ------------------------------------------------------------
// Dos listas:
//   1) LOCAL  → partidas jugadas en ESTE equipo (localStorage).
//   2) ONLINE → partidas de todo el mundo, vía ntfy.sh (sin cuenta).
// Cada partida se publica al empezar y al terminar; el lector las
// agrupa por id y se queda con el estado más avanzado.
// ============================================================

(function () {
    const CLAVE = 'tft_ultimas_partidas_v1';
    const MAX = 12;

    const CFG = window.ONLINE_STATS || {};
    const TOPIC = CFG.topic || 'tft-arena-jugadores-v1';
    const BASE = CFG.base || 'https://ntfy.sh';
    const ACTIVADO = (CFG.activado !== false);

    let partidaAbierta = null;
    let cacheOnline = null;
    let cargandoOnline = false;

    // ---------- almacenamiento local ----------
    function leerTodas() {
        try {
            const raw = localStorage.getItem(CLAVE);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function guardarTodas(lista) {
        try {
            localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, MAX)));
        } catch (e) { }
    }

    function dosDigitos(n) {
        return String(n).padStart(2, '0');
    }

    function horaCorta(ts) {
        const d = new Date(ts);
        return dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
    }

    function diaCorto(ts) {
        const d = new Date(ts);
        const hoy = new Date();
        if (d.toDateString() === hoy.toDateString()) return 'hoy';
        const ayer = new Date(hoy.getTime() - 86400000);
        if (d.toDateString() === ayer.toDateString()) return 'ayer';
        return dosDigitos(d.getDate()) + '/' + dosDigitos(d.getMonth() + 1);
    }

    function duracion(ms) {
        if (!ms || ms < 0) return '—';
        const min = Math.round(ms / 60000);
        if (min < 1) return '<1 min';
        if (min < 60) return min + ' min';
        const h = Math.floor(min / 60);
        return h + ' h ' + (min % 60) + ' min';
    }

    // ---------- online (ntfy.sh) ----------
    // ⚠️ Abriendo el juego como archivo local (file://) el navegador envía
    // `Origin: null` y ntfy.sh rechaza el POST con 403 + error de CORS. Ese
    // registro en línea solo funciona sirviendo la web por http(s) (por ej.
    // con `node servidor-online.js`), así que en file:// ni siquiera se
    // intenta publicar.
    function puedePublicar() {
        try { return ACTIVADO && location.protocol !== 'file:'; } catch (e) { return false; }
    }

    function publicar(evento) {
        if (!puedePublicar()) return;
        try {
            fetch(BASE + '/' + encodeURIComponent(TOPIC), {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                body: JSON.stringify(evento),
                mode: 'cors',
                keepalive: true
            }).catch(function () { });
        } catch (e) { }
    }

    function cargarOnline() {
        if (!ACTIVADO) return Promise.resolve([]);
        const url = BASE + '/' + encodeURIComponent(TOPIC) + '/json?poll=1&since=' + (CFG.retencion || '48h');
        return fetch(url, { mode: 'cors', cache: 'no-store' }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        }).then(function (texto) {
            const mapa = new Map();
            texto.split('\n').forEach(function (linea) {
                linea = linea.trim();
                if (!linea) return;
                let ev;
                try { ev = JSON.parse(linea); } catch (e) { return; }
                if (!ev || ev.event !== 'message' || !ev.message) return;
                let d;
                try { d = JSON.parse(ev.message); } catch (e) { return; }
                if (!d || !d.nick) return;
                // Los latidos de presencia no son partidas
                if (d.tipo === 'presencia') return;
                const clave = d.id || (d.nick + '|' + d.inicio);
                const prev = mapa.get(clave);
                if (!prev) { mapa.set(clave, d); return; }
                const pFin = prev.fin || 0, dFin = d.fin || 0;
                if (dFin >= pFin) mapa.set(clave, d);
            });
            const lista = Array.from(mapa.values());
            lista.sort(function (a, b) { return (b.inicio || 0) - (a.inicio || 0); });
            return lista;
        });
    }

    function cargarEventosNtfy() {
        if (!ACTIVADO) return Promise.resolve([]);
        const url = BASE + '/' + encodeURIComponent(TOPIC) + '/json?poll=1&since=' + (CFG.retencion || '48h');
        return fetch(url, { mode: 'cors', cache: 'no-store' }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        }).then(function (texto) {
            const lista = [];
            texto.split('\n').forEach(function (linea) {
                linea = linea.trim();
                if (!linea) return;
                let ev;
                try { ev = JSON.parse(linea); } catch (e) { return; }
                if (!ev || ev.event !== 'message' || !ev.message) return;
                let d;
                try { d = JSON.parse(ev.message); } catch (e) { return; }
                if (d && typeof d === 'object') lista.push(d);
            });
            return lista;
        });
    }


    // Eventos por el servidor del juego (sin cuota). Si no está (file://),
    // se usa ntfy como respaldo.
    function cargarEventosSocial(pid) {
        try {
            if (location.protocol === 'file:') return Promise.resolve(null);
            return fetch('/api/social/events?pid=' + encodeURIComponent(pid || ''), { cache: 'no-store' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (d) { return (d && d.ok && Array.isArray(d.events)) ? d.events : null; })
                .catch(function () { return null; });
        } catch (e) { return Promise.resolve(null); }
    }

    function cargarEventos() {
        const pid = (window.nombreJugador || '').toString().trim();
        return cargarEventosSocial(pid).then(function (ev) {
            return ev || cargarEventosNtfy();
        });
    }

    // ---------- PRESENCIA ("en linea") ----------
    // Publica un latido con el nick y el avatar para que otros equipos
    // puedan ver que estas conectado.
    function publicarPresencia() {
        if (!ACTIVADO) return;

        const nick = (window.nombreJugador || 'Entrenador').toString().slice(0, 16);
        const avatar = (window.avatarJugador || 'rojo');
        // Nivel y EXP REALES del entrenador (perfil/Logros), no el nivel de partida
        let nivel = 1, xpPct = 0, xpEn = 0, xpNec = 100;
        try {
            if (window.Logros && typeof window.Logros.xpInfo === 'function') {
                const info = window.Logros.xpInfo();
                nivel = info.nivel || 1;
                xpPct = info.pct || 0;
                xpEn = info.enNivel || 0;
                xpNec = info.necesario || 100;
            }
        } catch (e) { }
        let enPartida = (typeof partidaTimerInicio === 'number' && partidaTimerInicio > 0) || (window._modoOnline === true);
        try { if (typeof juegoVisible === 'function' && juegoVisible()) enPartida = true; } catch (e) { }

        // Estadísticas reales del perfil (victorias / partidas / ratio), título, frase,
        // insignias seleccionadas y emote.
        let victorias = 0, partidas = 0, ratio = 0, titulo = 'Entrenador', frase = '¡Vamos a jugar!';
        let insignias = [], emote = '😀';
        try {
            if (window.HistorialPartidas && typeof window.HistorialPartidas.stats === 'function') {
                const st = window.HistorialPartidas.stats() || {};
                victorias = Number(st.victorias) || 0;
                partidas = Number(st.total) || 0;
                ratio = Number(st.pctVictorias) || 0;
            }
        } catch (e) { }
        try {
            const perfil = JSON.parse(localStorage.getItem('pktft_perfil_v1') || '{}');
            if (perfil && perfil.titulo) titulo = String(perfil.titulo).slice(0, 24);
            if (perfil && perfil.frase) frase = String(perfil.frase).slice(0, 60);
            if (perfil && Array.isArray(perfil.insignias)) {
                insignias = perfil.insignias.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 4);
            }
            if (perfil && perfil.emote) emote = String(perfil.emote).slice(0, 8);
        } catch (e) { }

        const publicarNtfy = function () {
            try {
                publicar({ v: 1, tipo: 'presencia', nick: nick, avatar: avatar, nivel: nivel, xpPct: xpPct, xpEn: xpEn, xpNec: xpNec, victorias: victorias, partidas: partidas, ratio: ratio, titulo: titulo, frase: frase, insignias: insignias, emote: emote, enPartida: enPartida, ts: Date.now() });
            } catch (e) { }
        };

        // 1) Servidor del juego (misma red/host), 2) ntfy de respaldo
        if (location.protocol !== 'file:') {
            try {
                fetch('/api/social/presence', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nick: nick, avatar: avatar, nivel: nivel, xpPct: xpPct, xpEn: xpEn, xpNec: xpNec, victorias: victorias, partidas: partidas, ratio: ratio, titulo: titulo, frase: frase, insignias: insignias, emote: emote, enPartida: enPartida })
                }).then(function (r) {
                    if (!r.ok) publicarNtfy();
                }).catch(publicarNtfy);
                return;
            } catch (e) { }
        }
        publicarNtfy();
    }

    // ---------- estado local ----------
    function cerrarAbierta(resultado) {
        if (!partidaAbierta) return;
        const lista = leerTodas();
        const e = lista.find(function (x) { return x && x.inicio === partidaAbierta.inicio; });
        if (e) {
            e.fin = Date.now();
            e.resultado = resultado;
            e.ronda = (typeof fase === 'number' && fase > 0) ? fase : e.ronda;
            guardarTodas(lista);
            publicar({
                v: 1,
                id: e.id || (e.nick + '|' + e.inicio),
                nick: e.nick,
                avatar: e.avatar || (window.avatarJugador || 'rojo'),
                inicio: e.inicio,
                fin: e.fin,
                resultado: e.resultado,
                ronda: e.ronda,
                nivel: (typeof nivelJugador === 'number' ? nivelJugador : null)
            });
        }
        partidaAbierta = null;
        actualizarBoton();
    }

    function actualizarBoton() {
        const btn = document.getElementById('btnUltimasPartidas');
        if (!btn) return;
        const cont = btn.querySelector('.up-count');
        if (cont) cont.textContent = leerTodas().length > 0 ? '(' + leerTodas().length + ')' : '';
    }

    // ---------- API local ----------
    function upRegistrarInicio(nick) {
        cerrarAbierta('interrumpida');
        const lista = leerTodas();
        const entrada = {
            id: 'p' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
            avatar: (window.avatarJugador || 'rojo'),
            nick: (nick || 'Entrenador').toString().slice(0, 16),
            inicio: Date.now(),
            fin: null,
            resultado: null,
            ronda: 1
        };
        lista.unshift(entrada);
        partidaAbierta = entrada;
        guardarTodas(lista);
        actualizarBoton();
        publicar({
            v: 1,
            id: entrada.id,
            nick: entrada.nick,
            avatar: entrada.avatar || (window.avatarJugador || 'rojo'),
            inicio: entrada.inicio,
            fin: null,
            resultado: null,
            ronda: 1,
            nivel: (typeof nivelJugador === 'number' ? nivelJugador : null)
        });
    }

    function upRegistrarFin(resultado) {
        cerrarAbierta(resultado === 'victoria' ? 'victoria' : 'derrota');
    }

    function upMarcarAbandonada() {
        cerrarAbierta('interrumpida');
    }

    // ---------- pintado ----------
    function _t(es, en) { return (typeof window.tJuego === 'function') ? window.tJuego(es, en) : es; }

    function filaHtml(p) {
        let estado = _t('Sin terminar', 'Unfinished');
        let clase = 'up-estado up-interrumpida';
        if (p.resultado === 'victoria') { estado = _t('Terminada · victoria', 'Finished · victory'); clase = 'up-estado up-ok'; }
        else if (p.resultado === 'derrota') { estado = _t('Terminada · derrota', 'Finished · defeat'); clase = 'up-estado up-mal'; }
        else if (p.resultado === 'interrumpida') { estado = _t('Sin terminar', 'Unfinished'); clase = 'up-estado up-interrumpida'; }
        else { estado = _t('En curso', 'In progress'); clase = 'up-estado up-curso'; }

        // En las partidas en línea el inicio puede venir en `inicio` o,
        // en mensajes antiguos, en `ts`. Si no hay fecha válida, se muestra —.
        const tsInicio = Number(p.inicio) || Number(p.ts) || 0;
        const dur = (p.fin && tsInicio) ? duracion(p.fin - tsInicio) : '—';
        const ronda = (typeof p.ronda === 'number' && p.ronda > 0) ? 'R' + p.ronda : '';
        const nick = String(p.nick || _t('Entrenador', 'Trainer')).replace(/[<>&]/g, '');
        const localeFecha = (window.idiomaJuego === 'en') ? 'en-GB' : 'es-ES';

        return '<div class="up-fila">' +
            '<span class="up-cuando" title="' + (tsInicio ? new Date(tsInicio).toLocaleString(localeFecha) : '') + '">' +
            '<b>' + (tsInicio ? horaCorta(tsInicio) : '—') + '</b>' +
            '<small>' + (tsInicio ? diaCorto(tsInicio) : '') + '</small></span>' +
            '<span class="up-nick">' + nick + '</span>' +
            '<span class="' + clase + '">' + estado + '</span>' +
            '<span class="up-meta">' + (ronda ? ronda + ' · ' : '') + dur + '</span>' +
            '</div>';
    }

    function upRenderLista() {
        const cont = document.getElementById('ultimasPartidasLista');
        if (!cont) return;
        const lista = leerTodas();
        if (!lista.length) {
            cont.innerHTML = '<div class="up-vacio">' + _t('Todavía no hay partidas registradas en este equipo.', 'No matches recorded on this device yet.') + '</div>';
            actualizarBoton();
            return;
        }
        cont.innerHTML = lista.map(filaHtml).join('');
        actualizarBoton();
    }

    function upRenderOnline() {
        const cont = document.getElementById('ultimasPartidasListaOnline');
        if (!cont) return;

        if (!ACTIVADO) {
            cont.innerHTML = '<div class="up-vacio">' + _t('El registro en línea está desactivado.', 'Online logging is disabled.') + '</div>';
            return;
        }
        if (cargandoOnline) {
            cont.innerHTML = '<div class="up-vacio">' + _t('Cargando jugadores…', 'Loading players…') + '</div>';
            return;
        }
        if (cacheOnline === null) {
            cont.innerHTML = '<div class="up-vacio">' + _t('No se pudo conectar. ¿Tienes internet?', "Couldn't connect. Are you online?") + '</div>';
            return;
        }
        if (!cacheOnline.length) {
            cont.innerHTML = '<div class="up-vacio">' + _t('Todavía no hay partidas en línea (o ya caducaron).', 'No online matches yet (or they expired).') + '</div>';
            return;
        }

        const totalMs = cacheOnline.reduce(function (acc, p) {
            return acc + (p.fin && p.inicio ? (p.fin - p.inicio) : 0);
        }, 0);
        const jugadores = new Set(cacheOnline.map(function (p) { return p.nick; })).size;

        const nPart = cacheOnline.length;
        const nJug = jugadores;
        let html = '<div class="up-resumen">🌐 ' + nPart + (nPart === 1
            ? _t(' partida', ' match')
            : _t(' partidas', ' matches')) +
            ' · ' + nJug + (nJug === 1
            ? _t(' jugador', ' player')
            : _t(' jugadores', ' players')) +
            ' · ' + duracion(totalMs) + _t(' jugadas en total', ' played in total') + '</div>';
        html += cacheOnline.slice(0, 30).map(filaHtml).join('');
        cont.innerHTML = html;
    }

    function cargarOnlineYpintar() {
        if (cargandoOnline) return;
        cargandoOnline = true;
        upRenderOnline();
        cargarOnline().then(function (lista) {
            cacheOnline = lista;
            cargandoOnline = false;
            upRenderOnline();
        }).catch(function () {
            cacheOnline = null;
            cargandoOnline = false;
            upRenderOnline();
        });
    }

    function cambiarTab(nombre) {
        const esOnline = (nombre === 'online');
        const lista = document.getElementById('ultimasPartidasLista');
        const online = document.getElementById('ultimasPartidasListaOnline');
        if (lista) lista.style.display = esOnline ? 'none' : '';
        if (online) online.style.display = esOnline ? '' : 'none';
        document.querySelectorAll('.up-tab').forEach(function (b) {
            b.classList.toggle('activo', b.dataset.upTab === nombre);
        });
        // Textos según la pestaña
        const sub = document.querySelector('#ultimasPartidasOverlay .up-sub');
        const pie = document.querySelector('#ultimasPartidasOverlay .up-pie');
        if (sub) {
            sub.textContent = esOnline
                ? _t('Jugadores de todo el mundo que han jugado (compartido)', 'Players from all over the world who have played (shared)')
                : _t('Jugadores y horas registrados en este equipo', 'Players and times recorded on this device');
        }
        if (pie) {
            pie.textContent = esOnline
                ? _t('Compartido entre todos los jugadores · se borra a las 48 h', 'Shared by all players · deleted after 48 h')
                : _t('Se guarda solo en este navegador · máximo 12 partidas', 'Saved only in this browser · up to 12 matches');
        }
        if (esOnline) cargarOnlineYpintar();
    }

    function upAbrirPanel() {
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (!ov) return;
        upRenderLista();
        cambiarTab('local');
        ov.classList.add('abierto');
    }

    function upCerrarPanel() {
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (ov) ov.classList.remove('abierto');
    }

    window.upRegistrarInicio = upRegistrarInicio;
    window.upRegistrarFin = upRegistrarFin;
    window.upMarcarAbandonada = upMarcarAbandonada;
    window.upRenderLista = upRenderLista;
    window.upAbrirPanel = upAbrirPanel;
    window.upCerrarPanel = upCerrarPanel;
    window.upCambiarTab = cambiarTab;
    window.upLeerLocal = leerTodas;
    window.upPublicar = publicar;
    window.upPublicarPresencia = publicarPresencia;
    window.upCargarEventos = cargarEventos;
    window.upCargarOnline = cargarOnline;

    window.addEventListener('beforeunload', function () {
        cerrarAbierta('interrumpida');
    });

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(publicarPresencia, 2500);
        setInterval(publicarPresencia, 90000);
        ['btnUltimasPartidas', 'btnUltimasPartidasFooter'].forEach(function (id) {
            const b = document.getElementById(id);
            if (!b) return;
            b.addEventListener('click', function (e) {
                e.preventDefault();
                upAbrirPanel();
            });
        });
        // 🕑 El panel de últimas partidas se abre con F1
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'F1') return;
            const juego = document.getElementById('juegoContainer');
            if (juego && juego.style.display !== 'none') return; // durante la partida, no
            e.preventDefault();
            upAbrirPanel();
        });
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (ov) {
            ov.addEventListener('click', function (e) {
                if (e.target === ov) upCerrarPanel();
                if (e.target && e.target.id === 'btnCerrarUltimas') upCerrarPanel();
            });
        }
        document.querySelectorAll('.up-tab').forEach(function (b) {
            b.addEventListener('click', function () { cambiarTab(b.dataset.upTab); });
        });
        actualizarBoton();
    });
})();
