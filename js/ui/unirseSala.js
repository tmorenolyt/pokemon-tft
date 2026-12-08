// ============================================================
// PANTALLA: UNIRSE A SALA
// - Código de sala + boton Unirse.
// - Al unirse guarda el codigo y lanza el flujo online existente.
// ============================================================
(function () {
    'use strict';

    let construido = false;

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function construir() {
        const vista = document.getElementById('vistaUnirseSala');
        if (!vista || construido) return;
        construido = true;

        vista.innerHTML = '' +
            '<div class="us-wrap">' +
            /* Cabecera de perfil igual que en Jugar / Mi Avatar */
            '  <div class="sala-top-actions" id="usSalaTop">' +
            '    <div class="profile-capsule" id="usProfileCapsule" role="button" tabindex="0" title="Ver perfil">' +
            '      <div class="profile-avatar" id="usProfileAvatar">🧢</div>' +
            '      <div class="profile-details">' +
            '        <div class="profile-name-row"><span class="profile-name" id="usProfileName">Entrenador</span><span class="profile-level">Nv. 1</span></div>' +
            '        <div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '        <div class="xp-text">0 / 100 XP</div>' +
            '      </div>' +
            '    </div>' +
            '    <button class="menu-icon-btn" type="button" id="usLogros" title="Logros">🏆</button>' +
            '    <button class="menu-icon-btn" type="button" id="usCompendio" title="Historial">📖</button>' +
            '    <button class="menu-icon-btn" type="button" id="usAjustes" title="Ajustes">⚙️</button>' +
            '  </div>' +
            '  <div class="us-cab">' +
            '    <button class="us-back" type="button" id="usVolver" title="Volver">\u2190</button>' +
            '    <div class="us-titulos">' +
            '      <h1><span class="us-rayo">\u2694\uFE0F</span> UNIRSE A SALA</h1>' +
            '      <p>Introduce el código de sala para unirte</p>' +
            '    </div>' +
            '  </div>' +
            '  <div class="us-cuerpo">' +
            '    <section class="us-card">' +
            '      <div class="us-top">' +
            '        <span class="us-ico">\uD83D\uDC65</span>' +
            '        <div class="us-textos">' +
            '          <h2>Únete a una sala</h2>' +
            '          <p>Introduce el código de la sala proporcionado por tu amigo o creador.</p>' +
            '        </div>' +
            '      </div>' +
            '      <div class="us-input-wrap">' +
            '        <span class="us-input-ico">\u2328\uFE0F</span>' +
            '        <input class="us-input" id="usCodigo" type="text" placeholder="Código de sala..." maxlength="12" autocomplete="off" spellcheck="false">' +
            '      </div>' +
            '      <button class="us-unirse" type="button" id="usUnirse">' +
            '        <span class="us-unirse-ico">\u23CE</span> Unirse' +
            '      </button>' +
            '    </section>' +
            '    <aside class="us-lado">' +
            '      <div class="us-lado-img" id="usLadoImg"></div>' +
            '      <div class="us-lado-info">' +
            '        <div class="us-lado-tit"><span>\uD83D\uDCA1</span> <b>¿Cómo funciona?</b></div>' +
            '        <p>Introduce el código de sala que te haya proporcionado otro jugador para unirte a su partida.</p>' +
            '      </div>' +
            '    </aside>' +
            '  </div>' +
            '  <div class="us-info">\u2139\uFE0F Asegúrate de que el código sea correcto.</div>' +
            '</div>';

        // Imagen de la tarjeta lateral (arena del juego)
        try {
            const img = document.getElementById('usLadoImg');
            if (img) img.style.backgroundImage = 'url("assets/backgrounds/sala-espera.webp")';
        } catch (e) { }

        vista.addEventListener('click', function (e) {
            if (e.target.closest('#usVolver')) { cerrar(); return; }
            if (e.target.closest('#usUnirse')) { unirse(); return; }
            if (e.target.closest('#usLogros')) { const x = document.getElementById('btnLogrosPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#usCompendio')) { const x = document.getElementById('btnCompendioPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#usAjustes')) { const x = document.getElementById('btnAjustesMenu'); if (x) x.click(); return; }
            if (e.target.closest('#usProfileCapsule')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
        });

        const input = document.getElementById('usCodigo');
        if (input) {
            input.addEventListener('input', function () {
                input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
            });
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); unirse(); }
            });
        }
    }

    function abrir() {
        construir();
        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            v.classList.remove('activa');
        });
        const vista = document.getElementById('vistaUnirseSala');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('us-modo');
        document.body.classList.remove('mi-modos', 'modo-1j', 'cs-modo');
        setTimeout(function () {
            const i = document.getElementById('usCodigo');
            if (i) i.focus();
        }, 260);
    }

    function cerrar() {
        const vista = document.getElementById('vistaUnirseSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('us-modo');
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.add('mi-modos');
    }

    function unirse() {
        const input = document.getElementById('usCodigo');
        const codigo = (input ? input.value : '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        if (!codigo) {
            if (input) {
                input.classList.add('us-input-error');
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
