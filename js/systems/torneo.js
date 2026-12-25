// ============================================================
// SISTEMA DE TORNEO - RIVALES SIMULADOS + RANKING DE VIDA
// ============================================================

// Escapa el nombre del jugador antes de meterlo en innerHTML.
function escaparHtmlTorneo(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
}
// 🆕 v6 — ECONOMÍA REAL DE NIVEL:
//   - El rival sube de nivel PAGANDO el coste exacto de CONFIG.COSTES_NIVEL.
//   - No hay subida gratis por fórmula ni por victorias.
//   - Tope blando de oro (65💰) para que no acumule sin gastar.
//   - Gasto agresivo en rerolls + compras cuando tiene oro.
//   - PvE NO toca la racha (solo PvP real la modifica).
//   - Disco Definitivo solo cuando el rival tiene alguna 2★.
//
// 🆕 v7 — FIXES DE RELLENO Y BANCO:
//   A) Relleno post-fusión (no quedar con < maxSlot)
//   B) Banco se sube al tablero (inicio + final)
//   C) No comprar familias ya presentes como evolución
//      (ej: no comprar Charmander si ya hay Charmeleon)
//   D) forzarFusionesRivalActivo integrado en el flujo
//   E) Tope de oro respetado siempre al final
// ============================================================

window.torneoRivales = window.torneoRivales || [];

// ============================================================
// 🆕 ECONOMÍA DE NIVEL DEL RIVAL (GASTO REAL)
// ============================================================

const _COSTE_NIVEL_RIVAL = {
    2: 4,    // 1→2
    3: 8,    // 2→3
    4: 20,   // 3→4
    5: 24,   // 4→5
    6: 36,   // 5→6
    7: 48,   // 6→7
    8: 60    // 7→8
};

const _TOPE_ORO_RIVAL = 65;

function _costeSubirNivelRival(nivelActual) {
    return _COSTE_NIVEL_RIVAL[nivelActual + 1] || 0;
}

function _intentarSubirNivelRival(rival, oroDisponible, prioridad) {
    if (!rival || rival.nivel >= 8) return false;

    const coste = _costeSubirNivelRival(rival.nivel);
    if (coste <= 0) return false;
    if (oroDisponible < coste) return false;

    if (!prioridad) {
        const unidades = [
            ...(rival._equipoGuardado?.tablero || []),
            ...(rival._equipoGuardado?.banquillo || [])
        ].filter(Boolean).length;
        if (unidades < 4) return false;
    }

    rival.nivel++;
    console.log(`🎭 [avanzarRivalUnTurno] ${rival.nombre} sube a NIVEL ${rival.nivel} (-${coste}💰)`);
    return true;
}

window._costeSubirNivelRival = _costeSubirNivelRival;
window._intentarSubirNivelRival = _intentarSubirNivelRival;
window._TOPE_ORO_RIVAL = _TOPE_ORO_RIVAL;

// ============================================================
// POTENCIAL DE SINERGIA POR RIVAL
// ============================================================
function calcularPotencialRival(rival) {
    if (!rival || !rival.estrategia || !rival.estrategia.tipos || rival.estrategia.tipos.length === 0) {
        return 5;
    }

    const tipos = rival.estrategia.tipos;
    const familias = new Set();

    if (typeof TODOS_POKEMONS !== 'undefined' && typeof getFamiliaEvolutiva === 'function') {
        for (let p of TODOS_POKEMONS) {
            if (!p || !p.tipos) continue;
            if (p.tipos.some(t => tipos.includes(t))) {
                familias.add(getFamiliaEvolutiva(p));
            }
        }
    }

    const bonusTipos = (tipos.length - 1) * 2;
    return familias.size + bonusTipos;
}

// ============================================================
// SELECCIÓN PONDERADA SIN REEMPLAZO
// ============================================================
function seleccionarRivalesPonderados(rivales, cantidad) {
    const elegidos = [];
    const disponibles = [...rivales];
    const pesosDisponibles = disponibles.map(r =>
        Math.max(9, Math.pow(calcularPotencialRival(r), 2))
    );

    for (let i = 0; i < cantidad && disponibles.length > 0; i++) {
        const total = pesosDisponibles.reduce((a, b) => a + b, 0);
        if (total <= 0) break;

        let rand = Math.random() * total;
        let idxElegido = 0;

        for (let j = 0; j < pesosDisponibles.length; j++) {
            rand -= pesosDisponibles[j];
            if (rand <= 0) { idxElegido = j; break; }
        }

        elegidos.push(disponibles[idxElegido]);
        disponibles.splice(idxElegido, 1);
        pesosDisponibles.splice(idxElegido, 1);
    }

    return elegidos;
}

// ============================================================
// INICIALIZAR TORNEO
// ============================================================
function inicializarTorneo() {
    window._rankingResultadosListos = true;
    const todosRivales = (window.RIVALES_INFO || []).slice();
    const rivalesTorneo = todosRivales.filter(r => r.nombre !== 'Rival');
    const rivalesElegidos = seleccionarRivalesPonderados(rivalesTorneo, 7);

    const VIDA_INICIAL_TORNEO = 50;

    window.torneoRivales = rivalesElegidos.map(rival => ({
        nombre: rival.nombre,
        avatar: rival.avatar,
        estrategia: rival.estrategia,
        frases: rival.frases,
        vida: VIDA_INICIAL_TORNEO,
        victorias: 0,
        derrotas: 0,
        racha: 0,
        eliminado: false,
        nivel: 1,
        oro: 10,
        poderActual: 0,
        _potencial: calcularPotencialRival(rival),
        _equipoGuardado: null,
        objetosAcumulados: []
    }));

    console.log(`🏆 Torneo inicializado con ${window.torneoRivales.length} rivales (selección ponderada):`);
    window.torneoRivales.forEach(r => {
        const peso = Math.max(9, Math.pow(r._potencial, 2));
        console.log(`   - ${r.nombre} (potencial ${r._potencial}, peso ${peso}, ${VIDA_INICIAL_TORNEO} HP)`);
    });
}

// ============================================================
// RESTAURAR EQUIPO DE UN RIVAL EN EL TABLERO ENEMIGO
// ============================================================
function restaurarEquipoRival(rival, motivo = '') {
    if (!rival) return false;
    if (window._modoOnline) return false; // 🆕 online 1v1: no cargar equipos IA

    for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
    for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;

    const nivelRival = Math.max(1, Math.min(8, Number(rival.nivel) || 1));
    if (typeof enemyLevel !== 'undefined') enemyLevel = nivelRival;
    if (typeof enemyGold !== 'undefined' && typeof rival.oro === 'number') enemyGold = rival.oro;
    if (typeof enemyHealth !== 'undefined' && typeof rival.vida === 'number') enemyHealth = rival.vida;

    const tieneGuardado = rival._equipoGuardado
        && Array.isArray(rival._equipoGuardado.tablero)
        && rival._equipoGuardado.tablero.some(Boolean);

        if (tieneGuardado) {
        const tg = rival._equipoGuardado.tablero;
        const bg = rival._equipoGuardado.banquillo || [];
        for (let i = 0; i < Math.min(enemyBoard.length, tg.length); i++) {
            enemyBoard[i] = tg[i] ? tg[i].clonarParaCombate() : null;
            if (enemyBoard[i]) { enemyBoard[i].equipo = 'enemy'; enemyBoard[i]._nivelEquipoRival = nivelRival; } // 💿 nivel del rival dueño
        }
        for (let i = 0; i < Math.min(enemyBanquillo.length, bg.length); i++) {
            enemyBanquillo[i] = bg[i] ? bg[i].clonarParaCombate() : null;
            if (enemyBanquillo[i]) { enemyBanquillo[i].equipo = 'enemy'; enemyBanquillo[i]._nivelEquipoRival = nivelRival; }
        }
        console.log(`💾 [restaurarEquipoRival] ${rival.nombre}: equipo restaurado (${enemyBoard.filter(Boolean).length} en tablero, ${enemyBanquillo.filter(Boolean).length} en banco) ${motivo}`);

        // 🆕 FIX: volcar objetosAcumulados al baúl del enemigo (sin borrarlos del rival)
        // para que enemyEquiparObjetos pueda equiparlos (incluye Disco Definitivo).
        if (typeof enemyBaulObjetos !== 'undefined' && Array.isArray(enemyBaulObjetos)) {
            enemyBaulObjetos = [];
            if (Array.isArray(rival.objetosAcumulados) && rival.objetosAcumulados.length > 0) {
                const MAX_BAUL_RESTAURAR = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8;
                for (const obj of rival.objetosAcumulados) {
                    if (enemyBaulObjetos.length >= MAX_BAUL_RESTAURAR) break;
                    enemyBaulObjetos.push(obj);
                }
            }
        }

        // 🆕 FIX: reequipar objetos (incluye Disco Definitivo) en las unidades restauradas.
        // Así el Disco se ve en la arena aunque el rival NO sea el activo (espía, etc).
        if (typeof enemyEquiparObjetos === 'function') {
            const _prevCtxEquipar = window._rivalEvolucionActual;
            window._rivalEvolucionActual = rival;
            try { enemyEquiparObjetos(); } catch (e) { console.warn('⚠️ enemyEquiparObjetos falló en restaurarEquipoRival:', e); }
            finally { window._rivalEvolucionActual = _prevCtxEquipar; }
        }

        // 🆕 FIX DISCOS DUPLICADOS: el inventario del rival debe reflejar lo que
        // ha quedado SIN equipar. Antes se volvía a copiar el Disco ya equipado
        // en cada restauración y el rival acumulaba 2-3 Discos.
        try {
            if (Array.isArray(rival.objetosAcumulados) && Array.isArray(enemyBaulObjetos)) {
                const maxB = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8;
                // Conservar los objetos que no cabían en el baúl (índices >= maxB).
                const sobrantes = rival.objetosAcumulados.slice(maxB);
                rival.objetosAcumulados = enemyBaulObjetos.slice().concat(sobrantes);
            }
        } catch (e) { }

        // 🧩 Paridad: si el equipo guardado viene con huecos, completarlo antes
        // de colocar unidades (así el rival nunca entra con menos Pokémon).
        if (typeof completarTableroRival === 'function') {
            try { completarTableroRival(motivo); } catch (e) {}
        }

        // 🆕 FIX FUSIONES: si el equipo guardado trae 3 copias 1★ sin fusionar
        // (de partidas anteriores o de una compra que llegó tarde), se fusionan
        // aquí antes de entrar en combate.
        if (typeof enemyVerificarTodasLasFusiones === 'function') {
            const _prevCtxFus = window._rivalEvolucionActual;
            window._rivalEvolucionActual = rival;
            try { enemyVerificarTodasLasFusiones(); } catch (e) {}
            finally { window._rivalEvolucionActual = _prevCtxFus; }
        }

        if (typeof enemyPosicionarUnidadesInteligente === 'function') {
            try { enemyPosicionarUnidadesInteligente(); } catch (e) {}
        }
        if (typeof renderizar === 'function') {
            try { renderizar(); } catch (e) {}
        }
        return true;
    }

    if (typeof generarEquipoPlaceholderRival === 'function') {
        const generado = generarEquipoPlaceholderRival(rival);
        for (let i = 0; i < enemyBoard.length; i++) {
            enemyBoard[i] = generado.tablero[i] || null;
        }
        for (let i = 0; i < enemyBanquillo.length; i++) {
            enemyBanquillo[i] = generado.banquillo[i] || null;
        }
        rival._equipoGuardado = {
            tablero: enemyBoard.map(u => u ? u.clonarParaCombate() : null),
            banquillo: enemyBanquillo.map(u => u ? u.clonarParaCombate() : null)
        };
        if (typeof generado.oroGastado === 'number' && generado.oroGastado > 0) {
            if (typeof rival.oro === 'number') {
                rival.oro = Math.max(0, rival.oro - generado.oroGastado);
            }
        }
        console.log(`🎁 [restaurarEquipoRival] ${rival.nombre}: equipo generado desde cero (${enemyBoard.filter(Boolean).length} en tablero) ${motivo}`);

        if (typeof enemyPosicionarUnidadesInteligente === 'function') {
            try { enemyPosicionarUnidadesInteligente(); } catch (e) {}
        }
        if (typeof renderizar === 'function') {
            try { renderizar(); } catch (e) {}
        }
        return true;
    }

    console.warn(`⚠️ [restaurarEquipoRival] ${rival.nombre}: no se pudo restaurar ni generar`);
    return false;
}
window.restaurarEquipoRival = restaurarEquipoRival;

// ============================================================
// 🆕 v7 - AVANZAR UN RIVAL UN TURNO (sin combate)
// ============================================================
// FIXES integrados:
//   A) Relleno post-fusión hasta maxSlot
//   B) Banco se sube al tablero (inicio + final)
//   C) No comprar familias ya presentes como evolución
//   D) forzarFusionesRivalActivo integrado
//   E) Tope de oro respetado siempre
// ============================================================
function avanzarRivalUnTurno(rival) {
    if (window._modoOnline) return; // online 1v1: sin economía/torneo IA
    if (!rival || rival.eliminado) return;

    if (!rival._equipoGuardado || !Array.isArray(rival._equipoGuardado.tablero)) {
        rival._equipoGuardado = {
            tablero: new Array(20).fill(null),
            banquillo: new Array(8).fill(null)
        };
    }

    const tablero = rival._equipoGuardado.tablero;
    const banco = rival._equipoGuardado.banquillo || (rival._equipoGuardado.banquillo = new Array(8).fill(null));
    // 🔧 Saneado: todas las unidades guardadas de un rival son 'enemy'
    // (una fusión antigua podía dejarlas como 'player' y disparar la
    // animación de evolución del jugador al usar una piedra).
    for (const _u of [...tablero, ...banco]) { if (_u) _u.equipo = 'enemy'; }

    // 🦊 Exclusividad Eevee: mientras se procesa este rival, las comprobaciones
    // de tienda/piedras deben mirar SU equipo guardado local (no enemyBoard
    // global). Se usa el objeto vivo { tablero, banco }.
    const _prevEquipoRivalEnProceso = (typeof window !== 'undefined') ? window._equipoRivalEnProceso : undefined;
    if (typeof window !== 'undefined') window._equipoRivalEnProceso = { tablero, banco };
    try {

    let oroRival = (typeof rival.oro === 'number' && !isNaN(rival.oro)) ? rival.oro : 10;

    const maxSlot = (typeof TABLA_MAX_UNIDADES !== 'undefined' && TABLA_MAX_UNIDADES[rival.nivel])
        ? TABLA_MAX_UNIDADES[rival.nivel]
        : 3;

    let vivos = tablero.filter(Boolean).length;

    const tiposRival = (rival.estrategia && rival.estrategia.tipos) || [];

    // 🦊 ¿La estrategia del rival puede aprovechar una piedra evolutiva?
    //    (Fuego → Flareon, Agua → Vaporeon, Eléctrico → Jolteon, Eevee puro → cualquiera)
    const quiereEeveeRival = (typeof _estrategiaQuiereEevee === 'function') && _estrategiaQuiereEevee(rival.estrategia);
    function _pokemonAceptadoRival(p) {
        if (!p) return false;
        if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(p.nombre, [...tablero, ...banco])) return false;
        if (quiereEeveeRival && p.nombre === 'Eevee') return true;
        if (tiposRival.length === 0) return true;
        return !!(p.tipos && p.tipos.some(t => tiposRival.includes(t)));
    }

    let costeMaxPorNivel = 2;
    if (rival.nivel >= 4) costeMaxPorNivel = 3;
    if (rival.nivel >= 6) costeMaxPorNivel = 4;
    if (rival.nivel >= 7) costeMaxPorNivel = 5;

    const RESERVA_RELLENO = 10;

    // ============================================================
    // 🆕 FIX C: helper de familias
    // ============================================================
    function _familiasEnTablero() {
        const set = new Set();
        for (let u of tablero) {
            if (!u || u.esZacian || u.esArticuno) continue;
            const fam = (typeof getFamiliaEvolutivaEnemigo === 'function')
                ? getFamiliaEvolutivaEnemigo(u.pokemon)
                : u.pokemon.nombre;
            if (fam) set.add(fam);
        }
        return set;
    }

    function _puedeComprarFamilia(pokemon, familiasTablero) {
        if (!pokemon) return false;
        if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(pokemon.nombre, [...tablero, ...banco])) return false;
        const fam = (typeof getFamiliaEvolutivaEnemigo === 'function')
            ? getFamiliaEvolutivaEnemigo(pokemon)
            : pokemon.nombre;
        if (!fam) return false;

        // Si la familia NO está en tablero, se puede comprar
        if (!familiasTablero.has(fam)) return true;

        // Si ya está, solo permitir si hay 2 copias 1★ (fusión pendiente)
        let copiasNivel1 = 0;
        for (let u of [...tablero, ...banco]) {
            if (!u || u.esZacian) continue;
            if (u.nivel !== 1) continue;
            const famU = (typeof getFamiliaEvolutivaEnemigo === 'function')
                ? getFamiliaEvolutivaEnemigo(u.pokemon)
                : u.pokemon.nombre;
            if (famU === fam) copiasNivel1++;
        }
        return copiasNivel1 < 3;
    }

    // ============================================================
        // ============================================================
    // 🆕 FIX B: SUBIR BANCO AL TABLERO ANTES DE COMPRAR
    // ============================================================
    {
        let guardiaSubidaBanco = 0;
        while (vivos < maxSlot && guardiaSubidaBanco < 8) {
            guardiaSubidaBanco++;

            const idxBanco = banco.findIndex(u => u && !u.esZacian);
            if (idxBanco === -1) break;

            // 🆕 FIX: usar el patrón melee/backline en vez de findIndex(c => !c)
            const unidadBanco = banco[idxBanco];
            const rolUnidad = (typeof rolColocacionDesdePokemonData === 'function')
                ? rolColocacionDesdePokemonData(unidadBanco.pokemon)
                : 'melee';

            let yaColocadasDelRol = 0;
            for (let t of tablero) {
                if (!t || t.esZacian) continue;
                const esFrontT = (typeof esPokemonFrontlineEnemigo === 'function')
                    ? esPokemonFrontlineEnemigo(t.pokemon)
                    : true;
                if ((esFrontT ? 'melee' : 'backline') === rolUnidad) yaColocadasDelRol++;
            }

            let idxTablero = (typeof obtenerIndiceColocacionInicial === 'function')
                ? obtenerIndiceColocacionInicial('enemy', rolUnidad, yaColocadasDelRol)
                : -1;

            if (idxTablero === -1 || tablero[idxTablero] !== null) {
                idxTablero = tablero.findIndex(c => !c);
            }
            if (idxTablero === -1) break;

            tablero[idxTablero] = unidadBanco;
            banco[idxBanco] = null;
            vivos++;

            console.log(`📤 [avanzarRivalUnTurno] ${rival.nombre} sube ${unidadBanco.pokemon.nombre} del banco al tablero (${vivos}/${maxSlot})`);
        }
    }

    const familiasEnTableroInicial = _familiasEnTablero();

    // ============================================================
    // 1) RELLENO INICIAL (antes de fusiones)
    // ============================================================
    let guardiaRellenoInicial = 0;
    while (vivos < maxSlot && (oroRival - RESERVA_RELLENO) >= 1 && guardiaRellenoInicial < 8) {
        guardiaRellenoInicial++;

        let pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => {
            if (p.base === false || p.esEspecial || p.id === 999) return false;
            if (p.coste > costeMaxPorNivel) return false;
            if (!_pokemonAceptadoRival(p)) return false;
            if (!_puedeComprarFamilia(p, familiasEnTableroInicial)) return false;
            return true;
        });

        if (pool.length === 0) {
            pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => {
                if (p.base === false || p.esEspecial || p.id === 999) return false;
                if (p.coste > costeMaxPorNivel) return false;
                if (!_puedeComprarFamilia(p, familiasEnTableroInicial)) return false;
                return true;
            });
        }

        if (pool.length === 0) break;

        if (rival.nivel >= 6) {
            const poolAlto = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p =>
                p.base !== false && p.coste >= 4 && p.coste <= 5 &&
                _pokemonAceptadoRival(p) &&
                _puedeComprarFamilia(p, familiasEnTableroInicial)
            );
            if (poolAlto.length > 0) pool = [...pool, ...poolAlto];
        }

        // 🦊 Si quiere Eevee y aún no tiene ninguno, asegurar el primero
        const tieneEeveeYa = [...tablero, ...banco].some(u => u && u.pokemon && u.pokemon.nombre === 'Eevee');
        const p = (quiereEeveeRival && !tieneEeveeYa && pool.some(x => x.nombre === 'Eevee'))
            ? pool.find(x => x.nombre === 'Eevee')
            : pool[Math.floor(Math.random() * pool.length)];
        if (!p || (oroRival - RESERVA_RELLENO) < p.coste) break;

        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'enemy';

        // 🆕 FIX: colocar respetando el patrón melee/backline
        const rolPokemon = (typeof rolColocacionDesdePokemonData === 'function')
            ? rolColocacionDesdePokemonData(p)
            : 'melee';

        let yaColocadasDelRol = 0;
        for (let t of tablero) {
            if (!t || t.esZacian) continue;
            const esFrontT = (typeof esPokemonFrontlineEnemigo === 'function')
                ? esPokemonFrontlineEnemigo(t.pokemon)
                : true;
            if ((esFrontT ? 'melee' : 'backline') === rolPokemon) yaColocadasDelRol++;
        }

        let huecoTablero = (typeof obtenerIndiceColocacionInicial === 'function')
            ? obtenerIndiceColocacionInicial('enemy', rolPokemon, yaColocadasDelRol)
            : -1;

        if (huecoTablero === -1 || tablero[huecoTablero] !== null) {
            huecoTablero = tablero.findIndex(x => !x);
        }

        if (huecoTablero === -1) {
            const huecoBanco = banco.findIndex(x => !x);
            if (huecoBanco === -1) break;
            banco[huecoBanco] = u;
        } else {
            tablero[huecoTablero] = u;
            vivos++;
            const famNueva = (typeof getFamiliaEvolutivaEnemigo === 'function')
                ? getFamiliaEvolutivaEnemigo(p)
                : p.nombre;
            if (famNueva) familiasEnTableroInicial.add(famNueva);
        }
        oroRival -= p.coste;
    }

    // ============================================================
    // 2) FUSIONES
    // ============================================================
    let fusionIter = 0;
    while (fusionIter < 20) {
        fusionIter++;
        const grupos = {};
        const todas = [
            ...tablero.map((u, i) => u ? { u, i, zona: 'tablero' } : null).filter(Boolean),
            ...banco.map((u, i) => u ? { u, i, zona: 'banco' } : null).filter(Boolean)
        ];
        for (const item of todas) {
            const fam = (typeof getFamiliaEvolutivaEnemigo === 'function')
                ? getFamiliaEvolutivaEnemigo(item.u.pokemon)
                : item.u.pokemon.nombre;
            const nombreItem = item.u.pokemon.nombre;
            // 🦊 Línea Eevee: Eevee y sus evoluciones con piedra comparten
            // grupo de fusión a 3★ (2★): 1 evolución 2★ + 2 Eevee 2★ →
            // esa evolución 3★ (6 Eevee 1★). Sin evolución → 3× Eevee → Eevee 3★.
            const key = (item.u.nivel === 2 && typeof esDelGrupoEeveeExclusivo === 'function' && esDelGrupoEeveeExclusivo(nombreItem))
                ? '__linea_eevee_2'
                : `${fam}_${item.u.nivel}`;
            if (!grupos[key]) grupos[key] = [];
            grupos[key].push(item);
        }

        let hizoFusion = false;
        for (const key in grupos) {
            let items = grupos[key];
            if (key === '__linea_eevee_2') {
                const sel = (typeof seleccionarFusionLineaEevee === 'function')
                    ? seleccionarFusionLineaEevee(grupos[key].map(it => ({ nombre: it.u.pokemon.nombre, nivel: it.u.nivel, __ref: it })))
                    : null;
                items = sel ? sel.map(x => x.__ref) : [];
            }
            if (items.length < 3) continue;

            const primero = items[0];
            const original = primero.u;
            const evol = original.pokemon.evolucion;
            const evolData = evol ? (typeof getPokemonPorNombre === 'function' ? getPokemonPorNombre(evol) : null) : null;
            const baseData = evolData || original.pokemon;
            const nuevaNivel = original.nivel + 1;
            if (nuevaNivel > 3) continue;

            const nueva = new Unidad(baseData, nuevaNivel, original.baseId, original.costeOriginal);
            nueva.equipo = 'enemy';
            if (nuevaNivel >= 2) nueva.movSecundarioDesbloqueado = true;

            let normalesEquipados = 0;
            let discoEquipado = false;
            for (const it of items.slice(0, 3)) {
                for (const obj of (it.u.objetos || [])) {
                    const data = OBJETOS[obj];
                    if (!data) continue;
                    const esDisco = data.efecto && data.efecto.esDiscoUlti;
                    if (esDisco && !discoEquipado) {
                        try { aplicarObjeto(nueva, obj); discoEquipado = true; } catch (e) {}
                    } else if (!esDisco && normalesEquipados < 2) {
                        try { aplicarObjeto(nueva, obj); normalesEquipados++; } catch (e) {}
                    } else {
                        if (rival.objetosAcumulados && rival.objetosAcumulados.length < CONFIG.MAX_BAUL) {
                            rival.objetosAcumulados.push(obj);
                        }
                    }
                }
            }

            if (primero.zona === 'tablero') tablero[primero.i] = nueva;
            else banco[primero.i] = nueva;

            for (let k = 1; k < 3; k++) {
                const it = items[k];
                if (it.zona === 'tablero') tablero[it.i] = null;
                else banco[it.i] = null;
            }

            hizoFusion = true;
            console.log(`🤖 [avanzarRivalUnTurno] ${rival.nombre}: fusión ${original.pokemon.nombre} → ${baseData.nombre} ${nuevaNivel}★`);
            // 🏅 Aviso de evolución / subida de estrellas en el ranking
            try {
                if (typeof window.notificarEvolucionRival === 'function') {
                    window.notificarEvolucionRival(rival, baseData, nuevaNivel, original.esShiny === true);
                }
            } catch (e) { }
            break;
        }
        if (!hizoFusion) break;
    }

    // Recalcular vivos después de fusionar
    vivos = tablero.filter(Boolean).length;

    // ============================================================
    // 🆕 FIX A: RELLENO POST-FUSIÓN
    // ============================================================
    {
        const familiasPost = _familiasEnTablero();
        let guardiaPost = 0;
        while (vivos < maxSlot && (oroRival - RESERVA_RELLENO) >= 1 && guardiaPost < 8) {
            guardiaPost++;

            let pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => {
                if (p.base === false || p.esEspecial || p.id === 999) return false;
                if (p.coste > costeMaxPorNivel) return false;
                if (!_pokemonAceptadoRival(p)) return false;
                if (!_puedeComprarFamilia(p, familiasPost)) return false;
                return true;
            });

            if (pool.length === 0) {
                pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => {
                    if (p.base === false || p.esEspecial || p.id === 999) return false;
                    if (p.coste > costeMaxPorNivel) return false;
                    if (!_puedeComprarFamilia(p, familiasPost)) return false;
                    return true;
                });
            }

            if (pool.length === 0) break;

                       const p = pool[Math.floor(Math.random() * pool.length)];
            if (!p || (oroRival - RESERVA_RELLENO) < p.coste) break;

            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'enemy';

            // 🆕 FIX: colocar respetando el patrón melee/backline
            const rolPokemon = (typeof rolColocacionDesdePokemonData === 'function')
                ? rolColocacionDesdePokemonData(p)
                : 'melee';

            let yaColocadasDelRol = 0;
            for (let t of tablero) {
                if (!t || t.esZacian) continue;
                const esFrontT = (typeof esPokemonFrontlineEnemigo === 'function')
                    ? esPokemonFrontlineEnemigo(t.pokemon)
                    : true;
                if ((esFrontT ? 'melee' : 'backline') === rolPokemon) yaColocadasDelRol++;
            }

            let huecoTablero = (typeof obtenerIndiceColocacionInicial === 'function')
                ? obtenerIndiceColocacionInicial('enemy', rolPokemon, yaColocadasDelRol)
                : -1;

            if (huecoTablero === -1 || tablero[huecoTablero] !== null) {
                huecoTablero = tablero.findIndex(x => !x);
            }

            if (huecoTablero === -1) {
                const huecoBanco = banco.findIndex(x => !x);
                if (huecoBanco === -1) break;
                banco[huecoBanco] = u;
            } else {
                tablero[huecoTablero] = u;
                vivos++;
                const famNueva = (typeof getFamiliaEvolutivaEnemigo === 'function')
                    ? getFamiliaEvolutivaEnemigo(p)
                    : p.nombre;
                if (famNueva) familiasPost.add(famNueva);

                console.log(`🛒 [avanzarRivalUnTurno] ${rival.nombre} rellena tablero (post-fusión) con ${p.nombre} (-${p.coste}💰, ${vivos}/${maxSlot})`);
            }
            oroRival -= p.coste;
        }
    }

    // ============================================================
    // 3) COMPRA DE OBJETO (ronda de objetos)
    // ============================================================
    const esRondaObjetosRival = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase));

    if (esRondaObjetosRival && !rival._objetoCompradoEstaRonda) {
        rival._objetoCompradoEstaRonda = true;

        const objetosPosibles = (typeof generarObjetosTienda === 'function') ? generarObjetosTienda() : [];

        if (objetosPosibles.length > 0) {
            let mejorObjeto = null;
            let mejorScore = -Infinity;

            const tieneEeveeEvoluibleRival = (typeof _unidadEeveeEvoluible === 'function') && [...tablero, ...banco].some(_unidadEeveeEvoluible);
            for (let nombreObjeto of objetosPosibles) {
                const obj = OBJETOS[nombreObjeto];
                if (!obj) continue;
                let score = 0;
                // 🦊 Piedras evolutivas: solo si encajan con la estrategia del rival y hay Eevee 2★/3★
                if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombreObjeto)) {
                    const apta = tieneEeveeEvoluibleRival &&
                        typeof _piedraAptaParaEstrategia === 'function' &&
                        _piedraAptaParaEstrategia(nombreObjeto, rival.estrategia);
                    score = apta ? 600 : -999;
                } else if (obj.efecto && obj.efecto.tipoBonus) {
                    if (rival.estrategia && rival.estrategia.tipos && rival.estrategia.tipos.includes(obj.efecto.tipoBonus)) score += 100;
                    else score = -999;
                } else if (obj.efecto) {
                    if (obj.efecto.damagePercent || obj.efecto.attackPercent || obj.efecto.spAttackPercent) score += 10;
                    if (obj.efecto.hpBonus || obj.efecto.defense || obj.efecto.spDefense) score += 8;
                    if (obj.efecto.regenPorSegundo || obj.efecto.escudoPorcentaje) score += 12;

                    // 🧠 No comprar objetos de daño que nadie del equipo aproveche
                    const soloEspecial = !!obj.efecto.spAttackPercent && !obj.efecto.attackPercent;
                    const soloFisico = !!obj.efecto.attackPercent && !obj.efecto.spAttackPercent;
                    if (soloEspecial || soloFisico) {
                        const perfil = soloEspecial ? 'especial' : 'fisico';
                        if (!_equipoTienePerfil([...tablero, ...banco], perfil)) score = -999;
                    }
                }
                if (obj.requerido) {
                    const tieneTipo = [...tablero, ...banco].some(u =>
                        u && u.pokemon && u.pokemon.tipos && u.pokemon.tipos.includes(obj.requerido)
                    );
                    if (!tieneTipo) score = -999;
                }
                if (score > mejorScore) { mejorScore = score; mejorObjeto = nombreObjeto; }
            }

            if (mejorObjeto && mejorScore > -900) {
                if (!rival.objetosAcumulados) rival.objetosAcumulados = [];
                if (rival.objetosAcumulados.length < ((typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8)) {
                    rival.objetosAcumulados.push(mejorObjeto);
                    console.log(`🤖 [avanzarRivalUnTurno] ${rival.nombre} compró ${mejorObjeto} (ronda de objetos ${fase})`);
                }
            }
        }
    } else if (!esRondaObjetosRival) {
        rival._objetoCompradoEstaRonda = false;
    }

    // ============================================================
    // 4) EQUIPAR OBJETOS ACUMULADOS
    // ============================================================
    if (rival.objetosAcumulados && rival.objetosAcumulados.length > 0) {
        const unidades = [...tablero.map(u => u).filter(Boolean), ...banco.map(u => u).filter(Boolean)];

        // 🦊 Piedras evolutivas: usar sobre Eevee 2★/3★ según la estrategia del rival
        if (typeof esPiedraEvolutiva === 'function' && typeof _elegirPiedraEvolutivaParaUnidad === 'function') {
            // 🦊 Contexto: la evolución debe avisarse en la fila de ESTE rival
            const _prevCtxPiedra = window._rivalEvolucionActual;
            window._rivalEvolucionActual = rival;
            try {
                for (const u of unidades) {
                    if (typeof _unidadEeveeEvoluible !== 'function' || !_unidadEeveeEvoluible(u)) continue;
                    const idxPiedra = _elegirPiedraEvolutivaParaUnidad(rival.objetosAcumulados, u, rival.estrategia);
                    if (idxPiedra === -1) continue;
                    const nombrePiedra = rival.objetosAcumulados[idxPiedra];
                    if (aplicarObjeto(u, nombrePiedra)) {
                        rival.objetosAcumulados.splice(idxPiedra, 1);
                        console.log(`🦊 [avanzarRivalUnTurno] ${rival.nombre}: usó ${nombrePiedra} en Eevee (${u.nivel}★) → ${u.pokemon.nombre}`);
                    }
                }
            } finally {
                window._rivalEvolucionActual = _prevCtxPiedra;
            }
        }

        // 💿 FIX: cada unidad usa el nivel de SU rival (no el `enemyLevel` global).
        for (const u of unidades) { if (u) u._nivelEquipoRival = rival.nivel; }
        const maxDiscosRival = (typeof maxDiscosPorNivelEquipo === 'function') ? maxDiscosPorNivelEquipo(rival.nivel) : (rival.nivel >= 5 ? 1 : 0);
        let discosEquipadosRival = (typeof contarDiscosEnUnidades === 'function') ? contarDiscosEnUnidades(unidades) : 0;
        // 🧠 Elegimos el MEJOR portador para cada objeto (no el primero con
        // hueco). Así la Cuchara Peculiar va al atacante especial (Cramorant)
        // y no al físico (Trevenant).
        const pendientes = rival.objetosAcumulados.slice();
        const sobrantes = [];
        for (const obj of pendientes) {
            const data = OBJETOS[obj];
            if (!data) continue;
            const esDisco = data.efecto && data.efecto.esDiscoUlti;
            if (esDisco && discosEquipadosRival >= maxDiscosRival) {
                // Ya tiene el máximo de discos para su nivel: se queda guardado.
                sobrantes.push(obj);
                continue;
            }

            let target = null;
            let mejorPunt = -Infinity;
            for (const u of unidades) {
                if (!u || u.esZacian || u.esArticuno || u.noEquiparObjetos) continue;

                // 🧠 Solo unidades que puedan aprovechar el perfil del objeto
                // (un físico no aprovecha Cuchara Peculiar / Gafas Especiales).
                if (typeof _objetoEncajaConPerfil === 'function' && !_objetoEncajaConPerfil(u, obj)) continue;

                const normales = (u.objetos || []).filter(o => {
                    const od = OBJETOS[o];
                    return !(od && od.efecto && od.efecto.esDiscoUlti);
                });
                const discos = (u.objetos || []).filter(o => {
                    const od = OBJETOS[o];
                    return od && od.efecto && od.efecto.esDiscoUlti;
                });
                if (esDisco) {
                    if (discos.length >= 1) continue;
                    if (u.nivel < 2) continue;
                } else {
                    if (normales.length >= 2) continue;
                }
                if (data.requerido) {
                    const tieneTipo = u.pokemon.tipos && u.pokemon.tipos.includes(data.requerido);
                    if (!tieneTipo) continue;
                }

                // Puntuación: tablero > banco, más nivel y más hueco primero
                let punt = 0;
                if (tablero.indexOf(u) !== -1) punt += 20;
                punt += (u.nivel || 1) * 10;
                punt += (esDisco ? (1 - discos.length) : (2 - normales.length)) * 5;
                if (punt > mejorPunt) { mejorPunt = punt; target = u; }
            }

            if (!target) {
                // Nadie puede aprovecharlo (o no hay hueco): se queda guardado.
                sobrantes.push(obj);
                continue;
            }

            let aplicado = false;
            try { aplicado = (aplicarObjeto(target, obj) === true); } catch (e) { aplicado = false; }
            if (aplicado) {
                if (esDisco) discosEquipadosRival++;
            } else {
                // 🆕 FIX: si no se pudo equipar, NO perder el objeto.
                sobrantes.push(obj);
            }
        }
        rival.objetosAcumulados = sobrantes;
    }

    // ============================================================
    // 5) SUBIR NIVEL (PAGANDO)
    // ============================================================
    const vivosEnTablero = tablero.filter(u => u && !u.esZacian).length;
    const equipoCompleto = vivosEnTablero >= maxSlot;

    let guardiaSubida = 0;
    while (guardiaSubida < 4 && oroRival >= _costeSubirNivelRival(rival.nivel)) {
        guardiaSubida++;
        const coste = _costeSubirNivelRival(rival.nivel);

        const debeSubir = equipoCompleto
            || (fase >= 6 && oroRival >= coste + 10)
            || (fase >= 10);

        if (!debeSubir) break;

        oroRival -= coste;
        rival.nivel++;
        console.log(`🎭 [avanzarRivalUnTurno] ${rival.nombre} sube a NIVEL ${rival.nivel} (-${coste}💰)`);

    }

    // ⭐ Asegurar Disco Definitivo para CUALQUIER rival de nivel 5+, aunque ya
    // estuviera en nivel 5 y no haya subido esta ronda. Si no tiene 2★, se
    // queda en su baúl hasta que pueda equiparlo.
    if (rival.nivel >= 5) {
        if (!rival.objetosAcumulados) rival.objetosAcumulados = [];
        // 🆕 FIX: máximo 1 Disco a nivel 5-7 y 2 a nivel 8 (igual que el jugador),
        // contando los equipados + los que ya están en el inventario.
        const _maxD = (typeof maxDiscosPorNivelEquipo === 'function') ? maxDiscosPorNivelEquipo(rival.nivel) : 1;
        const _eq = (typeof contarDiscosEnUnidades === 'function') ? contarDiscosEnUnidades([...tablero, ...banco]) : 0;
        const _inv = rival.objetosAcumulados.filter(o => o === "Disco Definitivo").length;
        if ((_eq + _inv) < _maxD) {
            rival.objetosAcumulados.push("Disco Definitivo");
            console.log(`💿 [avanzarRivalUnTurno] ${rival.nombre} tiene DISCO DEFINITIVO en el baúl (Nivel ${rival.nivel}, ${_eq} equipados)`);
        }
    }

    // ============================================================
    // 6) GASTAR ORO EN COMPRAS/REROLLS (con reserva + filtro familia)
    // ============================================================
    const RESERVA_MINIMA = 10;
    let intentosGasto = 0;
    const MAX_INTENTOS_GASTO = 12;
    const tiposRivalLocal = (rival.estrategia && rival.estrategia.tipos) || [];

    function _umbralGastoActual() {
        const oroDisponible = oroRival - RESERVA_MINIMA;
        if (oroDisponible <= 0) return Infinity;
        if (oroDisponible < 10) return Infinity;
        if (oroDisponible < 20) return 1;
        return MAX_INTENTOS_GASTO;
    }

    const familiasGasto = _familiasEnTablero();

    while (intentosGasto < _umbralGastoActual()) {
        intentosGasto++;

        const nombresConDos = {};
        for (let u of [...tablero, ...banco]) {
            if (!u || u.esZacian) continue;
            if (u.nivel !== 1) continue;
            nombresConDos[u.pokemon.nombre] = (nombresConDos[u.pokemon.nombre] || 0) + 1;
        }
        const nombresBuscados = Object.keys(nombresConDos).filter(n => nombresConDos[n] === 2);

        let comproAlgo = false;

        // Intento 1: completar fusión
        if (nombresBuscados.length > 0 && (oroRival - RESERVA_MINIMA) >= 2) {
            const vivosTablero = tablero.filter(Boolean).length;
            const hayHuecoTablero = vivosTablero < maxSlot && tablero.some(c => c === null);
            const hayHuecoBanco = banco.some(c => c === null);

            if (!hayHuecoTablero && !hayHuecoBanco) break;

            oroRival -= 2;
            // ⭐ Sesgo: forzar que la tienda incluya la especie a fusionar
            try { window._enemyTiendaForzarNombre = (typeof _enemyElegirEspecieSesgo === 'function') ? _enemyElegirEspecieSesgo([...tablero, ...banco]) : (nombresBuscados[0] || null); } catch (e) { window._enemyTiendaForzarNombre = null; }
            if (typeof generarTiendaEnemigo === 'function') generarTiendaEnemigo();

            const enTienda = (typeof enemyTienda !== 'undefined') ? enemyTienda : [];
            const candidatoFusion = enTienda.find(p =>
                p && nombresBuscados.includes(p.nombre) &&
                getCopiasDisponibles(p) > 0 &&
                oroRival >= p.coste &&
                (typeof puedeAnadirAlEquipoGrupoEevee !== 'function' || puedeAnadirAlEquipoGrupoEevee(p.nombre, [...tablero, ...banco]))
            );

            if (candidatoFusion && consumirDelPool(candidatoFusion.id)) {
                const nueva = new Unidad(candidatoFusion, 1, candidatoFusion.id, candidatoFusion.coste);
                nueva.equipo = 'enemy';

                const huecoBanco = banco.findIndex(c => c === null);
                if (huecoBanco !== -1) {
                    banco[huecoBanco] = nueva;
                } else if (hayHuecoTablero) {
                    const huecoTab = tablero.findIndex(c => c === null);
                    if (huecoTab !== -1) tablero[huecoTab] = nueva;
                    else { devolverAlPool(candidatoFusion.id); continue; }
                } else {
                    devolverAlPool(candidatoFusion.id);
                    continue;
                }

                oroRival -= candidatoFusion.coste;
                comproAlgo = true;
                console.log(`🔥 [avanzarRivalUnTurno] ${rival.nombre} completó fusión: ${candidatoFusion.nombre} (-${candidatoFusion.coste}💰, ${oroRival}💰)`);
            }
        }

        // 🧹 Familias que ya tienen un 3★ (no se compran más copias)
        const _familiasCon3 = function () {
            const set = new Set();
            for (const arr of [tablero, banco]) {
                for (const u of arr) {
                    if (!u || u.esZacian || u.nivel !== 3) continue;
                    const f = (typeof getFamiliaEvolutivaEnemigo === 'function')
                        ? getFamiliaEvolutivaEnemigo(u.pokemon)
                        : u.pokemon.nombre;
                    if (f) set.add(f);
                }
            }
            return set;
        };

        // Intento 2: comprar algo útil (con filtro de familia)
        if (!comproAlgo && (oroRival - RESERVA_MINIMA) >= 10) {
            const vivosTablero = tablero.filter(Boolean).length;
            const hayHuecoTablero = vivosTablero < maxSlot && tablero.some(c => c === null);
            const hayHuecoBanco = banco.some(c => c === null);

            if (!hayHuecoTablero && !hayHuecoBanco) break;

            oroRival -= 2;
            // ⭐ Sesgo: facilitar acumular pares/tríos para fusionar
            try { window._enemyTiendaForzarNombre = (typeof _enemyElegirEspecieSesgo === 'function') ? _enemyElegirEspecieSesgo([...tablero, ...banco]) : null; } catch (e) { window._enemyTiendaForzarNombre = null; }
            if (typeof generarTiendaEnemigo === 'function') generarTiendaEnemigo();

            const enTienda = (typeof enemyTienda !== 'undefined') ? enemyTienda : [];

            const _sin3Estrellas = function (p) {
                const f = (typeof getFamiliaEvolutivaEnemigo === 'function')
                    ? getFamiliaEvolutivaEnemigo(p)
                    : (p && p.nombre);
                return !f || !_familiasCon3().has(f);
            };

            const candidato = enTienda.find(p =>
                p &&
                getCopiasDisponibles(p) > 0 &&
                oroRival >= p.coste &&
                _pokemonAceptadoRival(p) &&
                _sin3Estrellas(p) &&
                _puedeComprarFamilia(p, familiasGasto)
            ) || enTienda.find(p =>
                p && getCopiasDisponibles(p) > 0 && oroRival >= p.coste &&
                _sin3Estrellas(p) &&
                _puedeComprarFamilia(p, familiasGasto)
            );

            if (candidato && consumirDelPool(candidato.id)) {
                const nueva = new Unidad(candidato, 1, candidato.id, candidato.coste);
                nueva.equipo = 'enemy';

                const huecoBanco = banco.findIndex(c => c === null);

                if (huecoBanco !== -1) {
                    banco[huecoBanco] = nueva;
                } else if (hayHuecoTablero) {
                    const huecoTab = tablero.findIndex(c => c === null);
                    if (huecoTab !== -1) tablero[huecoTab] = nueva;
                    else { devolverAlPool(candidato.id); continue; }
                } else {
                    devolverAlPool(candidato.id);
                    continue;
                }

                oroRival -= candidato.coste;
                comproAlgo = true;
                const famNueva = (typeof getFamiliaEvolutivaEnemigo === 'function')
                    ? getFamiliaEvolutivaEnemigo(candidato)
                    : candidato.nombre;
                if (famNueva) familiasGasto.add(famNueva);
                console.log(`🛒 [avanzarRivalUnTurno] ${rival.nombre} compró ${candidato.nombre} (-${candidato.coste}💰, ${oroRival}💰)`);
            }
        }

        if (!comproAlgo) break;
    }

    // ============================================================
    // 🆕 FIX E: TOPE DE ORO (siempre al final)
    // ============================================================
    if (oroRival > _TOPE_ORO_RIVAL) {
        const exceso = oroRival - _TOPE_ORO_RIVAL;
        oroRival = _TOPE_ORO_RIVAL;
        console.log(`💰 [avanzarRivalUnTurno] ${rival.nombre}: oro limitado a ${_TOPE_ORO_RIVAL} (descartados ${exceso}💰)`);
    }

    rival.oro = oroRival;

    // ============================================================
    // 🧹 Copias sobrantes de familias que ya tienen un 3★
    // ============================================================
    try {
        const f3 = new Set();
        for (const arr of [tablero, banco]) {
            for (const u of arr) {
                if (!u || u.esZacian || u.nivel !== 3) continue;
                const f = (typeof getFamiliaEvolutivaEnemigo === 'function')
                    ? getFamiliaEvolutivaEnemigo(u.pokemon)
                    : u.pokemon.nombre;
                if (f) f3.add(f);
            }
        }
        if (f3.size > 0) {
            for (const arr of [tablero, banco]) {
                for (let i = 0; i < arr.length; i++) {
                    const u = arr[i];
                    if (!u || u.esZacian || u.nivel >= 3) continue;
                    const f = (typeof getFamiliaEvolutivaEnemigo === 'function')
                        ? getFamiliaEvolutivaEnemigo(u.pokemon)
                        : u.pokemon.nombre;
                    if (!f || !f3.has(f)) continue;
                    if (typeof devolverAlPool === 'function') devolverAlPool(u.baseId, u.nivel === 2 ? 3 : 1);
                    console.log(`🧹 [avanzarRivalUnTurno] ${rival.nombre} vende ${u.pokemon.nombre} (${u.nivel}★): ya tiene 3★ de su familia`);
                    arr[i] = null;
                }
            }
        }
    } catch (e) { }

        // ============================================================
    // 🆕 FIX B (2/2): volver a subir banco por si quedó algo
    // ============================================================
    {
        let guardiaFinal = 0;
        let vivosFinal = tablero.filter(Boolean).length;
        while (vivosFinal < maxSlot && guardiaFinal < 8) {
            guardiaFinal++;
            const idxBanco = banco.findIndex(u => u && !u.esZacian);
            if (idxBanco === -1) break;

            // 🆕 FIX: usar el patrón melee/backline
            const unidadBanco = banco[idxBanco];
            const rolUnidad = (typeof rolColocacionDesdePokemonData === 'function')
                ? rolColocacionDesdePokemonData(unidadBanco.pokemon)
                : 'melee';

            let yaColocadasDelRol = 0;
            for (let t of tablero) {
                if (!t || t.esZacian) continue;
                const esFrontT = (typeof esPokemonFrontlineEnemigo === 'function')
                    ? esPokemonFrontlineEnemigo(t.pokemon)
                    : true;
                if ((esFrontT ? 'melee' : 'backline') === rolUnidad) yaColocadasDelRol++;
            }

            let idxTablero = (typeof obtenerIndiceColocacionInicial === 'function')
                ? obtenerIndiceColocacionInicial('enemy', rolUnidad, yaColocadasDelRol)
                : -1;

            if (idxTablero === -1 || tablero[idxTablero] !== null) {
                idxTablero = tablero.findIndex(c => !c);
            }
            if (idxTablero === -1) break;

            tablero[idxTablero] = unidadBanco;
            banco[idxBanco] = null;
            vivosFinal++;
        }
    }

    const tableroFinal = tablero.filter(Boolean).length;
    console.log(`🤖 [avanzarRivalUnTurno] ${rival.nombre}: nivel ${rival.nivel}, ${tableroFinal}/${maxSlot} unidades, ${oroRival}💰`);

    rival._equipoGuardado = {
        tablero: tablero.map(u => u ? u.clonarParaCombate() : null),
        banquillo: banco.map(u => u ? u.clonarParaCombate() : null)
    };

    } finally {
        if (typeof window !== 'undefined') {
            if (_prevEquipoRivalEnProceso === undefined) delete window._equipoRivalEnProceso;
            else window._equipoRivalEnProceso = _prevEquipoRivalEnProceso;
        }
    }
}
window.avanzarRivalUnTurno = avanzarRivalUnTurno;

// ============================================================
// FORZAR FUSIONES DEL RIVAL ACTIVO
// ============================================================
function forzarFusionesRivalActivo() {
    if (!window.rivalActual) return;
    if (typeof enemyBoard === 'undefined' || typeof enemyBanquillo === 'undefined') return;
    if (typeof enemyTienda === 'undefined' || typeof enemyGold === 'undefined') return;
    if (typeof generarTiendaEnemigo !== 'function') return;
    if (typeof consumirDelPool !== 'function') return;
    if (typeof getCopiasDisponibles !== 'function') return;
    if (typeof Unidad === 'undefined') return;

    const conteo = {};
    for (let u of enemyBoard) {
        if (!u || u.esZacian || u.esArticuno) continue;
        if (u.nivel !== 1) continue;
        const n = u.pokemon.nombre;
        conteo[n] = (conteo[n] || 0) + 1;
    }
    for (let u of enemyBanquillo) {
        if (!u || u.esZacian || u.esArticuno) continue;
        if (u.nivel !== 1) continue;
        const n = u.pokemon.nombre;
        conteo[n] = (conteo[n] || 0) + 1;
    }

    const nombresConDos = Object.keys(conteo).filter(n => conteo[n] === 2);

    if (nombresConDos.length === 0) return;

    console.log(`🔨 [forzarFusiones] ${window.rivalActual.nombre} tiene ${nombresConDos.length} Pokémon a 2 copias: ${nombresConDos.join(', ')}`);

    for (let reroll = 0; reroll < 6 && enemyGold >= 2; reroll++) {
        const hayTercera = enemyTienda.some(p =>
            p && nombresConDos.includes(p.nombre) && getCopiasDisponibles(p) > 0
        );
        if (hayTercera) break;
        enemyGold -= 2;
        generarTiendaEnemigo();
        console.log(`🎲 [forzarFusiones] ${window.rivalActual.nombre} reroll forzado para completar fusión (${reroll + 1}/6)`);
    }

    let compradaAlguna = false;
    for (let nombre of nombresConDos) {
        // 🦊 Exclusividad Eevee: no completar fusiones de Eevee si el rival ya tiene una evolución suya
        if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(nombre, equipoEnemigoCompleto())) continue;
        const p = enemyTienda.find(x => x && x.nombre === nombre && getCopiasDisponibles(x) > 0);
        if (!p) continue;
        if (enemyGold < p.coste) continue;
        if (!consumirDelPool(p.id)) continue;

        const nueva = new Unidad(p, 1, p.id, p.coste);
        nueva.equipo = 'enemy';

        const huecoBanco = enemyBanquillo.findIndex(c => c === null);
        if (huecoBanco !== -1) {
            enemyBanquillo[huecoBanco] = nueva;
        } else {
            const huecoTablero = enemyBoard.findIndex(c => c === null);
            if (huecoTablero !== -1) {
                enemyBoard[huecoTablero] = nueva;
            } else {
                if (typeof devolverAlPool === 'function') devolverAlPool(p.id);
                continue;
            }
        }

        enemyGold -= p.coste;
        const idxT = enemyTienda.indexOf(p);
        if (idxT !== -1) enemyTienda.splice(idxT, 1);

        console.log(`🛒 [forzarFusiones] ${window.rivalActual.nombre} compró 3ª copia de ${nombre} para fusión forzada`);
        compradaAlguna = true;
        break;
    }

    if (typeof enemyVerificarTodasLasFusiones === 'function') {
        enemyVerificarTodasLasFusiones();
    }
}
window.forzarFusionesRivalActivo = forzarFusionesRivalActivo;

// ============================================================
// CALCULAR PODER DE UN RIVAL
// ============================================================
function calcularPoderRival(rival) {
    if (!rival) return 0;
    return (rival.nivel || 1) * 100 + (rival.victorias || 0) * 50 + (rival.derrotas || 0) * 20;
}

// ============================================================
// 🏆 SNAPSHOT DEL RIVAL ACTIVO (para la pantalla final)
// ============================================================
function snapshotRivalActivo() {
    if (!window.rivalActual || !window.torneoRivales) return null;
    const r = window.torneoRivales.find(x => x.nombre === window.rivalActual.nombre);
    if (!r) return null;

    const hp = Number(enemyHealth);
    r.vida = Number.isFinite(hp) ? Math.max(0, hp) : r.vida;
    r.oro = (typeof enemyGold === 'number') ? enemyGold : r.oro;
    r.nivel = (typeof enemyLevel === 'number') ? enemyLevel : r.nivel;
    r.racha = (enemyWinStreak || 0) - (enemyLossStreak || 0);
    r.eliminado = (typeof r.vida === 'number') ? r.vida <= 0 : r.eliminado;

    if (typeof enemyBoard !== 'undefined' && typeof enemyBanquillo !== 'undefined') {
        const tableroSnap = enemyBoard.map(u => u ? u.clonarParaCombate() : null);
        const banquilloSnap = enemyBanquillo.map(u => u ? u.clonarParaCombate() : null);
        // Si el tablero ya se limpió tras el combate, conservar el último
        // snapshot bueno (con sus objetos) en vez de dejar el equipo vacío.
        if (tableroSnap.some(Boolean) || banquilloSnap.some(Boolean)) {
            r._equipoGuardado = { tablero: tableroSnap, banquillo: banquilloSnap };
        }
    }
    return r;
}

// ============================================================
// ⚖️ IGUALAR OBJETOS DE LOS RIVALES VIVOS CON EL JUGADOR
// ============================================================
// El jugador puede acabar con 3 objetos por unidad; algunos rivales
// (sobre todo los que no han sido el rival activo) se quedaban con menos.
// Aquí, al final de cada ronda, se rellena su equipo hasta el mismo número
// de objetos equipados, respetando sus huecos (2 normales + 1 disco).
function _contarObjetosEquipados(unidades) {
    return (unidades || []).reduce((n, u) => n + ((u && Array.isArray(u.objetos)) ? u.objetos.length : 0), 0);
}

function _slotsObjetosRival(u) {
    if (!u) return 0;
    return 2 + ((u.nivel || 1) >= 2 ? 1 : 0);
}

function _objetoUtilRival(rival, unidad, yaEnUnidad) {
    const tipos = (rival.estrategia && rival.estrategia.tipos) || [];
    const candidatos = [];
    for (const nombre in OBJETOS) {
        const d = OBJETOS[nombre];
        if (!d || !d.efecto) continue;
        if (d.efecto.esDiscoUlti) continue; // los discos van aparte
        if (yaEnUnidad.includes(nombre)) continue;
        if (d.requerido && (!unidad.pokemon || !(unidad.pokemon.tipos || []).includes(d.requerido))) continue;

        let score = 0;
        if (d.efecto.tipoBonus) {
            if (tipos.includes(d.efecto.tipoBonus)) score += 100;
            else score -= 50;
        }
        if (d.efecto.damagePercent || d.efecto.attackPercent || d.efecto.spAttackPercent) score += 12;
        if (d.efecto.hpBonus || d.efecto.defense || d.efecto.spDefense) score += 10;
        if (d.efecto.regenPorSegundo || d.efecto.escudoPorcentaje) score += 14;
        candidatos.push({ nombre, score });
    }
    candidatos.sort((a, b) => b.score - a.score);
    if (!candidatos.length) return null;
    // Evitar colocar chips de otra estrategia si no hay nada mejor.
    if (candidatos[0].score < -40) return null;
    return candidatos[0].nombre;
}

// 🎯 Objetivo de objetos según la ronda (rondas de tienda de objetos):
// 3, 7, 9, 13, 15, 19, 21, 25, 27, 31... → 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.
// No depende de cuántos tenga el jugador; es el cupo normal de la partida.
function objetosObjetivoPorRonda(rondaParam) {
    const r = Math.max(1, Number(rondaParam) || 1);
    let n = 0;
    for (let x = 3; x <= r; x += 6) n++;
    for (let x = 7; x <= r; x += 6) n++;
    return n;
}

function _quitarObjetosRival(unidades, cantidad) {
    let sobrante = Math.max(0, cantidad);
    // Primero normales (desde el final), luego discos si aún sobran.
    for (const u of unidades) {
        if (!u || !Array.isArray(u.objetos)) continue;
        for (let i = u.objetos.length - 1; i >= 0 && sobrante > 0; i--) {
            const od = OBJETOS[u.objetos[i]];
            if (od && od.efecto && od.efecto.esDiscoUlti) continue;
            u.objetos.splice(i, 1);
            sobrante--;
            if (typeof recalcularEfectosObjetos === 'function') recalcularEfectosObjetos(u);
        }
    }
    for (const u of unidades) {
        if (!u || !Array.isArray(u.objetos)) continue;
        for (let i = u.objetos.length - 1; i >= 0 && sobrante > 0; i--) {
            const od = OBJETOS[u.objetos[i]];
            if (!(od && od.efecto && od.efecto.esDiscoUlti)) continue;
            u.objetos.splice(i, 1);
            sobrante--;
            if (typeof recalcularEfectosObjetos === 'function') recalcularEfectosObjetos(u);
        }
    }
    return cantidad - sobrante;
}

function igualarObjetosRivales() {
    if (!window.torneoRivales || window.torneoRivales.length === 0) return;

    const rondaActual = (typeof ronda !== 'undefined' && Number(ronda) > 0)
        ? Number(ronda)
        : (typeof fase !== 'undefined' ? Number(fase) : 1);
    const objetivoRonda = objetosObjetivoPorRonda(rondaActual);

    for (const r of window.torneoRivales) {
        // Incluimos también a los eliminados: no vuelven a combatir, pero
        // aparecen en el ranking final y deben mostrar un equipo coherente.
        const g = r._equipoGuardado;
        if (!g || !Array.isArray(g.tablero)) continue;

        const unidades = [...(g.tablero || []), ...(g.banquillo || [])].filter(Boolean);
        if (unidades.length === 0) continue;

        for (const u of unidades) u._nivelEquipoRival = r.nivel || 1;

        let actuales = _contarObjetosEquipados(unidades);
        const objetosAntes = actuales;
        // 🎯 Cupo = 1 objeto por ronda de tienda + los Discos Definitivos
        // que le corresponden por nivel (1 desde nivel 5, 2 desde nivel 8).
        const discosObjetivo = (typeof maxDiscosPorNivelEquipo === 'function')
            ? maxDiscosPorNivelEquipo(r.nivel || 1)
            : 0;
        // Huecos reales: 2 normales por unidad + como máximo los discos
        // que permite el nivel del equipo (no uno por cada unidad 2★).
        const normalSlots = unidades.reduce((n) => n + 2, 0);
        const discSlots = unidades.reduce((n, u) => n + ((u.nivel || 1) >= 2 ? 1 : 0), 0);
        const maxSlots = normalSlots + Math.min(discSlots, discosObjetivo);
        const objetivo = Math.min(objetivoRonda + discosObjetivo, maxSlots);

        // Si lleva MÁS objetos que el cupo de la ronda, quitar el exceso.
        if (actuales > objetivo) {
            const quitados = _quitarObjetosRival(unidades, actuales - objetivo);
            actuales -= quitados;
            if (quitados > 0) {
                console.log(`⚖️ [OBJETOS] ${r.nombre}: ${objetosAntes} → ${actuales} (cupo ${objetivoRonda} tienda + ${discosObjetivo} discos = ${objetivo})`);
            }
            continue;
        }

        let faltan = objetivo - actuales;
        if (faltan <= 0) continue;

        // 1) Discos disponibles según el nivel del rival
        const maxDiscos = (typeof maxDiscosPorNivelEquipo === 'function') ? maxDiscosPorNivelEquipo(r.nivel || 1) : 0;
        let discos = (typeof contarDiscosEnUnidades === 'function') ? contarDiscosEnUnidades(unidades) : 0;
        if (discos < maxDiscos) {
            for (const u of unidades) {
                if (faltan <= 0 || discos >= maxDiscos) break;
                if (!u || u.esZacian || u.esArticuno || u.noEquiparObjetos) continue;
                if ((u.nivel || 1) < 2) continue;
                if (!u.objetos) u.objetos = [];
                if (u.objetos.some(o => { const od = OBJETOS[o]; return od && od.efecto && od.efecto.esDiscoUlti; })) continue;
                u.objetos.push('Disco Definitivo');
                if (typeof recalcularEfectosObjetos === 'function') recalcularEfectosObjetos(u);
                discos++; actuales++; faltan--;
            }
        }

        // 2) Objetos normales (máx. 2 por unidad)
        for (const u of unidades) {
            if (faltan <= 0) break;
            if (!u || u.esZacian || u.esArticuno || u.noEquiparObjetos) continue;
            if (!u.objetos) u.objetos = [];
            const normales = u.objetos.filter(o => { const od = OBJETOS[o]; return !(od && od.efecto && od.efecto.esDiscoUlti); });
            let huecos = Math.max(0, 2 - normales.length);
            while (huecos > 0 && faltan > 0) {
                const obj = _objetoUtilRival(r, u, u.objetos);
                if (!obj) break;
                u.objetos.push(obj);
                if (typeof recalcularEfectosObjetos === 'function') recalcularEfectosObjetos(u);
                huecos--; actuales++; faltan--;
            }
        }

        if (actuales > objetosAntes) {
            console.log(`⚖️ [OBJETOS] ${r.nombre}: ${objetosAntes} → ${actuales} objetos equipados (cupo ${objetivoRonda} tienda + ${discosObjetivo} discos = ${objetivo})`);
        }
    }
}

window.snapshotRivalActivo = snapshotRivalActivo;
window.igualarObjetosRivales = igualarObjetosRivales;
window.objetosObjetivoPorRonda = objetosObjetivoPorRonda;

// ============================================================
// SIMULAR COMBATES ENTRE RIVALES (rondas PvP)
// ============================================================
function simularCombatesRivales(rivalDelJugador, parejasRonda) {
    if (window._modoOnline) return; // 🆕 online 1v1: sin torneo IA
    if (!window.torneoRivales || window.torneoRivales.length === 0) return;

    if (typeof fase !== 'undefined' && fase <= 1) {
        console.log(`👾 Ronda ${fase} (PvE de arranque): no se simulan combates entre rivales.`);
        return;
    }

    // 🏆 Si ya no queda ningún rival vivo, no simular un combate fantasma
    // que retrase la pantalla de victoria total.
    if (!window.torneoRivales.some(r => !r.eliminado)) {
        console.log('🏆 Torneo terminado: no se simulan más combates.');
        return;
    }

    if (window.torneoRivales) {
        window.torneoRivales.forEach(r => {
            // 🆕 El rival al que se enfrentó el jugador NO se resetea aquí:
            // su ✔/✖ y su -X los acaba de escribir combatir.js. Si se
            // pusieran a null, era el único que se quedaba sin el daño en
            // el ranking mientras los simulados sí lo mostraban.
            if (rivalDelJugador && r.nombre === rivalDelJugador.nombre) return;
            r._estadoRonda = null;
            r._danoRonda = null;
        });
    }

    const rivalesVivos = window.torneoRivales.filter(r =>
        !r.eliminado && r.nombre !== (rivalDelJugador ? rivalDelJugador.nombre : null)
    );

    const nombreExcluido = (rivalDelJugador && rivalDelJugador.nombre) ? rivalDelJugador.nombre : '(ninguno)';

    console.log(`🎲 [TORNEO] Simulación de ronda ${fase}`);
    console.log(`   🎭 Rival del jugador (EXCLUIDO de simulación): ${nombreExcluido}`);
    console.log(`   🎭 Rival en pantalla (window.rivalActual): ${window.rivalActual ? window.rivalActual.nombre : '(ninguno)'}`);
    console.log(`   👥 Rivales que SÍ simulan (${rivalesVivos.length}):`);
    rivalesVivos.forEach(r => {
        console.log(`      - ${r.nombre} (HP ${r.vida}, nivel ${r.nivel}, ${r.oro || 0}💰)`);
    });

    if (rivalesVivos.length < 2) {
        // ============================================================
        // 🤝 RIVAL SIN PAREJA: combate contra el equipo de OTRO rival
        // ============================================================
        // Antes perdía HP "por inanición" sin combatir. Ahora disputa un
        // combate simulado contra el equipo guardado de otro rival (los
        // eliminados siguen teniendo su equipo) y tiene las mismas
        // consecuencias que cualquier combate: si pierde, pierde HP y racha;
        // si gana, gana oro y racha.
        // ============================================================
        console.log(`   🤝 Menos de 2 rivales: el rival suelto combate contra el equipo de otro rival.`);

        const topeOro = (typeof _TOPE_ORO_RIVAL === 'number') ? _TOPE_ORO_RIVAL : 60;

        for (const r of rivalesVivos) {
            if (!r || r.eliminado) continue;

            // Candidatos "fantasma": SOLO rivales que sigan VIVOS (los
            // eliminados nunca) y, además, tu propio equipo actual.
            const candidatos = [];

            (window.torneoRivales || []).forEach(x => {
                if (!x || x === r || x.nombre === r.nombre) return;
                if (x.eliminado) return;                       // 🚫 eliminados nunca
                if (!x._equipoGuardado || !Array.isArray(x._equipoGuardado.tablero)) return;
                if (!x._equipoGuardado.tablero.some(u => !!u)) return;
                candidatos.push({ etiqueta: x.nombre, poder: calcularPoderRival(x) });
            });

            if (typeof tablero !== 'undefined' && Array.isArray(tablero)
                && tablero.some(u => !!u)
                && (typeof vidaJugador === 'undefined' || vidaJugador > 0)) {
                candidatos.push({
                    etiqueta: 'tu equipo',
                    poder: calcularPoderRival({
                        nivel: (typeof nivelJugador === 'number') ? nivelJugador : 1,
                        victorias: (typeof victorias === 'number') ? victorias : 0,
                        derrotas: 0
                    })
                });
            }

            // Sin nadie contra quien pelear: comportamiento antiguo (inanición)
            if (candidatos.length === 0) {
                const daño = 3 + Math.floor(Math.random() * 3);
                r.vida = Math.max(0, r.vida - daño);
                r._estadoRonda = 'loss';
                r._danoRonda = daño;
                r.derrotas = (r.derrotas || 0) + 1;
                r.racha = r.racha < 0 ? r.racha - 1 : -1;
                if (r.vida <= 0) r.eliminado = true;
                console.log(`   💀 ${r.nombre} -${daño} HP (sin equipo rival al que enfrentarse)`);
                continue;
            }

            const fantasma = candidatos[Math.floor(Math.random() * candidatos.length)];

            const poderR = calcularPoderRival(r);
            const poderF = fantasma.poder || 1;
            const probGana = poderR / (poderR + poderF || 1);
            const gana = Math.random() < probGana;

            const oroActual = (typeof r.oro === 'number' && !isNaN(r.oro)) ? r.oro : 10;
            const ingreso = calcularIngresoRival(r, gana);

            if (gana) {
                r._estadoRonda = 'win';
                r._danoRonda = null;
                r.victorias = (r.victorias || 0) + 1;
                r.racha = r.racha > 0 ? r.racha + 1 : 1;
                const oroNuevo = Math.min(oroActual + ingreso, topeOro);
                r.oro = oroNuevo;
                console.log(`   ⚔️ ${r.nombre} venció al equipo fantasma de ${fantasma.etiqueta} (+${ingreso} oro → ${oroNuevo}💰)`);
            } else {
                const vivasGanador = 1 + Math.floor(Math.random() * 4);
                const rondaTerminada = (typeof fase === 'number') ? fase - 1 : undefined;
                const daño = (typeof getDañoRealPorDerrota === 'function')
                    ? getDañoRealPorDerrota(vivasGanador, rondaTerminada)
                    : 5;
                r.vida = Math.max(0, r.vida - daño);
                r._estadoRonda = 'loss';
                r._danoRonda = daño;
                r.derrotas = (r.derrotas || 0) + 1;
                r.racha = r.racha < 0 ? r.racha - 1 : -1;
                const oroNuevo = Math.min(oroActual + ingreso, topeOro);
                r.oro = oroNuevo;
                console.log(`   ⚔️ ${r.nombre} perdió contra el equipo fantasma de ${fantasma.etiqueta} (-${daño} HP → ${r.vida} HP, +${ingreso} oro)`);
                if (r.vida <= 0) {
                    r.eliminado = true;
                    console.log(`   💀 ${r.nombre} ELIMINADO del torneo`);
                }
            }
        }
        return;
    }

    const parejasFuente = (Array.isArray(parejasRonda) && parejasRonda.length > 0)
        ? parejasRonda
        : ((window._rankingEmparejado && Array.isArray(window._parejasRanking))
            ? window._parejasRanking
            : null);

    let parejasSimulacion = null;
    const solos = [];

    if (parejasFuente && parejasFuente.length > 0) {
        const mapaRivales = new Map();
        rivalesVivos.forEach(r => mapaRivales.set(r.nombre, r));

        parejasSimulacion = [];
        for (const p of parejasFuente) {
            const miembros = (Array.isArray(p) ? p : [])
                .map(nombre => mapaRivales.get(nombre))
                .filter(Boolean);

            if (miembros.length === 2) parejasSimulacion.push(miembros);
            else if (miembros.length === 1) solos.push(miembros[0]);
        }

        // 🆕 Los que se han quedado sin pareja (su compañero murió o es el
        // rival actual del jugador) se emparejan entre ellos. Antes ambos
        // "descansaban" aunque pudieran pelear (p. ej. N y Rojo).
        if (solos.length >= 2) {
            const pendientes = solos.splice(0, solos.length);
            for (let i = 0; i < pendientes.length - 1; i += 2) {
                parejasSimulacion.push([pendientes[i], pendientes[i + 1]]);
            }
            if (pendientes.length % 2 === 1) {
                solos.push(pendientes[pendientes.length - 1]);
            }
        }

        console.log(`🔗 [TORNEO] Parejas de la ronda terminada: ${parejasSimulacion.length} combate(s), ${solos.length} descanso(s)`);
    }

    let barajados;
    if (parejasSimulacion) {
        barajados = parejasSimulacion.flat();
    } else {
        barajados = [...rivalesVivos];
        for (let i = barajados.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [barajados[i], barajados[j]] = [barajados[j], barajados[i]];
        }

        if (barajados.length % 2 === 1) {
            const suelto = barajados.pop();
            if (suelto) solos.push(suelto);
        }
    }

    function calcularIngresoRival(rival, gano) {
        const oroActual = (typeof rival.oro === 'number' && !isNaN(rival.oro)) ? rival.oro : 10;
        let ingreso = 5;
        ingreso += Math.min(3, Math.floor(oroActual / 10));
        let rachaBonus = 0;
        if (rival.racha >= 5) rachaBonus = 3;
        else if (rival.racha >= 3) rachaBonus = 2;
        else if (rival.racha >= 2) rachaBonus = 1;
        else if (rival.racha <= -4) rachaBonus = 2;
        else if (rival.racha <= -2) rachaBonus = 1;
        ingreso += rachaBonus;
        const nivelRival = (typeof rival.nivel === 'number' && !isNaN(rival.nivel)) ? rival.nivel : 1;
        const nivelJugadorActual = (typeof nivelJugador === 'number') ? nivelJugador : 1;
        ingreso += Math.max(0, nivelJugadorActual - nivelRival);
        if (gano) ingreso += 1;
        return Math.max(0, Math.floor(ingreso));
    }

    for (const suelto of solos) {
        if (!suelto || suelto.eliminado) continue;
        const ingresoBye = calcularIngresoRival(suelto, false);
        suelto.oro = Math.min(
            (typeof suelto.oro === 'number' ? suelto.oro : 10) + ingresoBye,
            _TOPE_ORO_RIVAL
        );
        suelto._estadoRonda = 'bye';
        suelto._danoRonda = null;
        console.log(`   😴 ${suelto.nombre}: DESCANSA esta ronda (+${ingresoBye} oro, sin combate)`);
    }

    const resultados = [];

    for (let i = 0; i < barajados.length - 1; i += 2) {
        const r1 = barajados[i];
        const r2 = barajados[i + 1];
        if (!r1 || !r2) continue;

        const poder1 = calcularPoderRival(r1);
        const poder2 = calcularPoderRival(r2);
        const prob1 = poder1 / (poder1 + poder2);

        const r1Gana = Math.random() < prob1;

        const ganador = r1Gana ? r1 : r2;
        const perdedor = r1Gana ? r2 : r1;

        const vivasGanador = 1 + Math.floor(Math.random() * 4);
        const rondaTerminada = (typeof fase === 'number') ? fase - 1 : undefined;
        const daño = (typeof getDañoRealPorDerrota === 'function')
            ? getDañoRealPorDerrota(vivasGanador, rondaTerminada)
            : 5;
        perdedor.vida = Math.max(0, perdedor.vida - daño);

        ganador._estadoRonda = 'win';
        ganador._danoRonda = null;
        perdedor._estadoRonda = 'loss';
        perdedor._danoRonda = daño;

        ganador.victorias++;
        ganador.racha = ganador.racha > 0 ? ganador.racha + 1 : 1;
        perdedor.derrotas++;
        perdedor.racha = perdedor.racha < 0 ? perdedor.racha - 1 : -1;

        const ingresoGanador = calcularIngresoRival(ganador, true);
        const ingresoPerdedor = calcularIngresoRival(perdedor, false);

        const oroGanadorActual = (typeof ganador.oro === 'number' ? ganador.oro : 10);
        const oroPerdedorActual = (typeof perdedor.oro === 'number' ? perdedor.oro : 10);

        ganador.oro = Math.min(oroGanadorActual + ingresoGanador, _TOPE_ORO_RIVAL);
        perdedor.oro = Math.min(oroPerdedorActual + ingresoPerdedor, _TOPE_ORO_RIVAL);

        console.log(`💰 ${ganador.nombre} (gana): +${ingresoGanador} oro → ${ganador.oro}💰`);
        console.log(`💰 ${perdedor.nombre} (pierde): +${ingresoPerdedor} oro → ${perdedor.oro}💰`);

        if (perdedor.vida <= 0) {
            perdedor.eliminado = true;
            console.log(`💀 ${perdedor.nombre} ELIMINADO del torneo`);
        }

        resultados.push({ ganador: ganador.nombre, perdedor: perdedor.nombre, daño });
    }

    if (resultados.length > 0) {
        console.log(`⚔️ Combates simulados entre rivales (${resultados.length}):`);
        resultados.forEach((r, i) => {
            const ganador = window.torneoRivales.find(x => x.nombre === r.ganador);
            const perdedor = window.torneoRivales.find(x => x.nombre === r.perdedor);
            const hpG = ganador ? ganador.vida : '?';
            const hpP = perdedor ? perdedor.vida : '?';
            console.log(`   ${i + 1}. ${r.ganador} (${hpG} HP) venció a ${r.perdedor} (${hpP} HP, -${r.daño})`);
        });
    }

    const vivos = window.torneoRivales.filter(r => !r.eliminado);
    const conVidaCompleta = vivos.filter(r => r.vida >= 50).length;
    const conVidaMenor = vivos.filter(r => r.vida < 50 && r.vida > 0).length;

    console.log(`📊 [TORNEO] Estado tras la simulación:`);
    console.log(`   🏆 Total rivales vivos: ${vivos.length}`);
    console.log(`   💚 Con vida completa (≥50 HP): ${conVidaCompleta}`);
    console.log(`   🩸 Con vida reducida (<50 HP): ${conVidaMenor}`);
    console.log(`   🎮 Tú (jugador): ${vidaJugador} HP`);
    vivos.forEach(r => {
        const marca = r.vida >= 50 ? '💚' : '🩸';
        console.log(`      ${marca} ${r.nombre}: ${r.vida} HP (nivel ${r.nivel}, ${r.oro || 0}💰)`);
    });
}

// ============================================================
// SIMULAR COMBATES PvE ENTRE RIVALES Y MONSTRUOS
// ============================================================
function simularCombatesPvE(rondaPvE, rivalDelJugador) {
    if (!window.torneoRivales || window.torneoRivales.length === 0) return;

    const r = (typeof rondaPvE === 'number') ? rondaPvE : fase;

    const esFaseArranque = (r === 1);

    const configMonstruo = (typeof MONSTRUOS_PVE !== 'undefined') ? MONSTRUOS_PVE[r] : null;
    const nombreMonstruo = configMonstruo ? configMonstruo.nombre : `Monstruo ronda ${r}`;

    if (window.torneoRivales) {
        window.torneoRivales.forEach(rv => {
            rv._estadoRonda = null;
            rv._danoRonda = null;
        });
    }

    const rivales = window.torneoRivales.filter(x =>
        !x.eliminado && x.nombre !== (rivalDelJugador ? rivalDelJugador.nombre : null)
    );

    console.log(`👾 [TORNEO] Ronda PvE ${r} (${nombreMonstruo}) — recompensa gratuita para todos`);
    console.log(`   🎭 Rival del jugador (EXCLUIDO, ya peleó contra el monstruo real): ${rivalDelJugador ? rivalDelJugador.nombre : '(ninguno)'}`);
    console.log(`   👥 Rivales que reciben recompensa (${rivales.length}):`);

    if (rivales.length === 0) return;

    for (const rival of rivales) {
        const nivelRival = rival.nivel || 1;
        const oroActual = (typeof rival.oro === 'number' && !isNaN(rival.oro)) ? rival.oro : 10;

        let ingreso = 0;

        if (!esFaseArranque) {
            ingreso = 5;
            ingreso += Math.min(3, Math.floor(oroActual / 10));
            let rachaBonus = 0;
            if (rival.racha >= 5) rachaBonus = 3;
            else if (rival.racha >= 3) rachaBonus = 2;
            else if (rival.racha >= 2) rachaBonus = 1;
            else if (rival.racha <= -4) rachaBonus = 2;
            else if (rival.racha <= -2) rachaBonus = 1;
            ingreso += rachaBonus;
            const nivelJugadorActual = (typeof nivelJugador === 'number') ? nivelJugador : 1;
            ingreso += Math.max(0, nivelJugadorActual - nivelRival);
            ingreso += 1;
        }

        rival.oro = Math.min(oroActual + Math.max(0, ingreso), _TOPE_ORO_RIVAL);
        rival.victorias = (rival.victorias || 0) + 1;

        rival._estadoRonda = 'win';
        rival._danoRonda = null;

        if (esFaseArranque) {
            console.log(`   ✅ ${rival.nombre}: GANA contra ${nombreMonstruo} (sin oro, ronda de arranque) — nivel ${rival.nivel}, HP ${rival.vida}`);
        } else {
            console.log(`   ✅ ${rival.nombre}: GANA contra ${nombreMonstruo} (+${ingreso}💰, nivel ${rival.nivel}, HP ${rival.vida})`);
        }
    }

    const vivos = window.torneoRivales.filter(x => !x.eliminado);
    console.log(`📊 [TORNEO PvE] Estado tras la ronda:`);
    console.log(`   🏆 Total rivales vivos: ${vivos.length}`);
    console.log(`   🎮 Tú (jugador): ${vidaJugador} HP`);
    vivos.forEach(x => {
        const marca = x.vida >= 50 ? '💚' : '🩸';
        const rachaStr = (x.racha !== 0) ? ` | racha ${x.racha > 0 ? '+' : ''}${x.racha}` : '';
        console.log(`      ${marca} ${x.nombre}: ${x.vida} HP (nivel ${x.nivel}${rachaStr}, ${x.oro || 0}💰)`);
    });
}
window.simularCombatesPvE = simularCombatesPvE;

// ============================================================
// 🏅 ORDEN DE ELIMINACIÓN (posiciones finales tipo TFT)
// ============================================================
// Cada rival eliminado recibe un número de orden. Así el resumen final puede
// ordenar por "cuándo cayó" (el último eliminado = 2º) en vez de por HP.
// ============================================================
window._contadorEliminaciones = window._contadorEliminaciones || 0;

function _registrarEliminacionesPendientes() {
    if (!window.torneoRivales) return;
    window.torneoRivales.forEach(r => {
        if (r && r.eliminado && !r._ordenEliminacion) {
            window._contadorEliminaciones = (window._contadorEliminaciones || 0) + 1;
            r._ordenEliminacion = window._contadorEliminaciones;
        }
    });
}
window._registrarEliminacionesPendientes = _registrarEliminacionesPendientes;

// ============================================================
// 🏅 AVISO DE EVOLUCIÓN / SUBIDA DE ESTRELLAS DE UN RIVAL
// Muestra una chapa (estrellas + retrato) en la fila del rival en el
// ranking, en lugar de la animación de evolución del jugador.
// ============================================================

// Coloca las chapas de evolución a la derecha de su fila (solo escritorio).
function ubicarAvisosEvolucionRanking(panel) {
    const p = panel || document.getElementById('rankingTorneo');
    if (!p) return;
    const esMovilHoriz = (typeof window.matchMedia === 'function')
        && window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
    const esDesktopRanking = window.innerWidth > 1100 || (window.innerWidth >= 761 && !esMovilHoriz);
    p.querySelectorAll('.ranking-aviso').forEach(function (av) {
        if (!esDesktopRanking) {
            av.style.position = '';
            av.style.left = '';
            av.style.top = '';
            return;
        }
        const fila = av.parentElement;
        if (!fila) return;
        const rr = fila.getBoundingClientRect();
        av.style.position = 'fixed';
        av.style.left = Math.round(rr.right + 6) + 'px';
        av.style.top = Math.round(rr.top + rr.height / 2) + 'px';
    });
}
window.ubicarAvisosEvolucionRanking = ubicarAvisosEvolucionRanking;

function notificarEvolucionRival(rivalONombre, pokemonData, nivel, esShiny) {
    try {
        if (!pokemonData) return;
        const lista = Array.isArray(window.torneoRivales) ? window.torneoRivales : [];
        let rival = null;

        if (rivalONombre && typeof rivalONombre === 'object') {
            rival = lista.find(r => r && r.nombre === rivalONombre.nombre) || rivalONombre;
        } else if (typeof rivalONombre === 'string' && rivalONombre) {
            rival = lista.find(r => r && r.nombre === rivalONombre) || null;
        }
        if (!rival && window._rivalEvolucionActual && typeof window._rivalEvolucionActual === 'object') {
            const ctx = window._rivalEvolucionActual;
            rival = lista.find(r => r && r.nombre === ctx.nombre) || ctx;
        }
        if (!rival && window.rivalActual && window.rivalActual.nombre) {
            rival = lista.find(r => r && r.nombre === window.rivalActual.nombre) || null;
        }
        if (!rival) {
            const n = (typeof rivalNombre === 'function') ? rivalNombre() : null;
            if (n) rival = lista.find(r => r && r.nombre === n) || null;
        }
        if (!rival) return;

        rival._avisoEvol = {
            nombre: pokemonData.nombre || '',
            spriteId: pokemonData.spriteId || pokemonData.id || null,
            nivel: Math.max(1, Math.min(3, Number(nivel) || 1)),
            esShiny: esShiny === true,
            ts: Date.now()
        };

        if (rival._avisoEvolTimer) { clearTimeout(rival._avisoEvolTimer); rival._avisoEvolTimer = null; }
        rival._avisoEvolTimer = setTimeout(function () {
            rival._avisoEvolTimer = null;
            try { rival._avisoEvol = null; } catch (e) { }
            try { if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo(); } catch (e) { }
        }, 6000);

        try { if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo(); } catch (e) { }
    } catch (e) { }
}
window.notificarEvolucionRival = notificarEvolucionRival;

// Mantener las chapas pegadas a su fila si cambia el tamaño o se hace scroll.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window._avisosRankingListeners) {
    window._avisosRankingListeners = true;
    window.addEventListener('resize', function () {
        try { ubicarAvisosEvolucionRanking(); } catch (e) { }
    });
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('scroll', function (e) {
            try {
                const t = e.target;
                if (t && t.id === 'rankingTorneo') ubicarAvisosEvolucionRanking(t);
            } catch (err) { }
        }, true);
    }
}

// ============================================================
// ACTUALIZAR RANKING DE VIDA
// ============================================================
function actualizarRankingTorneo() {
    // 🌐 Online: el ranking lo pinta amistoso.js con los 8 participantes del
    // servidor. Si el pintor local escribiera aquí, machacaría al amigo y
    // mostraría a los rivales IA locales como si siguieran vivos.
    if (window._modoOnline) return;

    const panel = document.getElementById('rankingTorneo');
    if (!panel) return;

    try { _registrarEliminacionesPendientes(); } catch (e) { }

    if (!window.torneoRivales || window.torneoRivales.length === 0) {
        panel.innerHTML = '<div class="ranking-header">🏆 RANKING</div>' +
            '<div style="color:#6b8aaa;font-size:0.7rem;text-align:center;padding:10px 0;">Sin rivales</div>';
        return;
    }

    const victoriaJugador = window._ultimaVictoriaJugador;
    const danoJugador = window._ultimoDanoRecibidoJugador || 0;
    // 🏅 Los ✔ / ✖ / -X de la ronda solo se revelan cuando TODOS los
    // combates de la ronda están resueltos (el tuyo + los simulados).
    // Antes, al terminar tu combate se veía tu ✔ y el -X del rival
    // mientras el resto aún no tenía resultado: un estado intermedio feo.
    const resultadosRondaListos = (window._rankingResultadosListos !== false);

    let estadoJugador = null;
    if (victoriaJugador === true) estadoJugador = 'win';
    else if (victoriaJugador === false) estadoJugador = 'loss';

    // 🆕 Si algún HP llega inválido (NaN/undefined), no dejar la fila sin
    // número/barra: usar el máximo del torneo como valor seguro.
    const VIDA_MAX_RANKING = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
    const hpSeguro = (v, eliminado) => Number.isFinite(Number(v))
        ? Number(v)
        : (eliminado ? 0 : VIDA_MAX_RANKING);

    const jugador = {
        nombre: window.nombreJugador || 'Tú',
        vida: hpSeguro(vidaJugador, vidaJugador <= 0),
        nivel: nivelJugador,
        avatar: window.avatarJugador || 'rojo',
        esJugador: true,
        eliminado: vidaJugador <= 0,
        racha: (typeof racha === 'number') ? racha : 0,
        estadoRonda: estadoJugador,
        danoRonda: danoJugador > 0 ? danoJugador : null
    };

    const rivales = window.torneoRivales.map(r => ({
        nombre: r.nombre,
        vida: hpSeguro(r.vida, r.eliminado),
        nivel: r.nivel || 1,
        avatar: r.avatar,
        esJugador: false,
        eliminado: r.eliminado,
        racha: (typeof r.racha === 'number') ? r.racha : 0,
        estadoRonda: r._estadoRonda || null,
        danoRonda: r._danoRonda || null,
        potencial: r._potencial || 0,
        aviso: r._avisoEvol || null
    }));

    const todos = [jugador, ...rivales];

    // 🏅 ORDEN SIEMPRE POR POSICIÓN (vivos primero, luego por vida).
    //    Los enfrentamientos ya NO reordenan la lista: solo se marca con un
    //    recuadro el rival al que te vas a enfrentar (ver claseRating abajo).
    todos.sort((a, b) => {
        if (a.eliminado !== b.eliminado) return a.eliminado ? 1 : -1;
        return b.vida - a.vida;
    });

    const vidaMaxTorneo = VIDA_MAX_RANKING;

    let html = '<div class="ranking-header">🏆 RANKING</div>';

    todos.forEach((r, idx) => {
        // Posición en la clasificación (1 = líder). Antes aquí se mostraba el
        // NIVEL, que se confundía con la posición.
        const posicion = idx + 1;
        const claseJugador = r.esJugador ? 'jugador' : '';
        const claseEliminado = r.eliminado ? 'eliminado' : '';
        const claseRacha = r.racha >= 3 ? 'racha-alta' : '';

        let claseHp = '';
        if (r.vida < 10) claseHp = 'critical';
        else if (r.vida < 25) claseHp = 'low';

        const hpBar = Math.max(0, Math.min(100, (r.vida / vidaMaxTorneo) * 100));

        let estadoHtml = '<span class="ranking-estado"></span>';
        let danoHtml = '';
        if (resultadosRondaListos) {
            if (r.estadoRonda === 'win') estadoHtml = '<span class="ranking-estado win">✔</span>';
            else if (r.estadoRonda === 'loss') estadoHtml = '<span class="ranking-estado loss">✖</span>';
            else if (r.estadoRonda === 'bye') estadoHtml = '<span class="ranking-estado bye" title="Descansa esta ronda">–</span>';
            if (r.danoRonda) danoHtml = `<div class="ranking-dano">-${r.danoRonda}</div>`;
        }

        const carpeta = r.esJugador ? 'jugador' : 'rivales';
        const srcAvatar = `assets/avatars/${carpeta}/${r.avatar}.webp`;
        const fallbackSvg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%236b8aaa'><path d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/></svg>";

        const tituloPotencial = (!r.esJugador && r.potencial)
            ? ` title="Potencial de sinergia: ${r.potencial}"`
            : '';

        // 🏅 Aviso de evolución / subida de estrellas del rival (estilo TFT):
        // píldora oscura con ★★ + retrato circular a la derecha de la fila.
        let avisoHtml = '';
        if (!r.esJugador && r.aviso && r.aviso.spriteId && (Date.now() - (r.aviso.ts || 0)) < 6500) {
            const estrellasAviso = '★'.repeat(Math.max(1, Math.min(3, r.aviso.nivel || 1)));
            const spriteAviso = (typeof getSpriteUrlWebp === 'function')
                ? getSpriteUrlWebp(r.aviso.spriteId, r.aviso.nombre || '', r.aviso.esShiny === true)
                : ((typeof getSpriteUrl === 'function') ? getSpriteUrl(r.aviso.spriteId, r.aviso.nombre || '', r.aviso.esShiny === true) : '');
            if (spriteAviso) {
                avisoHtml = `<div class="ranking-aviso" title="${escaparHtmlTorneo((r.aviso.nombre || '') + ' ' + estrellasAviso)}">` +
                    `<span class="ranking-aviso-estrellas">${estrellasAviso}</span>` +
                    `<span class="ranking-aviso-retrato"><img src="${spriteAviso}" alt="${escaparHtmlTorneo(r.aviso.nombre || '')}" draggable="false" onerror="this.parentNode.style.display='none'"></span>` +
                    `</div>`;
            }
        }

        // 🎯 Recuadro del rival al que te vas a enfrentar esta ronda
        //    (el jugador nunca se marca y los eliminados tampoco)
        const esRivalActivo = !r.esJugador
            && !r.eliminado
            && window.rivalActual
            && !window.rivalActual.esMonstruo
            && r.nombre === window.rivalActual.nombre;
        const claseRivalActivo = esRivalActivo ? 'pareja-activa' : '';
        // ??? Rival espiado: marca de ojo en el ranking (sustituye al fuego)
        const esEspiado = !r.esJugador
            && document.body.classList.contains('modo-espia')
            && window.rivalActual
            && r.nombre === window.rivalActual.nombre;
        const claseEspiado = esEspiado ? 'espiando' : '';

        html += `
            <div class="ranking-item ${claseJugador} ${claseEliminado} ${claseRacha} ${claseRivalActivo} ${claseEspiado}" 
                 data-rival="${r.nombre}" 
                 data-es-jugador="${r.esJugador}"
                 ${tituloPotencial}>
                ${danoHtml}
                <div class="ranking-pos" title="Posición ${posicion}">${posicion}</div>
                <div class="ranking-avatar-wrap">
                    <img class="ranking-avatar" src="${srcAvatar}" onerror="this.src='${fallbackSvg}'">
                    <span class="ranking-nivel" title="Nivel ${r.nivel}">${r.nivel}</span>
                </div>
                <div class="ranking-info">
                    <div class="ranking-nombre">${escaparHtmlTorneo(r.nombre)}</div>
                    <div class="ranking-hp-row">
                        <span class="ranking-hp-valor">${Math.max(0, r.vida)}</span>
                        <div class="ranking-hp-bar">
                            <div class="ranking-hp-fill ${claseHp}" style="width: ${hpBar}%;"></div>
                        </div>
                    </div>
                </div>
                ${estadoHtml}
                ${avisoHtml}
            </div>
        `;
    });

    panel.innerHTML = html;

    // 🏅 El panel del ranking tiene scroll vertical y recorta el eje X, así
    // que la chapa de evolución (que va a la DERECHA de la fila, como en la
    // referencia) se coloca con position:fixed junto a su fila en escritorio.
    // En móvil (panel con transform o desplegable) va dentro de la fila.
    try {
        ubicarAvisosEvolucionRanking(panel);
    } catch (e) { }

    panel.querySelectorAll('.ranking-item').forEach(item => {
        item.onclick = function(e) {
            e.stopPropagation();
            const esJugador = this.dataset.esJugador === 'true';
            const nombreRival = this.dataset.rival;

            // 👤 Pulsar tu propia fila vuelve a tu equipo (sale del espía).
            if (esJugador) {
                if (document.body.classList.contains('modo-espia') && typeof cerrarEspia === 'function') {
                    cerrarEspia();
                }
                return;
            }

            // 🔊 Sonido al pulsar un rival en el ranking
            if (typeof playSonidoRankingRival === 'function') playSonidoRankingRival();

            if (typeof abrirInspeccionRival === 'function') {
                abrirInspeccionRival(nombreRival);
            }
        };
    });
}

// ============================================================
// EXPONER GLOBALMENTE
// ============================================================
window.inicializarTorneo = inicializarTorneo;
window.simularCombatesRivales = simularCombatesRivales;
window.actualizarRankingTorneo = actualizarRankingTorneo;
window.calcularPoderRival = calcularPoderRival;
window.calcularPotencialRival = calcularPotencialRival;
window.seleccionarRivalesPonderados = seleccionarRivalesPonderados;

// ============================================================
// EMPAREJAMIENTO VISUAL DEL RANKING
// ============================================================

window._rankingEmparejado = false;
window._parejasRanking = [];

function prepararParejasRanking() {
    if (!window.torneoRivales || window.torneoRivales.length === 0) return;

    const parejas = [];
    const nombreJugador = (window.nombreJugador && String(window.nombreJugador).trim())
        ? window.nombreJugador
        : 'Tú';

    if (window.rivalActual && window.rivalActual.nombre) {
        parejas.push([nombreJugador, window.rivalActual.nombre]);
    } else {
        parejas.push([nombreJugador]);
    }

    const rivalesVivos = window.torneoRivales.filter(r =>
        !r.eliminado && r.nombre !== (window.rivalActual ? window.rivalActual.nombre : null)
    );

    const barajados = [...rivalesVivos];
    for (let i = barajados.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [barajados[i], barajados[j]] = [barajados[j], barajados[i]];
    }

    for (let i = 0; i < barajados.length; i += 2) {
        const a = barajados[i];
        const b = barajados[i + 1];
        if (a && b) parejas.push([a.nombre, b.nombre]);
        else if (a) parejas.push([a.nombre]);
    }

    window._parejasRanking = parejas;
    window._rankingEmparejado = true;

    console.log('🔗 [RANKING] Parejas de la ronda:');
    parejas.forEach((p, i) => console.log(`   ${i + 1}. ${p.join('  vs  ')}`));
}

function desactivarParejasRanking() {
    window._rankingEmparejado = false;
    window._parejasRanking = [];
}

window.prepararParejasRanking = prepararParejasRanking;
window.desactivarParejasRanking = desactivarParejasRanking;


// ============================================================
// MODO ESPÍA
// ============================================================
let _espiaEstadoAnterior = null;
let _espiaNombreActual = null;

function abrirInspeccionRival(nombreRival) {
    if (document.body.classList.contains('modo-espia')) {
        cerrarEspia();
    }

    const rivalData = window.torneoRivales.find(r => r.nombre === nombreRival);
    if (!rivalData) return;

    if (typeof combatiendo !== 'undefined' && combatiendo) {
        if (typeof addConsoleMessage === 'function') addConsoleMessage('⛔ No puedes espiar durante el combate', 'error');
        return;
    }
    if (window.enRondaPvE === true) {
        if (typeof addConsoleMessage === 'function') addConsoleMessage('👾 No puedes espiar en rondas PvE', 'info');
        return;
    }

    // 🎯 También se puede espiar al rival de la ronda actual: su equipo ya
    // está cargado en el tablero enemigo, así que se entra en modo espía
    // sin recargar nada (únicamente para ver su banco y sus sinergias).
    // Si ya está eliminado, se espía con el flujo normal.
    const esRivalActual = !!(window.rivalActual
        && window.rivalActual.nombre === nombreRival
        && !rivalData.eliminado);

    // 📖 Al espiar a un rival, sus Pokémon cuentan como vistos.
    if (typeof Pokedex !== 'undefined' && rivalData._equipoGuardado) {
        try {
            Pokedex.registrarEquipoVisto([
                ...(rivalData._equipoGuardado.tablero || []),
                ...(rivalData._equipoGuardado.banquillo || [])
            ]);
        } catch (e) { }
    }

    const arenaEl = document.querySelector('.arena-row');
    const fondoArenaActual = arenaEl ? (arenaEl.style.backgroundImage || '') : '';

    const terrenoGlobalActual = document.body.style.getPropertyValue('--terreno-actual') || '';

        _espiaEstadoAnterior = {
        rivalActual: window.rivalActual ? { ...window.rivalActual } : null,
        enemyBoard: enemyBoard.map(u => u ? u.clonarParaCombate() : null),
        enemyBanquillo: enemyBanquillo.map(u => u ? u.clonarParaCombate() : null),
        // 🆕 FIX: capturar también el baúl de objetos del enemigo
        // (antes se devolvían objetos al baúl en cada espía y se acumulaban)
        enemyBaulObjetos: (typeof enemyBaulObjetos !== 'undefined' && Array.isArray(enemyBaulObjetos))
            ? [...enemyBaulObjetos]
            : [],
        enemyLevel: enemyLevel,
        enemyGold: enemyGold,
        enemyHealth: enemyHealth,
        // 🎯 FIX: guardar la racha del rival actual para restaurarla al salir del espía
        enemyWinStreak: (typeof enemyWinStreak !== 'undefined') ? enemyWinStreak : 0,
        enemyLossStreak: (typeof enemyLossStreak !== 'undefined') ? enemyLossStreak : 0,
        rivalNombre: window.rivalActual ? window.rivalActual.nombre : null,
        fondoArena: fondoArenaActual,
        terrenoGlobal: terrenoGlobalActual,
        esRivalActual: esRivalActual
    };
    _espiaNombreActual = nombreRival;
    // 👀 Entrar en modo espía ANTES de cargar/pintar al rival: así se ve su
    //    equipo y su terreno aunque estemos en la fase de preparación.
    document.body.classList.add('modo-espia');

    if (!esRivalActual) {
        window.rivalActual = {
            nombre: rivalData.nombre,
            avatar: rivalData.avatar,
            estrategia: rivalData.estrategia,
            frases: rivalData.frases
        };

        // 🎯 FIX: cargar la racha del rival espiado (igual que al elegirlo para la ronda)
        if (typeof enemyWinStreak !== 'undefined' && typeof enemyLossStreak !== 'undefined') {
            const rachaEspia = (typeof rivalData.racha === 'number') ? rivalData.racha : 0;
            if (rachaEspia > 0) {
                enemyWinStreak = rachaEspia;
                enemyLossStreak = 0;
            } else if (rachaEspia < 0) {
                enemyWinStreak = 0;
                enemyLossStreak = Math.abs(rachaEspia);
            } else {
                enemyWinStreak = 0;
                enemyLossStreak = 0;
            }
        }

        if (typeof restaurarEquipoRival === 'function') {
            restaurarEquipoRival(rivalData, '(espía)');
        }

        if (typeof cambiarTerrenoPorRival === 'function') {
            cambiarTerrenoPorRival(rivalData);
        }
    } else if (typeof cambiarTerrenoPorRival === 'function') {
        // 👀 Espiando al rival de la ronda actual: mostrar SIEMPRE su terreno
        //    (durante la preparación se estaba viendo el de casa).
        cambiarTerrenoPorRival(rivalData);
    }

    const enemyNameEl = document.getElementById("enemyName");
    const enemyAvatarEl = document.getElementById("enemyAvatar");
    if (enemyNameEl) enemyNameEl.textContent = rivalData.nombre + ' (ESPÍA)';
    if (enemyAvatarEl && !esRivalActual) {
        enemyAvatarEl.innerHTML = '';
        const img = document.createElement('img');
        img.src = `assets/avatars/rivales/${rivalData.avatar}.webp`;
        img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
        enemyAvatarEl.appendChild(img);
    }

    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof renderizar === 'function') renderizar();

    document.body.classList.add('modo-espia');
    // 👀 Actualizar botones: la TIENDA pasa a ser "MI EQUIPO" y COMPRAR XP se oculta
    if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();

    // ??? El panel de sinergias, si esta abierto, muestra al rival espiado.
    try {
        if (window.panelSinergiasAbierto && typeof window.abrirPanelSinergias === 'function') {
            window.abrirPanelSinergias(null, false, 'enemy');
        }
    } catch (eSinEspiaAbrir) { }
    // Refrescar el ranking para pintar el ojo en el rival espiado.
    if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo();
    // 🏷️ Aviso con botón para volver a tu equipo (tu tablero sigue visible).
    try {
        let aviso = document.getElementById('avisoEspia');
        if (!aviso) {
            aviso = document.createElement('div');
            aviso.id = 'avisoEspia';
            aviso.className = 'aviso-espia';
            document.body.appendChild(aviso);
        }
        aviso.innerHTML = '<span>👀 <strong>' + rivalData.nombre + '</strong></span>';
    } catch (eAviso) { }

    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage('Espiando el equipo de ' + rivalData.nombre, 'info');
    }
    // (El sonido del click en el ranking se lanza en el propio handler de la fila)

    if (typeof actualizarRankingTorneo === 'function') {
        actualizarRankingTorneo();
    }
}

function cerrarEspia() {
    if (!_espiaEstadoAnterior) return;

    // Si se estaba espiando al rival de la ronda actual no se tocó su equipo
    // ni rivalActual: no hay que restaurarlos, solo deshacer el modo espía.
    const eraRivalActual = _espiaEstadoAnterior.esRivalActual === true;

    if (_espiaEstadoAnterior.rivalActual && !eraRivalActual) {
        window.rivalActual = _espiaEstadoAnterior.rivalActual;

        const rivalActivo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);

                if (rivalActivo && typeof restaurarEquipoRival === 'function') {
            if (_espiaEstadoAnterior.enemyBoard || _espiaEstadoAnterior.enemyBanquillo) {
                rivalActivo._equipoGuardado = {
                    tablero: _espiaEstadoAnterior.enemyBoard.map(u => u ? u.clonarParaCombate() : null),
                    banquillo: _espiaEstadoAnterior.enemyBanquillo.map(u => u ? u.clonarParaCombate() : null)
                };
            }
            // 🆕 FIX: restaurar también el baúl del rival activo
            if (_espiaEstadoAnterior.enemyBaulObjetos && Array.isArray(_espiaEstadoAnterior.enemyBaulObjetos)) {
                rivalActivo.objetosAcumulados = [..._espiaEstadoAnterior.enemyBaulObjetos];
                if (typeof enemyBaulObjetos !== 'undefined') {
                    enemyBaulObjetos = [..._espiaEstadoAnterior.enemyBaulObjetos];
                }
            }
            restaurarEquipoRival(rivalActivo, '(restaurar tras espía)');
        } else {
            for (let i = 0; i < enemyBoard.length; i++) {
                enemyBoard[i] = _espiaEstadoAnterior.enemyBoard[i]
                    ? _espiaEstadoAnterior.enemyBoard[i].clonarParaCombate()
                    : null;
            }
            for (let i = 0; i < enemyBanquillo.length; i++) {
                const guardado = _espiaEstadoAnterior.enemyBanquillo
                    ? _espiaEstadoAnterior.enemyBanquillo[i]
                    : null;
                enemyBanquillo[i] = guardado ? guardado.clonarParaCombate() : null;
            }
            // 🆕 FIX: restaurar el baúl de objetos del enemigo
            if (_espiaEstadoAnterior.enemyBaulObjetos && Array.isArray(_espiaEstadoAnterior.enemyBaulObjetos)) {
                if (typeof enemyBaulObjetos !== 'undefined') {
                    enemyBaulObjetos = [..._espiaEstadoAnterior.enemyBaulObjetos];
                }
            }
            enemyLevel = _espiaEstadoAnterior.enemyLevel;
            enemyGold = _espiaEstadoAnterior.enemyGold;
            enemyHealth = _espiaEstadoAnterior.enemyHealth;
        }
    }

    const enemyNameEl = document.getElementById("enemyName");
    const enemyAvatarEl = document.getElementById("enemyAvatar");
    if (enemyNameEl && window.rivalActual) enemyNameEl.textContent = window.rivalActual.nombre;
    if (enemyAvatarEl && window.rivalActual && !eraRivalActual) {
        enemyAvatarEl.innerHTML = '';
        const img = document.createElement('img');
        img.src = `assets/avatars/rivales/${window.rivalActual.avatar}.webp`;
        img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
        enemyAvatarEl.appendChild(img);
    }

    if (_espiaEstadoAnterior && _espiaEstadoAnterior.terrenoGlobal) {
        document.body.style.setProperty('--terreno-actual', _espiaEstadoAnterior.terrenoGlobal);
        console.log(`🎨 Terreno restaurado tras espía: ${_espiaEstadoAnterior.terrenoGlobal}`);
    } else if (typeof cambiarTerrenoPorRival === 'function' && window.rivalActual) {
        cambiarTerrenoPorRival(window.rivalActual);
    }

    const arenaEl = document.querySelector('.arena-row');
    if (arenaEl && _espiaEstadoAnterior && _espiaEstadoAnterior.fondoArena) {
        arenaEl.style.backgroundImage = _espiaEstadoAnterior.fondoArena;
    }
    document.body.classList.remove('modo-espia');
    if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();
    try {
        const aviso = document.getElementById('avisoEspia');
        if (aviso) aviso.remove();
    } catch (eAviso) { }
    // Al salir del espia, el panel de sinergias vuelve a tus sinergias.
    try {
        if (window.panelSinergiasAbierto && typeof window.abrirPanelSinergias === 'function') {
            window.abrirPanelSinergias(null, false, 'player');
        }
    } catch (eSinEspia) { }
    // ??? Refrescar el ranking al salir del espia.
    if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo();
    const aviso = document.getElementById('avisoEspia');
    if (aviso) aviso.remove();

    // 🎯 FIX: restaurar la racha del rival que estaba antes del espía
    if (typeof enemyWinStreak !== 'undefined' && _espiaEstadoAnterior && _espiaEstadoAnterior.enemyWinStreak !== undefined) {
        enemyWinStreak = _espiaEstadoAnterior.enemyWinStreak;
    }
    if (typeof enemyLossStreak !== 'undefined' && _espiaEstadoAnterior && _espiaEstadoAnterior.enemyLossStreak !== undefined) {
        enemyLossStreak = _espiaEstadoAnterior.enemyLossStreak;
    }

    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof renderizar === 'function') renderizar();

    _espiaEstadoAnterior = null;
    _espiaNombreActual = null;
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage('👀 Saliendo del modo espía', 'info');
    }
}

// 🤝 Volver a mi equipo desde el modo espía (botón "MI EQUIPO", que
//    sustituye al de la tienda mientras se espía). En online sale del
//    espía online; en local, cerrarEspia().
function volverAMiEquipoDesdeEspia() {
    if (typeof window.cerrarEspiaOnline === 'function' &&
        (window._modoOnline === true || window._onlineEspiando === true)) {
        window.cerrarEspiaOnline();
        return;
    }
    if (typeof cerrarEspia === 'function') cerrarEspia();
}
window.volverAMiEquipoDesdeEspia = volverAMiEquipoDesdeEspia;

window.abrirInspeccionRival = abrirInspeccionRival;
window.cerrarEspia = cerrarEspia;

// ============================================================
// COMPROBAR SI EL TORNEO HA TERMINADO
// ============================================================
function comprobarFinTorneo() {
    if (window._modoOnline) return false; // online: lo decide el servidor
    if (!window.torneoRivales || window.torneoRivales.length === 0) return false;

    const rivalesVivos = window.torneoRivales.filter(r => !r.eliminado);

    if (rivalesVivos.length === 0) {
        console.log('🏆 ¡TODOS LOS RIVALES ELIMINADOS! ¡HAS GANADO EL TORNEO!');

        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage('🏆 ¡HAS GANADO EL TORNEO!', 'success');
        }

        // 🏆 Logro: una sola vez por torneo (se resetea al iniciar partida).
        if (!window._logroTorneoContado) {
            window._logroTorneoContado = true;
            if (typeof Logros !== 'undefined') Logros.evento('torneo_ganado');
        }

        setTimeout(() => {
            if (typeof mostrarVictoriaJuego === 'function') {
                mostrarVictoriaJuego();
            }
        }, 1000);

        return true;
    }

    return false;
}

function obtenerRivalesVivos() {
    if (!window.torneoRivales) return [];
    return window.torneoRivales.filter(r => !r.eliminado);
}

window.comprobarFinTorneo = comprobarFinTorneo;
window.obtenerRivalesVivos = obtenerRivalesVivos;

// ============================================================
// 🏆 PANTALLA DE RESULTADOS FINALES
// ============================================================

// 🧱 Construye la lista final (jugador + rivales) con equipos y sinergias
function construirJugadoresFinales() {
    let todosLosJugadores = [];

    try { _registrarEliminacionesPendientes(); } catch (e) { }

    const tuEquipo = tablero.filter(u => u && !u.esArticuno).map(u => ({
        pokemon: u.pokemon,
        nivel: u.nivel,
        esShiny: (u.esShiny === true || (u.pokemon && u.pokemon.shiny === true)),
        objetos: Array.isArray(u.objetos) ? u.objetos.slice() : []
    }));

    // 🧩 Sinergias del jugador: TIPOS + CLASES (antes solo tipos, así que las
    //    sinergias de clase nunca salían en el resumen final)
    const sinJugador = (typeof getSinergiasActivas === 'function' ? getSinergiasActivas() : null) || {};
    const sinergiasJugador = {};
    Object.keys(sinJugador.types || {}).forEach(k => {
        sinergiasJugador[k] = { nivel: sinJugador.types[k].nivel, esClase: false };
    });
    Object.keys(sinJugador.classes || {}).forEach(k => {
        sinergiasJugador[k] = { nivel: sinJugador.classes[k].nivel, esClase: true };
    });

    todosLosJugadores.push({
        esJugador: true,
        nombre: window.nombreJugador || 'Tú',
        avatar: window.avatarJugador || 'rojo',
        carpeta: 'jugador',
        vida: vidaJugador,
        // 🏅 Sin esto el jugador contaba siempre como "vivo" al ordenar y
        // aparecía 1º aunque hubiera quedado 2º/3º/...
        eliminado: (typeof vidaJugador === 'number' && vidaJugador <= 0),
        equipo: tuEquipo,
        sinergias: sinergiasJugador,
        ordenEliminacion: window._ordenEliminacionJugador || 0
    });

    if (window.torneoRivales) {
        window.torneoRivales.forEach(rival => {
            let equipoRival = [];
            if (rival._equipoGuardado && rival._equipoGuardado.tablero) {
                equipoRival = rival._equipoGuardado.tablero.filter(Boolean).map(u => ({
                    pokemon: u.pokemon,
                    nivel: u.nivel,
                    esShiny: (u.esShiny === true || (u.pokemon && u.pokemon.shiny === true)),
                    objetos: Array.isArray(u.objetos) ? u.objetos.slice() : []
                }));
            }

            let sinergiasRival = {};
            if (equipoRival.length > 0) {
                const conteoTipos = {};
                const conteoClases = {};
                equipoRival.forEach(u => {
                    if (u.pokemon.tipos) u.pokemon.tipos.forEach(t => conteoTipos[t] = (conteoTipos[t]||0)+1);
                    if (u.pokemon.clase) conteoClases[u.pokemon.clase] = (conteoClases[u.pokemon.clase]||0)+1;
                });
                
                for (let tipo in conteoTipos) {
                    let nivel = conteoTipos[tipo];
                    if (nivel >= 2) sinergiasRival[tipo] = { nivel: nivel, esClase: false };
                }
                for (let clase in conteoClases) {
                    let nivel = conteoClases[clase];
                    if (nivel >= 2) sinergiasRival[clase] = { nivel: nivel, esClase: true };
                }
            }

            todosLosJugadores.push({
                esJugador: false,
                nombre: rival.nombre,
                avatar: rival.avatar,
                carpeta: 'rivales',
                vida: rival.vida,
                equipo: equipoRival,
                sinergias: sinergiasRival,
                eliminado: rival.eliminado,
                ordenEliminacion: rival._ordenEliminacion || 0
            });
        });
    }

    return todosLosJugadores;
}
window.construirJugadoresFinales = construirJugadoresFinales;

function mostrarPantallaResultadosFinales(datosFinales) {
    // 🌐 Online 1v1: la pantalla final la pinta amistoso.js con los 2 jugadores
    // reales (posiciones 1º/2º). Si no, aquí se sobrescribiría con los rivales IA.
    // (Desde el HISTORIAL sí se permite, aunque siga el modo online marcado.)
    const esHistorialPrev = !!(datosFinales && typeof datosFinales === 'object' && Array.isArray(datosFinales.jugadores));
    if (window._modoOnline && !esHistorialPrev) return;

    // 📜 Vista desde el historial: se pinta con los datos guardados de esa
    // partida (todos los equipos a los que te enfrentaste).
    // (también vale para entradas antiguas sin snapshot de rivales: tienen equipo)
    const esHistorial = !!(datosFinales && typeof datosFinales === 'object' &&
        (Array.isArray(datosFinales.jugadores) || Array.isArray(datosFinales.equipo)));

    // 🔄 El botón de revancha es solo del torneo online: fuera en 1J
    try { const rb = document.getElementById('btnRevanchaOnline'); if (rb) rb.remove(); } catch (e) { }

    const overlay = document.getElementById('pantallaResultadosFinales');
    const lista = document.getElementById('resultadosLista');
    const titulo = document.getElementById('resultadosTitulo');
    const tiempoEl = document.getElementById('resultadosTiempo');
    
    if (!overlay || !lista) return;

    // 📜 Desde el historial el fondo es el del menú principal
    try { overlay.classList.toggle('desde-historial', esHistorial); } catch (e) { }

    let tiempoTexto = "00:00";
    if (typeof partidaTimerInicio === 'number' && partidaTimerInicio > 0) {
        const msTotal = performance.now() - partidaTimerInicio;
        tiempoTexto = formatearTiempoPartida(msTotal);
    }
    if (tiempoEl) {
        tiempoEl.innerHTML = esHistorial
            ? ('📅 ' + (datosFinales.fecha || ''))
            : `⏱️ ${tiempoTexto}`;
    }

    let todosLosJugadores = [];

    if (esHistorial) {
        // Datos planos guardados en el historial
        todosLosJugadores = (datosFinales.jugadores || []).map(function (j) {
            return {
                esJugador: !!j.esJugador,
                nombre: j.nombre || '?',
                avatar: j.avatar || 'rival',
                carpeta: j.carpeta || (j.esJugador ? 'jugador' : 'rivales'),
                vida: (typeof j.vida === 'number') ? j.vida : null,
                equipo: (j.equipo || []).map(function (u) {
                    const poke = u.pokemon || { nombre: u.nombre, spriteId: u.spriteId };
                    return {
                        pokemon: {
                            nombre: poke.nombre || '',
                            spriteId: poke.spriteId || poke.id
                        },
                        nivel: u.nivel || 1,
                        esShiny: u.esShiny === true || poke.shiny === true,
                        objetos: Array.isArray(u.objetos) ? u.objetos.slice() : []
                    };
                }),
                sinergias: j.sinergias || {}
            };
        });

        // 🕰️ Entradas antiguas del historial (guardadas antes de esta función)
        // no tienen snapshot de rivales: al menos mostramos tu equipo.
        if (todosLosJugadores.length === 0) {
            const sinMap = {};
            (Array.isArray(datosFinales.sinergias) ? datosFinales.sinergias : []).forEach(function (s) {
                if (s && s.nombre) sinMap[s.nombre] = { nivel: s.nivel || 1, esClase: !!s.esClase };
            });
            todosLosJugadores = [{
                esJugador: true,
                nombre: window.nombreJugador || 'Tú',
                avatar: window.avatarJugador || 'rojo',
                carpeta: 'jugador',
                vida: null,
                equipo: (datosFinales.equipo || []).map(function (u) {
                    return {
                        pokemon: { nombre: u.nombre || '', spriteId: u.spriteId },
                        nivel: u.nivel || 1,
                        esShiny: u.esShiny === true,
                        objetos: Array.isArray(u.objetos) ? u.objetos.slice() : []
                    };
                }),
                sinergias: sinMap
            }];

            // 📜 Entradas antiguas: reconstruir el ranking (puesto + nombres),
            // sin inventar equipos de los rivales (no se guardaron).
            try {
                const yoFila = todosLosJugadores[0];
                const totalE = Math.max(2, Math.min(8, Number(datosFinales.total) || 8));
                const miPos = Math.max(1, Math.min(totalE, Number(datosFinales.puesto) || totalE));
                const pool = (window.RIVALES_INFO || []).filter(function (r) { return r && r.nombre && r.nombre !== 'Rival' && r.nombre !== 'Entrenador'; });
                const filas = [];
                let k = 0;
                for (let pos = 1; pos <= totalE; pos++) {
                    if (pos === miPos) { filas.push(yoFila); continue; }
                    const r = pool.length ? pool[(k++) % pool.length] : null;
                    filas.push({
                        esJugador: false,
                        nombre: r ? r.nombre : ('Rival ' + pos),
                        avatar: r ? (r.avatar || 'rojo') : 'rojo',
                        carpeta: 'rivales',
                        vida: null,
                        equipo: [],
                        sinergias: {},
                        sinDatos: true
                    });
                }
                todosLosJugadores = filas;
            } catch (e) { }
        }
    } else {

        todosLosJugadores = construirJugadoresFinales();

    } // fin del bloque "live"

    // 📜 HISTORIAL: las partidas antiguas guardaron al jugador primero
    // aunque hubiera quedado 2º/3º (el orden se guardó mal). Se recoloca
    // usando el puesto guardado, sin tocar el orden relativo de los rivales.
    if (esHistorial) {
        const puestoGuardado = Number(datosFinales.puesto) || 0;
        const idxJugador = todosLosJugadores.findIndex(j => j.esJugador);
        if (puestoGuardado >= 1 && idxJugador !== -1 && idxJugador !== puestoGuardado - 1) {
            const yo = todosLosJugadores.splice(idxJugador, 1)[0];
            const destino = Math.max(0, Math.min(todosLosJugadores.length, puestoGuardado - 1));
            todosLosJugadores.splice(destino, 0, yo);
        }
    }

    // 🏅 POSICIONES FINALES por orden de eliminación (estilo TFT):
    //    1º el que queda vivo; después, el último en caer va 2º, etc.
    if (!esHistorial) {
        todosLosJugadores.sort((a, b) => {
            if (a.eliminado !== b.eliminado) return a.eliminado ? 1 : -1;
            const oa = a.ordenEliminacion || 0;
            const ob = b.ordenEliminacion || 0;
            if (oa !== ob) return ob - oa;      // más reciente = mejor puesto
            return b.vida - a.vida;             // empate: más HP primero
        });
    }

    const miPosicion = esHistorial
        ? (Number(datosFinales.puesto) || 0)
        : (todosLosJugadores.findIndex(j => j.esJugador) + 1);
    if (miPosicion === 1) {
        // 🏅 También en palabras, igual que el resto de puestos.
        titulo.textContent = 'Primera Posición';
        titulo.style.color = "#fbbf24";
    } else {
        // 🏅 Puesto en palabras: 2º → "Segunda Posición", etc.
        const _nombresPuesto = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
        const _nombrePuesto = _nombresPuesto[miPosicion - 1];
        titulo.textContent = _nombrePuesto ? `${_nombrePuesto} Posición` : `#${miPosicion} Lugar`;
        titulo.style.color = "#e2e8f0";
    }

    lista.innerHTML = '';
    
    todosLosJugadores.forEach((jugador, index) => {
        const pos = index + 1;
        const fila = document.createElement('div');
        fila.className = `fila-resultado pos-${pos} ${jugador.esJugador ? 'es-jugador' : ''}`;
        
        let rangoHtml = pos.toString();
        if (pos === 1) rangoHtml = '🥇';
        if (pos === 2) rangoHtml = '🥈';
        if (pos === 3) rangoHtml = '🥉';

        let equipoHtml = '';
        if (jugador.equipo.length > 0) {
            jugador.equipo.forEach(u => {
                const p = u.pokemon;
                const nivel = u.nivel || 1;
                // ✨ Shiny: sprite brillante si la unidad lo era
                const esShinyF = u.esShiny === true
                    && (typeof tieneSpriteShiny !== 'function' || tieneSpriteShiny(p.spriteId, p.nombre));
                // 🖼️ Resultados/historial: sprite WebP estático
                const spriteUrl = (typeof getSpriteUrlWebp === 'function')
                    ? getSpriteUrlWebp(p.spriteId, p.nombre, esShinyF)
                    : getSpriteUrl(p.spriteId, p.nombre, esShinyF);
                const spriteFallback = getSpriteUrl(p.spriteId, p.nombre, esShinyF);

                // 🎒 Objetos equipados (se ven también en el resumen final)
                const objetos = Array.isArray(u.objetos) ? u.objetos : [];
                let objetosHtml = '';
                if (objetos.length > 0) {
                    const iconos = objetos.map(nombreObj => {
                        const data = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombreObj] : null;
                        const src = (data && data.emoji && String(data.emoji).includes('.webp')) ? data.emoji : null;
                        return src
                            ? `<img class="objeto-final-icon" src="${src}" alt="${nombreObj}" title="${nombreObj}" draggable="false" onerror="this.style.display='none'">`
                            : `<span class="objeto-final-emoji" title="${nombreObj}">📦</span>`;
                    }).join('');
                    objetosHtml = `<div class="objetos-final">${iconos}</div>`;
                }

                equipoHtml += `
                    <div class="unidad-final" title="${p.nombre}">
                        <img src="${spriteUrl}" onerror="this.onerror=null;this.src='${spriteFallback}';this.onerror=function(){this.style.display='none'};">
                        <img class="estrellas-final" src="${getEstrellasUrl(nivel)}">
                        ${objetosHtml}
                    </div>
                `;
            });
        } else {
            equipoHtml = `<span style="font-size:0.7rem;color:#6b8aaa;font-style:italic;">Sin equipo</span>`;
        }

        let sinergiasHtml = '';
        // 🧩 Solo sinergias activas (nivel 2 o más)
        const sinergiasArray = Object.keys(jugador.sinergias || {}).map(key => ({
            nombre: key,
            nivel: jugador.sinergias[key].nivel,
            esClase: jugador.sinergias[key].esClase
        })).filter(s => (Number(s.nivel) || 0) >= 2)
           .sort((a,b) => b.nivel - a.nivel);

        sinergiasArray.forEach(s => {
            const icono = s.esClase ? getIconoClase(s.nombre) : getIconoTipo(s.nombre);
            sinergiasHtml += `
                <div class="sinergia-icono-final" title="${s.nombre}">
                    ${icono}
                    <span class="lvl">${s.nivel}</span>
                </div>
            `;
        });

        fila.innerHTML = `
            <div class="rango-badge pos-${pos}">${rangoHtml}</div>
            <div class="info-entrenador">
                <img src="assets/avatars/${jugador.carpeta}/${jugador.avatar}.webp" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' viewBox=\\'0 0 24 24\\' fill=\\'%236b8aaa\\'><path d=\\'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z\\'/></svg>'">
                <div style="display:flex; flex-direction:column;">
                    <span class="nombre">${escaparHtmlTorneo(jugador.nombre)}</span>
                </div>
            </div>
            <div class="equipo-final">
                ${equipoHtml}
            </div>
            <div class="sinergias-final">
                ${sinergiasHtml}
            </div>
        `;
        
        lista.appendChild(fila);
    });

    // La pantalla de resultados finales no debe llevar el panel de
    // sinergias ni el baúl del juego por detrás.
    try {
        if (typeof window.ocultarPanelesFinPartida === 'function') window.ocultarPanelesFinPartida();
    } catch (e) { }

    // 📜 Desde el historial el panel tiene que quedar POR ENCIMA del perfil
    overlay.style.zIndex = esHistorial ? '2147483000' : '';
    overlay.style.display = 'flex';

    const btnVolver = document.getElementById('btnResultadosVolverMenu');
    if (btnVolver) {
        const nuevoBtn = btnVolver.cloneNode(true);
        btnVolver.parentNode.replaceChild(nuevoBtn, btnVolver);

        if (esHistorial) {
            nuevoBtn.textContent = '← VOLVER AL HISTORIAL';
        }

        nuevoBtn.addEventListener('click', () => {
            overlay.style.display = 'none';
            if (esHistorial) {
                overlay.style.zIndex = '';
                return;   // vuelve al perfil, que sigue abierto detrás
            }
            if (typeof volverAlMenuDesdeAjustes === 'function') {
                volverAlMenuDesdeAjustes();
            } else {
                location.reload();
            }
        });
    }
}

window.mostrarPantallaResultadosFinales = mostrarPantallaResultadosFinales;
