// ============================================================
// PANTALLA: SALA DE ESPERA (lobby online)
// - Muestra el codigo, la configuracion y los jugadores conectados.
// - "¡Comenzar partida!" cierra la espera y deja el juego listo.
// ============================================================
(function () {
    'use strict';

    const MAX = 8;
    let construido = false;
    let poll = null;
    let estado = { codigo: '', soyCreador: false, jugadores: [], chat: [], chatAbierto: true, yoListo: false, sinServidor: false, host: null, allReady: false };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function cfg() {
        const c = window._salaConfig || {};
        let arena = c.arenaNombre || '';
        if (!arena && c.arena) {
            try {
                if (window.Logros && Array.isArray(Logros.MAPAS)) {
                    const m = Logros.MAPAS.find(function (x) { return x && x.id === c.arena; });
                    if (m && m.nombre) arena = m.nombre;
                }
            } catch (e) { }
        }
        return {
            modo: c.modo === 'rapido' ? 'Rápido' : 'Normal',
            arena: arena || 'Isla Flotante',
            privacidad: c.privacidad || 'Pública',
            clave: String(c.clave || '').trim()
        };
    }

    // Refresca los datos de configuración mostrados en la sala (la vista se
    // construye una sola vez, pero la configuración puede cambiar entre salas).
    function pintarConfig() {
        const c = cfg();
        const m = document.getElementById('seCfgModo'); if (m) m.textContent = c.modo;
        const a = document.getElementById('seCfgArena'); if (a) a.textContent = c.arena;
        const p = document.getElementById('seCfgPrivacidad'); if (p) p.textContent = c.privacidad;
    }

    function construir() {
        const vista = document.getElementById('vistaSalaEspera');
        if (!vista || construido) return;
        construido = true;
        const c = cfg();

        vista.innerHTML = '' +
            '<div class="se-wrap">' +
            '  <div class="se-cab">' +
            '    <button class="se-back" type="button" id="seVolver" title="Salir de la sala">\u2190</button>' +
            '    <div class="se-titulos">' +
            '      <h1><span class="se-rayo">\u2694\uFE0F</span> SALA DE ESPERA</h1>' +
            '      <p>Espera a que todos los jugadores se unan</p>' +
            '    </div>' +
            '  </div>' +

            '  <div class="se-top">' +
            '    <div class="se-config">' +
            '      <div class="se-config-img" id="seConfigImg"></div>' +
            '      <div class="se-config-datos">' +
            '        <div class="se-dato"><span class="se-dato-ico">\u2694\uFE0F</span><div><small>Modo de juego</small><b id="seCfgModo">' + esc(c.modo) + '</b></div></div>' +
            '        <div class="se-dato"><span class="se-dato-ico">\u26F0\uFE0F</span><div><small>Arena</small><b id="seCfgArena">' + esc(c.arena) + '</b></div></div>' +
            '        <div class="se-dato"><span class="se-dato-ico">\uD83D\uDD12</span><div><small>Privacidad</small><b id="seCfgPrivacidad">' + esc(c.privacidad) + '</b></div></div>' +
            '      </div>' +
            '    </div>' +
            '    <div class="se-codigo">' +
            '      <small>Código de sala</small>' +
            '      <div class="se-codigo-fila"><b id="seCodigo">----</b>' +
            '        <button class="se-copiar" type="button" id="seCopiar" title="Copiar código">\u2398</button></div>' +
            '      <span class="se-estado-servidor se-estado-ok" id="seEstadoServidor">\u25CF Conectado</span>' +
            '    </div>' +
            '  </div>' +

            '  <div class="se-cuerpo">' +
            '    <div class="se-col" id="seColIzq"></div>' +
            '    <div class="se-col" id="seColDer"></div>' +
            '  </div>' +

            '  <div class="se-chat-panel" id="seChatPanel">' +
            '    <div class="se-chat-log" id="seChatLog"></div>' +
            '    <div class="se-chat-form">' +
            '      <input class="se-chat-input" id="seChatInput" type="text" maxlength="160" placeholder="Escribe un mensaje..." autocomplete="off">' +
            '      <button class="se-chat-send" type="button" id="seChatEnviar" title="Enviar">\u27A4</button>' +
            '    </div>' +
            '  </div>' +

            '  <div class="se-pie">' +
            '    <button class="se-chat" type="button" id="seChat">\uD83D\uDCAC Chat</button>' +
            '    <button class="se-empezar" type="button" id="seEmpezar"><span>\u25B6</span> Jugar</button>' +
            '    <button class="se-invitar" type="button" id="seInvitar">\uD83D\uDC65 Invitar amigos</button>' +
            '  </div>' +
            '</div>';

        const inpChat = document.getElementById('seChatInput');
        if (inpChat) {
            inpChat.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); enviarChat(); }
            });
        }

        try {
            const img = document.getElementById('seConfigImg');
            if (img) img.style.backgroundImage = 'url("assets/backgrounds/sala-espera.webp")';
        } catch (e) { }

        vista.addEventListener('click', function (e) {
            if (e.target.closest('#seVolver')) { cerrar(true); return; }
            if (e.target.closest('[data-se-listo]')) { marcarListo(); return; }
            if (e.target.closest('[data-se-no-listo]')) { quitarListo(); return; }
            if (e.target.closest('#seEmpezar')) { empezar(); return; }
            if (e.target.closest('#seCopiar')) { copiar(); return; }
            if (e.target.closest('#seInvitar')) { copiar(true); return; }
            if (e.target.closest('#seChat')) { alternarChat(); return; }
            if (e.target.closest('#seChatEnviar')) { enviarChat(); return; }
        });
    }

    function slotHtml(j, esTu, esCreador) {
        if (!j) {
            return '<div class="se-slot se-slot-vacio"><span class="se-slot-avatar se-slot-avatar-vacio">\uD83D\uDC64</span>' +
                '<span class="se-slot-nombre">Jugador en espera…</span></div>';
        }
        const ini = (j.name || '?').trim().charAt(0).toUpperCase();
        const avatar = j.avatar ? ('assets/avatars/jugador/' + String(j.avatar).replace(/[^a-z0-9_-]/gi, '') + '.webp') : '';
        const img = avatar
            ? '<img class="se-slot-img" src="' + avatar + '" alt="" onerror="this.style.display=\'none\';this.parentElement.insertAdjacentText(\'beforeend\',\'' + ini + '\');">'
            : '<span class="se-slot-inicial">' + ini + '</span>';
        const estadoTxt = j.ready ? 'Listo \u2714' : 'No listo';
        let botonListo = '';
        if (esTu) {
            botonListo = j.ready
                ? '<button class="se-listo-chip" type="button" data-se-no-listo="1" title="Volver a No listo">Cancelar</button>'
                : '<button class="se-listo-btn" type="button" data-se-listo="1">Listo</button>';
        }
        return '<div class="se-slot' + (esTu ? ' se-slot-yo' : '') + '" data-se-pid="' + esc(j.pid || '') + '">' +
            (esCreador ? '<span class="se-corona">\uD83D\uDC51</span>' : '') +
            '<span class="se-slot-avatar">' + img + '</span>' +
            '<span class="se-slot-datos"><b>' + esc(j.name || 'Jugador') + '</b>' +
            '<small class="' + (j.ready ? 'se-listo' : 'se-no-listo') + '">' + estadoTxt + '</small></span>' +
            botonListo +
            '</div>';
    }

    function pintarJugadores() {
        const colIzq = document.getElementById('seColIzq');
        const colDer = document.getElementById('seColDer');
        if (!colIzq || !colDer) return;

        const lista = estado.jugadores.slice(0, MAX);
        const miPid = window._onlinePid || '';
        const slots = [];
        for (let i = 0; i < MAX; i++) {
            const j = lista[i] || null;
            const miNombre = (window.nombreJugador || '').toLowerCase();
            const esTu = !!j && (j.pid && miPid
                ? (j.pid === miPid)
                : (String(j.name || '').toLowerCase() === miNombre));
            const esCreador = !!j && !!estado.host && j.pid === estado.host;
            slots.push(slotHtml(j, esTu, esCreador));
        }
        colIzq.innerHTML = slots.slice(0, 4).join('');
        colDer.innerHTML = slots.slice(4).join('');
    }


    // ---------- Chat ----------
    function alternarChat() {
        // El chat esta siempre visible: el boton solo lleva el foco al campo
        estado.chatAbierto = true;
        const inp = document.getElementById('seChatInput');
        if (inp) { try { inp.focus(); } catch (e) { } }
        pintarChat();
    }

    function colorNick(nick) {
        const paleta = ['#7dd3fc', '#4ade80', '#fbbf24', '#f472b6', '#c084fc', '#fb923c', '#38bdf8', '#a3e635'];
        let h = 0;
        const t = String(nick || '');
        for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 997;
        return paleta[h % paleta.length];
    }

    function horaCorta(ts) {
        try {
            const d = new Date(Number(ts) || Date.now());
            return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        } catch (e) { return ''; }
    }

    function pintarChat() {
        const log = document.getElementById('seChatLog');
        if (!log) return;
        const lista = estado.chat || [];
        const aviso = estado.sinServidor
            ? '<div class="se-chat-sistema se-chat-aviso">\u26A0 No se puede conectar con el servidor de salas. Abre el juego desde la URL del servidor (la que ejecuta servidor-online.js), no desde una copia estática.</div>'
            : '';
        if (!lista.length) {
            log.innerHTML = aviso + '<div class="se-chat-vacio">Aún no hay mensajes. ¡Saluda a tus amigos!</div>';
            return;
        }
        log.innerHTML = aviso + lista.map(function (m) {
            const hora = m.ts ? ('[' + horaCorta(m.ts) + '] ') : '';
            if (m.sistema) {
                return '<div class="se-chat-sistema"><span class="se-chat-hora">' + esc(hora) + '</span>\u2022 ' + esc(m.texto) + '</div>';
            }
            return '<div class="se-chat-msg"><span class="se-chat-hora">' + esc(hora) + '</span><b style="color:' + colorNick(m.nick) + '">' + esc(m.nick) + ':</b> ' + esc(m.texto) + '</div>';
        }).join('');
        log.scrollTop = log.scrollHeight;
    }

    async function enviarChat() {
        const inp = document.getElementById('seChatInput');
        if (!inp) return;
        const texto = String(inp.value || '').trim().slice(0, 160);
        if (!texto || !estado.codigo) return;
        inp.value = '';
        const nick = window.nombreJugador || 'Tú';
        estado.chat.push({ nick: nick, texto: texto, ts: Date.now() });
        pintarChat();
        try {
            await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    room: estado.codigo,
                    pid: window._onlinePid || '',
                    name: nick,
                    texto: texto
                })
            });
        } catch (e) { }
        setTimeout(refrescar, 400);
    }

    function pintarEstadoServidor() {
        const el = document.getElementById('seEstadoServidor');
        if (!el) return;
        if (estado.sinServidor) {
            el.textContent = '\u26A0 Sin conexión con el servidor';
            el.className = 'se-estado-servidor se-estado-mal';
        } else {
            el.textContent = '\u25CF Conectado';
            el.className = 'se-estado-servidor se-estado-ok';
        }
    }

    async function refrescar() {
        if (!estado.codigo) return;
        try {
            const r = await fetch('/api/state?room=' + encodeURIComponent(estado.codigo) + '&pid=' + encodeURIComponent(window._onlinePid || ''), { cache: 'no-store' });
            if (!r.ok) throw new Error('http ' + r.status);
            const d = await r.json();
            if (estado.sinServidor) { estado.sinServidor = false; pintarEstadoServidor(); }
            if (d && Array.isArray(d.players) && !d.players.some(p => p.pid === window._onlinePid)) {
                estado.allReady = false;
                estado.sinServidor = true;
                pintarEstadoServidor(); pintarBotonEmpezar();
                return;
            }
            if (d && d.maxHumanos) window._salaMaxHumanos = d.maxHumanos;
            if (d && d.started === true) {
                // La partida ya ha empezado en el servidor: cerrar la espera
                if (document.getElementById('vistaSalaEspera') &&
                    document.getElementById('vistaSalaEspera').classList.contains('activa')) {
                    const restante = (d.prepUntil && d.prepUntil > Date.now())
                        ? Math.max(3, Math.round((d.prepUntil - Date.now()) / 1000))
                        : null;
                    entrarAlJuego(restante);
                }
                return;
            }
            if (d && Array.isArray(d.players)) {
                const local = { name: window.nombreJugador || 'Tú', avatar: window.avatarJugador || 'rojo', ready: false };
                const delServidor = d.players.map(function (p) {
                    return { pid: p.pid, name: p.name, avatar: p.avatar, ready: !!p.ready };
                });
                const hayLocal = delServidor.some(function (p) {
                    return p.pid === window._onlinePid;
                });
                estado.jugadores = hayLocal ? delServidor : [local].concat(delServidor);
                estado.yoListo = delServidor.some(p => p.pid === window._onlinePid && p.ready);
                estado.host = d.host || null;
                estado.allReady = d.allReady === true;
                if (window._onlinePid && estado.host) estado.soyCreador = (estado.host === window._onlinePid);
                if (estado.host && estado.host === window._onlinePid) estado.soyCreador = true;
                pintarJugadores();
                pintarBotonEmpezar();
                try {
                    if (window.SalasRecientes && typeof window.SalasRecientes.actualizar === 'function') {
                        const c = cfg();
                        const cambios = { jugadores: estado.jugadores.length };
                        if (estado.soyCreador) { cambios.arena = c.arena; cambios.privacidad = c.privacidad; }
                        window.SalasRecientes.actualizar(estado.codigo, cambios);
                    }
                } catch (e) { }
                if (Array.isArray(d.chat)) {
                    estado.chat = d.chat.map(function (m) {
                        return { nick: m.nick, texto: m.texto, ts: m.ts, sistema: m.sistema === true };
                    });
                    pintarChat();
                }
            }
        } catch (e) {
            // Sin servidor (404 de un sitio estatico, red caida...): avisar en vez de
            // dejar la sala con solo tu jugador.
            if (!estado.sinServidor) {
                estado.sinServidor = true;
                pintarEstadoServidor();
                if (estado.chatAbierto) pintarChat();
            }
        }
    }

    function abrir(opts) {
        opts = opts || {};
        construir();
        pintarConfig();
        estado.codigo = String(opts.codigo || window._onlineSala || '').toUpperCase();
        estado.soyCreador = opts.creador === true;
        estado.yoListo = false;
        estado.jugadores = [{ pid: window._onlinePid || '', name: window.nombreJugador || 'Tú', avatar: window.avatarJugador || 'rojo', ready: false }];

        const cod = document.getElementById('seCodigo');
        if (cod) cod.textContent = estado.codigo || '----';

        pintarJugadores();
        pintarEstadoServidor();
        pintarBotonEmpezar();

        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) { v.classList.remove('activa'); });
        const vista = document.getElementById('vistaSalaEspera');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('se-modo', 'se-espera');
        document.body.classList.remove('us-modo', 'cs-modo', 'mi-modos', 'modo-1j');
        // Aviso local al entrar (el servidor lo replica para los demas)
        try {
            const nombre = window.nombreJugador || 'Jugador';
            const yaAvisado = (estado.chat || []).some(function (m) {
                return m.sistema && String(m.texto || '').indexOf(nombre + ' se ha unido') === 0;
            });
            if (!yaAvisado) {
                estado.chat.push({ sistema: true, texto: nombre + ' se ha unido a la sala', ts: Date.now() });
            }
        } catch (e) { }

        const panelChat = document.getElementById('seChatPanel');
        if (panelChat) panelChat.classList.add('abierto');
        const btnChat = document.getElementById('seChat');
        if (btnChat) btnChat.innerHTML = '\uD83D\uDCAC Chat';
        pintarChat();

        if (poll) clearInterval(poll);
        poll = setInterval(refrescar, 2000);
        setTimeout(refrescar, 600);
    }

    function cerrar(salirDelTodo) {
        if (poll) { clearInterval(poll); poll = null; }
        const vista = document.getElementById('vistaSalaEspera');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('se-modo', 'se-espera');
        if (salirDelTodo) {
            try { if (typeof _salirSalaOnline === 'function') _salirSalaOnline(); } catch (e) { }
            try { if (window.amistoso && typeof window.amistoso.salir === 'function') window.amistoso.salir(); } catch (e) { }
            window._onlineSala = null;
            const menu = document.getElementById('vistaMenu');
            if (menu) menu.classList.add('activa');
            document.body.classList.add('mi-modos');
        }
    }

    function marcarListo() {
        if (estado.yoListo) return;
        estado.yoListo = true;
        estado.allReady = false;
        try { if (typeof window.combatir === 'function') window.combatir(); } catch (e) { }
        const yo = (window.nombreJugador || '').toLowerCase();
        estado.jugadores.forEach(function (j) {
            if (j.pid === window._onlinePid) j.ready = true;
        });
        pintarJugadores();
        pintarBotonEmpezar();
    }

    function quitarListo() {
        estado.yoListo = false;
        estado.allReady = false;
        const yo = (window.nombreJugador || '').toLowerCase();
        estado.jugadores.forEach(function (j) {
            if (j.pid === window._onlinePid) j.ready = false;
        });
        pintarJugadores();
        pintarBotonEmpezar();
        try {
            fetch('/api/ready', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: estado.codigo, pid: window._onlinePid || '', ready: false })
            });
        } catch (e) { }
    }

    // Cierra la sala de espera y deja ver el tablero (cuando la partida arranca)
    function entrarAlJuego(restanteSeg) {
        if (poll) { clearInterval(poll); poll = null; }
        const vista = document.getElementById('vistaSalaEspera');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('se-modo', 'se-espera');
        try {
            const juego = document.getElementById('juegoContainer');
            const menu = document.getElementById('menuPrincipal');
            if (menu) menu.style.display = 'none';
            if (juego) juego.style.display = 'block';
        } catch (e) { }

        // Arrancar la partida igual que el boton JUGAR del modo 1 jugador:
        // init() reparte la tienda, el oro y el Pokemon inicial.
        try {
            window.modoDosJugadores = false;
            window.turnoJugador = 1;
            if (typeof window.actualizarInterfazTurno === 'function') window.actualizarInterfazTurno();
            if (typeof init === 'function') init();
        } catch (e) { }

        // Arranca la preparacion de la ronda 1 (colocar Pokemon y luego la oleada PvE).
        // Si el servidor ya fijo la hora de fin, se usa el tiempo restante para
        // que los dos clientes cuenten igual.
        try {
            if (typeof iniciarPrepAuto === 'function') {
                if (typeof restanteSeg === 'number' && restanteSeg > 0) iniciarPrepAuto(restanteSeg);
                else iniciarPrepAuto();
            }
        } catch (e) { }
    }

    function pintarBotonEmpezar() {
        const b = document.getElementById('seEmpezar');
        if (!b) return;
        const soyHost = estado.soyCreador === true;
        const listos = estado.allReady === true;
        const puede = soyHost && listos && estado.jugadores.length >= 2 && !estado.sinServidor;
        b.classList.toggle('se-empezar-esperando', !puede);
        b.disabled = !puede;
        if (!soyHost) b.innerHTML = '<span>\u25B6</span> Solo el anfitri\u00f3n';
        else if (estado.jugadores.length < 2) b.innerHTML = '<span>▶</span> Falta otro jugador';
        else if (!listos) b.innerHTML = '<span>\u25B6</span> Esperando Jugadores';
        else b.innerHTML = '<span>\u25B6</span> Jugar';
    }

    async function empezar() {
        // Jugar: solo el anfitrion y solo si todos estan listos
        if (estado.soyCreador !== true) return;
        if (estado.allReady !== true) return;
        const b = document.getElementById('seEmpezar');
        if (b) { b.disabled = true; b.innerHTML = '<span>\u25B6</span> Empezando\u2026'; }
        try {
            const r = await fetch('/api/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: estado.codigo, pid: window._onlinePid || '' })
            });
            const d = await r.json();
            if (!d || d.ok !== true) {
                if (b) { b.disabled = false; }
                pintarBotonEmpezar();
                return;
            }
            // Entrar YA (sin esperar al sondeo), con el tiempo que quede
            try {
                const restante = (d.prepUntil && d.prepUntil > Date.now())
                    ? Math.max(3, Math.round((d.prepUntil - Date.now()) / 1000))
                    : null;
                entrarAlJuego(restante);
            } catch (e) { }
        } catch (e) {
            if (b) b.disabled = false;
        }
    }

    function copiar(invitar) {
        const c = cfg();
        let txt;
        if (invitar) {
            txt = '¡Únete a mi sala de Pokémon TFT! Código: ' + estado.codigo;
            if (c.clave) txt += ' · Contraseña: ' + c.clave;
        } else {
            txt = estado.codigo;
        }
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt);
            } else {
                const t = document.createElement('textarea');
                t.value = txt;
                document.body.appendChild(t);
                t.select();
                document.execCommand('copy');
                t.remove();
            }
            const b = invitar ? document.getElementById('seInvitar') : document.getElementById('seCopiar');
            if (b) {
                const antes = b.dataset.txt || b.textContent;
                b.dataset.txt = antes;
                b.textContent = '¡Copiado!';
                setTimeout(function () { b.textContent = antes; }, 1400);
            }
        } catch (e) { }
    }

    window.abrirSalaEspera = abrir;
    window.cerrarSalaEspera = cerrar;
})();
