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
        // JUGAR: muestra el bloque de modos (1J / 2J / creativo / historia)
        on('miBtnJugar', function () {
            document.body.classList.add('mi-modos');
            const main = document.querySelector('#vistaMenu .main-content');
            if (main) main.scrollTop = 0;
        });

        // VOLVER del bloque de modos
        on('miVolver', function () {
            document.body.classList.remove('mi-modos');
        });

        // COLECCIÓN → vista propia de colección
        on('miBtnColeccion', function () {
            if (typeof window.abrirColeccion === 'function') window.abrirColeccion();
            else {
                const b = document.getElementById('btnCompendio');
                if (b) b.click();
            }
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
