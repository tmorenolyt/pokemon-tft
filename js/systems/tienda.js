// ============================================================
// SISTEMA DE TIENDA - v10.2 (FIX OBJETOS EN FUSIÓN)
// ============================================================
// 🔴 FIX v2: Disco Definitivo EXCLUIDO de la tienda de objetos
// 🔴 FIX v3: unidadesPendientes con fuente única de verdad
// 🛡️ v4: blindaje contra auto-referencias (Umbreon → Umbreon)
// 🎬 v5: animación de evolución con setTimeout(50) tras renderizar()
// 🆕 v7: FIX — `colocarEnPrimerEspacioLibre` coloca primero
//        en el BANCO y, si el banco está lleno, en el TABLERO.
// ✨ v8: SHINY — getRandomPokemonPorNivel tira dado shiny.
// ✨ v9: SHINY — la compra fuerza esShiny al crear la Unidad
//        (hoy vive en tiendaOverlay.comprarDesdeTiendaIndependiente).
// 🔊 v10.1: SHINY — el sonido ya NO se reproduce aquí.
// 🆕 v10.2: FIX OBJETOS EN FUSIÓN — al comprar y fusionar,
//        se separan objetos normales de Discos Definitivos.
//        Se equipan primero los 2 normales y luego el disco.
//        Antes el disco contaba como objeto normal y se perdía
//        la Cuchara Peculiar al fusionar.
// ============================================================

function pokemonEn3Estrellas(pokemon) {
    for (let u of tablero) {
        if (u && u.pokemon.nombre === pokemon.nombre && u.nivel === 3) return true;
    }
    for (let u of banquillo) {
        if (u && u.pokemon.nombre === pokemon.nombre && u.nivel === 3) return true;
    }
    return false;
}

function pokemonBloqueadoPor3Estrellas(pokemon) {
    for (let p of TODOS_POKEMONS) {
        if (p.evolucion === pokemon.nombre) {
            if (pokemonEn3Estrellas(p)) return true;
        }
    }
    if (pokemon.evolucion) {
        let evolucionData = getPokemonPorNombre(pokemon.evolucion);
        if (evolucionData && pokemonEn3Estrellas(evolucionData)) return true;
        let evolActual = evolucionData;
        while (evolActual && evolActual.evolucion) {
            let nextEvol = getPokemonPorNombre(evolActual.evolucion);
            if (nextEvol && pokemonEn3Estrellas(nextEvol)) return true;
            evolActual = nextEvol;
        }
    }
    if (pokemonEn3Estrellas(pokemon)) return true;
    return false;
}

// ============================================================
// ✨ SHINY: getRandomPokemonPorNivel tira un dado por slot
// ============================================================

function getRandomPokemonPorNivel() {
    let odds = (typeof getShopOdds === 'function') ? getShopOdds(nivelJugador) : (SHOP_ODDS[nivelJugador] || SHOP_ODDS[8]);
    let intentos = 0;
    while (intentos < 100) {
        const coste = costePorOdds(odds, Math.random());
        const disponibles = getPokemonPorCoste(coste).filter(p => {
            if (getCopiasDisponibles(p) <= 0) return false;
            if (pokemonBloqueadoPor3Estrellas(p)) return false;
            if (p.base === false) return false;
            if (p.esEspecial) return false;
            if (p.id === 999) return false;
            // 🦊 Exclusividad Eevee: si ya tienes Jolteon/Vaporeon/Flareon no sale Eevee
            if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(p.nombre, equipoJugadorCompleto())) return false;
            return true;
        });
        if (disponibles.length > 0) {
            const elegido = { ...disponibles[Math.floor(Math.random() * disponibles.length)] };
            if (typeof tirarDadoShiny === 'function' && tirarDadoShiny()) {
                elegido.shiny = true;
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`✨ ¡${elegido.nombre} SHINY en la tienda! ✨`, 'success');
                }
            }
            return elegido;
        }
        intentos++;
    }
    for (let coste = 1; coste <= 5; coste++) {
        let disponibles = getPokemonPorCoste(coste).filter(p => {
            if (getCopiasDisponibles(p) <= 0) return false;
            if (pokemonBloqueadoPor3Estrellas(p)) return false;
            if (p.base === false) return false;
            if (p.esEspecial) return false;
            if (p.id === 999) return false;
            // 🦊 Exclusividad Eevee: si ya tienes Jolteon/Vaporeon/Flareon no sale Eevee
            if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(p.nombre, equipoJugadorCompleto())) return false;
            return true;
        });
        if (disponibles.length > 0) {
            const elegido = { ...disponibles[0] };
            if (typeof tirarDadoShiny === 'function' && tirarDadoShiny()) {
                elegido.shiny = true;
            }
            return elegido;
        }
    }
    return { ...POKEMONS[0] };
}

function getRandomPokemonPorNivelEnemigo() {
    let odds = (typeof getShopOdds === 'function') ? getShopOdds(enemyLevel) : (SHOP_ODDS[enemyLevel] || SHOP_ODDS[8]);
    let intentos = 0;
    while (intentos < 100) {
        const coste = costePorOdds(odds, Math.random());
        const disponibles = getPokemonPorCoste(coste).filter(p => {
            if (getCopiasDisponibles(p) <= 0) return false;
            if (p.base === false) return false;
            if (p.esEspecial) return false;
            if (p.id === 999) return false;
            // 🦊 Exclusividad Eevee: si el rival ya tiene Jolteon/Vaporeon/Flareon no sale Eevee
            if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(p.nombre, equipoEnemigoCompleto())) return false;
            return true;
        });
        if (disponibles.length > 0) {
            return { ...disponibles[Math.floor(Math.random() * disponibles.length)] };
        }
        intentos++;
    }
    for (let coste = 1; coste <= 5; coste++) {
        let disponibles = getPokemonPorCoste(coste).filter(p => {
            if (getCopiasDisponibles(p) <= 0) return false;
            if (p.base === false) return false;
            if (p.esEspecial) return false;
            if (p.id === 999) return false;
            // 🦊 Exclusividad Eevee: si el rival ya tiene Jolteon/Vaporeon/Flareon no sale Eevee
            if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(p.nombre, equipoEnemigoCompleto())) return false;
            return true;
        });
        if (disponibles.length > 0) return { ...disponibles[0] };
    }
    return { ...POKEMONS[0] };
}

// ¿Queda alguna carta real en la tienda? (los huecos ya comprados son null).
function _tiendaTieneCartas() {
    try {
        return Array.isArray(tienda) && tienda.some(p => p !== null && p !== undefined);
    } catch (e) { return false; }
}

// - `forzar = true` solo lo usa la renovación manual (CAMBIAR): cambia la
//   tienda aunque el candado esté activo.
function generarTienda(forzar) {
    // 🧪 En modo creativo la tienda está disponible desde el principio.
    // 🎁 En la ronda 1, tras vencer al monstruo PvE, se abre la tienda de
    //    recompensa (3 Pokémon) mientras la cuenta atrás sigue hasta 0.
    if (fase <= 1 && window.modoCreativo !== true && window._recompensaPvERonda1 !== true) {
        tienda = [];
        console.log(`🛒 generarTienda: fase=${fase} → SIN tienda (ronda 1)`);
        return tienda;
    }

    let numPokemon = (fase <= 1 && window._recompensaPvERonda1 === true) ? 3
        : (fase === 2 && !tiendaRonda2Comprada) ? 3 : 4;

    // 🔒 Bloqueada: se conserva EXACTAMENTE la tienda actual, incluidos los
    // huecos de los Pokémon ya comprados. No se renueva automáticamente
    // (aunque esté vacía); solo la renovación manual con `forzar` la cambia.
    if (tiendaBloqueada && forzar !== true) {
        if (!Array.isArray(tienda)) tienda = [];
        return tienda;
    }

    tienda = [];
    for (let i = 0; i < numPokemon; i++) {
        tienda.push(getRandomPokemonPorNivel());
    }
    return tienda;
}

// ⭐ SESGO DE FUSIÓN DEL RIVAL
// Elige qué especie conviene inyectar en la tienda del rival para que
// progrese hacia 2★ (y, acumulando, 3★):
//   1) especie con 2 copias 1★ → ofrecer la 3ª (completa 2★)
//   2) especie con 1 copia 1★  → ofrecer la 2ª (forma el par)
//   3) especie con 2 copias 2★ → ofrecer lo que complete el 3★ (vía par de 1★)
function _enemyElegirEspecieSesgo(units) {
    try {
        const c1 = {}, c2 = {};
        for (const u of (units || [])) {
            if (!u || u.esZacian || u.esArticuno) continue;
            const n = u.pokemon && u.pokemon.nombre;
            if (!n) continue;
            if (u.nivel === 1) c1[n] = (c1[n] || 0) + 1;
            else if (u.nivel === 2) c2[n] = (c2[n] || 0) + 1;
        }
        for (const n in c1) { if (c1[n] === 2) return n; }   // completar 2★
        for (const n in c1) { if (c1[n] === 1) return n; }   // formar par
        for (const n in c2) { if (c2[n] === 2) return n; }   // completar 3★
        return null;
    } catch (e) { return null; }
}

// Devuelve la BASE (base !== false) de la familia de `nombre`. Si `nombre`
// ya es base, se devuelve tal cual. Así el sesgo nunca inyecta evoluciones
// como 1★ (lo que producía, p.ej., Gardevoir 2★ al fusionar 3× Kirlia 1★).
function _baseAncestroEspecie(nombre) {
    try {
        if (typeof TODOS_POKEMONS === 'undefined') return null;
        const directo = TODOS_POKEMONS.find(p => p && p.nombre === nombre);
        if (directo && directo.base !== false) return directo;
        for (const p of TODOS_POKEMONS) {
            if (!p || p.base === false) continue;
            let actual = p;
            let guard = 0;
            while (actual && actual.evolucion && guard < 10) {
                if (actual.evolucion === nombre) return p;
                actual = TODOS_POKEMONS.find(q => q.nombre === actual.evolucion);
                guard++;
            }
        }
        return null;
    } catch (e) { return null; }
}

function _sesgarTiendaEnemigoHaciaFusion() {
    // Consume el hint (one-shot) y mete en la tienda la copia que el rival
    // necesita para fusionar, si no está ya y hay copias en el pool.
    try {
        const objetivo = window._enemyTiendaForzarNombre;
        window._enemyTiendaForzarNombre = null;
        if (!objetivo) return;
        if (typeof enemyTienda === 'undefined' || !enemyTienda || !enemyTienda.length) return;
        if (enemyTienda.some(p => p && p.nombre === objetivo)) return;
        let data = (typeof TODOS_POKEMONS !== 'undefined')
            ? TODOS_POKEMONS.find(p => p && p.nombre === objetivo)
            : null;
        if (!data) return;
        // ⭐ Si la especie objetivo es una evolución (no-base), inyectar su BASE.
        if (data.base === false) {
            data = (typeof _baseAncestroEspecie === 'function') ? _baseAncestroEspecie(objetivo) : null;
            if (!data) return;
        }
        // 🦊 Exclusividad Eevee: no inyectar Eevee si el rival ya tiene una evolución suya
        if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(data.nombre, equipoEnemigoCompleto())) return;
        if (enemyTienda.some(p => p && p.nombre === data.nombre)) return;
        if (typeof getCopiasDisponibles === 'function' && getCopiasDisponibles(data) <= 0) return;
        // Preferir reemplazar un slot que NO sea una especie que ya tengamos
        const yaTenemos = new Set();
        if (typeof enemyBoard !== 'undefined') for (const u of enemyBoard) { if (u && u.pokemon) yaTenemos.add(u.pokemon.nombre); }
        if (typeof enemyBanquillo !== 'undefined') for (const u of enemyBanquillo) { if (u && u.pokemon) yaTenemos.add(u.pokemon.nombre); }
        let idx = enemyTienda.findIndex(p => !p || !yaTenemos.has(p.nombre));
        if (idx === -1) idx = Math.floor(Math.random() * enemyTienda.length);
        enemyTienda[idx] = { ...data, shiny: false };
        // Mover la especie objetivo al frente para que el 'find' de compra la elija primero
        const _tmp = enemyTienda.splice(idx, 1)[0];
        enemyTienda.unshift(_tmp);
        if (typeof console !== 'undefined') console.log(`🎯 [SESGO FUSIÓN] Tienda rival incluye ${data.nombre} (1★)${data.nombre !== objetivo ? ' [base de ' + objetivo + ']' : ''}`);
    } catch (e) { /* nunca romper la generación de la tienda */ }
}

// 🦊 Si el equipo del jugador ya no admite Eevee (tiene Jolteon/Vaporeon/Flareon),
// sustituye las cartas de Eevee que hubieran quedado en la tienda.
function purgarEeveeDeTiendaJugador() {
    try {
        if (typeof tienda === 'undefined' || !Array.isArray(tienda)) return false;
        if (typeof puedeAnadirAlEquipoGrupoEevee !== 'function') return false;
        if (puedeAnadirAlEquipoGrupoEevee('Eevee', equipoJugadorCompleto())) return false;
        let cambio = false;
        for (let i = 0; i < tienda.length; i++) {
            const p = tienda[i];
            if (!p || p.nombre !== 'Eevee') continue;
            const reemplazo = getRandomPokemonPorNivel();
            tienda[i] = (reemplazo && reemplazo.nombre !== 'Eevee') ? reemplazo : null;
            cambio = true;
        }
        return cambio;
    } catch (e) { return false; }
}

// 🦊 Igual para la tienda del rival.
function purgarEeveeDeTiendaEnemiga() {
    try {
        if (typeof enemyTienda === 'undefined' || !Array.isArray(enemyTienda)) return false;
        if (typeof puedeAnadirAlEquipoGrupoEevee !== 'function') return false;
        if (puedeAnadirAlEquipoGrupoEevee('Eevee', equipoEnemigoCompleto())) return false;
        let cambio = false;
        for (let i = 0; i < enemyTienda.length; i++) {
            const p = enemyTienda[i];
            if (!p || p.nombre !== 'Eevee') continue;
            const reemplazo = getRandomPokemonPorNivelEnemigo();
            enemyTienda[i] = (reemplazo && reemplazo.nombre !== 'Eevee') ? reemplazo : null;
            cambio = true;
        }
        return cambio;
    } catch (e) { return false; }
}

function generarTiendaEnemigo() {
    if (!enemyTiendaBloqueada) {
        enemyTienda = [];
        let numFichas = (fase === 2) ? 3 : 4;
        for (let i = 0; i < numFichas; i++) {
            enemyTienda.push(getRandomPokemonPorNivelEnemigo());
        }
        _sesgarTiendaEnemigoHaciaFusion();
    }
}

function generarObjetosTienda() {
    let objetosDisponibles = null;

    if (typeof OBJETOS !== 'undefined') {
        objetosDisponibles = OBJETOS;
    } else if (typeof window.OBJETOS !== 'undefined') {
        objetosDisponibles = window.OBJETOS;
    }

    if (!objetosDisponibles) {
        console.error('❌ OBJETOS no está definido. No se pueden generar objetos.');
        return [];
    }

    const listaObjetos = Object.keys(objetosDisponibles).filter(nombre => {
        const obj = objetosDisponibles[nombre];
        if (obj && obj.efecto && obj.efecto.esDiscoUlti) return false;
        return true;
    });

    if (listaObjetos.length === 0) return [];

    // 🆕 FIX: separar chips (tipoBonus) de objetos normales para que la
    // tienda nunca muestre solo chips (máximo 2 chips por tienda).
    const chips = [];
    const noChips = [];
    for (const nombre of listaObjetos) {
        const obj = objetosDisponibles[nombre];
        if (obj && obj.efecto && obj.efecto.tipoBonus) chips.push(nombre);
        else noChips.push(nombre);
    }

    function _barajarObjetos(a) {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    _barajarObjetos(chips);
    _barajarObjetos(noChips);

    const seleccionados = [];
    // 🎲 La única norma es que NUNCA salgan 3 chips en la misma tienda.
    //    Antes se metían siempre 2 chips + 1 objeto, y eso hacía la tienda
    //    muy repetitiva. Ahora el número de chips es aleatorio: 0, 1 o 2.
    const maxChips = Math.min(2, chips.length);
    const nChips = Math.floor(Math.random() * (maxChips + 1));
    for (let i = 0; i < nChips && i < chips.length; i++) seleccionados.push(chips[i]);
    // Rellenar con objetos normales.
    for (let i = 0; seleccionados.length < 3 && i < noChips.length; i++) seleccionados.push(noChips[i]);
    // Fallback (raro): si apenas hay objetos normales, completar con más chips,
    // pero nunca llegando a 3 chips.
    for (let i = 0; seleccionados.length < 3 && i < chips.length; i++) {
        const chipsYa = seleccionados.filter(n => chips.includes(n)).length;
        if (chipsYa >= 2) break;
        if (!seleccionados.includes(chips[i])) seleccionados.push(chips[i]);
    }

    _barajarObjetos(seleccionados);

    return seleccionados;
}

function contarEspacioDisponible() {
    let tableroOcupado = tablero.filter(u => u !== null).length;
    let tableroMaximo = maxUnidadesTablero();
    let banquilloOcupado = banquillo.filter(u => u !== null).length;
    let banquilloMaximo = CONFIG.BANQUILLO_MAXIMO;

    return {
        tablero: { ocupado: tableroOcupado, maximo: tableroMaximo, libre: tableroMaximo - tableroOcupado },
        banquillo: { ocupado: banquilloOcupado, maximo: banquilloMaximo, libre: banquilloMaximo - banquilloOcupado },
        totalLibre: (tableroMaximo - tableroOcupado) + (banquilloMaximo - banquilloOcupado)
    };
}

function contarCopiasPokemon(nombrePokemon) {
    let copias = [];
    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] && tablero[i].pokemon.nombre === nombrePokemon && !tablero[i].esZacian) {
            copias.push({ ubicacion: 'tablero', indice: i, unidad: tablero[i] });
        }
    }
    for (let i = 0; i < banquillo.length; i++) {
        if (banquillo[i] && banquillo[i].pokemon.nombre === nombrePokemon && !banquillo[i].esZacian) {
            copias.push({ ubicacion: 'banquillo', indice: i, unidad: banquillo[i] });
        }
    }
    return copias;
}

function colocarEnPrimerEspacioLibre(unidad) {
    if (unidad.esZacian) {
        for (let i = 0; i < tablero.length; i++) {
            if (tablero[i] === null) {
                if (tablero.filter(u => u !== null).length < maxUnidadesTablero()) {
                    tablero[i] = unidad;
                    addConsoleMessage(`📍 ${unidad.pokemon.nombre} colocado en tablero posición ${i+1}`, 'info');
                    return true;
                }
            }
        }
        addConsoleMessage(`❌ No hay espacio en el tablero para Zacian!`, 'error');
        return false;
    }

    for (let i = 0; i < banquillo.length; i++) {
        if (banquillo[i] === null) {
            banquillo[i] = unidad;
            addConsoleMessage(`📍 ${unidad.pokemon.nombre} colocado en banquillo posición ${i+1}`, 'info');
            return true;
        }
    }

    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] === null) {
            if (tablero.filter(u => u !== null).length < maxUnidadesTablero()) {
                tablero[i] = unidad;
                addConsoleMessage(`📍 ${unidad.pokemon.nombre} colocado en tablero posición ${i+1}`, 'info');
                return true;
            }
        }
    }

    return false;
}

function procesarUnidadesPendientes() {
    if (!window.unidadesPendientes || window.unidadesPendientes.length === 0) {
        return 0;
    }

    let colocadas = 0;
    let pendientesRestantes = [];

    for (let unidad of window.unidadesPendientes) {
        if (!unidad) continue;

        let colocado = false;

        let libreBanco = banquillo.findIndex(x => x === null);
        if (libreBanco !== -1) {
            banquillo[libreBanco] = unidad;
            colocado = true;
            colocadas++;
            addConsoleMessage(`📍 ${unidad.pokemon.nombre} colocado en banquillo posición ${libreBanco + 1} (pendiente)`, 'info');
        }

        if (!colocado && tablero.filter(u => u !== null).length < maxUnidadesTablero()) {
            let libre = tablero.findIndex(x => x === null);
            if (libre !== -1) {
                tablero[libre] = unidad;
                colocado = true;
                colocadas++;
                addConsoleMessage(`📍 ${unidad.pokemon.nombre} colocado en tablero posición ${libre + 1} (pendiente)`, 'info');
            }
        }

        if (!colocado) {
            pendientesRestantes.push(unidad);
        }
    }

    window.unidadesPendientes = pendientesRestantes;
    unidadesPendientes = pendientesRestantes;

    if (colocadas > 0) {
        addConsoleMessage(`✅ ${colocadas} unidad(es) pendiente(s) colocada(s) tras la fusión`, 'success');
        if (typeof verificarTodasLasFusiones === 'function') {
            verificarTodasLasFusiones();
        }
    }

    return colocadas;
}

function resetCambioMovimientoRonda() {
    window.cambioMovimientoUsadoEstaRonda = false;
    console.log('🎯 Cambio de movimiento por ronda reseteado');
}

// 🧪 Modo creativo: el combate sandbox pelea con clones de tablero/enemyBoard.
// Al cambiar el movimiento de una unidad en pleno combate hay que reflejarlo
// también en su clon activo (así afecta a los siguientes ataques del combate).
function _sincronizarMovimientoClonCreativo(unidad, nuevoActivo, desbloqueado) {
    try {
        const idxTablero = (typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero.indexOf(unidad) : -1;
        if (idxTablero >= 0 && Array.isArray(window.jugadores) && Array.isArray(window.jugadoresIndices)) {
            const k = window.jugadoresIndices.indexOf(idxTablero);
            if (k >= 0 && window.jugadores[k]) {
                window.jugadores[k].movimientoActivo = nuevoActivo;
                if (desbloqueado) window.jugadores[k].movSecundarioDesbloqueado = true;
                return true;
            }
        }
        const idxEnemy = (typeof enemyBoard !== 'undefined' && Array.isArray(enemyBoard)) ? enemyBoard.indexOf(unidad) : -1;
        if (idxEnemy >= 0 && Array.isArray(window.rivales) && Array.isArray(window.rivalesIndices)) {
            const k = window.rivalesIndices.indexOf(idxEnemy);
            if (k >= 0 && window.rivales[k]) {
                window.rivales[k].movimientoActivo = nuevoActivo;
                if (desbloqueado) window.rivales[k].movSecundarioDesbloqueado = true;
                return true;
            }
        }
    } catch (e) { }
    return false;
}

function cambiarMovimientoActivo(unidad, nuevoActivo) {
    if (!unidad) return false;
    const esCreativo = window.modoCreativo === true;
    if (nuevoActivo === "secundario" && unidad.pokemon?.nombre === "Squirtle") return false;

    if (esCreativo) {
        // 🧪 En modo creativo se puede alternar cuando se quiera: sin requisito
        // de 2★, sin límite por ronda, para ambos equipos y también en combate.
        if (nuevoActivo === 'secundario') {
            const movs = (typeof getMovimientosPokemon === 'function') ? getMovimientosPokemon(unidad.pokemon.nombre) : null;
            if (!movs || !movs[1]) return false;
            unidad.movSecundarioDesbloqueado = true;
        }
    } else {
        if (unidad.nivel < 2) {
            addConsoleMessage(`❌ ${unidad.pokemon.nombre} necesita ser 2★ para cambiar de movimiento`, 'error');
            return false;
        }

        if (!unidad.movSecundarioDesbloqueado && unidad.nivel >= 2) {
            unidad.movSecundarioDesbloqueado = true;
        }

        if (!unidad.movSecundarioDesbloqueado) {
            addConsoleMessage(`❌ ${unidad.pokemon.nombre} no tiene el secundario desbloqueado`, 'error');
            return false;
        }

        if (window.cambioMovimientoUsadoEstaRonda) {
            addConsoleMessage(`❌ Ya has usado el cambio de movimiento esta ronda`, 'error');
            return false;
        }
    }

    if (unidad.movimientoActivo === nuevoActivo) {
        addConsoleMessage(`ℹ️ ${unidad.pokemon.nombre} ya está usando ese movimiento`, 'info');
        return false;
    }

    unidad.movimientoActivo = nuevoActivo;
    if (!esCreativo) {
        window.cambioMovimientoUsadoEstaRonda = true;
    } else if (typeof combatiendo !== 'undefined' && combatiendo) {
        _sincronizarMovimientoClonCreativo(unidad, nuevoActivo, true);
    }

    let nombreMov;
    if (nuevoActivo === 'secundario') {
        const sec = window.MOVIMIENTOS_SECUNDARIOS && window.MOVIMIENTOS_SECUNDARIOS[unidad.pokemon.nombre];
        nombreMov = sec ? sec.nombre : '???';
    } else {
        const movs = typeof getMovimientosPokemon === 'function' ? getMovimientosPokemon(unidad.pokemon.nombre) : null;
        nombreMov = movs && movs[0] ? movs[0].nombre : '???';
    }

    addConsoleMessage(`🎯 ${unidad.pokemon.nombre} ahora usa ${nombreMov} (${nuevoActivo})`, 'success');

    return true;
}

// Alterna el estado lógico del candado (visible en `tiendaBloqueada`).
// No renueva la tienda, no consume oro y no toca el tablero: solo cambia el
// estado y sincroniza su representación con actualizarBotonCandado().
function toggleLockTienda() {
    // 🔒 El candado está disponible desde la ronda 2 (la primera con tienda).
    // En ronda 1 no hay tienda, así que no tiene sentido bloquear nada.
    // 🧪 En creativo la tienda siempre existe, así que el candado sí funciona.
    if (fase <= 1 && window.modoCreativo !== true) {
        addConsoleMessage(`🔒 No hay tienda que bloquear en la ronda 1`, 'info');
        return false;
    }

    tiendaBloqueada = !tiendaBloqueada;

    try {
        localStorage.setItem('tiendaBloqueada', JSON.stringify(tiendaBloqueada));
    } catch (e) {}

    // Representación visual (icono, color, resaltado y tooltip) en un solo sitio.
    if (typeof actualizarBotonCandado === 'function') actualizarBotonCandado();

    if (tiendaBloqueada) {
        addConsoleMessage(`🔒 Tienda BLOQUEADA - Los Pokémon se mantendrán entre rondas`, 'info');
    } else {
        addConsoleMessage(`🔓 Tienda DESBLOQUEADA - Los Pokémon se renovarán cada ronda`, 'info');
    }

    playButtonSound();
    return tiendaBloqueada;
}

// 🔓 Suelta el candado automáticamente al comprar un Pokémon.
// La tienda bloqueada se conserva entre rondas; en cuanto el jugador compra
// una carta de esa tienda, el candado se libera (estado + icono 🔓) y la
// tienda vuelve a renovarse con normalidad al cambiar de ronda.
// No renueva la tienda en el acto: las cartas que quedan siguen visibles
// hasta el próximo cambio de ronda.
function desbloquearTiendaTrasCompra() {
    if (!tiendaBloqueada) return false;
    tiendaBloqueada = false;

    try {
        localStorage.setItem('tiendaBloqueada', JSON.stringify(false));
    } catch (e) {}

    // Representación visual (icono, color, tooltip) en un solo sitio.
    if (typeof actualizarBotonCandado === 'function') actualizarBotonCandado();

    try {
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(`🔓 Tienda DESBLOQUEADA automáticamente al comprar un Pokémon - Se renovará en la siguiente ronda`, 'info');
        }
    } catch (e) { }

    return true;
}

function calcularValorVenta(unidad) {
    if (!unidad) return 0;

    let costeBase = unidad.costeOriginal || unidad.pokemon.coste || 1;
    let multiplicador = 1;
    if (unidad.nivel === 1) multiplicador = 1;
    else if (unidad.nivel === 2) multiplicador = 3;
    else if (unidad.nivel === 3) multiplicador = 9;

    return costeBase * multiplicador;
}

// 🆕 FIX: exponer getRandomPokemonPorNivelEnemigo para que torneo.js
// pueda generar una tienda temporal para los rivales no activos
// en la ronda 2 (y que compren su 2º Pokémon).
window.getRandomPokemonPorNivelEnemigo = getRandomPokemonPorNivelEnemigo;


window.procesarUnidadesPendientes = procesarUnidadesPendientes;
window.resetCambioMovimientoRonda = resetCambioMovimientoRonda;
window.cambiarMovimientoActivo = cambiarMovimientoActivo;