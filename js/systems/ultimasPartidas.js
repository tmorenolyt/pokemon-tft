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
    function publicar(evento) {
        if (!ACTIVADO) return;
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

    function cargarEventos() {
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


    // ---------- PRESENCIA ("en linea") ----------
    // Publica un latido con el nick y el avatar para que otros equipos
    // puedan ver que estas conectado.
    function publicarPresencia() {
        if (!ACTIVADO) return;
        // Durante una partida no hace falta publicar (y ntfy limita peticiones)
        try {
            if (window._modoOnline === true) return;
            if (typeof juegoVisible === 'function' && juegoVisible()) return;
        } catch (e) { }
        try {
            publicar({
                v: 1,
                tipo: 'presencia',
                nick: (window.nombreJugador || 'Entrenador').toString().slice(0, 16),
                avatar: (window.avatarJugador || 'rojo'),
                // En partida = cronometro de partida activo (prep + combate)
                enPartida: (typeof partidaTimerInicio === 'number' && partidaTimerInicio > 0) || (window._modoOnline === true),
                ts: Date.now()
            });
        } catch (e) { }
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
    function filaHtml(p) {
        let estado = 'Sin terminar';
        let clase = 'up-estado up-interrumpida';
        if (p.resultado === 'victoria') { estado = 'Terminada · victoria'; clase = 'up-estado up-ok'; }
        else if (p.resultado === 'derrota') { estado = 'Terminada · derrota'; clase = 'up-estado up-mal'; }
        else if (p.resultado === 'interrumpida') { estado = 'Sin terminar'; clase = 'up-estado up-interrumpida'; }
        else { estado = 'En curso'; clase = 'up-estado up-curso'; }

        const dur = p.fin ? duracion(p.fin - p.inicio) : '—';
        const ronda = (typeof p.ronda === 'number' && p.ronda > 0) ? 'R' + p.ronda : '';
        const nick = String(p.nick || 'Entrenador').replace(/[<>&]/g, '');

        return '<div class="up-fila">' +
            '<span class="up-cuando" title="' + new Date(p.inicio).toLocaleString('es-ES') + '">' +
            '<b>' + horaCorta(p.inicio) + '</b><small>' + diaCorto(p.inicio) + '</small></span>' +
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
            cont.innerHTML = '<div class="up-vacio">Todavía no hay partidas registradas en este equipo.</div>';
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
            cont.innerHTML = '<div class="up-vacio">El registro en línea está desactivado.</div>';
            return;
        }
        if (cargandoOnline) {
            cont.innerHTML = '<div class="up-vacio">Cargando jugadores…</div>';
            return;
        }
        if (cacheOnline === null) {
            cont.innerHTML = '<div class="up-vacio">No se pudo conectar. ¿Tienes internet?</div>';
            return;
        }
        if (!cacheOnline.length) {
            cont.innerHTML = '<div class="up-vacio">Todavía no hay partidas en línea (o ya caducaron).</div>';
            return;
        }

        const totalMs = cacheOnline.reduce(function (acc, p) {
            return acc + (p.fin && p.inicio ? (p.fin - p.inicio) : 0);
        }, 0);
        const jugadores = new Set(cacheOnline.map(function (p) { return p.nick; })).size;

        const nPart = cacheOnline.length;
        const nJug = jugadores;
        let html = '<div class="up-resumen">🌐 ' + nPart + (nPart === 1 ? ' partida' : ' partidas') +
            ' · ' + nJug + (nJug === 1 ? ' jugador' : ' jugadores') +
            ' · ' + duracion(totalMs) + ' jugadas en total</div>';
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
                ? 'Jugadores de todo el mundo que han jugado (compartido)'
                : 'Jugadores y horas registrados en este equipo';
        }
        if (pie) {
            pie.textContent = esOnline
                ? 'Compartido entre todos los jugadores · se borra a las 48 h'
                : 'Se guarda solo en este navegador · máximo 12 partidas';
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
