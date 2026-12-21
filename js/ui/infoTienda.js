// ============================================================
// ❓ INFO DE LA TIENDA
// ------------------------------------------------------------
// El botón de tienda lleva un "?" en la esquina (estilo TFT).
// Al pulsarlo se abre un panel flotante con el oro actual y el
// desglose estimado de los ingresos de la próxima ronda:
//   Base + Interés + Victoria + Racha (+ Objetos con moneda extra)
// Misma fórmula que calcularGananciaOro() (js/config.js).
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
        return '<img class="itp-coin" src="assets/icons/moneda.webp" alt="" aria-hidden="true" draggable="false">';
    }

    // Misma economía que calcularGananciaOro() de js/config.js
    function datosEconomia() {
        const oroActual = Math.max(0, Number(typeof oro !== 'undefined' ? oro : 0) || 0);
        const faseActual = Number(typeof fase !== 'undefined' ? fase : 1) || 1;
        const esPvE = (window.enRondaPvE === true);
        const interes = Math.min(3, Math.floor(oroActual / 10));
        let rachaBonus = 0;
        try {
            if (typeof getRachaBonus === 'function') rachaBonus = Number(getRachaBonus()) || 0;
        } catch (e) { }
        // 🪙 Moneda extra de unidades equipadas (solo cuenta al ganar)
        let extraObjetos = 0;
        try {
            const tab = (typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero : [];
            for (let i = 0; i < tab.length; i++) {
                const u = tab[i];
                if (u && u.monedaExtra > 0) extraObjetos += Number(u.monedaExtra) || 0;
            }
        } catch (e) { }
        // Solo la ronda 1 no da oro. Las rondas PvE sí lo dan con esta misma
        // fórmula (5 base + interés + victoria + racha).
        const sinOro = (faseActual <= 1);
        const base = 5;
        const victoria = 1;
        const total = sinOro ? 0 : (base + interes + victoria + rachaBonus + extraObjetos);
        return {
            oroActual, interes, rachaBonus, extraObjetos,
            base, victoria, total, sinOro, esPvE, faseActual
        };
    }

    function fila(label, valor) {
        return `<div class="itp-row"><span>${label}</span>` +
            `<span>${htmlMoneda()}+${valor}</span></div>`;
    }

    function contenidoHtml() {
        const d = datosEconomia();
        const nota = d.sinOro
            ? ''
            : (d.esPvE
                ? t('En las rondas PvE también cobras base, interés y racha; el +1 de victoria solo si ganas al monstruo.', 'PvE rounds also pay base, interest and streak; the +1 win bonus only if you beat the monster.')
                : t('La estimación incluye +1 por ganar la ronda.', 'The estimate includes +1 for winning the round.'));
        return `
            <div class="itp-head">
                <span class="itp-title">${t('Oro de tienda', 'Shop gold')}:</span>
                ${htmlMoneda()}<span class="itp-valor">${d.oroActual}</span>
            </div>
            <p class="itp-desc">${t(
                'El oro se gasta en la tienda para comprar Pokémon, refrescar la tienda (2 de oro) y comprar experiencia (4 de oro = +4 EXP). Al terminar la ronda recibes oro según el que tengas guardado, tus victorias y tu racha.',
                'Gold is spent in the shop on Pokémon, refreshing the shop (2 gold) and buying experience (4 gold = +4 EXP). At the end of each round you earn gold based on your saved gold, wins and streak.'
            )}</p>
            <div class="itp-sep"></div>
            <div class="itp-total">
                <span>${t('Ganancia estimada', 'Estimated income')}:</span>
                ${htmlMoneda()}<span class="itp-total-num">+${d.total}</span>
            </div>
            <div class="itp-grid">
                ${fila(t('Base', 'Base'), d.base)}
                ${fila(t('Interés', 'Interest'), d.interes)}
                ${fila(t('Victoria', 'Win'), d.victoria)}
                ${fila(t('Racha', 'Streak'), d.rachaBonus)}
                ${d.extraObjetos > 0 ? fila(t('Objetos', 'Items'), d.extraObjetos) : ''}
            </div>
            ${nota ? `<div class="itp-nota">${nota}</div>` : ''}
            <div class="itp-nota">${t(
                'Interés: +1 por cada 10 de oro (máx. 3) · Racha: +1/+2/+3 con 2/3/5 victorias seguidas (o +1/+2 con 2/4 derrotas).',
                'Interest: +1 per 10 gold (max 3) · Streak: +1/+2/+3 at 2/3/5 wins in a row (or +1/+2 at 2/4 losses).'
            )}</div>`;
    }

    function crearPanel() {
        if (panel) return panel;
        const p = document.createElement('div');
        p.id = 'infoTiendaPanel';
        p.className = 'itp-panel';
        p.setAttribute('role', 'dialog');
        p.setAttribute('aria-label', t('Información de la tienda', 'Shop info'));
        p.style.display = 'none';
        document.body.appendChild(p);
        panel = p;
        return p;
    }

    function botonVisible(btn) {
        if (!btn) return false;
        if (document.body.classList.contains('modo-espia')) return false;
        if (document.body.classList.contains('ronda-sin-tienda')) return false;
        const r = btn.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return false;
        // Ojo: en móvil el botón puede estar en position:fixed (offsetParent
        // sería null), así que se comprueba el estilo calculado.
        const cs = window.getComputedStyle(btn);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
    }

    function posicionar() {
        if (!panel || !abierto) return;
        const btn = document.getElementById('btnAbrirTiendaAccion');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        const pr = panel.getBoundingClientRect();
        const vw = window.innerWidth || 0;
        const vh = window.innerHeight || 0;
        let left = r.left + (r.width / 2) - (pr.width / 2);
        left = Math.max(8, Math.min(vw - pr.width - 8, left));
        let top = r.top - pr.height - 10;
        if (top < 8) top = 8;
        if (top + pr.height > vh - 8) top = Math.max(8, vh - 8 - pr.height);
        panel.style.left = Math.round(left) + 'px';
        panel.style.top = Math.round(top) + 'px';
    }

    function abrir() {
        const btn = document.getElementById('btnAbrirTiendaAccion');
        if (!botonVisible(btn)) return;
        // Cerrar el panel de racha si estaba abierto
        try { if (typeof window.cerrarInfoRacha === 'function') window.cerrarInfoRacha(); } catch (e) { }
        const p = crearPanel();
        p.innerHTML = contenidoHtml();
        p.style.display = 'block';
        p.style.visibility = 'hidden';
        abierto = true;
        // Medir ya pintado para colocarlo encima del botón de tienda
        posicionar();
        p.style.visibility = '';
        p.classList.remove('itp-anim');
        void p.offsetWidth;
        p.classList.add('itp-anim');
    }

    function cerrar() {
        if (!panel) { abierto = false; return; }
        abierto = false;
        panel.style.display = 'none';
    }

    function toggle() {
        if (abierto) cerrar(); else abrir();
    }

    function enganchar() {
        const help = document.getElementById('btnTiendaHelp');
        if (help && !help._itpEnganchado) {
            help._itpEnganchado = true;
            // Evita que el click abra/cierre la tienda (onclick del botón padre)
            help.addEventListener('click', function (e) {
                e.stopPropagation();
                e.preventDefault();
                toggle();
            });
            help.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    e.preventDefault();
                    toggle();
                }
            });
            help.addEventListener('pointerdown', function (e) {
                e.stopPropagation();
            });
        }
    }

    // Cerrar al pulsar fuera, con Escape o al redimensionar
    document.addEventListener('pointerdown', function (e) {
        if (!abierto || !panel) return;
        if (panel.contains(e.target)) return;
        const help = document.getElementById('btnTiendaHelp');
        if (help && help.contains(e.target)) return;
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

    window.abrirInfoTienda = abrir;
    window.cerrarInfoTienda = cerrar;
    window.toggleInfoTienda = toggle;
})();
