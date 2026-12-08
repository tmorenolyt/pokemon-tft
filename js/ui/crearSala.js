// ============================================================
// PANTALLA: CREAR SALA (configuracion de la partida online)
// - Modo de juego, arena, numero de jugadores, privacidad y contrasena.
// - El boton "Crear Sala" guarda la configuracion y lanza la sala online.
// ============================================================
(function () {
    'use strict';

    const MODOS = [
        { id: 'normal', nombre: 'Normal', titulo: 'Modo Normal', desc: 'Disfruta de una partida clásica con las reglas estándar.', ritmo: 'normal' },
        { id: 'rapido', nombre: 'Rápido', titulo: 'Modo Rápido', desc: 'Rondas más cortas: prepárate rápido y pelea sin pausas.', ritmo: 'rapido' }
    ];

    // Arenas: se toman del catalogo de logros (si existe) con respaldo fijo.
    function arenas() {
        let lista = [];
        try {
            if (window.Logros && Array.isArray(Logros.MAPAS) && Logros.MAPAS.length) lista = Logros.MAPAS.slice();
        } catch (e) { lista = []; }
        if (!lista.length) {
            lista = [
                { id: 'auto', nombre: 'Arena Flotante', archivo: 'arena2.webp' },
                { id: 'pradera', nombre: 'Pradera', archivo: 'terreno-planta.webp' }
            ];
        }
        return lista.map(function (m) {
            return {
                id: m.id,
                nombre: m.nombre || m.id,
                archivo: m.archivo || (m.id + '.webp')
            };
        });
    }

    const estado = {
        modo: 0,
        arena: 0,
        jugadores: 0,        // 0 -> 8, 1 -> 2
        privacidad: 0,       // 0 publica, 1 privada, 2 con contrasena
        clave: '',
        verClave: false
    };

    const JUGADORES = [8, 2];
    const PRIVACIDAD = ['Pública', 'Privada', 'Con contraseña'];

    let construido = false;

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function urlArena(a) {
        const f = a.archivo;
        if (/^https?:/i.test(f) || f.charAt(0) === '/') return f;
        return 'assets/backgrounds/' + f;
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
            '    <button class="menu-icon-btn" type="button" id="csLogros" title="Logros">🏆</button>' +
            '    <button class="menu-icon-btn" type="button" id="csCompendio" title="Historial">📖</button>' +
            '    <button class="menu-icon-btn" type="button" id="csAjustes" title="Ajustes">⚙️</button>' +
            '  </div>' +
            '  <div class="cs-cab">' +
            '    <button class="cs-back" type="button" id="csVolver" title="Volver">\u2190</button>' +
            '    <div class="cs-titulos">' +
            '      <h1><span class="cs-rayo">\u2694\uFE0F</span> CREAR SALA</h1>' +
            '      <p>Personaliza tu sala y empieza a jugar</p>' +
            '    </div>' +
            '  </div>' +
            '  <div class="cs-cuerpo">' +
            '    <div class="cs-filas">' +
            '      <div class="cs-fila" data-fila="modo">' +
            '        <span class="cs-ico">\uD83D\uDC65</span>' +
            '        <div class="cs-txt"><b>Modo de juego</b><small>Elige el modo de partida</small></div>' +
            '        <div class="cs-sel"><button class="cs-prev" type="button" data-cs="modo-prev">\u2039</button>' +
            '          <span class="cs-val" id="csModoVal">Normal</span>' +
            '          <button class="cs-next" type="button" data-cs="modo-next">\u203A</button></div>' +
            '      </div>' +
            '      <div class="cs-fila" data-fila="arena">' +
            '        <span class="cs-ico">\u26F0\uFE0F</span>' +
            '        <div class="cs-txt"><b>Arena</b><small>Selecciona un escenario</small></div>' +
            '        <div class="cs-sel cs-sel-arena"><button class="cs-prev" type="button" data-cs="arena-prev">\u2039</button>' +
            '          <img class="cs-mini" id="csArenaImg" alt="Arena">' +
            '          <button class="cs-next" type="button" data-cs="arena-next">\u203A</button></div>' +
            '      </div>' +
                        '      <div class="cs-fila" data-fila="privacidad">' +
            '        <span class="cs-ico">\uD83D\uDD12</span>' +
            '        <div class="cs-txt"><b>Privacidad</b><small>¿Quién puede unirse?</small></div>' +
            '        <div class="cs-sel"><button class="cs-prev" type="button" data-cs="priv-prev">\u2039</button>' +
            '          <span class="cs-val" id="csPrivVal">Pública</span>' +
            '          <button class="cs-next" type="button" data-cs="priv-next">\u203A</button></div>' +
            '      </div>' +
            '      <div class="cs-fila" data-fila="clave">' +
            '        <span class="cs-ico">\u23F1\uFE0F</span>' +
            '        <div class="cs-txt"><b>Contraseña (opcional)</b><small>Añade una contraseña para tu sala</small></div>' +
            '        <div class="cs-clave">' +
            '          <input class="cs-input" id="csClave" type="password" placeholder="Escribe una contraseña..." maxlength="16" autocomplete="off">' +
            '          <button class="cs-ojo" type="button" id="csOjo" title="Mostrar/ocultar">\uD83D\uDC41</button>' +
            '        </div>' +
            '      </div>' +
            '    </div>' +
            '    <aside class="cs-lado">' +
            '      <div class="cs-lado-img" id="csLadoImg"></div>' +
            '      <div class="cs-lado-info">' +
            '        <div class="cs-lado-tit"><span>\u2694\uFE0F</span> <b id="csModoTitulo">Modo Normal</b></div>' +
            '        <p id="csModoDesc">Disfruta de una partida clásica con las reglas estándar.</p>' +
            '      </div>' +
            '    </aside>' +
            '  </div>' +
            '  <div class="cs-pie">' +
            '    <button class="cs-cancelar" type="button" id="csCancelar">\u2715 Cancelar</button>' +
            '    <button class="cs-crear" type="button" id="csCrear">\u2714 Crear Sala</button>' +
            '  </div>' +
            '</div>';

        pintar();

        vista.addEventListener('click', function (e) {
            const b = e.target.closest('[data-cs]');
            if (b) {
                const accion = b.dataset.cs;
                if (accion === 'modo-prev') estado.modo = (estado.modo + MODOS.length - 1) % MODOS.length;
                if (accion === 'modo-next') estado.modo = (estado.modo + 1) % MODOS.length;
                if (accion === 'arena-prev') estado.arena = (estado.arena + arenas().length - 1) % arenas().length;
                if (accion === 'arena-next') estado.arena = (estado.arena + 1) % arenas().length;
                if (accion === 'priv-prev') estado.privacidad = (estado.privacidad + PRIVACIDAD.length - 1) % PRIVACIDAD.length;
                if (accion === 'priv-next') estado.privacidad = (estado.privacidad + 1) % PRIVACIDAD.length;
                pintar();
                return;
            }
            if (e.target.closest('#csVolver') || e.target.closest('#csCancelar')) { cerrar(); return; }
            if (e.target.closest('#csCrear')) { crear(); return; }
            if (e.target.closest('#csLogros')) { const x = document.getElementById('btnLogrosPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#csCompendio')) { const x = document.getElementById('btnCompendioPerfil'); if (x) x.click(); return; }
            if (e.target.closest('#csAjustes')) { const x = document.getElementById('btnAjustesMenu'); if (x) x.click(); return; }
            if (e.target.closest('#csProfileCapsule')) { const x = document.getElementById('miBtnMiAvatar'); if (x) x.click(); return; }
            if (e.target.closest('#csOjo')) {
                estado.verClave = !estado.verClave;
                pintar();
                return;
            }
        });

        vista.addEventListener('input', function (e) {
            if (e.target && e.target.id === 'csClave') estado.clave = e.target.value.slice(0, 16);
        });
    }

    function pintar() {
        const a = arenas()[estado.arena] || arenas()[0] || { nombre: 'Arena', archivo: 'arena2.webp' };
        const modo = MODOS[estado.modo];
        const jug = JUGADORES[estado.jugadores];

        const setTxt = function (id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setTxt('csModoVal', modo.nombre);
        setTxt('csPrivVal', PRIVACIDAD[estado.privacidad]);
        setTxt('csModoTitulo', modo.titulo);
        setTxt('csModoDesc', modo.desc + ' · 8 participantes (2 humanos + 6 IA)');

        const img = document.getElementById('csArenaImg');
        if (img) img.src = urlArena(a);
        const ladoImg = document.getElementById('csLadoImg');
        if (ladoImg) ladoImg.style.backgroundImage = 'url("' + urlArena(a) + '")';

        const clave = document.getElementById('csClave');
        if (clave) {
            clave.type = estado.verClave ? 'text' : 'password';
            if (clave.value !== estado.clave) clave.value = estado.clave;
        }
        const filaClave = document.querySelector('[data-fila="clave"]');
        if (filaClave) filaClave.classList.toggle('cs-fila-activa', estado.privacidad === 2);
    }

    function abrir() {
        construir();
        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            v.classList.remove('activa');
        });
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.add('activa');
        document.body.classList.add('cs-modo');
        document.body.classList.remove('mi-modos', 'modo-1j');
    }

    function cerrar() {
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('cs-modo');
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.add('mi-modos');
    }

    function crear() {
        const a = arenas()[estado.arena] || null;
        const modo = MODOS[estado.modo];
        const cfg = {
            modo: modo.id,
            ritmo: modo.ritmo,
            arena: a ? a.id : 'auto',
            arenaArchivo: a ? a.archivo : 'arena2.webp',
            jugadores: JUGADORES[estado.jugadores],
            privacidad: PRIVACIDAD[estado.privacidad],
            privacidadIdx: estado.privacidad,
            clave: (estado.privacidad === 2 ? estado.clave : '')
        };
        window._salaConfig = cfg;

        // Arena: se aplica al mapa del juego
        try {
            if (window.Logros && typeof Logros.seleccionarMapa === 'function' && cfg.arena) {
                Logros.seleccionarMapa(cfg.arena);
            }
        } catch (e) { }
        // Ritmo rapido: cuenta atras de preparacion mas corta
        try { window._ritmoRapido = (cfg.ritmo === 'rapido'); } catch (e) { }

        // Lanzar la sala online directamente (sin pasar por la pantalla de 2 jugadores)
        const vista = document.getElementById('vistaCrearSala');
        if (vista) vista.classList.remove('activa');
        document.body.classList.remove('cs-modo');
        window._salaCreadaPorMi = true;
        try {
            if (typeof _iniciarSalaOnline === 'function') {
                const codigo = (typeof _generarCodigoSala === 'function')
                    ? _generarCodigoSala()
                    : ('S' + Math.random().toString(36).slice(2, 6).toUpperCase());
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
