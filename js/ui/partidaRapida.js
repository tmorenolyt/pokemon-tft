// ============================================================
// PANTALLA: PARTIDA RÁPIDA (selección de escenario + ficha)
// ------------------------------------------------------------
// Al pulsar "Partida Rápida" se elige la arena y se lanza una
// partida 1J contra la CPU usando el perfil ya configurado.
// El panel derecho muestra la ficha de entrenador del perfil.
// ============================================================
(function () {
    'use strict';

    let construido = false;
    let sel = 0;

    const ICO_ATRAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
    const ICO_ESPADAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M5 14l4 4M3 21l2-2"/></svg>';

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function t(es, en) {
        try { if (typeof window.tJuego === 'function') return window.tJuego(es, en); } catch (e) { }
        return es;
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

    function logroDe(m) {
        try {
            if (m && m.logro && window.Logros && typeof Logros.getLogro === 'function') return Logros.getLogro(m.logro);
        } catch (e) { }
        return null;
    }

    function requisitoTexto(m) {
        const l = logroDe(m);
        if (l) {
            return t('Se desbloquea con el logro', 'Unlocks with the achievement') + ': ' +
                (l.icono ? l.icono + ' ' : '') + l.nombre + (l.desc ? ' — ' + l.desc : '');
        }
        return t('Arena bloqueada', 'Locked arena');
    }

    // ------------------------------------------------------------
    // PERFIL / FICHA DE ENTRENADOR (componente compartido)
    // ------------------------------------------------------------
    function pintarCapsula(p) {
        if (!window.FichaEntrenador) return;
        window.FichaEntrenador.pintarCapsula(p, 'prProfileName', 'prProfileAvatar');
    }

    function renderFicha() {
        const panel = document.getElementById('prPanelDer');
        const cont = document.getElementById('prFicha');
        if (!cont || !window.FichaEntrenador) return;

        const p = window.FichaEntrenador.render(cont, panel);
        pintarCapsula(p);

        const tituloFicha = document.getElementById('prFichaTitulo');
        if (tituloFicha) {
            const esTxt = (p.sexo === 'mujer') ? 'Ficha entrenadora' : 'Ficha entrenador';
            tituloFicha.setAttribute('data-es', esTxt);
            tituloFicha.setAttribute('data-en', 'Trainer card');
            tituloFicha.textContent = t(esTxt, 'Trainer card');
        }
    }

    function abrirPerfil() {
        const x = document.getElementById('miBtnMiAvatar');
        if (x) x.click();
    }

    // ------------------------------------------------------------
    // CONSTRUCCIÓN DE LA VISTA
    // ------------------------------------------------------------
    function construir() {
        const vista = document.getElementById('vistaPartidaRapida');
        if (!vista || construido) return;
        construido = true;

        vista.innerHTML = '' +
            '<div class="pr-wrap">' +
            /* Cabecera derecha: cápsula de perfil + accesos */
            '  <div class="pr-top" id="prTop">' +
            '    <div class="profile-capsule" id="prProfileCapsule" role="button" tabindex="0" title="' + esc(t('Ver perfil', 'View profile')) + '">' +
            '      <div class="profile-avatar" id="prProfileAvatar">🧢</div>' +
            '      <div class="profile-details">' +
            '        <div class="profile-name-row"><span class="profile-name" id="prProfileName">Entrenador</span><span class="profile-level">Nv. 1</span></div>' +
            '        <div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '        <div class="xp-text">0 / 100 XP</div>' +
            '      </div>' +
            '    </div>' +
            '    <button class="menu-icon-btn" type="button" id="prLogros" title="' + esc(t('Logros', 'Achievements')) + '" aria-label="' + esc(t('Logros', 'Achievements')) + '">' + '🏆' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="prCompendio" title="' + esc(t('Historial', 'History')) + '" aria-label="' + esc(t('Historial', 'History')) + '">' + '📖' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="prAjustes" title="' + esc(t('Ajustes', 'Settings')) + '" aria-label="' + esc(t('Ajustes', 'Settings')) + '">' + '⚙️' + '</button>' +
            '  </div>' +
            /* Cabecera izquierda: volver + título */
            '  <div class="pr-cab">' +
            '    <button class="pr-back" type="button" id="prVolver" title="' + esc(t('Volver', 'Back')) + '" aria-label="' + esc(t('Volver', 'Back')) + '">' + ICO_ATRAS + '</button>' +
            '    <div class="pr-titulos">' +
            '      <h1 data-es="Partida Rápida" data-en="Quick Match">Partida Rápida</h1>' +
            '      <p data-es="Juega contra la CPU" data-en="Play against the CPU">Juega contra la CPU</p>' +
            '    </div>' +
            '  </div>' +
            /* Cuerpo: escenario (izq) + ficha (der) */
            '  <div class="pr-cuerpo">' +
            '    <div class="pr-col-izq">' +
            '      <section class="pr-panel pr-panel-izq">' +
            '        <div class="pr-panel-tit"><span class="pr-ball" aria-hidden="true"></span> <span data-es="Selecciona un escenario" data-en="Select a stage">Selecciona un escenario</span></div>' +
            '        <div class="pr-carrusel">' +
            '          <button class="pr-flecha pr-prev" type="button" data-pr="prev" aria-label="' + esc(t('Anterior', 'Previous')) + '">\u2039</button>' +
            '          <div class="pr-cards" id="prCards"></div>' +
            '          <button class="pr-flecha pr-next" type="button" data-pr="next" aria-label="' + esc(t('Siguiente', 'Next')) + '">\u203A</button>' +
            '        </div>' +
            '        <div class="pr-detalle">' +
            '          <div class="pr-detalle-thumb" id="prDetalleThumb"></div>' +
            '          <div class="pr-detalle-txt">' +
            '            <b id="prDetalleNombre">Pradera</b>' +
            '            <p id="prDetalleDesc"></p>' +
            '            <div class="pr-detalle-lock" id="prDetalleLock"></div>' +
            '          </div>' +
            '          <span class="pr-detalle-ball" aria-hidden="true"></span>' +
            '        </div>' +
            '      </section>' +
            '      <div class="pr-pie">' +
            '        <span class="pr-pie-linea izq" aria-hidden="true"></span>' +
            '        <span class="pr-pie-gema" aria-hidden="true"></span>' +
            '        <button class="pr-iniciar" id="prIniciar" type="button"><span class="pr-iniciar-ico" aria-hidden="true">' + ICO_ESPADAS + '</span> <span id="prIniciarTxt">Iniciar Partida</span></button>' +
            '        <span class="pr-pie-gema" aria-hidden="true"></span>' +
            '        <span class="pr-pie-linea der" aria-hidden="true"></span>' +
            '      </div>' +
            '    </div>' +
            '    <aside class="pr-panel pr-panel-der" id="prPanelDer">' +
            '      <div class="pr-panel-tit"><span class="pr-info-ico" aria-hidden="true">i</span> <span id="prFichaTitulo" data-es="Ficha entrenador" data-en="Trainer card">Ficha entrenador</span></div>' +
            '      <div class="pr-ficha" id="prFicha"></div>' +
            '    </aside>' +
            '  </div>' +
            '</div>';

        try { if (typeof window.aplicarIdiomaGlobal === 'function') window.aplicarIdiomaGlobal(); } catch (e) { }

        vista.addEventListener('click', function (e) {
            const b = e.target.closest('[data-pr]');
            if (b) {
                mover(b.getAttribute('data-pr') === 'next' ? 1 : -1);
                return;
            }
            const card = e.target.closest('.pr-card');
            if (card) {
                const idx = parseInt(card.getAttribute('data-idx'), 10);
                if (!isNaN(idx)) {
                    sel = idx;
                    render(true);
                }
                return;
            }
            if (e.target.closest('#prVolver')) { cerrar(); return; }
            if (e.target.closest('#prIniciar')) { iniciar(); return; }
            if (e.target.closest('#prLogros')) { const x = document.getElementById('btnLogrosPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#prCompendio')) { const x = document.getElementById('btnCompendioPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#prAjustes')) { const x = document.getElementById('btnAjustesMenu'); if (x) x.click(); return; }
            if (e.target.closest('#prProfileCapsule') || e.target.closest('#prFicha')) { abrirPerfil(); return; }
        });

        // Enter / Espacio en la cápsula o en la ficha abren el perfil
        const cap = document.getElementById('prProfileCapsule');
        if (cap) {
            cap.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrirPerfil();
                }
            });
        }
        const ficha = document.getElementById('prFicha');
        if (ficha) {
            ficha.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrirPerfil();
                }
            });
        }

        // Si se vuelve a la vista (p. ej. al cerrar el panel de perfil),
        // refrescar la ficha y la cápsula con los datos guardados.
        if (typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(function () {
                if (!vista.classList.contains('activa')) return;
                try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
                try { if (window.LogrosUI && typeof LogrosUI.actualizarPerfilUI === 'function') LogrosUI.actualizarPerfilUI(); } catch (e) { }
                renderFicha();
            });
            obs.observe(vista, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function mover(dir) {
        const lista = arenas();
        if (!lista.length) return;
        // Las flechas saltan entre arenas desbloqueadas.
        let i = sel;
        for (let paso = 0; paso < lista.length; paso++) {
            i = (i + dir + lista.length) % lista.length;
            if (desbloqueada(lista[i])) break;
        }
        sel = i;
        render(true);
    }

    function render(scroll) {
        const lista = arenas();
        if (sel < 0 || sel >= lista.length) sel = 0;

        const prevBtn = document.querySelector('#vistaPartidaRapida .pr-prev');
        const nextBtn = document.querySelector('#vistaPartidaRapida .pr-next');
        const hayVarias = lista.length > 1;
        if (prevBtn) prevBtn.style.display = hayVarias ? '' : 'none';
        if (nextBtn) nextBtn.style.display = hayVarias ? '' : 'none';

        const cards = document.getElementById('prCards');
        if (cards) {
            cards.classList.toggle('pr-pocas', lista.length < 4);
            cards.innerHTML = lista.map(function (m, i) {
                const ok = desbloqueada(m);
                const cls = 'pr-card' + (i === sel ? ' seleccionada' : '') + (ok ? '' : ' bloqueada');
                return '<button type="button" class="' + cls + '" data-pr-arena="' + esc(m.id) + '" data-idx="' + i + '" title="' + esc(m.nombre + (ok ? '' : ' \uD83D\uDD12')) + '">' +
                    '<span class="pr-card-thumb" style="background-image:url(\'' + urlArena(m) + '\')">' +
                        (ok ? '' : '<span class="pr-card-lock" aria-hidden="true">\uD83D\uDD12</span>') +
                    '</span>' +
                    '<span class="pr-card-nombre">' + esc(m.nombre) + '</span>' +
                '</button>';
            }).join('');
        }

        const m = lista[sel] || lista[0];
        const ok = desbloqueada(m);

        const setTxt = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setTxt('prDetalleNombre', m.nombre);
        setTxt('prDetalleDesc', m.desc || '');

        const thumb = document.getElementById('prDetalleThumb');
        if (thumb) thumb.style.backgroundImage = 'url("' + urlArena(m) + '")';

        const lock = document.getElementById('prDetalleLock');
        if (lock) {
            if (ok) {
                lock.style.display = 'none';
                lock.textContent = '';
            } else {
                lock.style.display = 'flex';
                lock.textContent = '\uD83D\uDD12 ' + requisitoTexto(m);
            }
        }

        const btn = document.getElementById('prIniciar');
        if (btn) {
            btn.disabled = !ok;
            btn.classList.toggle('bloqueada', !ok);
        }
        const txt = document.getElementById('prIniciarTxt');
        if (txt) txt.textContent = ok ? t('Iniciar Partida', 'Start Match') : t('Arena bloqueada', 'Arena locked');

        if (scroll) {
            const activa = cards ? cards.querySelector('.pr-card.seleccionada') : null;
            if (activa && typeof activa.scrollIntoView === 'function') {
                try { activa.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) { }
            }
        }
    }

    function abrir() {
        construir();

        // Selección inicial: la arena guardada (si es válida) o la primera disponible.
        const lista = arenas();
        let idx = 0;
        try {
            const guardada = (window.Logros && typeof Logros.mapaSeleccionado === 'function') ? Logros.mapaSeleccionado() : '';
            const i = lista.findIndex(function (m) { return m.id === guardada; });
            if (i >= 0 && desbloqueada(lista[i])) {
                idx = i;
            } else {
                const u = lista.findIndex(function (m) { return desbloqueada(m); });
                idx = u >= 0 ? u : 0;
            }
        } catch (e) { idx = 0; }
        sel = idx;

        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        try { if (window.LogrosUI && typeof LogrosUI.actualizarPerfilUI === 'function') LogrosUI.actualizarPerfilUI(); } catch (e) { }

        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            v.classList.remove('activa');
        });
        const vista = document.getElementById('vistaPartidaRapida');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('pr-modo');
        document.body.classList.remove('mi-modos', 'modo-1j', 'cs-modo', 'us-modo');

        render(false);
        renderFicha();
    }

    function cerrar() {
        const vista = document.getElementById('vistaPartidaRapida');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('pr-modo');
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.add('mi-modos');
        try { if (typeof playButtonSound === 'function') playButtonSound(); } catch (e) { }
    }

    function iniciar() {
        const lista = arenas();
        const m = lista[sel];
        if (!m) return;

        if (!desbloqueada(m)) {
            const btn = document.getElementById('prIniciar');
            if (btn) {
                btn.classList.remove('pr-shake');
                void btn.offsetWidth;
                btn.classList.add('pr-shake');
            }
            return;
        }

        // Aplicar la arena elegida
        try {
            if (window.Logros && typeof Logros.seleccionarMapa === 'function') Logros.seleccionarMapa(m.id);
        } catch (e) { }

        // Usar el perfil actual (ya configurado en Mi Avatar)
        try {
            if (!window.nombreJugador) {
                const n = localStorage.getItem('nombreJugador');
                if (n) window.nombreJugador = n;
            }
            if (!window.avatarJugador) {
                const a = localStorage.getItem('avatarJugador');
                if (a) window.avatarJugador = a;
            }
        } catch (e) { }
        const nombre = window.nombreJugador || 'Entrenador';
        const inp = document.getElementById('inputNombreJugador');
        if (inp) inp.value = nombre;

        // Quitar la vista antes de ocultar el menú para que al volver
        // al menú no quede ninguna vista de más activa.
        const vista = document.getElementById('vistaPartidaRapida');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('pr-modo');

        // Marcar modo 1J y reutilizar el arranque del botón ¡LISTO!
        try { modoMenuSeleccionado = '1j'; } catch (e) { }
        window._iniciarTutorial1j = false;
        window.modoTutorial = false;

        const btnJugar = document.getElementById('btnJugar');
        if (btnJugar) {
            btnJugar.click();
            return;
        }

        // Respaldo si no existe el botón de selección
        try { if (typeof window.activarPantallaCompleta === 'function') window.activarPantallaCompleta(); } catch (e) { }
        const menu = document.getElementById('menuPrincipal');
        const juego = document.getElementById('juegoContainer');
        if (menu) menu.style.display = 'none';
        if (juego) juego.style.display = 'block';
        try { if (typeof window.activarPantallaSiempre === 'function') window.activarPantallaSiempre(); } catch (e) { }
        window.modoDosJugadores = false;
        window.turnoJugador = 1;
        try { if (typeof window.actualizarInterfazTurno === 'function') window.actualizarInterfazTurno(); } catch (e) { }
        try { if (typeof init === 'function') init(); } catch (e) { }
        try { if (typeof playButtonSound === 'function') playButtonSound(); } catch (e) { }
    }

    window.abrirPartidaRapida = abrir;
    window.cerrarPartidaRapida = cerrar;
})();
