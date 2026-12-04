// ============================================================
// PANEL DE JUGADORES + SOLICITUDES DE AMISTAD
// Archivo: js/systems/jugadoresPanel.js
// ------------------------------------------------------------
// Modal con pestañas Amigos / Recientes / Buscar.
// Las solicitudes de amistad viajan por el mismo buzón público
// (ntfy) como mensajes {tipo:'solicitud'} y {tipo:'respuesta'}.
// Sin cuentas: se identifican por el nick que escribes al jugar.
// ============================================================

(function () {
    const AMIGOS_KEY = 'tft_amigos_v1';
    const SOLICITUDES_KEY = 'tft_solicitudes_v1';   // decisiones tomadas {id: 'aceptada'|'rechazada'}
    const ENVIADAS_KEY = 'tft_solicitudes_enviadas_v1';
    const MIN_EN_LINEA = 15 * 60 * 1000;

    let tabActual = 'recientes';
    let busqueda = '';
    let jugadores = [];
    let solicitudes = [];       // recibidas pendientes
    let cargando = false;
    let construido = false;
    let eventosCrudos = [];
    let detalleNick = null;
    let presenciaMap = {};

    function leerJSON(key, def) {
        try {
            const raw = localStorage.getItem(key);
            const v = raw ? JSON.parse(raw) : def;
            return (v && typeof v === 'object') ? v : def;
        } catch (e) { return def; }
    }

    function guardarJSON(key, valor) {
        try { localStorage.setItem(key, JSON.stringify(valor)); } catch (e) { }
    }

    function leerAmigos() {
        const arr = leerJSON(AMIGOS_KEY, []);
        return Array.isArray(arr) ? arr : [];
    }

    function guardarAmigos(lista) {
        try { localStorage.setItem(AMIGOS_KEY, JSON.stringify(lista.slice(0, 60))); } catch (e) { }
    }

    function decisiones() { return leerJSON(SOLICITUDES_KEY, {}); }
    function enviadas() { return leerJSON(ENVIADAS_KEY, {}); }

    function miNick() {
        const n = (window.nombreJugador || '').toString().trim();
        return n || 'Entrenador';
    }


    // Avatar del jugador: imagen si la conocemos, si no la inicial.
    function avatarHtml(nick, avatar, claseExtra, enLinea) {
        const extra = claseExtra ? (' ' + claseExtra) : '';
        const ini = esc(inicial(nick));
        let inner = '';
        if (avatar) {
            const limpio = String(avatar).replace(/[^a-z0-9_-]/gi, '');
            inner = '<img class="jp-avatar-img" src="assets/avatars/jugador/' + limpio + '.webp" alt="' + ini + '" ' +
                'onerror="this.style.display=\'none\';this.parentElement.insertAdjacentText(\'beforeend\',\'' + ini + '\');">';
        } else {
            inner = '<span class="jp-avatar-letra">' + ini + '</span>';
        }
        let clasePunto = 'jp-off';
        if (enLinea === 'partida') clasePunto = 'jp-partida';
        else if (enLinea === true) clasePunto = 'jp-on';
        const punto = (enLinea === undefined) ? '' : ('<i class="jp-punto ' + clasePunto + '"></i>');
        return '<span class="jp-avatar' + extra + '">' + inner + punto + '</span>';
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

    // ---------- solicitudes ----------
    function procesarEventos(eventos) {
        eventosCrudos = eventos || [];
        const yo = miNick().toLowerCase();
        const dec = decisiones();
        const env = enviadas();
        const amigos = leerAmigos();

        // 1) Solicitudes recibidas pendientes
        const recibidas = [];
        eventosCrudos.forEach(function (d) {
            if (!d || d.tipo !== 'solicitud' || !d.de || !d.para) return;
            if (String(d.para).toLowerCase() !== yo) return;
            if (dec[d.id]) return;                       // ya decidida
            if (recibidas.some(function (x) { return x.id === d.id; })) return;
            recibidas.push({ id: d.id, de: d.de, ts: d.ts || Date.now() });
        });
        solicitudes = recibidas;

        // 2) Respuestas a solicitudes que YO envié
        let cambios = false;
        eventosCrudos.forEach(function (d) {
            if (!d || d.tipo !== 'respuesta' || !d.de || !d.para) return;
            if (String(d.para).toLowerCase() !== yo) return;
            if (!env[d.id]) return;                      // no era mía
            if (d.ok) {
                if (amigos.map(function (n) { return String(n).toLowerCase(); }).indexOf(String(d.de).toLowerCase()) === -1) {
                    amigos.push(d.de);
                    cambios = true;
                }
            }
            delete env[d.id];
            cambios = true;
        });

        if (cambios) {
            guardarAmigos(amigos);
            guardarJSON(ENVIADAS_KEY, env);
        }
        actualizarBadge();
    }

    function enviarSolicitud(nick) {
        const yo = miNick();
        if (String(nick).toLowerCase() === yo.toLowerCase()) {
            window.alert('Ese eres tú 🙂');
            return;
        }
        // Se guarda como amigo al instante en este equipo (asi queda en la lista
        // aunque el otro no llegue a aceptar) y ademas se le avisa.
        try {
            const amigosYa = leerAmigos();
            if (amigosYa.map(function (n) { return String(n).toLowerCase(); }).indexOf(String(nick).toLowerCase()) === -1) {
                amigosYa.push(nick);
                guardarAmigos(amigosYa);
            }
        } catch (e) { }

        const id = 's' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
        const env = enviadas();
        env[id] = { para: nick, ts: Date.now() };
        guardarJSON(ENVIADAS_KEY, env);

        if (typeof window.upPublicar === 'function') {
            window.upPublicar({ v: 1, tipo: 'solicitud', id: id, de: yo, para: nick, ts: Date.now() });
        }
        pintarLista();
    }

    function responderSolicitud(sol, ok) {
        const dec = decisiones();
        dec[sol.id] = ok ? 'aceptada' : 'rechazada';
        guardarJSON(SOLICITUDES_KEY, dec);

        if (ok) {
            const amigos = leerAmigos();
            if (amigos.map(function (n) { return String(n).toLowerCase(); }).indexOf(String(sol.de).toLowerCase()) === -1) {
                amigos.push(sol.de);
                guardarAmigos(amigos);
            }
        }

        if (typeof window.upPublicar === 'function') {
            window.upPublicar({ v: 1, tipo: 'respuesta', id: sol.id, de: miNick(), para: sol.de, ok: !!ok, ts: Date.now() });
        }

        // Quitarla de la lista en memoria (ya está decidida)
        solicitudes = solicitudes.filter(function (x) { return x.id !== sol.id; });
        pintarLista();
    }

    function actualizarBadge() {
        const n = solicitudes.length;
        ['btnJugadores', 'btnJugadoresPerfil'].forEach(function (id) {
            const b = document.getElementById(id);
            if (!b) return;
            let badge = b.querySelector('.jp-badge');
            if (!n) { if (badge) badge.remove(); return; }
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'jp-badge';
                b.appendChild(badge);
            }
            badge.textContent = n > 9 ? '9+' : String(n);
        });
    }

    // ---------- datos de jugadores ----------
    function fusionar(locales, online) {
        const mapa = new Map();

        function anotar(p, esLocal) {
            if (!p || !p.nick) return;
            const clave = String(p.nick).toLowerCase();
            let j = mapa.get(clave);
            if (!j) {
                j = { nick: p.nick, ultima: 0, inicio: 0, abierta: false, partidas: 0, minutos: 0, nivel: null, local: false, historial: [] };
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
            if (p.avatar && !j.avatar) j.avatar = String(p.avatar);
            // Historial de ese jugador (lo que conocemos: local + registro online)
            if (j.historial.length < 12) {
                j.historial.push({
                    inicio: ini || fin || 0,
                    fin: fin || 0,
                    resultado: p.resultado || null,
                    ronda: (typeof p.ronda === 'number') ? p.ronda : null
                });
            }
        }

        (online || []).forEach(function (p) { anotar(p, false); });
        (locales || []).forEach(function (p) { anotar(p, true); });

        const lista = Array.from(mapa.values());
        lista.forEach(function (j) {
            const clave = String(j.nick).toLowerCase();
            const p = presenciaMap[clave] || null;
            const reciente = !!(p && p.ts && (Date.now() - p.ts) < 120000);
            j.enPartida = !!(reciente && p.enPartida);
            j.enLinea = reciente || (j.abierta && (Date.now() - j.inicio) < MIN_EN_LINEA);
        });
        lista.forEach(function (j) {
            j.historial.sort(function (a, b) { return (b.inicio || 0) - (a.inicio || 0); });
        });
        lista.sort(function (a, b) { return (b.ultima || 0) - (a.ultima || 0); });
        return lista;
    }

    function cargar() {
        if (cargando) return;
        cargando = true;
        pintarCargando();

        const locales = (typeof window.upLeerLocal === 'function') ? (window.upLeerLocal() || []) : [];
        const pJugadores = (typeof window.upCargarOnline === 'function')
            ? window.upCargarOnline().catch(function () { return []; })
            : Promise.resolve([]);
        const pEventos = (typeof window.upCargarEventos === 'function')
            ? window.upCargarEventos().catch(function () { return []; })
            : Promise.resolve([]);

        Promise.all([pJugadores, pEventos]).then(function (res) {
            // Presencia: latidos recientes de cada nick (2 min)
            presenciaMap = {};
            const ahora = Date.now();
            (res[1] || []).forEach(function (d) {
                if (!d || d.tipo !== 'presencia' || !d.nick) return;
                const ts = Number(d.ts) || 0;
                if (!ts || (ahora - ts) > 120000) return;
                presenciaMap[String(d.nick).toLowerCase()] = { ts: ts, enPartida: d.enPartida === true };
            });
            jugadores = fusionar(locales, res[0] || []);
            procesarEventos(res[1] || []);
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
        const env = enviadas();
        const pendiente = Object.keys(env).some(function (k) {
            return String(env[k].para || '').toLowerCase() === String(j.nick).toLowerCase();
        });
        const estadoTxt = j.enPartida ? 'En partida' : (j.enLinea ? 'En línea' : ('Visto ' + haceCuanto(j.ultima)));
        const nivel = (typeof j.nivel === 'number' && j.nivel > 0)
            ? 'Nv. ' + j.nivel
            : (j.partidas ? j.partidas + (j.partidas === 1 ? ' part.' : ' parts.') : '—');

        let accion = '';
        if (esAmigo) accion = '<button class="jp-mas" type="button" data-jp-quitar="' + esc(j.nick) + '" title="Quitar de amigos">★</button>';
        else if (pendiente) accion = '<span class="jp-pendiente" title="Solicitud enviada">⏳</span>';
        else accion = '<button class="jp-mas" type="button" data-jp-solicitar="' + esc(j.nick) + '" title="Enviar solicitud de amistad">+</button>';

        const activa = (detalleNick && String(detalleNick).toLowerCase() === String(j.nick).toLowerCase()) ? ' jp-fila-sel' : '';
        return '' +
            '<div class="jp-fila jp-fila-click' + activa + '" data-jp-ver="' + esc(j.nick) + '">' +
            avatarHtml(j.nick, j.avatar, '', j.enPartida ? 'partida' : j.enLinea) +
            '<span class="jp-nombre">' + esc(j.nick) + (esAmigo ? ' <b class="jp-estrella" title="Amigo">★</b>' : '') +
            '<small' + (j.enPartida ? ' class="jp-en-partida"' : '') + '>' + estadoTxt + (j.minutos > 1 ? ' · ' + Math.round(j.minutos) + ' min jugados' : '') + '</small></span>' +
            '<span class="jp-nivel">' + esc(nivel) + '</span>' +
            accion +
            '</div>';
    }

    function filaPeticionHtml(s) {
        return '' +
            '<div class="jp-fila jp-fila-peticion">' +
            '<span class="jp-avatar">' + esc(inicial(s.de)) +
            '<i class="jp-punto jp-on"></i></span>' +
            '<span class="jp-nombre">' + esc(s.de) +
            '<small>quiere ser tu amigo · ' + haceCuanto(s.ts) + '</small></span>' +
            '<button class="jp-aceptar" type="button" data-jp-aceptar="' + esc(s.id) + '">✔</button>' +
            '<button class="jp-rechazar" type="button" data-jp-rechazar="' + esc(s.id) + '">✘</button>' +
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
        let html = '';

        // Solicitudes pendientes (solo en la pestaña Amigos)
        if (tabActual === 'amigos' && solicitudes.length) {
            html += '<div class="jp-seccion">SOLICITUDES (' + solicitudes.length + ')</div>';
            html += solicitudes.map(filaPeticionHtml).join('');
            html += '<div class="jp-seccion">TUS AMIGOS</div>';
        }

        if (!lista.length) {
            let msg;
            if (tabActual === 'amigos') {
                msg = solicitudes.length
                    ? 'Acepta o rechaza las solicitudes de arriba.'
                    : 'Todavía no tienes amigos. Envía una solicitud con el ➕ de «Recientes» o con «Añadir amigo».';
            } else if (busqueda) {
                msg = 'Ningún jugador coincide con «' + esc(busqueda) + '».';
            } else {
                msg = 'Todavía no hay jugadores registrados.';
            }
            html += '<div class="jp-vacio">' + msg + '</div>';
            cont.innerHTML = html;
            pintarResumen(0);
            actualizarBadge();
            return;
        }

        html += lista.slice(0, 40).map(filaHtml).join('');
        cont.innerHTML = html;
        pintarResumen(lista.length);
        actualizarBadge();
        try { renderLado(); } catch (e) { }
        try { pintarTabs(); } catch (e) { }
    }

    function pintarResumen(total) {
        const el = document.getElementById('jp-resumen');
        if (!el) return;
        const enLinea = jugadores.filter(function (j) { return j.enLinea; }).length;
        let txt = total + (total === 1 ? ' jugador' : ' jugadores') + ' · ' + enLinea + ' en línea';
        if (solicitudes.length) txt += ' · ' + solicitudes.length + (solicitudes.length === 1 ? ' solicitud' : ' solicitudes');
        el.textContent = txt;
    }

    function pintarTabs() {
        document.querySelectorAll('.jp-tab').forEach(function (b) {
            b.classList.toggle('activo', b.dataset.jpTab === tabActual);
            if (b.dataset.jpTab === 'amigos') {
                b.textContent = solicitudes.length ? ('Amigos (' + solicitudes.length + ')') : 'Amigos';
            }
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
            '<div class="jp-lado-nota">Tu nick: <b id="jp-mi-nick"></b></div>' +
            '</aside>' +
            '</div>' +
            '</div>';

        document.body.appendChild(ov);
        construido = true;

        ov.addEventListener('click', function (e) {
            if (e.target === ov || (e.target.closest && e.target.closest('#jp-cerrar'))) { cerrar(); return; }

            const tab = e.target.closest('.jp-tab');
            if (tab) { cambiarTab(tab.dataset.jpTab); return; }

            const quitar = e.target.closest('[data-jp-quitar]');
            if (quitar) {
                const nick = quitar.dataset.jpQuitar;
                const amigos = leerAmigos().filter(function (n) { return String(n).toLowerCase() !== String(nick).toLowerCase(); });
                guardarAmigos(amigos);
                pintarLista();
                return;
            }

            const ver = (e.target.closest('button') ? null : e.target.closest('[data-jp-ver]'));
            if (ver) {
                const nick = ver.dataset.jpVer;
                detalleNick = (detalleNick && detalleNick.toLowerCase() === nick.toLowerCase()) ? null : nick;
                pintarLista();
                renderLado();
                return;
            }

            const solicitar = e.target.closest('[data-jp-solicitar]');
            if (solicitar) { enviarSolicitud(solicitar.dataset.jpSolicitar); return; }

            const aceptar = e.target.closest('[data-jp-aceptar]');
            if (aceptar) {
                const s = solicitudes.find(function (x) { return x.id === aceptar.dataset.jpAceptar; });
                if (s) responderSolicitud(s, true);
                return;
            }

            const rechazar = e.target.closest('[data-jp-rechazar]');
            if (rechazar) {
                const s = solicitudes.find(function (x) { return x.id === rechazar.dataset.jpRechazar; });
                if (s) responderSolicitud(s, false);
                return;
            }

            if (e.target.closest('#jp-anadir')) {
                const nick = window.prompt('Nick del jugador al que quieres enviar la solicitud:');
                if (!nick) return;
                const limpio = nick.trim().slice(0, 16);
                if (limpio) enviarSolicitud(limpio);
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


    // Boton dentro del Panel de Usuario (columna OPCIONES)
    function inyectarBotonPerfil() {
        const side = document.getElementById('perfilSide');
        if (!side) return;
        if (side.querySelector('.jp-btn-perfil')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'perfil-side-btn jp-btn-perfil';
        btn.innerHTML = '<span class="perfil-side-icon">\u{1F465}</span><span>Jugadores</span>';
        btn.title = 'Jugadores y amigos';
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            abrir();
        });
        side.appendChild(btn);
    }

    function observarPerfil() {
        inyectarBotonPerfil();

        const embed = document.getElementById('perfilEmbed');
        if (embed && !embed.__jpObs) {
            embed.__jpObs = true;
            const obs = new MutationObserver(function () { inyectarBotonPerfil(); });
            obs.observe(embed, { childList: true, subtree: true });
        }

        // Refuerzo: mientras haya panel de usuario, asegurar la entrada
        if (!window.__jpTimer) {
            window.__jpTimer = setInterval(function () {
                const side = document.getElementById('perfilSide');
                if (side && !side.querySelector('.jp-btn-perfil')) inyectarBotonPerfil();
            }, 800);
        }
    }


    // ---------- Panel lateral: detalle del jugador o invitacion ----------
    function renderLado() {
        const lado = document.querySelector('.jp-lado');
        if (!lado) return;

        const yo = miNick();
        const j = detalleNick
            ? jugadores.find(function (x) { return String(x.nick).toLowerCase() === String(detalleNick).toLowerCase(); })
            : null;

        if (!j) {
            lado.innerHTML = '' +
                '<div class="jp-lado-icono">\u{1F3AE}</div>' +
                '<div class="jp-lado-texto">Conecta con tus amigos<br>y juega juntos.</div>' +
                '<button class="jp-btn-amigo" type="button" id="jp-anadir">\u2795 A\u00f1adir amigo</button>' +
                '<div class="jp-lado-nota">Tu nick: <b>' + esc(yo) + '</b></div>';
            return;
        }

        const amigos = leerAmigos().map(function (n) { return String(n).toLowerCase(); });
        const esAmigo = amigos.indexOf(String(j.nick).toLowerCase()) !== -1;
        const env = enviadas();
        const pendiente = Object.keys(env).some(function (k) {
            return String(env[k].para || '').toLowerCase() === String(j.nick).toLowerCase();
        });
        const nivel = (typeof j.nivel === 'number' && j.nivel > 0) ? ('Nv. ' + j.nivel) : '\u2014';
        const estado = j.enLinea ? 'En l\u00ednea' : ('Visto ' + haceCuanto(j.ultima));
        const ultimaTxt = j.ultima ? new Date(j.ultima).toLocaleString('es-ES') : 'sin datos';

        let htmlHist = '';
        if (j.historial && j.historial.length) {
            htmlHist = j.historial.slice(0, 6).map(function (h) {
                const cuando = h.inicio ? new Date(h.inicio).toLocaleString('es-ES') : '\u2014';
                let res = 'Sin terminar';
                let cls = 'jp-det-res-mal';
                if (h.resultado === 'victoria') { res = 'Victoria'; cls = 'jp-det-res-ok'; }
                else if (h.resultado === 'derrota') { res = 'Derrota'; cls = 'jp-det-res-mal'; }
                else if (h.resultado === 'interrumpida') { res = 'Sin terminar'; cls = 'jp-det-res-neutro'; }
                else if (!h.fin) { res = 'En curso'; cls = 'jp-det-res-neutro'; }
                return '<div class="jp-det-partida">' +
                    '<span class="jp-det-cuando">' + esc(cuando) + '</span>' +
                    '<span class="' + cls + '">' + res + (h.ronda ? ' \u00b7 R' + h.ronda : '') + '</span>' +
                    '</div>';
            }).join('');
        } else {
            htmlHist = '<div class="jp-det-vacio">Sin partidas registradas de este jugador.</div>';
        }

        const boton = esAmigo
            ? '<button class="jp-btn-amigo jp-btn-quitar" type="button" data-jp-quitar="' + esc(j.nick) + '">Quitar amigo</button>'
            : (pendiente
                ? '<span class="jp-det-vacio">Solicitud enviada (pendiente)</span>'
                : '<button class="jp-btn-amigo" type="button" data-jp-solicitar="' + esc(j.nick) + '">Enviar solicitud</button>');

        lado.innerHTML = '' +
            '<div class="jp-det-cab">' +
            avatarHtml(j.nick, j.avatar, 'jp-det-avatar', j.enPartida ? 'partida' : j.enLinea) +
            '<div class="jp-det-titulos"><b>' + esc(j.nick) + '</b><small>' + esc(estado) + '</small></div>' +
            '</div>' +
            '<div class="jp-det-datos">' +
            '<div><span>Nivel</span><b>' + nivel + '</b></div>' +
            '<div><span>Partidas</span><b>' + (j.partidas || 0) + '</b></div>' +
            '<div><span>Jugado</span><b>' + Math.round(j.minutos || 0) + ' min</b></div>' +
            '</div>' +
            '<div class="jp-det-ultima">\u00daltima vez: <b>' + esc(ultimaTxt) + '</b></div>' +
            '<div class="jp-det-sub">Historial reciente</div>' +
            '<div class="jp-det-lista">' + htmlHist + '</div>' +
            boton;
    }

    // ---------- abrir / cerrar ----------
    function abrir() {
        construir();
        const ov = document.getElementById('jp-overlay');
        if (!ov) return;
        const mio = document.getElementById('jp-mi-nick');
        if (mio) mio.textContent = miNick();
        ov.classList.add('abierto');
        cambiarTab(tabActual);
        cargar();
    }

    function cerrar() {
        const ov = document.getElementById('jp-overlay');
        if (ov) ov.classList.remove('abierto');
    }

    // Aviso de solicitudes nuevas sin abrir el panel
    function refrescarSolicitudes() {
        if (typeof window.upCargarEventos !== 'function') return;
    // Solo consultar si el panel de jugadores esta abierto (ntfy limita)
    try {
        const panelAbierto = document.querySelector('.jp-overlay') || document.querySelector('#jpLista');
        if (!panelAbierto) return;
    } catch (e) { }
        window.upCargarEventos().then(function (eventos) {
            procesarEventos(eventos || []);
            if (solicitudes.length && !construido) {
                // Aún sin panel: solo actualiza el badge
                return;
            }
            if (construido && document.getElementById('jp-overlay').classList.contains('abierto')) {
                pintarLista();
            }
        }).catch(function () { });
    }

    window.jpAbrirPanel = abrir;
    window.jpReinyectarPerfil = inyectarBotonPerfil;
    window.jpCerrarPanel = cerrar;
    window.jpRefrescarSolicitudes = refrescarSolicitudes;

    document.addEventListener('DOMContentLoaded', function () {
        observarPerfil();
        // Reintento por si el perfil se pinta más tarde
        setTimeout(observarPerfil, 1200);
        // Comprobar solicitudes al entrar al menú y cada 45 s
        setTimeout(refrescarSolicitudes, 1500);
        setInterval(refrescarSolicitudes, 45000);
    });
})();
