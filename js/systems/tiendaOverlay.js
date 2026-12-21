// ============================================================
// TIENDA INDEPENDIENTE - v7.2 (FIX CANDADO)
// ============================================================
// v7.2:
//   - FIX: el botón de candado (#btnLockShopTienda) ahora se
//     clona y se le asigna un listener limpio. Antes podía
//     quedar sin listener si initTiendaIndependiente() se
//     llamaba más de una vez.
//   - FIX: logs de diagnóstico en el click del candado.
//
// v7.1:
//   - FIX: comprarDesdeTiendaIndependiente() distingue entre
//     compra normal y compra que fusiona. El bloque de fusión
//     está envuelto en `if (esFusion) { ... }`.
//   - FIX: si el banquillo está lleno, busca hueco en el tablero.
//     Si tampoco hay, fuerza una casilla temporal que la fusión
//     consumirá. Nunca se vende nada.
//   - FIX: si la fusión no se completa, la copia se devuelve al
//     pool y se reembolsa el oro.
//
// v7.0:
//   - abrirTienda() es async.
//   - Si hay un shiny NUEVO en la tienda, se reproduce
//     animarShinyTienda() ANTES de abrir la tienda normal.
//   - El sonido shiny lo reproduce animarShinyTienda().
// ============================================================

let tiendaAbierta = false;
let tiendaActualizada = false;
let modoTiendaObjetos = false;
let baulPanelAbierto = false;
let tiendaRonda2Comprada = false;
let rerollObjetosRonda3Usado = false;

// 🔊 SHINY: flag para que la animación/sonido solo ocurra 1 vez por tienda
let _shinyYaSonadoEstaTienda = false;

// ============================================================
// 🆕 FIX TIENDA DE OBJETOS: asegurar objetos de la ronda actual
// ============================================================
// Al comprar un objeto se quita de `objetosEnTienda` y quedan 2.
// Si se llegaba a la siguiente ronda de objetos y la tienda se abría
// antes de que `mostrarTiendaPostRonda()` regenerase la lista, se
// veían los 2 objetos sobrantes de la ronda anterior. Ahora cualquier
// acceso comprueba la ronda y genera 3 objetos nuevos si toca.
function asegurarTiendaObjetosDeRonda() {
    try {
        if (typeof debeAparecerTiendaObjetos !== 'function') return;
        if (!debeAparecerTiendaObjetos(ronda)) return;
        if (typeof objetoCompradoEstaRonda !== 'undefined' && objetoCompradoEstaRonda) return;
        if (typeof generarObjetosTienda !== 'function') return;

        const listaValida = Array.isArray(objetosEnTienda);
        const cambioDeRonda = (window._rondaObjetosGenerada !== ronda);
        if (cambioDeRonda || !listaValida || objetosEnTienda.length < 3) {
            objetosEnTienda = generarObjetosTienda();
            window._rondaObjetosGenerada = ronda;
        }
    } catch (e) { }
}

// ============================================================
// ===== ABRIR TIENDA =====
// ============================================================

async function abrirTienda(mostrarObjetos = false) {
    const overlay = document.getElementById('tiendaOverlay');
    if (!overlay) {
        console.error('❌ No se encontró #tiendaOverlay');
        return;
    }
    // Se permite abrir la tienda durante el combate (comprar y preparar la
    // ronda siguiente mientras se pelea).

    // 🧪 En modo creativo la tienda está disponible desde el principio.
    if (fase <= 1 && window.modoCreativo !== true) {
        addConsoleMessage('🛒 No hay tienda disponible en ronda 1', 'info');
        return;
    }

    if (typeof panelDatosCombateAbierto !== 'undefined' && panelDatosCombateAbierto) {
        if (typeof cerrarPanelDatosCombate === 'function') cerrarPanelDatosCombate();
    }
    if (typeof cartaAbierta !== 'undefined' && cartaAbierta) {
        if (typeof cerrarCarta === 'function') cerrarCarta();
    }
    // Exclusividad baúl ↔ tienda: si el baúl está abierto, se cierra al
    // abrir la tienda (así nunca quedan los dos paneles a la vez).
    if (document.body.classList.contains('mob-baul-open') ||
        document.body.classList.contains('baul-flotante-open')) {
        if (typeof window.cerrarBaulPanel === 'function') {
            try { window.cerrarBaulPanel(); } catch (e) { }
        }
    }

    if (window.DEBUG) console.log(`🛒 abrirTienda(mostrarObjetos=${mostrarObjetos})`);

    // Preparar tienda de Pokémon
    if (!tiendaBloqueada) {
        // Solo se genera tienda si NO hay ninguna carta (evita rerolls gratis).
        if (!tienda || tienda.length === 0) {
            generarTienda();
            _shinyYaSonadoEstaTienda = false;
        }
    } else if (!tienda || tienda.length === 0) {
        tienda = [];
        let numPokemon = (fase === 2 && !tiendaRonda2Comprada) ? 3 : 4;
        for (let i = 0; i < numPokemon; i++) {
            tienda.push(getRandomPokemonPorNivel());
        }
        _shinyYaSonadoEstaTienda = false;
    }

    // ============================================================
    // DECIDIR MODO (objetos o pokémon)
    // ============================================================
    const esRondaObjetos = debeAparecerTiendaObjetos(ronda);
    let yaCompro = objetoCompradoEstaRonda;

    // 🆕 FIX: si los objetos guardados son de otra ronda (p. ej. 2 sobrantes
    //    de la ronda 7), se regeneran 3 objetos nuevos para la ronda actual.
    asegurarTiendaObjetosDeRonda();

    let hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;

    if (esRondaObjetos && !hayObjetos && !yaCompro) {
        objetosEnTienda = generarObjetosTienda();
        window._rondaObjetosGenerada = ronda;
        hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;
    }

    // 🆕 Si se abre la tienda de OBJETOS (p. ej. al vencer al monstruo en
    //    PvE) y no se ha comprado nada aún, siempre deben verse los 3
    //    objetos: antes podía quedarse con 2 si la lista venía recortada.
    if (mostrarObjetos && !yaCompro && (!Array.isArray(objetosEnTienda) || objetosEnTienda.length < 3)) {
        objetosEnTienda = generarObjetosTienda();
        window._rondaObjetosGenerada = ronda;
        hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;
    }

    let usarModoObjetos = false;
    if (mostrarObjetos) usarModoObjetos = true;
    else if (esRondaObjetos && hayObjetos && !yaCompro) usarModoObjetos = true;

    modoTiendaObjetos = usarModoObjetos;


    // ============================================================
    // Validar el grid ANTES de mostrar el overlay
    // ============================================================
    const grid = document.getElementById('tiendaGridTienda');
    if (!grid) {
        console.error('❌ No se encontró #tiendaGridTienda');
        addConsoleMessage('❌ Error: no se encontró el grid de la tienda. Contacta con soporte.', 'error');
        return;
    }

    // ============================================================
// ANIMACIÓN DE SHINY AL ABRIR LA TIENDA (EN PARALELO)
// ============================================================
// 🆕 La animación shiny NO bloquea la apertura de la tienda.
//    La tienda se abre YA y el overlay shiny se muestra encima.
//    Cuando la animación termina, la tienda ya está ahí.
// ============================================================
let pokemonShinyNuevo = null;
if (!usarModoObjetos && tienda && tienda.some(p => p && p.shiny)) {
    if (!_shinyYaSonadoEstaTienda) {
        _shinyYaSonadoEstaTienda = true;
        pokemonShinyNuevo = tienda.find(p => p && p.shiny);
    } else {
        console.log('🔇 Animación shiny ya reproducida para esta tienda');
    }
}

    // ============================================================
    // Mostrar overlay SOLO si el grid existe
    // ============================================================
    tiendaAbierta = true;
    overlay.style.display = 'flex';
    overlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('tienda-abierta');

    if (usarModoObjetos) {
        document.body.classList.add('modo-objetos');
    } else {
        document.body.classList.remove('modo-objetos');
    }
    // 📦 Botón en modo objetos: con la tienda abierta pasa a ⌄⌄ CERRAR.
    if (typeof actualizarBotonTiendaObjetos === 'function') actualizarBotonTiendaObjetos();

    posicionarTienda();
    actualizarInfoTienda();

    // ============================================================
    // PINTAR DIRECTAMENTE
    // ============================================================
    grid.innerHTML = '';
    grid.style.display = 'grid';
    grid.style.gap = '0';
    grid.style.margin = '14px 0 16px';
    grid.style.width = '100%';
    grid.style.gridTemplateColumns = '';
    grid.style.maxWidth = '';

    if (usarModoObjetos) {
        // ====================================================
        // PINTAR OBJETOS
        // ====================================================
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(3, 1fr)';
        grid.style.gap = '20px';
        grid.style.maxWidth = '820px';
        grid.style.margin = '14px auto 16px';

        // Banner: título + info de la ronda de objetos (sin fondo azul)
        const banner = document.createElement('div');
        banner.className = 'objeto-banner';
        banner.style.cssText = 'grid-column: 1 / -1; text-align: center; padding: 10px; color: #fbbf24; font-size: 0.9rem;';
        const _notaObjeto = (typeof tJuego === 'function')
            ? tJuego('(Solo puedes comprar 1 objeto por ronda)', '(You can only buy 1 item per round)')
            : '(Solo puedes comprar 1 objeto por ronda)';
        banner.innerHTML = `
            <div class="objeto-banner-title" style="font-size: 1.45rem; margin-bottom: 6px; font-weight: 800;">🎁 ¡Ronda de OBJETOS!</div>
            <div class="objeto-banner-sub" style="font-size: 0.8rem; color: #93c5fd;">Elige 1 objeto GRATIS para tu equipo</div>
            <div class="objeto-banner-note" style="font-size: 0.68rem; color: #6b8aaa; margin-top: 5px;">${_notaObjeto}</div>
        `;
        grid.appendChild(banner);

                // ============================================================
        // REROLL GRATIS DE OBJETOS — botón FIJO junto al avatar en la barra de
        // acciones (visible solo en modo objetos). Aquí solo actualizamos su
        // estado (activo / ya usado).
        // ============================================================
        const btnRerollObj = document.getElementById('btnRerollObjetos');
        if (btnRerollObj) {
            if (rerollObjetosRonda3Usado) {
                btnRerollObj.disabled = true;
                btnRerollObj.textContent = 'Cambiar 0/1';
            } else {
                btnRerollObj.disabled = false;
                btnRerollObj.textContent = 'Cambiar 1/1';
            }
        }

        objetosEnTienda.forEach((nombre) => {
            const obj = OBJETOS[nombre];
            if (!obj) return;

            const card = document.createElement('div');
            card.className = 'objeto-card';

            let iconoHtml = '';
            if (obj.emoji && obj.emoji.includes('.webp')) {
                iconoHtml = `<img src="${obj.emoji}" class="objeto-icon" alt="${nombre}">`;
            } else {
                iconoHtml = `<span class="objeto-emoji">${obj.emoji || '📦'}</span>`;
            }

            card.innerHTML = `
                <div class="objeto-icon-wrap">${iconoHtml}</div>
                <div class="objeto-nombre">${nombre}</div>
                <div class="objeto-desc">${obj.descripcion || ''}</div>
                ${obj.requerido ? `<div class="objeto-requerido">🔒 Requiere: ${obj.requerido}</div>` : ''}
                <div class="objeto-gratis">✅ GRATIS</div>
            `;

            card.addEventListener('click', (e) => {
                e.stopPropagation();
                comprarObjetoDesdeTienda(nombre);
            });

            grid.appendChild(card);
        });


    } else {
        // ====================================================
        // PINTAR POKÉMON
        // ====================================================

        const disponibles = tienda.filter(p => p !== null).length;

        const esTiendaRonda2 = (fase === 2 && !tiendaRonda2Comprada);

        if (esTiendaRonda2) {
            grid.style.gridTemplateColumns = '1fr';

            const wrapper = document.createElement('div');
            wrapper.id = 'tiendaWrapper';
            wrapper.style.cssText = `
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 20px;
                width: 100%;
                justify-items: center;
            `;

            for (let idx = 0; idx < tienda.length; idx++) {
                const card = crearCartaTienda(tienda[idx], idx);
                wrapper.appendChild(card);
            }

            grid.appendChild(wrapper);
        } else {
            grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
            grid.style.gap = '16px';

            for (let idx = 0; idx < tienda.length; idx++) {
                const card = crearCartaTienda(tienda[idx], idx);
                grid.appendChild(card);
            }
        }
    }

    actualizarBotonReroll();
    actualizarBotonCandado();
    actualizarInfoTienda();

    playButtonSound();

        if (usarModoObjetos) {
        addConsoleMessage(`📦 ¡TIENDA DE OBJETOS! (Ronda ${ronda}) - Compra 1 objeto GRATIS`, 'shop-objetos');
    } else {
        const disponibles = tienda ? tienda.filter(p => p !== null).length : 0;
        const estado = tiendaBloqueada ? '🔒 BLOQUEADA' : '🔓 LIBRE';
        addConsoleMessage(`🛒 Tienda de Pokémon abierta (${disponibles} disponibles) - ${estado}`, 'shop');
    }

    // ============================================================
    // 🆕 SHINY EN PARALELO + MÚSICA
    // ============================================================
    // La tienda ya está visible y pintada. Ahora:
    //   - Si hay shiny nuevo → lanzar animación (ella misma pausa
    //     y reanuda la música con el contador del gestor).
    //   - Si NO hay shiny → reanudar música YA (con el contador).
    // Durante el combate NO se toca la musica: si no, la de preparacion
    if (!combatiendo && pokemonShinyNuevo && typeof animarShinyTienda === 'function') {
        animarShinyTienda(pokemonShinyNuevo).catch(e => {
            console.warn('⚠️ Error en animarShinyTienda (paralelo):', e);
            if (typeof reanudarMusicaPreparacion === 'function') {
                reanudarMusicaPreparacion();
            }
        });
        console.log(`✨ Shiny ${pokemonShinyNuevo.nombre} animándose en paralelo (tienda ya abierta)`);
    } else if (!combatiendo) {
        if (typeof reanudarMusicaPreparacion === 'function') {
            reanudarMusicaPreparacion();
        } else if (typeof reanudarFondoPreparacion === 'function') {
            reanudarFondoPreparacion();
        }
        if (window.DEBUG) console.log('🎵 Música de preparación REANUDADA (abrirTienda sin shiny)');
    }
}

// ============================================================
// ===== POSICIONAR TIENDA =====
// ============================================================

function posicionarTienda() {
    const playerBoard = document.querySelector('.board-wrapper-player');
    const enemyBoard = document.querySelector('.board-wrapper-enemy');
    const modal = document.querySelector('.tienda-modal');
    if (!playerBoard || !enemyBoard || !modal) return;

    const pRect = playerBoard.getBoundingClientRect();
    const eRect = enemyBoard.getBoundingClientRect();
    if (pRect.width <= 0 || eRect.width <= 0) return;

    // 👥 2P: los tableros pueden estar espejados (J2 a la derecha), así que
    // calculamos el ancho total del área de ambos tableros sin asumir orden.
    const left = Math.min(pRect.left, eRect.left);
    const right = Math.max(pRect.right, eRect.right);
    const width = right - left;

    // 📏 Panel un poco más estrecho que el tablero y con tope de ancho,
    // para que no quede tan ancho (sobre todo a pantalla completa).
    const widthTienda = Math.min(Math.round(width * 0.88), 880);

    modal.style.position = 'relative';
    modal.style.width = widthTienda + 'px';
    modal.style.maxWidth = 'none';
    modal.style.margin = '0';

    // 📐 Alto disponible real: desde el padding superior del overlay (100 px)
    // hasta justo encima de la barra de acciones. Antes era 56vh fijo y en
    // ventanas de 900-950 px (100 % de zoom) la tienda de objetos no cabía:
    // la fila del botón Reroll se salía por debajo del panel y se cortaba.
    const barraAcciones = document.querySelector('.action-bar');
    const barraTop = barraAcciones && barraAcciones.getBoundingClientRect().height > 0
        ? barraAcciones.getBoundingClientRect().top
        : window.innerHeight - 90;
    const altoDisponible = Math.floor(barraTop - 100 - 24);
    modal.style.maxHeight = Math.max(360, altoDisponible) + 'px';
}

// ============================================================
// ===== CERRAR TIENDA =====
// ============================================================

function cerrarTienda() {
    const overlay = document.getElementById('tiendaOverlay');
    if (!overlay) return;

    tiendaAbierta = false;
    modoTiendaObjetos = false;
    overlay.classList.remove('visible');
    overlay.style.display = 'none';
    document.body.style.overflow = '';
    document.body.classList.remove('modo-objetos');
    document.body.classList.remove('tienda-abierta');

    renderizar();

    // 💬 Si la ronda es PvE y su diálogo estaba esperando a que cerraras
    //    la tienda, sale ahora mismo.
    if (typeof window.mostrarDialogoPvEPendiente === 'function') {
        setTimeout(() => {
            try { window.mostrarDialogoPvEPendiente(); } catch (e) { }
        }, 400);
    }
}

function toggleTienda() {
    // 👀 En modo espía el botón de la tienda se convierte en "MI EQUIPO":
    //    al pulsarlo se vuelve a tu equipo (sale del espía).
    if (document.body.classList.contains('modo-espia')) {
        if (typeof window.volverAMiEquipoDesdeEspia === 'function') {
            window.volverAMiEquipoDesdeEspia();
        } else if (typeof cerrarEspia === 'function') {
            cerrarEspia();
        }
        return;
    }

    // 🧪 En modo creativo la tienda está disponible desde el principio.
    if (fase <= 1 && window.modoCreativo !== true) {
        addConsoleMessage('🛒 No hay tienda disponible en ronda 1', 'info');
        return;
    }

    if (tiendaAbierta) {
        cerrarTienda();
    } else {
        abrirTienda(false);
    }
}

// ============================================================
// ===== INFO TIENDA =====
// ============================================================

function actualizarInfoTienda() {
    const oroEl = document.getElementById('tiendaOro');
    const tituloTienda = document.querySelector('.tienda-header h2');

    if (oroEl) oroEl.textContent = oro;

    if (tituloTienda) {
        if (modoTiendaObjetos) {
            tituloTienda.innerHTML = ((typeof tJuego === 'function') ? tJuego('📦 TIENDA DE OBJETOS', '📦 ITEM SHOP') : '📦 TIENDA DE OBJETOS');
        } else {
            const lockIcon = tiendaBloqueada ? '🔒' : '🔓';
            tituloTienda.innerHTML = ((typeof tJuego === 'function') ? tJuego('🛒 TIENDA', '🛒 SHOP') : '🛒 TIENDA') + ` ${lockIcon}`;
        }
    }

    actualizarPorcentajesTienda();
}

function actualizarPorcentajesTienda() {
    let odds = (typeof getShopOdds === 'function') ? getShopOdds(nivelJugador) : (SHOP_ODDS[nivelJugador] || SHOP_ODDS[8]);
    const porcentajes = {
        1: Math.round(odds[1] * 100),
        2: Math.round(odds[2] * 100),
        3: Math.round(odds[3] * 100),
        4: Math.round(odds[4] * 100),
        5: Math.round(odds[5] * 100)
    };

    const chance1 = document.getElementById('tiendaChance1');
    const chance2 = document.getElementById('tiendaChance2');
    const chance3 = document.getElementById('tiendaChance3');
    const chance4 = document.getElementById('tiendaChance4');
    const chance5 = document.getElementById('tiendaChance5');

    if (chance1) chance1.textContent = porcentajes[1] + '%';
    if (chance2) chance2.textContent = porcentajes[2] + '%';
    if (chance3) chance3.textContent = porcentajes[3] + '%';
    if (chance4) chance4.textContent = porcentajes[4] + '%';
    if (chance5) chance5.textContent = porcentajes[5] + '%';
}

// ============================================================
// ===== CARTAS DE POKÉMON (CON SHINY MINIMALISTA) =====
// ============================================================

function crearCartaTienda(p, idx) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.dataset.index = idx;

    if (p && p !== null) {
        card.classList.add('cost-' + p.coste);
        if (p.shiny) card.classList.add('shiny-card');

        const esShiny = p.shiny === true;
        // 🖼️ Tienda: sprites ESTÁTICOS (.webp, los mismos que Colección),
        // no el GIF animado. Si algún Pokémon no tuviera WebP, se cae al
        // sprite normal (gif) sin dejar el hueco roto.
        const spriteUrl = (typeof getSpriteUrlWebp === 'function')
            ? getSpriteUrlWebp(p.spriteId, p.nombre, esShiny)
            : getSpriteUrl(p.spriteId, p.nombre, esShiny);
        const spriteUrlFallback = getSpriteUrl(p.spriteId, p.nombre, esShiny);
        const escalaSprite = typeof getSpriteScale === 'function' ? getSpriteScale(p.spriteId) : 1;
        const offsetXSprite = typeof getSpriteOffsetX === 'function' ? getSpriteOffsetX(p.spriteId) : '0px';

        let starsHtml = '';
        let traitsHtml = '';
        if (p.tipos && p.tipos.length > 0) {
            traitsHtml += p.tipos.map(t => `<span class="trait-icon">${getIconoTipo(t)}</span>`).join('');
        }
        if (p.clase) {
            traitsHtml += `<span class="trait-icon">${getIconoClase(p.clase)}</span>`;
        }

        // 🔥 FUSIÓN (por FAMILIA evolutiva): se simula qué pasaría al
        //    comprar esta copia 1★, encadenando fusiones (3 copias → +1★).
        //    - Si completa una fusión a 2★        → marco dorado + 2★.
        //    - Si encadena fusiones hasta 3★      → marco diamante + 3★.
        //    - Si no fusiona pero ya tienes alguna unidad de la familia
        //      (p. ej. un Charmeleon)             → marco plateado (misma animación).
        //    Antes solo contaba copias exactas de nivel 1 con el mismo nombre.
        const familiaCarta = (typeof getFamiliaEvolutiva === 'function')
            ? getFamiliaEvolutiva(p)
            : p.nombre;
        const copiasPorNivel = {};
        const _contarFamilia = (lista) => {
            if (!lista) return;
            for (let i = 0; i < lista.length; i++) {
                const u = lista[i];
                if (!u || !u.pokemon || u.esZacian) continue;
                const fam = (typeof getFamiliaEvolutiva === 'function')
                    ? getFamiliaEvolutiva(u.pokemon)
                    : u.pokemon.nombre;
                if (fam !== familiaCarta) continue;
                copiasPorNivel[u.nivel] = (copiasPorNivel[u.nivel] || 0) + 1;
            }
        };
        _contarFamilia(tablero);
        _contarFamilia(banquillo);

        const copiaPrevia = Object.keys(copiasPorNivel).some(nev => copiasPorNivel[nev] > 0);

        // Simulación de la cadena de fusiones al añadir la copia de la tienda (1★)
        const sim = Object.assign({}, copiasPorNivel);
        sim[1] = (sim[1] || 0) + 1;
        let nivelResultante = 1;
        let _nivel = 1;
        while (_nivel < 3 && (sim[_nivel] || 0) >= 3) {
            sim[_nivel] -= 3;
            sim[_nivel + 1] = (sim[_nivel + 1] || 0) + 1;
            nivelResultante = _nivel + 1;
            _nivel++;
        }

        const fusionReady = (nivelResultante >= 2);
        const fusionDiamante = (nivelResultante >= 3);

        if (fusionDiamante) {
            card.classList.add('fusion-diamond-ready');
        } else if (fusionReady) {
            card.classList.add('fusion-ready');
        } else if (copiaPrevia) {
            card.classList.add('fusion-pair-ready');
        }

        // ⭐ Las estrellas de la carta reflejan el resultado de la compra
        const estrellasCarta = fusionReady ? nivelResultante : 1;
        starsHtml = `<span class="unit-stars-right"><img class="estrellas-img" src="${getEstrellasUrl(estrellasCarta)}" alt="${estrellasCarta}★" draggable="false"></span>`;

        let copiasDisponibles = getCopiasDisponibles(p);
        let sinCopias = copiasDisponibles <= 0;
        if (sinCopias) {
            card.style.opacity = '0.5';
            card.style.cursor = 'not-allowed';
        }

        const monedaImg = `<img src="assets/icons/moneda.webp" alt="💰" style="width: 26px; height: 26px; object-fit: contain; filter: drop-shadow(0 0 4px rgba(251, 191, 36, 0.3)); flex-shrink: 0; display: inline-block; vertical-align: middle;">`;

        card.innerHTML = `
            <div class="shop-card-key" title="Atajo: ${idx + 1}">${idx + 1}</div>
            <div class="unit-traits-left">${traitsHtml}</div>
            ${starsHtml}
            <img decoding="async" class="unit-sprite ${esShiny ? 'shiny' : ''}" src="${spriteUrl}" alt="${p.nombre}${esShiny ? ' ✨' : ''}" style="--sprite-scale: ${escalaSprite}; --sprite-offset-x: ${offsetXSprite}" onerror="if(this.dataset.fb){this.onerror=null;this.style.display='none';}else{this.dataset.fb='1';this.src='${spriteUrlFallback}';}">
            <div class="unit-cost">
                ${monedaImg}
                <span class="cost-value">${p.coste}</span>
            </div>
            <div class="unit-name ${esShiny ? 'shiny-name' : ''}">${p.nombre}${sinCopias ? ' ❌' : ''}</div>
            ${sinCopias ? '<div style="font-size:0.5rem;color:#ef4444;margin-top:4px;position:relative;z-index:1;">Sin copias</div>' : ''}
        `;

        card.addEventListener('click', function(e) {
            e.stopPropagation();
            if (sinCopias) {
                addConsoleMessage(`❌ No quedan copias de ${p.nombre}!`, 'error');
                return;
            }
            comprarDesdeTiendaIndependiente(p, idx);
        });
    } else {
        // Slot comprado: se queda vacío en su sitio (el resto NO se mueve).
        // Oculto (no "VACÍO") para que se vea como un hueco limpio.
        card.className = 'shop-card shop-card-empty';
        card.innerHTML = '';
        card.style.visibility = 'hidden';
        card.style.pointerEvents = 'none';
        card.setAttribute('aria-hidden', 'true');
        card.style.cursor = 'default';
    }

    return card;
}

// ============================================================
// ===== BOTONES =====
// ============================================================

function actualizarBotonReroll() {
    const btn = document.getElementById('btnRefrescarTienda');
    if (!btn) return;

    const rerollBloqueado = (fase <= 1 && window.modoCreativo !== true) ||
        (fase === 2 && !tiendaRonda2Comprada) || modoTiendaObjetos;
    if (rerollBloqueado) {
        btn.disabled = true;
        btn.style.opacity = '0.4';
        btn.style.cursor = 'not-allowed';
        btn.style.filter = 'grayscale(1)';
    } else {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
        btn.style.filter = 'none';
    }
}

function actualizarBotonCandado() {
    const btn = document.getElementById('btnLockShopTienda');
    if (!btn) return;

    // 🔒 Disponible desde la ronda 2 (la primera con tienda).
    // 🧪 En creativo la tienda existe desde el principio.
    if (fase <= 1 && window.modoCreativo !== true) {
        btn.disabled = true;
        btn.style.opacity = '0.4';
        btn.style.cursor = 'not-allowed';
        btn.style.filter = 'grayscale(1)';
    } else {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
        btn.style.filter = 'none';
    }

    // 🆕 Actualizar el icono según el estado
    const icono = btn.querySelector('.lock-icon');
    if (icono) {
        if (tiendaBloqueada) {
            icono.textContent = '🔒';
            btn.classList.add('locked');
        } else {
            icono.textContent = '🔓';
            btn.classList.remove('locked');
        }
    }
}

// ============================================================
// ===== CAMBIAR OBJETOS (antes "reroll de objetos") =====
// ============================================================

function rerollObjetosGratis() {
    // 🆕 Cambiar objetos: SOLO en rondas PvP con tienda de objetos.
    //    En rondas PvE nunca hay cambio gratis.
    const esRondaPvEActual = (typeof esRondaPvE === 'function' && esRondaPvE(ronda));
    if (esRondaPvEActual) {
        addConsoleMessage(`❌ Cambiar objetos no está disponible en rondas PvE`, 'error');
        return;
    }

    const esRondaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(ronda));
    if (!esRondaObjetos) {
        addConsoleMessage(`❌ Cambiar objetos solo está disponible en rondas con tienda de objetos`, 'error');
        return;
    }

    if (rerollObjetosRonda3Usado) {
        addConsoleMessage(`❌ Ya cambiaste los objetos: solo hay un cambio por partida`, 'error');
        return;
    }

    if (!modoTiendaObjetos) {
        addConsoleMessage(`❌ No estás en la tienda de objetos`, 'error');
        return;
    }

    objetosEnTienda = generarObjetosTienda();
    window._rondaObjetosGenerada = ronda;
    rerollObjetosRonda3Usado = true;

    playButtonSound();
    addConsoleMessage(`🔄 ¡Objetos cambiados!`, 'shop-objetos');

    abrirTienda(true);
}

// ============================================================
// ===== COMPRAR OBJETO =====
// ============================================================

function comprarObjetoDesdeTienda(nombreObjeto) {
    // Durante el combate se permite comprar (para preparar la ronda siguiente).
    if (!combatiendo && !puedeInteractuar()) return;

    const objeto = OBJETOS[nombreObjeto];
    if (!objeto) return;

    if (objetoCompradoEstaRonda) {
        addConsoleMessage(`❌ Ya compraste un objeto en esta ronda`, 'error');
        return;
    }

    if (baulObjetos.length >= CONFIG.MAX_BAUL) {
        addConsoleMessage(`❌ Baúl de objetos lleno!`, 'error');
        return;
    }

        baulObjetos.push(nombreObjeto);
    const index = objetosEnTienda.indexOf(nombreObjeto);
    if (index !== -1) objetosEnTienda.splice(index, 1);
    objetoCompradoEstaRonda = true;

    addConsoleMessage(`📦 ${nombreObjeto} comprado! (GRATIS) → OBJETOS`, 'buy');
    playBuySound();
    actualizarBadgeBaul();

    if (typeof actualizarObjetosVerticales === 'function') {
        setTimeout(() => actualizarObjetosVerticales(), 100);
    }

        setTimeout(() => {
        const overlay = document.getElementById('tiendaOverlay');
        if (overlay) {
            overlay.classList.remove('visible');
            overlay.style.display = 'none';
        }
        tiendaAbierta = false;
        modoTiendaObjetos = false;
        document.body.style.overflow = '';
        document.body.classList.remove('modo-objetos');
        // Al cerrar desde la compra también hay que quitar esta clase, si no
        // la barra de acciones se queda con el fondo sólido de "tienda abierta".
        document.body.classList.remove('tienda-abierta');

        // 🆕 FIX: NO resetear objetoCompradoEstaRonda ni vaciar
        //    objetosEnTienda aquí. La ronda sigue en curso: si el
        //    jugador intenta reabrir la tienda, debe salir en modo
        //    Pokémon (o directamente no dejarle comprar más objetos).
        //    El reset del flag se hace al EMPEZAR la siguiente ronda,
        //    no al comprar.
        // objetoCompradoEstaRonda = false;   ← NO tocar
        // objetosEnTienda = [];              ← NO tocar
        // sonidoObjetosReproducido = false;  ← NO tocar

        addConsoleMessage(`🛒 ¡Objeto al baúl! Equípalo en un Pokémon.`, 'shop');
        renderizar();

        // 🎒 Tras comprar el objeto se abre AUTOMÁTICAMENTE el baúl para
        // poder equiparlo en el tablero. La tienda NO se vuelve a abrir
        // encima: baúl y tienda son excluyentes, así que si el baúl queda
        // abierto la tienda permanece cerrada (se abre a mano con 🛒/B).
        setTimeout(() => {
            if (typeof baulPanelAbierto !== 'undefined' && baulPanelAbierto &&
                typeof cerrarBaulPanel === 'function') {
                cerrarBaulPanel();
            }
            try {
                if (typeof window.abrirBaulAuto === 'function') window.abrirBaulAuto();
            } catch (e) { }
            const baulVisible = document.body.classList.contains('mob-baul-open') ||
                document.body.classList.contains('baul-flotante-open');
            if (!baulVisible && typeof abrirTienda === 'function') abrirTienda(false);
        }, 300);
    }, 400);
}

// ============================================================
// ===== COMPRAR POKÉMON =====
// ============================================================

async function comprarDesdeTiendaIndependiente(pokemon, idx) {
    // Durante el combate se permite comprar.
    if (!combatiendo && !puedeInteractuar()) return;

    // 🆕 FIX: Usamos el índice original que nos pasa la tienda.
    // Ya NO hacemos 'findIndex' ni 'splice', dejamos el null en el array.
    if (!tienda[idx] || tienda[idx].id !== pokemon.id) return;

    if (oro < pokemon.coste) {
        addConsoleMessage(`💰 Oro insuficiente! Necesitas ${pokemon.coste}💰`, 'error');
        return;
    }

    if (pokemonBloqueadoPor3Estrellas(pokemon)) {
        addConsoleMessage(`❌ ${pokemon.nombre} ya no está disponible`, 'error');
        return;
    }

    if (getCopiasDisponibles(pokemon) <= 0) {
        addConsoleMessage(`❌ No quedan copias de ${pokemon.nombre}!`, 'error');
        return;
    }

    const esShinyCompra = pokemon.shiny === true;

    // ⚔️ Durante el combate (o la celebración de fin de ronda) NO se fusiona:
    // la copia comprada se coloca en el BANCO y la fusión/evolución (con su
    // animación) se resuelve al empezar la siguiente ronda.
    const enCombate = (typeof combatiendo !== 'undefined' && combatiendo === true)
        || window._celebrandoFinRonda === true;

    // Contar copias nivel 1
    let copiasNivel1 = [];
    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] && tablero[i].pokemon.nombre === pokemon.nombre && !tablero[i].esZacian && tablero[i].nivel === 1) {
            copiasNivel1.push({ ubicacion: 'tablero', indice: i, unidad: tablero[i] });
        }
    }
    for (let i = 0; i < banquillo.length; i++) {
        if (banquillo[i] && banquillo[i].pokemon.nombre === pokemon.nombre && !banquillo[i].esZacian && banquillo[i].nivel === 1) {
            copiasNivel1.push({ ubicacion: 'banquillo', indice: i, unidad: banquillo[i] });
        }
    }

    let esFusion = !enCombate && (copiasNivel1.length >= 2);

    if (esFusion) {
        if (!consumirDelPool(pokemon.id)) return;

        let libreBanquillo = banquillo.findIndex(c => c === null);
        let ubicacionTemporal = null;

        if (libreBanquillo !== -1) {
            ubicacionTemporal = { tipo: 'banquillo', indice: libreBanquillo };
        } else {
            const maxTab = (typeof maxUnidadesTablero === 'function') ? maxUnidadesTablero() : 4;
            const ocupadasTab = tablero.filter(u => u !== null).length;

            if (ocupadasTab < maxTab) {
                const libreTab = tablero.findIndex(c => c === null);
                if (libreTab !== -1) {
                    ubicacionTemporal = { tipo: 'tablero', indice: libreTab };
                }
            } else {
                const forzado = tablero.findIndex(c => c === null);
                if (forzado !== -1) {
                    ubicacionTemporal = { tipo: 'tablero', indice: forzado, forzado: true };
                    addConsoleMessage(`⚠️ Tablero lleno, colocando ${pokemon.nombre} temporalmente para fusionar`, 'info');
                }
            }
        }

        if (!ubicacionTemporal) {
            devolverAlPool(pokemon.id);
            addConsoleMessage(`❌ No hay ninguna casilla libre para fusionar`, 'error');
            return;
        }

        let nuevaCopia = new Unidad(pokemon, 1, pokemon.id, pokemon.coste);

        if (esShinyCompra) {
            nuevaCopia.esShiny = true;
            nuevaCopia.pokemon.shiny = true;
            nuevaCopia.actualizarStats();
        }

        if (ubicacionTemporal.tipo === 'banquillo') banquillo[ubicacionTemporal.indice] = nuevaCopia;
        else tablero[ubicacionTemporal.indice] = nuevaCopia;

        oro -= pokemon.coste;
        if (idx >= 0 && idx < tienda.length) tienda[idx] = null; // hueco en su sitio
        if (typeof Pokedex !== 'undefined') Pokedex.registrarCompra(pokemon.nombre, esShinyCompra);

        if (esShinyCompra) addConsoleMessage(`✨ ¡${pokemon.nombre} SHINY comprado! ✨ (Fusión en curso)`, 'success');
        else addConsoleMessage(`🛒 ${pokemon.nombre} comprado! (${pokemon.coste}💰) - Fusión en curso`, 'buy');
        playBuySound();

        verificarTodasLasFusiones();
        if (typeof procesarUnidadesPendientes === 'function') procesarUnidadesPendientes();

        const siguenColocadas = (
            (ubicacionTemporal.tipo === 'banquillo' && banquillo[ubicacionTemporal.indice] === nuevaCopia) ||
            (ubicacionTemporal.tipo === 'tablero' && tablero[ubicacionTemporal.indice] === nuevaCopia)
        );

        if (siguenColocadas && ubicacionTemporal.forzado) {
            if (ubicacionTemporal.tipo === 'banquillo') banquillo[ubicacionTemporal.indice] = null;
            else tablero[ubicacionTemporal.indice] = null;

            devolverAlPool(pokemon.id);
            oro += pokemon.coste;

            addConsoleMessage(`⚠️ La fusión no se completó. ${pokemon.nombre} devuelto a la tienda.`, 'error');
            renderizar();
            if (tiendaAbierta) abrirTienda(false);
            return;
        }

        renderizar();
        // Repintar la tienda SIN el hueco del Pokémon comprado
        try { if (tiendaAbierta && typeof renderizarTiendaIndependiente === 'function') renderizarTiendaIndependiente(true); } catch (e) { }


        await new Promise(r => setTimeout(r, 80));
        if (typeof window._animacionEvolucionActiva !== 'undefined' && window._animacionEvolucionActiva) {
            try { await window._animacionEvolucionActiva; } catch (e) {}
        }

        const fusionEnTablero = copiasNivel1.some(c => c.ubicacion === 'tablero');
        if (fusionEnTablero) cerrarTienda();

        return;
    }

    // COMPRA NORMAL
    let espacioBanquillo = banquillo.some(u => u === null);
    // ⚔️ En combate solo se puede comprar al banco (nunca al tablero).
    let espacioTablero = !enCombate && tablero.filter(u => u !== null).length < maxUnidadesTablero();

    if (enCombate && !espacioBanquillo) {
        addConsoleMessage(`❌ No hay espacio en el banco!`, 'error');
        return;
    }

    if (!espacioBanquillo && !espacioTablero) {
        addConsoleMessage(`❌ No hay espacio!`, 'error');
        return;
    }

    if (!consumirDelPool(pokemon.id)) return;

    let nueva = new Unidad(pokemon, 1, pokemon.id, pokemon.coste);

    if (esShinyCompra) {
        nueva.esShiny = true;
        nueva.pokemon.shiny = true;
        nueva.actualizarStats();
    }

    let ubicado = false;

    if (espacioBanquillo) {
        let libre = banquillo.findIndex(x => x === null);
        if (libre !== -1) { banquillo[libre] = nueva; ubicado = true; }
    }
    if (!ubicado && espacioTablero) {
        let libre = tablero.findIndex(x => x === null);
        if (libre !== -1) { tablero[libre] = nueva; ubicado = true; }
    }

    if (ubicado) {
        oro -= pokemon.coste;
        if (idx >= 0 && idx < tienda.length) tienda[idx] = null; // hueco en su sitio
        if (typeof Pokedex !== 'undefined') Pokedex.registrarCompra(pokemon.nombre, esShinyCompra);

        if (pokemon.id) playPokemonCry(pokemon.id);
        else playBuySound();

        // ⚔️ En combate no se fusiona: la 3ª copia se queda en el banco hasta
        // la próxima ronda (allí se fusiona y salta la animación).
        if (!enCombate) verificarTodasLasFusiones();
        
        renderizar();
        // Repintar la tienda SIN el hueco del Pokémon comprado
        try { if (tiendaAbierta && typeof renderizarTiendaIndependiente === 'function') renderizarTiendaIndependiente(true); } catch (e) { }


        if (esShinyCompra) addConsoleMessage(`✨ ¡${pokemon.nombre} SHINY comprado! ✨`, 'success');
        else addConsoleMessage(`🛒 ${pokemon.nombre} comprado! (${pokemon.coste}💰)`, 'buy');

        if (fase === 2 && !tiendaRonda2Comprada) {
            tiendaRonda2Comprada = true;
            addConsoleMessage(`✅ ¡Pokémon comprado! Tienda cerrada`, 'success');
            // Cerrar la tienda y dejar lista una tienda NUEVA de 4 Pokémon:
            // al volver a pulsar el botón se abre con 4 diferentes.
            // 🔒 Si el jugador ha bloqueado la tienda, se respeta el bloqueo:
            // se conservan las cartas que quedan para la ronda siguiente.
            try {
                if (!tiendaBloqueada) {
                    tienda = [];
                    for (let i = 0; i < 4; i++) tienda.push(getRandomPokemonPorNivel());
                }
                _shinyYaSonadoEstaTienda = false;
                tiendaActualizada = false;
            } catch (e) { }
            try { cerrarTienda(); } catch (e) { }
        }
    } else {
        devolverAlPool(pokemon.id);
        addConsoleMessage(`❌ No hay espacio!`, 'error');
    }
}

// ============================================================
// ===== AUTO-COMPRA DE LA PRIMERA TIENDA =====
// ------------------------------------------------------------
// En la primera tienda de Pokémon (ronda 2) es obligatorio comprar
// al menos uno antes de combatir. Si el jugador no compra, al ir a
// combatir (o al acabarse la cuenta atrás) se compra uno al azar de
// los 3 ofrecidos, para que la ronda nunca se quede bloqueada.
// ============================================================
async function _autoComprarPokemonRonda2SiToca() {
    try {
        // También en online: si no compró en la primera tienda, se compra
        // uno al azar igual que en PC/partida rápida.
        if (window.modoCreativo) return false;
        if (window.modoTutorial) return false;
        if (typeof fase === 'undefined' || fase !== 2) return false;
        if (typeof tiendaRonda2Comprada === 'undefined' || tiendaRonda2Comprada) return false;
        if (typeof tienda === 'undefined' || !Array.isArray(tienda) || !tienda.length) return false;

        // Solo entre las cartas que el jugador pueda pagar.
        const opciones = tienda
            .map((p, idx) => ({ p, idx }))
            .filter(x => x.p && (typeof oro === 'undefined' || oro >= x.p.coste));
        if (!opciones.length) return false;

        const elegido = opciones[Math.floor(Math.random() * opciones.length)];
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(`🛒 No compraste ningún Pokémon: se compra ${elegido.p.nombre} al azar (${elegido.p.coste}💰)`, 'buy');
        }

        if (typeof comprarDesdeTiendaIndependiente === 'function') {
            await comprarDesdeTiendaIndependiente(elegido.p, elegido.idx);
        }

        // Si la compra se completó (la carta deja su hueco a null), la
        // primera compra de la ronda queda hecha. Cubre también el caso
        // de que la compra provoque una fusión (ese flujo no marca el flag).
        if (tienda[elegido.idx] === null) tiendaRonda2Comprada = true;
        return tiendaRonda2Comprada === true;
    } catch (e) {
        return false;
    }
}
window._autoComprarPokemonRonda2SiToca = _autoComprarPokemonRonda2SiToca;

// ============================================================
// ===== REFRESCAR TIENDA =====
// ============================================================

function refrescarTiendaIndependiente() {
    // Durante el combate se permite cambiar la tienda.
    if (!combatiendo && !puedeInteractuar()) return;
    if (modoTiendaObjetos) {
        addConsoleMessage(`❌ Primero compra un objeto`, 'error');
        return;
    }
    if (fase <= 1 && window.modoCreativo !== true) {
        addConsoleMessage(`🔒 Reroll disponible desde la ronda 2`, 'info');
        return;
    }
    // En ronda 2 el reroll se abre al hacer la primera compra (tienda de 4)
    if (fase === 2 && !tiendaRonda2Comprada) {
        addConsoleMessage(`🔒 Compra primero tu Pokémon para poder cambiar la tienda`, 'info');
        return;
    }
    if (tiendaBloqueada) {
        addConsoleMessage(`🔒 Tienda bloqueada`, 'info');
        return;
    }

    if (oro >= 2) {
        oro -= 2;
        generarTienda();
        tiendaActualizada = true;
        _shinyYaSonadoEstaTienda = false;
        playButtonSound();
        addConsoleMessage(`🔄 Tienda actualizada! -2💰`, 'shop');
        abrirTienda(false);
        renderizar();
    } else {
        addConsoleMessage(`💰 Oro insuficiente!`, 'error');
    }
}

function cerrarTiendaYCombatir() {
    if (modoTiendaObjetos && !objetoCompradoEstaRonda) {
        addConsoleMessage(`📦 Primero compra un objeto`, 'error');
        return;
    }
    cerrarTienda();
    setTimeout(() => {
        if (typeof combatir === 'function') combatir();
    }, 300);
}

// ============================================================
// ===== POST-RONDA =====
// ============================================================

function mostrarTiendaPostRonda() {
    if (combatiendo) return;

    const overlay = document.getElementById('combatOverlay');
    if (overlay && overlay.classList.contains('active')) {
        setTimeout(mostrarTiendaPostRonda, 500);
        return;
    }

    // 🧬 Fusiones pendientes de compras hechas DURANTE el combate: se
    // resuelven ahora, al empezar la siguiente ronda, con su animación de
    // evolución. El resultado queda en la casilla del tablero donde estaba
    // la copia ya colocada. Si la tienda seguía abierta, se cierra para
    // poder ver la evolución y se vuelve a abrir al terminar la animación.
    let _animFusionPendiente = null;
    try {
        if (typeof verificarTodasLasFusiones === 'function') {
            const _huboFusion = verificarTodasLasFusiones();
            if (_huboFusion && window._animacionEvolucionActiva) {
                _animFusionPendiente = window._animacionEvolucionActiva;
            }
        }
    } catch (e) { }

    if (tiendaAbierta) {
        // 🆕 FIX: si la tienda que quedó abierta NO es la que toca en esta
        // ronda (p. ej. sigue abierta la tienda de Pokémon de la ronda
        // anterior y ahora toca la de OBJETOS), se cierra para reabrirla
        // en el modo correcto. Antes se salía aquí y la tienda de objetos
        // no aparecía nunca si el jugador había dejado la tienda abierta.
        try {
            const _tocaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(ronda));
            if (!(_tocaObjetos && !objetoCompradoEstaRonda && !modoTiendaObjetos)) return;
            if (typeof cerrarTienda === 'function') cerrarTienda();
        } catch (e) { return; }
    }
    if (fase <= 1) return;

    // 🆕 FIX: en rondas PvE la tienda también debe regenerarse y abrirse igual
    // que en PvP. Antes se salía aquí si el monstruo PvE seguía vivo, lo que
    // dejaba la tienda con la última tienda de la ronda anterior (sin actualizar).
    console.log("🛒 mostrarTiendaPostRonda()");

    if (!tiendaBloqueada) {
        generarTienda();
        tiendaActualizada = false;
        _shinyYaSonadoEstaTienda = false;
        addConsoleMessage('🔄 Tienda regenerada (nueva ronda)', 'shop');
    } else if (!tienda || tienda.length === 0 || (typeof _tiendaTieneCartas === 'function' && !_tiendaTieneCartas())) {
        // 🔒 Bloqueada pero sin ninguna carta (se compraron todas): se
        // rellena con una tienda nueva para no quedarse la ronda vacía.
        tienda = [];
        let numPokemon = (fase === 2 && !tiendaRonda2Comprada) ? 3 : 4;
        for (let i = 0; i < numPokemon; i++) {
            tienda.push(getRandomPokemonPorNivel());
        }
        _shinyYaSonadoEstaTienda = false;
    }

        const esRondaObjetos = debeAparecerTiendaObjetos(ronda);
    const yaCompro = objetoCompradoEstaRonda;

    // 🆕 FIX: si la tienda de objetos es de una ronda anterior o le faltan
    // objetos, se regeneran 3 nuevos (nunca reutilizar los sobrantes).
    asegurarTiendaObjetosDeRonda();

    const hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;
    const mostrarObjetos = esRondaObjetos && hayObjetos && !yaCompro;

    const _abrirTiendaDeLaRonda = function () {
        if (combatiendo) return;
        if (tiendaAbierta) return;
        abrirTienda(mostrarObjetos);
    };
    if (_animFusionPendiente && typeof _animFusionPendiente.then === 'function') {
        // Esperar a que termine la animación de evolución antes de abrir la tienda.
        _animFusionPendiente.then(function () { setTimeout(_abrirTiendaDeLaRonda, 250); },
            function () { setTimeout(_abrirTiendaDeLaRonda, 250); });
    } else {
        setTimeout(_abrirTiendaDeLaRonda, 0); // 🆕 1 segundo antes → 0ms (instantáneo)
    }
}

// ============================================================
// ===== BAÚL =====
// ============================================================

function abrirBaulPanel() {
    const panel = document.getElementById('baulPanel');
    if (!panel || baulObjetos.length === 0 || combatiendo) return;
    if (tiendaAbierta) cerrarTienda();

    baulPanelAbierto = true;
    panel.style.display = 'block';
    renderizarBaulPanel();
    document.body.style.overflow = 'hidden';
    playButtonSound();
}

function cerrarBaulPanel() {
    const panel = document.getElementById('baulPanel');
    if (!panel) return;
    baulPanelAbierto = false;
    panel.style.display = 'none';
    document.body.style.overflow = '';
    objetoSeleccionado = null;
}

function toggleBaulPanel() {
    if (baulPanelAbierto) cerrarBaulPanel();
    else abrirBaulPanel();
}

function renderizarBaulPanel() {
    const grid = document.getElementById('baulPanelGrid');
    const contador = document.getElementById('baulPanelContador');
    if (!grid) return;

    if (contador) contador.textContent = `${baulObjetos.length}/${CONFIG.MAX_BAUL || 4}`;

    grid.innerHTML = '';

    for (let i = 0; i < (CONFIG.MAX_BAUL || 4); i++) {
        const item = document.createElement('div');
        item.className = 'baul-panel-item';
        item.dataset.index = i;

        if (i < baulObjetos.length) {
            const nombre = baulObjetos[i];
            const objeto = OBJETOS[nombre];

            if (objeto) {
                item.classList.add('has-objeto');

                let iconoHtml = '';
                if (objeto.emoji && objeto.emoji.includes('.webp')) {
                    iconoHtml = `<img src="${objeto.emoji}" class="objeto-icon-grande" alt="${nombre}">`;
                } else {
                    iconoHtml = `<span style="font-size:2rem;">${objeto.emoji || '📦'}</span>`;
                }

                item.innerHTML = `
                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;">
                        ${iconoHtml}
                        <span class="objeto-nombre-item">${nombre}</span>
                    </div>
                `;

                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!puedeInteractuar() || combatiendo) return;
                    objetoSeleccionado = { index: i, nombre: nombre };
                    renderizarBaulPanel();
                });
            }
        } else {
            item.classList.add('vacio');
            item.innerHTML = `<span style="font-size:1.2rem;opacity:0.2;">▢</span>`;
        }

        grid.appendChild(item);
    }
}

function actualizarBadgeBaul() {
    const btn = document.getElementById('btnBaulFlotante');
    if (!btn) return;

    const contadorTienda = document.getElementById('baulCantidadTienda');
    if (contadorTienda) contadorTienda.textContent = baulObjetos.length;

    const badge = btn.querySelector('.badge-baul');
    if (baulObjetos.length > 0) {
        btn.style.display = 'flex';
        if (badge) { badge.textContent = baulObjetos.length; badge.style.display = 'flex'; }
    } else {
        btn.style.display = 'none';
        if (badge) badge.style.display = 'none';
        if (baulPanelAbierto) cerrarBaulPanel();
    }
}

// ============================================================
// ===== VISIBILIDAD BOTONES =====
// ============================================================

function actualizarVisibilidadBotonTienda() {
    _actualizarVisibilidadBotonTienda();
    actualizarBotonTiendaObjetos();
}

// ============================================================
// 📦 BOTÓN DE LA TIENDA DE OBJETOS
// ------------------------------------------------------------
// En las rondas con tienda de objetos el botón de TIENDA se
// convierte en [cofre] OBJETOS: al pulsarlo abre la tienda de
// objetos. Con la tienda abierta, el MISMO botón (mismo tamaño
// y posición) pasa a [⌄⌄] CERRAR para plegarla. El cambio de
// icono/etiqueta lo hace el CSS (clase btn-modo-objetos +
// body.tienda-abierta); aquí solo se activa el modo y el título.
// ============================================================
function actualizarBotonTiendaObjetos() {
    const btn = document.getElementById('btnAbrirTiendaAccion');
    if (!btn) return;
    if (!btn.dataset.titleBase) btn.dataset.titleBase = btn.title || 'Abrir/cerrar tienda (B)';

    const enEspia = document.body.classList.contains('modo-espia');
    let esRondaObjetos = false;
    try {
        esRondaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(ronda)) &&
            !(typeof objetoCompradoEstaRonda !== 'undefined' && objetoCompradoEstaRonda);
    } catch (e) { }

    // La ronda 1 no tiene tienda (salvo en modo creativo).
    const tiendaDisponible = (fase > 1) || window.modoCreativo === true;
    const modoObjetos = esRondaObjetos && tiendaDisponible && !enEspia;

    btn.classList.toggle('btn-modo-objetos', modoObjetos);

    if (modoObjetos) {
        const abierta = document.body.classList.contains('tienda-abierta') ||
            (typeof tiendaAbierta !== 'undefined' && tiendaAbierta);
        const es = abierta ? 'Cerrar tienda de objetos' : 'Abrir tienda de objetos';
        const en = abierta ? 'Close item shop' : 'Open item shop';
        const txt = (typeof tJuego === 'function') ? tJuego(es, en) : es;
        btn.title = txt;
        btn.setAttribute('aria-label', txt);
    } else if (!enEspia) {
        btn.title = btn.dataset.titleBase || 'Abrir/cerrar tienda (B)';
        btn.removeAttribute('aria-label');
    }
}

function _actualizarVisibilidadBotonTienda() {
    const btnAbrirAccion = document.getElementById('btnAbrirTiendaAccion');
    const btnAdelantar = document.getElementById('btnAdelantarNivel');

    // 🆙 El botón de nivel + XP mantiene su nivel y anillo visibles: el
    // "bloqueado" se marca con clase (atenúa solo el +4 EXP).
    const marcarExp = (bloqueado) => {
        if (!btnAdelantar) return;
        // 🧪 En creativo el botón siempre está disponible: sube 1 nivel por click
        if (window.modoCreativo === true) bloqueado = false;
        btnAdelantar.disabled = bloqueado;
        btnAdelantar.style.opacity = '';
        btnAdelantar.classList.toggle('exp-bloqueado', bloqueado);
    };

    // ✍️ Título del botón de tienda (en espía pasa a ser "MI EQUIPO")
    if (btnAbrirAccion && !btnAbrirAccion.dataset.titleBase) {
        btnAbrirAccion.dataset.titleBase = btnAbrirAccion.title || 'Abrir/cerrar tienda (B)';
    }

    // 👀 MODO ESPÍA: el botón de la tienda es ahora "MI EQUIPO" (volver a
    //    tu equipo). Tiene que verse y poder pulsarse aunque sea ronda 1.
    if (document.body.classList.contains('modo-espia')) {
        document.body.classList.remove('ronda-sin-tienda');
        if (btnAbrirAccion) {
            btnAbrirAccion.disabled = false;
            btnAbrirAccion.style.opacity = '1';
            btnAbrirAccion.setAttribute('aria-hidden', 'false');
            btnAbrirAccion.title = 'Volver a mi equipo (Esc)';
        }
        // El botón de COMPRAR XP no se ve mientras se espía (lo oculta el CSS)
        marcarExp(true);
        return;
    }
    if (btnAbrirAccion && btnAbrirAccion.dataset.titleBase) {
        btnAbrirAccion.title = btnAbrirAccion.dataset.titleBase;
    }

    // 🚫 RONDA 1: todavía no hay tienda ni +4 EXP, así que sus botones
    //    no deben verse hasta la ronda 2. Se ocultan con la clase del body
    //    (siguen ocupando su hueco para no mover el banco ni el tablero).
    //    En creativo y en el tutorial se mantienen visibles porque se usan
    //    como banco de pruebas y como guía paso a paso.
    const enArranque = (fase <= 1) && window.modoCreativo !== true && window.modoTutorial !== true;
    document.body.classList.toggle('ronda-sin-tienda', enArranque);
    if (btnAbrirAccion) btnAbrirAccion.setAttribute('aria-hidden', enArranque ? 'true' : 'false');
    if (btnAdelantar) btnAdelantar.setAttribute('aria-hidden', enArranque ? 'true' : 'false');

    if (fase <= 1) {
        // 🧪 Creativo: la tienda se puede abrir y usar aunque sea la ronda 1.
        const creativo = window.modoCreativo === true;
        if (btnAbrirAccion) {
            btnAbrirAccion.disabled = !creativo;
            btnAbrirAccion.style.opacity = creativo ? '1' : '0.4';
        }
        marcarExp(true);
        return;
    }

    if (fase === 2) {
        // En ronda 2 la tienda sigue disponible despues de la primera compra
        if (btnAbrirAccion) { btnAbrirAccion.disabled = false; btnAbrirAccion.style.opacity = '1'; }
        // 🆕 Desde la ronda 2 ya se puede comprar +4 EXP.
        marcarExp(false);
        return;
    }

    if (btnAbrirAccion) { btnAbrirAccion.disabled = false; btnAbrirAccion.style.opacity = '1'; }
    marcarExp(false);
}

// ============================================================
// ===== INICIALIZAR =====
// ============================================================

function initTiendaIndependiente() {
    console.log('🛒 Inicializando tienda independiente...');

    tiendaBloqueada = false;
    try { localStorage.setItem('tiendaBloqueada', JSON.stringify(false)); } catch (e) {}

    const btnAbrir = document.getElementById('btnAbrirTienda');
    if (btnAbrir) {
        btnAbrir.addEventListener('click', (e) => {
            e.stopPropagation();
            // permitido tambien durante el combate
            toggleTienda();
        });
    }

    const btnCerrar = document.getElementById('btnCerrarTienda');
    if (btnCerrar) {
        btnCerrar.addEventListener('click', (e) => {
            e.stopPropagation();
            cerrarTienda();
        });
    }

    const overlay = document.getElementById('tiendaOverlay');
    if (overlay) {
        overlay.addEventListener('click', function(e) {
            if (e.target === this) {
                cerrarTienda();
            }
        });
    }

    // ============================================================
    // 🆕 FIX CANDADO: clonar el botón para eliminar listeners viejos
    //    y asignar uno limpio con logs de diagnóstico.
    // ============================================================
    const btnLockTienda = document.getElementById('btnLockShopTienda');
    if (btnLockTienda) {
        const nuevoLock = btnLockTienda.cloneNode(true);
        btnLockTienda.parentNode.replaceChild(nuevoLock, btnLockTienda);

        nuevoLock.addEventListener('click', function (e) {
            e.stopPropagation();
            e.preventDefault();

            console.log(`🔒 Click en candado. fase=${fase}, tiendaBloqueada=${tiendaBloqueada}`);

            if (fase <= 1) {
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`🔒 No hay tienda que bloquear en la ronda 1`, 'info');
                }
                return;
            }

            if (typeof toggleLockTienda === 'function') {
                toggleLockTienda();
                actualizarBotonCandado();
            } else {
                console.error('❌ toggleLockTienda no está definida. ¿tienda.js cargó bien?');
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`❌ Error: no se pudo bloquear la tienda`, 'error');
                }
            }
        });
    }

    // 🆕 Reroll de objetos: cablear el botón fijo (junto al avatar).
    const btnRerollObjeto = document.getElementById('btnRerollObjetos');
    if (btnRerollObjeto) {
        const nuevoReroll = btnRerollObjeto.cloneNode(true);
        btnRerollObjeto.parentNode.replaceChild(nuevoReroll, btnRerollObjeto);
        nuevoReroll.addEventListener('click', function (e) {
            e.stopPropagation();
            e.preventDefault();
            if (typeof rerollObjetosGratis === 'function') rerollObjetosGratis();
        });
    }

    document.addEventListener('click', (e) => {
        if (tiendaAbierta) {
            const overlay = document.getElementById('tiendaOverlay');
            const modal = overlay ? overlay.querySelector('.tienda-modal') : null;

            if (e.target.closest('#btnCombatirFijo')) {
                cerrarTienda();
                return;
            }
            if (e.target.closest('#btnAdelantarNivel') || e.target.closest('.action-bar')) return;

            const clickEnTienda = modal && modal.contains(e.target);
            const clickEnBotonTienda = e.target.closest('#btnAbrirTienda') ||
                                       e.target.closest('#btnAbrirTiendaAccion') ||
                                       e.target.closest('.btn-tienda');

            if (!clickEnTienda && !clickEnBotonTienda) {
                cerrarTienda();
            }
        }
    });

    const btnReroll = document.getElementById('btnRefrescarTienda');
    if (btnReroll) {
        const nuevoBoton = btnReroll.cloneNode(true);
        btnReroll.parentNode.replaceChild(nuevoBoton, btnReroll);

        nuevoBoton.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            refrescarTiendaIndependiente();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && tiendaAbierta) {
            cerrarTienda();
            e.preventDefault();
        }
        if (e.key === 'Escape' && baulPanelAbierto) {
            cerrarBaulPanel();
            e.preventDefault();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;

        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        if (typeof ajustesAbiertos !== 'undefined' && ajustesAbiertos) return;
        if (typeof baulPanelAbierto !== 'undefined' && baulPanelAbierto) return;

        // Solo dentro de la partida (no en el menú)
        const juego = document.getElementById('juegoContainer');
        if (!juego || juego.style.display === 'none') return;

        const key = (e.key || '').toLowerCase();

        // 1-4: comprar la carta de Pokémon de esa posición
        if (/^[1-9]$/.test(key)) {
            if (!tiendaAbierta || modoTiendaObjetos) return;
            const idx = parseInt(key, 10) - 1;
            const p = (typeof tienda !== 'undefined') ? tienda[idx] : null;
            if (!p) return;
            if (typeof comprarDesdeTiendaIndependiente === 'function') {
                comprarDesdeTiendaIndependiente(p, idx);
                e.preventDefault();
            }
            return;
        }

        // +4 XP (tecla configurable en Ajustes > Controles)
        if (key === 'e' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'xp'))) {
            if (typeof adelantarNivel === 'function') {
                adelantarNivel();
                e.preventDefault();
            }
            return;
        }

        // Tienda (tecla configurable; T sigue funcionando)
        if (key === 'b' || key === 't' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'tienda'))) {
            if (!combatiendo) {
                toggleTienda();
                e.preventDefault();
            }
            return;
        }

        // Reroll (tecla configurable)
        if (key === 'r' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'reroll'))) {
            if (!tiendaAbierta) return;
            refrescarTiendaIndependiente();
            e.preventDefault();
            return;
        }

        // Panel de datos (tecla configurable)
        if (key === 'd' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'datos'))) {
            if (tiendaAbierta) return;
            if (typeof cartaAbierta !== 'undefined' && cartaAbierta) return;
            if (typeof window.togglePanelDatosCombate === 'function') {
                window.togglePanelDatosCombate();
                e.preventDefault();
            }
            return;
        }

        // C combate; si la tienda está abierta, la cierra y combate
        if (key === 'c' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'combatir'))) {
        // ?? El combate es automatico: la tecla C solo vale en creativo / historia.
        if (window.modoCreativo !== true && window.modoHistoria !== true) return;
            if (combatiendo) return;
            if (window.modoDosJugadores) return; // en 2P se usa PASAR TURNO
            if (tiendaAbierta) {
                if (typeof cerrarTiendaYCombatir === 'function') cerrarTiendaYCombatir();
                e.preventDefault();
                return;
            }
            if (typeof cartaAbierta !== 'undefined' && cartaAbierta) return;
            if (typeof panelDatosCombateAbierto !== 'undefined' && panelDatosCombateAbierto) return;
            if (typeof combatir === 'function') combatir();
            e.preventDefault();
        }
    });

    window.addEventListener('resize', () => {
        if (tiendaAbierta) posicionarTienda();
    });

    setTimeout(() => {
        if (!tienda || tienda.length === 0) generarTienda();
    }, 300);

    console.log('✅ Tienda v7.2 inicializada - FIX candado + FIX fusión sin hueco');
}

// Alias para compatibilidad
function renderizarTiendaIndependiente(forzarRender = false) {
    if (!tiendaAbierta && !forzarRender) return;
    abrirTienda(modoTiendaObjetos);
}
