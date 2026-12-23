// ============================================================
// PANTALLA: UNIRSE A SALA (rediseño)
// - Código de sala en casillas + botón Unirse.
// - Ficha de entrenador a la derecha (mismo componente que Crear Sala).
// - Al unirse guarda el codigo y lanza el flujo online existente.
// ============================================================
(function () {
    'use strict';

    const CODIGO_LARGO = 4;
    const LS_RECIENTES = 'pktft_salas_recientes_v1';
    const MAX_RECIENTES = 6;
    let construido = false;

    const ICO_ATRAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
    const ICO_USUARIOS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 19.5c0-3 2.9-5.3 6.5-5.3s6.5 2.3 6.5 5.3c0 .8-.7 1.5-1.5 1.5H4c-.8 0-1.5-.7-1.5-1.5Z"/><circle cx="17.2" cy="8.6" r="2.6"/><path d="M16 14.2c3.1 0 5.5 1.8 5.5 4.3 0 .7-.6 1.3-1.3 1.3h-3.1c.2-.4.3-.9.3-1.5 0-1.6-.5-2.9-1.4-4Z"/></svg>';
    const ICO_RELOJ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
    const ICO_MINIS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 19.5c0-3 2.9-5.3 6.5-5.3s6.5 2.3 6.5 5.3c0 .8-.7 1.5-1.5 1.5H4c-.8 0-1.5-.7-1.5-1.5Z"/><circle cx="17.2" cy="8.6" r="2.6"/><path d="M16 14.2c3.1 0 5.5 1.8 5.5 4.3 0 .7-.6 1.3-1.3 1.3h-3.1c.2-.4.3-.9.3-1.5 0-1.6-.5-2.9-1.4-4Z"/></svg>';
    const ICO_CANDADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

    // ---------- Salas recientes (guardadas en este dispositivo) ----------
    function normCodigo(c) {
        return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    }

    function leerRecientes() {
        try {
            const a = JSON.parse(localStorage.getItem(LS_RECIENTES) || '[]');
            return Array.isArray(a) ? a.filter(function (x) { return x && x.codigo; }) : [];
        } catch (e) { return []; }
    }

    function escribirRecientes(lista) {
        try { localStorage.setItem(LS_RECIENTES, JSON.stringify((lista || []).slice(0, MAX_RECIENTES))); } catch (e) { }
    }

    function guardarReciente(d) {
        const cod = normCodigo(d && d.codigo);
        if (!cod) return;
        const lista = leerRecientes();
        const prev = lista.find(function (x) { return x.codigo === cod; }) || {};
        const jug = parseInt(d.jugadores != null ? d.jugadores : prev.jugadores, 10);
        const item = {
            codigo: cod,
            arena: d.arena || prev.arena || '',
            privacidad: d.privacidad || prev.privacidad || '',
            jugadores: Math.max(1, isNaN(jug) ? 1 : jug),
            ts: Date.now()
        };
        const resto = lista.filter(function (x) { return x.codigo !== cod; });
        resto.unshift(item);
        escribirRecientes(resto);
        renderRecientes();
    }

    function actualizarReciente(codigo, cambios) {
        const cod = normCodigo(codigo);
        if (!cod || !cambios) return;
        const lista = leerRecientes();
        const it = lista.find(function (x) { return x.codigo === cod; });
        if (!it) return;
        let cambio = false;
        if (cambios.jugadores != null) {
            const j = Math.max(1, parseInt(cambios.jugadores, 10) || 1);
            if (it.jugadores !== j) { it.jugadores = j; cambio = true; }
        }
        if (cambios.arena && it.arena !== cambios.arena) { it.arena = cambios.arena; cambio = true; }
        if (cambios.privacidad && it.privacidad !== cambios.privacidad) { it.privacidad = cambios.privacidad; cambio = true; }
        if (!cambio) return;
        escribirRecientes(lista);
        renderRecientes();
    }

    function quitarReciente(codigo) {
        const cod = normCodigo(codigo);
        if (!cod) return;
        escribirRecientes(leerRecientes().filter(function (x) { return x.codigo !== cod; }));
        renderRecientes();
    }

    window.SalasRecientes = {
        listar: leerRecientes,
        guardar: guardarReciente,
        actualizar: actualizarReciente,
        quitar: quitarReciente
    };

    function haceTexto(ts) {
        const s = Math.max(0, (Date.now() - (Number(ts) || 0)) / 1000);
        if (s < 60) return 'Ahora mismo';
        const m = Math.floor(s / 60);
        if (m < 60) return 'Hace ' + m + ' min';
        const h = Math.floor(m / 60);
        if (h < 24) return 'Hace ' + h + ' h';
        const d = Math.floor(h / 24);
        return 'Hace ' + d + (d === 1 ? ' día' : ' días');
    }

    function renderRecientes() {
        const cont = document.getElementById('unRecLista');
        if (!cont) return;
        const lista = leerRecientes();
        if (!lista.length) {
            cont.innerHTML = '<div class="un-rec-vacio">Aún no hay salas recientes. Cuando crees una sala o te unas a una, aparecerá aquí.</div>';
            return;
        }
        cont.innerHTML = lista.map(function (s) {
            const partes = [];
            if (s.arena) partes.push('Arena: ' + esc(s.arena));
            if (s.privacidad) partes.push(esc(s.privacidad));
            const meta = partes.length ? partes.join(' · ') : 'Sala online';
            const privada = s.privacidad === 'Privada';
            const nJug = Math.max(1, parseInt(s.jugadores, 10) || 1);
            return '<div class="un-rec-fila" data-un-codigo="' + esc(s.codigo) + '">' +
                '<div class="un-rec-cod">' + esc(s.codigo) + '</div>' +
                '<div class="un-rec-info">' +
                    '<div class="un-rec-meta">' + esc(meta) + '</div>' +
                    '<div class="un-rec-jug">' + (privada ? '<span class="un-rec-candado">' + ICO_CANDADO + '</span>' : '') + '<span class="un-rec-minis">' + ICO_MINIS + '</span>' + nJug + '/8 jugadores</div>' +
                '</div>' +
                '<span class="un-rec-hace">' + esc(haceTexto(s.ts)) + '</span>' +
                '<button class="un-rec-entrar" type="button" data-un-entrar="' + esc(s.codigo) + '">Entrar</button>' +
                '<button class="un-rec-quitar" type="button" data-un-quitar="' + esc(s.codigo) + '" title="Quitar de recientes" aria-label="Quitar de recientes">\u2715</button>' +
            '</div>';
        }).join('');
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function construir() {
        const vista = document.getElementById('vistaUnirseSala');
        if (!vista || construido) return;
        construido = true;

        let casillas = '';
        for (let i = 0; i < CODIGO_LARGO; i++) {
            casillas += '<span class="un-casilla" data-un-casilla="' + i + '"></span>';
        }

        vista.innerHTML = '' +
            '<div class="un-wrap">' +
            /* Cabecera de perfil igual que en Crear Sala / Jugar / Mi Avatar */
            '  <div class="sala-top-actions" id="unSalaTop">' +
            '    <div class="profile-capsule" id="unProfileCapsule" role="button" tabindex="0" title="Ver perfil">' +
            '      <div class="profile-avatar" id="unProfileAvatar">🧢</div>' +
            '      <div class="profile-details">' +
            '        <div class="profile-name-row"><span class="profile-name" id="unProfileName">Entrenador</span><span class="profile-level">Nv. 1</span></div>' +
            '        <div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '        <div class="xp-text">0 / 100 XP</div>' +
            '      </div>' +
            '    </div>' +
            '    <button class="menu-icon-btn" type="button" id="unLogros" title="Logros" aria-label="Logros">' + '🏆' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="unCompendio" title="Historial" aria-label="Historial">' + '📖' + '</button>' +
            '    <button class="menu-icon-btn" type="button" id="unAjustes" title="Ajustes" aria-label="Ajustes">' + '⚙️' + '</button>' +
            '  </div>' +
            /* Cabecera izquierda: volver + título */
            '  <div class="un-cab">' +
            '    <button class="un-back" type="button" id="unVolver" title="Volver" aria-label="Volver">' + ICO_ATRAS + '</button>' +
            '    <div class="un-titulos">' +
            '      <h1><span class="un-rayo">\u2694\uFE0F</span> UNIRSE A SALA</h1>' +
            '      <p>Introduce el código para entrar en la partida de un amigo</p>' +
            '    </div>' +
            '  </div>' +
            /* Cuerpo: tarjeta de código (izq) + ficha de entrenador (der) */
            '  <div class="un-cuerpo">' +
            '    <section class="pr-panel un-card">' +
            '      <div class="un-card-top">' +
            '        <span class="un-ico" aria-hidden="true">' + ICO_USUARIOS + '</span>' +
            '        <h2>Pide el código de la sala a tu amigo</h2>' +
            '        <p class="un-sub">El código tiene ' + CODIGO_LARGO + ' caracteres.</p>' +
            '      </div>' +
            '      <div class="un-form">' +
            '        <label class="un-label" for="usCodigo">CÓDIGO DE LA SALA</label>' +
            '        <div class="un-codigos" id="unCodigos">' +
            '          <div class="un-casillas" aria-hidden="true">' + casillas + '</div>' +
            '          <input class="un-input" id="usCodigo" type="text" maxlength="' + CODIGO_LARGO + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder=" " aria-label="Código de la sala">' +
            '        </div>' +
            '        <button class="un-unirse" type="button" id="usUnirse">Unirse</button>' +
            '        <p class="un-ayuda">Si el código no es válido, comprueba que lo has escrito sin espacios.</p>' +
            '      </div>' +
            '    </section>' +
            '    <aside class="pr-panel pr-panel-der un-panel-ficha" id="unPanelDer">' +
            '      <div class="pr-ficha" id="unFicha"></div>' +
            '    </aside>' +
            '  </div>' +
            /* Salas recientes (siempre visible; se llena al crear/unirse) */
            '  <section class="un-recientes" id="unRecientes" aria-label="Salas recientes">' +
            '    <div class="un-rec-cab">' +
            '      <div class="un-rec-tit">' + ICO_RELOJ + '<b>Salas recientes</b></div>' +
            '      <span class="un-rec-nota">Se guardan en este dispositivo</span>' +
            '    </div>' +
            '    <div class="un-rec-lista" id="unRecLista"></div>' +
            '  </section>' +
            '</div>';

        vista.addEventListener('click', function (e) {
            const entrar = e.target.closest('[data-un-entrar]');
            if (entrar) { entrarSala(entrar.getAttribute('data-un-entrar')); return; }
            const quitar = e.target.closest('[data-un-quitar]');
            if (quitar) { quitarReciente(quitar.getAttribute('data-un-quitar')); return; }
            if (e.target.closest('#unVolver')) { cerrar(); return; }
            if (e.target.closest('#usUnirse')) { unirse(); return; }
            if (e.target.closest('#unLogros')) { const x = document.getElementById('btnLogrosPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#unCompendio')) { const x = document.getElementById('btnCompendioPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#unAjustes')) { const x = document.getElementById('btnAjustesMenu'); if (x) x.click(); return; }
            if (e.target.closest('#unProfileCapsule')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
            if (e.target.closest('#unFicha')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
            if (e.target.closest('#unCodigos')) { const i = document.getElementById('usCodigo'); if (i) i.focus(); return; }
        });

        const input = document.getElementById('usCodigo');
        if (input) {
            input.addEventListener('input', function () {
                input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODIGO_LARGO);
                pintarCasillas();
            });
            input.addEventListener('focus', pintarCasillas);
            input.addEventListener('blur', pintarCasillas);
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); unirse(); }
            });
        }

        // Al volver a la vista (p. ej. tras cerrar el panel de perfil),
        // refrescar la ficha y la cápsula con los datos guardados.
        if (typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(function () {
                if (!vista.classList.contains('activa')) return;
                renderFicha();
                pintarCasillas();
                renderRecientes();
            });
            obs.observe(vista, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function pintarCasillas() {
        const input = document.getElementById('usCodigo');
        const wrap = document.getElementById('unCodigos');
        if (!input || !wrap) return;
        const valor = String(input.value || '');
        const casillas = wrap.querySelectorAll('.un-casilla');
        let activa = -1;
        if (document.activeElement === input) {
            activa = Math.min(valor.length, CODIGO_LARGO - 1);
        }
        for (let i = 0; i < casillas.length; i++) {
            const c = casillas[i];
            c.textContent = valor.charAt(i) || '';
            c.classList.toggle('llena', i < valor.length);
            c.classList.toggle('activa', i === activa);
        }
    }

    function renderFicha() {
        const panel = document.getElementById('unPanelDer');
        const cont = document.getElementById('unFicha');
        if (!cont || !window.FichaEntrenador) return;
        const p = window.FichaEntrenador.render(cont, panel);
        window.FichaEntrenador.pintarCapsula(p, 'unProfileName', 'unProfileAvatar');
        try { if (window.LogrosUI && typeof LogrosUI.actualizarPerfilUI === 'function') LogrosUI.actualizarPerfilUI(); } catch (e) { }
    }

    function abrir() {
        construir();
        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        renderFicha();
        renderRecientes();
        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            v.classList.remove('activa');
        });
        const vista = document.getElementById('vistaUnirseSala');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('us-modo');
        document.body.classList.remove('mi-modos', 'modo-1j', 'cs-modo');
        pintarCasillas();
        setTimeout(function () {
            const i = document.getElementById('usCodigo');
            if (i) { i.focus(); pintarCasillas(); }
        }, 260);
    }

    function cerrar() {
        const vista = document.getElementById('vistaUnirseSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('us-modo');
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.add('mi-modos');
        try { if (typeof playButtonSound === 'function') playButtonSound(); } catch (e) { }
    }

    function entrarSala(codigo) {
        const input = document.getElementById('usCodigo');
        const cod = normCodigo(codigo).slice(0, CODIGO_LARGO);
        if (!cod) return;
        if (input && input.value !== cod) {
            input.value = cod;
            pintarCasillas();
        }
        unirse();
    }

    function unirse() {
        const input = document.getElementById('usCodigo');
        const codigo = (input ? input.value : '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODIGO_LARGO);
        if (!codigo) {
            if (input) {
                input.classList.add('us-input-error');
                const wrap = document.getElementById('unCodigos');
                if (wrap) {
                    wrap.classList.add('error');
                    setTimeout(function () { wrap.classList.remove('error'); }, 600);
                }
                input.focus();
                setTimeout(function () { input.classList.remove('us-input-error'); }, 900);
            }
            return;
        }
        window._salaCodigo = codigo;
        try { window._salaConfig = Object.assign({}, window._salaConfig || {}, { codigo: codigo }); } catch (e) { }

        const vista = document.getElementById('vistaUnirseSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('us-modo');

        // Entrar directamente (sin pasar por la pantalla de 2 jugadores)
        window._salaCreadaPorMi = false;
        try {
            if (typeof _iniciarSalaOnline === 'function') {
                _iniciarSalaOnline(codigo);
                return;
            }
        } catch (e) { }

        // Respaldo: flujo antiguo
        try { if (typeof abrirSeleccion === 'function') abrirSeleccion('2j'); } catch (e) { }
        setTimeout(function () {
            const campo = document.getElementById('onlineSalaInput');
            if (campo) campo.value = codigo;
            const b = document.getElementById('btnEntrarSala');
            if (b) b.click();
        }, 320);
    }

    window.abrirUnirseSala = abrir;
    window.cerrarUnirseSala = cerrar;
})();
