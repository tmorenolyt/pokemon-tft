// ============================================================
// PANTALLA: CREAR SALA (configuracion de la partida online)
// - Arena, privacidad (Pública / Privada), contraseña e invitar amigos.
// - El botón "Crear Sala" guarda la configuración y lanza la sala online.
// ============================================================
(function () {
    'use strict';

    // La pantalla no ofrece selector de modo: se juega en modo Normal.
    const MODO = { id: 'normal', ritmo: 'normal' };
    const PRIVACIDAD = ['Pública', 'Privada'];

    const estado = {
        arena: 0,
        privacidad: 0,      // 0 pública, 1 privada
        clave: '',
        verClave: false,
        codigo: ''          // código pre-generado para poder compartirlo antes de crear
    };

    const ICO_ATRAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
    const ICO_OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const ICO_OJO_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><line x1="3" y1="3" x2="21" y2="21"/></svg>';
    const ICO_INVITAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21v-1.5A5.5 5.5 0 0 1 7.5 14h3A5.5 5.5 0 0 1 16 19.5V21"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>';
    const ICO_COMPARTIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="10.7" x2="15.4" y2="6.3"/><line x1="8.6" y1="13.3" x2="15.4" y2="17.7"/></svg>';

    let construido = false;

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function urlArena(a) {
        const f = (a && a.archivo) || 'terreno.webp';
        if (/^https?:/i.test(f) || f.charAt(0) === '/') return f;
        return window.rutaTerrenoVersionada(f);
    }

    // Escenarios seleccionables: solo los disponibles (desbloqueados) y
    // sin "Automático" (que cambia según el rival).
    function arenas() {
        let lista = [];
        try {
            if (window.Logros && Array.isArray(Logros.MAPAS)) {
                lista = Logros.MAPAS.filter(function (m) { return m && m.id && !m.auto; });
            }
        } catch (e) { lista = []; }
        if (lista.length) {
            lista = lista.filter(function (m) { return desbloqueada(m); });
        }
        if (!lista.length) {
            lista = [{
                id: 'pradera', nombre: 'Pradera', icono: '🌿', archivo: 'terreno.webp',
                siempreDesbloqueado: true, desc: ''
            }];
        }
        return lista;
    }

    function desbloqueada(m) {
        if (!m) return false;
        try {
            if (window.Logros && typeof Logros.mapaDesbloqueado === 'function') return !!Logros.mapaDesbloqueado(m.id);
        } catch (e) { }
        return !!(m.siempreDesbloqueado || !m.logro);
    }

    function generarCodigo() {
        try { if (typeof _generarCodigoSala === 'function') return _generarCodigoSala(); } catch (e) { }
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let c = '';
        for (let i = 0; i < 4; i++) c += chars[Math.floor(Math.random() * chars.length)];
        return c;
    }

    function construir() {
        const vista = document.getElementById('vistaCrearSala');
        if (!vista || construido) return;
        construido = true;

        vista.innerHTML = '' +
            '<div class="cs-wrap">' +
            /* Cabecera de perfil igual que en Jugar / Mi Avatar */
            '  <div class="sala-top-actions" id="csSalaTop">' +
            '    <div class="profile-capsule" id="csProfileCapsule" role="button" tabindex="0" title="Ver perfil">' +
            '      <div class="profile-avatar" id="csProfileAvatar">🧢</div>' +
            '      <div class="profile-details">' +
            '        <div class="profile-name-row"><span class="profile-name" id="csProfileName">Entrenador</span><span class="profile-level">Nv. 1</span></div>' +
            '        <div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '        <div class="xp-text">0 / 100 XP</div>' +
            '      </div>' +
            '    </div>' +
            '    <button class="menu-icon-btn" type="button" id="csLogros" title="Logros" aria-label="Logros">' + '🏆' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="csCompendio" title="Historial" aria-label="Historial">' + '📖' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="csAjustes" title="Ajustes" aria-label="Ajustes">' + '⚙️' + '</button>' +
            '  </div>' +
            /* Cabecera izquierda: volver + título */
            '  <div class="cs-cab">' +
            '    <button class="cs-back" type="button" id="csVolver" title="Volver" aria-label="Volver">' + ICO_ATRAS + '</button>' +
            '    <div class="cs-titulos">' +
            '      <h1><span class="cs-rayo">\u2694\uFE0F</span> CREAR SALA</h1>' +
            '      <p>Personaliza tu sala e invita a otros jugadores</p>' +
            '    </div>' +
            '  </div>' +
            /* Cuerpo: configuración (izq) + ficha de entrenador (der) */
            '  <div class="cs-cuerpo">' +
            '    <div class="cs-filas">' +
            /* Arena */
            '      <section class="pr-panel cs-panel cs-panel-arena">' +
            '        <div class="cs-pcab">' +
            '          <span class="cs-pico" aria-hidden="true">\u26F0\uFE0F</span>' +
            '          <div class="cs-ptxt"><b>Arena</b><small>Selecciona un escenario</small></div>' +
            '        </div>' +
            '        <div class="pr-carrusel cs-carrusel">' +
            '          <button class="pr-flecha pr-prev cs-arena-prev" type="button" id="csArenaPrev" data-cs="arena-prev" aria-label="Arena anterior">\u2039</button>' +
            '          <div class="pr-cards cs-cards" id="csArenaCards"></div>' +
            '          <button class="pr-flecha pr-next cs-arena-next" type="button" id="csArenaNext" data-cs="arena-next" aria-label="Arena siguiente">\u203A</button>' +
            '        </div>' +
            '      </section>' +
            /* Privacidad: solo Pública o Privada */
            '      <section class="pr-panel cs-panel cs-panel-priv">' +
            '        <div class="cs-pcab">' +
            '          <span class="cs-pico" aria-hidden="true">\uD83D\uDD12</span>' +
            '          <div class="cs-ptxt"><b>Privacidad</b><small>¿Quién puede unirse?</small></div>' +
            '        </div>' +
            '        <div class="cs-priv-opts" role="group" aria-label="Privacidad de la sala">' +
            '          <button class="cs-priv-opc" type="button" id="csPriv0" data-cs="priv-0"><span class="cs-priv-ico" aria-hidden="true">\uD83D\uDC65</span> Pública</button>' +
            '          <button class="cs-priv-opc" type="button" id="csPriv1" data-cs="priv-1"><span class="cs-priv-ico" aria-hidden="true">\uD83D\uDD12</span> Privada</button>' +
            '        </div>' +
            '      </section>' +
            /* Contraseña opcional */
            '      <section class="pr-panel cs-panel cs-panel-clave">' +
            '        <div class="cs-pcab">' +
            '          <span class="cs-pico" aria-hidden="true">\uD83D\uDD11</span>' +
            '          <div class="cs-ptxt"><b>Contraseña (opcional)</b><small>Añade una contraseña para tu sala</small></div>' +
            '        </div>' +
            '        <div class="cs-clave-campo">' +
            '          <input class="cs-input" id="csClave" type="password" placeholder="Escribe una contraseña..." maxlength="16" autocomplete="off">' +
            '          <button class="cs-ojo" type="button" id="csOjo" title="Mostrar/ocultar" aria-label="Mostrar u ocultar contraseña">' + ICO_OJO + '</button>' +
            '        </div>' +
            '      </section>' +
            /* Invitar amigos */
            '      <section class="pr-panel cs-panel cs-panel-invitar">' +
            '        <div class="cs-pcab">' +
            '          <span class="cs-pico cs-pico-svg" aria-hidden="true">' + ICO_INVITAR + '</span>' +
            '          <div class="cs-ptxt"><b>Invitar amigos</b><small>Comparte tu sala con tus amigos</small></div>' +
            '        </div>' +
            '        <span class="cs-copiado" id="csCopiado" aria-live="polite"></span>' +
            '        <button class="cs-share" type="button" id="csInvitar" title="Copiar invitación" aria-label="Copiar invitación">' + ICO_COMPARTIR + '</button>' +
            '      </section>' +
            '    </div>' +
            '    <aside class="pr-panel pr-panel-der cs-panel-ficha" id="csPanelDer">' +
            '      <div class="pr-ficha" id="csFicha"></div>' +
            '    </aside>' +
            '  </div>' +
            /* Pie: Cancelar / Crear Sala */
            '  <div class="cs-pie">' +
            '    <button class="cs-cancelar" type="button" id="csCancelar">\u2715 Cancelar</button>' +
            '    <button class="cs-crear" type="button" id="csCrear">\u2714 Crear Sala</button>' +
            '  </div>' +
            '</div>';

        vista.addEventListener('click', function (e) {
            const b = e.target.closest('[data-cs]');
            if (b) {
                const accion = b.dataset.cs;
                if (accion === 'arena-prev') moverArena(-1);
                if (accion === 'arena-next') moverArena(1);
                if (accion === 'priv-0') { estado.privacidad = 0; pintar(); }
                if (accion === 'priv-1') { estado.privacidad = 1; pintar(); }
                return;
            }
            const card = e.target.closest('.cs-arena-card');
            if (card) {
                const idx = parseInt(card.getAttribute('data-card'), 10);
                if (!isNaN(idx)) { estado.arena = idx; pintar(true); }
                return;
            }
            if (e.target.closest('#csVolver') || e.target.closest('#csCancelar')) { cerrar(); return; }
            if (e.target.closest('#csCrear')) { crear(); return; }
            if (e.target.closest('#csInvitar')) { invitar(); return; }
            if (e.target.closest('#csOjo')) {
                estado.verClave = !estado.verClave;
                pintar();
                return;
            }
            if (e.target.closest('#csLogros')) { const x = document.getElementById('btnLogrosPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#csCompendio')) { const x = document.getElementById('btnCompendioPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#csAjustes')) { const x = document.getElementById('btnAjustesMenu'); if (x) x.click(); return; }
            if (e.target.closest('#csProfileCapsule')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
            if (e.target.closest('#csFicha')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
        });

        vista.addEventListener('input', function (e) {
            if (e.target && e.target.id === 'csClave') estado.clave = e.target.value.slice(0, 16);
        });

        // Al volver a la vista (p. ej. tras cerrar el panel de perfil),
        // refrescar la ficha y la cápsula con los datos guardados.
        if (typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(function () {
                if (!vista.classList.contains('activa')) return;
                renderFicha();
            });
            obs.observe(vista, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function renderFicha() {
        const panel = document.getElementById('csPanelDer');
        const cont = document.getElementById('csFicha');
        if (!cont || !window.FichaEntrenador) return;
        const p = window.FichaEntrenador.render(cont, panel);
        window.FichaEntrenador.pintarCapsula(p, 'csProfileName', 'csProfileAvatar');
        try { if (window.LogrosUI && typeof LogrosUI.actualizarPerfilUI === 'function') LogrosUI.actualizarPerfilUI(); } catch (e) { }
    }

    function moverArena(dir) {
        const lista = arenas();
        if (!lista.length) return;
        estado.arena = (estado.arena + dir + lista.length) % lista.length;
        pintar(true);
    }

    function pintar(scroll) {
        const lista = arenas();
        if (estado.arena < 0 || estado.arena >= lista.length) estado.arena = 0;

        const prev = document.getElementById('csArenaPrev');
        const next = document.getElementById('csArenaNext');
        const hayVarias = lista.length > 1;
        if (prev) prev.style.display = hayVarias ? '' : 'none';
        if (next) next.style.display = hayVarias ? '' : 'none';

        const cards = document.getElementById('csArenaCards');
        if (cards) {
            cards.classList.toggle('cs-pocas', lista.length < 4);
            cards.innerHTML = lista.map(function (m, i) {
                const cls = 'cs-arena-card' + (i === estado.arena ? ' seleccionada' : '');
                return '<button type="button" class="' + cls + '" data-card="' + i + '" title="' + esc(m.nombre) + '" aria-label="' + esc(m.nombre) + '" aria-pressed="' + (i === estado.arena ? 'true' : 'false') + '">' +
                    '<span class="cs-arena-thumb" style="background-image:url(\'' + urlArena(m) + '\')"></span>' +
                '</button>';
            }).join('');
        }

        const p0 = document.getElementById('csPriv0');
        const p1 = document.getElementById('csPriv1');
        const esPrivada = estado.privacidad === 1;
        if (p0) { p0.classList.toggle('activa', !esPrivada); p0.setAttribute('aria-pressed', String(!esPrivada)); }
        if (p1) { p1.classList.toggle('activa', esPrivada); p1.setAttribute('aria-pressed', String(esPrivada)); }

        const clave = document.getElementById('csClave');
        if (clave) {
            clave.type = estado.verClave ? 'text' : 'password';
            if (clave.value !== estado.clave) clave.value = estado.clave;
        }
        const ojo = document.getElementById('csOjo');
        if (ojo) ojo.innerHTML = estado.verClave ? ICO_OJO_OFF : ICO_OJO;

        if (scroll && cards) {
            const activa = cards.querySelector('.cs-arena-card.seleccionada');
            if (activa && typeof activa.scrollIntoView === 'function') {
                try { activa.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) { }
            }
        }
    }

    function abrir() {
        construir();

        if (!estado.codigo) estado.codigo = generarCodigo();

        // Selección inicial: la arena guardada (si es válida) o la primera disponible.
        const lista = arenas();
        let idx = 0;
        try {
            const guardada = (window.Logros && typeof Logros.mapaSeleccionado === 'function') ? Logros.mapaSeleccionado() : '';
            const i = lista.findIndex(function (m) { return m.id === guardada; });
            idx = i >= 0 ? i : 0;
        } catch (e) { idx = 0; }
        estado.arena = idx;

        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        renderFicha();

        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            v.classList.remove('activa');
        });
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('cs-modo');
        document.body.classList.remove('mi-modos', 'modo-1j', 'pr-modo', 'us-modo');
        pintar(false);
    }

    function cerrar() {
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('cs-modo');
        estado.codigo = '';
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.add('mi-modos');
        try { if (typeof playButtonSound === 'function') playButtonSound(); } catch (e) { }
    }

    function copiarTexto(txt) {
        const fallback = function () {
            try {
                const ta = document.createElement('textarea');
                ta.value = txt;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            } catch (e) { }
        };
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).catch(fallback);
            } else fallback();
        } catch (e) { fallback(); }
    }

    function invitar() {
        if (!estado.codigo) estado.codigo = generarCodigo();
        let txt = '¡Únete a mi sala de Pokémon TFT! Código: ' + estado.codigo;
        const clave = String(estado.clave || '').trim();
        if (clave) txt += ' · Contraseña: ' + clave;
        copiarTexto(txt);
        const aviso = document.getElementById('csCopiado');
        if (aviso) {
            aviso.textContent = '¡Copiado!';
            aviso.classList.add('visible');
            clearTimeout(aviso._t);
            aviso._t = setTimeout(function () { aviso.classList.remove('visible'); }, 1600);
        }
    }

    function crear() {
        const lista = arenas();
        const a = lista[estado.arena] || lista[0] || null;
        const clave = String(estado.clave || '').trim();
        const cfg = {
            modo: MODO.id,
            ritmo: MODO.ritmo,
            arena: a ? a.id : 'pradera',
            arenaNombre: a ? a.nombre : 'Pradera',
            arenaArchivo: a ? a.archivo : 'terreno.webp',
            jugadores: 8,
            privacidad: PRIVACIDAD[estado.privacidad] || 'Pública',
            privacidadIdx: estado.privacidad,
            clave: clave
        };
        window._salaConfig = cfg;

        // Arena: se aplica al mapa del juego
        try {
            if (window.Logros && typeof Logros.seleccionarMapa === 'function' && cfg.arena) {
                Logros.seleccionarMapa(cfg.arena);
            }
        } catch (e) { }
        try { window._ritmoRapido = false; } catch (e) { }

        // Lanzar la sala online directamente (sin pasar por la pantalla de 2 jugadores)
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('cs-modo');
        window._salaCreadaPorMi = true;
        try {
            if (typeof _iniciarSalaOnline === 'function') {
                const codigo = estado.codigo || generarCodigo();
                _iniciarSalaOnline(codigo);
                return;
            }
        } catch (e) { }

        // Respaldo: flujo antiguo si algo falla
        try { if (typeof abrirSeleccion === 'function') abrirSeleccion('2j'); } catch (e) { }
        setTimeout(function () {
            const b = document.getElementById('btnCrearSala');
            if (b) b.click();
        }, 320);
    }

    window.abrirCrearSala = abrir;
    window.cerrarCrearSala = cerrar;
})();
