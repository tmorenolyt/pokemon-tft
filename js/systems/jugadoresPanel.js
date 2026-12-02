// ============================================================
// PANEL DE JUGADORES
// Archivo: js/systems/jugadoresPanel.js
// ------------------------------------------------------------
// Modal con pestañas Amigos / Recientes / Buscar, usando el
// registro local y el registro en línea (ntfy).
// Los "amigos" son una lista local de nicks que añades tú.
// ============================================================

(function () {
    const AMIGOS_KEY = 'tft_amigos_v1';
    const MIN_EN_LINEA = 15 * 60 * 1000;

    let tabActual = 'recientes';
    let busqueda = '';
    let jugadores = [];
    let cargando = false;
    let construido = false;

    function leerAmigos() {
        try {
            const raw = localStorage.getItem(AMIGOS_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }

    function guardarAmigos(lista) {
        try { localStorage.setItem(AMIGOS_KEY, JSON.stringify(lista.slice(0, 60))); } catch (e) { }
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) {
            return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
        });
    }

    function haceCuanto(ts) {
        if (!ts) return 'sin datos';
        const dif = Date.now() - ts;
        if (dif < 60000) return 'ahora';
        const min = Math.floor(dif / 60000);
        if (min < 60) return 'hace ' + min + ' min';
        const h = Math.floor(min / 60);
        if (h < 24) return 'hace ' + h + ' h';
        const d = Math.floor(h / 24);
        return 'hace ' + d + (d === 1 ? ' día' : ' días');
    }

    function inicial(nick) {
        const limpio = String(nick || '').trim();
        return limpio ? limpio.charAt(0).toUpperCase() : '🧢';
    }

    function fusionar(locales, online) {
        const mapa = new Map();

        function anotar(p, esLocal) {
            if (!p || !p.nick) return;
            const clave = String(p.nick).toLowerCase();
            let j = mapa.get(clave);
            if (!j) {
                j = { nick: p.nick, ultima: 0, inicio: 0, abierta: false, partidas: 0, minutos: 0, nivel: null, local: false };
                mapa.set(clave, j);
            }
            j.partidas += 1;
            j.local = j.local || esLocal;
            const ini = p.inicio || 0;
            const fin = p.fin || 0;
            if (ini > j.inicio) j.inicio = ini;
            const ultimo = Math.max(ini, fin);
            if (ultimo > j.ultima) j.ultima = ultimo;
            if (!p.fin && ini) j.abierta = true;
            if (fin && ini) j.minutos += Math.max(0, (fin - ini) / 60000);
            if (typeof p.nivel === 'number' && p.nivel > (j.nivel || 0)) j.nivel = p.nivel;
        }

        (online || []).forEach(function (p) { anotar(p, false); });
        (locales || []).forEach(function (p) { anotar(p, true); });

        const lista = Array.from(mapa.values());
        lista.forEach(function (j) {
            j.enLinea = j.abierta && (Date.now() - j.inicio) < MIN_EN_LINEA;
        });
        lista.sort(function (a, b) { return (b.ultima || 0) - (a.ultima || 0); });
        return lista;
    }

    // ---------- construcción del modal ----------
    function construir() {
        if (construido || document.getElementById('jp-overlay')) { construido = true; return; }

        const ov = document.createElement('div');
        ov.className = 'jp-overlay';
        ov.id = 'jp-overlay';
        ov.innerHTML = '' +
            '<div class="jp-modal">' +
            '<div class="jp-cab">' +
            '<div class="jp-titulo">JUGADORES</div>' +
            '<div class="jp-tabs">' +
            '<button class="jp-tab" type="button" data-jp-tab="amigos">Amigos</button>' +
            '<button class="jp-tab activo" type="button" data-jp-tab="recientes">Recientes</button>' +
            '<button class="jp-tab" type="button" data-jp-tab="buscar">Buscar</button>' +
            '</div>' +
            '<input class="jp-buscador" id="jp-buscador" type="text" maxlength="16" placeholder="Buscar jugador…" autocomplete="off" spellcheck="false" style="display:none;">' +
            '<button class="jp-cerrar" id="jp-cerrar" type="button">✕</button>' +
            '</div>' +
            '<div class="jp-cuerpo">' +
            '<div class="jp-lista-col">' +
            '<div class="jp-resumen" id="jp-resumen"></div>' +
            '<div class="jp-lista" id="jp-lista"></div>' +
            '</div>' +
            '<aside class="jp-lado">' +
            '<div class="jp-lado-icono">🎮</div>' +
            '<div class="jp-lado-texto">Conecta con tus amigos<br>y juega juntos.</div>' +
            '<button class="jp-btn-amigo" type="button" id="jp-anadir">➕ Añadir amigo</button>' +
            '</aside>' +
            '</div>' +
            '</div>';

        document.body.appendChild(ov);
        construido = true;

        ov.addEventListener('click', function (e) {
            if (e.target === ov) { cerrar(); return; }
            if (e.target.closest('#jp-cerrar')) { cerrar(); return; }

            const tab = e.target.closest('.jp-tab');
            if (tab) { cambiarTab(tab.dataset.jpTab); return; }

            const mas = e.target.closest('[data-jp-amigo]');
            if (mas) {
                const nick = mas.dataset.jpAmigo;
                const amigos = leerAmigos();
                const i = amigos.map(function (n) { return String(n).toLowerCase(); }).indexOf(String(nick).toLowerCase());
                if (i >= 0) amigos.splice(i, 1); else amigos.push(nick);
                guardarAmigos(amigos);
                pintarLista();
                return;
            }

            if (e.target.closest('#jp-anadir')) {
                const nick = window.prompt('Nick del jugador que quieres añadir:');
                if (!nick) return;
                const limpio = nick.trim().slice(0, 16);
                if (!limpio) return;
                const amigos = leerAmigos();
                if (amigos.map(function (n) { return String(n).toLowerCase(); }).indexOf(limpio.toLowerCase()) === -1) {
                    amigos.push(limpio);
                    guardarAmigos(amigos);
                }
                pintarLista();
            }
        });

        const buscador = document.getElementById('jp-buscador');
        if (buscador) {
            buscador.addEventListener('input', function () {
                busqueda = buscador.value.trim();
                pintarLista();
            });
        }

        pintarTabs();
    }

    // ---------- datos ----------
    function cargar() {
        if (cargando) return;
        cargando = true;
        pintarCargando();

        const locales = (typeof window.upLeerLocal === 'function') ? (window.upLeerLocal() || []) : [];
        let promesa = Promise.resolve([]);
        if (typeof window.upCargarOnline === 'function') {
            promesa = window.upCargarOnline().catch(function () { return []; });
        }
        promesa.then(function (online) {
            jugadores = fusionar(locales, online);
            cargando = false;
            pintarLista();
        }).catch(function () {
            jugadores = fusionar(locales, []);
            cargando = false;
            pintarLista();
        });
    }

    // ---------- pintado ----------
    function listaFiltrada() {
        const amigos = leerAmigos().map(function (n) { return String(n).toLowerCase(); });
        let lista = jugadores;
        if (tabActual === 'amigos') {
            lista = lista.filter(function (j) { return amigos.indexOf(String(j.nick).toLowerCase()) !== -1; });
        }
        if (busqueda) {
            const q = busqueda.toLowerCase();
            lista = lista.filter(function (j) { return String(j.nick).toLowerCase().indexOf(q) !== -1; });
        }
        return lista;
    }

    function filaHtml(j) {
        const amigos = leerAmigos().map(function (n) { return String(n).toLowerCase(); });
        const esAmigo = amigos.indexOf(String(j.nick).toLowerCase()) !== -1;
        const estadoTxt = j.enLinea ? 'En línea' : 'Visto ' + haceCuanto(j.ultima);
        const nivel = (typeof j.nivel === 'number' && j.nivel > 0)
            ? 'Nv. ' + j.nivel
            : (j.partidas ? j.partidas + (j.partidas === 1 ? ' part.' : ' parts.') : '—');
        return '' +
            '<div class="jp-fila">' +
            '<span class="jp-avatar">' + esc(inicial(j.nick)) +
            '<i class="jp-punto ' + (j.enLinea ? 'jp-on' : 'jp-off') + '"></i></span>' +
            '<span class="jp-nombre">' + esc(j.nick) + (esAmigo ? ' <b class="jp-estrella" title="Amigo">★</b>' : '') +
            '<small>' + estadoTxt + (j.minutos > 1 ? ' · ' + Math.round(j.minutos) + ' min jugados' : '') + '</small></span>' +
            '<span class="jp-nivel">' + esc(nivel) + '</span>' +
            '<button class="jp-mas" type="button" data-jp-amigo="' + esc(j.nick) + '" title="' +
            (esAmigo ? 'Quitar de amigos' : 'Añadir a amigos') + '">' + (esAmigo ? '★' : '+') + '</button>' +
            '</div>';
    }

    function pintarCargando() {
        const cont = document.getElementById('jp-lista');
        if (cont) cont.innerHTML = '<div class="jp-vacio">Cargando jugadores…</div>';
    }

    function pintarLista() {
        const cont = document.getElementById('jp-lista');
        if (!cont) return;
        const lista = listaFiltrada();

        if (!lista.length) {
            const msg = tabActual === 'amigos'
                ? 'Todavía no tienes amigos. Pulsa «Añadir amigo» o el ➕ de cualquier jugador.'
                : (busqueda ? 'Ningún jugador coincide con «' + esc(busqueda) + '».' : 'Todavía no hay jugadores registrados.');
            cont.innerHTML = '<div class="jp-vacio">' + msg + '</div>';
            pintarResumen(0);
            return;
        }

        cont.innerHTML = lista.slice(0, 40).map(filaHtml).join('');
        pintarResumen(lista.length);
    }

    function pintarResumen(total) {
        const el = document.getElementById('jp-resumen');
        if (!el) return;
        const enLinea = jugadores.filter(function (j) { return j.enLinea; }).length;
        el.textContent = total + (total === 1 ? ' jugador' : ' jugadores') + ' · ' + enLinea + ' en línea';
    }

    function pintarTabs() {
        document.querySelectorAll('.jp-tab').forEach(function (b) {
            b.classList.toggle('activo', b.dataset.jpTab === tabActual);
        });
        const buscador = document.getElementById('jp-buscador');
        if (buscador) buscador.style.display = (tabActual === 'buscar') ? '' : 'none';
    }

    function cambiarTab(tab) {
        tabActual = tab;
        if (tab !== 'buscar') busqueda = '';
        const buscador = document.getElementById('jp-buscador');
        if (buscador && tab !== 'buscar') buscador.value = '';
        pintarTabs();
        pintarLista();
    }

    // ---------- abrir / cerrar ----------
    function abrir() {
        construir();
        const ov = document.getElementById('jp-overlay');
        if (!ov) return;
        ov.classList.add('abierto');
        cambiarTab(tabActual);
        cargar();
    }

    function cerrar() {
        const ov = document.getElementById('jp-overlay');
        if (ov) ov.classList.remove('abierto');
    }

    window.jpAbrirPanel = abrir;
    window.jpCerrarPanel = cerrar;

    document.addEventListener('DOMContentLoaded', function () {
        ['btnJugadores', 'btnJugadoresPerfil'].forEach(function (id) {
            const b = document.getElementById(id);
            if (!b) return;
            b.addEventListener('click', function (e) {
                e.preventDefault();
                abrir();
            });
        });
    });
})();
