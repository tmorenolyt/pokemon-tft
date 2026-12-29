// ============================================================
// MAIN · CARTA
// Extraído de js/main.js (sin cambios de lógica).
// ============================================================

function getMovimientosPokemon(nombre) {
    if (window.MOVIMIENTOS_POKEMON && window.MOVIMIENTOS_POKEMON[nombre]) return window.MOVIMIENTOS_POKEMON[nombre];
    return [{ nombre: "⚔️ Ataque Rápido", tipo: "⚪ Normal" }, { nombre: "💥 Golpe Fuerte", tipo: "⚪ Normal" }];
}

function getDescripcionMovimiento(nombreMovimiento, iconoKey) {
    // Las variantes comparten nombre visible pero tienen iconoKey propio
    // ("Bola Voltio 2", "Bomba Lodo 2"...). Se busca primero la variante.
    if (iconoKey && window.movimientosInfo && window.movimientosInfo[iconoKey]) return window.movimientosInfo[iconoKey];
    if (window.movimientosInfo && window.movimientosInfo[nombreMovimiento]) return window.movimientosInfo[nombreMovimiento];
    return null;
}

function limpiarNombreMovimiento(nombre) {
    if (!nombre) return '';
    return nombre.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ-]/g, '').trim();
}

function seleccionarMovimientoCarta(index) {
    movimientoSeleccionadoIndex = index;
    renderDetalleHabilidadCarta();
    playButtonSound();
}

// Compatibilidad con llamadas antiguas
function actualizarDescripcionMovimiento() {
    renderDetalleHabilidadCarta();
}

// ============================================================
// 🆕 PANEL DE DETALLE DE LA CARTA
// Se abre al pulsar el botón de MOVIMIENTO o DEFINITIVA.
// ============================================================
function verHabilidadCarta(cual) {
    if (!cartaUnidadActual) return;
    if (cual === 'movimiento' && cartaHabilidadVista === cual) {
        cerrarDetalleHabilidadCarta();
        return;
    }
    cerrarMoverObjeto();
    cartaHabilidadVista = cual;
    ventanaMovsAbierta = false; // la ventanita de movimientos se cierra
    recomendacionesCartaAbiertas = false;
    if (cual === 'movimiento' && cartaUnidadActual) {
        // Al abrir, se muestra el movimiento que tiene activo
        movimientoSeleccionadoIndex = (cartaUnidadActual.movimientoActivo === 'secundario' && getMovimientosPokemon(cartaUnidadActual.pokemon.nombre)[1]) ? 1 : 0;
    }
    renderDetalleHabilidadCarta();
    renderVentanaMovimientos();
    playButtonSound();
}
window.verHabilidadCarta = verHabilidadCarta;

// ============================================================
// 🆕 SELECTOR PEQUEÑO CON LOS DOS MOVIMIENTOS

// ============================================================
function elegirMovimientoMini(tipo) {
    if (!cartaUnidadActual) return;
    const esCreativo = window.modoCreativo === true;
    // ⛔ No se puede cambiar el movimiento en mitad de un combate ni en la
    // ficha de un rival: la ficha en combate es solo para consultar.
    // 🧪 En modo creativo sí se permite: ambos equipos y también en combate.
    if (!esCreativo && typeof combatiendo !== 'undefined' && combatiendo) {
        addConsoleMessage('⛔ No puedes cambiar el movimiento durante el combate', 'error');
        return;
    }
    if (!esCreativo && (cartaTipoUbicacion === 'enemigo' || cartaTipoUbicacion === 'enemigoBanquillo')) return;
    const unidad = cartaUnidadActual;
    if ((unidad.movimientoActivo || 'principal') === tipo) return;
    if (tipo === 'secundario' && !getMovimientosPokemon(unidad.pokemon.nombre)[1]) return;
    if (!esCreativo && tipo === 'secundario' && !(unidad.movSecundarioDesbloqueado || unidad.nivel >= 2)) {
        addConsoleMessage(`❌ ${unidad.pokemon.nombre} necesita ser 2★ para cambiar de movimiento`, 'error');
        return;
    }
    const detalleAbierto = cartaHabilidadVista;
    const ventanaAbierta = ventanaMovsAbierta;
    const recomendacionesAbiertas = recomendacionesCartaAbiertas;
    const enCombate = typeof combatiendo !== 'undefined' && combatiendo;
    if (typeof cambiarMovimientoActivo === 'function' && cambiarMovimientoActivo(unidad, tipo)) {
        abrirCarta(cartaTipoUbicacion, cartaIndiceUbicacion);
        if (detalleAbierto === 'movimiento') {
            movimientoSeleccionadoIndex = (tipo === 'secundario') ? 1 : 0;
            verHabilidadCarta('movimiento');
        } else if (ventanaAbierta) {
            verMovimientosCarta();
        } else if (recomendacionesAbiertas) {
            verRecomendacionesCarta();
        }
        // En combate no se repinta el tablero completo: destruiría la vista del
        // combate en curso (el cambio ya está aplicado a la unidad y su clon).
        if (typeof renderizar === 'function' && !enCombate) renderizar();
        playButtonSound();
    }
}
window.elegirMovimientoMini = elegirMovimientoMini;

function cerrarDetalleHabilidadCarta() {
    cartaHabilidadVista = null;
    renderDetalleHabilidadCarta();
    playButtonSound();
}
window.cerrarDetalleHabilidadCarta = cerrarDetalleHabilidadCarta;

function renderDetalleHabilidadCarta() {
    const cont = document.getElementById('cartaDetalleHabilidad');
    if (!cont) return;

    // En móvil el detalle sustituye a la ficha (clase en el contenedor)
    const caja = cont.closest('.carta-contenido');
    if (caja) caja.classList.toggle('abierto-detalle', !!cartaHabilidadVista || ventanaMovsAbierta || recomendacionesCartaAbiertas);

    // Marcar el botón activo (si hay detalle abierto)
    document.querySelectorAll('#cartaPanel .carta-hab').forEach(function (t) {
        const abierto = (t.dataset.hab === 'movimiento' && !!ventanaMovsAbierta) ||
            (!!cartaHabilidadVista && t.dataset.hab === cartaHabilidadVista);
        t.classList.toggle('activa', abierto);
        if (t.dataset.hab === 'movimiento') t.setAttribute('aria-expanded', String(abierto));
    });

    if (!cartaHabilidadVista || !cartaUnidadActual) {
        cont.style.display = 'none';
        cont.innerHTML = '';
        return;
    }

    const unidad = cartaUnidadActual;
    const pokemon = unidad.pokemon;

    // ---------- MOVIMIENTO ----------
    if (cartaHabilidadVista === 'movimiento') {
        const movimientos = getMovimientosPokemon(pokemon.nombre);
        const esSec = movimientoSeleccionadoIndex === 1 && !!movimientos[1];
        const movData = movimientos[esSec ? 1 : 0] || movimientos[0];
        const nombre = limpiarNombreMovimiento(movData ? movData.nombre : '');
        const desc = movData ? getDescripcionMovimiento(nombre, movData.iconoKey) : null;
        const clave = movData && movData.iconoKey ? movData.iconoKey : nombre;
        const ico = typeof getIconoMovimientoHtml === 'function' ? getIconoMovimientoHtml(clave, 64) : '⚔️';
        const activo = (esSec ? 'secundario' : 'principal') === (unidad.movimientoActivo || 'principal');
        const bloqueado = (window.modoCreativo !== true) && esSec && !(unidad.movSecundarioDesbloqueado || (unidad.nivel >= 2));
        const tipoTxt = desc ? ((typeof tTipo === 'function') ? tTipo(desc.tipo) : desc.tipo) : '';

        cont.style.display = 'flex';
        cont.innerHTML = `
            <div class="detalle-cab">
                <div class="detalle-ico">${ico}</div>
                <div class="detalle-titulos">
                    <div class="detalle-nombre">${nombre}</div>
                    <div class="detalle-sub">
                        ${desc ? getIconoTipo(desc.tipo) + ' ' + tipoTxt : ''}
                        ${desc ? '<span class="detalle-sep">·</span> 🎯 ' + desc.alcance : ''}
                    </div>
                </div>
                <button type="button" class="detalle-cerrar" onclick="cerrarDetalleHabilidadCarta()" title="Cerrar">✕</button>
            </div>

            <div class="detalle-desc">${desc ? desc.descripcion : 'Sin descripción disponible.'}</div>

            <div class="detalle-pie">
                <button class="btn-activar-move" ${activo || bloqueado ? 'disabled' : ''}
                    onclick="activarMovimientoDesdeCarta('${esSec ? 'secundario' : 'principal'}')">
                    ${activo ? '✓ Movimiento activo' : (bloqueado ? '🔒 Requiere 2★' : '⭐ Usar este movimiento')}
                </button>
            </div>
        `;
        return;
    }

    // ---------- DEFINITIVA ----------
    const ultiData = window.ULTIS_POKEMON && window.ULTIS_POKEMON[pokemon.nombre];
    const tieneDisco = unidad.tieneDiscoUlti || false;
    const lista = unidad.ultiLista || false;
    const bloqueada = !tieneDisco || !ultiData;
    const carga = ultiData ? Math.min(unidad.ultiCarga || 0, ultiData.carga) : 0;
    const icoU = ultiData && typeof getIconoMovimientoHtml === 'function'
        ? getIconoMovimientoHtml(ultiData.iconoKey || ultiData.nombre, 64)
        : '⚡';

    cont.style.display = 'flex';
    cont.innerHTML = `
        <div class="detalle-cab">
            <div class="detalle-ico ${bloqueada ? 'atenuado' : ''}">${icoU}</div>
            <div class="detalle-titulos">
                <div class="detalle-nombre">${ultiData ? ultiData.nombre : 'Sin definitiva'}</div>
                <div class="detalle-sub">DEFINITIVA
                    <span class="detalle-estado ${bloqueada ? 'bloq' : (lista ? 'listo' : 'cargando')}">${bloqueada ? '🔒 BLOQUEADA' : (lista ? '¡LISTA!' : 'CARGANDO…')}</span>
                </div>
            </div>
            <button type="button" class="detalle-cerrar" onclick="cerrarDetalleHabilidadCarta()" title="Cerrar">✕</button>
        </div>

        <div class="detalle-desc">${ultiData ? ultiData.descripcion : 'Necesita un Disco Definitivo para desbloquearse.'}</div>

        ${ultiData ? `
        <div class="ulti-bar-wrapper">
            <div class="ulti-bar-container"><div class="ulti-bar-fill" style="width: ${lista ? '100%' : (bloqueada ? '0%' : (carga / ultiData.carga * 100))}%"></div></div>
            <span class="ulti-bar-text">${carga}/${ultiData.carga}</span>
        </div>` : ''}

        ${bloqueada ? '<div class="detalle-nota">💿 Equipa un Disco Definitivo para desbloquearla.</div>' : ''}
    `;
}
window.renderDetalleHabilidadCarta = renderDetalleHabilidadCarta;

// ============================================================
// 🆕 VENTANITA CON LOS DOS MOVIMIENTOS
// Se despliega al pulsar el movimiento grande y
// muestra los dos movimientos (el activo marcado en amarillo).
// ============================================================
function verMovimientosCarta() {
    if (!cartaUnidadActual) return;
    // El mismo botón abre y cierra la ventanita (toggle)
    if (ventanaMovsAbierta) {
        cerrarVentanaMovimientos();
        return;
    }
    cerrarMoverObjeto();
    ventanaMovsAbierta = true;
    recomendacionesCartaAbiertas = false;
    cartaHabilidadVista = null; // el detalle de una sola habilidad se cierra
    renderDetalleHabilidadCarta();
    renderVentanaMovimientos();
    playButtonSound();
}
window.verMovimientosCarta = verMovimientosCarta;

function cerrarVentanaMovimientos() {
    ventanaMovsAbierta = false;
    recomendacionesCartaAbiertas = false;
    renderDetalleHabilidadCarta();
    renderVentanaMovimientos();
    playButtonSound();
}
window.cerrarVentanaMovimientos = cerrarVentanaMovimientos;

function renderVentanaMovimientos() {
    const cont = document.getElementById('cartaMovsVentana');
    if (!cont) return;

    // El botón de objetos ahora indica si están abiertas las recomendaciones.
    const btn = document.querySelector('#cartaPanel .carta-equipo-btn');
    if (btn) {
        btn.classList.toggle('activa', recomendacionesCartaAbiertas);
        btn.setAttribute('aria-expanded', String(recomendacionesCartaAbiertas));
    }

    if (cont.classList) cont.classList.toggle('carta-recomendaciones', recomendacionesCartaAbiertas);
    if (recomendacionesCartaAbiertas && cartaUnidadActual) {
        renderRecomendacionesCarta(cont);
        return;
    }

    if (!ventanaMovsAbierta || !cartaUnidadActual) {
        cont.style.display = 'none';
        cont.innerHTML = '';
        return;
    }

    const unidad = cartaUnidadActual;
    const movimientos = getMovimientosPokemon(unidad.pokemon.nombre);
    const activo = unidad.movimientoActivo || 'principal';
    const nivel = unidad.nivel || 1;

    const tarjeta = (md, idx) => {
        if (!md) return '';
        const tipo = idx === 0 ? 'principal' : 'secundario';
        const n = limpiarNombreMovimiento(md.nombre);
        const desc = getDescripcionMovimiento(n, md.iconoKey);
        const ico = typeof getIconoMovimientoHtml === 'function' ? getIconoMovimientoHtml(md.iconoKey || n, 44) : '⚔️';
        const esActivo = activo === tipo;
        const bloq = (window.modoCreativo !== true) && tipo === 'secundario' && !(unidad.movSecundarioDesbloqueado || nivel >= 2);
        const tipoTxt = desc ? ((typeof tTipo === 'function') ? tTipo(desc.tipo) : desc.tipo) : '';
        return `<div class="cmv-card${esActivo ? ' activa' : ''}${bloq ? ' bloqueada' : ''}">
            ${esActivo ? '<span class="cmv-tag">EN USO</span>' : (bloq ? '<span class="cmv-tag bloqueada">2\u2605</span>' : '')}
            <div class="cmv-cab">
                <span class="cmv-ico">${ico}</span>
                <div class="cmv-tits">
                    <span class="cmv-nombre">${n}</span>
                    <span class="cmv-sub">${desc ? getIconoTipo(desc.tipo) + ' ' + tipoTxt + ' · 🎯 ' + desc.alcance : ''}</span>
                </div>
            </div>
            <div class="cmv-desc">${desc ? desc.descripcion : 'Sin descripción disponible.'}</div>
        </div>`;
    };

    let lista = '';
    movimientos.forEach((md, i) => { lista += tarjeta(md, i); });

    cont.style.display = 'flex';
    cont.innerHTML = `
        <div class="cmv-cab-panel">
            <span class="cmv-titulo">MOVIMIENTOS</span>
            <button type="button" class="detalle-cerrar" onclick="cerrarVentanaMovimientos()" title="Cerrar">✕</button>
        </div>
        <div class="cmv-lista">${lista}</div>
    `;
}
window.renderVentanaMovimientos = renderVentanaMovimientos;

// Objetos recomendados: consulta de la misma lista de prioridades que usa la CPU.
// No equipa, compra ni reserva objetos. Comparte el espacio lateral de movimientos.
let recomendacionesCartaAbiertas = false;
let objetoRecomendadoIndex = 0;

function getRecomendacionesFicha(pokemon) {
    if (!pokemon || typeof getObjetosRecomendados !== 'function' || typeof OBJETOS === 'undefined') return [];
    const nombres = getObjetosRecomendados(pokemon) || [];
    // Compatibilidad visual con un alias de la lista antigua. No cambia la IA.
    const claves = nombres.map(n => n === 'Gafas de Elección' ? 'Gafas Elección' : n);
    return [...new Set(claves)].filter(n => Object.prototype.hasOwnProperty.call(OBJETOS, n)).slice(0, 4);
}

function verRecomendacionesCarta() {
    if (!cartaUnidadActual) return;
    if (recomendacionesCartaAbiertas) {
        cerrarVentanaMovimientos();
        return;
    }
    cerrarMoverObjeto();
    ventanaMovsAbierta = false;
    cartaHabilidadVista = null;
    recomendacionesCartaAbiertas = true;
    objetoRecomendadoIndex = 0;
    renderDetalleHabilidadCarta();
    renderVentanaMovimientos();
    playButtonSound();
}
window.verRecomendacionesCarta = verRecomendacionesCarta;

function seleccionarObjetoRecomendadoCarta(indice) {
    if (!recomendacionesCartaAbiertas || !cartaUnidadActual) return;
    const nombres = getRecomendacionesFicha(cartaUnidadActual.pokemon);
    if (!Number.isInteger(indice) || indice < 0 || indice >= nombres.length) return;
    objetoRecomendadoIndex = indice;
    renderVentanaMovimientos();
}
window.seleccionarObjetoRecomendadoCarta = seleccionarObjetoRecomendadoCarta;

function renderRecomendacionesCarta(cont) {
    const unidad = cartaUnidadActual;
    const nombres = getRecomendacionesFicha(unidad.pokemon);
    const seleccionado = nombres[objetoRecomendadoIndex] || nombres[0];
    const lista = nombres.map((nombre, i) => {
        const dato = OBJETOS[nombre];
        const equipada = (unidad.objetos || []).includes(nombre);
        const activo = nombre === seleccionado;
        const icono = dato.emoji && dato.emoji.includes('.webp')
            ? `<img src="${dato.emoji}" alt="" draggable="false">`
            : `<span>${dato.emoji || '📦'}</span>`;
        return `<button type="button" class="cor-item${activo ? ' activa' : ''}" aria-pressed="${activo}"
            onclick="seleccionarObjetoRecomendadoCarta(${i})" title="${nombre}">
            <span class="cor-icono">${icono}${equipada ? '<span class="cor-equipado" aria-label="Equipado">✓</span>' : ''}</span>
            <span class="cor-nombre">${nombre}</span>
        </button>`;
    }).join('');
    cont.style.display = 'flex';
    cont.innerHTML = `
        <div class="cmv-cab-panel">
            <span class="cmv-titulo">OBJETOS RECOMENDADOS</span>
            <button type="button" class="detalle-cerrar" onclick="cerrarVentanaMovimientos()" title="Cerrar">✕</button>
        </div>
        ${lista ? `<div class="cor-lista">${lista}</div>
            <div class="cor-detalle" aria-live="polite">
                <strong>${seleccionado}</strong>
                <span>${OBJETOS[seleccionado].descripcion}</span>
            </div>` : '<div class="cor-detalle">No hay objetos recomendados para este Pokémon.</div>'}
    `;
}


// 📦 Objeto equipado seleccionado en la ficha para moverlo a otro Pokémon.
// null = no hay ninguno elegido (la ventana de "mover a…" está cerrada).
let objetoMovibleIndex = null;

function abrirCarta(tipo, indice) {
    objetoMovibleIndex = null;
    // 🧩 Si el panel de sinergias tiene una sinergia abierta (p. ej. Planta),
    // al abrir la ficha de un Pokémon se cierra ese detalle: en PC solo se
    // oculta la sinergia seleccionada y en móvil se cierra el panel completo.
    if (typeof window.cerrarSinergiasAlMover === 'function') {
        try { window.cerrarSinergiasAlMover(); } catch (e) { }
    }
    if (typeof cartaSinergiaAbierta !== 'undefined' && cartaSinergiaAbierta) {
        if (typeof cerrarCartaSinergia === 'function') cerrarCartaSinergia();
    }
    if (typeof panelDatosCombateAbierto !== 'undefined' && panelDatosCombateAbierto) {
        if (typeof cerrarPanelDatosCombate === 'function') cerrarPanelDatosCombate();
    }

    let unidad = null;
    if (tipo === 'tablero') unidad = tablero[indice];
    else if (tipo === 'banquillo') unidad = banquillo[indice];
    else if (tipo === 'enemigo') unidad = enemyBoard[indice];
    else if (tipo === 'enemigoBanquillo') unidad = enemyBanquillo[indice];
    if (!unidad) { addConsoleMessage('❌ No hay Pokémon en esa posición', 'error'); return; }

    cartaUnidadActual = unidad;
    cartaTipoUbicacion = tipo;
    cartaIndiceUbicacion = indice;
    cartaAbierta = true;
    movimientoSeleccionadoIndex = 0;
    cartaHabilidadVista = null; // el detalle siempre empieza cerrado
    ventanaMovsAbierta = false;  // la ventanita de movimientos también
    recomendacionesCartaAbiertas = false;

    const panel = document.getElementById('cartaPanel');
    if (!panel) return;
    const pokemon = unidad.pokemon;
    const nivelUnidad = unidad.nivel || 1;
    const secundarioDesbloqueado = unidad.movSecundarioDesbloqueado || (nivelUnidad >= 2);

    // ==========================================
    // CONSTRUIR HTML DE LA CARTA
    // ==========================================

    // 1. Cabecera
    let estrellasHtml = `<img src="${getEstrellasUrl(nivelUnidad)}" alt="${nivelUnidad}★" draggable="false" style="height: 28px; vertical-align: middle; margin-left: 2px;">`;
    let nombreMostrar = (unidad.esShiny ? '✨ ' : '') + pokemon.nombre;

    // 💰 Valor de la unidad: coste base × copias (1★ ×1, 2★ ×3, 3★ ×9).
    // Es el mismo número que da al venderla y el oro invertido en ella.
    // Antes se mostraba solo el coste base (una fusión Trevenant 2★ salía "1").
    const costeBaseCarta = unidad.costeOriginal || pokemon.coste || 1;
    const multiplicadorValor = nivelUnidad >= 3 ? 9 : (nivelUnidad === 2 ? 3 : 1);
    const costeNum = costeBaseCarta * multiplicadorValor;

    let html = `<div class="carta-ficha">
        <div class="carta-header">
            <div style="display:flex; align-items:center; gap:8px;">
                <h2 class="carta-nombre">${nombreMostrar}</h2>
                ${estrellasHtml}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
                <div class="carta-coste" title="Valor: ${costeNum} oro (coste base ${costeBaseCarta} × ${multiplicadorValor} · ${nivelUnidad}★)">
                    <img src="assets/icons/moneda.webp" alt="💰" draggable="false" style="width:24px;height:24px;object-fit:contain;">
                    ${costeNum}
                </div>
                <button class="carta-cerrar" onclick="cerrarCarta()" title="Cerrar (Esc)">✕</button>
            </div>
        </div>
    `;

    // 2. Tipos
    html += `<div class="carta-tipos-clase">`;
    if (pokemon.tipos) {
        pokemon.tipos.forEach(tipoNom => {
            const colorFondo = getColorTipo(tipoNom);
            html += `<span class="carta-tipo" data-tipo="${tipoNom}" style="background-color:${colorFondo}; color:${tipoNom === 'Veneno' || tipoNom === 'Siniestro' ? '#fff' : '#000'}">
                ${getIconoTipo(tipoNom)} ${(typeof tTipo === 'function') ? tTipo(tipoNom) : tipoNom}
            </span>`;
        });
    }
    if (pokemon.clase) {
        html += `<span class="carta-clase-integrada" style="background: rgba(0,0,0,0.4); color: #fff; border: 1px solid #4a6a8a;">
            ${getIconoClase(pokemon.clase)} ${(typeof tClase === 'function') ? tClase(pokemon.clase) : pokemon.clase}
        </span>`;
    }
    html += `</div>`;

    // 3. Stats Grid
    let hpVal = unidad.maxHp || pokemon.hp || 0;
    let ataqueVal = unidad.ataque || pokemon.ataque || 0;
    let spAtkVal = unidad.ataqueEspecial || pokemon.spAttack || 0;
    let defensaVal = unidad.defensa || pokemon.defense || 0;
    let spDefensaVal = unidad.defensaEspecial || pokemon.spDefense || 0;
    let velocidadVal = unidad.velocidadAtaque || pokemon.attackSpeed || 0.8;
    let rangoVal = (typeof obtenerRangoAtaque === 'function') ? obtenerRangoAtaque(unidad) : 1;
    let critVal = ((pokemon.critRate || 0.25) * 100).toFixed(0) + '%';

    html += `
        <div class="carta-stats">
            <div class="carta-stat"><span class="stat-icon">❤️</span><span class="stat-value">${Math.round(hpVal)}</span><span class="stat-label">PS</span></div>
            <div class="carta-stat"><span class="stat-icon">⚔️</span><span class="stat-value">${Math.round(ataqueVal)}</span><span class="stat-label">Ataque</span></div>
            <div class="carta-stat"><span class="stat-icon">🔮</span><span class="stat-value">${Math.round(spAtkVal)}</span><span class="stat-label">At. Esp.</span></div>
            <div class="carta-stat"><span class="stat-icon">💨</span><span class="stat-value">${Math.round(velocidadVal * 100) / 100}</span><span class="stat-label">Vel. Ataque</span></div>
            <div class="carta-stat"><span class="stat-icon">🛡️</span><span class="stat-value">${Math.round(defensaVal)}</span><span class="stat-label">Defensa</span></div>
            <div class="carta-stat"><span class="stat-icon">✨</span><span class="stat-value">${Math.round(spDefensaVal)}</span><span class="stat-label">Def. Esp.</span></div>
            <div class="carta-stat"><span class="stat-icon">🎯</span><span class="stat-value">${rangoVal}</span><span class="stat-label">Rango</span></div>
            <div class="carta-stat"><span class="stat-icon">💥</span><span class="stat-value">${critVal}</span><span class="stat-label">Crítico</span></div>
        </div>
    `;

    // ==========================================================
    // 4. ACCIONES: dos columnas, como en las referencias de TFT
    //    · Izquierda: botón MOVIMIENTO + los dos movimientos pequeños
    //    · Derecha: botón DEFINITIVA + los 2 objetos equipados y el
    //      botón que despliega la ventanita de los dos movimientos.
    // ==========================================================
    const movimientos = getMovimientosPokemon(pokemon.nombre);
    const idxMovActivo = (unidad.movimientoActivo === 'secundario' && movimientos[1]) ? 1 : 0;
    const movActivoData = movimientos[idxMovActivo] || movimientos[0];
    const movActivoNombre = limpiarNombreMovimiento(movActivoData ? movActivoData.nombre : '');
    const movActivoIcono = movActivoData && typeof getIconoMovimientoHtml === 'function'
        ? getIconoMovimientoHtml(movActivoData.iconoKey || movActivoNombre, 52)
        : '⚔️';

    const ultiData = window.ULTIS_POKEMON && window.ULTIS_POKEMON[pokemon.nombre];
    const ultiTieneDisco = unidad.tieneDiscoUlti || false;
    const ultiLista = unidad.ultiLista || false;
    const ultiBloqueada = !ultiTieneDisco || !ultiData;
    const ultiNombre = ultiData ? ultiData.nombre : 'Sin definitiva';
    const ultiIcono = ultiData && typeof getIconoMovimientoHtml === 'function'
        ? getIconoMovimientoHtml(ultiData.iconoKey || ultiData.nombre, 52)
        : '⚡';

    // --- Mini selector de los dos movimientos (el activo en amarillo) ---
    const miniMovHtml = (md, tipo) => {
        if (!md) return '';
        const n = limpiarNombreMovimiento(md.nombre);
        const ico2 = typeof getIconoMovimientoHtml === 'function' ? getIconoMovimientoHtml(md.iconoKey || n, 26) : '⚔️';
        const activo = (unidad.movimientoActivo || 'principal') === tipo;
        const bloq = (window.modoCreativo !== true) && tipo === 'secundario' && !(unidad.movSecundarioDesbloqueado || nivelUnidad >= 2);
        return `<button type="button" class="carta-mov-mini${activo ? ' activo' : ''}${bloq ? ' bloqueado' : ''}" data-mov="${tipo}" onclick="elegirMovimientoMini('${tipo}')" title="${n}">
            <span class="carta-mov-mini-ico">${ico2}${bloq ? '<span class="carta-mov-mini-lock">🔒</span>' : ''}</span>
            <span class="carta-mov-mini-nombre">${n}</span>
        </button>`;
    };

    // --- Dos huecos de objeto (la definitiva ya tiene su propio hueco) ---
    const objetosNormales = [];
    let discoEquipado = null;
    if (unidad.objetos) {
        unidad.objetos.forEach((obj, idx) => {
            const data = OBJETOS[obj];
            if (!data) return;
            if (data.efecto && data.efecto.esDiscoUlti) { discoEquipado = { obj, data, idx }; return; }
            objetosNormales.push({ obj, data, idx });
        });
    }
    let objetosHtml = '';
    for (let i = 0; i < 2; i++) {
        if (i < objetosNormales.length) {
            const { obj, data, idx } = objetosNormales[i];
            const iconoHtml = (data.emoji && data.emoji.includes('.webp')) ? `<img src="${data.emoji}" class="objeto-icon">` : data.emoji || '📦';
            // 🖱️ Clic en un objeto equipado: elegir otro Pokémon al que moverlo.
            objetosHtml += `<div class="carta-objeto-item ocupado movible" data-obj-index="${idx}" title="${obj}: ${data.descripcion} — Clic para moverlo a otro Pokémon" onclick="abrirMoverObjeto(${idx})">${iconoHtml}<span class="carta-obj-mover" aria-hidden="true">⇄</span></div>`;
        } else {
            objetosHtml += `<div class="carta-objeto-item vacio" title="Objeto vacío">▢</div>`;
        }
    }
    // Hueco de la definitiva: mismo estilo de hueco de objeto, debajo del
    // botón de la definitiva (con el disco si lo lleva equipado).
    let discoHtml = '';
    if (discoEquipado) {
        const d = discoEquipado.data;
        const iconoDisco = (d.emoji && d.emoji.includes('.webp')) ? `<img src="${d.emoji}" class="objeto-icon">` : d.emoji || '💿';
        discoHtml = `<div class="carta-objeto-item ocupado disco movible" data-obj-index="${discoEquipado.idx}" title="${discoEquipado.obj}: ${d.descripcion} — Clic para moverlo a otro Pokémon" onclick="abrirMoverObjeto(${discoEquipado.idx})">${iconoDisco}<span class="carta-obj-mover" aria-hidden="true">⇄</span></div>`;
    } else {
        discoHtml = `<div class="carta-objeto-item vacio disco" title="Disco Definitivo (definitiva)">💿</div>`;
    }

    // 4a. Objetos equipados justo debajo de las estadísticas, con el botón
    //     que despliega los objetos recomendados a su derecha.
    html += `
        <div class="carta-equipo">
            <div class="carta-objetos">${objetosHtml}</div>
            <button type="button" class="carta-equipo-btn" aria-controls="cartaMovsVentana" aria-expanded="false" onclick="verRecomendacionesCarta()" title="Objetos recomendados" aria-label="Objetos recomendados">☰</button>
        </div>
    `;

    // 4b. Dos columnas: movimiento + sus dos movimientos pequeños | definitiva
    //     + su hueco (el disco).
    html += `
        <div class="carta-acciones">
            <div class="carta-accion-col">
                <!-- Consultar ambos movimientos desde el icono grande. -->
                <button type="button" class="carta-hab carta-hab-movimiento" data-hab="movimiento" aria-controls="cartaMovsVentana" aria-expanded="false" onclick="verMovimientosCarta()" title="Ver los movimientos">
                    <span class="carta-hab-circulo">${movActivoIcono}</span>
                    <span class="carta-hab-nombre">${movActivoNombre}</span>
                    <span class="carta-hab-pie">MOVIMIENTO</span>
                </button>
                <div class="carta-movs-mini" id="cartaMovsMini">
                    ${miniMovHtml(movimientos[0], 'principal')}${miniMovHtml(movimientos[1], 'secundario')}
                </div>
            </div>
            <div class="carta-accion-col">
                <button type="button" class="carta-hab carta-hab-ulti${ultiBloqueada ? ' bloqueada' : (ultiLista ? ' lista' : '')}" data-hab="ulti" onclick="verHabilidadCarta('ulti')">
                    <span class="carta-hab-circulo">${ultiIcono}${ultiBloqueada ? '<span class="carta-hab-candado">🔒</span>' : ''}</span>
                    <span class="carta-hab-nombre">${ultiNombre}</span>
                    <span class="carta-hab-pie">DEFINITIVA</span>
                </button>
                <div class="carta-def-slot" id="cartaDefSlot">${discoHtml}</div>
            </div>
        </div>
    `;
    // ⚡ Stacks de Shock, justo debajo de los objetos equipados
    if (unidad.shockStacks > 0 && typeof shockStacksHtml === 'function') {
        const nShock = Math.min(unidad.shockStacks, 6);
        html += `<div class="carta-shock">
            <div class="carta-shock-label">⚡ SHOCK ${nShock}/6</div>
            <div class="shock-stacks shock-stacks-split shock-stacks-inline">${shockStacksSplitHtml(nShock)}</div>
        </div>`;
    }

    // Cerrar la ficha y dejar los huecos del detalle y de la ventanita
    // de movimientos (ambos ocultos hasta pulsar)
    html += `</div><div class="carta-detalle" id="cartaDetalleHabilidad" style="display:none"></div>`;
    html += `<div class="carta-movs-ventana" id="cartaMovsVentana" style="display:none"></div>`;
    // 📦 Ventana "mover objeto a…" (oculta hasta pulsar un objeto equipado)
    html += `<div class="carta-mover-obj" id="cartaMoverObjeto" style="display:none"></div>`;

    // Inyectar HTML
    const contenido = panel.querySelector('.carta-contenido');
    if (contenido) {
        contenido.innerHTML = html;
    } else {
        panel.innerHTML = `<div class="carta-contenido">${html}</div>`;
    }

    // Panel de detalle: cerrado hasta que se pulse una habilidad (o se
    // vuelve a pintar tras cambiar de movimiento).
    try { renderDetalleHabilidadCarta(); } catch (e) { }
    try { renderVentanaMovimientos(); } catch (e) { }

    panel.style.display = 'flex';
    panel.classList.add('visible');
    // Marca de tiempo: el "clic" que acompaña al doble toque que abre la
    // carta no debe cerrarla en el acto.
    window.cartaAbiertaTs = Date.now();

    // Click fuera para cerrar y reenviar click
    panel.onclick = function(e) {
        if (e.target !== panel) return;
        const x = e.clientX;
        const y = e.clientY;
        cerrarCarta();
        panel.style.pointerEvents = 'none';
        panel.style.display = 'none';
        const elementoDebajo = document.elementFromPoint(x, y);
        panel.style.pointerEvents = '';
        panel.style.display = 'none';
        if (!elementoDebajo) return;
        const celda = elementoDebajo.closest('.board-cell, .bank-cell');
        if (celda) {
            // En combate las casillas del tablero son clones: usar su unidad original.
            const tipo = celda.dataset.origTipo || celda.dataset.tipo;
            const indice = parseInt(celda.dataset.origIndice !== undefined ? celda.dataset.origIndice : celda.dataset.indice, 10);
            let tieneUnidad = false;
            if (tipo === 'tablero') tieneUnidad = !!(tablero[indice]);
            else if (tipo === 'banquillo') tieneUnidad = !!(banquillo[indice]);
            else if (tipo === 'enemigo') tieneUnidad = !!(enemyBoard[indice]);
            else if (tipo === 'enemigoBanquillo') tieneUnidad = !!(enemyBanquillo[indice]);
            if (tieneUnidad && !isNaN(indice) && typeof abrirCarta === 'function') {
                setTimeout(() => abrirCarta(tipo, indice), 10);
            }
        }
    };
}

function cerrarCarta() {
    const panel = document.getElementById('cartaPanel');
    if (!panel) return;
    objetoMovibleIndex = null;
    cartaAbierta = false;
    cartaUnidadActual = null;
    cartaTipoUbicacion = null;
    cartaIndiceUbicacion = null;
    cartaHabilidadVista = null;
    ventanaMovsAbierta = false;
    recomendacionesCartaAbiertas = false;
    panel.style.display = 'none';
    panel.classList.remove('visible');
    panel.onclick = null;
}

// ============================================================
// 📦 MOVER UN OBJETO EQUIPADO A OTRO POKÉMON (desde la ficha)
// ------------------------------------------------------------
// Al pulsar un objeto equipado en la carta se abre una ventana
// con los Pokémon de tu equipo (tablero + banco) que pueden
// llevarlo. Al elegir uno se transfiere el objeto ahí mismo, sin
// tener que arrastrar nada desde la casilla del tablero.
// ============================================================
function _ladoDeCarta(tipo) {
    return (tipo === 'enemigo' || tipo === 'enemigoBanquillo') ? 'enemigo' : 'jugador';
}

function _candidatosMoverObjeto(nombreObjeto, lado, tipoOrigen, indiceOrigen) {
    const lista = [];
    const esEnemigo = (lado === 'enemigo');
    const tab = esEnemigo ? (typeof enemyBoard !== 'undefined' ? enemyBoard : []) : (typeof tablero !== 'undefined' ? tablero : []);
    const ban = esEnemigo ? (typeof enemyBanquillo !== 'undefined' ? enemyBanquillo : []) : (typeof banquillo !== 'undefined' ? banquillo : []);
    const tipoTab = esEnemigo ? 'enemigo' : 'tablero';
    const tipoBan = esEnemigo ? 'enemigoBanquillo' : 'banquillo';
    const anadir = (u, tipo, indice) => {
        if (!u || !u.pokemon) return;
        if (tipo === tipoOrigen && indice === indiceOrigen) return;
        if (typeof window.puedeEquiparObjeto === 'function' && !window.puedeEquiparObjeto(u, nombreObjeto)) return;
        lista.push({ u, tipo, indice });
    };
    (tab || []).forEach((u, i) => anadir(u, tipoTab, i));
    (ban || []).forEach((u, i) => anadir(u, tipoBan, i));
    return lista;
}

function renderMoverObjeto() {
    const cont = document.getElementById('cartaMoverObjeto');
    if (!cont) return;
    const u = cartaUnidadActual;
    if (objetoMovibleIndex === null || !u || !u.objetos || !u.objetos[objetoMovibleIndex]) {
        cont.style.display = 'none';
        cont.innerHTML = '';
        return;
    }
    const nombreObjeto = u.objetos[objetoMovibleIndex];
    const objData = (typeof OBJETOS !== 'undefined' && OBJETOS[nombreObjeto]) ? OBJETOS[nombreObjeto] : {};
    const lado = _ladoDeCarta(cartaTipoUbicacion);
    const candidatos = _candidatosMoverObjeto(nombreObjeto, lado, cartaTipoUbicacion, cartaIndiceUbicacion);

    const iconoObj = (objData.emoji && objData.emoji.includes('.webp'))
        ? `<img class="cmo-icono" src="${objData.emoji}" alt="" draggable="false">`
        : `<span class="cmo-icono-emoji">${objData.emoji || '📦'}</span>`;

    const itemsHtml = candidatos.map(c => {
        const cu = c.u;
        const sid = cu.pokemon.spriteId || cu.pokemon.id;
        const spr = (typeof getSpriteUrlEstatico === 'function')
            ? getSpriteUrlEstatico(sid, cu.pokemon.nombre, false)
            : getSpriteUrlWebp(sid, cu.pokemon.nombre, false);
        const sprFallback = (typeof getSpriteUrlAnimado === 'function')
            ? getSpriteUrlAnimado(sid, cu.pokemon.nombre, false)
            : getSpriteUrl(sid, cu.pokemon.nombre, false);
        const estrellas = '★'.repeat(Math.max(1, Math.min(3, cu.nivel || 1)));
        const zona = (c.tipo === 'tablero' || c.tipo === 'enemigo') ? 'Tablero' : 'Banco';
        return `<button type="button" class="cmo-item" onclick="moverObjetoAUnidad('${c.tipo}', ${c.indice})" title="${cu.pokemon.nombre} (${zona})">
            <img class="cmo-sprite" src="${spr}" alt="" draggable="false" onerror="this.onerror=null;this.src='${sprFallback}'">
            <span class="cmo-nombre">${cu.pokemon.nombre}</span>
            <span class="cmo-est">${estrellas}</span>
            <span class="cmo-zona">${zona}</span>
        </button>`;
    }).join('');

    cont.innerHTML = `
        <div class="cmo-cab">
            ${iconoObj}
            <span class="cmo-titulo">Mover objeto</span>
            <button type="button" class="detalle-cerrar" onclick="cerrarMoverObjeto()" title="Cerrar">✕</button>
        </div>
        ${candidatos.length
            ? `<div class="cmo-lista">${itemsHtml}</div>`
            : `<div class="cmo-vacio">Ningún otro Pokémon puede llevar este objeto.</div>`}
        <button type="button" class="cmo-baul" onclick="devolverObjetoSegunFicha()">↩ Devolver al baúl</button>
    `;
    cont.style.display = 'flex';
}

function abrirMoverObjeto(indexObjeto) {
    if (!cartaUnidadActual) return;
    if (typeof combatiendo !== 'undefined' && combatiendo) return;
    if (cartaTipoUbicacion === 'enemigo' || cartaTipoUbicacion === 'enemigoBanquillo') return;
    if (!cartaUnidadActual.objetos || !cartaUnidadActual.objetos[indexObjeto]) return;
    // Si se pulsa el mismo objeto que ya estaba abierto, se cierra.
    if (objetoMovibleIndex === indexObjeto) {
        cerrarMoverObjeto();
        return;
    }
    ventanaMovsAbierta = false;
    recomendacionesCartaAbiertas = false;
    cartaHabilidadVista = null;
    renderDetalleHabilidadCarta();
    renderVentanaMovimientos();
    objetoMovibleIndex = indexObjeto;
    renderMoverObjeto();
    if (typeof playButtonSound === 'function') playButtonSound();
}
window.abrirMoverObjeto = abrirMoverObjeto;

function cerrarMoverObjeto() {
    objetoMovibleIndex = null;
    const cont = document.getElementById('cartaMoverObjeto');
    if (cont) { cont.style.display = 'none'; cont.innerHTML = ''; }
}
window.cerrarMoverObjeto = cerrarMoverObjeto;

function moverObjetoAUnidad(tipoDestino, indiceDestino) {
    if (!cartaUnidadActual || objetoMovibleIndex === null) return;
    if (typeof combatiendo !== 'undefined' && combatiendo) return;
    const lado = _ladoDeCarta(cartaTipoUbicacion);
    const tipoOrigen = cartaTipoUbicacion;
    const indiceOrigen = cartaIndiceUbicacion;
    const idxObj = objetoMovibleIndex;
    objetoMovibleIndex = null;
    if (typeof window.transferirObjetoEntreUnidades === 'function') {
        try {
            window.transferirObjetoEntreUnidades(lado, tipoOrigen, indiceOrigen, idxObj, tipoDestino, indiceDestino);
        } catch (e) { }
    }
    // Reabrir la ficha con los datos actualizados (el objeto ya no está aquí)
    abrirCarta(cartaTipoUbicacion, cartaIndiceUbicacion);
    if (typeof playButtonSound === 'function') playButtonSound();
}
window.moverObjetoAUnidad = moverObjetoAUnidad;

function devolverObjetoSegunFicha() {
    if (!cartaUnidadActual || objetoMovibleIndex === null) return;
    if (typeof combatiendo !== 'undefined' && combatiendo) return;
    const lado = _ladoDeCarta(cartaTipoUbicacion);
    const tipoOrigen = cartaTipoUbicacion;
    const indiceOrigen = cartaIndiceUbicacion;
    const idxObj = objetoMovibleIndex;
    objetoMovibleIndex = null;
    if (typeof window.devolverObjetoAlBaul === 'function') {
        try {
            window.devolverObjetoAlBaul(lado, tipoOrigen, indiceOrigen, idxObj);
        } catch (e) { }
    }
    abrirCarta(cartaTipoUbicacion, cartaIndiceUbicacion);
    if (typeof playButtonSound === 'function') playButtonSound();
}
window.devolverObjetoSegunFicha = devolverObjetoSegunFicha;

function actualizarBotonVenderCarta() {
    const btnVender = document.getElementById('cartaBtnVender');
    if (btnVender) btnVender.style.display = 'none';
}

function seleccionarUnidad(tipo, idx) { return; }

function abrirCartaPorDobleClic(tipo, idx) { abrirCarta(tipo, idx); }
function vender(tipo, idx) {
    // Se permite vender tambien durante el combate.
    if (!combatiendo && !puedeInteractuar()) return;
    let u = tipo === 'tablero' ? tablero[idx] : banquillo[idx];
    if (!u) return;
    if (u.esZacian) { addConsoleMessage(`❌ ¡Zacian no se puede vender!`, 'error'); return; }
    if (typeof manejarObjetosAlVenderUnidad === 'function') manejarObjetosAlVenderUnidad(u);
    let costeBase = u.costeOriginal || u.pokemon.coste || 1;
    let multiplicador = 1;
    if (u.nivel === 1) multiplicador = 1;
    else if (u.nivel === 2) multiplicador = 3;
    else if (u.nivel === 3) multiplicador = 9;
    let valor = costeBase * multiplicador;
    addConsoleMessage(`💸 Vendiste ${u.pokemon.nombre} (${u.nivel}★) por ${valor}💰`, 'sell');
    oro += valor;
    let copiasADevolver = u.nivel === 3 ? 9 : (u.nivel === 2 ? 3 : 1);
    devolverAlPool(u.baseId, copiasADevolver);
    if (tipo === 'tablero') tablero[idx] = null;
    else banquillo[idx] = null;
    playSellSound();
    aplicarSinergias();
    verificarTodasLasFusiones();
    renderizar();
    actualizarBadgeBaul();
}

function equiparObjetoDesdeBaul(indexBaul, tipoUnidad, idxUnidad) {
    if (!puedeInteractuar()) return;
    if (indexBaul >= baulObjetos.length) return;
    const nombreObjeto = baulObjetos[indexBaul];
    let unidad = tipoUnidad === 'tablero' ? tablero[idxUnidad] : banquillo[idxUnidad];
    if (!unidad) return;
    if (unidad.esZacian || unidad.noEquiparObjetos) { addConsoleMessage(`❌ Zacian no puede equipar objetos manualmente!`, 'error'); return; }

    const objeto = OBJETOS[nombreObjeto];
    const esPiedra = !!(objeto && objeto.efecto && objeto.efecto.evolucionaA);
    if (objeto && !esPiedra) {
        const esDisco = objeto.efecto && objeto.efecto.esDiscoUlti;
        const objetosNormales = (unidad.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return !(od && od.efecto && od.efecto.esDiscoUlti);
        });
        const discosEquipados = (unidad.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return od && od.efecto && od.efecto.esDiscoUlti;
        });

        if (esDisco) {
            if (unidad.nivel < 2) { addConsoleMessage(`❌ ${unidad.pokemon.nombre} necesita ser 2★ o 3★ para equipar el Disco Definitivo`, 'error'); return; }
            if (discosEquipados.length >= 1) { addConsoleMessage(`❌ ${unidad.pokemon.nombre} ya tiene un Disco Definitivo equipado`, 'error'); return; }
        } else {
            if (objetosNormales.length >= 2) { addConsoleMessage(`❌ ${unidad.pokemon.nombre} ya tiene 2 objetos equipados`, 'error'); return; }
            if (objeto.requerido) {
                const tieneTipo = unidad.pokemon.tipos && Array.isArray(unidad.pokemon.tipos) && unidad.pokemon.tipos.includes(objeto.requerido);
                if (!tieneTipo) { addConsoleMessage(`❌ ${unidad.pokemon.nombre} no puede equipar ${nombreObjeto} (requiere tipo ${objeto.requerido})`, 'error'); return; }
            }
        }
    }

    if (aplicarObjeto(unidad, nombreObjeto)) {
        baulObjetos.splice(indexBaul, 1);
        objetoSeleccionado = null;
        aplicarSinergias();
        renderizar();
        actualizarBadgeBaul();
        // ✨ Destello breve en la casilla que acaba de recibir el objeto.
        if (window.UIInferior && typeof window.UIInferior.marcarObjetoEquipado === 'function') {
            try { window.UIInferior.marcarObjetoEquipado(tipoUnidad, idxUnidad); } catch (e) { }
        }

        // Al equipar: si aún quedan objetos en el baúl se queda abierto
        // para seguir equipando; solo se cierra cuando ya no queda ninguno.
        if (baulObjetos.length === 0 && typeof window.abrirBaulPanel === 'function') {
            window.abrirBaulPanel(false);
        }
    }
}

function getColorTipo(tipo) {
    const colores = {
        "Fuego": "#fb923c", "Agua": "#38bdf8", "Planta": "#4ade80",
        "Eléctrico": "#facc15", "Psíquico": "#c084fc", "Siniestro": "#475569",
        "Hada": "#f472b6", "Fantasma": "#a78bfa", "Lucha": "#f87171",
        "Veneno": "#c084fc", "Hielo": "#67e8f9", "Dragón": "#818cf8",
        "Roca": "#a16207", "Normal": "#9ca3af", "Volador": "#93c5fd",
        "Acero": "#94a3b8", "Eevee": "#fb923c"
    };
    return colores[tipo] || "#e2e8f0";
}

function viewMove(tipo) {
    movimientoSeleccionadoIndex = (tipo === 'principal') ? 0 : 1;
    if (cartaHabilidadVista === 'movimiento') renderDetalleHabilidadCarta();
}

function activarMovimientoDesdeCarta(nuevoActivo) {
    if (!cartaUnidadActual) return;
    const esCreativo = window.modoCreativo === true;
    const enCombate = typeof combatiendo !== 'undefined' && combatiendo;
    if (!esCreativo && enCombate) {
        addConsoleMessage('⛔ No puedes cambiar el movimiento durante el combate', 'error');
        return;
    }
    const unidad = cartaUnidadActual;

    if (unidad.movimientoActivo === nuevoActivo) return;
    if (nuevoActivo === 'secundario' && !getMovimientosPokemon(unidad.pokemon.nombre)[1]) return;
    if (!esCreativo && (unidad.nivel < 2 || !unidad.movSecundarioDesbloqueado)) {
        addConsoleMessage(`❌ ${unidad.pokemon.nombre} necesita ser 2★ para cambiar de movimiento`, 'error');
        return;
    }

    if (typeof cambiarMovimientoActivo === 'function') {
        const exito = cambiarMovimientoActivo(unidad, nuevoActivo);
        if (exito) {
            abrirCarta(cartaTipoUbicacion, cartaIndiceUbicacion);
            // Mantener el detalle abierto con el movimiento recién activado
            if (typeof verHabilidadCarta === 'function') verHabilidadCarta('movimiento');
            if (typeof renderizar === 'function' && !enCombate) renderizar();
        }
    }
}
