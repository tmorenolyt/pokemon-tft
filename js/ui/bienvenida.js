// ============================================================
// BIENVENIDA PARA JUGADORES NUEVOS
// Archivo: js/ui/bienvenida.js
// ------------------------------------------------------------
// La primera vez que se abre el juego (sin perfil guardado) se
// muestra solo el fondo del menú con el Profesor Oak hablando,
// como en los bocadillos de los rivales, y termina invitando a
// crear el avatar.
// ============================================================
(function () {
    const CLAVE_PERFIL = 'pktft_perfil_v1';

    const LINEAS = [
        'Bienvenido a Pokémon TFT, entrenador. Soy el Profesor Oak.',
        'En este juego formarás un equipo de Pokémon, activarás sinergias de tipo y clase y competirás en un torneo por rondas contra otros entrenadores.',
        'Cada ronda tendrás oro para comprar unidades en la tienda: únelas para subirlas de estrellas, colócalas en el tablero y equípalas con objetos para ganar los combates.',
        'Tu objetivo es mantenerte con vida mientras el resto de entrenadores cae; al final solo uno se proclama campeón.',
        'Antes de tu primera partida, crea tu avatar con el botón «MI AVATAR» del menú para personalizar tu nombre e imagen. ¡Buena suerte!' 
    ];

    let overlay = null;
    let textoEl = null;
    let botonEl = null;
    let typing = null;
    let linea = 0;
    let mostrando = false;

    // La bienvenida sale en CADA arranque hasta que el jugador cree su
    // avatar (es decir, hasta que exista un perfil guardado).
    function debeMostrar() {
        try {
            if (localStorage.getItem(CLAVE_PERFIL)) return false;
        } catch (e) {
            return false;
        }
        return true;
    }

    function setBoton(activo) {
        if (!botonEl) return;
        botonEl.disabled = !activo;
        botonEl.textContent = (linea >= LINEAS.length - 1) ? 'Entendido ▸' : 'Continuar ▸';
    }

    // El texto se mantiene centrado y se revela carácter a carácter en el
    // orden de lectura, así que va línea por línea y de izquierda a derecha.
    function finLinea() {
        if (typing) { clearInterval(typing); typing = null; }
        if (textoEl) {
            textoEl.querySelectorAll('.bv-ch').forEach(function (s) {
                s.classList.add('visible');
            });
        }
        setBoton(true);
    }

    // Hasta que el texto no dice quién es, arriba se muestra "?"
    function revelarIdentidad() {
        const txt = document.getElementById('bienvenidaNombreTxt');
        if (txt) txt.textContent = 'Profesor Oak';
    }

    function escribirLinea() {
        if (!textoEl) return;
        if (typing) { clearInterval(typing); typing = null; }
        if (linea >= 1) revelarIdentidad();
        setBoton(false);
        const frase = LINEAS[linea] || '';
        textoEl.textContent = '';
        const spans = [];
        for (const ch of frase) {
            if (ch === ' ') {
                // Espacio real: permite el salto de línea natural
                textoEl.appendChild(document.createTextNode(' '));
                continue;
            }
            const s = document.createElement('span');
            s.className = 'bv-ch';
            s.textContent = ch;
            textoEl.appendChild(s);
            spans.push(s);
        }
        let i = 0;
        typing = setInterval(function () {
            if (i >= spans.length) {
                clearInterval(typing);
                typing = null;
                setBoton(true);
                return;
            }
            spans[i++].classList.add('visible');
        }, 14);
    }

    function avanzar() {
        // Si está escribiendo, completa la línea actual
        if (typing) {
            finLinea();
            return;
        }
        if (linea < LINEAS.length - 1) {
            linea++;
            escribirLinea();
            return;
        }
        // Se cierra sin abrir el perfil: el jugador pulsa MI AVATAR en el menú.
        terminar(false);
    }

    // Reproduce de nuevo la animación de entrada del menú principal
    // (cabecera, botones y lema) al cerrar la bienvenida.
    function reanimarMenu() {
        try {
            const elementos = [];
            const header = document.querySelector('#vistaMenu .menu-header');
            const lema = document.querySelector('#vistaMenu .mi-lema');
            if (header) elementos.push(header);
            if (lema) elementos.push(lema);
            document.querySelectorAll('#vistaMenu .mi-nav .mi-btn').forEach(function (b) {
                elementos.push(b);
            });
            elementos.forEach(function (el) {
                el.style.animation = 'none';
                void el.offsetWidth;
                el.style.animation = '';
            });
        } catch (e) { }
    }

    function terminar(abrirPerfil) {
        if (window.CreadorEntrenador) window.CreadorEntrenador.cerrar();
        document.removeEventListener('keydown', onKey);
        if (typing) { clearInterval(typing); typing = null; }
        if (overlay && overlay.parentNode) overlay.remove();
        overlay = null;
        mostrando = false;
        // Se muestra el menú y se reproduce su animación de entrada
        try { document.documentElement.classList.remove('intro-pendiente'); } catch (e) { }
        reanimarMenu();
        if (abrirPerfil && window.PerfilUsuario && typeof window.PerfilUsuario.abrir === 'function') {
            window.PerfilUsuario.abrir('perfil');
        }
    }

    function onKey(e) {
        if (!overlay) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            avanzar();
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            terminar(false);
        }
    }

    function mostrar() {
        // CREADOR_ENTRENADOR_V1
        if (window.CreadorEntrenador) {
            if (mostrando || !debeMostrar()) return;
            mostrando = true;
            window.CreadorEntrenador.abrir(function (tutorial) {
                terminar(false);
                if (tutorial) {
                    const btn = document.getElementById('jmVerTutorial');
                    if (btn) btn.click();
                }
            });
            return;
        }
        if (overlay || mostrando) return;
        mostrando = true;
        linea = 0;

        overlay = document.createElement('div');
        overlay.className = 'bienvenida-overlay';
        overlay.innerHTML = '' +
            '<div class="bienvenida-dialogo">' +
            '<div class="bienvenida-retrato">' +
            '<img src="assets/avatars/personajes/oakfull.webp" alt="Profesor Oak" draggable="false">' +
            '</div>' +
            '<div class="bienvenida-nombre"><span id="bienvenidaNombreTxt">?</span></div>' +
            '<div class="bienvenida-texto" id="bienvenidaTexto"></div>' +
            '<div class="bienvenida-pie">' +
            '<button type="button" class="bienvenida-btn" id="bienvenidaBtn">Continuar ▸</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        textoEl = document.getElementById('bienvenidaTexto');
        botonEl = document.getElementById('bienvenidaBtn');
        if (botonEl) botonEl.addEventListener('click', function (e) { e.stopPropagation(); avanzar(); });
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) avanzar();
        });
        document.addEventListener('keydown', onKey);

        escribirLinea();
    }

    window.BienvenidaNuevo = {
        mostrar: mostrar,
        cerrar: function () { terminar(false); },
        debeMostrar: debeMostrar
    };

    function ocultarPantallaCarga() {
        const el = document.getElementById('pantallaCarga');
        if (!el || el.__oculta) return;
        el.__oculta = true;
        el.classList.add('oculta');
        setTimeout(function () {
            if (el.parentNode) el.remove();
        }, 420);
    }

    function arrancar() {
        const hayIntro = debeMostrar();
        if (!hayIntro) {
            // Por si la marca se puso antes, no dejar el menú oculto
            try { document.documentElement.classList.remove('intro-pendiente'); } catch (e) { }
        }
        // Pantalla de carga opcional: sin esperas si está desactivada.
        const pantalla = document.getElementById('pantallaCarga');
        if (!pantalla || pantalla.hidden) {
            if (pantalla && pantalla.parentNode) pantalla.remove();
            if (hayIntro) mostrar();
            return;
        }
        // Se espera a que termine la carga real (o 5 s como máximo),
        // se quita la pantalla de carga y, si toca, habla Oak.
        const inicio = performance.now();
        let hecho = false;
        const fin = function () {
            if (hecho) return;
            hecho = true;
            // La barra amarilla tarda ~3 s en llenarse
            const espera = Math.max(0, 3000 - (performance.now() - inicio));
            setTimeout(function () {
                ocultarPantallaCarga();
                if (hayIntro) setTimeout(mostrar, 260);
            }, espera);
        };
        if (document.readyState === 'complete') fin();
        else window.addEventListener('load', fin, { once: true });
        setTimeout(fin, 5000);
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        arrancar();
    } else {
        document.addEventListener('DOMContentLoaded', arrancar);
    }
})();
