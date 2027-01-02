// ============================================================
// COMBATE · COMBATIR
// Extraído de js/systems/combate.js (sin cambios de lógica).
// ============================================================

// ============================================================
// 🌊 SINERGIA AGUA · OLA GIGANTE
// Nivel 5: cada 10 s una ola golpea a todos los enemigos.
// Nivel 6: hace más daño y limpia los estados negativos de los aliados.
// ============================================================
function _limpiarEstadosNegativosOla(u) {
    if (!u || u.hp <= 0 || u.muerto) return;
    try {
        u.poisonStacks = [];
        if (!u.burnUnremovable) {
            u.burnDamage = 0;
            u._quemado = false;
            u.healingReduction = 0;
        }
        u.frozen = false;
        u.frozenTimer = 0;
        u.frozenRealInicio = null;
        u._shockParalysis = false;
        u._silenciadoHasta = 0;
        u.shockStacks = 0;
        u.frostStacks = 0;
        u.frostVisualStacks = 0;
        u.frostTotalStacks = 0;
        u.frostStackBonus = 0;
        u.frostAttackReduction = 0;
        if (u._frostDebuffTimer) { clearTimeout(u._frostDebuffTimer); u._frostDebuffTimer = null; }
        u.debilidadStacks = 0;
        u.debilidadTimer = 0;
        u._knockbackUntil = 0;
        if (typeof window.movLimpiarSlows === 'function') window.movLimpiarSlows(u);
        else if (u._slowBase !== undefined) {
            u._slowsActivos = 0;
            u.bonusAttackSpeed = u._slowBase;
            delete u._slowBase;
        }
        if (typeof u.actualizarStats === 'function') u.actualizarStats();
        window.EstadosNombreCombate?.limpiarUnidad(u);
    } catch (e) { }
}

function _lanzarOlaGigante(lado, nivel, aliados, enemigos) {
    const boost = (Number(nivel) || 5) >= 6;
    const pct = boost ? 0.10 : 0.06;
    const etiqueta = lado === 'player' ? 'tu equipo' : 'el rival';
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage('🌊 ¡OLA GIGANTE de ' + etiqueta + ' arrasa el campo!', 'battle');
    }
    try { if (typeof mostrarOlaGigante === 'function') mostrarOlaGigante(lado,nivel,aliados,enemigos); } catch (e) { }
    for (const objetivo of (enemigos || [])) {
        if (!objetivo || objetivo.hp <= 0 || objetivo.muerto) continue;
        const damage = Math.max(1, Math.floor(objetivo.maxHp * pct));
        objetivo.hp = Math.max(0, objetivo.hp - damage);
        objetivo.damageTaken = (objetivo.damageTaken || 0) + damage;
        try { actualizarCopiaEstadisticas(objetivo, 'damageTaken', damage); } catch (e) { }
        // La ola arrastra: ralentiza un momento a los alcanzados
        try { if (typeof movAplicarSlow === 'function') movAplicarSlow(objetivo, 0.25, 1.5, '(Ola Gigante)'); } catch (e) { }
        try {
            const pos = obtenerPosicionUnidadActual(objetivo);
            if (typeof mostrarImpactoAgua === 'function') mostrarImpactoAgua(pos.x, pos.y);
            else mostrarEfectoImpacto(pos.x, pos.y, false, true);
            mostrarNumeroDaño(pos.x, pos.y, damage, false, false, true, 'Agua', 'especial');
            if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, objetivo.hp, objetivo.maxHp, damage, objetivo);
        } catch (e) { }
    }
    if (boost) {
        for (const aliado of (aliados || [])) {
            if (!aliado || aliado.hp <= 0 || aliado.muerto) continue;
            _limpiarEstadosNegativosOla(aliado);
        }
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage('✨ La Ola Gigante limpia los efectos negativos de ' + etiqueta + '.', 'battle');
        }
    }
}

// ============================================================
// ☄️ SINERGIA EEVEE · LLUVIA DE METEOROS (nivel 6)
// Al usar un movimiento, golpea a hasta 3 enemigos aleatorios.
// ============================================================
function _lanzarLluviaMeteoros(lado, enemigos) {
    const vivos = (enemigos || []).filter(u => u && u.hp > 0 && !u.muerto);
    if (!vivos.length) return;
    // La lluvia golpea a hasta 3 enemigos aleatorios
    const cuantos = Math.min(3, vivos.length);
    const elegidos = vivos.slice().sort(() => Math.random() - 0.5).slice(0, cuantos);
    const etiqueta = lado === 'player' ? 'tu equipo' : 'el rival';
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage('☄️ ¡LLUVIA DE METEOROS de ' + etiqueta + ' golpea a ' + elegidos.length + ' enemigo(s)!', 'battle');
    }
    try { if (typeof mostrarLluviaMeteoros === 'function') mostrarLluviaMeteoros(); } catch (e) { }
    for (const objetivo of elegidos) {
        const damage = Math.max(1, Math.floor(objetivo.maxHp * 0.08));
        objetivo.hp = Math.max(0, objetivo.hp - damage);
        objetivo.damageTaken = (objetivo.damageTaken || 0) + damage;
        try { actualizarCopiaEstadisticas(objetivo, 'damageTaken', damage); } catch (e) { }
        try {
            const pos = obtenerPosicionUnidadActual(objetivo);
            if (typeof mostrarImpactoMeteoro === 'function') mostrarImpactoMeteoro(pos.x, pos.y);
            else mostrarEfectoImpacto(pos.x, pos.y, true, true);
            mostrarNumeroDaño(pos.x, pos.y, damage, false, false, true, 'Fuego', 'especial');
            if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, objetivo.hp, objetivo.maxHp, damage, objetivo);
        } catch (e) { }
    }
}

// 🌪️ Remolino (Volador 4): golpea a un rival, le hace daño y le baja
// un 40% la Vel. de Ataque durante 3 s.
function _golpeRemolinoVolador(objetivo, ladoAtacante) {
    if (!objetivo || objetivo.hp <= 0 || objetivo.muerto) return;
    const damage = Math.floor(objetivo.maxHp * 0.10);
    objetivo.hp = Math.max(0, objetivo.hp - damage);
    objetivo.damageTaken += damage;
    if (typeof actualizarCopiaEstadisticas === 'function') {
        actualizarCopiaEstadisticas(objetivo, 'damageTaken', damage);
    }
    objetivo.bonusAttackSpeed *= 0.60;
    window.EstadosNombreCombate?.registrar(objetivo,'ralentizado',3000);
    objetivo.actualizarStats();
    (window.CreativeMovLab?.timeout || setTimeout)(() => {
        if (!objetivo) return;
        objetivo.bonusAttackSpeed /= 0.60;
        objetivo.actualizarStats();
    }, 3000);

    const pos = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(objetivo) : null;
    if (pos) {
        if (typeof mostrarEfectoImpacto === 'function') mostrarEfectoImpacto(pos.x, pos.y, false, true);
        if (typeof mostrarNumeroDaño === 'function') mostrarNumeroDaño(pos.x, pos.y, damage, false);
        if (pos.elemento && typeof mostrarRemolinoVolador === 'function') mostrarRemolinoVolador(pos.elemento);
    }
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(`🌪️ Remolino golpea a ${objetivo.pokemon.nombre} (-${damage} y -40% Vel. 3s)`, 'battle');
    }
    if (objetivo.hp <= 0) {
        objetivo.muerto = true;
        if (pos && pos.elemento && typeof ocultarUnidadMuerta === 'function') ocultarUnidadMuerta(pos.elemento);
    }
}

// 🎉 Celebración visual de los Pokémon supervivientes del ganador.
//    Solo presentación: no toca vida, posiciones, estado ni reglas del combate.
//    Recibe los datos reales del resultado (unidades vivas al terminar) y
//    devuelve la duración real usada (0 si no se celebró: empate, sin
//    supervivientes, movimiento reducido, sin módulo, etc.).
//
//    ¿Qué carta del DOM corresponde a cada superviviente?
//    Durante el combate, `renderizarCombate()` reconstruye ambos tableros en
//    FORMACIÓN DE COMBATE: las casillas ya no son el índice original de
//    `tablero` / `enemyBoard`. Cada casilla con unidad guarda:
//      · `data-orig-tipo` + `data-orig-indice` → índice real en tablero/enemyBoard
//      · `data-sprite-uid` → `_spriteUid` de la unidad (el clon lo hereda)
//    Por eso la carta se busca por identidad real de la unidad, nunca por
//    nombre, color, equipo visual ni posición actual:
//      1) casilla con `data-orig-tipo` + `data-orig-indice` (en cualquiera de
//         los dos tableros: una unidad puede cruzar a la mitad contraria);
//      2) casilla con el mismo `_spriteUid` (cubre duplicados de la misma
//         especie: cada unidad tiene un `_spriteUid` único);
//      3) solo si el tablero NO está en formación de combate (ninguna casilla
//         con `data-orig-*`), la casilla de su índice original.
function _combatirCartaGanador(u, datos) {
    if (!u || !datos) return null;
    const jugadores = datos.jugadores || [];
    const rivales = datos.rivales || [];
    const posJ = jugadores.indexOf(u);
    const esJugador = posJ !== -1;
    const lista = esJugador ? jugadores : rivales;
    const indices = esJugador ? (datos.jugadoresIndices || []) : (datos.rivalesIndices || []);
    const pos = esJugador ? posJ : lista.indexOf(u);
    if (pos < 0) return null;
    const indiceOriginal = indices[pos];
    const tipo = esJugador ? 'tablero' : 'enemigo';
    const gridPropio = document.getElementById(esJugador ? 'playerBoard' : 'enemigoBoard');
    const grids = [];
    const gp = document.getElementById('playerBoard');
    const ge = document.getElementById('enemigoBoard');
    if (gp) grids.push(gp);
    if (ge && ge !== gp) grids.push(ge);
    const viva = function (c) {
        return !!(c && c.isConnected && c.classList && c.classList.contains('has-unit') && !c.classList.contains('muerto'));
    };

    // 1) Formación de combate: la casilla recuerda su unidad original.
    if (typeof indiceOriginal === 'number' && indiceOriginal >= 0) {
        for (let i = 0; i < grids.length; i++) {
            const c = grids[i].querySelector(':scope > .board-cell[data-orig-tipo="' + tipo + '"][data-orig-indice="' + indiceOriginal + '"]');
            if (viva(c)) return c;
        }
    }

    // 2) Identidad visual única: el clon y su original comparten `_spriteUid`.
    if (u._spriteUid !== undefined && u._spriteUid !== null) {
        const uid = String(u._spriteUid);
        for (let i = 0; i < grids.length; i++) {
            const celdas = grids[i].querySelectorAll(':scope > .board-cell.has-unit');
            for (let k = 0; k < celdas.length; k++) {
                const c = celdas[k];
                const key = c.dataset ? c.dataset.spriteUid : '';
                if (key && key.split(':')[0] === uid && viva(c)) return c;
            }
        }
    }

    // 3) Formación original (aún no se repintó en combate): índice del tablero.
    if (gridPropio && typeof indiceOriginal === 'number' && indiceOriginal >= 0) {
        if (!gridPropio.querySelector(':scope > .board-cell[data-orig-tipo]')) {
            const celdas = gridPropio.querySelectorAll(':scope > .board-cell');
            const c = celdas[indiceOriginal];
            if (viva(c)) return c;
        }
    }
    return null;
}

// 🎵 La celebración de fin de combate dura lo mismo que la música de
//    resultado (victoria/derrota): la música arranca con el foco de luz y la
//    celebración se apaga con su fade-out. La duración vive en audio.js
//    (7,5 s sonando + 1,2 s de fade = 8,7 s); 8700 ms solo como respaldo.
function _combatirDuracionMusicaResultado() {
    try {
        if (typeof MUSICA_RESULTADO_DURACION_MS === 'number' && MUSICA_RESULTADO_DURACION_MS > 0) {
            return Math.round(MUSICA_RESULTADO_DURACION_MS);
        }
    } catch (e) { }
    return 8700;
}

async function _combatirCelebrarGanadores(datos, duracionMaxima) {
    const vivosJ = (datos && datos.jugadoresVivosFinal) || [];
    const vivosR = (datos && datos.rivalesVivosFinal) || [];
    const batallaId = datos && datos.batallaId;
    const ronda = datos && datos.fase;
    // Diagnóstico obligatorio por ronda: siempre queda registrado, se celebre o no.
    console.log('[CELEBRACIÓN] Ronda terminada', {
        batalla: batallaId || null,
        ronda: ronda,
        resultado: (datos && datos.victoria) ? 'victoria' : 'derrota',
        supervivientesJugador: vivosJ.length,
        supervivientesRival: vivosR.length
    });
    try {
        const C = window.CelebracionCombate;
        if (!datos || !C || typeof C.reproducir !== 'function') {
            console.warn('[CELEBRACIÓN] Omitida: módulo CelebracionCombate no disponible');
            return 0;
        }
        // Empate (mismos supervivientes en ambos equipos, o ninguno):
        // sin celebración de victoria.
        if (vivosJ.length === vivosR.length) {
            console.log('[CELEBRACIÓN] Equipo ganador', { batalla: batallaId || null, equipo: 'empate' });
            console.warn('[CELEBRACIÓN] Omitida: empate (' + vivosJ.length + ' vs ' + vivosR.length + ' supervivientes)');
            return 0;
        }
        const ganaJugador = !!datos.victoria;
        const unidades = ganaJugador ? vivosJ : vivosR;
        console.log('[CELEBRACIÓN] Equipo ganador', { batalla: batallaId || null, equipo: ganaJugador ? 'jugador' : 'rival' });
        if (!unidades.length) {
            console.warn('[CELEBRACIÓN] Omitida: el equipo ganador no tiene supervivientes');
            return 0;
        }
        // Relaciona cada unidad real del combate con su carta del tablero.
        const resolver = function (u) { return _combatirCartaGanador(u, datos); };
        const res = await C.reproducir(unidades, resolver, {
            duracionMaxima: duracionMaxima,
            batallaId: batallaId,
            ronda: ronda,
            ganador: ganaJugador ? 'jugador' : 'rival'
        });
        return (res && res.estado === 'completed' && res.duracion > 0) ? res.duracion : 0;
    } catch (e) {
        console.error('[CELEBRACIÓN] ERROR REAL', e);
        return 0;
    }
}

async function combatir(opciones = {}) {
    const lab = window.CreativeMovLab;
    const sesionLab = opciones?.laboratorio;
    const _esLab = !!lab?.valida(sesionLab);
    if (sesionLab && !_esLab) return;
    let timerLab = null;
    // Comprobar el bloqueo ANTES de cancelar efectos o comprar unidades.
    // Una pulsación de C durante el resultado no debe cortar la celebración.
    const _esReplayEspectador = window._modoSpectadorCombate === true;
    if (combatiendo || window._finRondaEnCurso || window._celebrandoFinRonda
        || window._bannerFinPartidaEnCurso || (!_esReplayEspectador && window._torneoTerminado)) return;
    const generacionAlSolicitar = window._generacionTransicionPartida || 0;
    const _cancelarReplay = () => _esReplayEspectador && window._cancelarEspectadorCombate;
    // 🎉 Si quedara alguna celebración visual de un combate anterior, se corta
    //    (empieza un combate nuevo de verdad).
    try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('inicio de nuevo combate'); } catch (e) { }
    // 🎬 Si el combate real arranca con la presentación de inicio (COMBATE)
    //    todavía en pantalla, se cancela por completo: cartel fuera y cartas
    //    visibles antes de empezar la pelea.
    try {
        if (typeof _hudIntroCombatActiva === 'function' && _hudIntroCombatActiva()) {
            if (window.TitulosFase && typeof window.TitulosFase.ocultar === 'function') window.TitulosFase.ocultar();
        }
        if (typeof _hudIntroCombatTerminar === 'function') _hudIntroCombatTerminar();
    } catch (e) { }
    // 🔒 Si estabas espiando a otro rival, se sale del espía ANTES de
    // empezar: el combate (y el tablero enemigo) deben ser los del rival
    // que te toca de verdad, no los del rival que estabas espiando.
    // (Va el primero: aunque el combate se cancele, dejas de ver al espiado.)
    try {
        if (document.body.classList.contains('modo-espia') && typeof window.cerrarEspia === 'function') {
            window.cerrarEspia();
        }
    } catch (eEspiaCombate) { }

    // 🛒 Primera tienda de Pokémon (ronda 2): si el jugador no ha comprado
    // ninguno de los 3 ofrecidos, se compra uno al azar antes de combatir.
    if (!_esLab && !_esReplayEspectador && typeof _autoComprarPokemonRonda2SiToca === 'function') {
        try { await _autoComprarPokemonRonda2SiToca(); } catch (e) { }
    }
    if ((window._generacionTransicionPartida || 0) !== generacionAlSolicitar || (!_esLab && !puedeCombatir())) return;

    // 🏠 El primer combate de la partida se juega en casa (tu fondo). A
    //    partir de ahí cada combate usa el fondo del rival al que te enfrentas.
    if (!_esLab) window._yaJugueEnCasa = true;
    // 🕒 Ronda automática: al empezar el combate se detiene la cuenta atrás
    //    de preparación (29 s).
    //    Si el combate se lanza antes de que acabe la preparación (botón
    //    COMBATIR), se revelan el equipo y el terreno del rival ahora mismo.
    const _veniaDePrep = (window._fasePreparacionActiva === true);
    if (typeof pararPrepAuto === 'function') { try { pararPrepAuto(); } catch (e) { } }
    if (_veniaDePrep) {
        try { if (typeof refrescarVisibilidadEquipoRival === 'function') refrescarVisibilidadEquipoRival(); } catch (e) { }
        try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
    }
    let combateFinalizado = false;
    // 🆔 Identificador único de ESTE combate (ronda actual + secuencia),
    //    capturado ANTES de `fase++`. Solo se usa para deduplicar la
    //    celebración (un resultado duplicado no la repite); no toca la
    //    lógica ni el reloj del combate.
    window._combateSeq = (window._combateSeq || 0) + 1;
    const _generacionPartida = window._generacionTransicionPartida || 0;
    const _partidaVigente = () => (window._generacionTransicionPartida || 0) === _generacionPartida;
    window._resultadoMusicalCombate = null;
    const _batallaId = 'r' + ((typeof fase === 'number') ? fase : '?') + '-c' + window._combateSeq;

    // 🧪 SANDBOX: en modo creativo el combate no debe avanzar ronda,
    // ni tocar oro/HP/torneo. Guardamos el estado para restaurarlo.
    // (La racha NO se guarda: en creativo sí se acumula entre combates,
    //  como si fueran rondas ficticias, para poder probar las rachas.)
    const _esSandbox = window.modoCreativo === true;
    // 🎓 Tutorial: combate sin límite de tiempo y sin derrota.
    const _esTutorial = (window.modoTutorial === true);
    const _sandboxEstado = _esSandbox ? {
        vidaJugador, enemyHealth, oro, victorias, experiencia,
        nivelJugador, fase, ronda, enemyLevel, enemyGold,
        enemyWinStreak, enemyLossStreak
    } : null;
    window.statsCombateEnVivo = { activo: true, jugadores: [], rivales: [] };

    // 👥 Recordar qué jugador (1 o 2) es el lado "jugador" en ESTE combate,
    // para que el panel de datos muestre J1 a la izquierda / J2 a la derecha
    // aunque luego `prepararTurnoDespuesDeCombate` haga el swap de estado.
    window._ultimoCombateJugadorEsJ2 = (window.modoDosJugadores === true && window.primerTurnoJugador === 2);

    try {
        bloquearEstadoCombate();
        // Cerrar la sinergia que estuviera abierta (detalle) al combatir.
        if (typeof window.cerrarDetalleSinergias === 'function') window.cerrarDetalleSinergias();
        if (typeof resetCambioMovimientoRonda === 'function') resetCambioMovimientoRonda();

        // 📖 Pokédex: registrar los Pokémon del jugador como comprados y los
        // del rival como vistos (sin datos). Se agrupa por familia base.
        if (!_esLab && typeof Pokedex !== 'undefined') {
            try {
                Pokedex.sincronizarEquipoJugador();
                Pokedex.registrarEquipoVisto([...(enemyBoard || []), ...(enemyBanquillo || [])]);
            } catch (e) { }
        }

        const btnPost = document.getElementById('btnPostCombate');
        if (btnPost) btnPost.style.display = 'inline-flex';

        if (seleccionado) {
            seleccionado = null;
            const btnVenderOld = document.getElementById('btnVender');
            if (btnVenderOld) btnVenderOld.style.display = 'none';
            document.querySelectorAll('.board-cell.selected, .bank-cell.selected').forEach(c => c.classList.remove('selected'));
            document.querySelectorAll('.board-cell.drag-over, .bank-cell.drag-over').forEach(c => c.classList.remove('drag-over'));
        }
        if (objetoSeleccionado) objetoSeleccionado = null;

        let equipo = tablero.filter(u => u !== null && !u.esArticuno);
        if (equipo.length === 0) {
            addConsoleMessage("❌ No tienes Pokémon en el tablero! Compra uno primero.", 'error');
            liberarEstadoCombate();
            return;
        }
        // 🆕 Solo es victoria total si de verdad no queda ningún rival vivo.
        //    Antes, si el rival anterior se quedó a 0 HP y la ronda siguiente
        //    era PvE, el combate arrancaba con enemyHealth = 0 y lanzaba
        //    "¡VICTORIA TOTAL!" con rivales todavía vivos (y el resumen
        //    guardaba un 1º que no tocaba).
        if (!_esLab && enemyHealth <= 0) {
            const _quedanRivales = Array.isArray(window.torneoRivales)
                && window.torneoRivales.some(r => r && !r.eliminado);
            if (!_quedanRivales) { mostrarVictoriaJuego(); liberarEstadoCombate(); return; }
        }
        if (!_esLab && vidaJugador <= 0) { gameOver(); liberarEstadoCombate(); return; }

        if (!_esLab) {
        iniciarAudio();
        addConsoleMessage("⚔️ ¡COMBATE INICIADO!", 'battle');
                if (typeof pausarMusicaPreparacion === 'function') {
            pausarMusicaPreparacion();
        } else if (typeof pausarFondoPreparacion === 'function') {
            // audioGestor.js ya no se usa (está comentado en index.html).
            pausarFondoPreparacion();
        }
        if (typeof reproducirMusicaCombate === 'function') {
            reproducirMusicaCombate();
        } else if (typeof playUISound === 'function') {
            playUISound('combate.mp3', 0.15);
        }

        }
                aplicarSinergias();
        aplicarSinergiasEnemigo();

        // 🆕 FIX: Sincronizar Aura de Miedo al inicio del combate
        try {
            const sinergiasActuales = getSinergiasActivas();
            const nivelSiniestroJugador = (sinergiasActuales.types && sinergiasActuales.types["Siniestro"])
                ? sinergiasActuales.types["Siniestro"].nivel : 0;
            
            // Flags para saber si cada lado tiene Aura de Miedo activa
            // (los stacks suben con CUALQUIER enemigo eliminado del equipo).
            window._auraMiedoActivaJugador = (nivelSiniestroJugador >= 2);

            if (nivelSiniestroJugador < 2) {
                // El jugador NO tiene Siniestro activo → resetear SOLO sus stacks.
                fearAuraStacks = 0;
                window.fearAuraStacks = 0;
            } else {
                // Siniestro activo → mantener los stacks existentes
                window.fearAuraStacks = fearAuraStacks;
            }

            // Sincronizar contador del enemigo
            const sinergiasEnemigo = (typeof getSinergiasActivasEnemigo === 'function')
                ? getSinergiasActivasEnemigo() : { types: {} };
            const nivelSiniestroEnemigo = (sinergiasEnemigo.types && sinergiasEnemigo.types["Siniestro"])
                ? sinergiasEnemigo.types["Siniestro"].nivel : 0;
            
            window._auraMiedoActivaEnemigo = (nivelSiniestroEnemigo >= 2);
            if (nivelSiniestroEnemigo < 2) {
                window.enemyFearAuraStacks = 0;
            }
        } catch (e) {
            console.warn('⚠️ Error sincronizando Aura de Miedo al inicio:', e);
        }

        if (typeof actualizarBordeLlamasCombate === 'function') actualizarBordeLlamasCombate();

        // Resetear estado de unidades enemigas
        for (let i = 0; i < enemyBoard.length; i++) {
            const u = enemyBoard[i];
            if (u) {
                u.damageDealt = 0; u.damageTaken = 0; u.healingDone = 0; u.damageBlocked = 0; u.maxHitDealt = 0; u.maxHitTaken = 0;
                u.equipo = 'enemy'; u.muerto = false;
                if (typeof u.hp !== 'number' || isNaN(u.hp) || u.hp <= 0) u.hp = u.maxHp || 1;
                u.metronomoBonus = 1; u.energiaLista = false;
                const coords = coordsDesdeIndice(i, 'enemy');
                u._indiceActual = i; u._indiceTablero = 'enemy';
                u._filaGlobal = coords._filaGlobal; u._colGlobal = coords._colGlobal;
                u.enlaceDolor = null; u.taunt = null; u.inmuneObjetivo = false;
                u.esquirlasHielo = 0; u._golpeDoble = false; u.dañoPorcentajeMaxHPObjetivo = 0;
                u.bolasLlamaEmbrujada = 0;
                u._teletransporteAtkBonus = 1; u._teletransporteSpAtkBonus = 1;
                u._teletransporteVelBonus = 1; u._teletransporteDefBonus = 0; u._teletransporteSpDefBonus = 0;
                u.spriteIdAlternativo = null; u.poisonStacks = []; u.ghostState = false; u.ghostActivo = false; u.ghostTimer = 0; u.ghostPermanentTimer = 0; u.burnDamage = 0; u.burnUnremovable = false; u._quemado = false; u.healingReduction = 0;
                u.escudoTimer = 0; u.escudoActivo = false; u.escudoActual = 0;
                u._regenAccumulator = 0; u.regenTimer = 0;
                u._deathLogged = false; u._reviviendo = false; u._regenLogged = false;
                u.ultiCarga = 0; u.ultiLista = false; u._ultiAvisada = false;
                u._ultiCargadaAntesDelAtaque = false; u._cooldownAtaque = 0; u._ultiDeInicioLanzada = false;
                u._controlSlows = []; u._slowsActivos = 0; delete u._slowBase; u._descansoHasta = 0;
                if (u._hojaAfiladaIntervalId) { clearInterval(u._hojaAfiladaIntervalId); u._hojaAfiladaIntervalId = null; }
                u._hojaAfiladaActiva = false; u._hojaAfiladaFin = 0;
            }
        }
        for (let i = 0; i < tablero.length; i++) {
            if (tablero[i] && !tablero[i].esArticuno) {
                tablero[i]._ultiDeInicioLanzada = false;
                if (tablero[i]._hojaAfiladaIntervalId) { clearInterval(tablero[i]._hojaAfiladaIntervalId); tablero[i]._hojaAfiladaIntervalId = null; }
                tablero[i]._hojaAfiladaActiva = false; tablero[i]._hojaAfiladaFin = 0;
            }
        }
        for (let i = 0; i < enemyBoard.length; i++) {
            if (enemyBoard[i]) {
                enemyBoard[i]._ultiDeInicioLanzada = false;
                if (enemyBoard[i]._hojaAfiladaIntervalId) { clearInterval(enemyBoard[i]._hojaAfiladaIntervalId); enemyBoard[i]._hojaAfiladaIntervalId = null; }
                enemyBoard[i]._hojaAfiladaActiva = false; enemyBoard[i]._hojaAfiladaFin = 0;
            }
        }

        const _dispararUltisDeInicio = (unidad, aliados, enemigos) => {
            if (!unidad || !unidad.tieneDiscoUlti || window.movEstadoBloqueo?.(unidad,true)) return;
            const ultiData = window.ULTIS_POKEMON && window.ULTIS_POKEMON[unidad.pokemon.nombre];
            if (!ultiData || !ultiData.esDeInicio) return;
            const nombreSlug = ultiData.id || ultiData.nombre
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().replace(/\s+/g, '-');
                        const ultiFunc = window.ULTIS_REGISTRO && window.ULTIS_REGISTRO[nombreSlug];
            if (ultiFunc && typeof ultiFunc.ejecutar === 'function') {
                if (typeof aplicarFactorUlti === 'function') aplicarFactorUlti(unidad, nombreSlug, unidad.nivel);
                try {
                    // 🆕 GRITO DEL POKÉMON ANTES DE LA ULTI DE INICIO
                    const spriteIdGritoInicio = unidad.spriteIdAlternativo || unidad.pokemon.spriteId || unidad.pokemon.id;
                    if (typeof playPokemonCry === 'function' && spriteIdGritoInicio) {
                        try { playPokemonCry(spriteIdGritoInicio); } catch (e) {}
                    }

                    ultiFunc.ejecutar(unidad, null, { enemigos, aliados, esJugador: unidad.equipo === 'player' });
                    unidad._ultiDeInicioLanzada = true;
                    unidad.ultiLista = false;
                    unidad.ultiCarga = 0;
                    if (typeof addConsoleMessage === 'function') addConsoleMessage(`⚡ ${unidad.pokemon.nombre} activa su ULTIMATE de inicio`, 'battle');
                } catch (e) {
                    console.error('❌ Error lanzando ulti de inicio:', e);
                }
            }
        };

        // ==== Snapshots para stats ====
        equipoCompletoJugador = [];
        for (let i = 0; i < tablero.length; i++) {
            if (tablero[i] && !tablero[i].esArticuno) {
                let copia = new Unidad(tablero[i].pokemon, tablero[i].nivel, tablero[i].baseId, tablero[i].costeOriginal);
                copia.hp = tablero[i].hp; copia.maxHp = tablero[i].maxHp;
                copia.ataque = tablero[i].ataque; copia.ataqueEspecial = tablero[i].ataqueEspecial;
                copia.defensa = tablero[i].defensa; copia.defensaEspecial = tablero[i].defensaEspecial;
                copia.velocidadAtaque = tablero[i].velocidadAtaque;
                copia.energy = tablero[i].energy || 0; copia.energyGauge = tablero[i].energyGauge || 70;
                copia.damageDealt = 0; copia.damageTaken = 0; copia.healingDone = 0; copia.damageBlocked = 0; copia.maxHitDealt = 0; copia.maxHitTaken = 0;
                copia.objetos = tablero[i].objetos ? [...tablero[i].objetos] : [];
                copia.equipo = 'player'; copia.muerto = false; copia.metronomoBonus = 1; copia.energiaLista = false;
                copia.actualizarStats();
                copia.esZacian = tablero[i].esZacian || false;
                copia._indiceActual = i;
                equipoCompletoJugador.push(copia);
            }
        }
        equipoCompletoEnemigo = [];
        for (let i = 0; i < enemyBoard.length; i++) {
            if (enemyBoard[i]) {
                let copia = new Unidad(enemyBoard[i].pokemon, enemyBoard[i].nivel, enemyBoard[i].baseId, enemyBoard[i].costeOriginal);
                copia.hp = enemyBoard[i].hp; copia.maxHp = enemyBoard[i].maxHp;
                copia.ataque = enemyBoard[i].ataque; copia.ataqueEspecial = enemyBoard[i].ataqueEspecial;
                copia.defensa = enemyBoard[i].defensa; copia.defensaEspecial = enemyBoard[i].defensaEspecial;
                copia.velocidadAtaque = enemyBoard[i].velocidadAtaque;
                copia.energy = enemyBoard[i].energy || 0; copia.energyGauge = enemyBoard[i].energyGauge || 70;
                copia.damageDealt = 0; copia.damageTaken = 0; copia.healingDone = 0; copia.damageBlocked = 0; copia.maxHitDealt = 0; copia.maxHitTaken = 0;
                copia.objetos = enemyBoard[i].objetos ? [...enemyBoard[i].objetos] : [];
                copia.equipo = 'enemy'; copia.muerto = false; copia.metronomoBonus = 1; copia.energiaLista = false;
                copia.actualizarStats();
                copia.esZacian = enemyBoard[i].esZacian || false;
                copia._indiceActual = i;
                equipoCompletoEnemigo.push(copia);
            }
        }

        // ==== Clones de combate ====
        let jugadores = [], jugadoresIndices = [], rivales = [], rivalesIndices = [];
        window.jugadores = jugadores; window.rivales = rivales;
        window.jugadoresIndices = jugadoresIndices; window.rivalesIndices = rivalesIndices;

        for (let i = 0; i < tablero.length; i++) {
            if (!tablero[i] || tablero[i].esArticuno) continue;
            let n = tablero[i].clonarParaCombate();
            window.EntradaZacian?.transferir(tablero[i], n);
            if (n.objetos && n.objetos.includes("Cuchara Peculiar") && n.reduceSpDefense === 0) {
                n.reduceSpDefense = 0.45; n.duracionReduccion = 3;
            }
            if (n.objetos && n.objetos.includes("Roca del Rey") && n.reduceDefense === 0) {
                n.reduceDefense = 0.45; n.duracionReduccion = 3;
            }
            n.damageDealt = 0; n.damageTaken = 0; n.healingDone = 0; n.damageBlocked = 0; n.maxHitDealt = 0; n.maxHitTaken = 0;
            n.muerto = false; n.equipo = 'player'; n.metronomoBonus = 1; n.energiaLista = false;
            n._siguienteMovCritico = false;
            n._dragoniteEnVuelo = false; n._dragoniteSaltoToken = null;
            n._mewTeleportPending = false; n._mewCritToken = null; n._mewCritOriginal = false;
            // 🔥 Lucha: conservar los críticos garantizados que aplica la
            // sinergia (aplicarSinergias() se ejecuta antes de clonar).
            n.energy = n.pokemon.startingEnergy || 0;
            if (n.esZacian) n.hp = n.maxHp; // 🩹 Zacian siempre empieza al máximo
            n._regenAccumulator = 0; n.regenTimer = 0; n._deathLogged = false; n._reviviendo = false; n._regenLogged = false;
            n.ultiCarga = 0; n.ultiLista = false; n._ultiAvisada = false;
            n._ultiCargadaAntesDelAtaque = false; n._cooldownAtaque = 0; n._ultiDeInicioLanzada = false;
                n._controlSlows = []; n._slowsActivos = 0; delete n._slowBase; n._descansoHasta = 0;
            n._hojaAfiladaIntervalId = null; n._hojaAfiladaActiva = false; n._hojaAfiladaFin = 0;
            n._iconoEscudoRotoFin = 0; n._iconoEscudoRotoTipo = null;
            n._iconoEscudoRotoIntervalId = null;
            const coords = coordsDesdeIndice(i, 'player');
            n._indiceActual = i; n._indiceTablero = 'player';
            n._filaGlobal = coords._filaGlobal; n._colGlobal = coords._colGlobal;
            n.enlaceDolor = null; n.taunt = null; n.inmuneObjetivo = false;
            n.esquirlasHielo = 0; n._golpeDoble = false; n.bolasLlamaEmbrujada = 0;
            n.spriteIdAlternativo = null; n.poisonStacks = []; n.ghostState = false; n.ghostActivo = false; n.ghostTimer = 0; n.ghostPermanentTimer = 0; n.burnDamage = 0; n.burnUnremovable = false; n._quemado = false; n.healingReduction = 0;
            n.escudoTimer = 0; n.escudoActivo = false;
            n.golpesAcumulados = 0; n.cargaActiva = false; n.reduccionTimer = 0; n.metronomoStacks = 0;
            n.iraActiva = false; n.iraAliadosCaidos = 0;
            n.comboContador = 0; n.comboActivo = false; n.comboTimer = 0; n.comboVsEscudoActivo = false;
            n.reflejoTimer = 0; n.invulnerableActivo = false; n.invulnerableUsado = false;
            n.debilidadStacks = 0; n.debilidadTimer = 0; n.focusActivo = false;
            n._maxHpOriginalEnlace = null; n._escudosTemporales = []; n._ultimoAtaque = 0;
            n.actualizarStats();
            jugadores.push(n); jugadoresIndices.push(i);
        }

        for (let i = 0; i < enemyBoard.length; i++) {
            if (!enemyBoard[i]) continue;
            let n = enemyBoard[i].clonarParaCombate();
            window.EntradaZacian?.transferir(enemyBoard[i], n, true);
            if (n.objetos && n.objetos.includes("Cuchara Peculiar") && n.reduceSpDefense === 0) {
                n.reduceSpDefense = 0.45; n.duracionReduccion = 3;
            }
            if (n.objetos && n.objetos.includes("Roca del Rey") && n.reduceDefense === 0) {
                n.reduceDefense = 0.45; n.duracionReduccion = 3;
            }
            n.damageDealt = 0; n.damageTaken = 0; n.healingDone = 0; n.damageBlocked = 0; n.maxHitDealt = 0; n.maxHitTaken = 0;
            n.muerto = false; n.equipo = 'enemy'; n.metronomoBonus = 1; n.energiaLista = false;
            n._siguienteMovCritico = false;
            n._dragoniteEnVuelo = false; n._dragoniteSaltoToken = null;
            n._mewTeleportPending = false; n._mewCritToken = null; n._mewCritOriginal = false;
            // 🔥 Lucha: conservar los críticos garantizados que aplica la
            // sinergia (aplicarSinergiasEnemigo() se ejecuta antes de clonar).
            n.energy = n.pokemon.startingEnergy || 0;
            if (n.esZacian) n.hp = n.maxHp; // 🩹 Zacian siempre empieza al máximo
            n._regenAccumulator = 0; n.regenTimer = 0; n._deathLogged = false; n._reviviendo = false; n._regenLogged = false;
            n.ultiCarga = 0; n.ultiLista = false; n._ultiAvisada = false;
            n._ultiCargadaAntesDelAtaque = false; n._cooldownAtaque = 0; n._ultiDeInicioLanzada = false;
                n._controlSlows = []; n._slowsActivos = 0; delete n._slowBase; n._descansoHasta = 0;
            n._hojaAfiladaIntervalId = null; n._hojaAfiladaActiva = false; n._hojaAfiladaFin = 0;
            n._iconoEscudoRotoFin = 0; n._iconoEscudoRotoTipo = null;
            n._iconoEscudoRotoIntervalId = null;
            const coords = coordsDesdeIndice(i, 'enemy');
            n._indiceActual = i; n._indiceTablero = 'enemy';
            n._filaGlobal = coords._filaGlobal; n._colGlobal = coords._colGlobal;
            n.enlaceDolor = null; n.taunt = null; n.inmuneObjetivo = false;
            n.esquirlasHielo = 0; n._golpeDoble = false; n.bolasLlamaEmbrujada = 0;
            n.spriteIdAlternativo = null; n.poisonStacks = []; n.ghostState = false; n.ghostActivo = false; n.ghostTimer = 0; n.ghostPermanentTimer = 0; n.burnDamage = 0; n.burnUnremovable = false; n._quemado = false; n.healingReduction = 0;
            n.escudoTimer = 0; n.escudoActivo = false;
            n.golpesAcumulados = 0; n.cargaActiva = false; n.reduccionTimer = 0; n.metronomoStacks = 0;
            n.iraActiva = false; n.iraAliadosCaidos = 0;
            n.comboContador = 0; n.comboActivo = false; n.comboTimer = 0; n.comboVsEscudoActivo = false;
            n.reflejoTimer = 0; n.invulnerableActivo = false; n.invulnerableUsado = false;
            n.debilidadStacks = 0; n.debilidadTimer = 0; n.focusActivo = false;
            n._maxHpOriginalEnlace = null; n._escudosTemporales = []; n._ultimoAtaque = 0;
            n.actualizarStats();
            rivales.push(n); rivalesIndices.push(i);
        }

        window.jugadores = jugadores; window.rivales = rivales;
        window.jugadoresIndices = jugadoresIndices; window.rivalesIndices = rivalesIndices;

        if (_esLab) { lab.conectar(sesionLab, jugadores, rivales, jugadoresIndices, rivalesIndices); renderizarCombate(); }
        for (let j of jugadores) {
            // 🧠 Nivel 5 Psíquico: los Psíquicos empiezan con el movimiento listo.
            if ((j.movimientoInicial || j.psiquicoMovimientoInicial) && j.energy < j.energyGauge) {
                const eraGarra = j.movimientoInicial;
                j.energy = j.energyGauge;
                j.movimientoInicial = false;
                j.psiquicoMovimientoInicial = false;
                addConsoleMessage(eraGarra
                    ? `🦞 ${j.pokemon.nombre} usa movimiento al inicio (Garra Rápida)`
                    : `🧠 ${j.pokemon.nombre} usa movimiento al inicio (Sinergia Psíquico)`, 'battle');
            }
        }
        for (let r of rivales) {
            if ((r.movimientoInicial || r.psiquicoMovimientoInicial) && r.energy < r.energyGauge) {
                r.energy = r.energyGauge;
                r.movimientoInicial = false;
                r.psiquicoMovimientoInicial = false;
            }
        }
        if (!_esLab) jugadores.forEach(j => { if (j.tieneDiscoUlti) _dispararUltisDeInicio(j, jugadores, rivales); });
        if (!_esLab) rivales.forEach(r => { if (r.tieneDiscoUlti) _dispararUltisDeInicio(r, rivales, jugadores); });

        if (!_esLab && typeof iniciarTimerArticuno === 'function') iniciarTimerArticuno();

        actualizarStatsEnVivo(jugadores, rivales);

        // 🌿 Planta nivel 6: el Campo de Hierba ocupa un área de 3×3
        // casillas centrada en el aliado con más HP (incluida la suya),
        // como en la imagen de referencia. Se fija al iniciar el combate.
        try {
            const plantaJ = getSinergiasActivas().types["Planta"];
            const plantaE = getSinergiasActivasEnemigo().types["Planta"];
            const _centroCampo = (lista) => {
                let mejor = null;
                for (const u of lista) {
                    if (!u || u.muerto || u.hp <= 0) continue;
                    if (!mejor || u.maxHp > mejor.maxHp) mejor = u;
                }
                if (!mejor) return null;
                return { fila: mejor._filaGlobal, col: mejor._colGlobal };
            };
            const centros = {};
            if (plantaJ && plantaJ.bonus && plantaJ.bonus.grassyField) centros.player = _centroCampo(jugadores);
            if (plantaE && plantaE.bonus && plantaE.bonus.grassyField) centros.enemy = _centroCampo(rivales);
            window._campoHierbaLado = { player: !!centros.player, enemy: !!centros.enemy };
            window._campoHierbaCentros = centros;
        } catch (e) {
            window._campoHierbaLado = null;
            window._campoHierbaCentros = null;
        }

        // 🔥 Fuego nivel 5+: todos los enemigos empiezan quemados al 3% HP/s
        try {
            const fuegoJ = getSinergiasActivas().types["Fuego"];
            if (fuegoJ && fuegoJ.nivel >= 5) {
                window.VFXSinergias?.fuego('player');
                rivales.forEach(u => {
                    if (!u || u.hp <= 0 || u.muerto) return;
                    u.burnDamage = Math.max(u.burnDamage || 0, 0.03);
                    u.burnUnremovable = true;
                    u._quemado = true;
                    u.healingReduction = Math.max(u.healingReduction || 0, 0.30);
                });
                addConsoleMessage('🔥 Fuego nivel 5: todos los enemigos quedan QUEMADOS (3% HP/s)', 'battle');
            }
            const fuegoR = getSinergiasActivasEnemigo().types["Fuego"];
            if (fuegoR && fuegoR.nivel >= 5) {
                window.VFXSinergias?.fuego('enemy');
                jugadores.forEach(u => {
                    if (!u || u.hp <= 0 || u.muerto) return;
                    u.burnDamage = Math.max(u.burnDamage || 0, 0.03);
                    u.burnUnremovable = true;
                    u._quemado = true;
                    u.healingReduction = Math.max(u.healingReduction || 0, 0.30);
                });
                addConsoleMessage('🔥 El rival tiene Fuego nivel 5: tus Pokémon quedan QUEMADOS (3% HP/s)', 'battle');
            }
        } catch (e) { }

        let tickCounter = 0;
        const MAX_TICKS = COMBAT_CONFIG.MAX_TICKS;
        const TICK_INTERVAL_BASE = COMBAT_CONFIG.TICK_INTERVAL;
        let duracion = 0;
        let windTimers = {};
        // 🌊 Ola Gigante: marcas de tiempo (segundos reales de combate).
        let waterTimers = { player: null, enemy: null };
        // 🌪️ Remolino de Volador 4: 5 saltos entre rivales aleatorios,
        // empezando al inicio del combate (el primero en el primer tick).
        let remolinoJ = null, remolinoE = null;
        try {
            const vJ = getSinergiasActivas().types["Volador"];
            const vE = getSinergiasActivasEnemigo().types["Volador"];
            if (vJ && vJ.bonus && vJ.bonus.whirlwind) remolinoJ = { restantes: 5, timer: 0 };
            if (vE && vE.bonus && vE.bonus.whirlwind) remolinoE = { restantes: 5, timer: 0 };
        } catch (e) { }
        let burnAccumulator = 0;
        let burnVisualCounter = 0;
        let fireComebackPlayer = false;
        let fireComebackEnemy = false;
        // 🧠 Acumulador para la energía por segundo de la sinergia Psíquico.
        let psychicEnergyAccumulator = 0;

        // ☠️ Veneno Grave (Veneno 5+): cada 2 s un rival al azar recibe
        // +280 daño de veneno/s; a nivel 6 la frecuencia sube a 1 s.
        let badlyPoisonTimerJugador = 0, badlyPoisonTimerEnemigo = 0;
        let _bpJ = null, _bpE = null;
        try {
            const vJ = getSinergiasActivas().types["Veneno"];
            const vE = getSinergiasActivasEnemigo().types["Veneno"];
            if (vJ && vJ.bonus && vJ.bonus.badlyPoison) {
                _bpJ = { dano: vJ.bonus.badlyPoisonDamage || 280, intervalo: vJ.nivel >= 6 ? 1 : 2 };
            }
            if (vE && vE.bonus && vE.bonus.badlyPoison) {
                _bpE = { dano: vE.bonus.badlyPoisonDamage || 280, intervalo: vE.nivel >= 6 ? 1 : 2 };
            }
        } catch (e) { }
        const tiempoInicioCombate = performance.now();
        // ⏸️ Pausa (Ajustes): el reloj del combate no avanza mientras está pausado
        const _pausaBaseCombate = (typeof window.pausaJuegoTotal === 'function') ? window.pausaJuegoTotal() : 0;
        const _tiempoCombateTranscurrido = function () {
            let pausado = 0;
            try {
                if (typeof window.pausaJuegoTotal === 'function') {
                    pausado = Math.max(0, window.pausaJuegoTotal() - _pausaBaseCombate);
                }
            } catch (e) { }
            return (performance.now() - tiempoInicioCombate - pausado) / 1000;
        };
        // ⚡ Velocidad del sandbox (modo creativo): acelera solo las esperas
        // internas del combate de laboratorio, nunca las de partidas reales.
        const _velocidadSandbox = _esSandbox
            ? Math.max(1, Math.min(4, Number(window._velocidadCombateCreativo) || 1))
            : 1;
        // ⏸️ Espera que respeta la pausa (ataques, movimiento, ticks y transiciones)
        const _esperarCombate = async function (ms) {
            let restante = Math.max(0, ms) / (_esLab ? lab.velocidad : _velocidadSandbox);
            while (restante > 0 && !_cancelarReplay() && _partidaVigente() && (!_esLab || !sesionLab.stop)) {
                while (window._pausaJuego && window._pausaJuego.activa && !_cancelarReplay() && _partidaVigente() && (!_esLab || !sesionLab.stop)) {
                    await new Promise(r => setTimeout(r, 100));
                }
                if (_cancelarReplay() || !_partidaVigente()) return;
                const inicio = performance.now();
                const trozo = Math.min(restante, 100);
                await new Promise(r => setTimeout(r, trozo));
                restante -= Math.min(trozo, performance.now() - inicio);
            }
        };
        // 🕒 Ronda automática: el combate dura 44 s (cuenta atrás en el header).
        const LIMITE_COMBATE_SEG = (typeof RONDA_AUTO_COMBATE !== 'undefined') ? RONDA_AUTO_COMBATE : 44;
        const TIEMPO_OVERTIME = Math.max(1, LIMITE_COMBATE_SEG - 11);
        const MULTIPLICADOR_OVERTIME = 3;
        const contadorHeader = document.getElementById('combateTimerHeader');
        const contadorHeaderValor = document.getElementById('combateTimerValor');
        const _sinLimiteTiempo = (_esSandbox || _esTutorial);
        if (contadorHeader) { contadorHeader.style.display = _sinLimiteTiempo ? 'none' : 'inline-flex'; contadorHeader.classList.remove('overtime'); }
        if (contadorHeaderValor && !_sinLimiteTiempo) contadorHeaderValor.textContent = LIMITE_COMBATE_SEG + 's';
        // 🏷️ El HUD agrupado pasa a "Combate" mientras dura la pelea
        try { if (!_sinLimiteTiempo && typeof ponerFaseReloj === 'function') ponerFaseReloj('Combate'); } catch (e) { }
        // 🖥️ HUD de partida: estado inicial de la cuenta atrás del combate
        try {
            if (window.HudPartida && typeof window.HudPartida.pintarCuentaAtras === 'function') {
                if (_sinLimiteTiempo) window.HudPartida.ocultarCuentaAtras();
                else window.HudPartida.pintarCuentaAtras('combate', LIMITE_COMBATE_SEG, LIMITE_COMBATE_SEG);
            }
        } catch (e) { }
        window._overtimeAnunciado = false;
        addConsoleMessage(_esTutorial ? '⚔️ ¡El combate comienza! (tutorial: sin límite de tiempo)' : `⚔️ ¡El combate comienza! (máx ${LIMITE_COMBATE_SEG}s)`, 'battle');

        // 🆕 FIX: contador de segundos independiente del bucle de combate.
        // El bucle usa setTimeout (que el navegador puede retrasar con lag/GC),
        // así que si el contador dependía solo de él se congelaba y luego saltaba.
        const _combatTimerInterval = setInterval(() => {
            if (_sinLimiteTiempo) return;
            const t = _tiempoCombateTranscurrido();
            const v = document.getElementById('combateTimerValor');
            const _restCombate = Math.max(0, Math.ceil(LIMITE_COMBATE_SEG - t));
            if (v) v.textContent = _restCombate + 's';
            const h = document.getElementById('combateTimerHeader');
            if (h) { if (t >= TIEMPO_OVERTIME) h.classList.add('overtime'); else h.classList.remove('overtime'); }
            // 🖥️ HUD de partida: colores, pulso crítico y barra de progreso
            try {
                if (window.HudPartida && typeof window.HudPartida.pintarCuentaAtras === 'function') {
                    window.HudPartida.pintarCuentaAtras('combate', _restCombate, LIMITE_COMBATE_SEG);
                }
            } catch (e) { }
        }, 250);

        if (_esLab) timerLab = _combatTimerInterval;
        while (_partidaVigente() && !_cancelarReplay() && jugadores.length > 0 && rivales.length > 0 && (_esLab ? !sesionLab.stop : tickCounter < MAX_TICKS)) {
            // ⏸️ Si Ajustes está abierto con la pausa activada, esperar sin avanzar ticks
            while (window._pausaJuego && window._pausaJuego.activa && _partidaVigente() && (!_esLab || !sesionLab.stop)) {
                await new Promise(r => setTimeout(r, 100));
            }
            if (!_partidaVigente() || _cancelarReplay() || (_esLab && sesionLab.stop)) break;
            const tiempoTranscurrido = _tiempoCombateTranscurrido();
            // 🕒 Al agotarse los 44 s se cierra el combate: gana quien tenga
            //    más unidades vivas (misma rama que el límite de ticks).
            // En creativo no hay limite de tiempo de combate.
            if (!_esSandbox && !_esTutorial && tiempoTranscurrido >= LIMITE_COMBATE_SEG) { tickCounter = MAX_TICKS; break; }
            const _restBucle = Math.max(0, Math.ceil(LIMITE_COMBATE_SEG - tiempoTranscurrido));
            if (contadorHeaderValor) contadorHeaderValor.textContent = _restBucle + 's';
            const enOvertime = !_esLab && (tiempoTranscurrido >= TIEMPO_OVERTIME);
            if (contadorHeader) { if (enOvertime) contadorHeader.classList.add('overtime'); else contadorHeader.classList.remove('overtime'); }
            try {
                if (!_sinLimiteTiempo && window.HudPartida && typeof window.HudPartida.pintarCuentaAtras === 'function') {
                    window.HudPartida.pintarCuentaAtras('combate', _restBucle, LIMITE_COMBATE_SEG);
                }
            } catch (e) { }
            if (enOvertime && !window._overtimeAnunciado) {
                window._overtimeAnunciado = true;
                addConsoleMessage(`⏰ ¡OVERTIME! El combate se acelera x3`, 'battle');
            }
            const multiplicadorOvertime = enOvertime ? MULTIPLICADOR_OVERTIME : 1;
            const TICK_INTERVAL = TICK_INTERVAL_BASE / multiplicadorOvertime;
            const ATTACK_DELAY_ACTUAL = COMBAT_CONFIG.ATTACK_DELAY / multiplicadorOvertime;
            const MOVEMENT_DELAY_ACTUAL = COMBAT_CONFIG.MOVEMENT_DELAY / multiplicadorOvertime;
            tickCounter++;
            duracion += TICK_INTERVAL;

            // --- 🧠 Energía Psíquica por segundo (todos los aliados) ---
            psychicEnergyAccumulator += TICK_INTERVAL;
            if (psychicEnergyAccumulator >= 1) {
                const segundosPsiquico = Math.floor(psychicEnergyAccumulator);
                psychicEnergyAccumulator -= segundosPsiquico;
                const aplicarEnergiaPsiquica = (unidades) => {
                    for (const u of unidades) {
                        if (!u || u.hp <= 0 || u.muerto) continue;
                        if (!(u.energyPerSecond > 0)) continue;
                        if (u.energy >= u.energyGauge) continue;
                        u.energy = Math.min(u.energyGauge, u.energy + u.energyPerSecond * segundosPsiquico);
                        try {
                            const pos = obtenerPosicionUnidadActual(u);
                            if (pos && pos.elemento) actualizarBarraEnergia(pos.elemento, u.energy, u.energyGauge);
                        } catch (e) { }
                        if (u.esZacian && typeof actualizarBarrasZacian === 'function') actualizarBarrasZacian();
                    }
                };
                aplicarEnergiaPsiquica(jugadores);
                aplicarEnergiaPsiquica(rivales);
            }

            // ☠️ Veneno Grave (Veneno 5+): un rival al azar cada 2 s
            // (1 s a nivel 6) recibe un stack de 280 daño/s.
            try {
                if (_bpJ) {
                    badlyPoisonTimerJugador += TICK_INTERVAL;
                    if (badlyPoisonTimerJugador >= _bpJ.intervalo) {
                        badlyPoisonTimerJugador -= _bpJ.intervalo;
                        const vivos = rivales.filter(u => u && u.hp > 0 && !u.muerto);
                        if (vivos.length) {
                            aplicarVenenoGrave(vivos[Math.floor(Math.random() * vivos.length)], _bpJ.dano);
                        }
                    }
                }
                if (_bpE) {
                    badlyPoisonTimerEnemigo += TICK_INTERVAL;
                    if (badlyPoisonTimerEnemigo >= _bpE.intervalo) {
                        badlyPoisonTimerEnemigo -= _bpE.intervalo;
                        const vivos = jugadores.filter(u => u && u.hp > 0 && !u.muerto);
                        if (vivos.length) {
                            aplicarVenenoGrave(vivos[Math.floor(Math.random() * vivos.length)], _bpE.dano);
                        }
                    }
                }
            } catch (e) { }

            // --- Escudos, regen, veneno, debilidad ---
            for (let j of jugadores) {
                if (j.hp <= 0 || j.muerto) continue;
                if (j.escudoPorcentaje > 0) {
                    j.escudoTimer += TICK_INTERVAL;
                    if (j.escudoTimer >= j.escudoIntervalo) {
                        j.escudoTimer = 0;
                        let escudo = Math.floor(j.maxHp * j.escudoPorcentaje);
                        window.EscudosEsfera?.fuente(j, "silver");
                        j.escudoActual += escudo; j.escudoActivo = true;
                        actualizarEscudoVisual(j);
                        (window.CreativeMovLab?.timeout || setTimeout)(() => { j.escudoActual = Math.max(0, j.escudoActual - escudo); j.escudoActivo = false; actualizarEscudoVisual(j); }, j.escudoDuracion * 1000);
                    }
                }
                procesarRegeneracion(j, TICK_INTERVAL);
                if (j.debilidadStack > 0 && j.debilidadStacks > 0) {
                    j.debilidadTimer += TICK_INTERVAL;
                    if (j.debilidadTimer >= j.debilidadDuracion) { j.debilidadStacks = Math.max(0, j.debilidadStacks - 1); j.debilidadTimer = 0; }
                }
                if (j.poisonStacks && j.poisonStacks.length > 0) procesarVeneno(j, TICK_INTERVAL);
            }
            for (let r of rivales) {
                if (r.hp <= 0 || r.muerto) continue;
                if (r.escudoPorcentaje > 0) {
                    r.escudoTimer += TICK_INTERVAL;
                    if (r.escudoTimer >= r.escudoIntervalo) {
                        r.escudoTimer = 0;
                        let escudo = Math.floor(r.maxHp * r.escudoPorcentaje);
                        window.EscudosEsfera?.fuente(r, "silver");
                        r.escudoActual += escudo; r.escudoActivo = true;
                        actualizarEscudoVisual(r);
                        (window.CreativeMovLab?.timeout || setTimeout)(() => { r.escudoActual = Math.max(0, r.escudoActual - escudo); r.escudoActivo = false; actualizarEscudoVisual(r); }, r.escudoDuracion * 1000);
                    }
                }
                procesarRegeneracion(r, TICK_INTERVAL);
                if (r.debilidadStack > 0 && r.debilidadStacks > 0) {
                    r.debilidadTimer += TICK_INTERVAL;
                    if (r.debilidadTimer >= r.debilidadDuracion) { r.debilidadStacks = Math.max(0, r.debilidadStacks - 1); r.debilidadTimer = 0; }
                }
                if (r.poisonStacks && r.poisonStacks.length > 0) procesarVeneno(r, TICK_INTERVAL);
            }

            // --- Taunts ---
            for (let j of jugadores) {
                if (j && j.taunt) {
                    j.taunt.timer += TICK_INTERVAL;
                    if (j.taunt.timer >= j.taunt.duracion || !j.taunt.atacante || j.taunt.atacante.hp <= 0 || j.taunt.atacante.muerto) j.taunt = null;
                }
            }
            for (let r of rivales) {
                if (r && r.taunt) {
                    r.taunt.timer += TICK_INTERVAL;
                    if (r.taunt.timer >= r.taunt.duracion || !r.taunt.atacante || r.taunt.atacante.hp <= 0 || r.taunt.atacante.muerto) r.taunt = null;
                }
            }

            // --- Fantasma ---
            for (let j of jugadores) {
                if (!j || j.hp <= 0 || j.muerto || !j.pokemon.tipos || !j.pokemon.tipos.includes("Fantasma")) continue;
                if (j.ghostState) continue;
                if (j.ghostPermanent) {
                    // Nivel 4: entra cada 5 s y ya no sale al recibir daño
                    j.ghostPermanentTimer = (j.ghostPermanentTimer || 0) + TICK_INTERVAL;
                    if (j.ghostPermanentTimer >= (j.ghostIntervalo || 5)) {
                        j.entrarGhost();
                        j.ghostPermanentTimer = 0;
                    }
                } else {
                    // Niveles 2-3: 2 s sin recibir daño (recibirDaño reinicia ghostTimer)
                    j.ghostTimer = (j.ghostTimer || 0) + TICK_INTERVAL;
                    if (j.ghostTimer >= (j.ghostActivationTime || 2)) {
                        j.entrarGhost();
                        j.ghostTimer = 0;
                    }
                }
            }
            for (let r of rivales) {
                if (!r || r.hp <= 0 || r.muerto || !r.pokemon.tipos || !r.pokemon.tipos.includes("Fantasma")) continue;
                if (r.ghostState) continue;
                if (r.ghostPermanent) {
                    r.ghostPermanentTimer = (r.ghostPermanentTimer || 0) + TICK_INTERVAL;
                    if (r.ghostPermanentTimer >= (r.ghostIntervalo || 5)) {
                        r.entrarGhost();
                        r.ghostPermanentTimer = 0;
                    }
                } else {
                    r.ghostTimer = (r.ghostTimer || 0) + TICK_INTERVAL;
                    if (r.ghostTimer >= (r.ghostActivationTime || 2)) {
                        r.entrarGhost();
                        r.ghostTimer = 0;
                    }
                }
            }

            // --- Volador ---
            for (let j of jugadores) {
                if (j && j.hp > 0 && !j.muerto && j.isVolador) {
                    const sinergia = getSinergiasActivas().types["Volador"];
                    if (sinergia) {
                        const bonus = sinergia.bonus;
                        const key = j.pokemon.id + '_volador';
                        if (!windTimers[key]) windTimers[key] = { barrier: 0, gust: 0 };
                        if (bonus.windBarrier) {
                            windTimers[key].barrier += TICK_INTERVAL;
                            if (windTimers[key].barrier >= bonus.windBarrierInterval) {
                                j.windBarrierActive = true;
                                j.bonusDamageReduction *= (1 - bonus.windBarrierReduction);
                                j.actualizarStats();
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { j.windBarrierActive = false; j.bonusDamageReduction /= (1 - bonus.windBarrierReduction); j.actualizarStats(); }, bonus.windBarrierDuration * 1000);
                                windTimers[key].barrier = 0;
                            }
                        }
                        if (bonus.windGust) {
                            windTimers[key].gust += TICK_INTERVAL;
                            if (windTimers[key].gust >= bonus.windGustInterval) {
                                j.windGustActive = true;
                                j.bonusAttackSpeed *= (1 + bonus.windGustSpeed);
                                j.actualizarStats();
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { j.windGustActive = false; j.bonusAttackSpeed /= (1 + bonus.windGustSpeed); j.actualizarStats(); }, bonus.windGustDuration * 1000);
                                windTimers[key].gust = 0;
                            }
                        }
                    }
                }
            }
            for (let r of rivales) {
                if (r && r.hp > 0 && !r.muerto && r.isVolador) {
                    const sinergia = getSinergiasActivasEnemigo().types["Volador"];
                    if (sinergia) {
                        const bonus = sinergia.bonus;
                        const key = r.pokemon.id + '_volador_enemy';
                        if (!windTimers[key]) windTimers[key] = { barrier: 0, gust: 0 };
                        if (bonus.windBarrier) {
                            windTimers[key].barrier += TICK_INTERVAL;
                            if (windTimers[key].barrier >= bonus.windBarrierInterval) {
                                r.windBarrierActive = true;
                                r.bonusDamageReduction *= (1 - bonus.windBarrierReduction);
                                r.actualizarStats();
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { r.windBarrierActive = false; r.bonusDamageReduction /= (1 - bonus.windBarrierReduction); r.actualizarStats(); }, bonus.windBarrierDuration * 1000);
                                windTimers[key].barrier = 0;
                            }
                        }
                        if (bonus.windGust) {
                            windTimers[key].gust += TICK_INTERVAL;
                            if (windTimers[key].gust >= bonus.windGustInterval) {
                                r.windGustActive = true;
                                r.bonusAttackSpeed *= (1 + bonus.windGustSpeed);
                                r.actualizarStats();
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { r.windGustActive = false; r.bonusAttackSpeed /= (1 + bonus.windGustSpeed); r.actualizarStats(); }, bonus.windGustDuration * 1000);
                                windTimers[key].gust = 0;
                            }
                        }
                    }
                }
            }

            // --- 🌪️ Volador 4: Remolino entre rivales aleatorios ---
            try {
                if (remolinoJ && remolinoJ.restantes > 0) {
                    // El primer golpe sale al empezar el combate.
                    if (remolinoJ.restantes === 5) {
                        const vivos = rivales.filter(u => u && u.hp > 0 && !u.muerto);
                        if (vivos.length) {
                            _golpeRemolinoVolador(vivos[Math.floor(Math.random() * vivos.length)], 'player');
                        }
                        remolinoJ.restantes = 4;
                        remolinoJ.timer = 0;
                    } else {
                        remolinoJ.timer += TICK_INTERVAL;
                        if (remolinoJ.timer >= 1.2) {
                            remolinoJ.timer -= 1.2;
                            const vivos = rivales.filter(u => u && u.hp > 0 && !u.muerto);
                            if (vivos.length) {
                                _golpeRemolinoVolador(vivos[Math.floor(Math.random() * vivos.length)], 'player');
                            }
                            remolinoJ.restantes--;
                        }
                    }
                }
                if (remolinoE && remolinoE.restantes > 0) {
                    if (remolinoE.restantes === 5) {
                        const vivos = jugadores.filter(u => u && u.hp > 0 && !u.muerto);
                        if (vivos.length) {
                            _golpeRemolinoVolador(vivos[Math.floor(Math.random() * vivos.length)], 'enemy');
                        }
                        remolinoE.restantes = 4;
                        remolinoE.timer = 0;
                    } else {
                        remolinoE.timer += TICK_INTERVAL;
                        if (remolinoE.timer >= 1.2) {
                            remolinoE.timer -= 1.2;
                            const vivos = jugadores.filter(u => u && u.hp > 0 && !u.muerto);
                            if (vivos.length) {
                                _golpeRemolinoVolador(vivos[Math.floor(Math.random() * vivos.length)], 'enemy');
                            }
                            remolinoE.restantes--;
                        }
                    }
                }
            } catch (e) { }

            // --- 🌊 Agua: Ola Gigante (nivel 5+) ---
            // El temporizador usa tiempo REAL de combate (no la suma de
            // TICK_INTERVAL): cada vuelta del bucle puede incluir esperas de
            // movimiento (1.5 s) y de ataques, así que contar ticks hacía que
            // la ola tardara ~24 s en salir en vez de 10 s (y a menudo el
            // combate terminaba antes de que apareciera).
            try {
                const ahoraAgua = _tiempoCombateTranscurrido();
                const aguaJ = getSinergiasActivas().types["Agua"];
                const hayAguaJ = jugadores.some(u => u && u.hp > 0 && !u.muerto && u.pokemon.tipos && u.pokemon.tipos.includes("Agua"));
                if (aguaJ && aguaJ.bonus && aguaJ.bonus.giantWave && hayAguaJ) {
                    if (waterTimers.player === null) waterTimers.player = ahoraAgua;
                    if (ahoraAgua - waterTimers.player >= 10) {
                        waterTimers.player = ahoraAgua;
                        _lanzarOlaGigante('player', aguaJ.nivel, jugadores, rivales);
                    }
                } else {
                    waterTimers.player = null;
                }

                const aguaR = getSinergiasActivasEnemigo().types["Agua"];
                const hayAguaR = rivales.some(u => u && u.hp > 0 && !u.muerto && u.pokemon.tipos && u.pokemon.tipos.includes("Agua"));
                if (aguaR && aguaR.bonus && aguaR.bonus.giantWave && hayAguaR) {
                    if (waterTimers.enemy === null) waterTimers.enemy = ahoraAgua;
                    if (ahoraAgua - waterTimers.enemy >= 10) {
                        waterTimers.enemy = ahoraAgua;
                        _lanzarOlaGigante('enemy', aguaR.nivel, rivales, jugadores);
                    }
                } else {
                    waterTimers.enemy = null;
                }
            } catch (e) { }

            // 🔥 Fuego: primer aliado de Fuego por debajo del 50% →
            // todos los Fuego reciben OTRA VEZ el bonus de su nivel (permanente)
            try {
                if (!fireComebackPlayer) {
                    const fJ = getSinergiasActivas().types["Fuego"];
                    if (fJ && fJ.nivel >= 2) {
                        const bajo = jugadores.some(u => u && u.hp > 0 && !u.muerto && u.pokemon.tipos && u.pokemon.tipos.includes("Fuego") && (u.hp / u.maxHp) < 0.5);
                        if (bajo) {
                            fireComebackPlayer = true;
                            const aPct = (fJ.bonus && fJ.bonus.attackPercent) || 0;
                            const sPct = (fJ.bonus && fJ.bonus.spAttackPercent) || 0;
                            const vPct = (fJ.bonus && fJ.bonus.attackSpeedPercent) || 0;
                            jugadores.forEach(u => {
                                if (!u || u.hp <= 0 || u.muerto || !u.pokemon.tipos || !u.pokemon.tipos.includes("Fuego")) return;
                                u.bonusAttack *= (1 + aPct);
                                u.bonusSpAttack *= (1 + sPct);
                                u.bonusAttackSpeed *= (1 + vPct);
                                u.actualizarStats();
                            });
                            addConsoleMessage('🔥 ¡Sinergia Fuego! Un aliado baja del 50%: los Fuego ganan otro +' + Math.round(aPct * 100) + '% Atk/AtqEsp/Vel', 'battle');
                        }
                    }
                }
                if (!fireComebackEnemy) {
                    const fR = getSinergiasActivasEnemigo().types["Fuego"];
                    if (fR && fR.nivel >= 2) {
                        const bajo = rivales.some(u => u && u.hp > 0 && !u.muerto && u.pokemon.tipos && u.pokemon.tipos.includes("Fuego") && (u.hp / u.maxHp) < 0.5);
                        if (bajo) {
                            fireComebackEnemy = true;
                            const aPct = (fR.bonus && fR.bonus.attackPercent) || 0;
                            const sPct = (fR.bonus && fR.bonus.spAttackPercent) || 0;
                            const vPct = (fR.bonus && fR.bonus.attackSpeedPercent) || 0;
                            rivales.forEach(u => {
                                if (!u || u.hp <= 0 || u.muerto || !u.pokemon.tipos || !u.pokemon.tipos.includes("Fuego")) return;
                                u.bonusAttack *= (1 + aPct);
                                u.bonusSpAttack *= (1 + sPct);
                                u.bonusAttackSpeed *= (1 + vPct);
                                u.actualizarStats();
                            });
                            addConsoleMessage('🔥 El rival activa el ímpetu de Fuego (otro +' + Math.round(aPct * 100) + '% a sus Fuego)', 'battle');
                        }
                    }
                }
            } catch (e) { }

            // --- Articuno ---
            // ❄️ Ahora Articuno no existe hasta los 10s: el timer debe correr
            // aunque todavía no haya unidad visible.
            if (!articunoActivado) actualizarArticunoTimer();
            if (window.articunoEnemigoUnidad && !window.articunoEnemigoActivado) {
                // ❄️ Tiempo REAL de combate (no ticks): cada vuelta del bucle
                // puede incluir esperas de movimiento de ~1.5s, así que sumar
                // TICK_INTERVAL hacía que tardara mucho más de 10s.
                if (!window.articunoEnemigoInicio) window.articunoEnemigoInicio = performance.now();
                window.articunoEnemigoTimer = (performance.now() - window.articunoEnemigoInicio) / 1000;
                if (window.articunoEnemigoTimer >= 10) {
                    window.articunoEnemigoActivado = true;
                    if (typeof mostrarArticunoEnCasilla === 'function') mostrarArticunoEnCasilla('enemy');
                    if (typeof mostrarVentiscaHieloPersistente === 'function') mostrarVentiscaHieloPersistente('enemy');
                    const invocacionRival=window.articunoEnemigoUnidad, combateId=window._combateSeq;
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!combatiendo || window._combateSeq !== combateId || window.articunoEnemigoUnidad !== invocacionRival || window.jugadores !== jugadores) return;
                    addConsoleMessage(`❄️ ¡ARTICUNO ENEMIGO usa VENTISCA!`, 'battle');
                    if (typeof mostrarVentiscaHielo === 'function') mostrarVentiscaHielo({ intensidad: 'ataque', lado: 'enemy' });
                    for (let jugador of jugadores) {
                        if (jugador && jugador.hp > 0 && !jugador.muerto) {
                            let damage = Math.floor(jugador.maxHp * 0.25) + Math.floor(jugador.hp * 0.08);
                            jugador.hp = Math.max(0, jugador.hp - damage);
                            jugador.damageTaken += damage;
                            actualizarCopiaEstadisticas(jugador, 'damageTaken', damage);
                            if (!jugador.inmuneImpedimentos) {
                                jugador.frozen = true; jugador.frozenRealInicio = performance.now();
                                jugador.frozenDuracion = 3; jugador.frozenTimer = 3; jugador._shockParalysis = false;
                            }
                            let pos = obtenerPosicionUnidadActual(jugador);
                            if (!window.VFXSinergias) mostrarEfectoImpacto(pos.x, pos.y, false, true);
                            mostrarNumeroDaño(pos.x, pos.y, damage, false);
                            if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, jugador.hp, jugador.maxHp, damage, jugador);
                        }
                    }
                    window.articunoEnemigoUnidad = null;
                    window.articunoEnemigoInicio = null;
                    }, 1750);
                }
            }

            // --- Movimiento ---
            const ordenLab = _esLab ? lab.tomarOrden(sesionLab) : null;
            const manualLab = _esLab && (lab.manual || ordenLab);
            let huboMovimiento = false;
            if (!manualLab) {
            const pasosAntes = window.PasosCombate?.capturar(jugadores, rivales);
            for (let j of jugadores) {
                if (j.hp <= 0 || j.muerto) continue;
                if (window.movEstadoBloqueo?.(j) || j._mewTeleportPending || j._dragoniteEnVuelo) continue;
                if (j._knockbackUntil && j._knockbackUntil > performance.now()) continue;
                let objetivoMovimiento = null;
                if (j.taunt && j.taunt.atacante && j.taunt.atacante.hp > 0 && !j.taunt.atacante.muerto) objetivoMovimiento = j.taunt.atacante;
                const listaObjetivos = objetivoMovimiento ? [objetivoMovimiento] : rivales;
                if (esPokemonMelee(j)) { if (moverMeleeHaciaEnemigo(j, listaObjetivos, jugadores, rivales)) huboMovimiento = true; }
                else { if (moverRangedHaciaEnemigo(j, listaObjetivos, jugadores, rivales)) huboMovimiento = true; }
            }
            for (let r of rivales) {
                if (r.hp <= 0 || r.muerto) continue;
                if (window.movEstadoBloqueo?.(r) || r._mewTeleportPending || r._dragoniteEnVuelo) continue;
                if (r._knockbackUntil && r._knockbackUntil > performance.now()) continue;
                let objetivoMovimiento = null;
                if (r.taunt && r.taunt.atacante && r.taunt.atacante.hp > 0 && !r.taunt.atacante.muerto) objetivoMovimiento = r.taunt.atacante;
                const listaObjetivos = objetivoMovimiento ? [objetivoMovimiento] : jugadores;
                if (esPokemonMelee(r)) { if (moverMeleeHaciaEnemigo(r, listaObjetivos, jugadores, rivales)) huboMovimiento = true; }
                else { if (moverRangedHaciaEnemigo(r, listaObjetivos, jugadores, rivales)) huboMovimiento = true; }
            }
            if (huboMovimiento) {
                renderizarCombate();
                window.PasosCombate?.animar(pasosAntes, MOVEMENT_DELAY_ACTUAL);
                await _esperarCombate(MOVEMENT_DELAY_ACTUAL);
                window.PasosCombate?.limpiar();
            }

            }
            // --- Ataques ---
            let todos = [];
            let basicoLabEjecutado = false;
            for (let j of jugadores) {
                if (j && j.hp > 0 && !j.muerto) {
                    if (window.movEstadoBloqueo?.(j)) continue;
                    todos.push({ unidad: j, lado: 'player', vel: j.velocidadAtaque });
                }
            }
            for (let r of rivales) {
                if (r && r.hp > 0 && !r.muerto) {
                    if (window.movEstadoBloqueo?.(r)) continue;
                    todos.push({ unidad: r, lado: 'enemy', vel: r.velocidadAtaque });
                }
            }
            if (manualLab) {
                todos = [];
                if (ordenLab?.tipo === 0 && !window.movEstadoBloqueo?.(ordenLab.a)) todos.push({unidad:ordenLab.a,lado:ordenLab.lado,vel:ordenLab.a.velocidadAtaque,objetivoManual:ordenLab.b});
                else if (ordenLab && ordenLab.tipo !== 0) lab.ejecutar(ordenLab,jugadores,rivales);
            }
            todos.sort((a, b) => (b.vel * 0.6) - (a.vel * 0.6));

            for (let at of todos) {
                // ⏸️ Si Ajustes pausa la partida, no procesar más ataques hasta reanudar
                while (window._pausaJuego && window._pausaJuego.activa && _partidaVigente() && (!_esLab || !sesionLab.stop)) {
                    await new Promise(r => setTimeout(r, 100));
                }
                if (_esLab && sesionLab.stop) break;
                if (at.unidad.hp <= 0 || at.unidad.muerto || at.unidad._mewTeleportPending || at.unidad._dragoniteEnVuelo) continue;
                // Otro atacante puede haber aplicado control después de crear la lista.
                const bloqueo = window.movEstadoBloqueo?.(at.unidad);
                if (bloqueo) {
                    if (at.objetivoManual) lab.estado('No puede atacar: ' + bloqueo + '.');
                    continue;
                }
                const ahora = performance.now();
                if (typeof at.unidad._ultimoAtaque === 'undefined') at.unidad._ultimoAtaque = 0;
                const velEfectiva = Math.min((at.unidad.velocidadAtaque || 0.7) * multiplicadorOvertime, 5.0);
                const cooldownMs = 1000 / Math.max(0.1, velEfectiva);
                const tiempoDesdeUltimoAtaque = ahora - at.unidad._ultimoAtaque;
                if (!at.objetivoManual && tiempoDesdeUltimoAtaque < cooldownMs) {
                    // DISCO_ANTICIPACION_V1: previo visual solamente, no retrasa ataque.
                    if (cooldownMs-tiempoDesdeUltimoAtaque <= 320 && at.unidad.tieneDiscoUlti && at.unidad.ultiLista && !window.movEstadoBloqueo?.(at.unidad,true)) {
                        try {
                            const datosUlti=window.ULTIS_POKEMON?.[at.unidad.pokemon.nombre];
                            if (datosUlti && !(datosUlti.esDeInicio && at.unidad._ultiDeInicioLanzada)) {
                                const rango=esPokemonMelee(at.unidad)?1:obtenerRangoAtaque(at.unidad);
                                const candidatos=at.lado==='player'?rivales:jugadores;
                                const taunter=at.unidad.taunt?.atacante;
                                if(candidatos.some(o=>o&&o.hp>0&&!o.muerto&&(!taunter||taunter.muerto||taunter.hp<=0||o===taunter)&&distanciaEnRango(at.unidad,o,rango))) window.DiscoDefinitivoFX?.anticipar(at.unidad);
                            }
                        } catch(e) {}
                    }
                    continue;
                }
                at.unidad._ultiCargadaAntesDelAtaque = !at.objetivoManual && (at.unidad.ultiLista || false);

                let objetivos = at.lado === 'player' ? rivales : jugadores;
                let vivos = objetivos.filter(o => o.hp > 0 && !o.muerto);
                if (vivos.length === 0) break;

                const esMelee = esPokemonMelee(at.unidad);
                const rangoAtacante = esMelee ? 1 : obtenerRangoAtaque(at.unidad);
                if (typeof movAsegurarPosicionGlobal === 'function') movAsegurarPosicionGlobal(at.unidad);

                let enRangoDeAtaque = vivos.filter(o => distanciaEnRango(at.unidad, o, rangoAtacante));
                if (at.unidad.taunt && at.unidad.taunt.atacante) {
                    const taunter = at.unidad.taunt.atacante;
                    if (taunter && taunter.hp > 0 && !taunter.muerto) {
                        enRangoDeAtaque = enRangoDeAtaque.includes(taunter) ? [taunter] : [];
                    }
                }
                if (at.objetivoManual) enRangoDeAtaque = vivos.includes(at.objetivoManual) ? [at.objetivoManual] : [];
                if (enRangoDeAtaque.length === 0) continue;
                objetivos = enRangoDeAtaque;
                vivos = enRangoDeAtaque;

                let targetInfo = seleccionarObjetivoPrioridad(at.unidad, 0, objetivos, esMelee);
                let target = null;
                if (targetInfo) target = targetInfo.unidad;
                if (!target || objetivos.indexOf(target) === -1) target = vivos[Math.floor(Math.random() * vivos.length)];
                if (!target) continue;
                if (typeof orientarUnidadCombate === 'function') orientarUnidadCombate(at.unidad, target);

                let pos = obtenerPosicionUnidadActual(target);
                let velocidadAtaqueOriginal = at.unidad.velocidadAtaque;
                if (at.unidad.velocidadVsEscudo > 0 && target.escudoActual > 0) {
                    at.unidad.velocidadAtaque *= (1 + at.unidad.velocidadVsEscudo);
                    if (!at.unidad.comboVsEscudoActivo) at.unidad.comboVsEscudoActivo = true;
                }

                let crit = at.unidad.critGuaranteed || (Math.random() < (at.unidad.pokemon.critRate || 0.25));
                if (crit && typeof playSonidoCritico === 'function') playSonidoCritico();

                let daño;
                let usarEspecial = at.unidad.ataqueEspecial > at.unidad.ataque;
                if (at.unidad.ultiTragamisilActiva) usarEspecial = true;
                let multiplicadorCrit = crit ? 1.5 : 1;
                // ⚠️ NO volver a multiplicar por bonusAttack: `at.unidad.ataque`
                // y `ataqueEspecial` ya incluyen bonusAttack/bonusSpAttack y
                // bonusDamage (Unidad.actualizarStats).
                let dañoExtraMaxHp = 0;
                let indiceMovimientoActivo = (at.unidad.movimientoActivo === 'secundario' && at.unidad.movSecundarioDesbloqueado) ? 1 : 0;

                // 🆕 METRÓNOMO (fix): +4% daño de movimiento por ataque básico
                // (máx. 20 stacks = +80%). Antes esta bonificación se multiplicaba
                // sobre `bonusMoveDamage` en CADA básico, acumulándose de forma
                // exponencial (llegaba a 22.844 de daño). Ahora solo se guarda el
                // multiplicador en `metronomoBonus` y se aplica una vez en
                // movAplicarDaño (sustituye, no acumula).
                if (at.unidad.objetos && at.unidad.objetos.includes("Metrónomo") && !usarEspecial) {
                    metronomoGlobalStacks = Math.min(metronomoGlobalStacks + 1, METRONOMO_MAXIMO);
                    const multiplicadorMetronomo = 1 + metronomoGlobalStacks * METRONOMO_BONUS_POR_ATAQUE;
                    const aliados = at.lado === 'player' ? jugadores : rivales;
                    for (const aliado of aliados) {
                        if (aliado && aliado.hp > 0 && !aliado.muerto) {
                            aliado.metronomoBonus = multiplicadorMetronomo;
                        }
                    }
                }

                if (at.unidad.dañoPorcentajeMaxHP > 0 && !usarEspecial) dañoExtraMaxHp = Math.floor(at.unidad.maxHp * at.unidad.dañoPorcentajeMaxHP);
                if (at.unidad.dañoPorcentajeMaxHPObjetivo > 0 && !usarEspecial) dañoExtraMaxHp += Math.floor(target.maxHp * at.unidad.dañoPorcentajeMaxHPObjetivo);
                // 🌿 Planta nivel 5+: los ataques básicos añaden un % del HP
                // máximo propio como daño extra (1%).
                if (at.unidad.maxHpDamage > 0) dañoExtraMaxHp += Math.floor(at.unidad.maxHp * at.unidad.maxHpDamage);

                if (at.unidad.cargaGolpes > 0) {
                    at.unidad.golpesAcumulados++;
                    if (at.unidad.golpesAcumulados >= at.unidad.cargaGolpes) {
                        at.unidad.cargaActiva = true;
                        at.unidad.bonusDamage *= (1 + at.unidad.cargaDaño);
                        at.unidad.actualizarStats();
                        at.unidad.golpesAcumulados = 0;
                        (window.CreativeMovLab?.timeout || setTimeout)(() => { at.unidad.cargaActiva = false; at.unidad.bonusDamage /= (1 + at.unidad.cargaDaño); at.unidad.actualizarStats(); }, 3000);
                    }
                }
                if (at.unidad.comboAtaques > 0) {
                    at.unidad.comboContador++;
                    if (at.unidad.comboContador >= at.unidad.comboAtaques && !at.unidad.comboActivo) {
                        at.unidad.comboActivo = true;
                        at.unidad.bonusAttackSpeed *= (1 + at.unidad.comboVelocidad);
                        at.unidad.actualizarStats();
                        at.unidad.comboContador = 0;
                        (window.CreativeMovLab?.timeout || setTimeout)(() => { at.unidad.comboActivo = false; at.unidad.bonusAttackSpeed /= (1 + at.unidad.comboVelocidad); at.unidad.actualizarStats(); }, at.unidad.comboDuracion * 1000);
                    }
                }
                // 🆕 FIX: "Seguro Debilidad" es un objeto DEFENSIVO (reduce el daño
                // recibido y acumula stacks al ser golpeado, ver Unidad.recibirDaño).
                // Antes se mutaba bonusDamage del atacante en cada básico y nunca se
                // revertía, multiplicando su daño de forma exponencial. Eliminado.

                // 🥊 Lucha: el +340% del nivel 5-6 solo afecta al DAÑO DE
                // ATAQUE BÁSICO (no al Ataque general ni a los movimientos).
                const multBasicoLucha = at.unidad.basicAttackDamageMultiplier || 1;
                if (usarEspecial) {
                    let baseDamage = ((at.unidad.ataqueEspecial * multiplicadorCrit) * multBasicoLucha) + dañoExtraMaxHp;
                    let reduccion = target.defensaEspecial / (target.defensaEspecial + (window.DEFENSA_K || 100));
                    daño = Math.max(1, Math.floor(baseDamage * (1 - reduccion)));
                    // 🧠 Psíquico nivel 6: los stacks de daño de movimiento se
                    // acumulan al USAR un movimiento (ver más abajo), no con
                    // los ataques básicos.
                } else {
                    let baseDamage = ((at.unidad.ataque * multiplicadorCrit) * multBasicoLucha) + dañoExtraMaxHp;
                    let reduccion = target.defensa / (target.defensa + (window.DEFENSA_K || 100));
                    daño = Math.max(1, Math.floor(baseDamage * (1 - reduccion)));
                }

                const hpAntes = target.hp;
                if (window.DEBUG_COMBATE_LOG) {
                    addConsoleMessage(
                        `⚔️ BÁSICO ${at.unidad.pokemon.nombre} → ${target.pokemon.nombre}: ${daño}` +
                        `${crit ? ' CRIT' : ''}${usarEspecial ? ' ESP' : ''} ` +
                        `(${Math.round(hpAntes)}→${Math.round(Math.max(0, hpAntes - daño))}/${target.maxHp} HP)`,
                        'battle'
                    );
                }

                if (at.unidad.ultiTragamisilActiva) daño = Math.floor(daño * at.unidad.ultiTragamisilDaño);
                at.unidad.velocidadAtaque = velocidadAtaqueOriginal;
                at.unidad.comboVsEscudoActivo = false;
                // 🥊 Lucha: cada ataque básico aumenta su Velocidad de Ataque
                // (niveles 2-4; a nivel 5+ la sinergia deja de subirla).
                if (at.unidad.attackSpeedPerBasic > 0) {
                    at.unidad.bonusAttackSpeed += at.unidad.attackSpeedPerBasic;
                    at.unidad.actualizarStats();
                }
                at.unidad.damageDealt += daño;
                actualizarCopiaEstadisticas(at.unidad, 'damageDealt', daño);

                let origenPos = obtenerPosicionUnidadActual(at.unidad);
                mostrarAnimacionAtaquePokemon(
                    { elemento: origenPos.elemento, unidad: at.unidad },
                    { x: pos.x, y: pos.y, elemento: pos.elemento, unidad: target },
                    daño, crit, at.unidad.areaDamage, usarEspecial, esMelee
                );

                // Todos los básicos a distancia usan mostrarProyectilBasico (Cramorant
                // incluye su tornado de Vendaval, también con Tragamisil activa).
                if (!esMelee && origenPos.elemento && pos.elemento && typeof mostrarProyectilBasico === 'function') {
                    mostrarProyectilBasico(at.unidad, target, origenPos.elemento, pos.elemento);
                }

                if (at.unidad.esZacian && at.unidad.metalClaw && Math.random() < 0.3) {
                    let otrosObjetivos = vivos.filter(o => o !== target);
                    if (otrosObjetivos.length > 0) {
                        let segundoTarget = otrosObjetivos[Math.floor(Math.random() * otrosObjetivos.length)];
                        let posSegundo = obtenerPosicionUnidadActual(segundoTarget);
                        let dañoGarra = Math.floor(daño * 0.6);
                        at.unidad.damageDealt += dañoGarra;
                        actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoGarra);
                        segundoTarget.recibirDaño(dañoGarra, at.unidad, true);
                        mostrarNumeroDaño(posSegundo.x, posSegundo.y, dañoGarra, false);
                        animarUnidadDaño(posSegundo.elemento);
                        if (posSegundo.elemento) actualizarBarraVidaPokemon(posSegundo.elemento, segundoTarget.hp, segundoTarget.maxHp, dañoGarra, segundoTarget);
                    }
                }

                // 🍃 ROWLET - HOJA AFILADA: durante 8s los ataques básicos disparan
                // un proyectil adicional a otro oponente (mismo daño que el básico).
                if (at.unidad._hojaAfiladaActiva && performance.now() < (at.unidad._hojaAfiladaFin || 0)) {
                    const listaRivalesHoja = (at.lado === 'player') ? rivales : jugadores;
                    const otrosHoja = listaRivalesHoja.filter(o => o && o !== target && o.hp > 0 && !o.muerto);
                    if (otrosHoja.length > 0) {
                        const objetivoHoja = otrosHoja[Math.floor(Math.random() * otrosHoja.length)];
                        const posHoja = obtenerPosicionUnidadActual(objetivoHoja);
                        const dañoHojaExtra = daño;
                        at.unidad.damageDealt += dañoHojaExtra;
                        actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoHojaExtra);
                        const murioHojaExtra = objetivoHoja.recibirDaño(dañoHojaExtra, at.unidad, true);
                        if (typeof mostrarNumeroDaño === 'function' && posHoja) mostrarNumeroDaño(posHoja.x, posHoja.y, dañoHojaExtra, false, objetivoHoja.escudoActual > 0, usarEspecial);
                        if (posHoja && posHoja.elemento) {
                            animarUnidadDaño(posHoja.elemento);
                            actualizarBarraVidaPokemon(posHoja.elemento, objetivoHoja.hp, objetivoHoja.maxHp, dañoHojaExtra, objetivoHoja);
                            if (typeof mostrarProyectilBasico === 'function' && origenPos && origenPos.elemento) {
                                mostrarProyectilBasico(at.unidad, objetivoHoja, origenPos.elemento, posHoja.elemento);
                            }
                        }
                        if (murioHojaExtra || objetivoHoja.hp <= 0) {
                            objetivoHoja.muerto = true;
                            if (posHoja && posHoja.elemento) ocultarUnidadMuerta(posHoja.elemento);
                            addConsoleMessage(`💀 ${objetivoHoja.pokemon.nombre} MURIÓ (recibió ${Math.round(objetivoHoja.damageTaken)} daño total)`, 'battle');
                        }
                    }
                }

                // ============================================================
                // 🛡️ ROCA DEL REY
                // ============================================================
                if (at.unidad.reduceDefense > 0) {
                    const yaTieneDebuffFisico = target._debuffDefFisica && performance.now() < target._debuffDefFisicaFin;
                    if (!yaTieneDebuffFisico) {
                        const defOriginal = target.defensa;
                        const defReducida = Math.max(0, Math.floor(defOriginal * (1 - at.unidad.reduceDefense)));
                        target._debuffDefFisica = true;
                        target._debuffDefFisicaFin = performance.now() + (at.unidad.duracionReduccion * 1000);
                        target._debuffDefFisicaOriginal = defOriginal;
                        target.defensa = defReducida;
                    } else {
                        target._debuffDefFisicaFin = performance.now() + (at.unidad.duracionReduccion * 1000);
                    }
                    if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(target, at.unidad.duracionReduccion, 'fisica');
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                    if (target._debuffDefFisicaTimerId) clearTimeout(target._debuffDefFisicaTimerId);
                    target._debuffDefFisicaTimerId = (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!target || target.hp <= 0 || target.muerto) return;
                        target.defensa = target._debuffDefFisicaOriginal;
                        target._debuffDefFisica = false;
                        target._debuffDefFisicaFin = 0;
                        target._debuffDefFisicaOriginal = null;
                        target._debuffDefFisicaTimerId = null;
                        target._iconoEscudoRotoFin = 0;
                        target._iconoEscudoRotoTipo = null;
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }, at.unidad.duracionReduccion * 1000);
                }

                // ============================================================
                // 🛡️ CUCHARA PECULIAR
                // ============================================================
                if (at.unidad.reduceSpDefense > 0) {
                    const yaTieneDebuffEsp = target._debuffDefEsp && performance.now() < target._debuffDefEspFin;
                    if (!yaTieneDebuffEsp) {
                        const defEspOriginal = target.defensaEspecial;
                        const defEspReducida = Math.max(0, Math.floor(defEspOriginal * (1 - at.unidad.reduceSpDefense)));
                        target._debuffDefEsp = true;
                        target._debuffDefEspFin = performance.now() + (at.unidad.duracionReduccion * 1000);
                        target._debuffDefEspOriginal = defEspOriginal;
                        target.defensaEspecial = defEspReducida;
                    } else {
                        target._debuffDefEspFin = performance.now() + (at.unidad.duracionReduccion * 1000);
                    }
                    if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(target, at.unidad.duracionReduccion, 'especial');
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                    if (target._debuffDefEspTimerId) clearTimeout(target._debuffDefEspTimerId);
                    target._debuffDefEspTimerId = (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!target || target.hp <= 0 || target.muerto) return;
                        target.defensaEspecial = target._debuffDefEspOriginal;
                        target._debuffDefEsp = false;
                        target._debuffDefEspFin = 0;
                        target._debuffDefEspOriginal = null;
                        target._debuffDefEspTimerId = null;
                        target._iconoEscudoRotoFin = 0;
                        target._iconoEscudoRotoTipo = null;
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }, at.unidad.duracionReduccion * 1000);
                }

                // --- Veneno, maldición, muerte ---
                if (at.unidad.poisonInfinite && at.unidad.pokemon.tipos && at.unidad.pokemon.tipos.includes("Veneno") && target && target.hp > 0 && !target.muerto && !target.inmuneImpedimentos) {
                    const dañoVenenoBase = 20;
                    const duracion = at.unidad.poisonStackable ? 999 : 5;
                    if (!target.poisonStacks) target.poisonStacks = [];
                    target.poisonStacks.push({ daño: dañoVenenoBase, tiempoRestante: duracion, tick: 1 });
                }
                if (at.unidad.maldicionDaño > 0) {
                    target.maldicionObjetivo = at.unidad;
                    let dañoMaldicion = Math.floor(target.maxHp * at.unidad.maldicionDaño);
                    target.hp = Math.max(0, target.hp - dañoMaldicion);
                    target.damageTaken += dañoMaldicion;
                    actualizarCopiaEstadisticas(target, 'damageTaken', dañoMaldicion);
                    let curacionMaldicion = Math.floor(dañoMaldicion * at.unidad.maldicionCuracion);
                    at.unidad.healingDone += curacionMaldicion;
                    actualizarCopiaEstadisticas(at.unidad, 'healingDone', curacionMaldicion);
                    at.unidad.hp = Math.min(at.unidad.maxHp, at.unidad.hp + curacionMaldicion);
                    if (at.unidad.maldicionRadio > 0) {
                        let otros = objetivos.filter(o => o !== target && o.hp > 0 && !o.muerto);
                        for (let otro of otros) {
                            let dañoArea = Math.floor(otro.maxHp * at.unidad.maldicionDaño * 0.5);
                            otro.hp = Math.max(0, otro.hp - dañoArea);
                            otro.damageTaken += dañoArea;
                            actualizarCopiaEstadisticas(otro, 'damageTaken', dañoArea);
                        }
                    }
                }

                let murio = target.recibirDaño(daño, at.unidad, true);
                if (murio) {
                    target.muerto = true;
                    if (pos.elemento) ocultarUnidadMuerta(pos.elemento);
                    addConsoleMessage(`💀 ${target.pokemon.nombre} MURIÓ (recibió ${Math.round(target.damageTaken)} daño total)`, 'battle');
                }
                if (at.unidad._golpeDoble && !murio) {
                    at.unidad.damageDealt += daño;
                    actualizarCopiaEstadisticas(at.unidad, 'damageDealt', daño);
                    const murioDoble = target.recibirDaño(daño, at.unidad, true);
                    if (typeof mostrarNumeroDaño === 'function') mostrarNumeroDaño(pos.x, pos.y - 10, daño, crit, target.escudoActual > 0, usarEspecial);
                    animarUnidadDaño(pos.elemento);
                    if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, target.hp, target.maxHp, daño, target);
                    if (murioDoble) { target.muerto = true; if (pos.elemento) ocultarUnidadMuerta(pos.elemento); }
                }
                if (at.unidad.ultiTragamisilActiva && at.unidad.ultiTragamisilRebote) {
                    const otrosObjetivos = vivos.filter(o => o !== target && o.hp > 0 && !o.muerto);
                    if (otrosObjetivos.length > 0) {
                        let masCercano = null, distMin = Infinity;
                        if (typeof movObtenerPosicionGlobal === 'function') {
                            const posTarget = movObtenerPosicionGlobal(target);
                            for (let otro of otrosObjetivos) {
                                const posOtro = movObtenerPosicionGlobal(otro);
                                if (!posTarget || !posOtro) continue;
                                const d = Math.abs(posTarget.fila - posOtro.fila) + Math.abs(posTarget.col - posOtro.col);
                                if (d < distMin) { distMin = d; masCercano = otro; }
                            }
                        }
                        if (!masCercano) masCercano = otrosObjetivos[0];
                        if (masCercano) {
                            // El original solo dice "bounce once" (sin reducción) → el rebote hace el mismo daño.
                            window.vfxFamilias?.start('tragamisil-rebote', at.unidad, masCercano, [], { origen: target });
                            const dañoRebote = daño;
                            const posRebote = obtenerPosicionUnidadActual(masCercano);
                            at.unidad.damageDealt += dañoRebote;
                            actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoRebote);
                            const murioRebote = masCercano.recibirDaño(dañoRebote, at.unidad, true);
                            if (typeof mostrarNumeroDaño === 'function') mostrarNumeroDaño(posRebote.x, posRebote.y, dañoRebote, false, masCercano.escudoActual > 0, usarEspecial);
                            if (murioRebote || masCercano.hp <= 0) {
                                masCercano.muerto = true;
                                if (posRebote.elemento) ocultarUnidadMuerta(posRebote.elemento);
                                addConsoleMessage(`💀 ${masCercano.pokemon.nombre} MURIÓ (recibió ${Math.round(masCercano.damageTaken)} daño total)`, 'battle');
                            } else if (posRebote.elemento) {
                                actualizarBarraVidaPokemon(posRebote.elemento, masCercano.hp, masCercano.maxHp, dañoRebote, masCercano);
                            }
                        }
                    }
                }
                // 🔮 Hoopa - Truco: con el Anillo Interdimensional activo, cuando
                // Hoopa realiza un ataque básico se replica otro ataque básico
                // desde el Anillo (el aliado que lo lleva)
                if (at.unidad._anilloTrucoAliado && at.unidad._anilloTrucoHasta && performance.now() < at.unidad._anilloTrucoHasta) {
                    try {
                        const aliadoAnillo = at.unidad._anilloTrucoAliado;
                        if (aliadoAnillo && aliadoAnillo.hp > 0 && !aliadoAnillo.muerto) {
                            let objetivoAnillo = target;
                            if (!objetivoAnillo || objetivoAnillo.hp <= 0 || objetivoAnillo.muerto) {
                                const vivosAnillo = (at.lado === 'player' ? rivales : jugadores).filter(o => o && o.hp > 0 && !o.muerto);
                                if (vivosAnillo.length > 0) {
                                    const posAliadoAnillo = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(aliadoAnillo) : null;
                                    vivosAnillo.sort((a, b) => {
                                        const pa = movObtenerPosicionGlobal(a), pb = movObtenerPosicionGlobal(b);
                                        if (!posAliadoAnillo || !pa || !pb) return 0;
                                        const da = Math.abs(pa.fila - posAliadoAnillo.fila) + Math.abs(pa.col - posAliadoAnillo.col);
                                        const db = Math.abs(pb.fila - posAliadoAnillo.fila) + Math.abs(pb.col - posAliadoAnillo.col);
                                        return da - db;
                                    });
                                    objetivoAnillo = vivosAnillo[0];
                                } else {
                                    objetivoAnillo = null;
                                }
                            }
                            if (objetivoAnillo) {
                                const dañoAnillo = daño;
                                const posAnillo = obtenerPosicionUnidadActual(objetivoAnillo);
                                const replica=window.vfxFamilias?.start('hoopa-replica',at.unidad,objetivoAnillo,[],{origen:aliadoAnillo});
                                if (!replica && typeof movMostrarLineaProyectil === 'function') {
                                    movMostrarLineaProyectil(aliadoAnillo, objetivoAnillo, 'rgba(168, 85, 247, 0.95)', 300);
                                }
                                at.unidad.damageDealt += dañoAnillo;
                                actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoAnillo);
                                const murioAnillo = objetivoAnillo.recibirDaño(dañoAnillo, at.unidad, true);
                                if (typeof mostrarNumeroDaño === 'function' && posAnillo) {
                                    mostrarNumeroDaño(posAnillo.x, posAnillo.y - 10, dañoAnillo, false, objetivoAnillo.escudoActual > 0, usarEspecial);
                                }
                                if (posAnillo && posAnillo.elemento && typeof animarUnidadDaño === 'function') animarUnidadDaño(posAnillo.elemento);
                                if (murioAnillo || objetivoAnillo.hp <= 0) {
                                    objetivoAnillo.muerto = true;
                                    if (posAnillo && posAnillo.elemento) ocultarUnidadMuerta(posAnillo.elemento);
                                    addConsoleMessage(`💀 ${objetivoAnillo.pokemon.nombre} MURIÓ (recibió ${Math.round(objetivoAnillo.damageTaken)} daño total)`, 'battle');
                                } else if (posAnillo && posAnillo.elemento) {
                                    actualizarBarraVidaPokemon(posAnillo.elemento, objetivoAnillo.hp, objetivoAnillo.maxHp, dañoAnillo, objetivoAnillo);
                                }
                            }
                        }
                    } catch (e) { }
                }
                if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, target.hp, target.maxHp, daño, target);

                if (target && target.esZacian) {
                    mostrarEfectoImpacto(pos.x, pos.y, crit, at.unidad.areaDamage);
                    mostrarNumeroDaño(pos.x, pos.y - 20, daño, crit);
                    actualizarBarrasZacian();
                }
                if (murio) {
                    // 🌑 Aura de Miedo: cada enemigo eliminado por tu equipo
                    // otorga 1 stack (no hace falta que el que mate sea de
                    // Tipo Siniestro; solo que el equipo tenga Siniestro 2+).
                    const auraActiva = (at.lado === 'enemy')
                        ? !!window._auraMiedoActivaEnemigo
                        : !!window._auraMiedoActivaJugador;
                    if (auraActiva) {
                        if (at.lado === 'enemy') {
                            window.enemyFearAuraStacks = (window.enemyFearAuraStacks || 0) + 1;
                        } else {
                            fearAuraStacks++;
                            window.fearAuraStacks = fearAuraStacks;
                        }

                        // 🌑 El bonus de Aura de los Siniestro del lado se
                        // actualiza AL INSTANTE al cruzar 5/15/25/40/60.
                        const stacksAura = (at.lado === 'enemy')
                            ? (window.enemyFearAuraStacks || 0)
                            : fearAuraStacks;
                        const bonusAura = (typeof calcularFearAuraBonus === 'function')
                            ? calcularFearAuraBonus(stacksAura) : 0;
                        const listaAura = (at.lado === 'enemy') ? rivales : jugadores;
                        for (const u of listaAura) {
                            if (u && u.fearAura) {
                                u.fearAuraAttackBonus = bonusAura;
                                u.actualizarStats();
                            }
                        }

                        // 🌑 Refrescar el panel de sinergias: el contador del
                        //    Aura de Miedo (fila de Siniestro) cambia de tramo.
                        if (typeof window.actualizarPanelSinergias === 'function') {
                            (window.CreativeMovLab?.timeout || setTimeout)(function () { window.actualizarPanelSinergias(); }, 60);
                        }

                        if (window.DEBUG_COMBATE) {
                            console.log(`😨 Aura de Miedo (${at.lado}) → jugador=${fearAuraStacks}, rival=${window.enemyFearAuraStacks} (${at.unidad.pokemon.nombre} mató a ${target.pokemon.nombre})`);
                        }

                        if (typeof actualizarCartaSinergia === 'function') {
                            setTimeout(() => actualizarCartaSinergia(), 100);
                        }
                    }
                }
                if (murio && at.lado === 'player') {
                    for (let aliado of jugadores) {
                        if (aliado !== at.unidad && aliado.iraDaño > 0 && !aliado.iraActiva) {
                            aliado.iraAliadosCaidos++;
                            aliado.iraActiva = true;
                            aliado.bonusDamage *= (1 + aliado.iraDaño);
                            aliado.bonusAttackSpeed *= (1 + aliado.iraVelocidad);
                            aliado.actualizarStats();
                        }
                    }
                }
                if (at.unidad.invulnerablePorcentaje > 0 && !at.unidad.invulnerableUsado && at.unidad.hp / at.unidad.maxHp < at.unidad.invulnerablePorcentaje) {
                    at.unidad.invulnerableActivo = true;
                    at.unidad.invulnerableUsado = true;
                    at.unidad.bonusDamageReduction *= 0.01;
                    at.unidad.actualizarStats();
                    (window.CreativeMovLab?.timeout || setTimeout)(() => { at.unidad.invulnerableActivo = false; at.unidad.bonusDamageReduction /= 0.01; at.unidad.actualizarStats(); }, at.unidad.invulnerableDuracion * 1000);
                }

                // --- Energía / ultis / movimientos ---
                let energiaGanada = 2 + Math.floor(Math.random() * 4);
                if (at.unidad.velocidadAtaque > 0.9) {
                    let bonusVelocidad = Math.floor((at.unidad.velocidadAtaque - 0.9) * 10);
                    energiaGanada += Math.min(bonusVelocidad, 4);
                } else if (at.unidad.velocidadAtaque < 0.6) {
                    energiaGanada = Math.max(1, energiaGanada - 1);
                }
                if (crit) energiaGanada += 3;
                if (at.unidad.extraMoveGauge > 0) energiaGanada += Math.floor(at.unidad.extraMoveGauge / 2);
                if (at.unidad.extraEnergyPerAttack > 0) energiaGanada += at.unidad.extraEnergyPerAttack;
                if (at.unidad.objetos) {
                    for (let obj of at.unidad.objetos) {
                        if (obj === "Pañuelo Elección") energiaGanada += 4;
                        if (obj === "Colgante Carga") energiaGanada += 2;
                    }
                }
                // ❄️ Martillo Hielo (Tinkatuff/Tinkaton): no puede recuperar la barra de movimientos
                if (at.unidad._sinRecuperacionEnergiaHasta && performance.now() < at.unidad._sinRecuperacionEnergiaHasta) {
                    energiaGanada = 0;
                }
                energiaGanada = Math.min(energiaGanada, 15);
                let nuevaEnergia = at.unidad.energy + energiaGanada;
                let ultiDisparada = false;

                const tieneDiscoReal = at.unidad.objetos && at.unidad.objetos.some(o => {
                    const obj = window.OBJETOS && window.OBJETOS[o];
                    return obj && obj.efecto && obj.efecto.esDiscoUlti;
                });
                const tieneDiscoVirtualZacian = at.unidad.esZacian && at.unidad.behemothBlade === true;
                if (!tieneDiscoReal && !tieneDiscoVirtualZacian && at.unidad.tieneDiscoUlti) {
                    at.unidad.tieneDiscoUlti = false;
                    at.unidad.ultiCarga = 0; at.unidad.ultiLista = false; at.unidad._ultiAvisada = false;
                }
                if (at.unidad.tieneDiscoUlti && at.unidad._ultiCargadaAntesDelAtaque && !window.movEstadoBloqueo?.(at.unidad,true)) {
                    const ultiData = window.ULTIS_POKEMON && window.ULTIS_POKEMON[at.unidad.pokemon.nombre];
                    if (ultiData) {
                        if (ultiData.esDeInicio && at.unidad._ultiDeInicioLanzada) {
                            at.unidad.ultiCarga = 0; at.unidad.ultiLista = false;
                        } else {
                            const nombreSlug = ultiData.id ? ultiData.id : ultiData.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().replace(/\s+/g, '-');
                                                        const ultiFunc = window.ULTIS_REGISTRO && window.ULTIS_REGISTRO[nombreSlug];
                            if (ultiFunc && typeof ultiFunc.ejecutar === 'function') {
                                if (typeof aplicarFactorUlti === 'function') aplicarFactorUlti(at.unidad, nombreSlug, at.unidad.nivel);
                                try {
                                    const aliadosVivosUlti = (at.lado === 'player' ? jugadores : rivales).filter(u => u && u.hp > 0 && !u.muerto);
                                    const enemigosVivosUlti = (at.lado === 'player' ? rivales : jugadores).filter(u => u && u.hp > 0 && !u.muerto);

                                    // 🆕 GRITO DEL POKÉMON ANTES DE LA ULTI
                                    const spriteIdGrito = at.unidad.spriteIdAlternativo || at.unidad.pokemon.spriteId || at.unidad.pokemon.id;
                                    if (typeof playPokemonCry === 'function' && spriteIdGrito) {
                                        try { playPokemonCry(spriteIdGrito); } catch (e) {}
                                    }

                                    const resultado = ultiFunc.ejecutar(at.unidad, target, { enemigos: enemigosVivosUlti, aliados: aliadosVivosUlti, esJugador: at.lado === 'player' });
                                    if (resultado !== false) {
                                        ultiDisparada = true;
                                        at.unidad.ultiCarga = 0; at.unidad.ultiLista = false; at.unidad._ultiAvisada = false;
                                        addConsoleMessage(`⚡ ¡${at.unidad.pokemon.nombre} usa su ULTIMATE!`, 'battle');
                                    }
                                } catch (e) { console.error('❌ Error ejecutando ulti:', e); }
                            }
                        }
                    }
                }

                const tieneDiscoRealCarga = at.unidad.objetos && at.unidad.objetos.some(o => {
                    const obj = window.OBJETOS && window.OBJETOS[o];
                    return obj && obj.efecto && obj.efecto.esDiscoUlti;
                });
                const tieneDiscoVirtualZacianCarga = at.unidad.esZacian && at.unidad.behemothBlade === true;
                if (!tieneDiscoRealCarga && !tieneDiscoVirtualZacianCarga && at.unidad.tieneDiscoUlti) {
                    at.unidad.tieneDiscoUlti = false; at.unidad.ultiCarga = 0; at.unidad.ultiLista = false; at.unidad._ultiAvisada = false;
                }
                if (at.unidad.tieneDiscoUlti && !ultiDisparada && !at.unidad.ultiLista) {
                    const ultiDataCarga = window.ULTIS_POKEMON && window.ULTIS_POKEMON[at.unidad.pokemon.nombre];
                    const esDeInicioYaLanzada = ultiDataCarga && ultiDataCarga.esDeInicio && at.unidad._ultiDeInicioLanzada;
                    const hojaAfiladaActiva = at.unidad._hojaAfiladaActiva === true;
                    const tyranitarBerserkActivo = at.unidad._tyranitarBerserkActivo === true;
                    if (ultiDataCarga && ultiDataCarga.carga && !esDeInicioYaLanzada && !hojaAfiladaActiva && !tyranitarBerserkActivo) {
                        at.unidad.ultiCarga = Math.min(at.unidad.ultiCarga + 1, ultiDataCarga.carga);
                        if (at.unidad.ultiCarga >= ultiDataCarga.carga) {
                            at.unidad.ultiLista = true;
                            if (!at.unidad._ultiAvisada) { at.unidad._ultiAvisada = true; addConsoleMessage(`⚡ ${at.unidad.pokemon.nombre} tiene su ULTI lista!`, 'battle'); }
                        }
                        const posAtkCarga = obtenerPosicionUnidadActual(at.unidad);
                        if (posAtkCarga && posAtkCarga.elemento) {
                            const ultiFillEl = posAtkCarga.elemento.querySelector('.ulti-fill');
                            if (ultiFillEl) {
                                const pct = Math.min(100, (at.unidad.ultiCarga / ultiDataCarga.carga) * 100);
                                ultiFillEl.style.width = pct + '%';
                                if (at.unidad.ultiLista) {
                                    ultiFillEl.style.background = 'linear-gradient(90deg, #fbbf24, #fde68a, #fbbf24)';
                                    ultiFillEl.style.boxShadow = '0 0 12px rgba(251,191,36,0.9), 0 0 20px rgba(251,191,36,0.5)';
                                    ultiFillEl.style.animation = 'pulseUlti 1s ease-in-out infinite';
                                }
                            }
                        }
                    }
                }

                const silenciado = window.movEstadoBloqueo?.(at.unidad,true);
                if (!at.objetivoManual && nuevaEnergia >= at.unidad.energyGauge && !ultiDisparada && !silenciado) {
                    let movimientoEjecutado = false;
                    if (typeof ejecutarMovimiento === 'function') {
                        try {
                            let indiceMov = 0, saltarMovimiento = false;
                            if (at.unidad.esZacian) {
                                const movZacian = at.unidad.zacianMovimiento || "basico";
                                if (movZacian === "basico") saltarMovimiento = true; else indiceMov = 0;
                            }
                            if (saltarMovimiento) {
                                movimientoEjecutado = true; at.unidad.energy = 0;
                            } else {
                                const aliadosVivos = (at.lado === 'player' ? jugadores : rivales).filter(u => u && u.hp > 0 && !u.muerto);
                                const enemigosVivos = (at.lado === 'player' ? rivales : jugadores).filter(u => u && u.hp > 0 && !u.muerto);
                                let indiceMovFinal = indiceMov;
                                if (indiceMov === 0 && at.unidad.movimientoActivo === 'secundario' && at.unidad.movSecundarioDesbloqueado) indiceMovFinal = indiceMovimientoActivo;
                                movimientoEjecutado = ejecutarMovimiento(at.unidad, target, indiceMovFinal, enemigosVivos, aliadosVivos);
                            }
                        } catch (err) { console.error("❌ Error en ejecutarMovimiento:", err); movimientoEjecutado = false; }
                    }
                    if (!movimientoEjecutado) {
                        let dañoExtra = Math.floor(at.unidad.ataqueEspecial * 0.6);
                        if (at.unidad.objetos) {
                            for (let obj of at.unidad.objetos) { if (obj === "Gafas Especiales") dañoExtra = Math.floor(dañoExtra * 1.4); }
                        }
                        addConsoleMessage(`💥 ${at.unidad.pokemon.nombre} usa MOVIMIENTO ESPECIAL! (+${dañoExtra} daño)`, 'battle');
                        at.unidad.damageDealt += dañoExtra;
                        actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoExtra);
                        mostrarNumeroDaño(pos.x, pos.y - 30, dañoExtra, true, target.escudoActual > 0, true);
                        animarUnidadDaño(pos.elemento);
                        let murioExtra = target.recibirDaño(dañoExtra, at.unidad);
                        if (murioExtra) { target.muerto = true; if (pos.elemento) ocultarUnidadMuerta(pos.elemento); }
                        if (pos.elemento) actualizarBarraVidaPokemon(pos.elemento, target.hp, target.maxHp, dañoExtra, target);
                    }
                    // ☄️ Eevee nivel 6: Lluvia de Meteoros al USAR un movimiento
                    if (movimientoEjecutado
                        && at.unidad.pokemon && at.unidad.pokemon.tipos
                        && at.unidad.pokemon.tipos.includes("Eevee")) {
                        try {
                            const sinAtacante = (at.lado === 'player')
                                ? getSinergiasActivas()
                                : getSinergiasActivasEnemigo();
                            const eevee = (sinAtacante && sinAtacante.types) ? sinAtacante.types["Eevee"] : null;
                            if (eevee && eevee.nivel >= 6 && eevee.bonus && eevee.bonus.meteorShower) {
                                const enemigosVivos = (at.lado === 'player' ? rivales : jugadores)
                                    .filter(u => u && u.hp > 0 && !u.muerto);
                                _lanzarLluviaMeteoros(at.lado, enemigosVivos);
                            }
                        } catch (e) { }
                    }

                    // 🌿 Planta nivel 5+: los movimientos añaden un % del HP
                    // máximo del atacante como daño de Atq. Esp. (una vez por
                    // movimiento, mitigado por la Def. Esp. del objetivo).
                    if (movimientoEjecutado && at.unidad.moveMaxHpDamage > 0 && target && target.hp > 0) {
                        try {
                            const extraRaw = at.unidad.maxHp * at.unidad.moveMaxHpDamage;
                            const spDefObj = target.defensaEspecial || 0;
                            const redSp = spDefObj / (spDefObj + (window.DEFENSA_K || 100));
                            const dañoMaxHp = Math.max(1, Math.floor(extraRaw * (1 - redSp)));
                            at.unidad.damageDealt += dañoMaxHp;
                            actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoMaxHp);
                            const posExtra = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(target) : null;
                            if (posExtra) {
                                if (typeof mostrarNumeroDaño === 'function') mostrarNumeroDaño(posExtra.x, posExtra.y - 20, dañoMaxHp, false, target.escudoActual > 0, true);
                                if (posExtra.elemento && typeof animarUnidadDaño === 'function') animarUnidadDaño(posExtra.elemento);
                            }
                            const murioExtra = target.recibirDaño(dañoMaxHp, at.unidad);
                            if (murioExtra) { target.muerto = true; if (posExtra && posExtra.elemento && typeof ocultarUnidadMuerta === 'function') ocultarUnidadMuerta(posExtra.elemento); }
                            if (posExtra && posExtra.elemento) actualizarBarraVidaPokemon(posExtra.elemento, target.hp, target.maxHp, dañoMaxHp, target);
                        } catch (e) { }
                    }

                    // 🧠 Psíquico nivel 6: +15% daño de movimiento POR USO
                    // (máx. 10 stacks). Se aplica a los movimientos siguientes,
                    // nunca a los ataques básicos.
                    if (movimientoEjecutado
                        && at.unidad.pokemon && at.unidad.pokemon.tipos
                        && at.unidad.pokemon.tipos.includes("Psíquico")) {
                        try {
                            const sinAtacante = (at.lado === 'player')
                                ? getSinergiasActivas()
                                : getSinergiasActivasEnemigo();
                            const psyAtacante = sinAtacante && sinAtacante.types ? sinAtacante.types["Psíquico"] : null;
                            const stackPct = (psyAtacante && psyAtacante.bonus) ? psyAtacante.bonus.moveDamageStack : 0;
                            if (stackPct > 0) {
                                const maxStacks = at.unidad.moveDamageMaxStacks || 10;
                                at.unidad.moveDamageStacks = Math.min((at.unidad.moveDamageStacks || 0) + 1, maxStacks);
                                at.unidad.psychicMoveDamageBonus = 1 + at.unidad.moveDamageStacks * stackPct;
                                addConsoleMessage(`🧠 ${at.unidad.pokemon.nombre}: +${Math.round(stackPct * 100)}% daño de movimiento (${at.unidad.moveDamageStacks}/${maxStacks})`, 'battle');
                            }
                        } catch (e) { }
                    }
                    if (at.unidad.escudoAllyPorcentaje > 0) {
                        let aliados = at.lado === 'player' ? jugadores : rivales;
                        let aliadoMasDebil = aliados.filter(a => a && a.hp > 0 && !a.muerto && a !== at.unidad).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
                        if (aliadoMasDebil) {
                            let escudo = Math.floor(at.unidad.maxHp * at.unidad.escudoAllyPorcentaje);
                            window.EscudosEsfera?.fuente(aliadoMasDebil, "barrier");
                            aliadoMasDebil.escudoActual = (aliadoMasDebil.escudoActual || 0) + escudo;
                            let posAliado = obtenerPosicionUnidadActual(aliadoMasDebil);
                            if (posAliado && posAliado.elemento) actualizarBarraVidaPokemon(posAliado.elemento, aliadoMasDebil.hp, aliadoMasDebil.maxHp, 0, aliadoMasDebil);
                        }
                    }
                    at.unidad.energy = 0;
                    at.unidad.energiaLista = false;
                    if (origenPos.elemento) {
                        let energyFill = origenPos.elemento.querySelector('.energy-fill');
                        if (energyFill) {
                            energyFill.classList.remove('full');
                            energyFill.style.transition = 'none';
                            energyFill.style.width = '100%';
                            energyFill.style.boxShadow = '0 0 20px rgba(255,255,255,0.85), 0 0 40px rgba(255,255,255,0.55)';
                            void energyFill.offsetWidth;
                            (window.CreativeMovLab?.timeout || setTimeout)(() => { energyFill.style.transition = 'width 0.35s ease, box-shadow 0.35s ease'; energyFill.style.width = '0%'; energyFill.style.boxShadow = ''; }, 200);
                        }
                    }
                    if (at.unidad.esZacian) actualizarBarrasZacian();
                } else {
                    at.unidad.energy = at.objetivoManual ? Math.min(at.unidad.energyGauge,nuevaEnergia) : nuevaEnergia;
                    if (origenPos.elemento) actualizarBarraEnergia(origenPos.elemento, at.unidad.energy, at.unidad.energyGauge);
                    if (at.unidad.esZacian) actualizarBarrasZacian();
                }

                if (at.unidad.lifesteal > 0) {
                    let curacion = Math.floor(daño * at.unidad.lifesteal);
                    at.unidad.hp = Math.min(at.unidad.maxHp, at.unidad.hp + curacion);
                    at.unidad.healingDone += curacion;
                    actualizarCopiaEstadisticas(at.unidad, 'healingDone', curacion);
                    let posAtacante = obtenerPosicionUnidadActual(at.unidad);
                    if (posAtacante.elemento) actualizarBarraVidaPokemon(posAtacante.elemento, at.unidad.hp, at.unidad.maxHp, 0, at.unidad);
                    if (at.unidad.esZacian) actualizarBarrasZacian();
                }
                if (at.unidad.areaDamage) {
                    let otrosObjetivos = vivos.filter(o => o !== target);
                    for (let otro of otrosObjetivos) {
                        let dañoArea = Math.floor(daño * 0.5);
                        at.unidad.damageDealt += dañoArea;
                        actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoArea);
                        let posOtro = obtenerPosicionUnidadActual(otro);
                        mostrarNumeroDaño(posOtro.x, posOtro.y, dañoArea, false, otro.escudoActual > 0, usarEspecial);
                        animarUnidadDaño(posOtro.elemento);
                        let murioOtro = otro.recibirDaño(dañoArea, at.unidad);
                        if (murioOtro) { otro.muerto = true; if (posOtro.elemento) ocultarUnidadMuerta(posOtro.elemento); }
                        if (posOtro.elemento) actualizarBarraVidaPokemon(posOtro.elemento, otro.hp, otro.maxHp, dañoArea, otro);
                    }
                }

                // 💕 TINKATUFF - BESITO Y A MIMIR: ataques básicos potenciados,
                // dañan a todos los enemigos cercanos (radio 1 alrededor del objetivo)
                if (at.unidad._besitoMimirActivo && (!at.unidad._besitoMimirHasta || performance.now() < at.unidad._besitoMimirHasta)) {
                    try {
                        const posTGlobalBes = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(target) : null;
                        const listaRivalesBes = (at.lado === 'player') ? rivales : jugadores;
                        if (posTGlobalBes && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                            const enemigosCercaBes = [];
                            const vivosBes = listaRivalesBes.filter(o => o && o.hp > 0 && !o.muerto && o !== target);
                            for (const c of movCasillasEnArea(posTGlobalBes, 1)) {
                                const u = movUnidadEnPosicion(c, vivosBes);
                                if (u && !enemigosCercaBes.includes(u)) enemigosCercaBes.push(u);
                            }
                            window.vfxFamilias?.start('besito-mimir-basico', at.unidad, target, enemigosCercaBes);
                            for (const otro of enemigosCercaBes) {
                                const dañoAreaBes = Math.max(1, Math.floor(daño * 0.50));
                                at.unidad.damageDealt += dañoAreaBes;
                                actualizarCopiaEstadisticas(at.unidad, 'damageDealt', dañoAreaBes);
                                const posOtroBes = obtenerPosicionUnidadActual(otro);
                                if (typeof mostrarNumeroDaño === 'function' && posOtroBes) mostrarNumeroDaño(posOtroBes.x, posOtroBes.y, dañoAreaBes, false, otro.escudoActual > 0, usarEspecial);
                                const murioOtroBes = otro.recibirDaño(dañoAreaBes, at.unidad);
                                if (posOtroBes && posOtroBes.elemento) {
                                    animarUnidadDaño(posOtroBes.elemento);
                                    actualizarBarraVidaPokemon(posOtroBes.elemento, otro.hp, otro.maxHp, dañoAreaBes, otro);
                                }
                                if (murioOtroBes || otro.hp <= 0) {
                                    otro.muerto = true;
                                    if (posOtroBes && posOtroBes.elemento) ocultarUnidadMuerta(posOtroBes.elemento);
                                }
                            }
                        }
                    } catch (e) {}
                }

                at.unidad._ultimoAtaque = performance.now();
                if (ordenLab?.tipo === 0 && at.unidad === ordenLab.a) basicoLabEjecutado = true;
                actualizarBarrasZacian();
                // 🆕 Hit-stop: los críticos o golpes muy fuertes hacen una pausa breve
                // para que el impacto "pese" visualmente.
                const hitStopMs = (crit || daño >= 180) ? 45 : 0;
                await _esperarCombate((ATTACK_DELAY_ACTUAL * 1000) + hitStopMs);

                let jugadoresVivosCheck = jugadores.filter(j => j.hp > 0 && !j.muerto);
                let rivalesVivosCheck = rivales.filter(r => r.hp > 0 && !r.muerto);
                if (jugadoresVivosCheck.length === 0 || rivalesVivosCheck.length === 0) break;
            }

            // --- Burn: 1 tick por segundo, usando el % de cada unidad ---
            burnAccumulator += TICK_INTERVAL;
            if (burnAccumulator >= 1) {
                burnAccumulator -= 1;
                // 🔥 Cada 2 s, una llama sobre cada Pokémon quemado
                burnVisualCounter++;
                if (burnVisualCounter % 2 === 0) {
                    try {
                        for (const u of jugadores) {
                            if (!u || u.hp <= 0 || u.muerto || !(u.burnDamage > 0)) continue;
                            const pos = obtenerPosicionUnidadActual(u);
                            if (typeof mostrarLlamaQuemaduraUnidad === 'function') mostrarLlamaQuemaduraUnidad(pos.x, pos.y);
                        }
                    } catch (e) { }
                }
                for (let j of jugadores) {
                    if (j.hp > 0 && !j.muerto && j.burnDamage > 0) {
                        let dañoQuemadura = j.aplicarQuemadura(j.burnDamage);
                        if (dañoQuemadura > 0) {
                            let posJ = obtenerPosicionUnidadActual(j);
                            mostrarNumeroDaño(posJ.x, posJ.y - 30, dañoQuemadura, false, false, false, posJ.elemento || null);
                            if (posJ.elemento) actualizarBarraVidaPokemon(posJ.elemento, j.hp, j.maxHp, dañoQuemadura, j);
                            if (j.esZacian) actualizarBarrasZacian();
                            if (j.hp <= 0) { j.muerto = true; if (posJ.elemento) ocultarUnidadMuerta(posJ.elemento); }
                        }
                    }
                }
                for (let r of rivales) {
                    if (r.hp > 0 && !r.muerto && r.burnDamage > 0) {
                        let dañoQuemadura = r.aplicarQuemadura(r.burnDamage);
                        if (dañoQuemadura > 0) {
                            let posR = obtenerPosicionUnidadActual(r);
                            mostrarNumeroDaño(posR.x, posR.y - 30, dañoQuemadura, false, false, false, posR.elemento || null);
                            if (posR.elemento) actualizarBarraVidaPokemon(posR.elemento, r.hp, r.maxHp, dañoQuemadura, r);
                            if (r.hp <= 0) { r.muerto = true; if (posR.elemento) ocultarUnidadMuerta(posR.elemento); }
                        }
                    }
                }
            }

            if (tickCounter % COMBAT_CONFIG.STATS_REFRESH_TICKS === 0) actualizarStatsEnVivo(jugadores, rivales);

            for (let j of jugadores) {
                if (j.hp <= 0 && !j._deathLogged) {
                    j._deathLogged = true;
                    if (!_esLab && j.equipo === 'player' && typeof sumarSemillasPorCaido === 'function') sumarSemillasPorCaido(j, 'player');
                    j.ultiCarga = 0; j.ultiLista = false; j._ultiAvisada = false;
                }
            }
            for (let r of rivales) {
                if (r.hp <= 0 && !r._deathLogged) {
                    r._deathLogged = true;
                    if (!_esLab && window.modoDosJugadores && r.equipo === 'enemy' && typeof sumarSemillasPorCaido === 'function') sumarSemillasPorCaido(r, 'enemy');
                    r.ultiCarga = 0; r.ultiLista = false; r._ultiAvisada = false;
                }
            }

            if (_esLab) { if (basicoLabEjecutado) lab.estado("Ataque básico ejecutado."); lab.refrescar(); }
            let jugadoresVivos = jugadores.filter(j => j.hp > 0 && !j.muerto);
            let rivalesVivos = rivales.filter(r => r.hp > 0 && !r.muerto);
            if (jugadoresVivos.length === 0 || rivalesVivos.length === 0) {
                break;
            }
            await _esperarCombate(TICK_INTERVAL * 1000);
        }

                // ==== Fin del combate ====
        const duracionReal = _tiempoCombateTranscurrido();
        // 🎁 Se guarda lo que quedaba en la ronda en el instante en que el
        //    combate termina (el valor que mostraba el reloj). La tienda de
        //    recompensa de la ronda 1 PvE reanuda la cuenta atrás desde aquí,
        //    sin descontarle los segundos del panel de resultado/celebración.
        try { window._restanteRondaAlTerminarCombate = Math.max(1, Math.ceil(LIMITE_COMBATE_SEG - duracionReal)); } catch (e) { }
        addConsoleMessage(`⏱️ Combate terminado en ${duracionReal.toFixed(1)}s (tick=${tickCounter})`, 'battle');
        if (typeof ocultarTimerCombate === 'function') ocultarTimerCombate();
        clearInterval(_combatTimerInterval);
        if (!_partidaVigente() || _cancelarReplay()) return;
        actualizarStatsEnVivo(jugadores, rivales);
        if (window.statsCombateEnVivo) window.statsCombateEnVivo.activo = false;

        // Antes de la celebración: cancelar vínculos, proyectiles y zonas de ataque.
        limpiarVfxFinCombate();

        if (_esLab) return;

        // ============================================================
        // 🆕 FIX PvE: detectar si es ronda PvE
        // ============================================================
        // `esPvE` se usa más abajo para:
        //   - aplicar recompensas PvE (aplicarRecompensasPvE)
        //   - saltarse la reducción de HP en PvE
        //   - saltarse mostrarReaccionEnemigo en PvE
        //   - pasar `esPvE` a ejecutarFinDeRonda(victoria, esPvE)
        //
        // Si esta línea falta, salta:
        //   ReferenceError: esPvE is not defined
        // ============================================================
        const esPvE = window.enRondaPvE === true;

        let victoria = false;
        let jugadoresVivosFinal = jugadores.filter(j => j.hp > 0 && !j.muerto);
        let rivalesVivosFinal = rivales.filter(r => r.hp > 0 && !r.muerto);
        if (jugadoresVivosFinal.length > 0 && rivalesVivosFinal.length === 0) {
            victoria = true;
        } else if (jugadoresVivosFinal.length === 0 && rivalesVivosFinal.length > 0) {
            victoria = false;
        } else if (jugadoresVivosFinal.length === 0 && rivalesVivosFinal.length === 0) {
            victoria = false;
        } else if (tickCounter >= MAX_TICKS) {
            victoria = jugadoresVivosFinal.length > rivalesVivosFinal.length;
        } else {
            victoria = jugadoresVivosFinal.length > 0;
        }

        for (let i = 0; i < equipoCompletoJugador.length; i++) {
            let copia = equipoCompletoJugador[i];
            let original = jugadores.find(j => j.pokemon.id === copia.pokemon.id && j.baseId === copia.baseId);
            if (original) {
                copia.damageDealt = original.damageDealt || 0;
                copia.damageTaken = original.damageTaken || 0;
                copia.healingDone = original.healingDone || 0;
                copia.damageBlocked = original.damageBlocked || 0;
                copia.hp = original.hp || 0;
                copia.muerto = original.muerto || false;
            }
        }
        for (let i = 0; i < equipoCompletoEnemigo.length; i++) {
            let copia = equipoCompletoEnemigo[i];
            let original = rivales.find(r => r.pokemon.id === copia.pokemon.id && r.baseId === copia.baseId);
            if (original) {
                copia.damageDealt = original.damageDealt || 0;
                copia.damageTaken = original.damageTaken || 0;
                copia.healingDone = original.healingDone || 0;
                copia.damageBlocked = original.damageBlocked || 0;
                copia.hp = original.hp || 0;
                copia.muerto = original.muerto || false;
            }
        }

        // El espectador reproduce equipos del servidor, no juega una segunda
        // partida. El resultado verdadero llegará a través del ranking.
        if (_esReplayEspectador) return;

        if (window._modoOnline) {
            window._onlineResultadoRonda = {
                ronda: fase, victoria,
                vivas: jugadoresVivosFinal.length
            };
        }
        let interes = getInteres();
        let rachaBonus = getRachaBonus();

        // 🆕 BALANCE TFT: daño base + 1 por unidad viva del ganador
        let daño;
        if (victoria) {
            daño = getDañoRealPorDerrota(jugadoresVivosFinal.length);
        } else {
            daño = getDañoRealPorDerrota(rivalesVivosFinal.length);
        }

        // PvE: las rondas PvE SÍ dan oro (misma fórmula que PvP: base 5 +
        // interés + victoria + racha); la ronda 1 es la única sin oro.
        // `_pveSinFanfarria` solo decide si se muestra el letrero de resultado.
        const _pveSinFanfarria = (esPvE === true && fase > 1);

        // Monetaria extra de las unidades (solo al ganar y fuera de la ronda 1)
        let _monedaExtraTotal = 0;
        if (victoria && fase > 1) {
            for (let j of jugadores) {
                if (j.monedaExtra > 0 && !j.muerto) {
                    _monedaExtraTotal += j.monedaExtra;
                    addConsoleMessage('\u{1F48E} ' + j.pokemon.nombre + ' gana ' + j.monedaExtra + ' moneda extra!', 'buy');
                }
            }
        }

        // Economía de fin de ronda (misma fórmula que antes, ahora en config.js)
        const _ecoRonda = calcularGananciaOro(fase, oro, victoria, racha, esPvE, _monedaExtraTotal);
        let gananciaReal = _ecoRonda.ganancia;
        if (fase <= 1) {
            addConsoleMessage('\u{1F4B0} Ronda 1: sin recompensa de oro (fase de arranque)', 'info');
        }
                // 🆕 GUARDAR RESULTADOS PARA EL RANKING
        // 🏅 Hasta que no se simulen los combates del resto de rivales, el
        // ranking no debe enseñar el ✔/✖ ni el -X de esta ronda (se vería
        // solo el tuyo y el de tu rival, con el resto sin resultado).
        window._rankingResultadosListos = false;
        window._ultimaVictoriaJugador = victoria;
        window._ultimoDanoRecibidoJugador = victoria ? 0 : daño;
        // ---------------------------------------

        const _oroAntesGanancia = oro;
        oro += gananciaReal;

        // La moneda se anima cuando termine la presentación del resultado.

        if (window.modoDosJugadores && fase > 1) {
            const interesEnemigo = Math.min(3, Math.floor(enemyGold / 10));
            const rachaEnemigoNum = -racha;
            const rachaEnemigo = rachaEnemigoNum >= 5 ? 3 : rachaEnemigoNum >= 3 ? 2 : rachaEnemigoNum >= 2 ? 1 : rachaEnemigoNum <= -4 ? 2 : rachaEnemigoNum <= -2 ? 1 : 0;
            const ingresoEnemigo = 5 + interesEnemigo + (!victoria ? 1 : 0) + rachaEnemigo;
            enemyGold += ingresoEnemigo;
            addConsoleMessage(`👥 Enemigo: +${ingresoEnemigo}💰`, 'enemy');
        }

        // ============================================================
        // 🆕 FIX PvE: si es ronda PvE, delegar todo a pve.js
        // ============================================================
                if (esPvE) {
            // Aplicar recompensas del monstruo (oro, tiendas, HP si pierdes)
            if (typeof aplicarRecompensasPvE === 'function') {
                aplicarRecompensasPvE(fase, victoria);
            }

            // 💰 Oro de la ronda PvE (ya sumado a `oro` arriba)
            if (gananciaReal > 0) {
                addConsoleMessage(victoria
                    ? `🎉 VICTORIA PvE! +${gananciaReal}💰`
                    : `💰 +${gananciaReal} oro de la ronda PvE`, victoria ? 'success' : 'info');
            }

            // 🆕 FIX BUG 2: Resetear el flag de compra también en PvE.
            // Así al terminar la PvE y entrar en la siguiente ronda PvP,
            // la tienda de objetos (si toca) se abre correctamente.
            objetoCompradoEstaRonda = false;
            enemyObjetoCompradoEstaRonda = false;
            sonidoObjetosReproducido = false;

            // Mantener el monstruo y sus cartas hasta cerrar la presentación.

        }

        if (zacianUnidad) {
            const zacianEnJuego = jugadores.find(j => j && j.esZacian);
            if (zacianEnJuego) {
                // 🩹 Zacian se cura al terminar el combate: la ronda siguiente
                // debe empezar al máximo (antes arrastraba el daño y salía
                // a media vida).
                zacianUnidad.hp = zacianUnidad.maxHp;
                zacianUnidad.energy = zacianEnJuego.energy || 0;
                actualizarBarrasZacian();
            } else {
                zacianUnidad.hp = 0; zacianUnidad.energy = 0; actualizarBarrasZacian();
                for (let i = 0; i < tablero.length; i++) { if (tablero[i] && tablero[i].esZacian) { tablero[i] = null; break; } }
                zacianUnidad = null; zacianNivel = 0;
            }
        }
        if (window.zacianEnemigoUnidad) {
            const zacianEnJuegoEnemigo = rivales.find(r => r && r.esZacian);
            if (zacianEnJuegoEnemigo) {
                window.zacianEnemigoUnidad.hp = zacianEnJuegoEnemigo.hp;
                window.zacianEnemigoUnidad.energy = zacianEnJuegoEnemigo.energy || 0;
            } else {
                window.zacianEnemigoUnidad.hp = 0; window.zacianEnemigoUnidad.energy = 0;
                for (let i = 0; i < enemyBoard.length; i++) { if (enemyBoard[i] && enemyBoard[i].esZacian) { enemyBoard[i] = null; break; } }
                window.zacianEnemigoUnidad = null;
            }
        }

                // ============================================================
        // FIN DE COMBATE - Delegar toda la coreografía al orquestador
        // ============================================================

                registrarEstadisticasCombate(jugadores, rivales, victoria, duracion);
        // Guardar el resultado antes de avanzar la ronda o mostrar el final.
        if (!_esSandbox && !_esTutorial && !_esReplayEspectador) {
            try {
                const segundos = typeof partidaTimerInicio === 'number'
                    ? (performance.now() - partidaTimerInicio) / 1000 : null;
                window.HistorialPartidas?.registrarCombate(fase, window.postCombateData, segundos);
            }
            catch (e) { console.warn('[HISTORIAL] Estadísticas de ronda:', e); }
        }

        // 🆕 FIX: guardar el rival que acaba de combatir para que el
        // panel de datos lo muestre en la SIGUIENTE ronda (antes de
        // que empiece el combate nuevo).
        window.rivalAnterior = window.rivalActual
            ? {
                nombre: window.rivalActual.nombre,
                avatar: window.rivalActual.avatar,
                esMonstruo: window.rivalActual.esMonstruo || false
            }
            : null;

        // ============================================================
        // 🎁 RECOMPENSA PvE (1 jugador): al caer el último monstruo de
        //    CUALQUIER ronda PvE (1, 6, 12, 18...) la cuenta atrás de la
        //    ronda sigue visible y corriendo (también durante el panel de
        //    resultado y la celebración). Al llegar a 0 se abre la tienda de
        //    recompensa (3 Pokémon en la ronda 1 · objetos en las demás) y la
        //    ronda pasa a la siguiente con su tienda ya abierta automáticamente.
        // ============================================================
        const _recompensaPvE = esPvE === true && victoria === true
            && window.modoDosJugadores !== true && window._modoOnline !== true
            && window.modoCreativo !== true && window.modoTutorial !== true
            && typeof window.iniciarCuentaAtrasRecompensaPvE === 'function';
        if (_recompensaPvE) {
            const _restanteAlTerminar = Math.max(1, Math.ceil(LIMITE_COMBATE_SEG - duracionReal));
            window._restanteRondaAlTerminarCombate = _restanteAlTerminar;
            try { window.iniciarCuentaAtrasRecompensaPvE(_restanteAlTerminar); } catch (e) { }
        }

        if (typeof pararMusicaCombate === 'function') pararMusicaCombate();

        // Una fanfarria y una celebración por batalla, también en PvE.
        // Las cartas siguen siendo las del combate, incluso cuando gana el monstruo.
        const _tipoMusica = (window.modoDosJugadores || victoria) ? 'victoria' : 'derrota';
        window._resultadoMusicalCombate = _tipoMusica;
        if (_tipoMusica === 'victoria') playVictoriaSound();
        else playDerrotaSound();

        // La presentación y la música comparten el mismo comienzo.
        let _resultadoCerrado = Promise.resolve();
        const _rivalResultado = window.rivalActual;
        if (!_pveSinFanfarria) {
            const _hayReaccion = !esPvE && !_esSandbox && !window.modoDosJugadores;
            const _despedida = _hayReaccion && victoria && enemyHealth - daño <= 0;
            // Los últimos 350 ms corresponden al cierre del overlay.
            const duracionMs = _esSandbox ? 3800 : _combatirDuracionMusicaResultado() - 350;
            _resultadoCerrado = new Promise(resolve => {
                mostrarResultadoCombate(victoria, gananciaReal, daño, racha, function(normal) {
                    if (normal !== false && _partidaVigente() && !_esSandbox && gananciaReal > 0 && typeof animarMonedaTienda === 'function') {
                        (window.CreativeMovLab?.timeout || setTimeout)(function () { if (_partidaVigente()) animarMonedaTienda(gananciaReal, _oroAntesGanancia); }, 300);
                    }
                    resolve();
                }, _esSandbox, { duracionMs, despedida: _despedida });
            });
        }

        // El HUD limpia la sesión anterior al abrirse. Arrancar los efectos
        // DESPUÉS de montar el HUD, en el mismo turno que la música.
        const _celebracionCerrada = _esSandbox ? Promise.resolve() :
            _combatirCelebrarGanadores({
                batallaId: _batallaId, jugadores, rivales, jugadoresIndices, rivalesIndices,
                jugadoresVivosFinal, rivalesVivosFinal, victoria,
                fase: (typeof fase !== 'undefined') ? fase : 1
            }, _combatirDuracionMusicaResultado());

        // 🧪 SANDBOX: en modo creativo no se avanza ronda, no se abre la
        // tienda y no se toca el torneo. Se restaura el estado y se deja
        // el mismo tablero para poder repetir el combate.
        if (_esSandbox) {
            await _resultadoCerrado;
            if (!_partidaVigente()) return;

            // 🧪 Rondas ficticias: cada combate en creativo cuenta para la
            // racha igual que en una partida normal (victoria → suma o pasa a
            // positiva; derrota → resta o pasa a negativa), así se puede
            // probar el panel de rachas y los tramos de oro extra.
            if (victoria) {
                racha = racha > 0 ? racha + 1 : 1;
            } else {
                racha = racha < 0 ? racha - 1 : -1;
            }
            addConsoleMessage(`🧪 Sandbox: racha actual ${racha > 0 ? '+' : ''}${racha}`, 'info');

            if (_sandboxEstado) {
                vidaJugador = _sandboxEstado.vidaJugador;
                enemyHealth = _sandboxEstado.enemyHealth;
                oro = _sandboxEstado.oro;
                victorias = _sandboxEstado.victorias;
                experiencia = _sandboxEstado.experiencia;
                nivelJugador = _sandboxEstado.nivelJugador;
                fase = _sandboxEstado.fase;
                ronda = _sandboxEstado.ronda;
                enemyLevel = _sandboxEstado.enemyLevel;
                enemyGold = _sandboxEstado.enemyGold;
                enemyWinStreak = _sandboxEstado.enemyWinStreak;
                enemyLossStreak = _sandboxEstado.enemyLossStreak;
            }

            window._ultimaVictoriaJugador = undefined;
            window._ultimoDanoRecibidoJugador = 0;
            window._rankingResultadosListos = true;
            window._ultimoRivalCombatido = null;

            document.body.classList.remove('celebrando');
            document.querySelectorAll('.board-cell.muerto').forEach(cell => { cell.style.display = ''; });
            document.querySelectorAll('.salto-victoria').forEach(cell => {
                cell.classList.remove('salto-victoria');
                cell.style.animationDelay = '';
            });

            // Desbloquear arrastre antes de regenerar las casillas del laboratorio.
            if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
            if (typeof restaurarPosicionesOriginales === 'function') restaurarPosicionesOriginales();
            if (typeof aplicarSinergias === 'function') aplicarSinergias();
            if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
            if (typeof renderizar === 'function') renderizar();

            window.jugadores = null;
            window.rivales = null;
            window.jugadoresIndices = null;
            window.rivalesIndices = null;

            combateFinalizado = true;
            addConsoleMessage('🧪 Sandbox: combate terminado. Puedes repetirlo con los mismos equipos.', 'info');
            return;
        }

        if (window.rivalActual && window.rivalActual.nombre) {
            window._ultimoRivalCombatido = window.rivalActual.nombre;
        }

        if (!esPvE) {
            if (victoria) {
                enemyWinStreak = 0; enemyLossStreak++;
                racha = racha > 0 ? racha + 1 : 1;
                victorias++;
                const hpVisible = window._modoOnline && typeof _hudVidaRivalVisual === 'function' ? _hudVidaRivalVisual() : enemyHealth;
                enemyHealth = Math.max(0, enemyHealth - daño);
                const hpResultado = Math.max(0, hpVisible - (window._modoOnline && window.rivalActual && window.rivalActual.fantasma ? 0 : daño));
                addConsoleMessage(`🎉 VICTORIA! +${gananciaReal}💰 (${hpResultado} HP enemigo)`, 'success');

                // 🆕 El resultado del rival se registra abajo, después del
                // if/else de victoria/derrota. Antes el bloque estaba dentro
                // del `if (victoria)` y su rama "el jugador perdió" era
                // inalcanzable: el rival nunca sumaba la victoria.
                                    } else {
                enemyLossStreak = 0; enemyWinStreak++;
                racha = racha < 0 ? racha - 1 : -1;
                if (_esTutorial) {
                    // 🎓 En el tutorial no se pierde HP ni se acaba la partida:
                    // el jugador puede repetir el combate con calma.
                    addConsoleMessage('🎓 Tutorial: combate perdido, pero no pierdes HP. ¡Pruébalo otra vez!', 'info');
                } else {
                    vidaJugador = Math.max(0, vidaJugador - daño);
                    addConsoleMessage(`💀 DERROTA! -${daño} HP (${vidaJugador} HP restantes)`, 'error');

                    // El orquestador mostrará Game Over una sola vez, después del panel.
                    if (vidaJugador <= 0) addConsoleMessage(`💀 ¡GAME OVER! Has sido derrotado en ronda ${fase}`, 'error');
                }

                let expExtra = 0;
                for (let u of tablero) {
                    if (u && !u.esArticuno && u.objetos && u.objetos.includes("Huevo Suerte")) { expExtra = 2; break; }
                }
                if (expExtra > 0) {
                    experiencia += expExtra;
                    addConsoleMessage(`🥚 Huevo Suerte: +${expExtra} EXP extra por derrota!`, 'level');
                    checkSubirNivel();
                }
            }
        }

        // 🆕 FIX TORNEO: registrar el resultado del rival en el torneo.
        // Se hace fuera del if/else para que cuente tanto si ganas como si
        // pierdes. Antes la rama "el jugador perdió" estaba anidada dentro
        // del `if (victoria)` y nunca se ejecutaba.
        if (!esPvE && window.torneoRivales && window.rivalActual) {
            const rivalEnTorneo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
            if (rivalEnTorneo) {
                if (victoria) {
                    // 🆕 Proteger contra un enemyHealth inválido: si no es un
                    // número, conservar el HP anterior en vez de dejar NaN
                    // (la fila del ranking se quedaba sin número/barra).
                    const hpFinal = Number(enemyHealth);
                    rivalEnTorneo.vida = Number.isFinite(hpFinal)
                        ? Math.max(0, hpFinal)
                        : rivalEnTorneo.vida;
                    if (rivalEnTorneo.vida <= 0) rivalEnTorneo.eliminado = true;
                    rivalEnTorneo.derrotas = (rivalEnTorneo.derrotas || 0) + 1;
                    rivalEnTorneo.racha = (rivalEnTorneo.racha || 0) < 0
                        ? (rivalEnTorneo.racha || 0) - 1
                        : -1;
                } else {
                    rivalEnTorneo.victorias = (rivalEnTorneo.victorias || 0) + 1;
                    rivalEnTorneo.racha = (rivalEnTorneo.racha || 0) > 0
                        ? (rivalEnTorneo.racha || 0) + 1
                        : 1;
                }

                // 🏅 Reflejar en el ranking el resultado de ESTE combate,
                // igual que se hace con los rivales simulados:
                //   - si el rival pierde: ✖ y el daño que se lleva (-X)
                //   - si el rival gana: ✔ y sin daño
                rivalEnTorneo._estadoRonda = victoria ? 'loss' : 'win';
                rivalEnTorneo._danoRonda = victoria ? daño : null;
            }

            // 🏆 ¿Era el último rival vivo? Entonces la victoria total debe
            // salir ya, sin dejar varios segundos la pantalla del rival.
            if (window.torneoRivales && window.torneoRivales.length > 0) {
                window._torneoTerminado = !window.torneoRivales.some(r => !r.eliminado);
            }
        }

        if (!esPvE && typeof mostrarReaccionEnemigo === 'function') {
            // 💬 La reacción del rival aparece cuando el panel de resultado ya
            //    ha mostrado la pérdida de vida (~2,15 s). Es solo visual: la
            //    fase, las recompensas y el reloj del juego no se retrasan.
            const _reducidoReaccion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            if (_pveSinFanfarria) {
                mostrarReaccionEnemigo(victoria);
            } else {
                (window.CreativeMovLab?.timeout || setTimeout)(function () {
                    try { if (_partidaVigente()) mostrarReaccionEnemigo(victoria, _rivalResultado); } catch (e) { }
                }, _reducidoReaccion ? 400 : 2150);
            }
        }

        // Esperar al panel y a la fanfarria (si no hubo celebración, por
        // ejemplo en empate o movimiento reducido). No reiniciar el reloj antes.
        await Promise.all([_resultadoCerrado, _celebracionCerrada, typeof esperarFinMusicaResultado === 'function'
            ? esperarFinMusicaResultado() : Promise.resolve()]);
        if (!_partidaVigente()) return;

        if (esPvE) {
            if (typeof limpiarMonstruoPvE === 'function') limpiarMonstruoPvE();
            if (_pveSinFanfarria && gananciaReal > 0 && typeof animarMonedaTienda === 'function') {
                animarMonedaTienda(gananciaReal, _oroAntesGanancia);
            }
            if (vidaJugador <= 0) {
                combateFinalizado = true;
                liberarEstadoCombate();
                gameOver();
                return;
            }
        }

        // 🏆 Logros de combate (victorias, PvE, daño/curación, intocable...)
        if (typeof Logros !== 'undefined') {
            Logros.evento('combate_fin', {
                victoria: victoria,
                esPvE: esPvE,
                estadisticas: window.statsCombateEnVivo
            });
        }

        experiencia += 4;
        let coste = getExpNecesaria();
        while (experiencia >= coste && coste > 0 && nivelJugador < CONFIG.NIVEL_MAXIMO) {
            experiencia -= coste;
            nivelJugador++;
            coste = getExpNecesaria();
            playSonidoSubirNivel();
            addConsoleMessage(`⬆️ ¡NIVEL ${nivelJugador}! 🎉`, 'level');
            if (typeof Logros !== 'undefined') Logros.evento('nivel', { nivel: nivelJugador });
            if (Number(nivelJugador) === 5 || Number(nivelJugador) === 8) {
                if (typeof darDiscoDefinitivo === 'function') darDiscoDefinitivo();
            }
        }

        // 👥 Modo 2 jugadores: el jugador inactivo (lado enemigo) también
        // gana 4 XP por ronda y sube de nivel de forma equivalente.
        if (window.modoDosJugadores === true) {
            const primInactivo = window.primerTurnoJugador || 1;
            const numInactivo = (primInactivo === 1) ? 2 : 1;
            const nombreInactivo = (numInactivo === 1)
                ? (window.nombreJugador && String(window.nombreJugador).trim() ? window.nombreJugador : 'Jugador 1')
                : (window.nombreJugador2 && String(window.nombreJugador2).trim() ? window.nombreJugador2 : 'Jugador 2');

            enemyExperiencia += 4;
            let costeEnemy = (enemyLevel < CONFIG.NIVEL_MAXIMO) ? CONFIG.COSTES_NIVEL[enemyLevel - 1] : 0;
            while (enemyExperiencia >= costeEnemy && costeEnemy > 0 && enemyLevel < CONFIG.NIVEL_MAXIMO) {
                enemyExperiencia -= costeEnemy;
                enemyLevel++;
                costeEnemy = (enemyLevel < CONFIG.NIVEL_MAXIMO) ? CONFIG.COSTES_NIVEL[enemyLevel - 1] : 0;
                playSonidoSubirNivel();
                addConsoleMessage(`⬆️ ${nombreInactivo} ¡NIVEL ${enemyLevel}! 🎉`, 'level');

                // 💿 Disco Definitivo al llegar a nivel 5 u 8 (igual que el jugador activo)
                if (Number(enemyLevel) === 5 || Number(enemyLevel) === 8) {
                    if (typeof enemyBaulObjetos === 'undefined') enemyBaulObjetos = [];
                    if (enemyBaulObjetos.length >= CONFIG.MAX_BAUL) {
                        addConsoleMessage(`⚠️ ¡Baúl de ${nombreInactivo} lleno! El Disco Definitivo no cabe.`, 'error');
                    } else {
                        enemyBaulObjetos.push("Disco Definitivo");
                        addConsoleMessage(`💿 ${nombreInactivo} consiguió un DISCO DEFINITIVO! (Nivel ${enemyLevel})`, 'fusion');
                        if (typeof playSonidoEvolucion === 'function') playSonidoEvolucion();
                    }
                }
            }
        }

        // ============================================================
        // 🎁 RECOMPENSA PvE: al eliminar al último monstruo la ronda sigue.
        // La cuenta atrás ya viene corriendo desde el final del combate; se
        // abre la tienda de recompensa (3 Pokémon en la ronda 1; objetos en
        // las rondas 6, 12, 18...) y al llegar a 0 la ronda pasa a la
        // siguiente (y su tienda se abre automáticamente).
        // ============================================================
        if (_recompensaPvE && typeof window.presentarRecompensaPvE === 'function') {
            // ⏱️ Solo se usa si la cuenta atrás no llegó a iniciarse al terminar
            //    el combate (mínimo 10 s para que la tienda sea usable).
            const _restanteGuardado = Number(window._restanteRondaAlTerminarCombate);
            const _restanteRonda = Math.max(10, (Number.isFinite(_restanteGuardado) && _restanteGuardado > 0)
                ? _restanteGuardado
                : Math.ceil(LIMITE_COMBATE_SEG - _tiempoCombateTranscurrido()));
            // Rondas PvE 6, 12, 18...: la recompensa es la tienda de OBJETOS
            // (los de la ronda siguiente, que es ronda de objetos).
            const _recompensaObjetos = Number(fase) > 1;
            const _nombrePvE = (typeof MONSTRUOS_PVE !== 'undefined' && MONSTRUOS_PVE && MONSTRUOS_PVE[fase] && MONSTRUOS_PVE[fase].nombre)
                ? MONSTRUOS_PVE[fase].nombre : `Ronda ${fase}`;
            addConsoleMessage(_recompensaObjetos
                ? `🎁 ${_nombrePvE} derrotado: tienda de recompensa de objetos`
                : `🎁 Ronda 1 PvE superada: tienda de recompensa de 3 Pokémon`, 'shop');
            // El combate ya terminó: se libera el estado (combatiendo=false) para
            // poder abrir y usar la tienda de recompensa mientras corre la cuenta atrás.
            if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
            await window.presentarRecompensaPvE(_restanteRonda, { mostrarObjetos: _recompensaObjetos });
            if (!_partidaVigente()) return;
        }

        fase++;
ronda = fase;
// 🛒 La recompensa PvE de 3 Pokémon ya se entrega en la ronda 1: la ronda 2
//    usa la tienda normal de 4 Pokémon (se abre automáticamente, sin compra
//    obligatoria ni cierre forzado tras la primera compra).
if (fase === 2 && window.modoDosJugadores !== true && window._modoOnline !== true
    && window.modoCreativo !== true && window.modoTutorial !== true
    && typeof tiendaRonda2Comprada !== 'undefined') tiendaRonda2Comprada = true;
// 🆕 FIX: NO pintar el header aquí. El número de ronda se actualiza
//         cuando arranca la música de previa (reanudarFondoPreparacion
//         / reanudarMusicaPreparacion → actualizarContadorRondaVisual).
//         Mientras tanto el header sigue mostrando la ronda anterior.
// (nada de faseStatsNumEl aquí)

                // 🆕 FIX: ya no ocultamos el contador de ronda; debe estar siempre visible
        // if (typeof ocultarContadorRonda === 'function') ocultarContadorRonda();

                // 🆕 FIX: siempre resetear al empezar una ronda nueva,
        // no solo si fase > 2. Si no, la IA queda bloqueada para siempre
        // después de la ronda 2.
        if (fase !== 2) window.enemyComproEnRonda2 = false;
        if (!primerCombateRealizado) primerCombateRealizado = true;
        if (!enemyPrimerCombateRealizado) enemyPrimerCombateRealizado = true;

                // 👥 En 2P no hay rondas PvE: siempre PvP entre J1 y J2.
                const esPvEProximaRonda = (window.modoDosJugadores !== true
                    && typeof esRondaPvE === 'function'
                    && esRondaPvE(fase));
        // El monstruo de la siguiente ronda se crea en ejecutarFinDeRonda,
        // una vez simulado el torneo, nunca con un timeout sobre la celebración.
        if (!esPvEProximaRonda) {
            if (typeof generarTiendaEnemigo === 'function') generarTiendaEnemigo();
        }

        enemyObjetoCompradoEstaRonda = false;
        objetoCompradoEstaRonda = false;
        sonidoObjetosReproducido = false;
        // 🎁 Recompensa PvE con tienda de objetos (rondas 6, 12, 18...): si ya
        //    eligió su objeto durante la cuenta atrás, la ronda nueva (7, 13,
        //    19...) conserva la compra y no ofrece otro objeto.
        if (window._objetoCompradoEnRecompensaPvE === true) {
            objetoCompradoEstaRonda = true;
            window._objetoCompradoEnRecompensaPvE = false;
        }

        // 🆕 FIX: durante la celebración (5.5 s) y toda la orquestación de fin
        // de ronda NO se puede iniciar otro combate (antes el atajo "C" lo
        // permitía porque `combatiendo` ya era false). Se usa un flag propio
        // en lugar de mantener `combatiendo = true`, porque
        // `mostrarTiendaPostRonda()` no abre la tienda si sigue combatiendo.
        window._celebrandoFinRonda = true;
        if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();

        if (typeof window.prepararTurnoDespuesDeCombate === 'function') window.prepararTurnoDespuesDeCombate(victoria);

        window._pvEventanaObjetos = false;

        document.querySelectorAll('.salto-victoria').forEach(cell => { cell.classList.remove('salto-victoria'); cell.style.animationDelay = ''; });
        document.body.classList.remove('celebrando');

        document.querySelectorAll('.board-cell.muerto').forEach(cell => { cell.style.display = ''; });

        // 🕒 Al terminar la celebración empieza la transición a la siguiente
        //    ronda: el equipo y el sprite del rival dejan de verse. En PvE, el
        //    monstruo de la nueva ronda se muestra con su terreno al aparecer.
        if (window.modoCreativo !== true && window.modoTutorial !== true
            && window.modoDosJugadores !== true && window._modoOnline !== true) {
            window._fasePreparacionActiva = true;
            try { if (typeof refrescarVisibilidadEquipoRival === 'function') refrescarVisibilidadEquipoRival(); } catch (e) { }
            try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
        }

        if (typeof restaurarPosicionesOriginales === 'function') restaurarPosicionesOriginales();
        else if (typeof renderizar === 'function') renderizar();

        // ============================================================
        // 🆕 ORQUESTADOR: toda la coreografía de fin de ronda
        // ============================================================
        await ejecutarFinDeRonda(victoria, esPvE, { presentacionTerminada: true });
        if (!_partidaVigente()) return;

        // 🆕 FIX: fin de la ventana de bloqueo. Si `ejecutarFinDeRonda` salió
        // antes de tiempo (game over, fin de torneo, 2P), este punto sigue
        // garantizando el desbloqueo.
        window._celebrandoFinRonda = false;
        if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();

        combateFinalizado = true;
        window.jugadores = null;
        window.rivales = null;
        window.jugadoresIndices = null;
        window.rivalesIndices = null;

        addConsoleMessage(victoria ? "🎉 ¡VICTORIA! 🎉" : "💀 ¡DERROTA! 💀", victoria ? 'success' : 'error');

    } catch (error) {
        if (!_partidaVigente()) return;
        window._celebrandoFinRonda = false;
        if (typeof pararMusicasPartida === 'function') pararMusicasPartida();
        console.error("❌ ERROR en combate:", error);
        addConsoleMessage(`❌ Error en combate: ${error.message}`, 'error');
        if (window.statsCombateEnVivo) window.statsCombateEnVivo.activo = false;
        // 🎉 Ante cualquier error, cortar la celebración visual pendiente.
        try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('error en combate'); } catch (e) { }
        liberarEstadoCombate();
        } finally {
        if (_esLab) {
            if (timerLab !== null) clearInterval(timerLab);
            lab.finalizar(sesionLab);
            if (!_partidaVigente()) return;
            liberarEstadoCombate();
        }
        // Un combate antiguo no puede limpiar la música/tablero de una partida nueva.
        if (!_partidaVigente()) return;
        // 🎉 La celebración termina siempre con el combate (nunca deja capas,
        //    partículas ni clases colgando en el tablero).
        try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('fin de combatir()'); } catch (e) { }
        // ❄️ El sprite de Articuno se mantiene durante la celebración y se
        // retira al terminar el combate (incluido el fin de ronda).
        if (typeof ocultarArticunoEnCasilla === 'function') ocultarArticunoEnCasilla();
        if (typeof ocultarVentiscaHieloPersistente === 'function') ocultarVentiscaHieloPersistente();
        if (window.statsCombateEnVivo) window.statsCombateEnVivo.activo = false;
        try {
            if (typeof combateAudioActual !== 'undefined' && combateAudioActual) {
                combateAudioActual.pause(); combateAudioActual.currentTime = 0; combateAudioActual = null;
            }
        } catch (e) {}

        // 🆕 FIX: NO reactivar el botón aquí si el orquestador aún
        // está en curso. Lo hace el orquestador al final.
        if (!window._finRondaEnCurso) {
            document.getElementById("btnCombatirFijo").disabled = false;
            document.body.classList.remove('combatiendo');
            if (window.spritesCombate) window.spritesCombate.restaurar();
        }

        metronomoGlobalStacks = 0;
        if (typeof limpiarBordeLlamasCombate === 'function') limpiarBordeLlamasCombate();
        if (typeof movLimpiarQuemaduras === 'function') movLimpiarQuemaduras();
        try {
            const todasLasUnidades = [
                ...(window.jugadores || []),
                ...(window.rivales || []),
                ...tablero.filter(u => u),
                ...banquillo.filter(u => u),
                ...enemyBoard.filter(u => u),
                ...enemyBanquillo.filter(u => u)
            ];
            for (let u of todasLasUnidades) {
                if (u && u._hojaAfiladaIntervalId) {
                    clearInterval(u._hojaAfiladaIntervalId);
                    u._hojaAfiladaIntervalId = null;
                    u._hojaAfiladaActiva = false;
                    u._hojaAfiladaFin = 0;
                }
            }
        } catch (e) {}

        if (_esReplayEspectador) {
            liberarEstadoCombate();
        }
        if (!combateFinalizado) {
            if (typeof restaurarPosicionesOriginales === 'function') restaurarPosicionesOriginales();
            else if (typeof renderizar === 'function') renderizar();
        }
    }
}
