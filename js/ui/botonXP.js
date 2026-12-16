// ============================================================
// BOTÓN DE XP · TAMAÑO GRANDE (casi el doble del original)
// Archivo: js/ui/botonXP.js
// ------------------------------------------------------------
// El botón vive pegado a la izquierda del banco, justo debajo del
// tablero. Al agrandarlo crece hacia ARRIBA, así que en muchas
// resoluciones acabaría tapando la casilla de la esquina del
// tablero. Aquí se mide el hueco real y:
//   1) si cabe, se agranda sin más;
//   2) si no cabe, se aparta un poco a la izquierda (hasta un
//      límite razonable) para salir del tablero;
//   3) si aún así no cabe, se agranda solo lo que permite el alto.
// La escala y el desplazamiento se aplican con las variables CSS
// --xp-escala y --xp-shift (ver css/arena-horizontal.css).
// En móvil/tableta (<1101px) no se toca nada.
//
// 🆕 El tamaño NO se recalcula a la baja al abrir la tienda ni al
// cambiar de fase: solo se mide la caja real del botón (sin
// transformar) y se mantiene la escala si no hay datos válidos.
// ============================================================
(function () {
    'use strict';

    const ESCALA_MAX = 1.9;    // casi el doble del tamaño original
    const HUECO = 6;           // margen mínimo con el tablero (px)
    const TOPE_DESPLAZ = 0.11; // desplazamiento máximo = 11% del ancho de pantalla

    let pendiente = null;

    function aplicar() {
        pendiente = null;
        const btn = document.getElementById('btnAdelantarNivel');
        const tablero = document.getElementById('playerBoard');
        if (!btn || !tablero) return;

        // Móvil/tableta: manda el CSS original
        if (window.innerWidth < 1101) {
            btn.style.removeProperty('--xp-escala');
            btn.style.removeProperty('--xp-shift');
            return;
        }

        // Tamaño de maquetación (no lo afecta el transform).
        const alto = btn.offsetHeight;
        const ancho = btn.offsetWidth;
        if (!alto || !ancho) return; // todavía sin maquetar: no tocar nada

        const caja = btn.getBoundingClientRect();
        const t = tablero.getBoundingClientRect();
        if (!t.width) return; // tablero oculto (menú, tienda a pantalla completa…)

        // Borde derecho/inferior "naturales" (sin tener en cuenta la escala,
        // que se aplica desde la esquina inferior derecha).
        const desplazado = parseFloat(btn.style.getPropertyValue('--xp-shift')) || 0;
        const derecha = caja.right + desplazado;
        const abajo = caja.bottom;

        let escala = ESCALA_MAX;
        let desplazamiento = 0;

        // Solo importa si el botón cae debajo del tablero horizontalmente
        if (derecha > t.left + 2) {
            const altoMaximo = abajo - t.bottom - HUECO;
            if (alto * ESCALA_MAX > altoMaximo) {
                const necesario = derecha - (t.left - HUECO);
                // 🖥️ Tope de desplazamiento: el 11% de la pantalla o, si el
                // botón está más a la izquierda, el hueco real hasta el borde
                // (dejando 8 px). Así en pantalla completa, donde el tablero
                // es más ancho, el botón se aparta en vez de encogerse y se
                // ve igual de grande que en ventana.
                const topePantalla = Math.max(0, derecha - ancho * ESCALA_MAX - 8);
                const tope = Math.max(window.innerWidth * TOPE_DESPLAZ, topePantalla);
                if (necesario <= tope) {
                    // Se aparta a la izquierda para no tapar el tablero
                    desplazamiento = necesario;
                } else {
                    // No se puede apartar tanto: crece solo lo que cabe
                    escala = Math.max(1, Math.min(ESCALA_MAX, altoMaximo / alto));
                }
            }
        }

        btn.style.setProperty('--xp-escala', escala.toFixed(3));
        btn.style.setProperty('--xp-shift', desplazamiento.toFixed(1) + 'px');
    }

    function programar() {
        if (pendiente) return;
        pendiente = requestAnimationFrame(aplicar);
    }

    function iniciar() {
        const btn = document.getElementById('btnAdelantarNivel');
        const tablero = document.getElementById('playerBoard');
        if (!btn || !tablero) return;

        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(programar);
            ro.observe(tablero);
            ro.observe(btn);
        }
        window.addEventListener('resize', programar);
        window.addEventListener('orientationchange', programar);
        document.addEventListener('visibilitychange', programar);

        // Al abrir/cerrar la tienda, entrar en combate o cambiar de ronda
        // cambian las clases del body: se recalcula para no perder el tamaño.
        if (typeof MutationObserver !== 'undefined') {
            const mo = new MutationObserver(programar);
            mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
        }

        programar();
        // Primeros frames (la maquetación del tablero puede llegar después)
        setTimeout(programar, 120);
        setTimeout(programar, 400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }

    // Por si algún módulo necesita forzar el recálculo
    window.ajustarBotonXP = programar;
})();
