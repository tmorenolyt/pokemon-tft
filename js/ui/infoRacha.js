// ============================================================
// 🏆 INFO DE LA RACHA
// ------------------------------------------------------------
// Al pulsar el chip de racha del jugador (🏆 xN · nombre) se abre
// un panel flotante estilo TFT con los tramos de oro extra por
// racha, igual que getRachaBonus() de js/config.js:
//   Victorias: 2 → +1 · 3-4 → +2 · 5+ → +3
//   Derrotas:  2-3 → +1 · 4+ → +2
// ============================================================
(function () {
    'use strict';

    let panel = null;
    let abierto = false;

    function t(es, en) {
        try { if (typeof tJuego === 'function') return tJuego(es, en); } catch (e) { }
        return es;
    }

    function htmlMoneda() {
        return '<img class="irp-coin" src="assets/icons/moneda.webp" alt="" aria-hidden="true" draggable="false">';
    }

    function rachaActual() {
        return Number(typeof racha !== 'undefined' ? racha : 0) || 0;
    }

    function fila(icono, label, valor, activa) {
        return `<div class="irp-row${activa ? ' irp-activa' : ''}">` +
            `<span class="irp-ico">${icono}</span>` +
            `<span class="irp-label">${label}</span>` +
            `<span class="irp-val">${htmlMoneda()}+${valor}</span>` +
            `</div>`;
    }

    function contenidoHtml() {
        const r = rachaActual();
        const esDerrota = r < 0;

        // Victorias seguidas (misma regla que getRachaBonus).
        // Se iluminan todos los tramos ya alcanzados (p. ej. con 3 victorias
        // se marcan 2 victorias y 3-4 victorias), como en la referencia.
        const win2 = r >= 2;
        const win34 = r >= 3;
        const win5 = r >= 5;

        // Derrotas seguidas
        const loss23 = r <= -2;
        const loss4 = r <= -4;

        const titulo = esDerrota
            ? t('Racha de derrotas', 'Loss streak')
            : t('Racha de victorias', 'Win streak');
        const desc = esDerrota
            ? t('Cada ronda ganas oro extra según tu número de derrotas seguidas.',
                'Each round you earn extra gold based on your number of losses in a row.')
            : t('Cada ronda ganas oro extra según tu número de victorias seguidas.',
                'Each round you earn extra gold based on your number of wins in a row.');
        const filas = esDerrota
            ? `${fila('💀', t('2-3 derrotas', '2-3 losses'), 1, loss23)}
               ${fila('💀', t('4+ derrotas', '4+ losses'), 2, loss4)}`
            : `${fila('🏆', t('2 victorias', '2 wins'), 1, win2)}
               ${fila('🏆', t('3-4 victorias', '3-4 wins'), 2, win34)}
               ${fila('🏆', t('5+ victorias', '5+ wins'), 3, win5)}`;

        return `
            <div class="irp-head">${titulo}</div>
            <p class="irp-desc">${desc}</p>
            <div class="irp-sep"></div>
            ${filas}
            <div class="irp-nota">${t('Racha actual', 'Current streak')}: <b>${r > 0 ? '+' : ''}${r}</b></div>`;
    }

    function crearPanel() {
        if (panel) return panel;
        const p = document.createElement('div');
        p.id = 'infoRachaPanel';
        p.className = 'irp-panel';
        p.setAttribute('role', 'dialog');
        p.setAttribute('aria-label', t('Información de la racha', 'Streak info'));
        p.style.display = 'none';
        document.body.appendChild(p);
        panel = p;
        return p;
    }

    function posicionar() {
        if (!panel || !abierto) return;
        const chip = document.getElementById('bankRachaPlayer');
        if (!chip) return;
        const r = chip.getBoundingClientRect();
        const pr = panel.getBoundingClientRect();
        const vw = window.innerWidth || 0;
        const vh = window.innerHeight || 0;
        let left = r.left + (r.width / 2) - (pr.width / 2);
        left = Math.max(8, Math.min(vw - pr.width - 8, left));
        let top = r.top - pr.height - 10;
        if (top < 8) top = r.bottom + 10;
        if (top + pr.height > vh - 8) top = Math.max(8, vh - 8 - pr.height);
        panel.style.left = Math.round(left) + 'px';
        panel.style.top = Math.round(top) + 'px';
    }

    function abrir() {
        const chip = document.getElementById('bankRachaPlayer');
        if (!chip) return;
        const r = chip.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        // Cerrar el panel de info de tienda si estaba abierto
        try { if (typeof window.cerrarInfoTienda === 'function') window.cerrarInfoTienda(); } catch (e) { }
        const p = crearPanel();
        p.innerHTML = contenidoHtml();
        p.style.display = 'block';
        p.style.visibility = 'hidden';
        abierto = true;
        posicionar();
        p.style.visibility = '';
        p.classList.remove('irp-anim');
        void p.offsetWidth;
        p.classList.add('irp-anim');
    }

    function cerrar() {
        abierto = false;
        if (panel) panel.style.display = 'none';
    }

    function toggle() {
        if (abierto) cerrar(); else abrir();
    }

    function enganchar() {
        const chip = document.getElementById('bankRachaPlayer');
        if (!chip) return;
        if (!chip._irpEnganchado) {
            chip._irpEnganchado = true;
            chip.classList.add('br-clickable');
            chip.setAttribute('role', 'button');
            chip.setAttribute('tabindex', '0');
            chip.setAttribute('title', t('Ver tramos de oro por racha', 'See streak gold tiers'));
            chip.addEventListener('click', function (e) {
                e.stopPropagation();
                e.preventDefault();
                toggle();
            });
            chip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
            chip.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    e.preventDefault();
                    toggle();
                }
            });
        }
    }

    // Cerrar al pulsar fuera, con Escape o al redimensionar
    document.addEventListener('pointerdown', function (e) {
        if (!abierto || !panel) return;
        if (panel.contains(e.target)) return;
        const chip = document.getElementById('bankRachaPlayer');
        if (chip && chip.contains(e.target)) return;
        cerrar();
    }, true);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && abierto) cerrar();
    });
    window.addEventListener('resize', function () { if (abierto) posicionar(); });
    window.addEventListener('orientationchange', function () {
        setTimeout(function () { if (abierto) posicionar(); }, 200);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enganchar);
    } else {
        enganchar();
    }

    window.abrirInfoRacha = abrir;
    window.cerrarInfoRacha = cerrar;
    window.toggleInfoRacha = toggle;
})();
