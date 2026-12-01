// ============================================================
// RONDA AUTOMATICA (estilo TFT)
// Preparacion 29 s -> combate 44 s -> tienda -> preparacion 29 s...
// No hace falta pulsar COMBATIR: al llegar a 0 arranca solo.
// El boton sigue funcionando para adelantar el combate.
// ============================================================

const RONDA_AUTO_PREP = 29;
const RONDA_AUTO_COMBATE = 44;

let _raTimerPrep = null;   // interval de la cuenta atras de preparacion
let _raPrepFin = 0;        // instante (performance.now) en que acaba

function _raHeaderEl() { return document.getElementById('combateTimerHeader'); }
function _raValorEl() { return document.getElementById('combateTimerValor'); }

function _raPintarPrep(restante) {
    const h = _raHeaderEl();
    const v = _raValorEl();
    if (h) {
        h.style.display = 'inline-flex';
        if (restante <= 5 && restante > 0) h.classList.add('overtime');
        else h.classList.remove('overtime');
    }
    if (v) v.textContent = Math.max(0, restante) + 's';
}

function pararPrepAuto() {
    if (_raTimerPrep) {
        clearInterval(_raTimerPrep);
        _raTimerPrep = null;
    }
    _raPrepFin = 0;
}

function lanzarCombateAuto() {
    try {
        if (typeof combatiendo !== 'undefined' && combatiendo) return;
        if (window._celebrandoFinRonda) return;
        if (window._finPartidaMostrada) return;
        const overlay = document.getElementById('combatOverlay');
        if (overlay && overlay.classList.contains('active')) return;
        // Si la tienda sigue abierta, se cierra al empezar el combate.
        if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta && typeof cerrarTienda === 'function') {
            cerrarTienda();
        }
        if (typeof combatir === 'function') combatir();
    } catch (e) {
        console.warn('rondaAuto: no se pudo lanzar el combate', e);
    }
}

function iniciarPrepAuto() {
    pararPrepAuto();
    if (window._finPartidaMostrada) return;
    // Solo en partida normal de 1 jugador (2P y creativo tienen su propio flujo)
    if (window.modoDosJugadores === true || window.modoCreativo === true) return;
    _raPrepFin = performance.now() + RONDA_AUTO_PREP * 1000;
    const tick = function () {
        const restante = Math.ceil((_raPrepFin - performance.now()) / 1000);
        _raPintarPrep(restante);
        if (restante <= 0) {
            pararPrepAuto();
            lanzarCombateAuto();
        }
    };
    tick();
    _raTimerPrep = setInterval(tick, 250);
}

window.iniciarPrepAuto = iniciarPrepAuto;
window.pararPrepAuto = pararPrepAuto;
window.lanzarCombateAuto = lanzarCombateAuto;
