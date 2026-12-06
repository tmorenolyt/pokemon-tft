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

    // El texto se mantiene centrado, pero se revela de izquierda a derecha
    // con un barrido (clip-path), no creciendo desde el centro.
    function finLinea() {
        if (typing) { clearTimeout(typing); typing = null; }
        if (textoEl) {
            textoEl.style.transition = 'none';
            textoEl.style.clipPath = 'inset(0 0 0 0)';
        }
        setBoton(true);
    }

    function escribirLinea() {
        if (!textoEl) return;
        if (typing) { clearTimeout(typing); typing = null; }
        setBoton(false);
        const frase = LINEAS[linea] || '';
        textoEl.textContent = frase;
        textoEl.style.transition = 'none';
        textoEl.style.clipPath = 'inset(0 100% 0 0)';
        void textoEl.offsetWidth; // forzar reflow para reiniciar la animación
        const dur = Math.max(700, frase.length * 30);
        textoEl.style.transition = 'clip-path ' + dur + 'ms linear';
        textoEl.style.clipPath = 'inset(0 0 0 0)';
        typing = setTimeout(function () {
            typing = null;
            setBoton(true);
        }, dur + 40);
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

    function terminar(abrirPerfil) {
        document.removeEventListener('keydown', onKey);
        if (typing) { clearTimeout(typing); typing = null; }
        if (overlay && overlay.parentNode) overlay.remove();
        overlay = null;
        mostrando = false;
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
        if (overlay || mostrando) return;
        mostrando = true;
        linea = 0;

        overlay = document.createElement('div');
        overlay.className = 'bienvenida-overlay';
        overlay.innerHTML = '' +
            '<div class="bienvenida-oak">' +
            '<img src="assets/avatars/personajes/oakfull.webp" alt="Profesor Oak" draggable="false">' +
            '</div>' +
            '<div class="bienvenida-dialogo">' +
            '<div class="bienvenida-nombre"><img src="assets/avatars/rivales/oak.webp" alt="" draggable="false">Profesor Oak</div>' +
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

    function arrancar() {
        if (!debeMostrar()) return;
        setTimeout(mostrar, 700);
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        arrancar();
    } else {
        document.addEventListener('DOMContentLoaded', arrancar);
    }
})();
