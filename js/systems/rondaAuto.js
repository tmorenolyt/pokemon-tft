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
let _raPausado = false;    // cuenta atras congelada (Ajustes abierto)
let _raRestantePausaMs = 0; // ms que quedaban al pausar

function _raHeaderEl() { return document.getElementById('combateTimerHeader'); }
function _raValorEl() { return document.getElementById('combateTimerValor'); }

// 🔔 Sonido de cuenta atras en los ultimos 5 segundos
let _raUltimoSegSonado = -1;

function _raSonidoCuentaAtras(segundos) {
    try {
        if (typeof playSound !== 'function') return;
        if (typeof iniciarAudio === 'function' && (!window.audioContext && !window.audioCtx)) {
            try { iniciarAudio(); } catch (e) { }
        }
        const volEf = (typeof window._volumenEfectosActual === 'number') ? window._volumenEfectosActual : 0.5;
        let vol = 0.16 * (volEf / 0.5);
        vol = Math.max(0, Math.min(0.30, vol));
        if (vol <= 0.001) return;
        if (segundos <= 0) {
            // Fin del tiempo: pitido final mas agudo y largo
            playSound(880, 0.35, vol);
        } else {
            // 5, 4, 3, 2 y 1: pitido corto de tono medio
            playSound(440, 0.10, vol);
        }
    } catch (e) { }
}

function _raPintarPrep(restante) {
    const h = _raHeaderEl();
    const v = _raValorEl();
    if (h) {
        h.style.display = 'inline-flex';
        if (restante <= 5 && restante > 0) h.classList.add('overtime');
        else h.classList.remove('overtime');
    }
    if (v) v.textContent = Math.max(0, restante) + 's';
    // Etiqueta del HUD: durante la preparación cuenta "Prep."
    try { if (typeof ponerFaseReloj === 'function') ponerFaseReloj('Prep.'); } catch (e) { }

    // Cuenta atras sonora: solo en los ultimos 5 segundos, un tic por segundo
    try {
        if (restante >= 0 && restante <= 5 && restante !== _raUltimoSegSonado) {
            if (restante === 0 && window._raFinSonado) {
                // el pitido final ya sono en esta cuenta atras
            } else {
                if (restante === 0) window._raFinSonado = true;
                _raUltimoSegSonado = restante;
                _raSonidoCuentaAtras(restante);
            }
        }
    } catch (e) { }
}

function pararPrepAuto() {
    _raPausado = false;
    _raRestantePausaMs = 0;
    _raUltimoSegSonado = -1;
    if (_raTimerPrep) {
        clearInterval(_raTimerPrep);
        _raTimerPrep = null;
    }
    _raPrepFin = 0;
}

function _raArrancarPrep() {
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

// ⏸️ Pausar / reanudar la cuenta atras de preparacion (al abrir Ajustes)
function pausarPrepAuto() {
    if (!_raTimerPrep || _raPausado) return;
    clearInterval(_raTimerPrep);
    _raTimerPrep = null;
    _raRestantePausaMs = Math.max(0, _raPrepFin - performance.now());
    _raPausado = true;
}

function reanudarPrepAuto() {
    if (!_raPausado) return;
    _raPausado = false;
    _raPrepFin = performance.now() + Math.max(0, _raRestantePausaMs);
    _raRestantePausaMs = 0;
    _raArrancarPrep();
}

function lanzarCombateAuto() {
    try {
        if (typeof combatiendo !== 'undefined' && combatiendo) return;
        if (window._celebrandoFinRonda) return;
        if (window._finPartidaMostrada) return;
        const overlay = document.getElementById('combatOverlay');
        if (overlay && overlay.classList.contains('active')) return;

        // Ronda de objetos: si no te dio tiempo a comprar, se compra uno
        // de los 3 ofrecidos al azar y va al baul.
        try {
            if (typeof _autoComprarObjetoSiToca === 'function') _autoComprarObjetoSiToca();
        } catch (e) { }

        // Al empezar el combate: si el baul estaba abierto, pasar a sinergias.
        try {
            if (typeof window.cerrarBaulAlEmpezarCombate === 'function') window.cerrarBaulAlEmpezarCombate();
        } catch (e) { }

        // 🆕 Si el jugador no ha colocado nada, al acabar la cuenta atrás se
        //    sube al tablero la primera unidad del banco (como TFT). Así el
        //    combate nunca se queda bloqueado con el tablero vacío.
        try {
            const hayTablero = (typeof tablero !== 'undefined' && Array.isArray(tablero));
            const hayBanco = (typeof banquillo !== 'undefined' && Array.isArray(banquillo));
            if (hayTablero && hayBanco) {
                // Se completa el tablero con las unidades del banco (hasta
                // el maximo del nivel), cada una en la casilla de su rol.
                let vueltas = 0;
                while (vueltas < 12) {
                    vueltas++;
                    const enTablero = tablero.filter(function (u) { return !!u; }).length;
                    const maxU = (typeof maxUnidadesTablero === 'function') ? Number(maxUnidadesTablero()) : 8;
                    if (enTablero >= maxU) break;
                    const idxB = banquillo.findIndex(function (u) { return !!u; });
                    if (idxB === -1) break;
                    const unidad = banquillo[idxB];
                    let idxT = -1;
                    try {
                        if (unidad && unidad.pokemon &&
                            typeof rolColocacionDesdePokemonData === 'function' &&
                            typeof obtenerIndiceColocacionInicial === 'function') {
                            const rol = rolColocacionDesdePokemonData(unidad.pokemon);
                            idxT = obtenerIndiceColocacionInicial('player', rol, enTablero);
                        }
                    } catch (e3) { }
                    if (!(idxT >= 0) || tablero[idxT]) {
                        idxT = tablero.findIndex(function (c) { return !c; });
                    }
                    if (!(idxT >= 0)) break;
                    tablero[idxT] = unidad;
                    banquillo[idxB] = null;
                }
                if (typeof renderizar === 'function') renderizar();
            }
        } catch (e2) { }

        // Si la tienda sigue abierta, se cierra al empezar el combate.
        if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta && typeof cerrarTienda === 'function') {
            cerrarTienda();
        }
        if (typeof combatir === 'function') combatir();
    } catch (e) {
        console.warn('rondaAuto: no se pudo lanzar el combate', e);
    }
}

function iniciarPrepAuto(segundosOverride) {
    pararPrepAuto();
    if (window._finPartidaMostrada) return;
    // Online lo gobierna el servidor; creativo mantiene su flujo manual.
    if (window.modoCreativo === true) return;
    // 🎓 Tutorial: sin cuenta atrás. El jugador pulsa COMBATIR cuando quiera.
    if (window.modoTutorial === true) {
        const h = _raHeaderEl();
        if (h) h.style.display = 'none';
        return;
    }
    // La ronda 1 (PvE) da 10 s para colocar el Pokemon inicial.
    const esRonda1 = (typeof fase !== 'undefined' && Number(fase) === 1);
    const total = (typeof segundosOverride === 'number' && segundosOverride > 0)
        ? segundosOverride
        : (esRonda1 ? 10 : RONDA_AUTO_PREP);
    _raPrepFin = performance.now() + total * 1000;
    _raPausado = false;
    _raRestantePausaMs = 0;
    _raUltimoSegSonado = -1;
    window._raFinSonado = false;
    // ⏸️ Si Ajustes está abierto con pausa activa, la cuenta atrás empieza congelada
    if (window._pausaJuego && window._pausaJuego.activa) {
        _raPausado = true;
        _raRestantePausaMs = total * 1000;
        _raPintarPrep(total);
        return;
    }
    _raArrancarPrep();
}

// ?? El boton COMBATIR solo se usa en creativo y en el futuro modo historia:
//    en partida normal el combate lo lanza la cuenta atras automatica.
function actualizarBotonCombatir() {
    const btn = document.getElementById('btnCombatirFijo');
    const creativo = (window.modoCreativo === true);
    const tutorial = (window.modoTutorial === true);
    if (creativo || tutorial) pararPrepAuto();   // sin cuenta atras
    if (btn) {
        // En el tutorial NO se usa este botón (en partida normal no existe:
        // el combate lo lanza la cuenta atrás). El tutorial ofrece su propio
        // botón «Empezar combate» dentro del globo explicativo.
        const mostrar = (creativo || window.modoHistoria === true);
        btn.style.display = mostrar ? '' : 'none';
    }
    // En creativo se mantiene el HUD visible (ranking, tiempo/ronda y tracker)
    // pero en pausa: sin cuenta atrás ni reloj avanzando.
    const tracker = document.getElementById('rondasTracker');
    if (tracker) tracker.style.display = '';
    const reloj = document.getElementById('combateTimerHeader');
    const hudReloj = document.getElementById('hudReloj');
    if (hudReloj) hudReloj.style.display = tutorial ? 'none' : '';
    if (reloj && (creativo || tutorial)) reloj.style.display = 'none';
}

window.actualizarBotonCombatir = actualizarBotonCombatir;
window.iniciarPrepAuto = iniciarPrepAuto;
window.pararPrepAuto = pararPrepAuto;
window.pausarPrepAuto = pausarPrepAuto;
window.reanudarPrepAuto = reanudarPrepAuto;
window.lanzarCombateAuto = lanzarCombateAuto;

// ============================================================
// VIGILANTE DEL MODO CREATIVO
// Si por cualquier via el juego vuelve a montar un monstruo PvE
// o cambia el fondo, se corrige solo mientras modoCreativo sea true.
// ============================================================
(function () {
    setInterval(function () {
        if (window.modoCreativo !== true) return;
        try {
            if (window._creativoPveActivo !== true && (window.monstruoActual || window.enRondaPvE === true)) {
                window.monstruoActual = null;
                window.enRondaPvE = false;
                if (Array.isArray(window.enemyBoard)) window.enemyBoard.fill(null);
                if (typeof renderizar === 'function') renderizar();
                if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
            }
            const t = window.getComputedStyle(document.body).getPropertyValue('--terreno-actual') || '';
            // El terreno del rival elegido en el selector (y el de la vista
            // previa PvE) son fondos válidos del modo creativo: no se revierten.
            const rivalElegidoCreativo = !!(window._rivalForzado && (window.RIVALES_INFO || []).some(function (r) { return r && r.nombre === window._rivalForzado; }));
            if (window._creativoPveActivo !== true && !rivalElegidoCreativo && t.indexOf('terreno-creativo') === -1 && typeof window.aplicarTerrenoActual === 'function') {
                window.aplicarTerrenoActual(window.rivalActual);
            }
            if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
        } catch (e) { }
    }, 800);
})();