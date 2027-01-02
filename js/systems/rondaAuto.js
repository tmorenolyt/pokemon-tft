// ============================================================
// RONDA AUTOMATICA (estilo TFT)
// Preparacion 29 s -> combate 44 s -> tienda -> preparacion 29 s...
// No hace falta pulsar COMBATIR: al llegar a 0 arranca solo.
// El boton sigue funcionando para adelantar el combate.
// ============================================================

const RONDA_AUTO_PREP = 29;
const RONDA_AUTO_COMBATE = 44;
// Solo adelanta el cartel. La compra, el cierre de tienda, la colocación
// automática, el terreno y la pelea siguen dependiendo del final del reloj.
const ANTICIPO_COMBATE_SEG = 2;
let _raAnticipo = null;

let _raTimerPrep = null;   // interval de la cuenta atras de preparacion
let _raPrepFin = 0;        // instante (performance.now) en que acaba
let _raPausado = false;    // cuenta atras congelada (Ajustes abierto)
let _raRestantePausaMs = 0; // ms que quedaban al pausar
let _raLanzandoCombate = false; // evita lanzar dos veces el combate (panel de fase en curso)
let _raPrepTotal = RONDA_AUTO_PREP; // duración total de la preparación actual (s) para la barra del HUD
// 🎁 Cuenta atrás de la recompensa PvE de ronda 1 (tienda de 3 Pokémon):
//    si no es null, la cuenta atrás en curso es la de la recompensa y al
//    llegar a 0 resuelve esta promesa en vez de lanzar el combate.
let _raRecompensaResolver = null;
// Promesa de esa misma cuenta atrás (para esperarla al abrir la tienda).
let _raRecompensaPromesa = null;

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
    // 🖥️ HUD de partida: colores por umbral, pulso crítico y barra de progreso.
    //    Solo pinta el estado real de esta cuenta atrás (no crea otro timer).
    try {
        if (window.HudPartida && typeof window.HudPartida.pintarCuentaAtras === 'function') {
            window.HudPartida.pintarCuentaAtras('prep', restante, _raPrepTotal);
        }
    } catch (e) { }
    // Etiqueta del HUD: durante la preparación cuenta "Preparación"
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

// El título y la ficha tardan 1750 ms en salir. En la variante corta
// ajustamos únicamente sus animaciones, sin acelerar el reloj de juego.
function _raAjustarEntrada(ms) {
    const ritmo = Math.max(1, 2000 / Math.max(1, ms));
    for (const id of ['phase-banner', 'matchup-overlay']) {
        const nodo = document.getElementById(id);
        if (!nodo || typeof nodo.getAnimations !== 'function') continue;
        for (const anim of nodo.getAnimations({ subtree: true })) {
            if (/^(combatIntro|combatTitle|combatSubtitle|combatOwn|combatRival|combatVs|phaseTransitionReduced)/.test(anim.animationName || '')) {
                anim.playbackRate = ritmo;
            }
        }
    }
}

function _raAnticiparPanel(ms) {
    if (_raAnticipo || _raLanzandoCombate || ms <= 0 || ms > ANTICIPO_COMBATE_SEG * 1000) return;
    if (window.modoCreativo || window.modoTutorial || window._modoOnline || window.modoDosJugadores ||
        window._finPartidaMostrada || document.body.classList.contains('modo-espia') ||
        typeof mostrarPanelFaseCombate !== 'function' || typeof window.mostrarTituloFase !== 'function') return;
    const ov = document.getElementById('combatOverlay');
    if (!ov || ov.classList.contains('active') || (!window.rivalActual && !window.enRondaPvE)) return;
    const anticipo = { pendiente: true };
    _raAnticipo = anticipo;
    document.body.classList.add('anticipo-combate');
    try {
        // El HUD monta el cartel en esta misma llamada. No adelantar la
        // revelación del equipo rival ni arrancar aquí la lógica de combate.
        Promise.resolve(mostrarPanelFaseCombate()).then(function () {
            anticipo.pendiente = false;
        }, function () {
            if (_raAnticipo === anticipo) _raCerrarAnticipo();
        });
    } catch (e) {
        _raCerrarAnticipo();
        return;
    }
    try { _raAjustarEntrada(ms); } catch (e) { /* CSS normal si el navegador no permite ajustar el ritmo. */ }
}

function _raCerrarAnticipo() {
    const anticipo = _raAnticipo;
    if (!anticipo) return;
    _raAnticipo = null;
    document.body.classList.remove('anticipo-combate');
    const banner = document.getElementById('phase-banner');
    if (anticipo.pendiente && banner && banner.dataset.tipo === 'combat' &&
        window.TitulosFase && typeof window.TitulosFase.ocultar === 'function') {
        window.TitulosFase.ocultar();
    }
}

function pararPrepAuto() {
    _raCerrarAnticipo();
    // 🎁 Si había una cuenta atrás de recompensa PvE pendiente, se cancela.
    if (_raRecompensaResolver) {
        const resolverRecompensa = _raRecompensaResolver;
        _raRecompensaResolver = null;
        try { resolverRecompensa(false); } catch (e) { }
    }
    _raRecompensaPromesa = null;
    _raPausado = false;
    _raRestantePausaMs = 0;
    _raUltimoSegSonado = -1;
    // 🕒 La fase de preparación termina: el rival y su terreno vuelven a verse.
    window._fasePreparacionActiva = false;
    if (_raTimerPrep) {
        clearInterval(_raTimerPrep);
        _raTimerPrep = null;
    }
    _raPrepFin = 0;
}

function _raArrancarPrep() {
    const tick = function () {
        const ms = _raPrepFin - performance.now();
        const restante = Math.max(0, Math.ceil(ms / 1000));
        _raPintarPrep(restante);
        if (restante > 0) {
            // 🎁 En la recompensa PvE de ronda 1 no se adelanta el cartel de combate.
            if (!_raRecompensaResolver) _raAnticiparPanel(ms);
            return;
        }
        const presentado = !!_raAnticipo;
        if (_raRecompensaResolver) {
            const resolverRecompensa = _raRecompensaResolver;
            _raRecompensaResolver = null;
            pararPrepAuto();
            resolverRecompensa(true);
            return;
        }
        pararPrepAuto();
        lanzarCombateAuto(presentado);
    };
    _raTimerPrep = setInterval(tick, 250);
    tick();
}

// ⏸️ Pausar / reanudar la cuenta atras de preparacion (al abrir Ajustes)
function pausarPrepAuto() {
    if (!_raTimerPrep || _raPausado) return;
    clearInterval(_raTimerPrep);
    _raTimerPrep = null;
    _raRestantePausaMs = Math.max(0, _raPrepFin - performance.now());
    _raPausado = true;
    // Si Ajustes tapa el cartel, al reanudar se ajusta al tiempo restante.
    _raCerrarAnticipo();
}

function reanudarPrepAuto() {
    if (!_raPausado) return;
    _raPausado = false;
    _raPrepFin = performance.now() + Math.max(0, _raRestantePausaMs);
    _raRestantePausaMs = 0;
    _raArrancarPrep();
}

async function lanzarCombateAuto(panelPresentado = false) {
    if (_raLanzandoCombate) return;
    try {
        if (typeof combatiendo !== 'undefined' && combatiendo) return;
        if (window._celebrandoFinRonda) return;
        if (window._finPartidaMostrada) return;
        const overlay = document.getElementById('combatOverlay');
        // Un cartel de fase (título «enfrentamiento») no bloquea el combate.
        if (overlay && overlay.classList.contains('active') && !overlay.classList.contains('enfrentamiento')) return;

        _raLanzandoCombate = true;
        const generacion = window._generacionTransicionPartida || 0;
        if (_raAnticipo) {
            panelPresentado = true;
            pararPrepAuto();
        }

        // 👀 Si estaba espiando a otro rival, salir del espía ANTES de revelar
        //    equipo/terreno: así lo que se muestra es el rival real de la ronda.
        try {
            if (document.body.classList.contains('modo-espia') && typeof window.cerrarEspia === 'function') window.cerrarEspia();
        } catch (e) { }

        // 🕒 Fin de la fase de preparación → empieza la fase de combate:
        //    se revelan el equipo y el terreno del rival (estaban ocultos
        //    durante la cuenta atrás) y se anuncia «Fase de combate».
        window._fasePreparacionActiva = false;
        try { if (typeof refrescarVisibilidadEquipoRival === 'function') refrescarVisibilidadEquipoRival(); } catch (e) { }
        try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
        try {
            const _h = _raHeaderEl();
            const _v = _raValorEl();
            if (_h) { _h.style.display = 'inline-flex'; _h.classList.remove('overtime'); }
            if (_v) _v.textContent = ((typeof RONDA_AUTO_COMBATE !== 'undefined') ? RONDA_AUTO_COMBATE : 44) + 's';
            if (typeof ponerFaseReloj === 'function') ponerFaseReloj('Combate');
            if (window.HudPartida && typeof window.HudPartida.pintarCuentaAtras === 'function') {
                const _totalCombate = (typeof RONDA_AUTO_COMBATE !== 'undefined') ? RONDA_AUTO_COMBATE : 44;
                window.HudPartida.pintarCuentaAtras('combate', _totalCombate, _totalCombate);
            }
        } catch (e) { }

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

        // Solo queda la presentación normal al adelantar manualmente la
        // pelea o si no se pudo mostrar el panel durante la preparación.
        if (panelPresentado !== true && !window._modoOnline) {
            try {
                if (typeof mostrarPanelFaseCombate === 'function') await mostrarPanelFaseCombate(undefined, 2200);
                else if (typeof mostrarPanelEnfrentamiento === 'function') await mostrarPanelEnfrentamiento(undefined, 2200);
            } catch (e) { }
        }
        if (generacion !== (window._generacionTransicionPartida || 0) || window._finPartidaMostrada) return;
        if (typeof combatir === 'function') await combatir();
    } catch (e) {
        console.warn('rondaAuto: no se pudo lanzar el combate', e);
    } finally {
        _raLanzandoCombate = false;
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
    // 🕒 FASE DE PREPARACIÓN (1J normal): el equipo y el terreno del rival
    //    permanecen ocultos hasta que empieza el combate.
    const _prepNormal1J = (window.modoCreativo !== true && window.modoTutorial !== true
        && window.modoDosJugadores !== true && window._modoOnline !== true);
    if (_prepNormal1J) {
        window._fasePreparacionActiva = true;
        try { if (typeof refrescarVisibilidadEquipoRival === 'function') refrescarVisibilidadEquipoRival(); } catch (e) { }
        try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
    }
    // La ronda 1 (PvE) da 10 s para colocar el Pokemon inicial.
    const esRonda1 = (typeof fase !== 'undefined' && Number(fase) === 1);
    const total = (typeof segundosOverride === 'number' && segundosOverride > 0)
        ? segundosOverride
        : (esRonda1 ? 10 : RONDA_AUTO_PREP);
    _raPrepTotal = total;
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

// ============================================================
// 🎁 RECOMPENSA PvE DE RONDA 1: tienda de 3 Pokémon + cuenta atrás
// ------------------------------------------------------------
// Al eliminar al último monstruo de la ronda 1 la ronda todavía no
// cambia: se abre la tienda de recompensa (3 Pokémon que ya generó
// aplicarRecompensasPvE) y la cuenta atrás sigue hasta 0. Al terminar,
// la ronda pasa a la 2 y su tienda de 4 Pokémon se abre sola.
// Reutiliza la cuenta atrás de preparación (mismos avisos, pausa y HUD).
// ============================================================
function iniciarCuentaAtrasRecompensaPvE(segundos) {
    // Cancelar cualquier cuenta atrás previa antes de empezar.
    if (_raRecompensaResolver) {
        const previa = _raRecompensaResolver;
        _raRecompensaResolver = null;
        pararPrepAuto();
        try { previa(false); } catch (e) { }
    } else {
        pararPrepAuto();
    }
    const total = Math.max(1, Math.ceil(Number(segundos) || 0));
    _raRecompensaPromesa = new Promise(function (resolve) {
        _raRecompensaResolver = resolve;
        _raPrepTotal = total;
        _raPrepFin = performance.now() + total * 1000;
        _raPausado = false;
        _raRestantePausaMs = 0;
        _raUltimoSegSonado = -1;
        window._raFinSonado = false;
        // ⏸️ Si Ajustes está abierto con pausa activa, empieza congelada.
        if (window._pausaJuego && window._pausaJuego.activa) {
            _raPausado = true;
            _raRestantePausaMs = total * 1000;
            _raPintarPrep(total);
        } else {
            _raArrancarPrep();
        }
    });
    return _raRecompensaPromesa;
}

function cancelarCuentaAtrasRecompensaPvE() {
    if (!_raRecompensaResolver) return;
    const resolver = _raRecompensaResolver;
    _raRecompensaResolver = null;
    pararPrepAuto();
    try { resolver(false); } catch (e) { }
}

// ⏱️ Segundos que le quedan a la cuenta atrás de la recompensa (0 si no hay).
function restanteCuentaAtrasRecompensaPvE() {
    if (!_raRecompensaResolver) return 0;
    if (_raPausado) return Math.max(0, Math.ceil(_raRestantePausaMs / 1000));
    return Math.max(0, Math.ceil((_raPrepFin - performance.now()) / 1000));
}

// ⏱️ Garantiza que la tienda de recompensa tenga al menos `segundosMin` desde
//    que se abre: la cuenta atrás arrancó al caer el último monstruo y parte
//    de su tiempo se consume en el panel de resultado y la celebración.
function asegurarMinimoRecompensaPvE(segundosMin) {
    if (!_raRecompensaResolver) return;
    const minimoMs = Math.max(1, Number(segundosMin) || 0) * 1000;
    const ahora = performance.now();
    if (_raPausado) {
        if (_raRestantePausaMs >= minimoMs) return;
        _raRestantePausaMs = minimoMs;
    } else {
        if ((_raPrepFin - ahora) >= minimoMs) return;
        _raPrepFin = ahora + minimoMs;
    }
    _raPrepTotal = Math.max(_raPrepTotal, Math.ceil(minimoMs / 1000));
    _raUltimoSegSonado = -1;
    window._raFinSonado = false;
    _raPintarPrep(Math.ceil(minimoMs / 1000));
}

// Abre la tienda de recompensa PvE y espera a que termine la cuenta atrás de
// la ronda (que ya suele estar corriendo desde que cayó el último monstruo).
//   · Ronda 1  → tienda de 3 Pokémon (`mostrarObjetos: false`).
//   · Rondas PvE 6, 12, 18... → tienda de OBJETOS (`mostrarObjetos: true`),
//     que son los de la ronda siguiente (7, 13, 19), ronda de objetos.
// Devuelve true si la cuenta atrás terminó de forma natural.
async function presentarRecompensaPvE(segundosRestantes, opciones) {
    const mostrarObjetos = !!(opciones && opciones.mostrarObjetos === true);
    const esRondaInicial = (typeof fase !== 'undefined' && Number(fase) <= 1);
    // 🎁 `_recompensaPvE` vale para cualquier ronda PvE; `_recompensaPvERonda1`
    //    solo para la ronda 1 (tienda de 3 Pokémon y excepción al bloqueo de
    //    la tienda de la ronda 1).
    window._recompensaPvE = true;
    window._recompensaPvERonda1 = esRondaInicial;
    // Cuenta atrás: si ya está corriendo (iniciada al terminar el combate) se
    // reutiliza; si no, se inicia aquí.
    let promesa = _raRecompensaPromesa;
    if (!_raRecompensaResolver || !promesa) {
        promesa = iniciarCuentaAtrasRecompensaPvE(segundosRestantes);
    }
    // El tablero vuelve a su estado de preparación (sin las cartas del monstruo).
    try {
        if (typeof restaurarPosicionesOriginales === 'function') restaurarPosicionesOriginales();
        else if (typeof renderizar === 'function') renderizar();
    } catch (e) { }
    if (mostrarObjetos) {
        // 🎁 Los objetos de la recompensa son los de la ronda siguiente
        //    (7, 13, 19): se generan una sola vez y se marcan como de esa
        //    ronda para que al cambiar de ronda no salgan otros distintos.
        try {
            if (typeof generarObjetosTienda === 'function' && typeof objetoCompradoEstaRonda !== 'undefined'
                && objetoCompradoEstaRonda !== true) {
                objetosEnTienda = generarObjetosTienda();
                window._rondaObjetosGenerada = Number(ronda) + 1;
            }
        } catch (e) { }
    } else {
        try {
            if (typeof tienda !== 'undefined' && (!Array.isArray(tienda) || !tienda.length) && typeof generarTienda === 'function') generarTienda();
        } catch (e) { }
    }
    try { if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda(); } catch (e) { }
    try { if (typeof abrirTienda === 'function') await abrirTienda(mostrarObjetos); } catch (e) { }
    // ⏱️ Mínimo de 10 s de tienda desde que se abre.
    try { asegurarMinimoRecompensaPvE(10); } catch (e) { }
    console.log(`⏱️ [Recompensa PvE] Tienda abierta (${mostrarObjetos ? 'objetos' : 'pokémon'}) · cuenta atrás restante: ${restanteCuentaAtrasRecompensaPvE()}s`);
    const completada = await promesa;
    // 🎁 Si ya eligió su objeto durante la recompensa, la ronda siguiente
    //    (7, 13, 19...) conserva la compra y no ofrece otro objeto.
    if (mostrarObjetos && typeof objetoCompradoEstaRonda !== 'undefined' && objetoCompradoEstaRonda === true) {
        window._objetoCompradoEnRecompensaPvE = true;
    }
    window._recompensaPvE = false;
    window._recompensaPvERonda1 = false;
    try {
        if (completada && typeof tiendaAbierta !== 'undefined' && tiendaAbierta && typeof cerrarTienda === 'function') cerrarTienda();
    } catch (e) { }
    try { if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda(); } catch (e) { }
    return completada;
}

// Nombre antiguo (ronda 1): se mantiene por compatibilidad.
async function presentarRecompensaPvERonda1(segundosRestantes) {
    return presentarRecompensaPvE(segundosRestantes, { mostrarObjetos: false });
}
window.iniciarCuentaAtrasRecompensaPvE = iniciarCuentaAtrasRecompensaPvE;
window.cancelarCuentaAtrasRecompensaPvE = cancelarCuentaAtrasRecompensaPvE;
window.presentarRecompensaPvE = presentarRecompensaPvE;
window.presentarRecompensaPvERonda1 = presentarRecompensaPvERonda1;
window.restanteCuentaAtrasRecompensaPvE = restanteCuentaAtrasRecompensaPvE;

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
            // El terreno elegido a mano en el laboratorio también es válido.
            if (window._creativoPveActivo !== true && !rivalElegidoCreativo && !window._terrenoForzadoCreativo && t.indexOf('terreno-creativo') === -1 && typeof window.aplicarTerrenoActual === 'function') {
                window.aplicarTerrenoActual(window.rivalActual);
            }
            if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
        } catch (e) { }
    }, 800);
})();