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
    const CLAVE_VISTA = 'pktft_bienvenida_vista';

    const LINEAS = [
        '¡Hola! Soy el Profesor Oak.',
        'Bienvenido a Pokémon TFT: forma tu equipo y vence en la arena.',
        'Antes de empezar, lo primero es crear tu avatar de entrenador.',
        'Pulsa en «Crear mi avatar» y personalízalo a tu gusto.'
    ];

    let overlay = null;
    let textoEl = null;
    let botonEl = null;
    let typing = null;
    let linea = 0;
    let mostrando = false;

    function debeMostrar() {
        try {
            if (localStorage.getItem(CLAVE_PERFIL)) return false;
            if (localStorage.getItem(CLAVE_VISTA)) return false;
        } catch (e) {
            return false;
        }
        return true;
    }

    function setBoton(activo) {
        if (!botonEl) return;
        botonEl.disabled = !activo;
        botonEl.textContent = (linea >= LINEAS.length - 1) ? 'Crear mi avatar ▸' : 'Continuar ▸';
    }

    function finLinea() {
        if (typing) { clearInterval(typing); typing = null; }
        if (textoEl) textoEl.textContent = LINEAS[linea] || '';
        setBoton(true);
    }

    function escribirLinea() {
        if (!textoEl) return;
        if (typing) { clearInterval(typing); typing = null; }
        textoEl.textContent = '';
        setBoton(false);
        let i = 0;
        const frase = LINEAS[linea] || '';
        typing = setInterval(function () {
            if (i >= frase.length) {
                clearInterval(typing);
                typing = null;
                setBoton(true);
                return;
            }
            textoEl.textContent += frase[i++];
        }, 18);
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
        terminar(true);
    }

    function terminar(abrirPerfil) {
        try { localStorage.setItem(CLAVE_VISTA, '1'); } catch (e) { }
        document.removeEventListener('keydown', onKey);
        if (typing) { clearInterval(typing); typing = null; }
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
