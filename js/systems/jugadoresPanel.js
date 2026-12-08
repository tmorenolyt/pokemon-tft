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
    const BLOQUEADOS_KEY = 'tft_bloqueados_v1';
    const MENSAJES_KEY = 'tft_mensajes_v1';
    const MENSAJES_LEIDOS_KEY = 'tft_mensajes_leidos_v1';   // ids leídos por conversación
    const NIVELES_KEY = 'tft_niveles_jugadores_v1';
    const MIN_EN_LINEA = 15 * 60 * 1000;
    const POR_PAGINA_JP = 8;

    let tabActual = 'amigos';
    let busqueda = '';
    let jugadores = [];
    let solicitudes = [];       // recibidas pendientes
    let cargando = false;
    let construido = false;
    let eventosCrudos = [];
    let detalleNick = null;
    let presenciaMap = {};
    let paginaJp = 1;
    let chatFirma = '';          // evita repintar el chat si no hay mensajes nuevos
    let ultimaListaHtml = '';    // evita repintar la lista si nada ha cambiado
    let ultimaFichaHtml = '';    // evita repintar la ficha si nada ha cambiado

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

    function leerBloqueados() {
        const arr = leerJSON(BLOQUEADOS_KEY, []);
        return Array.isArray(arr) ? arr : [];
    }
    function guardarBloqueados(arr) {
        try { localStorage.setItem(BLOQUEADOS_KEY, JSON.stringify(arr.slice(0, 60))); } catch (e) { }
    }
    function estaBloqueado(nick) {
        return leerBloqueados().some(function (n) { return String(n).toLowerCase() === String(nick).toLowerCase(); });
    }

    function leerMensajes() {
        const arr = leerJSON(MENSAJES_KEY, []);
        return Array.isArray(arr) ? arr : [];
    }
    function guardarMensajes(arr) {
        try { localStorage.setItem(MENSAJES_KEY, JSON.stringify(arr.slice(-100))); } catch (e) { }
    }

    // Mensajes leídos por conversación (ids). Así el contador no depende del reloj.
    function leerMensajesLeidos() {
        const v = leerJSON(MENSAJES_LEIDOS_KEY, {});
        return (v && typeof v === 'object') ? v : {};
    }
    function guardarMensajesLeidos(map) {
        try { localStorage.setItem(MENSAJES_LEIDOS_KEY, JSON.stringify(map)); } catch (e) { }
    }
    function idsLeidos(nick) {
        const l = leerMensajesLeidos()[String(nick).toLowerCase()];
        return Array.isArray(l) ? l : [];
    }
    function marcarConversacionLeida(nick) {
        if (!nick) return;
        const otro = String(nick).toLowerCase();
        const yo = miNick().toLowerCase();
        const set = new Set(idsLeidos(otro));
        leerMensajes().forEach(function (m) {
            if (String(m.de || '').toLowerCase() === otro && String(m.para || '').toLowerCase() === yo && m.id) {
                set.add(m.id);
            }
        });
        const map = leerMensajesLeidos();
        map[otro] = Array.from(set).slice(-200);
        guardarMensajesLeidos(map);
    }
    function contarNoLeidos(nick) {
        const otro = String(nick).toLowerCase();
        const yo = miNick().toLowerCase();
        const leidos = new Set(idsLeidos(otro));
        let n = 0;
        leerMensajes().forEach(function (m) {
            if (String(m.de || '').toLowerCase() === otro &&
                String(m.para || '').toLowerCase() === yo &&
                m.id && !leidos.has(m.id)) n++;
        });
        return n;
    }
    function totalNoLeidos() {
        const convs = conversaciones();
        return convs.reduce(function (acc, c) { return acc + contarNoLeidos(c.nick); }, 0);
    }

    // Una conversación por persona: el último mensaje de cada hilo.
    function conversaciones() {
        const yo = miNick().toLowerCase();
        const mapa = new Map();
        leerMensajes().forEach(function (m) {
            const de = String(m.de || '').toLowerCase();
            const para = String(m.para || '').toLowerCase();
            if (de !== yo && para !== yo) return;
            const otro = (de === yo) ? m.para : m.de;
            if (!otro) return;
            const clave = String(otro).toLowerCase();
            const ts = Number(m.ts) || 0;
            const prev = mapa.get(clave);
            if (!prev || ts >= prev.ts) mapa.set(clave, { nick: otro, ultimo: m, ts: ts });
        });
        return Array.from(mapa.values()).sort(function (a, b) { return b.ts - a.ts; });
    }

    // Último nivel conocido de cada jugador (para amigos desconectados)
    function leerNiveles() {
        const v = leerJSON(NIVELES_KEY, {});
        return (v && typeof v === 'object') ? v : {};
    }
    function guardarNiveles(map) {
        try { localStorage.setItem(NIVELES_KEY, JSON.stringify(map)); } catch (e) { }
    }

    function miNick() {
        const n = (window.nombreJugador || '').toString().trim();
        return n || 'Entrenador';
    }

    // Cápsula de perfil de la cabecera (igual que en el Panel de Usuario)
    function actualizarCapsulaJp() {
        const cap = document.getElementById('jpProfileCapsule');
        if (!cap) return;
        const nombre = miNick();
        const nameEl = cap.querySelector('.profile-name');
        if (nameEl) nameEl.textContent = nombre;

        const slot = document.getElementById('jpProfileAvatar');
        const av = window.avatarJugador || 'rojo';
        if (slot) {
            slot.innerHTML = '';
            const img = document.createElement('img');
            img.src = 'assets/avatars/jugador/' + av + '.webp';
            img.alt = nombre;
            img.onerror = function () { this.style.display = 'none'; slot.textContent = '🧢'; };
            slot.appendChild(img);
        }

        let nivel = 1, pct = 0, en = 0, nec = 100;
        try {
            if (window.Logros && typeof window.Logros.xpInfo === 'function') {
                const info = window.Logros.xpInfo();
                nivel = info.nivel || 1;
                pct = info.pct || 0;
                en = info.enNivel || 0;
                nec = info.necesario || 100;
            }
        } catch (e) { }
        const lvlEl = cap.querySelector('.profile-level');
        if (lvlEl) lvlEl.textContent = 'Nv. ' + nivel;
        const fill = cap.querySelector('.xp-bar-fill');
        if (fill) fill.style.width = Number(pct).toFixed(1) + '%';
        const txt = cap.querySelector('.xp-text');
        if (txt) txt.textContent = Math.round(en) + ' / ' + Math.round(nec) + ' XP';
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

    // Icono + nombre de una insignia a partir del catálogo global de Logros
    function insigniaInfo(id) {
        try {
            const arr = (window.Logros && Array.isArray(window.Logros.LOGROS)) ? window.Logros.LOGROS : [];
            const l = arr.find(function (x) { return x && x.id === id; });
            return l ? { icono: l.icono || '🏅', nombre: l.nombre || String(id) } : null;
        } catch (e) { return null; }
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

        // 3) Mensajes privados (recibidos o enviados por mí)
        const msgs = leerMensajes();
        let cambiosMsg = false;
        eventosCrudos.forEach(function (d) {
            if (!d || d.tipo !== 'mensaje' || !d.de || !d.para || !d.texto) return;
            const de = String(d.de).toLowerCase();
            const para = String(d.para).toLowerCase();
            if (de !== yo && para !== yo) return;
            const id = d.id || ('m' + (d.ts || 0) + '-' + de);
            if (msgs.some(function (x) { return x.id === id; })) return;
            msgs.push({ id: id, de: d.de, para: d.para, texto: d.texto, ts: d.ts || Date.now(), avatar: d.avatar || null });
            cambiosMsg = true;
        });
        if (cambiosMsg) guardarMensajes(msgs);
        // Si el chat de esa persona está abierto, lo que llega se marca leído
        if (cambiosMsg && chatNick) marcarConversacionLeida(chatNick);

        actualizarBadge();
    }

    // Abrir chat privado con un jugador
    function abrirChat(nick) {
        if (!nick) return;
        if (String(nick).toLowerCase() === miNick().toLowerCase()) { window.alert('Ese eres tú 🙂'); return; }
        chatFirma = '';
        chatNick = nick;
        marcarConversacionLeida(nick);
        tabActual = 'mensajes';
        paginaJp = 1;
        const modal = document.querySelector('.jp-modal-grande');
        if (modal) modal.classList.add('jp-chat-abierto');
        pintarTabs();
        pintarLista();
    }

    function cerrarChat() {
        chatFirma = '';
        chatNick = null;
        const modal = document.querySelector('.jp-modal-grande');
        if (modal) modal.classList.remove('jp-chat-abierto');
        pintarLista();
    }

    // Enviar mensaje privado desde el chat
    function enviarMensajeDirecto(nick, texto) {
        const yo = miNick();
        if (!nick || !texto || !texto.trim()) return;
        const msg = {
            id: 'm' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            de: yo,
            para: nick,
            texto: texto.trim().slice(0, 160),
            ts: Date.now(),
            avatar: (window.avatarJugador || 'rojo')
        };
        const arr = leerMensajes();
        arr.push(msg);
        guardarMensajes(arr);

        const enviarNtfy = function () {
            if (typeof window.upPublicar === 'function') {
                window.upPublicar({ v: 1, tipo: 'mensaje', id: msg.id, de: msg.de, para: msg.para, texto: msg.texto, ts: msg.ts, avatar: msg.avatar });
            }
        };
        if (location.protocol !== 'file:') {
            try {
                fetch('/api/social/message', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(msg)
                }).then(function (r) { if (!r.ok) enviarNtfy(); }).catch(enviarNtfy);
            } catch (e) { enviarNtfy(); }
        } else {
            enviarNtfy();
        }

        pintarLista();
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

        const enviarNtfy = function () {
            if (typeof window.upPublicar === 'function') {
                window.upPublicar({ v: 1, tipo: 'solicitud', id: id, de: yo, para: nick, ts: Date.now() });
            }
        };
        if (location.protocol !== 'file:') {
            try {
                fetch('/api/social/request', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: id, de: yo, para: nick, ts: Date.now() })
                }).then(function (r) { if (!r.ok) enviarNtfy(); }).catch(enviarNtfy);
            } catch (e) { enviarNtfy(); }
        } else {
            enviarNtfy();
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

        const respuesta = { id: sol.id, de: miNick(), para: sol.de, ok: !!ok, ts: Date.now() };
        const enviarNtfy = function () {
            if (typeof window.upPublicar === 'function') {
                window.upPublicar(Object.assign({ v: 1, tipo: 'respuesta' }, respuesta));
            }
        };
        if (location.protocol !== 'file:') {
            try {
                fetch('/api/social/response', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(respuesta)
                }).then(function (r) { if (!r.ok) enviarNtfy(); }).catch(enviarNtfy);
            } catch (e) { enviarNtfy(); }
        } else {
            enviarNtfy();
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
            if (typeof p.xpPct === 'number') j.xpPct = p.xpPct;
            if (typeof p.xpEn === 'number') j.xpEn = p.xpEn;
            if (typeof p.xpNec === 'number') j.xpNec = p.xpNec;
            if (typeof p.victorias === 'number') j.victoriasPerfil = p.victorias;
            if (typeof p.partidas === 'number') j.partidasPerfil = p.partidas;
            if (typeof p.ratio === 'number') j.ratioPerfil = p.ratio;
            if (p.titulo) j.tituloPerfil = p.titulo;
            if (p.frase) j.frasePerfil = p.frase;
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
            // "En línea" solo si hay latido de presencia reciente (no por partidas antiguas)
            j.enLinea = reciente;
        });
        lista.forEach(function (j) {
            j.historial.sort(function (a, b) { return (b.inicio || 0) - (a.inicio || 0); });
        });
        lista.sort(function (a, b) { return (b.ultima || 0) - (a.ultima || 0); });
        return lista;
    }

    // silencioso = true evita el cartel "Cargando…" en los refrescos automáticos
    function cargar(silencioso) {
        if (cargando) return;
        cargando = true;
        if (!silencioso) pintarCargando();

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
                presenciaMap[String(d.nick).toLowerCase()] = {
                    nick: d.nick, avatar: d.avatar, nivel: d.nivel,
                    xpPct: d.xpPct, xpEn: d.xpEn, xpNec: d.xpNec,
                    victorias: d.victorias, partidas: d.partidas, ratio: d.ratio,
                    titulo: d.titulo, frase: d.frase,
                    insignias: Array.isArray(d.insignias) ? d.insignias.slice(0, 4) : [],
                    emote: d.emote || null,
                    ts: ts, enPartida: d.enPartida === true
                };
            });
            jugadores = fusionar(locales, res[0] || []);
            // 🧹 Tu propio nick no debe aparecer como amigo/reciente
            const yo = miNick().toLowerCase();
            jugadores = jugadores.filter(function (j) { return String(j.nick).toLowerCase() !== yo; });

            // 🟢 Añadir a la lista los que están online ahora mismo (presencia)
            Object.keys(presenciaMap).forEach(function (nick) {
                if (nick === yo) return;
                const p = presenciaMap[nick];
                const existente = jugadores.find(function (j) { return String(j.nick).toLowerCase() === nick; });
                if (existente) {
                    // Actualizar con los datos REALES de presencia (nivel/EXP)
                    existente.enLinea = true;
                    existente.enPartida = !!p.enPartida;
                    existente.ultima = Math.max(existente.ultima || 0, p.ts || 0);
                    if (typeof p.nivel === 'number') existente.nivel = p.nivel;
                    if (typeof p.xpPct === 'number') existente.xpPct = p.xpPct;
                    if (typeof p.xpEn === 'number') existente.xpEn = p.xpEn;
                    if (typeof p.xpNec === 'number') existente.xpNec = p.xpNec;
                    if (typeof p.victorias === 'number') existente.victoriasPerfil = p.victorias;
                    if (typeof p.partidas === 'number') existente.partidasPerfil = p.partidas;
                    if (typeof p.ratio === 'number') existente.ratioPerfil = p.ratio;
                    if (p.titulo) existente.tituloPerfil = p.titulo;
                    if (p.frase) existente.frasePerfil = p.frase;
                    if (p.avatar && !existente.avatar) existente.avatar = p.avatar;
                    if (Array.isArray(p.insignias)) existente.insigniasPerfil = p.insignias.slice(0, 4);
                    if (p.emote) existente.emote = p.emote;
                    return;
                }
                jugadores.push({
                    nick: p.nick || nick,
                    avatar: p.avatar,
                    enLinea: true,
                    enPartida: !!p.enPartida,
                    inicio: 0,
                    ultima: p.ts || Date.now(),
                    partidas: 0,
                    minutos: 0,
                    nivel: (typeof p.nivel === 'number' ? p.nivel : null),
                    xpPct: (typeof p.xpPct === 'number' ? p.xpPct : null),
                    xpEn: (typeof p.xpEn === 'number' ? p.xpEn : null),
                    xpNec: (typeof p.xpNec === 'number' ? p.xpNec : null),
                    victoriasPerfil: (typeof p.victorias === 'number' ? p.victorias : null),
                    partidasPerfil: (typeof p.partidas === 'number' ? p.partidas : null),
                    ratioPerfil: (typeof p.ratio === 'number' ? p.ratio : null),
                    tituloPerfil: p.titulo || null,
                    frasePerfil: p.frase || null,
                    insigniasPerfil: Array.isArray(p.insignias) ? p.insignias.slice(0, 4) : [],
                    emote: p.emote || null,
                    historial: []
                });
            });

            // 🧑‍🤝‍🧑 Todos los amigos aparecen, estén o no conectados
            const niveles = leerNiveles();
            jugadores.forEach(function (j) {
                const clave = String(j.nick).toLowerCase();
                const rawPrev = niveles[clave];
                const prev = (typeof rawPrev === 'number')
                    ? { nivel: rawPrev }
                    : ((rawPrev && typeof rawPrev === 'object') ? rawPrev : {});
                niveles[clave] = {
                    avatar: j.avatar || prev.avatar,
                    lastSeen: (typeof j.ultima === 'number' && j.ultima > 0)
                        ? Math.max(prev.lastSeen || 0, j.ultima)
                        : prev.lastSeen,
                    nivel: (typeof j.nivel === 'number') ? j.nivel : prev.nivel,
                    xpPct: (typeof j.xpPct === 'number') ? j.xpPct : prev.xpPct,
                    xpEn: (typeof j.xpEn === 'number') ? j.xpEn : prev.xpEn,
                    xpNec: (typeof j.xpNec === 'number') ? j.xpNec : prev.xpNec,
                    victorias: (typeof j.victoriasPerfil === 'number') ? j.victoriasPerfil : prev.victorias,
                    partidas: (typeof j.partidasPerfil === 'number') ? j.partidasPerfil : prev.partidas,
                    ratio: (typeof j.ratioPerfil === 'number') ? j.ratioPerfil : prev.ratio,
                    titulo: j.tituloPerfil || prev.titulo,
                    frase: j.frasePerfil || prev.frase,
                    insignias: Array.isArray(j.insigniasPerfil) ? j.insigniasPerfil.slice(0, 4) : prev.insignias,
                    emote: j.emote || prev.emote
                };
            });
            leerAmigos().forEach(function (nick) {
                const clave = String(nick).toLowerCase();
                if (clave === yo) return;
                if (jugadores.some(function (j) { return String(j.nick).toLowerCase() === clave; })) return;
                const rawCache = niveles[clave];
                const cache = (typeof rawCache === 'number')
                    ? { nivel: rawCache }
                    : ((rawCache && typeof rawCache === 'object') ? rawCache : null);
                jugadores.push({
                    nick: nick,
                    avatar: cache ? cache.avatar : null,
                    enLinea: false,
                    enPartida: false,
                    inicio: 0,
                    ultima: (cache && typeof cache.lastSeen === 'number') ? cache.lastSeen : 0,
                    partidas: 0,
                    minutos: 0,
                    nivel: cache && typeof cache.nivel === 'number' ? cache.nivel : null,
                    xpPct: cache ? cache.xpPct : null,
                    xpEn: cache ? cache.xpEn : null,
                    xpNec: cache ? cache.xpNec : null,
                    victoriasPerfil: cache ? cache.victorias : null,
                    partidasPerfil: cache ? cache.partidas : null,
                    ratioPerfil: cache ? cache.ratio : null,
                    tituloPerfil: cache ? cache.titulo : null,
                    frasePerfil: cache ? cache.frase : null,
                    insigniasPerfil: cache && Array.isArray(cache.insignias) ? cache.insignias.slice(0, 4) : [],
                    emote: cache ? cache.emote : null,
                    historial: []
                });
            });
            guardarNiveles(niveles);

            // Los que están online ahora, primero
            jugadores.sort(function (a, b) { return (b.ultima || 0) - (a.ultima || 0); });

            procesarEventos(res[1] || []);
            cargando = false;
            pintarLista();
        }).catch(function () {
            jugadores = fusionar(locales, []);
            const yo = miNick().toLowerCase();
            jugadores = jugadores.filter(function (j) { return String(j.nick).toLowerCase() !== yo; });
            cargando = false;
            pintarLista();
        });
    }

    // ---------- pintado ----------
    function listaFiltrada() {
        const amigos = leerAmigos().map(function (n) { return String(n).toLowerCase(); });
        const bloqueados = leerBloqueados().map(function (n) { return String(n).toLowerCase(); });
        let lista = jugadores.slice();

        if (tabActual === 'amigos') {
            lista = lista.filter(function (j) { return amigos.indexOf(String(j.nick).toLowerCase()) !== -1; });
        }
        if (tabActual === 'bloqueados') {
            lista = bloqueados.map(function (n) {
                const j = jugadores.find(function (x) { return String(x.nick).toLowerCase() === n; });
                return j || { nick: n, enLinea: false, ultima: null, nivel: null };
            });
        } else {
            // Los bloqueados no aparecen en el resto de listas
            lista = lista.filter(function (j) { return bloqueados.indexOf(String(j.nick).toLowerCase()) === -1; });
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
        const bloqueado = estaBloqueado(j.nick);
        const env = enviadas();
        const pendiente = Object.keys(env).some(function (k) {
            return String(env[k].para || '').toLowerCase() === String(j.nick).toLowerCase();
        });
        const estadoTxt = bloqueado
            ? 'Bloqueado'
            : (j.enPartida ? 'En partida' : (j.enLinea ? 'En línea' : (j.ultima ? ('Visto ' + haceCuanto(j.ultima)) : 'Desconectado')));
        const nivel = (typeof j.nivel === 'number' && j.nivel > 0)
            ? 'Nv. ' + j.nivel
            : (j.partidas ? j.partidas + (j.partidas === 1 ? ' part.' : ' parts.') : '—');

        let accion = '';
        if (bloqueado) accion = '<button class="jp-mas jp-mas-texto" type="button" data-jp-desbloquear="' + esc(j.nick) + '">Desbloquear</button>';
        else if (esAmigo) accion = '<button class="jp-mas" type="button" data-jp-quitar="' + esc(j.nick) + '" title="Quitar de amigos">★</button>';
        else if (pendiente) accion = '<span class="jp-pendiente" title="Solicitud enviada">⏳</span>';
        else accion = '<button class="jp-mas" type="button" data-jp-solicitar="' + esc(j.nick) + '" title="Enviar solicitud de amistad">+</button>';

        const activa = (detalleNick && String(detalleNick).toLowerCase() === String(j.nick).toLowerCase()) ? ' jp-fila-sel' : '';
        const acciones = bloqueado ? '' :
            '<span class="jp-row-acciones">' +
            '<button class="jp-row-btn" type="button" data-jp-ver="' + esc(j.nick) + '" title="Ver ficha">💬</button>' +
            '<button class="jp-row-btn" type="button" data-jp-ver="' + esc(j.nick) + '" title="Ver ficha">⋮</button>' +
            '</span>';

        return '' +
            '<div class="jp-fila jp-fila-click' + activa + (bloqueado ? ' jp-fila-bloqueada' : '') + '" data-jp-ver="' + esc(j.nick) + '">' +
            avatarHtml(j.nick, j.avatar, '', bloqueado ? false : (j.enPartida ? 'partida' : j.enLinea)) +
            '<span class="jp-nombre">' + esc(j.nick) + (esAmigo ? ' <b class="jp-estrella" title="Amigo">★</b>' : '') +
            '<small' + (j.enPartida ? ' class="jp-en-partida"' : '') + '>' + estadoTxt + (j.minutos > 1 ? ' · ' + Math.round(j.minutos) + ' min jugados' : '') + '</small></span>' +
            '<span class="jp-nivel">' + esc(nivel) + '</span>' +
            acciones +
            accion +
            '</div>';
    }

    // Una sola fila por conversación (con el último mensaje y los no leídos)
    function filaConversacionHtml(c) {
        const yo = miNick().toLowerCase();
        const m = c.ultimo || {};
        const esMio = String(m.de || '').toLowerCase() === yo;
        const otro = c.nick;
        const j = jugadores.find(function (x) { return String(x.nick).toLowerCase() === String(otro).toLowerCase(); });
        // Avatar: primero el de la lista/presencia; si no, el guardado en cache
        const cache = leerNiveles()[String(otro).toLowerCase()] || {};
        // Si el último mensaje lo envió la otra persona, trae su avatar; si lo envié yo,
        // se usa el de la lista/presencia o el de la cache.
        const avatar = (!esMio && m.avatar)
            ? m.avatar
            : ((j && j.avatar) ? j.avatar : (cache && cache.avatar ? cache.avatar : null));
        const noLeidos = contarNoLeidos(otro);
        return '' +
            '<div class="jp-fila jp-fila-click jp-fila-mensaje" data-jp-chat="' + esc(otro) + '">' +
            avatarHtml(otro, avatar, '', j ? (j.enPartida ? 'partida' : j.enLinea) : null) +
            '<span class="jp-nombre">' + esc(otro) +
            '<small>' + (esMio ? 'Tú: ' : '') + esc(m.texto || '') + '</small></span>' +
            '<span class="jp-mensaje-meta">' +
            '<span class="jp-nivel">' + haceCuanto(c.ts) + '</span>' +
            (noLeidos > 0 ? '<span class="jp-no-leidos">' + (noLeidos > 99 ? '99+' : noLeidos) + '</span>' : '') +
            '</span>' +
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
        if (cont) {
            ultimaListaHtml = '';
            cont.innerHTML = '<div class="jp-vacio">Cargando jugadores…</div>';
        }
    }

    // Pinta el HTML de la lista solo si ha cambiado. Así el refresco
    // automático no hace desaparecer ni parpadear la lista.
    function pintarHtmlLista(cont, html) {
        if (html === ultimaListaHtml) return;
        ultimaListaHtml = html;
        const scroll = cont.scrollTop;
        cont.innerHTML = html;
        cont.scrollTop = scroll;
    }

    function pintarHtmlFicha(lado, html) {
        if (html === ultimaFichaHtml) return;
        ultimaFichaHtml = html;
        lado.innerHTML = html;
    }

    // Chat privado (estilo sala de espera)
    function pintarChatPrivado() {
        const cont = document.getElementById('jp-lista');
        if (!cont || !chatNick) return;
        const yo = miNick().toLowerCase();
        const otro = String(chatNick).toLowerCase();
        const msgs = leerMensajes().filter(function (m) {
            const de = String(m.de || '').toLowerCase();
            const para = String(m.para || '').toLowerCase();
            return (de === yo && para === otro) || (de === otro && para === yo);
        }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });

        const j = jugadores.find(function (x) { return String(x.nick).toLowerCase() === otro; });
        const enLinea = !!(j && j.enLinea);

        // Si no hay mensajes nuevos ni cambia la presencia, no repintamos:
        // así el chat no parpadea ni se pierde lo que se está escribiendo.
        const ultimoTs = msgs.length ? (msgs[msgs.length - 1].ts || 0) : 0;
        const firma = String(chatNick) + '|' + msgs.length + '|' + ultimoTs + '|' + (enLinea ? '1' : '0');
        if (firma === chatFirma && document.getElementById('jp-chat-input')) return;
        chatFirma = firma;
        ultimaListaHtml = '__chat__';

        const inputPrev = document.getElementById('jp-chat-input');
        const borrador = inputPrev ? inputPrev.value : '';
        const teniaFoco = !!inputPrev && document.activeElement === inputPrev;
        let caret = null;
        try { caret = teniaFoco ? inputPrev.selectionStart : null; } catch (e) { }

        const burbujas = msgs.length
            ? msgs.map(function (m) {
                const mio = String(m.de).toLowerCase() === yo;
                return '<div class="jp-chat-msg ' + (mio ? 'mio' : 'suyo') + '">' +
                    '<span>' + esc(m.texto) + '</span>' +
                    '<small>' + haceCuanto(m.ts) + '</small></div>';
            }).join('')
            : '<div class="jp-vacio">No hay mensajes todavía. Escribe el primero.</div>';

        cont.innerHTML = '' +
            '<div class="jp-chat">' +
            '<div class="jp-chat-head">' +
            '<button class="jp-chat-volver" type="button" data-jp-chat-volver="1" title="Volver a jugadores">←</button>' +
            '<b>' + esc(chatNick) + '</b>' +
            '<small class="' + (enLinea ? 'on' : 'off') + '">● ' + (enLinea ? 'En línea' : 'Desconectado') + '</small>' +
            '</div>' +
            '<div class="jp-chat-log" id="jp-chat-log">' + burbujas + '</div>' +
            '<div class="jp-chat-form">' +
            '<input id="jp-chat-input" type="text" maxlength="160" placeholder="Escribe un mensaje…" autocomplete="off">' +
            '<button type="button" id="jp-chat-send" title="Enviar">➤</button>' +
            '</div>' +
            '</div>';

        const log = document.getElementById('jp-chat-log');
        if (log) log.scrollTop = log.scrollHeight;
        const input = document.getElementById('jp-chat-input');
        if (input) {
            if (borrador) input.value = borrador;
            if (teniaFoco || !inputPrev) {
                setTimeout(function () {
                    try {
                        input.focus();
                        if (caret != null) input.setSelectionRange(caret, caret);
                    } catch (e) { }
                }, 30);
            }
        }
    }

    function pintarLista() {
        const cont = document.getElementById('jp-lista');
        if (!cont) return;

        // Chat privado abierto
        if (tabActual === 'mensajes' && chatNick) {
            pintarChatPrivado();
            pintarTabs();
            return;
        }

        // Pestaña de mensajes privados: una fila por conversación
        if (tabActual === 'mensajes') {
            const convs = conversaciones();
            if (!convs.length) {
                pintarHtmlLista(cont, '<div class="jp-vacio">No tienes mensajes privados.</div>');
            } else {
                pintarHtmlLista(cont, convs.slice(0, 40).map(filaConversacionHtml).join(''));
            }
            pintarResumen(convs.length);
            actualizarBadge();
            pintarTabs();
            const pagM = document.getElementById('jp-pag');
            if (pagM) pagM.textContent = convs.length ? '1 / 1' : '0 / 0';
            return;
        }

        // Pestaña de solicitudes: lista independiente
        if (tabActual === 'solicitudes') {
            if (!solicitudes.length) {
                pintarHtmlLista(cont, '<div class="jp-vacio">No tienes solicitudes pendientes.</div>');
            } else {
                pintarHtmlLista(cont, solicitudes.map(filaPeticionHtml).join(''));
            }
            pintarResumen(solicitudes.length);
            actualizarBadge();
            pintarTabs();
            return;
        }

        const lista = listaFiltrada();
        if (!lista.length) {
            let msg;
            if (tabActual === 'amigos') {
                msg = 'Todavía no tienes amigos. Envía una solicitud desde «Recientes» o con «Añadir amigo».';
            } else if (tabActual === 'bloqueados') {
                msg = 'No has bloqueado a ningún jugador.';
            } else if (busqueda) {
                msg = 'Ningún jugador coincide con «' + esc(busqueda) + '».';
            } else {
                msg = 'Todavía no hay jugadores registrados.';
            }
            pintarHtmlLista(cont, '<div class="jp-vacio">' + msg + '</div>');
            pintarResumen(0);
            actualizarBadge();
            pintarTabs();
            const pag0 = document.getElementById('jp-pag');
            if (pag0) pag0.textContent = '0 / 0';
            return;
        }

        const totalPag = Math.max(1, Math.ceil(lista.length / POR_PAGINA_JP));
        if (paginaJp > totalPag) paginaJp = totalPag;
        if (paginaJp < 1) paginaJp = 1;
        const trozo = lista.slice((paginaJp - 1) * POR_PAGINA_JP, paginaJp * POR_PAGINA_JP);

        pintarHtmlLista(cont, trozo.map(filaHtml).join(''));
        const pag = document.getElementById('jp-pag');
        if (pag) pag.textContent = paginaJp + ' / ' + totalPag;
        pintarResumen(lista.length);
        actualizarBadge();
        try { renderLado(); } catch (e) { }
        try { pintarTabs(); } catch (e) { }
    }

    function pintarResumen(total) {
        const el = document.getElementById('jp-resumen');
        if (!el) return;
        const enLinea = jugadores.filter(function (j) { return j.enLinea; }).length;
        if (tabActual === 'mensajes') {
            el.textContent = total + (total === 1 ? ' conversación' : ' conversaciones');
            return;
        }
        let txt = total + (total === 1 ? ' jugador' : ' jugadores') + ' · ' + enLinea + ' en línea';
        if (solicitudes.length) txt += ' · ' + solicitudes.length + (solicitudes.length === 1 ? ' solicitud' : ' solicitudes');
        el.textContent = txt;
    }

    function pintarTabs() {
        const amigosLista = leerAmigos();
        const amigosSet = amigosLista.map(function (n) { return String(n).toLowerCase(); });
        const amigosOnline = jugadores.filter(function (j) {
            return j.enLinea && amigosSet.indexOf(String(j.nick).toLowerCase()) !== -1;
        }).length;
        document.querySelectorAll('.jp-tab').forEach(function (b) {
            b.classList.toggle('activo', b.dataset.jpTab === tabActual);
            // Amigos (conectados / total)
            if (b.dataset.jpTab === 'amigos') b.textContent = 'Amigos (' + amigosOnline + '/' + amigosLista.length + ')';
            if (b.dataset.jpTab === 'solicitudes') b.textContent = 'Solicitudes (' + solicitudes.length + ')';
            if (b.dataset.jpTab === 'mensajes') {
                const noLeidos = totalNoLeidos();
                b.textContent = 'Mensajes' + (noLeidos ? ' (' + (noLeidos > 99 ? '99+' : noLeidos) + ')' : '');
            }
            if (b.dataset.jpTab === 'recientes') b.textContent = 'Jugados recientemente';
        });
        // Barra lateral activa
        document.querySelectorAll('.jp-side-btn').forEach(function (b) {
            const sec = b.dataset.jpSec;
            const activo = (sec === tabActual) || (sec === 'amigos' && (tabActual === 'solicitudes' || tabActual === 'amigos'));
            b.classList.toggle('activo', activo);
        });
        const buscador = document.getElementById('jp-buscador');
        if (buscador) buscador.style.display = (tabActual === 'buscar') ? '' : 'none';
        const titulos = { amigos: 'Amigos', recientes: 'Jugados recientemente', buscar: 'Buscar', bloqueados: 'Bloqueados', solicitudes: 'Solicitudes', mensajes: 'Mensajes' };
        const mainTitulo = document.getElementById('jp-main-titulo');
        if (mainTitulo) mainTitulo.textContent = titulos[tabActual] || 'Jugadores';
    }

    function cambiarTab(tab) {
        tabActual = tab;
        paginaJp = 1;
        detalleNick = null;
        chatFirma = '';
        chatNick = null;
        const modalChat = document.querySelector('.jp-modal-grande');
        if (modalChat) modalChat.classList.remove('jp-chat-abierto');
        if (tab !== 'buscar') busqueda = '';
        const buscador = document.getElementById('jp-buscador');
        if (buscador && tab !== 'buscar') buscador.value = '';
        if (tab === 'buscar') {
            setTimeout(function () { try { buscador.focus(); } catch (e) { } }, 60);
        }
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
            '<div class="jp-modal jp-modal-grande">' +
            '<header class="jp-top">' +
            '<button class="jp-back" id="jp-cerrar" type="button" title="Volver">←</button>' +
            '<div class="jp-head-txt"><h1>JUGADORES</h1><p>Gestiona tus amigos y jugadores</p></div>' +
            '<div class="top-actions jp-top-actions">' +
            '<div class="profile-capsule" id="jpProfileCapsule" role="button" tabindex="0" title="Ver perfil">' +
            '<div class="profile-avatar" id="jpProfileAvatar">🧢</div>' +
            '<div class="profile-details">' +
            '<div class="profile-name-row"><span class="profile-name">Entrenador</span><span class="profile-level">Nv. 1</span></div>' +
            '<div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '<div class="xp-text">0 / 100 XP</div>' +
            '</div>' +
            '</div>' +
            '<button class="menu-icon-btn" type="button" id="jpLogros" title="Logros">🏆</button>' +
            '<button class="menu-icon-btn" type="button" id="jpHistorial" title="Historial">📖</button>' +
            '<button class="menu-icon-btn" type="button" id="jpAjustes" title="Ajustes">⚙️</button>' +
            '</div>' +
            '</header>' +
            '<div class="jp-body">' +
            '<aside class="jp-side">' +
            '<button class="jp-side-btn activo" type="button" data-jp-sec="amigos">👥 <span>Amigos</span></button>' +
            '<button class="jp-side-btn" type="button" data-jp-sec="recientes">🕐 <span>Recientes</span></button>' +
            '<button class="jp-side-btn" type="button" data-jp-sec="buscar">🔍 <span>Buscar</span></button>' +
            '<button class="jp-side-btn" type="button" data-jp-sec="bloqueados">🚫 <span>Bloqueados</span></button>' +
            '</aside>' +
            '<main class="jp-main">' +
            '<div class="jp-main-head"><h2 id="jp-main-titulo">Amigos</h2><p>Gestiona tus amigos y jugadores</p></div>' +
            '<div class="jp-tabs-bar">' +
            '<button class="jp-tab activo" type="button" data-jp-tab="amigos">Amigos (0/60)</button>' +
            '<button class="jp-tab" type="button" data-jp-tab="solicitudes">Solicitudes (0)</button>' +
            '<button class="jp-tab" type="button" data-jp-tab="mensajes">Mensajes (0)</button>' +
            '</div>' +
            '<input class="jp-buscador" id="jp-buscador" type="text" maxlength="16" placeholder="Buscar jugador…" autocomplete="off" spellcheck="false" style="display:none;">' +
            '<div class="jp-lista" id="jp-lista"></div>' +
            '<div class="jp-pie">' +
            '<button class="jp-pag-btn" type="button" id="jp-prev">‹</button>' +
            '<span id="jp-pag">1 / 1</span>' +
            '<button class="jp-pag-btn" type="button" id="jp-next">›</button>' +
            '</div>' +
            '<div class="jp-resumen" id="jp-resumen"></div>' +
            '</main>' +
            '<aside class="jp-lado" id="jp-lado"></aside>' +
            '</div>' +
            '</div>';

        document.body.appendChild(ov);
        construido = true;

        ov.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target && e.target.id === 'jp-chat-input') {
                e.preventDefault();
                const txt = e.target.value || '';
                if (txt.trim() && chatNick) enviarMensajeDirecto(chatNick, txt.trim());
            }
        });

        ov.addEventListener('click', function (e) {
            // Vista a pantalla completa: solo se cierra con la flecha de volver
            if (e.target.closest && e.target.closest('#jp-cerrar')) { cerrar(); return; }

            if (e.target.closest('[data-jp-cerrar-detalle]')) {
                detalleNick = null;
                pintarLista();
                return;
            }

            if (e.target.closest('#jpProfileCapsule')) {
                cerrar();
                const b = document.getElementById('miBtnMiAvatar');
                if (b) b.click();
                return;
            }
            if (e.target.closest('#jpLogros')) {
                cerrar();
                const b = document.getElementById('btnLogrosPerfil');
                if (b) b.click();
                return;
            }
            if (e.target.closest('#jpHistorial')) {
                cerrar();
                if (window.PerfilUsuario && typeof window.PerfilUsuario.abrir === 'function') {
                    window.PerfilUsuario.abrir('historial');
                }
                return;
            }
            if (e.target.closest('#jpAjustes')) {
                cerrar();
                const b = document.getElementById('btnAjustesMenu');
                if (b) b.click();
                return;
            }

            const sec = e.target.closest('[data-jp-sec]');
            if (sec) { cambiarTab(sec.dataset.jpSec); return; }

            const tab = e.target.closest('.jp-tab');
            if (tab) { cambiarTab(tab.dataset.jpTab); return; }

            if (e.target.closest('#jp-prev')) { if (paginaJp > 1) { paginaJp--; pintarLista(); } return; }
            if (e.target.closest('#jp-next')) { paginaJp++; pintarLista(); return; }

            const bloquear = e.target.closest('[data-jp-bloquear]');
            if (bloquear) {
                const nick = bloquear.dataset.jpBloquear;
                const arr = leerBloqueados();
                if (!arr.some(function (n) { return String(n).toLowerCase() === String(nick).toLowerCase(); })) arr.push(nick);
                guardarBloqueados(arr);
                pintarLista();
                return;
            }
            const desbloquear = e.target.closest('[data-jp-desbloquear]');
            if (desbloquear) {
                const nick = desbloquear.dataset.jpDesbloquear;
                guardarBloqueados(leerBloqueados().filter(function (n) { return String(n).toLowerCase() !== String(nick).toLowerCase(); }));
                if (detalleNick && String(detalleNick).toLowerCase() === String(nick).toLowerCase()) detalleNick = null;
                pintarLista();
                return;
            }
            const invitar = e.target.closest('[data-jp-invitar]');
            if (invitar) {
                if (typeof window.abrirCrearSala === 'function') window.abrirCrearSala();
                else window.alert('Crea una sala online y comparte el código con ' + invitar.dataset.jpInvitar);
                return;
            }
            const mensaje = e.target.closest('[data-jp-mensaje]');
            if (mensaje) {
                abrirChat(mensaje.dataset.jpMensaje);
                return;
            }

            if (e.target.closest('[data-jp-chat-volver]')) {
                cerrarChat();
                return;
            }
            if (e.target.closest('#jp-chat-send')) {
                const inp = document.getElementById('jp-chat-input');
                const txt = inp ? inp.value : '';
                if (txt && txt.trim() && chatNick) enviarMensajeDirecto(chatNick, txt.trim());
                return;
            }
            const chat = e.target.closest('[data-jp-chat]');
            if (chat) {
                abrirChat(chat.dataset.jpChat);
                return;
            }

            const quitar = e.target.closest('[data-jp-quitar]');
            if (quitar) {
                const nick = quitar.dataset.jpQuitar;
                const amigos = leerAmigos().filter(function (n) { return String(n).toLowerCase() !== String(nick).toLowerCase(); });
                guardarAmigos(amigos);
                pintarLista();
                return;
            }

            const ver = e.target.closest('[data-jp-ver]');
            if (ver && !e.target.closest('[data-jp-quitar],[data-jp-solicitar],[data-jp-bloquear],[data-jp-desbloquear]')) {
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

            if (e.target.closest('#jp-anadir') || e.target.closest('#jp-anadir-lado')) {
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


    // (El acceso a "Jugadores" ya no aparece dentro del Panel de Usuario:
    //  solo se abre desde el menu principal.)
    function inyectarBotonPerfil() {
        // Intencionadamente vacio: no se anade el boton al panel de usuario.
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

        // En móvil, la ficha se muestra como panel al seleccionar un jugador
        const modal = document.querySelector('.jp-modal-grande');
        if (modal) modal.classList.toggle('jp-detalle-abierto', !!detalleNick);

        const yo = miNick();
        const j = detalleNick
            ? jugadores.find(function (x) { return String(x.nick).toLowerCase() === String(detalleNick).toLowerCase(); })
            : null;

        if (!j) {
            pintarHtmlFicha(lado, '' +
                '<div class="jp-card jp-card-vacia">' +
                '<div class="jp-card-icono">👤</div>' +
                '<div class="jp-card-vacia-txt">Selecciona un jugador<br>para ver su ficha</div>' +
                '<button class="jp-add" type="button" id="jp-anadir-lado">👤 Añadir amigo</button>' +
                '<div class="jp-lado-nota">Tu nick: <b>' + esc(yo) + '</b></div>' +
                '</div>');
            return;
        }

        const amigos = leerAmigos().map(function (n) { return String(n).toLowerCase(); });
        const esAmigo = amigos.indexOf(String(j.nick).toLowerCase()) !== -1;
        const bloqueado = estaBloqueado(j.nick);
        const env = enviadas();
        const pendiente = Object.keys(env).some(function (k) {
            return String(env[k].para || '').toLowerCase() === String(j.nick).toLowerCase();
        });
        const nivelNum = (typeof j.nivel === 'number' && j.nivel > 0) ? j.nivel : 1;
        const nivel = 'Nv. ' + nivelNum;
        const estado = bloqueado
            ? 'Bloqueado'
            : (j.enLinea ? 'En línea' : (j.ultima ? ('Visto ' + haceCuanto(j.ultima)) : 'Desconectado'));

        // Partidas, victorias y racha a partir del historial
        const historial = (j.historial || []).filter(function (h) { return h && h.resultado; });
        const victorias = historial.filter(function (h) { return h.resultado === 'victoria'; }).length;
        const derrotas = historial.filter(function (h) { return h.resultado === 'derrota'; }).length;
        const partidasNum = (typeof j.partidas === 'number' && j.partidas > 0) ? j.partidas : historial.length;
        let racha = 0;
        let tipoRacha = '';
        for (let i = 0; i < historial.length; i++) {
            const r = historial[i].resultado;
            if (!tipoRacha) { tipoRacha = r; racha = 1; }
            else if (r === tipoRacha) racha++;
            else break;
        }
        const rachaTxt = racha ? ((tipoRacha === 'victoria' ? '+' : '-') + racha) : '0';
        const ratio = partidasNum ? Math.round((victorias / partidasNum) * 100) : 0;
        // Datos reales del perfil (si el jugador está online, llegan por presencia)
        const victoriasMostrar = (typeof j.victoriasPerfil === 'number') ? j.victoriasPerfil : victorias;
        const partidasMostrar = (typeof j.partidasPerfil === 'number') ? j.partidasPerfil : partidasNum;
        const ratioMostrar = (typeof j.ratioPerfil === 'number') ? j.ratioPerfil : ratio;
        const pctXp = (typeof j.xpPct === 'number')
            ? Math.max(0, Math.min(100, j.xpPct))
            : Math.max(8, Math.min(100, (nivelNum % 10) * 10 || 40));
        const xpMax = (typeof j.xpNec === 'number' && j.xpNec > 0) ? Math.round(j.xpNec) : (100 + nivelNum * 100);
        const xpActual = (typeof j.xpEn === 'number') ? Math.round(j.xpEn) : Math.max(0, Math.round((pctXp / 100) * xpMax));
        let rachaLabel = 'Sin racha';
        if (racha > 0 && tipoRacha === 'victoria') rachaLabel = racha >= 3 ? 'Racha imparable' : 'Racha positiva';
        else if (racha > 0 && tipoRacha === 'derrota') rachaLabel = 'Racha negativa';
        const titulo = j.tituloPerfil || 'Entrenador';
        const frase = j.frasePerfil || j.frase || (esAmigo ? '¡Vamos a jugar juntos!' : 'Entrenador de Pokémon TFT');

        // Insignias: las que el jugador tiene puestas en su tarjeta.
        // Si aún no llegan por presencia (cache antigua), se usan medallas automáticas.
        const insigniasSel = Array.isArray(j.insigniasPerfil) ? j.insigniasPerfil.slice(0, 4) : [];
        const medallas = [];
        if (insigniasSel.length) {
            insigniasSel.forEach(function (id) {
                const info = insigniaInfo(id);
                if (info) medallas.push('<span class="jp-card-medal" title="' + esc(info.nombre) + '">' + info.icono + '</span>');
            });
        } else {
            if (nivelNum >= 5) medallas.push('<span class="jp-card-medal" title="Nivel 5+">⭐</span>');
            if (partidasMostrar >= 10) medallas.push('<span class="jp-card-medal" title="10+ partidas">🎖️</span>');
            if (victoriasMostrar > 0) medallas.push('<span class="jp-card-medal" title="Con victorias">🏆</span>');
            if (racha >= 3 && tipoRacha === 'victoria') medallas.push('<span class="jp-card-medal" title="Racha de 3+">🔥</span>');
        }
        const medallasSlots = [];
        for (let i = 0; i < 4; i++) {
            medallasSlots.push(medallas[i] || '<span class="jp-card-medal vacia"></span>');
        }

        let htmlHist = '';
        if (j.historial && j.historial.length) {
            htmlHist = j.historial.slice(0, 3).map(function (h) {
                const cuando = h.inicio ? new Date(h.inicio).toLocaleDateString('es-ES') : '—';
                let res = 'Sin terminar';
                let cls = 'jp-det-res-neutro';
                if (h.resultado === 'victoria') { res = 'Victoria'; cls = 'jp-det-res-ok'; }
                else if (h.resultado === 'derrota') { res = 'Derrota'; cls = 'jp-det-res-mal'; }
                return '<div class="jp-det-partida">' +
                    '<span class="jp-det-cuando">' + esc(cuando) + '</span>' +
                    '<span class="' + cls + '">' + res + (h.ronda ? ' · R' + h.ronda : '') + '</span>' +
                    '</div>';
            }).join('');
        } else {
            htmlHist = '<div class="jp-det-vacio">Sin partidas registradas.</div>';
        }

        let acciones = '';
        if (bloqueado) {
            acciones = '<button class="jp-card-btn peligro" type="button" data-jp-desbloquear="' + esc(j.nick) + '">🚫 Desbloquear</button>';
        } else {
            acciones += '<button class="jp-card-btn" type="button" data-jp-invitar="' + esc(j.nick) + '">⚔️ Invitar a partida</button>';
            acciones += '<button class="jp-card-btn" type="button" data-jp-mensaje="' + esc(j.nick) + '">✉️ Enviar mensaje</button>';
            if (esAmigo) {
                acciones += '<button class="jp-card-btn" type="button" data-jp-quitar="' + esc(j.nick) + '">⭐ Quitar amigo</button>';
            } else if (pendiente) {
                acciones += '<span class="jp-card-nota">Solicitud enviada (pendiente)</span>';
            } else {
                acciones += '<button class="jp-card-btn" type="button" data-jp-solicitar="' + esc(j.nick) + '">👤 Añadir amigo</button>';
            }
            acciones += '<button class="jp-card-btn peligro" type="button" data-jp-bloquear="' + esc(j.nick) + '">🚫 Bloquear</button>';
        }

        pintarHtmlFicha(lado, '' +
            '<button class="jp-card-cerrar" type="button" data-jp-cerrar-detalle="1" title="Volver">← Volver</button>' +
            '<div class="jp-card">' +
            '<div class="jp-card-avatar">' + avatarHtml(j.nick, j.avatar, 'jp-card-avatar-img', j.enPartida ? 'partida' : j.enLinea) + '</div>' +
            '<span class="jp-card-emote">' + (j.emote || '😀') + '</span>' +
            '<div class="jp-card-name">' + esc(j.nick) + '</div>' +
            '<div class="jp-card-level">' + nivel + '</div>' +
            '<div class="jp-card-estado ' + (j.enLinea && !bloqueado ? 'on' : 'off') + '">● ' + esc(estado) + '</div>' +
            '<div class="jp-card-xp"><div class="jp-card-xp-fill" style="width:' + pctXp + '%"></div></div>' +
            '<div class="jp-card-xp-txt">' + xpActual + ' / ' + xpMax + ' EXP</div>' +
            '<div class="jp-card-titulo" title="Título">👑 ' + esc(titulo) + '</div>' +
            (racha > 0 ? '<div class="jp-card-racha" title="Racha: ' + rachaTxt + '">🔥 ' + esc(rachaLabel) + '</div>' : '') +
            '<div class="jp-card-stats">' +
            '<div><b>' + victoriasMostrar + '</b><span>Victorias</span></div>' +
            '<div><b>' + partidasMostrar + '</b><span>Partidas</span></div>' +
            '<div><b>' + ratioMostrar + '%</b><span>Ratio</span></div>' +
            '</div>' +
            '<div class="jp-card-badges">' + medallasSlots.join('') + '</div>' +
            '<div class="jp-card-phrase">“' + esc(frase) + '”</div>' +
            '<div class="jp-card-acciones">' + acciones + '</div>' +
            '</div>' +
            '<div class="jp-lado-extra">' +
            '<div class="jp-det-datos">' +
            '<div><span>Insignias</span><b>' + insigniasSel.length + ' / 4</b></div>' +
            '<div><span>Derrotas</span><b>' + derrotas + '</b></div>' +
            '<div><span>Jugado</span><b>' + Math.round(j.minutos || 0) + ' min</b></div>' +
            '</div>' +
            '<div class="jp-det-sub">Historial reciente</div>' +
            '<div class="jp-det-lista">' + htmlHist + '</div>' +
            '</div>');
    }

    // ---------- abrir / cerrar ----------
    function abrir() {
        construir();
        const ov = document.getElementById('jp-overlay');
        if (!ov) return;
        const mio = document.getElementById('jp-mi-nick');
        if (mio) mio.textContent = miNick();
        actualizarCapsulaJp();
        ov.classList.add('abierto');
        cambiarTab(tabActual);
        cargar();

        // Refrescar presencia mientras la vista está abierta (servidor propio)
        if (window._jpPoll) clearInterval(window._jpPoll);
        window._jpPoll = setInterval(function () {
            const o = document.getElementById('jp-overlay');
            if (o && o.classList.contains('abierto')) cargar(true);
        }, 15000);
    }

    function cerrar() {
        const ov = document.getElementById('jp-overlay');
        if (ov) ov.classList.remove('abierto');
        chatNick = null;
        chatFirma = '';
        const modalChat = document.querySelector('.jp-modal-grande');
        if (modalChat) modalChat.classList.remove('jp-chat-abierto');
        if (window._jpPoll) { clearInterval(window._jpPoll); window._jpPoll = null; }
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
        // Con servidor propio se puede refrescar más a menudo; con ntfy, menos
        const ms = (location.protocol === 'file:') ? 45000 : 15000;
        setInterval(refrescarSolicitudes, ms);
    });
})();
