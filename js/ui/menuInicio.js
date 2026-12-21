// ============================================================
// MENÚ HERO (portada nueva)
// Archivo: js/ui/menuInicio.js
// ------------------------------------------------------------
// Cablea los botones JUGAR / COLECCIÓN / JUGADORES / AJUSTES /
// SALIR y el VOLVER del bloque de modos.
// ============================================================

(function () {
    function on(id, fn) {
        const el = document.getElementById(id);
        if (!el || el.__miBind) return;
        el.__miBind = true;
        el.addEventListener('click', function (e) {
            e.preventDefault();
            fn(e);
        });
    }

    function bind() {
        // JUGAR: muestra el bloque de modos (1J / 2J / creativo / historia).
        // Si hay una partida online pendiente, reconecta a ella.
        on('miBtnJugar', function () {
            if (window.recOnline && typeof window.recOnline.hayPendiente === 'function' && window.recOnline.hayPendiente()) {
                window.recOnline.reconectar();
                return;
            }
            document.body.classList.add('mi-modos');
            const main = document.querySelector('#vistaMenu .main-content');
            if (main) main.scrollTop = 0;
        });

        // VOLVER del bloque de modos
        on('miVolver', function () {
            document.body.classList.remove('mi-modos');
        });

        // --- Nuevo menú JUGAR ---
        on('jmVolver', function () {
            document.body.classList.remove('mi-modos');
        });

        // Partida rápida → pantalla de selección de arena (1 jugador contra la CPU)
        on('jmRapida', function () {
            if (typeof window.abrirPartidaRapida === 'function') { window.abrirPartidaRapida(); return; }
            const b = document.getElementById('btnModo1j');
            if (b) b.click();
        });

        // Crear sala → pantalla de configuración de sala
        on('jmCrear', function () {
            if (typeof window.abrirCrearSala === 'function') { window.abrirCrearSala(); return; }
            const b = document.getElementById('btnModo2j');
            if (b) b.click();
            setTimeout(function () {
                const c = document.getElementById('btnCrearSala');
                if (c) c.click();
            }, 400);
        });

        // Unirse a sala → 2 jugadores + foco en el código
        on('jmUnir', function () {
            if (typeof window.abrirUnirseSala === 'function') { window.abrirUnirseSala(); return; }
            const b = document.getElementById('btnModo2j');
            if (b) b.click();
            setTimeout(function () {
                const i = document.getElementById('onlineSalaInput');
                if (i) { i.focus(); i.select && i.select(); }
            }, 400);
        });

        // Modo creativo
        on('jmCreativo', function () {
            const b = document.getElementById('btnModoCreativo');
            if (b) b.click();
        });

        // 📖 Tutorial (tarjeta derecha en escritorio, botón compacto en móvil)
        function lanzarTutorial() {
            try { modoMenuSeleccionado = '1j'; } catch (e) { }
            try {
                const nombre = window.nombreJugador || localStorage.getItem('nombreJugador') || 'Entrenador';
                const inp = document.getElementById('inputNombreJugador');
                if (inp) inp.value = nombre;
            } catch (e) { }
            window._iniciarTutorial1j = true;
            const tut = document.getElementById('btnTutorial1j');
            if (tut) { tut.click(); return; }
            const jugar = document.getElementById('btnJugar');
            if (jugar) jugar.click();
        }
        on('jmVerTutorial', lanzarTutorial);
        on('jmVerTutorialMovil', lanzarTutorial);

        // Flecha de volver de la pantalla de selección (1 jugador)
        on('selVolver1j', function () {
            const b = document.getElementById('btnVolverMenu');
            if (b) b.click();
        });

        // Botón "Ver tutorial" de la tarjeta lateral (1 jugador)
        on('j1VerTutorial', function () {
            const b = document.getElementById('btnTutorial1j');
            if (b) b.click();
        });

        // COLECCIÓN → vista propia de colección
        on('miBtnColeccion', function () {
            if (typeof window.abrirColeccion === 'function') window.abrirColeccion();
            else if (typeof window.abrirPokedex === 'function') window.abrirPokedex();
        });

        // JUGADORES → panel de jugadores/amigos
        on('miBtnJugadoresInicio', function () {
            if (typeof window.jpAbrirPanel === 'function') window.jpAbrirPanel();
        });

        // AJUSTES
        on('miBtnAjustesInicio', function () {
            const b = document.getElementById('btnAjustesMenu') || document.getElementById('btnAjustes');
            if (b) b.click();
        });

        // SALIR
        on('miBtnSalir', function () {
            if (window.confirm('¿Salir del juego?')) {
                try { window.close(); } catch (e) { }
                // Si el navegador no deja cerrar la pestaña, al menos volvemos a la portada
                document.body.classList.remove('mi-modos');
            }
        });
    }

    window.miVolverAlHero = function () {
        document.body.classList.remove('mi-modos');
    };

    document.addEventListener('DOMContentLoaded', bind);
    setTimeout(bind, 800);
})();
