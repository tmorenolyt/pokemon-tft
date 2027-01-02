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
//     animarShinyTienda() en paralelo con la tienda ya visible.
//   - El sonido shiny lo reproduce animarShinyTienda().
// ============================================================

let tiendaAbierta = false;
let tiendaActualizada = false;
let modoTiendaObjetos = false;
let baulPanelAbierto = false;
let tiendaRonda2Comprada = false;
let rondaUltimoCambioObjetos = null;

// 🔊 SHINY: recordar las ofertas concretas, incluso al cambiar de ronda
// con la tienda bloqueada o al repintar la tienda. Las nuevas copias son
// objetos distintos (generarTienda), sin depender de un flag global.
const _shinyOfertasAnunciadas = new WeakSet();

function _obtenerShinyNuevoTienda(usarModoObjetos) {
    if (combatiendo || usarModoObjetos || !Array.isArray(tienda)) return null;
    const nuevas = tienda.filter(p => p && p.shiny === true && !_shinyOfertasAnunciadas.has(p));
    if (!nuevas.length) return null;
    // Un anuncio por lote, aunque haya varios shiny a la vez. Todos conservan
    // el indicador visual; las compras y el bloqueo no se modifican.
    nuevas.forEach(p => _shinyOfertasAnunciadas.add(p));
    return nuevas[0];
}

// 🎞️ Tienda: aparición escalonada al renovar (≈40 ms entre cartas)
let _tiendaStaggerPendiente = false;

// ⏱️ Timer de la animación de cierre (≈180 ms) para ocultar el overlay
let _tiendaCierreTimer = null;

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

// 🎁 Ronda a la que pertenecen los objetos que se están ofreciendo.
// En la recompensa PvE (rondas 6, 12, 18...) la tienda de objetos es la de
// la ronda siguiente (7, 13, 19), que es ronda de objetos: los objetos se
// generan una sola vez y se conservan al cambiar de ronda.
function _rondaObjetosEfectiva() {
    try {
        if (window._recompensaPvE === true && Number(ronda) >= 2) return Number(ronda) + 1;
        return Number(ronda);
    } catch (e) { return ronda; }
}

// ============================================================
// ===== ABRIR TIENDA =====
// ============================================================

async function abrirTienda(mostrarObjetos = false) {
    if (window._modoOnline && window._modoSpectador) return;
    const overlay = document.getElementById('tiendaOverlay');
    if (!overlay) {
        console.error('❌ No se encontró #tiendaOverlay');
        return;
    }
    // Se permite abrir la tienda durante el combate (comprar y preparar la
    // ronda siguiente mientras se pelea).

    // 🧪 En modo creativo la tienda está disponible desde el principio.
    // 🎁 Tras vencer al monstruo de la ronda 1 se abre la tienda de recompensa.
    if (fase <= 1 && window.modoCreativo !== true && window._recompensaPvERonda1 !== true) {
        addConsoleMessage('🛒 No hay tienda disponible en ronda 1', 'info');
        return;
    }

    // Si había un cierre animado pendiente, se cancela y se reabre al instante.
    if (_tiendaCierreTimer) {
        clearTimeout(_tiendaCierreTimer);
        _tiendaCierreTimer = null;
    }
    overlay.classList.remove('tienda-cerrando');
    // Al repintar la tienda se limpia cualquier resaltado de hover anterior.
    if (typeof window.limpiarResaltadoCopiasTienda === 'function') window.limpiarResaltadoCopiasTienda();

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
        }
    } else if (!Array.isArray(tienda)) {
        // 🔒 Bloqueada: se conserva EXACTAMENTE la tienda actual (también
        // sus huecos vacíos). Nunca se renueva sola.
        tienda = [];
    }

    // 🦊 Exclusividad Eevee: si el equipo ya tiene Jolteon/Vaporeon/Flareon,
    // ninguna carta de Eevee debe seguir visible en la tienda.
    if (typeof purgarEeveeDeTiendaJugador === 'function') purgarEeveeDeTiendaJugador();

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
        window._rondaObjetosGenerada = _rondaObjetosEfectiva();
        hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;
    }

    // 🆕 Si se abre la tienda de OBJETOS (p. ej. al vencer al monstruo en
    //    PvE) y no se ha comprado nada aún, siempre deben verse los 3
    //    objetos: antes podía quedarse con 2 si la lista venía recortada.
    if (mostrarObjetos && !yaCompro && (!Array.isArray(objetosEnTienda) || objetosEnTienda.length < 3)) {
        objetosEnTienda = generarObjetosTienda();
        window._rondaObjetosGenerada = _rondaObjetosEfectiva();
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
    // Mostrar overlay SOLO si el grid existe
    // ============================================================
    tiendaAbierta = true;
    overlay.style.display = 'flex';
    overlay.classList.add('visible');
    // La tienda es una capa fija: no cambiar el viewport ni el tablero.
    document.body.classList.add('tienda-abierta');

    if (usarModoObjetos) {
        document.body.classList.add('modo-objetos');
    } else {
        document.body.classList.remove('modo-objetos');
    }
    // 📦 Botón en modo objetos: con la tienda abierta pasa a ⌄⌄ CERRAR.
    if (typeof actualizarBotonTiendaObjetos === 'function') actualizarBotonTiendaObjetos();
    // 🟡 Botón TIENDA: con la tienda abierta muestra CHEVRÓN abajo + CERRAR.
    if (typeof actualizarEstadoBotonTienda === 'function') actualizarEstadoBotonTienda();

    posicionarTienda();
    actualizarInfoTienda();

    // ============================================================
    // PINTAR DIRECTAMENTE
    // ============================================================
    // 🔄 Renovación con cruce suave (150 ms): se clona la carta antigua en su
    //    sitio para desvanecerla mientras las nuevas aparecen. Solo visual:
    //    la tienda ya está actualizada (no retrasa la lógica).
    const _cartasSalientes = [];
    if (!usarModoObjetos && _tiendaStaggerPendiente) {
        const _gr = grid.getBoundingClientRect();
        if (_gr.width > 0) {
            grid.querySelectorAll('.shop-card:not(.shop-card-empty):not(.shop-card-vuelo):not(.shop-card-saliendo)').forEach(function (c) {
                const rr = c.getBoundingClientRect();
                if (!(rr.width > 0 && rr.height > 0)) return;
                const cl = c.cloneNode(true);
                cl.classList.add('shop-card-saliendo');
                cl.classList.remove('shop-card-entrada');
                cl.removeAttribute('data-index');
                cl.setAttribute('aria-hidden', 'true');
                // !important: las reglas de la carta fijan width/height con
                // !important (100% / auto). Sin prioridad, el clon saliente
                // colapsaba a una tira del ancho de la rejilla (la «línea»
                // que aparecía encima de las cartas al pulsar CAMBIAR).
                cl.style.setProperty('left', (rr.left - _gr.left) + 'px', 'important');
                cl.style.setProperty('top', (rr.top - _gr.top) + 'px', 'important');
                cl.style.setProperty('width', rr.width + 'px', 'important');
                cl.style.setProperty('height', rr.height + 'px', 'important');
                _cartasSalientes.push(cl);
            });
        }
    }

    // Limpiar el grid conservando los fundidos en curso (compra / renovación)
    Array.from(grid.children).forEach(function (ch) {
        if (!ch.classList) { ch.remove(); return; }
        const conservar = ch.classList.contains('shop-card-vuelo') ||
            (_tiendaStaggerPendiente && ch.classList.contains('shop-card-saliendo'));
        if (!conservar) ch.remove();
    });
    _cartasSalientes.forEach(function (cl) {
        grid.appendChild(cl);
        setTimeout(function () { try { cl.remove(); } catch (e) { } }, 200);
    });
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

        // Banner: título centrado + subtítulo + nota de la ronda de objetos
        const banner = document.createElement('div');
        banner.className = 'objeto-banner';
        const _notaObjeto = (typeof tJuego === 'function')
            ? tJuego('(Solo puedes comprar 1 objeto por ronda)', '(You can only buy 1 item per round)')
            : '(Solo puedes comprar 1 objeto por ronda)';
        const _tituloObj = (typeof tJuego === 'function') ? tJuego('Elige un objeto', 'Choose an item') : 'Elige un objeto';
        const _subObj = (typeof tJuego === 'function') ? tJuego('Selecciona una recompensa gratuita', 'Pick a free reward') : 'Selecciona una recompensa gratuita';
        banner.innerHTML = `
            <div class="objeto-banner-title">${_tituloObj}</div>
            <div class="objeto-banner-sub">${_subObj}</div>
            <div class="objeto-banner-note">${_notaObjeto}</div>
        `;
        grid.appendChild(banner);

        // ============================================================
        // REROLL GRATIS DE OBJETOS — botón FIJO junto al avatar en la barra de
        // acciones (visible solo en modo objetos). Aquí solo actualizamos su
        // estado (activo / ya usado). El contador va en su propia cápsula.
        // ============================================================
        actualizarBotonCambioObjetos();

        objetosEnTienda.forEach((nombre) => {
            const obj = OBJETOS[nombre];
            if (!obj) return;

            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'objeto-card';
            card.dataset.objeto = nombre;

            let iconoHtml = '';
            if (obj.emoji && obj.emoji.includes('.webp')) {
                iconoHtml = `<img src="${obj.emoji}" class="objeto-icon" alt="${nombre}" draggable="false">`;
            } else {
                iconoHtml = `<span class="objeto-emoji">${obj.emoji || '📦'}</span>`;
            }

            card.innerHTML = `
                <div class="objeto-icon-wrap">${iconoHtml}</div>
                <div class="objeto-nombre">${nombre}</div>
                <div class="objeto-desc">${obj.descripcion || ''}</div>
                ${obj.requerido ? `<div class="objeto-requerido">Requiere: ${obj.requerido}</div>` : ''}
                <div class="objeto-gratis">GRATIS</div>
            `;

            card.addEventListener('click', (e) => {
                e.stopPropagation();
                comprarObjetoDesdeTienda(nombre, card);
            });

            grid.appendChild(card);
        });


    } else {
        // ====================================================
        // PINTAR POKÉMON
        // ====================================================

        const disponibles = tienda.filter(p => p !== null).length;

        grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
        grid.style.gap = '16px';

        // Ronda 2: la tienda inicial tiene 3 cartas → rejilla de 3 centrada
        // con el mismo tamaño de carta que la tienda de 4. Con huecos de
        // compras (4 entradas con null) se mantiene la rejilla de 4.
        const _tresCartas = Array.isArray(tienda) && tienda.length === 3 && tienda.every(p => p !== null);
        grid.dataset.cartas = _tresCartas ? '3' : '4';

        for (let idx = 0; idx < tienda.length; idx++) {
            const card = crearCartaTienda(tienda[idx], idx);
            grid.appendChild(card);
        }
    }

    // 🎞️ Aparición escalonada de las cartas al renovar la tienda (~45 ms)
    if (!usarModoObjetos && _tiendaStaggerPendiente) {
        _tiendaStaggerPendiente = false;
        const _cartasEntrada = grid.querySelectorAll('.shop-card:not(.shop-card-empty):not(.shop-card-saliendo):not(.shop-card-vuelo)');
        _cartasEntrada.forEach((c, i) => {
            c.style.setProperty('--shop-enter-delay', (i * 45) + 'ms');
            c.classList.add('shop-card-entrada');
        });
    }

    // 📐 Recolocar con el contenido ya pintado (ancho real de la tienda).
    posicionarTienda();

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
    //     y reanuda la música con el gestor actual).
    //   - Si NO hay shiny → reanudar música YA (con el contador).
    // Durante el combate NO se toca la música de preparación.
    const pokemonShinyNuevo = typeof animarShinyTienda === 'function' ? _obtenerShinyNuevoTienda(usarModoObjetos) : null;
    const shinyEnCurso = typeof validarAnimacionShinyTienda === 'function' && validarAnimacionShinyTienda(!pokemonShinyNuevo);
    if (!combatiendo && pokemonShinyNuevo && typeof animarShinyTienda === 'function') {
        animarShinyTienda(pokemonShinyNuevo, tienda.indexOf(pokemonShinyNuevo)).catch(e => {
            console.warn('⚠️ Error en animarShinyTienda (paralelo):', e);
            if (typeof reanudarMusicaPreparacion === 'function') {
                reanudarMusicaPreparacion();
            } else if (typeof reanudarFondoPreparacion === 'function') {
                reanudarFondoPreparacion();
            }
        });
        console.log(`✨ Shiny ${pokemonShinyNuevo.nombre} animándose en paralelo (tienda ya abierta)`);
    } else if (!combatiendo && !shinyEnCurso) {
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

    // ============================================================
    // 🛒 TIENDA (POKÉMON Y OBJETOS): centrada bajo el tablero, justo
    //    encima del banquillo (extensión de la interfaz inferior).
    // ============================================================
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 1) Borde superior real del bloque del banquillo (incluye su
    //    cabecera de racha/nombre si está visible).
    const partesBanco = [
        document.getElementById('bankRachaPlayer'),
        document.getElementById('bankHeaderPlayer'),
        document.querySelector('.side-column-player .bank-container-player'),
        document.getElementById('banquilloGrid')
    ];
    let bancoTop = Infinity;
    partesBanco.forEach(function (el) {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top < bancoTop) bancoTop = r.top;
    });
    if (!isFinite(bancoTop)) bancoTop = vh - 90;

    // En layouts compactos (p. ej. 1024×768) el banquillo es una columna
    // lateral y no está bajo el tablero. En ese caso la tienda se ancla
    // abajo, justo encima de la barra de acciones (XP / TIENDA), para no
    // tapar esos botones ni quedar flotando arriba.
    const bancoEl = document.querySelector('.side-column-player .bank-container-player');
    const bancoRect = bancoEl ? bancoEl.getBoundingClientRect() : null;
    const bancoLateral = !!(bancoRect && bancoRect.width > 0 && bancoRect.right <= left + 12);
    if (bancoLateral) {
        const barra = document.querySelector('.action-bar');
        const barraRect = barra ? barra.getBoundingClientRect() : null;
        if (barraRect && barraRect.height > 0) bancoTop = barraRect.top;
    }

    const gap = vw <= 1100 ? 4 : 6;
    const bottomPx = Math.max(6, Math.round(vh - bancoTop + gap));

    // 2) Silueta asimétrica (Pokémon) o panel centrado (objetos).
    const ejeX = (left + right) / 2;
    const clampN = (min, val, max) => Math.min(Math.max(val, min), max);
    // Mismos valores que las variables CSS de la tienda (para anclar el borde
    // izquierdo antes de que exista contenido pintado).
    const padX = clampN(9, vw * 0.007, 12);
    const gapX = clampN(6, vw * 0.0075, 14);
    const baseCardW = clampN(76, Math.min(vw * 0.104, vh * 0.245), 176);

    let leftPx;
    let anchoPx;

    if (modoTiendaObjetos) {
        // 📦 Tienda de OBJETOS: mismo anclaje inferior que la tienda de
        //    Pokémon (centrada bajo el tablero, justo encima del banquillo).
        anchoPx = Math.min(Math.round(width * 0.96), Math.round(vw - 24), 760);
        leftPx = Math.round(ejeX - anchoPx / 2);
    } else {
        // El borde izquierdo se conserva (tienda centrada sobre el área de
        // combate) y el derecho se amplía hasta el borde del botón TIENDA.
        // Las 4 cartas se reparten uniformemente.
        const anchoBase = 4 * baseCardW + 3 * gapX + 2 * padX + 2;
        leftPx = Math.round(ejeX - anchoBase / 2);
        anchoPx = anchoBase;

        // El botón CAMBIAR usa el mismo ancho que el botón dorado TIENDA y su
        // borde derecho coincide con él: el contenido termina en TIENDA.right y
        // el panel añade a la derecha su padding interior.
        const btnTienda = document.getElementById('btnAbrirTiendaAccion');
        if (btnTienda) {
            const tRect = btnTienda.getBoundingClientRect();
            if (tRect.width > 0 && tRect.height > 0) {
                modal.style.setProperty('--shop-reroll-w', Math.round(tRect.width) + 'px');
                const anchoHastaBtn = Math.round(tRect.right + padX - leftPx);
                if (anchoHastaBtn > anchoPx) anchoPx = anchoHastaBtn;
            }
        }
    }

    const margen = 6;
    leftPx = Math.min(Math.max(leftPx, margen), Math.max(margen, Math.round(vw - anchoPx - margen)));
    anchoPx = Math.min(anchoPx, Math.max(120, Math.round(vw - margen - leftPx)));

    // Se pasan como variables CSS para que las reglas del rediseño
    // (con !important) ganen a los overrides heredados de móvil.
    modal.style.position = 'fixed';
    modal.style.left = '';
    modal.style.top = '';
    modal.style.bottom = '';
    modal.style.right = '';
    modal.style.width = '';
    modal.style.maxWidth = '';
    modal.style.maxHeight = '';
    modal.style.margin = '';
    modal.style.transform = '';
    modal.style.setProperty('--shop-left', leftPx + 'px');
    modal.style.setProperty('--shop-bottom', bottomPx + 'px');
    modal.style.setProperty('--shop-max-h', Math.max(120, Math.round(bancoTop - gap - 8)) + 'px');
    modal.style.setProperty('--shop-w', anchoPx + 'px');
    actualizarSiluetaTienda();
}

// ============================================================
// ===== SILUETA ASIMÉTRICA DE LA TIENDA =====
// ------------------------------------------------------------
// Dibuja en un SVG interior la silueta del panel: rectángulo
// principal hasta la base de las cartas (sin hueco inferior) y una
// prolongación inferior derecha rectangular (con esquinas pequeñas,
// sin curva diagonal) que aloja el candado y el botón CAMBIAR.
// ============================================================
function actualizarSiluetaTienda() {
    const modal = document.querySelector('#tiendaOverlay .tienda-modal');
    if (!modal) return;
    if (document.body.classList.contains('modo-objetos')) return;
    const path = modal.querySelector('.tienda-silueta-path');
    const grid = modal.querySelector('#tiendaGridTienda');
    const acciones = modal.querySelector('.tienda-acciones');
    if (!path || !grid || !acciones) return;

    const W = modal.offsetWidth;
    const H = modal.offsetHeight;
    if (W <= 0 || H <= 0) return;

    const cs = getComputedStyle(modal);
    const padBottom = parseFloat(cs.paddingBottom) || 9;
    const radioVar = parseFloat(cs.getPropertyValue('--shop-panel-radio'));
    const r = Math.min((Number.isFinite(radioVar) && radioVar > 0 ? radioVar : 14), Math.floor(H / 3));

    const mr = modal.getBoundingClientRect();
    const gr = grid.getBoundingClientRect();
    // Borde superior de la prolongación: un poco por debajo de las cartas
    // (deja un margen pequeño sobre los controles y otro algo mayor debajo).
    const yMain = Math.min(H - 10, Math.max(r * 2, (gr.bottom - mr.top) + Math.max(4, Math.round(padBottom * 0.5))));

    // Primer control visible (candado) para situar la prolongación
    const lock = acciones.querySelector('#btnLockShopTienda');
    const reroll = acciones.querySelector('#btnRefrescarTienda');
    const primero = [lock, reroll].find(function (el) { return el && el.offsetWidth > 0; }) || acciones;
    const pr = primero.getBoundingClientRect();
    const accLeft = pr.left - mr.left;

    // La prolongación empieza un poco a la izquierda del candado y sube
    // recta hasta el cuerpo principal (esquina pequeña, sin curva diagonal).
    const tabPad = Math.max(8, Math.round(padBottom));
    const xTab = Math.max(r + 16, Math.min(W - r - 2, accLeft - tabPad));
    const re = Math.min(8, Math.max(0, r), Math.max(0, (W - r - xTab) / 2));
    const yTop = Math.min(Math.max(yMain, r + 1), H - re - 1);

    const d = [
        'M ' + r + ' 0',
        'H ' + (W - r),
        'A ' + r + ' ' + r + ' 0 0 1 ' + W + ' ' + r,
        'V ' + (H - r),
        'A ' + r + ' ' + r + ' 0 0 1 ' + (W - r) + ' ' + H,
        'H ' + (xTab + re),
        'A ' + re + ' ' + re + ' 0 0 1 ' + xTab + ' ' + (H - re),
        'V ' + (yTop + re),
        'A ' + re + ' ' + re + ' 0 0 0 ' + (xTab - re) + ' ' + yTop,
        'H ' + r,
        'A ' + r + ' ' + r + ' 0 0 1 0 ' + (yTop - r),
        'V ' + r,
        'A ' + r + ' ' + r + ' 0 0 1 ' + r + ' 0',
        'Z'
    ].join(' ');
    path.setAttribute('d', d);
}

// ============================================================
// ===== CERRAR TIENDA =====
// ============================================================

// Cierre centralizado de la tienda.
//  · `opciones.auto = true` → cierre automático (arrastrar un Pokémon, pulsar
//    una sinergia): misma animación de cierre, sin repintar el tablero ni
//    tocar el contenido, el bloqueo, el oro o los Pokémon disponibles.
//  · El cierre NUNCA renueva la tienda, no la desbloquea ni modifica el oro.
function cerrarTienda(opciones) {
    const auto = !!(opciones && opciones.auto);
    const overlay = document.getElementById('tiendaOverlay');
    if (!overlay) return;

    const estabaVisible = overlay.style.display !== 'none' && overlay.classList.contains('visible');
    const cerrando = overlay.classList.contains('tienda-cerrando');
    // Idempotente: si ya está cerrada (o cerrándose) no repetir timers ni renders.
    if (!estabaVisible && !tiendaAbierta && !cerrando) return;

    const eraTiendaObjetos = modoTiendaObjetos;
    tiendaAbierta = false;
    modoTiendaObjetos = false;
    if (typeof cancelarAnimacionShinyTienda === 'function') cancelarAnimacionShinyTienda();
    if (typeof window.limpiarResaltadoCopiasTienda === 'function') window.limpiarResaltadoCopiasTienda();
    overlay.classList.remove('visible');
    document.body.classList.remove('modo-objetos');
    document.body.classList.remove('tienda-abierta');
    if (typeof actualizarBotonTiendaObjetos === 'function') actualizarBotonTiendaObjetos();
    // 🟡 El botón TIENDA vuelve a su estado cerrado (flecha arriba + TIENDA).
    if (typeof actualizarEstadoBotonTienda === 'function') actualizarEstadoBotonTienda();

    // 🎬 Cierre animado (≈120 ms, animación inversa a la apertura).
    //    Si no estaba visible (o el usuario prefiere menos movimiento) se
    //    oculta al instante.
    let reducirMovimiento = false;
    try {
        reducirMovimiento = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { }
    if (_tiendaCierreTimer) { clearTimeout(_tiendaCierreTimer); _tiendaCierreTimer = null; }
    if (estabaVisible && !reducirMovimiento && !eraTiendaObjetos) {
        overlay.classList.add('tienda-cerrando');
        _tiendaCierreTimer = setTimeout(function () {
            overlay.classList.remove('tienda-cerrando');
            if (!tiendaAbierta) overlay.style.display = 'none';
            _tiendaCierreTimer = null;
        }, 190);
    } else {
        overlay.classList.remove('tienda-cerrando');
        overlay.style.display = 'none';
    }

    // Abrir/cerrar es exclusivamente visual: no recalcular sinergias ni
    // reconstruir cartas que se están moviendo en un combate.
    if (!auto) {

        // 💬 Si la ronda es PvE y su diálogo estaba esperando a que cerraras
        //    la tienda, sale ahora mismo.
        if (typeof window.mostrarDialogoPvEPendiente === 'function') {
            setTimeout(() => {
                try { window.mostrarDialogoPvEPendiente(); } catch (e) { }
            }, 400);
        }
    }
}

// Punto de entrada único para los cierres automáticos de la tienda
// (arrastrar un Pokémon del tablero/banquillo, pulsar una sinergia...).
// Reutiliza el cierre animado existente y no altera ningún estado de la tienda.
window.cerrarTiendaPorInteraccion = function (motivo) {
    if (!tiendaAbierta) return false;
    cerrarTienda({ auto: true, motivo: motivo || 'auto' });
    return true;
};

function toggleTienda() {
    if (window._modoOnline && window._modoSpectador) return;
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
    // 🎁 Tras vencer al monstruo de la ronda 1 se abre la tienda de recompensa.
    if (fase <= 1 && window.modoCreativo !== true && window._recompensaPvERonda1 !== true) {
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
// ===== ANIMACIONES DE LA TIENDA =====
// ============================================================

// 🃏 Carta comprada: destello breve y vuelo visual (~300 ms) hacia la
// casilla real donde se ha colocado el Pokémon (primer hueco libre del
// banquillo; si está lleno, del tablero). Es puramente decorativo: la
// compra real ya se ha resuelto y nunca se bloquea ni se retrasa por
// esta animación. El hueco queda vacío hasta la siguiente renovación y
// las demás cartas no se mueven.
function animarCompraTienda(idx) {
    try {
        if (modoTiendaObjetos) return;
        const grid = document.getElementById('tiendaGridTienda');
        if (!grid) return;
        const card = grid.querySelector(`.shop-card[data-index="${idx}"]`);
        if (!card) return;
        const r = card.getBoundingClientRect();
        const gr = grid.getBoundingClientRect();
        if (!(r.width > 0 && r.height > 0)) return;

        const ghost = card.cloneNode(true);
        ghost.classList.add('shop-card-vuelo');
        ghost.classList.remove('shop-card-hover');
        ghost.classList.remove('shop-card-entrada');
        ghost.classList.remove('shop-card-saliendo');
        ghost.removeAttribute('data-index');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.setProperty('--shop-vuelo-w', r.width + 'px');
        ghost.style.setProperty('--shop-vuelo-h', r.height + 'px');
        // Posición relativa al grid (soporta el transform de entrada del panel)
        ghost.style.left = (r.left - gr.left) + 'px';
        ghost.style.top = (r.top - gr.top) + 'px';
        ghost.style.width = r.width + 'px';
        ghost.style.height = r.height + 'px';
        grid.appendChild(ghost);

        // 🎯 Destino real del Pokémon comprado: primer hueco libre.
        let destino = null;
        try {
            const libreBanco = (typeof banquillo !== 'undefined' && Array.isArray(banquillo))
                ? banquillo.findIndex(function (u) { return u === null; }) : -1;
            if (libreBanco !== -1) {
                destino = document.querySelector('#banquilloGrid .bank-cell[data-indice="' + libreBanco + '"]');
            }
            if (!destino && typeof tablero !== 'undefined' && Array.isArray(tablero)) {
                const libreTab = tablero.findIndex(function (u) { return u === null; });
                if (libreTab !== -1) {
                    destino = document.querySelector('#playerBoard .board-cell[data-indice="' + libreTab + '"]');
                }
            }
        } catch (e) { }

        const reducir = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (reducir || typeof ghost.animate !== 'function') {
            setTimeout(function () { try { ghost.remove(); } catch (e) { } }, 60);
            return;
        }

        const rd = destino ? destino.getBoundingClientRect() : null;
        if (rd && rd.width > 0 && rd.height > 0) {
            const dx = (rd.left + rd.width / 2) - (r.left + r.width / 2);
            const dy = (rd.top + rd.height / 2) - (r.top + r.height / 2);
            const esc = Math.max(0.42, Math.min(0.8, rd.width / Math.max(1, r.width)));
            try {
                ghost.animate([
                    { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'brightness(1)' },
                    { transform: 'translate(0, -10px) scale(1.03)', opacity: 1, filter: 'brightness(1.35)', offset: 0.18 },
                    { transform: 'translate(' + (dx * 0.55).toFixed(1) + 'px, ' + (dy * 0.55 - 26).toFixed(1) + 'px) scale(' + (((1 + esc) / 2).toFixed(3)) + ')', opacity: 1, offset: 0.55 },
                    { transform: 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px) scale(' + esc.toFixed(3) + ')', opacity: 0.12, filter: 'brightness(1.15)' }
                ], {
                    duration: 300,
                    easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)',
                    fill: 'forwards'
                });
                // Destello suave en la casilla que recibe al Pokémon.
                try {
                    destino.classList.remove('item-equipped');
                    void destino.offsetWidth;
                    destino.classList.add('item-equipped');
                    setTimeout(function () { if (destino.isConnected) destino.classList.remove('item-equipped'); }, 480);
                } catch (e) { }
            } catch (e) { }
            setTimeout(function () { try { ghost.remove(); } catch (e) { } }, 330);
        } else {
            // Sin destino visible: destello y fundido breve en su hueco.
            try {
                ghost.animate([
                    { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'brightness(1)' },
                    { transform: 'translateY(-6px) scale(1.03)', opacity: 1, filter: 'brightness(1.35)', offset: 0.4 },
                    { transform: 'translateY(0) scale(0.98)', opacity: 0, filter: 'brightness(1)' }
                ], { duration: 260, easing: 'ease-out', fill: 'forwards' });
            } catch (e) { }
            setTimeout(function () { try { ghost.remove(); } catch (e) { } }, 300);
        }
    } catch (e) { }
}

// ============================================================
// ===== CARTAS DE POKÉMON =====
// ============================================================

// Limpia el resaltado de copias/fusión en tablero y banquillo (hover de la
// tienda). Se llama al salir de la carta, al repintar y al cerrar la tienda.
window.limpiarResaltadoCopiasTienda = function () {
    try {
        document.querySelectorAll('.tienda-copia-resaltada, .tienda-fusion-resaltada').forEach(function (el) {
            el.classList.remove('tienda-copia-resaltada', 'tienda-fusion-resaltada');
        });
    } catch (e) { }
};

// Estado visual de una carta de la tienda según las copias reales del
// jugador (tablero + banquillo) y la lógica real de fusiones de fusiones.js:
//   · fusionReady  → la compra completa una fusión (borde dorado animado).
//   · copiaPrevia  → ya tiene copias de la familia (borde plateado estático).
//   · ninguno      → se conserva el borde original de rareza.
// Devuelve además las copias que participarán en la fusión (para el hover).
function _calcularEstadoCartaTienda(p) {
    const familiaCarta = (typeof getFamiliaEvolutiva === 'function')
        ? getFamiliaEvolutiva(p)
        : p.nombre;

    const copias = [];
    const _recoger = function (lista, ubicacion) {
        if (!Array.isArray(lista)) return;
        for (let i = 0; i < lista.length; i++) {
            const u = lista[i];
            if (!u || !u.pokemon || u.esZacian) continue;
            const fam = (typeof getFamiliaEvolutiva === 'function')
                ? getFamiliaEvolutiva(u.pokemon)
                : u.pokemon.nombre;
            if (fam !== familiaCarta) continue;
            copias.push({ ubicacion: ubicacion, indice: i, nivel: u.nivel || 1 });
        }
    };
    _recoger(tablero, 'tablero');
    _recoger(banquillo, 'banquillo');
    const copiaPrevia = copias.length > 0;

    // La copia comprada se coloca en el primer hueco libre del banquillo (o
    // del tablero si el banco está lleno), igual que en la compra real.
    let libreBanco = -1;
    let libreTablero = -1;
    if (Array.isArray(banquillo)) libreBanco = banquillo.findIndex(function (x) { return x === null; });
    if (Array.isArray(tablero)) libreTablero = tablero.findIndex(function (x) { return x === null; });
    const fakeUbicacion = libreBanco !== -1 ? 'banquillo' : (libreTablero !== -1 ? 'tablero' : 'banquillo');
    const fakeIndice = libreBanco !== -1 ? libreBanco : (libreTablero !== -1 ? libreTablero : 0);

    const items = copias.map(function (c) {
        return { nivel: c.nivel, ubicacion: c.ubicacion, indice: c.indice, real: true };
    });
    items.push({ nivel: 1, ubicacion: fakeUbicacion, indice: fakeIndice, real: false });
    // Orden real de fusiones.js: primero tablero (ascendente), luego banquillo.
    const _orden = function (it) {
        return (it.ubicacion === 'tablero' ? 0 : 100000) + (Number(it.indice) || 0);
    };
    items.sort(function (a, b) { return _orden(a) - _orden(b); });

    const participantes = [];
    let nivelResultante = 1;
    for (let iter = 0; iter < 20; iter++) {
        const grupos = {};
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            (grupos[it.nivel] = grupos[it.nivel] || []).push(it);
        }
        let fusionHecha = false;
        const niveles = Object.keys(grupos).map(Number).sort(function (a, b) { return a - b; });
        for (let k = 0; k < niveles.length; k++) {
            const nv = niveles[k];
            if (nv >= 3) continue; // 3★ ya es el nivel máximo
            const g = grupos[nv];
            if (g.length < 3) continue;
            const usados = g.slice(0, 3);
            // Las cartas reales consumidas son las que participan en la fusión.
            usados.forEach(function (it) {
                if (!it.real) return;
                const ya = participantes.some(function (x) {
                    return x.ubicacion === it.ubicacion && x.indice === it.indice;
                });
                if (!ya) participantes.push({ ubicacion: it.ubicacion, indice: it.indice });
            });
            const primero = usados[0];
            usados.forEach(function (it) {
                const ix = items.indexOf(it);
                if (ix >= 0) items.splice(ix, 1);
            });
            // El resultado queda en la casilla del primero de los tres.
            items.push({ nivel: nv + 1, ubicacion: primero.ubicacion, indice: primero.indice, real: false });
            nivelResultante = Math.max(nivelResultante, nv + 1);
            fusionHecha = true;
            // Como fusiones.js: tras una fusión se vuelven a agrupar las unidades.
            break;
        }
        if (!fusionHecha) break;
    }

    return {
        familiaCarta: familiaCarta,
        copias: copias,
        copiaPrevia: copiaPrevia,
        fusionReady: nivelResultante >= 2,
        nivelResultante: nivelResultante,
        participantes: participantes
    };
}

function crearCartaTienda(p, idx) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.dataset.index = idx;

    if (p && p !== null) {
        card.classList.add('cost-' + p.coste);
        if (p.shiny) card.classList.add('shiny-card');

        const esShiny = p.shiny === true;
        // 🧊 Tienda: modelos 3D originales (assets/sprites/pokemon/{id}.webp).
        //    El pixel art queda para tablero, banquillo, preparación y combate.
        //    Si el modelo 3D faltara, se usa el sprite pixel art estático.
        const spriteUrl = (typeof getSpriteUrlWebp === 'function')
            ? getSpriteUrlWebp(p.spriteId, p.nombre, esShiny)
            : getSpriteUrlEstatico(p.spriteId, p.nombre, esShiny);
        const spriteUrlNormal = esShiny
            ? ((typeof getSpriteUrlWebp === 'function') ? getSpriteUrlWebp(p.spriteId, p.nombre, false) : spriteUrl)
            : spriteUrl;
        const spriteFallbackPixel = (typeof getSpriteUrlEstatico === 'function')
            ? getSpriteUrlEstatico(p.spriteId, p.nombre, esShiny)
            : spriteUrlNormal;
        // Normalización visual de los modelos 3D (márgenes transparentes).
        const t3d = (typeof getSprite3DTransform === 'function')
            ? getSprite3DTransform(p.spriteId, p.nombre)
            : { s: 1, dx: 0, dy: 0 };

        let starsHtml = '';
        let traitsHtml = '';
        if (p.tipos && p.tipos.length > 0) {
            traitsHtml += p.tipos.map(t => `<span class="trait-icon">${getIconoTipo(t)}</span>`).join('');
        }
        if (p.clase) {
            traitsHtml += `<span class="trait-icon">${getIconoClase(p.clase)}</span>`;
        }

        // 🔥 ESTADO VISUAL DE LA CARTA (solo bordes/efectos luminosos):
        //    · Fusion disponible → borde dorado animado.
        //    · Ya tengo copias   → borde plateado estático.
        //    · No tengo copias   → borde original de rareza.
        //    Se usa la lógica real de fusiones y nunca se combinan ambos.
        const estadoCarta = _calcularEstadoCartaTienda(p);
        if (estadoCarta.fusionReady) {
            card.classList.add('fusion-ready');
        } else if (estadoCarta.copiaPrevia) {
            card.classList.add('fusion-pair-ready');
        }

        // ⭐ Las estrellas muestran el nivel real del Pokémon disponible para
        //    comprar (1★); nunca anticipan el nivel resultante de una fusión.
        const nivelCarta = Math.min(3, Math.max(1, Math.round(Number(p.nivel) || 1)));
        starsHtml = `<span class="unit-stars-right"><img class="estrellas-img" src="${getEstrellasUrl(nivelCarta)}" alt="${nivelCarta}★" draggable="false"></span>`;

        let copiasDisponibles = getCopiasDisponibles(p);
        let sinCopias = copiasDisponibles <= 0;
        // 🪙 Sin oro suficiente: la carta se oscurece ligeramente pero sigue
        // mostrando sprite, nombre, sinergias y precio.
        const sinOro = !sinCopias && (typeof oro !== 'undefined') && oro < p.coste;
        if (sinCopias) card.classList.add('shop-card-sin-copias');
        if (sinOro) card.classList.add('shop-card-sin-oro');
        card.dataset.pokemon = p.nombre;
        card.dataset.coste = p.coste;

        const monedaImg = `<img class="cost-coin" src="assets/icons/moneda.webp" alt="" draggable="false">`;

        // Fallback encadenado: 3D → 3D normal (si es shiny) → pixel art estático.
        const onerrorSprite = `if(!this.dataset.fb){this.dataset.fb='1';this.src='${spriteUrlNormal}';}else if(this.dataset.fb==='1'){this.dataset.fb='2';this.src='${spriteFallbackPixel}';}else{this.style.display='none';}`;

        card.innerHTML = `
            <div class="shop-card-key" title="Atajo: ${idx + 1}">${idx + 1}</div>
            <div class="unit-traits-left">${traitsHtml}</div>
            ${starsHtml}
            <div class="shop-sprite-stage" style="--sprite-3d-s: ${t3d.s}; --sprite-3d-dx: ${t3d.dx}; --sprite-3d-dy: ${t3d.dy};">
                <img decoding="async" class="unit-sprite shop-sprite shop-sprite-static shop-sprite-3d ${esShiny ? 'shiny' : ''}" src="${spriteUrl}" alt="${p.nombre}${esShiny ? ' ✨' : ''}" draggable="false" onerror="${onerrorSprite}">
            </div>
            ${esShiny ? '<span class="shop-shiny-marker" role="img" aria-label="Shiny" title="Shiny"></span>' : ''}
            <div class="unit-cost">
                ${monedaImg}
                <span class="cost-value">${p.coste}</span>
            </div>
            <div class="unit-name ${esShiny ? 'shiny-name' : ''}">${p.nombre}</div>
            ${sinCopias ? '<div class="shop-card-sin-copias-txt">Sin copias</div>' : ''}
        `;

        card.addEventListener('click', function(e) {
            e.stopPropagation();
            if (sinCopias) {
                addConsoleMessage(`❌ No quedan copias de ${p.nombre}!`, 'error');
                return;
            }
            comprarDesdeTiendaIndependiente(p, idx);
        });

        // 🖱️ Hover: resalta en tablero/banquillo las copias correspondientes
        //    (dorado si participan en la fusión; plateado si solo son copias
        //    que ya tienes). Se limpia al salir de la carta.
        if (estadoCarta.fusionReady || estadoCarta.copiaPrevia) {
            const _listaResalte = estadoCarta.fusionReady ? estadoCarta.participantes : estadoCarta.copias;
            const _claseResalte = estadoCarta.fusionReady ? 'tienda-fusion-resaltada' : 'tienda-copia-resaltada';
            card.addEventListener('mouseenter', function () {
                if (typeof window.limpiarResaltadoCopiasTienda === 'function') window.limpiarResaltadoCopiasTienda();
                _listaResalte.forEach(function (c) {
                    const sel = c.ubicacion === 'tablero'
                        ? '#playerBoard .board-cell[data-indice="' + c.indice + '"]'
                        : '#banquilloGrid .bank-cell[data-indice="' + c.indice + '"]';
                    const el = document.querySelector(sel);
                    if (el && el.classList.contains('has-unit')) el.classList.add(_claseResalte);
                });
            });
            card.addEventListener('mouseleave', function () {
                if (typeof window.limpiarResaltadoCopiasTienda === 'function') window.limpiarResaltadoCopiasTienda();
            });
        }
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

// Única fuente de verdad de la REPRESENTACIÓN del candado: icono, clase
// visual (color + resaltado), estado accesible y tooltip. Siempre refleja
// el estado lógico real `tiendaBloqueada`.
function actualizarBotonCandado() {
    const btn = document.getElementById('btnLockShopTienda');
    if (!btn) return;

    // 🔒 Disponible desde la ronda 2 (la primera con tienda).
    // 🧪 En creativo la tienda existe desde el principio.
    const deshabilitado = (fase <= 1 && window.modoCreativo !== true);
    btn.disabled = deshabilitado;
    btn.style.opacity = deshabilitado ? '0.4' : '1';
    btn.style.cursor = deshabilitado ? 'not-allowed' : 'pointer';
    btn.style.filter = deshabilitado ? 'grayscale(1)' : 'none';

    const bloqueada = !!tiendaBloqueada;
    let icono = btn.querySelector('.lock-icon');
    if (!icono) {
        btn.innerHTML = '<span class="lock-icon"></span>';
        icono = btn.querySelector('.lock-icon');
    }
    if (icono) icono.textContent = bloqueada ? '🔒' : '🔓';
    btn.classList.toggle('locked', bloqueada);
    btn.setAttribute('aria-pressed', bloqueada ? 'true' : 'false');

    // ✨ Destello breve (250 ms) solo cuando el estado cambia de verdad
    //    (activar/desactivar el candado). Abrir o cerrar la tienda no lo repite.
    const estadoPrevio = btn.dataset.lockEstado;
    const estadoActual = bloqueada ? '1' : '0';
    btn.dataset.lockEstado = estadoActual;
    if (estadoPrevio !== undefined && estadoPrevio !== estadoActual &&
        !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        btn.classList.remove('lock-flash');
        void btn.offsetWidth;
        btn.classList.add('lock-flash');
        clearTimeout(btn._lockFlashTimer);
        btn._lockFlashTimer = setTimeout(function () { btn.classList.remove('lock-flash'); }, 260);
    }

    // Tooltip discreto según el estado (y accesible con aria-label)
    const esEn = (window.idiomaJuego === 'en');
    const titulo = bloqueada
        ? (esEn ? 'Unlock shop' : 'Desbloquear tienda')
        : (esEn ? 'Lock shop' : 'Bloquear tienda');
    btn.title = titulo;
    btn.setAttribute('aria-label', titulo);
}

// ============================================================
// ===== CAMBIAR OBJETOS (antes "reroll de objetos") =====
// ============================================================

// Las recompensas de monstruos se presentan en la ronda posterior al PvE.
function esTiendaRecompensaPvE(r) {
    const esPvE = typeof esRondaPvE === 'function'
        ? esRondaPvE
        : (typeof esRondaPvEConfig === 'function' ? esRondaPvEConfig : () => false);
    return esPvE(r) || (r > 1 && esPvE(r - 1));
}

function motivoBloqueoCambioObjetos() {
    if (esTiendaRecompensaPvE(ronda)) return 'pve';
    if (typeof debeAparecerTiendaObjetos !== 'function' || !debeAparecerTiendaObjetos(ronda)) return 'sinTienda';
    if (objetoCompradoEstaRonda) return 'comprado';
    if (rondaUltimoCambioObjetos === ronda) return 'usado';
    return null;
}

function actualizarBotonCambioObjetos() {
    const btn = document.getElementById('btnRerollObjetos');
    if (!btn) return;
    const motivo = motivoBloqueoCambioObjetos();
    const en = window.idiomaJuego === 'en';
    const etiqueta = en ? 'REROLL' : 'CAMBIAR';
    btn.disabled = motivo !== null;
    // PvE: no mostrar una oportunidad inexistente. En PvP, 1/1 o 0/1.
    btn.innerHTML = `<span>${etiqueta}</span><span class="reroll-remaining">${motivo === 'pve' ? '0/0' : motivo ? '0/1' : '1/1'}</span>`;
    btn.title = motivo === 'pve'
        ? (en ? 'PvE rewards cannot be rerolled' : 'Las recompensas PvE no se pueden cambiar')
        : motivo === 'comprado'
        ? (en ? 'Item already chosen' : 'Ya has elegido un objeto')
        : motivo === 'usado'
        ? (en ? 'Reroll used this round' : 'Cambio utilizado en esta ronda')
        : motivo === 'sinTienda'
        ? (en ? 'No item shop this round' : 'No hay tienda de objetos en esta ronda')
        : (en ? 'One free reroll per normal item shop round' : 'Un cambio gratuito por ronda normal de objetos');
    btn.setAttribute('aria-label', btn.title);
}

function rerollObjetosGratis() {
    if (window._modoOnline && window._modoSpectador) return;
    const motivo = motivoBloqueoCambioObjetos();
    if (motivo) {
        const mensajes = {
            pve: 'Cambiar objetos no está disponible en recompensas PvE',
            sinTienda: 'Cambiar objetos solo está disponible en rondas con tienda de objetos',
            comprado: 'Ya elegiste un objeto en esta ronda',
            usado: 'Ya cambiaste los objetos: solo hay un cambio por ronda'
        };
        addConsoleMessage(`❌ ${mensajes[motivo]}`, 'error');
        actualizarBotonCambioObjetos();
        return;
    }
    if (!tiendaAbierta || !modoTiendaObjetos) {
        addConsoleMessage('❌ No estás en la tienda de objetos', 'error');
        return;
    }

    objetosEnTienda = generarObjetosTienda();
    window._rondaObjetosGenerada = ronda;
    rondaUltimoCambioObjetos = ronda;
    // Desactivar inmediatamente para impedir doble clic.
    actualizarBotonCambioObjetos();

    playButtonSound();
    addConsoleMessage('🔄 ¡Objetos cambiados!', 'shop-objetos');
    abrirTienda(true);
}

// ============================================================
// ===== COMPRAR OBJETO =====
// ============================================================

function comprarObjetoDesdeTienda(nombreObjeto, cardEl) {
    if (window._modoOnline && window._modoSpectador) return;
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

    // 📐 Coordenadas e imagen del icono ANTES de cerrar la tienda: se usarán
    //    para el vuelo visual del objeto hacia su casilla real del baúl.
    let rectOrigen = null;
    let iconoSrc = '';
    try {
        const elIcono = cardEl ? cardEl.querySelector('.objeto-icon-wrap, .objeto-icon') : null;
        if (elIcono) rectOrigen = elIcono.getBoundingClientRect();
        if (objeto.emoji && typeof objeto.emoji === 'string' && objeto.emoji.indexOf('.webp') !== -1) {
            iconoSrc = objeto.emoji;
        }
    } catch (e) { }

    baulObjetos.push(nombreObjeto);
    const indexObjeto = baulObjetos.length - 1;
    const index = objetosEnTienda.indexOf(nombreObjeto);
    if (index !== -1) objetosEnTienda.splice(index, 1);
    objetoCompradoEstaRonda = true;
    actualizarBotonCambioObjetos();

    addConsoleMessage(`📦 ${nombreObjeto} comprado! (GRATIS) → OBJETOS`, 'buy');
    playBuySound();
    actualizarBadgeBaul();

    // 🎒 Marcar la casilla recién conseguida (la conserva el próximo render).
    try {
        if (window.UIInferior && typeof window.UIInferior.marcarSlotNuevo === 'function') {
            window.UIInferior.marcarSlotNuevo(indexObjeto, 1900);
        }
    } catch (e) { }

    // 🔒 Desactivar las 3 tarjetas para que no se pueda elegir otra recompensa
    //    y resaltar la elegida con un destello breve.
    try {
        document.querySelectorAll('#tiendaGridTienda .objeto-card').forEach(function (c) {
            c.disabled = true;
            if (c === cardEl) c.classList.add('is-selected', 'is-flash');
        });
    } catch (e) { }

    if (typeof actualizarObjetosVerticales === 'function') {
        setTimeout(() => actualizarObjetosVerticales(), 120);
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
        if (typeof actualizarBotonTiendaObjetos === 'function') actualizarBotonTiendaObjetos();
        if (typeof actualizarEstadoBotonTienda === 'function') actualizarEstadoBotonTienda();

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
            // 🎁 En la recompensa PvE (cuenta atrás) la tienda no se reabre: el
            //    objeto de recompensa ya está elegido y solo queda esperar el
            //    cambio de ronda (igual que la tienda de 3 de la ronda 1).
            if (!baulVisible && window._recompensaPvE !== true && typeof abrirTienda === 'function') abrirTienda(false);

            // ✨ Vuelo visual del icono original hacia la casilla real del baúl
            //    y resaltado de la casilla al llegar.
            try {
                if (window.UIInferior && typeof window.UIInferior.resaltarSlotBaul === 'function') {
                    if (rectOrigen && iconoSrc && typeof window.UIInferior.volarObjetoAlBaul === 'function') {
                        window.UIInferior.volarObjetoAlBaul(rectOrigen, iconoSrc, indexObjeto).then(function () {
                            window.UIInferior.resaltarSlotBaul(indexObjeto);
                        });
                    } else {
                        window.UIInferior.resaltarSlotBaul(indexObjeto);
                    }
                }
            } catch (e) { }
        }, 80);
    }, 260);
}

// ============================================================
// ===== COMPRAR POKÉMON =====
// ============================================================

async function comprarDesdeTiendaIndependiente(pokemon, idx) {
    if (window._modoOnline && window._modoSpectador) return;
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

    // 🦊 Exclusividad Eevee: no se puede comprar Eevee si el equipo ya tiene
    // Jolteon, Vaporeon o Flareon (ni una evolución distinta en general).
    if (typeof puedeAnadirAlEquipoGrupoEevee === 'function' && !puedeAnadirAlEquipoGrupoEevee(pokemon.nombre, equipoJugadorCompleto())) {
        addConsoleMessage('❌ Solo puede haber un Eevee o una de sus evoluciones (Jolteon, Vaporeon o Flareon) en el equipo', 'error');
        return;
    }

    if (getCopiasDisponibles(pokemon) <= 0) {
        addConsoleMessage(`❌ No quedan copias de ${pokemon.nombre}!`, 'error');
        return;
    }

    // 🃏 La animación de compra se lanza más abajo, solo cuando la compra
    //    y su destino real ya están confirmados (nunca en una compra fallida).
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
        // 🪙 Reconciliar la animación de monedas si seguía en curso.
        if (typeof window.cancelarAnimacionOro === 'function') window.cancelarAnimacionOro(oro);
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

        // 🔓 Comprar un Pokémon con el candado activo lo libera automáticamente.
        if (typeof desbloquearTiendaTrasCompra === 'function') desbloquearTiendaTrasCompra();

        // 🃏 Compra confirmada: vuelo visual de la carta hacia la casilla real.
        animarCompraTienda(idx);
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
        // 🪙 Reconciliar la animación de monedas si seguía en curso.
        if (typeof window.cancelarAnimacionOro === 'function') window.cancelarAnimacionOro(oro);
        if (idx >= 0 && idx < tienda.length) tienda[idx] = null; // hueco en su sitio
        if (typeof Pokedex !== 'undefined') Pokedex.registrarCompra(pokemon.nombre, esShinyCompra);

        if (pokemon.id) playPokemonCry(pokemon.id);
        else playBuySound();

        // ⚔️ En combate no se fusiona: la 3ª copia se queda en el banco hasta
        // la próxima ronda (allí se fusiona y salta la animación).
        if (!enCombate) verificarTodasLasFusiones();

        // 🃏 Compra confirmada: vuelo visual de la carta hacia la casilla real.
        animarCompraTienda(idx);
        renderizar();
        // Repintar la tienda SIN el hueco del Pokémon comprado
        try { if (tiendaAbierta && typeof renderizarTiendaIndependiente === 'function') renderizarTiendaIndependiente(true); } catch (e) { }


        if (esShinyCompra) addConsoleMessage(`✨ ¡${pokemon.nombre} SHINY comprado! ✨`, 'success');
        else addConsoleMessage(`🛒 ${pokemon.nombre} comprado! (${pokemon.coste}💰)`, 'buy');

        // 🔓 Comprar un Pokémon con el candado activo lo libera automáticamente:
        //    la tienda deja de conservarse y se renovará al cambiar de ronda
        //    (las cartas que quedan siguen visibles hasta entonces).
        if (typeof desbloquearTiendaTrasCompra === 'function') desbloquearTiendaTrasCompra();

        // 🎁 Tienda de recompensa de la ronda 1 PvE (3 Pokémon): al comprar
        //    uno la tienda se cierra automáticamente. La ronda sigue con su
        //    cuenta atrás hasta 0; la tienda de 4 se abre sola al entrar en
        //    la ronda 2.
        if (fase <= 1 && window._recompensaPvERonda1 === true) {
            addConsoleMessage(`✅ ¡Pokémon comprado! Tienda cerrada`, 'success');
            try { cerrarTienda(); } catch (e) { }
        } else if (fase === 2 && !tiendaRonda2Comprada) {
            tiendaRonda2Comprada = true;
            addConsoleMessage(`✅ ¡Pokémon comprado! Tienda cerrada`, 'success');
            // Cerrar la tienda y dejar lista una tienda NUEVA de 4 Pokémon:
            // al volver a pulsar el botón se abre con 4 diferentes.
            // 🔓 Si venía con el candado activo, comprar ya lo liberó arriba,
            //    así que también se prepara la tienda nueva de 4.
            try {
                if (!tiendaBloqueada) {
                    tienda = [];
                    for (let i = 0; i < 4; i++) tienda.push(getRandomPokemonPorNivel());
                }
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
    if (window._modoOnline && window._modoSpectador) return;
    try {
        // También en online: si no compró en la primera tienda, se compra
        // uno al azar igual que en PC/partida rápida.
        if (window.modoCreativo) return false;
        if (window.modoTutorial) return false;
        if (typeof fase === 'undefined' || fase !== 2) return false;
        if (typeof tiendaRonda2Comprada === 'undefined' || tiendaRonda2Comprada) return false;
        if (typeof tienda === 'undefined' || !Array.isArray(tienda) || !tienda.length) return false;

        // Solo entre las cartas que el jugador pueda pagar y que respeten
        // la exclusividad Eevee (nunca auto-comprar un Eevee bloqueado).
        const opciones = tienda
            .map((p, idx) => ({ p, idx }))
            .filter(x => x.p && (typeof oro === 'undefined' || oro >= x.p.coste))
            .filter(x => typeof puedeAnadirAlEquipoGrupoEevee !== 'function' || puedeAnadirAlEquipoGrupoEevee(x.p.nombre, equipoJugadorCompleto()));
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

// Precarga en segundo plano los modelos de la tienda recién generada
// (no bloquea ni retrasa la actualización lógica).
function precargarRecursosTienda() {
    try {
        if (!Array.isArray(tienda) || typeof getSpriteUrlWebp !== 'function') return;
        tienda.forEach(function (p) {
            if (!p) return;
            const url = getSpriteUrlWebp(p.spriteId, p.nombre, p.shiny === true);
            if (!url) return;
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
        });
    } catch (e) { }
}

function refrescarTiendaIndependiente() {
    if (window._modoOnline && window._modoSpectador) return;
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

    if (oro >= 2) {
        oro -= 2;
        // 🪙 Reconciliar la animación de monedas si seguía en curso.
        if (typeof window.cancelarAnimacionOro === 'function') window.cancelarAnimacionOro(oro);
        // Renovación manual: cambia la tienda aunque esté bloqueada (el
        // bloqueo solo evita la renovación automática entre rondas).
        generarTienda(true);
        precargarRecursosTienda();
        tiendaActualizada = true;
        _tiendaStaggerPendiente = true;
        playButtonSound();
        addConsoleMessage(`🔄 Tienda actualizada! -2💰`, 'shop');
        abrirTienda(false);
        // Cambiar la oferta solo altera el oro y la tienda.
        actualizarInfoJugador();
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
    if (window._modoOnline && window._modoSpectador) return;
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

    // Si la tienda quedó abierta al terminar la ronda:
    //  · si la ronda nueva toca tienda de OBJETOS, se cierra para reabrirla
    //    en el modo correcto;
    //  · si sigue siendo la tienda de Pokémon, se conserva abierta y al
    //    final se refresca su contenido con las cartas de la nueva ronda.
    if (tiendaAbierta) {
        try {
            const _tocaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(ronda));
            if (_tocaObjetos && !objetoCompradoEstaRonda && !modoTiendaObjetos) {
                if (typeof cerrarTienda === 'function') cerrarTienda();
            }
        } catch (e) { return; }
    }
    if (fase <= 1) return;

    // 🆕 FIX: en rondas PvE la tienda también debe regenerarse y abrirse igual
    // que en PvP. Antes se salía aquí si el monstruo PvE seguía vivo, lo que
    // dejaba la tienda con la última tienda de la ronda anterior (sin actualizar).
    console.log("🛒 mostrarTiendaPostRonda()");

    if (!tiendaBloqueada) {
        // 🛒 Tienda desbloqueada: se renueva automáticamente cada ronda.
        generarTienda();
        tiendaActualizada = false;
        _tiendaStaggerPendiente = true;
        addConsoleMessage('🔄 Tienda regenerada (nueva ronda)', 'shop');
    }
    // 🔒 Tienda bloqueada: NO se renueva. Se conservan exactamente los
    // Pokémon disponibles y los huecos de los ya comprados.

        const esRondaObjetos = debeAparecerTiendaObjetos(ronda);
    const yaCompro = objetoCompradoEstaRonda;

    // 🆕 FIX: si la tienda de objetos es de una ronda anterior o le faltan
    // objetos, se regeneran 3 nuevos (nunca reutilizar los sobrantes).
    asegurarTiendaObjetosDeRonda();

    const hayObjetos = objetosEnTienda && objetosEnTienda.length > 0;
    const mostrarObjetos = esRondaObjetos && hayObjetos && !yaCompro;

    const _abrirTiendaDeLaRonda = function () {
        if (combatiendo) return;
        if (tiendaAbierta) {
            // Ya estaba abierta (modo Pokémon): refrescar su contenido con la
            // tienda de la nueva ronda, sin cerrarla ni reiniciar la animación.
            if (!modoTiendaObjetos && !mostrarObjetos && typeof renderizarTiendaIndependiente === 'function') {
                renderizarTiendaIndependiente(true);
            }
            return;
        }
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
// 🟡 ESTADO VISUAL DEL BOTÓN PRINCIPAL DE TIENDA
// ------------------------------------------------------------
// Refleja el estado real de `tiendaAbierta`:
//   · Cerrada → flecha arriba + TIENDA + dorado suave.
//   · Abierta → flecha abajo + CERRAR + dorado algo más oscuro.
// Solo presentación: no abre/cierra ni toca la lógica.
// ============================================================
function actualizarEstadoBotonTienda() {
    const btn = document.getElementById('btnAbrirTiendaAccion');
    if (!btn) return;
    const abierta = (typeof tiendaAbierta !== 'undefined' && tiendaAbierta === true) ||
        document.body.classList.contains('tienda-abierta');
    btn.classList.toggle('is-open', abierta);
    btn.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    const label = btn.querySelector('.btn-tienda-label');
    if (label) {
        const esEn = (window.idiomaJuego === 'en');
        const cerrado = esEn
            ? (label.getAttribute('data-en') || 'SHOP')
            : (label.getAttribute('data-es') || 'TIENDA');
        label.textContent = abierta ? (esEn ? 'CLOSE' : 'CERRAR') : cerrado;
    }
}
window.actualizarEstadoBotonTienda = actualizarEstadoBotonTienda;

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
    if (window._modoOnline && window._modoSpectador) return;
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

    if (window._modoOnline && window._modoSpectador) {
        document.body.classList.remove('ronda-sin-tienda');
        if (btnAbrirAccion) {
            btnAbrirAccion.disabled = true;
            btnAbrirAccion.style.opacity = '.45';
            btnAbrirAccion.title = 'No disponible en modo espectador';
            btnAbrirAccion.setAttribute('aria-hidden', 'false');
        }
        marcarExp(true);
        if (btnAdelantar) {
            btnAdelantar.disabled = true;
            btnAdelantar.setAttribute('aria-hidden', 'false');
        }
        return;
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
    // 🎁 Ronda 1 (también durante la tienda de recompensa PvE): los botones
    //    de TIENDA y +XP siguen ocultos; la tienda de recompensa se abre sola
    //    y los botones aparecen a partir de la ronda 2.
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

    // El estado de bloqueo es independiente de la visibilidad de la tienda.
    // Se reinicia al empezar partida (main.js) — no al abrir/cerrar la tienda.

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

            if (fase <= 1 && window.modoCreativo !== true) {
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`🔒 No hay tienda que bloquear en la ronda 1`, 'info');
                }
                return;
            }

            // toggleLockTienda() alterna el estado lógico y llama a
            // actualizarBotonCandado(), que sincroniza icono, color y tooltip.
            // No renueva la tienda, no consume oro y no repinta el tablero.
            if (typeof toggleLockTienda === 'function') {
                toggleLockTienda();
            } else {
                console.error('❌ toggleLockTienda no está definida. ¿tienda.js cargó bien?');
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`❌ Error: no se pudo bloquear la tienda`, 'error');
                }
            }
        });
        // Estado inicial sincronizado con el estado real
        actualizarBotonCandado();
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

            // Una simple pulsación/click sobre una carta del tablero o del
            // banquillo (sin arrastre) NO cierra la tienda: el cierre por
            // interacción llega cuando el arrastre empieza de verdad
            // (ver dragDrop.js → cerrarTiendaPorInteraccion).
            if (e.target.closest && e.target.closest('#playerBoard, #banquilloGrid')) return;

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
        if (typeof atajoCoincide === 'function' && atajoCoincide(e, 'xp')) {
            if (typeof adelantarNivel === 'function') {
                adelantarNivel();
                e.preventDefault();
            }
            return;
        }

        // Tienda (tecla configurable; T sigue funcionando)
        if (key === 't' || (typeof atajoCoincide === 'function' && atajoCoincide(e, 'tienda'))) {
            if (!combatiendo) {
                toggleTienda();
                e.preventDefault();
            }
            return;
        }

        // Reroll (tecla configurable)
        if (typeof atajoCoincide === 'function' && atajoCoincide(e, 'reroll')) {
            if (!tiendaAbierta) return;
            refrescarTiendaIndependiente();
            e.preventDefault();
            return;
        }

        // Panel de datos (tecla configurable)
        if (typeof atajoCoincide === 'function' && atajoCoincide(e, 'datos')) {
            if (tiendaAbierta) return;
            if (typeof cartaAbierta !== 'undefined' && cartaAbierta) return;
            if (typeof window.togglePanelDatosCombate === 'function') {
                window.togglePanelDatosCombate();
                e.preventDefault();
            }
            return;
        }

        // C combate; si la tienda está abierta, la cierra y combate
        if (typeof atajoCoincide === 'function' && atajoCoincide(e, 'combatir')) {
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

    // La silueta asimétrica se redibuja si cambia el tamaño del panel
    // (repintado de cartas, cambio de resolución, etc.).
    if (window.ResizeObserver) {
        const modalObs = document.querySelector('#tiendaOverlay .tienda-modal');
        if (modalObs) {
            new ResizeObserver(function () {
                if (tiendaAbierta) actualizarSiluetaTienda();
            }).observe(modalObs);
        }
    }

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
