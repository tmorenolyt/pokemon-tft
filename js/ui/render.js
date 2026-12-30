// ============================================================
// UI - RENDERIZADO COMPLETO DEL JUEGO
// v8.7 - DOBLE CLICK PARA ABRIR CARTA
// ============================================================

const SPRITES_MIRAN_DERECHA = new Set([282]);
function _spriteMiraDerecha(spriteId) { return SPRITES_MIRAN_DERECHA.has(Number(spriteId)); }
window.SPRITES_MIRAN_DERECHA = SPRITES_MIRAN_DERECHA;
window._spriteMiraDerecha = _spriteMiraDerecha;

function obtenerRangoAtaque(unidad) {
    if (!unidad || !unidad.pokemon) return 1;
    if (unidad.esZacian) return 1;
    // 🐉 Enfado (Dragonite): "el alcance de ataque pasa a ser 1" mientras dura
    if (unidad._rangoAtaqueForzado > 0 && (!unidad._rangoAtaqueForzadoHasta || performance.now() < unidad._rangoAtaqueForzadoHasta)) {
        return unidad._rangoAtaqueForzado;
    }
    // 🐦 Tragamisil (Cramorant): "greatly increases attack range" → rango 8 mientras dura
    if (unidad.ultiTragamisilActiva && unidad.ultiTragamisilRango > 0) return unidad.ultiTragamisilRango;
    if (typeof unidad.pokemon.rangoAtaque === 'number' && unidad.pokemon.rangoAtaque > 0) return unidad.pokemon.rangoAtaque;
    const movimientos = getMovimientosPokemon(unidad.pokemon.nombre);
    if (!movimientos || movimientos.length === 0) return 1;
    const movPrincipal = movimientos[0];
    const nombreLimpio = limpiarNombreMovimiento(movPrincipal.nombre);
    const info = getDescripcionMovimiento(nombreLimpio, movPrincipal.iconoKey);
    if (!info || !info.alcance) return 1;
    const match = String(info.alcance).match(/(\d+)/);
    if (!match) return 1;
    return parseInt(match[1], 10);
}

function calcularDistanciaCasillas(idxA, idxB) {
    const cols = 4;
    return Math.abs(Math.floor(idxA / cols) - Math.floor(idxB / cols)) + Math.abs((idxA % cols) - (idxB % cols));
}

function estaEnRango(idxA, idxB, rango) {
    const cols = 4;
    const df = Math.abs(Math.floor(idxA / cols) - Math.floor(idxB / cols));
    const dc = Math.abs((idxA % cols) - (idxB % cols));
    if (rango <= 1) return Math.max(df, dc) <= 1;
    return (df + dc) <= rango;
}

function calcularDistanciaEntreTableros(indiceJugador, indiceEnemigo) {
    const cols = 4;
    const filaJugador = Math.floor(indiceJugador / cols);
    const colJugadorLocal = indiceJugador % cols;
    const filaEnemigo = Math.floor(indiceEnemigo / cols);
    const colEnemigoLocal = indiceEnemigo % cols;
    const colGlobalJugador = colJugadorLocal;
    const colGlobalEnemigo = 4 + colEnemigoLocal;
    return Math.abs(colGlobalJugador - colGlobalEnemigo) + Math.abs(filaJugador - filaEnemigo);
}

function estaEnRangoEntreTableros(indiceJugador, indiceEnemigo, rango) {
    const cols = 4;
    const filaJugador = Math.floor(indiceJugador / cols);
    const colJugadorLocal = indiceJugador % cols;
    const filaEnemigo = Math.floor(indiceEnemigo / cols);
    const colEnemigoLocal = indiceEnemigo % cols;
    const colGlobalJugador = colJugadorLocal;
    const colGlobalEnemigo = 4 + colEnemigoLocal;
    const df = Math.abs(filaJugador - filaEnemigo);
    const dc = Math.abs(colGlobalJugador - colGlobalEnemigo);
    if (rango <= 1) return Math.max(df, dc) <= 1;
    return (df + dc) <= rango;
}

// ============================================================
// 🎯 TOOLTIP DE OBJETOS (hover)
// ============================================================
// Tooltip flotante único que muestra el nombre + descripción de cualquier
// objeto con `data-objeto-nombre` (objetos equipados y del baúl).
(function initTooltipObjetos() {
    if (document.getElementById('tooltipObjetoFlotante')) return;
    const tip = document.createElement('div');
    tip.id = 'tooltipObjetoFlotante';
    tip.style.cssText = 'position:fixed;z-index:100000;pointer-events:none;display:none;background:#1a2236;border:1px solid #fbbf24;border-radius:8px;padding:8px 12px;max-width:240px;box-shadow:0 8px 25px rgba(0,0,0,0.5);';
    document.body.appendChild(tip);

    function posicionar(e) {
        const pad = 14;
        let x = e.clientX + pad;
        let y = e.clientY + pad;
        const w = tip.offsetWidth || 160;
        const h = tip.offsetHeight || 60;
        if (x + w > window.innerWidth) x = e.clientX - w - pad;
        if (y + h > window.innerHeight) y = e.clientY - h - pad;
        tip.style.left = x + 'px';
        tip.style.top = y + 'px';
    }

    document.addEventListener('mouseover', function (e) {
        const el = e.target && e.target.closest ? e.target.closest('[data-objeto-nombre]') : null;
        if (!el || !window.OBJETOS) return;
        const nombre = el.getAttribute('data-objeto-nombre');
        const obj = window.OBJETOS[nombre];
        if (!obj) return;
        tip.innerHTML =
            `<div style="font-size:0.72rem;font-weight:700;color:#fbbf24;margin-bottom:3px;">${nombre}</div>` +
            `<div style="font-size:0.62rem;color:#93c5fd;line-height:1.4;">${obj.descripcion || ''}</div>` +
            (obj.requerido ? `<div style="font-size:0.58rem;color:#f87171;margin-top:3px;">🔒 Requiere: ${obj.requerido}</div>` : '');
        tip.style.display = 'block';
        posicionar(e);
    });

    document.addEventListener('mousemove', function (e) {
        if (tip.style.display === 'block') posicionar(e);
    });

    document.addEventListener('mouseout', function (e) {
        const el = e.target && e.target.closest ? e.target.closest('[data-objeto-nombre]') : null;
        if (el && e.relatedTarget && el.contains(e.relatedTarget)) return;
        tip.style.display = 'none';
    });
})();

function renderSpriteHtml(unidad, clasesExtra = '', ladoTablero = 'player', orientarEnCombate = false) {
    const spriteId = unidad.spriteIdAlternativo || unidad.pokemon.spriteId;
    const esShiny = unidad.esShiny === true;
    const nombre = unidad.pokemon.nombre;

    // 🎞️ PC: tablero y banquillo usan el GIF animado pixel art también en
    //    preparación (más vida). Móvil: WebP estático en preparación/banco y
    //    GIF solo en combate (ahorro de CPU/batería). El modo rendimiento
    //    (SPRITES_ESTATICOS) fuerza estáticos también en PC.
    // El flag de combate lo controla estado.js: true al bloquear el combate y
    // false al restaurar posiciones (aunque `combatiendo` siga activo durante
    // la celebración de fin de ronda).
    const enCombate = window._spritesEnCombate === true;
    const _esMovil = (typeof esDispositivoMovil === 'function') ? esDispositivoMovil() : false;
    const usarAnimado = !window.SPRITES_ESTATICOS && (enCombate || !_esMovil);

    const urlEstatico = (typeof getSpriteUrlEstatico === 'function')
        ? getSpriteUrlEstatico(spriteId, nombre, esShiny)
        : getSpriteUrlFallback(spriteId, nombre, esShiny);
    const urlAnimado = (typeof getSpriteUrlAnimado === 'function')
        ? getSpriteUrlAnimado(spriteId, nombre, esShiny)
        : getSpriteUrl(spriteId, nombre, esShiny);

    const src = usarAnimado ? urlAnimado : urlEstatico;
    const urlFallback = usarAnimado ? urlEstatico : urlAnimado;
    const escala = getSpriteScale(spriteId);
    const offsetX = getSpriteOffsetX(spriteId);
    const clases = `unit-sprite ${clasesExtra} ${esShiny ? 'shiny' : ''}`.trim();
    const miraDerecha = _spriteMiraDerecha(spriteId);
    const direccion = orientarEnCombate && enCombate && typeof direccionVisualCombate === 'function'
        ? direccionVisualCombate(unidad) : (ladoTablero === 'player' ? 1 : -1);
    let flip = direccion * (miraDerecha ? 1 : -1);
    // 👥 2P: con turno de J2 el tablero está espejado (J2 a la derecha),
    // así que invertimos la orientación del sprite para que mire al rival.
    if (window.modoDosJugadores && window.turnoJugador === 2) flip = -flip;

    // Fallback único: si un formato no existe se usa el otro (sin parpadeo).
    const onerrorAttr = ` onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${urlFallback}';}else{this.style.display='none';}"`;

    // El tamaño real del sprite ya incluye la escala propia del Pokémon
    // (--sprite-escala). --sprite-scale queda en 1 para que las animaciones
    // de combate (que escalan con --sprite-scale) no lo escalen dos veces.
    return `<img decoding="async" class="${clases}" src="${src}" data-sprite-id="${spriteId}" data-sprite-nombre="${nombre}" data-sprite-shiny="${esShiny ? '1' : '0'}" data-sprite-formato="${usarAnimado ? 'animado' : 'estatico'}" alt="${nombre}${esShiny ? ' ✨' : ''}" draggable="false" style="--sprite-scale: 1; --sprite-escala: ${escala}; --sprite-offset-x: ${offsetX}; --sprite-flip: ${flip}"${onerrorAttr}>`;
}

// 🔑 Reutilización de <img> de sprite entre repintados (tablero/banquillo):
// conserva el nodo <img> para que el GIF animado no se reinicie en cada
// renderizar() (evita parpadeos y saltos al frame 0).
function _recogerSpritesPrevios(grid) {
    const map = new Map();
    if (!grid) return map;
    for (const cell of Array.from(grid.children)) {
        const key = cell.dataset && cell.dataset.spriteUid;
        if (!key) continue;
        const img = cell.querySelector ? cell.querySelector('.unit-sprite') : null;
        if (img) map.set(key, img);
    }
    return map;
}

function _claveSpriteUnidad(u) {
    if (u._spriteUid === undefined) {
        u._spriteUid = (window._spriteUidCounter = (window._spriteUidCounter || 0) + 1);
    }
    const sid = u.spriteIdAlternativo || (u.pokemon ? u.pokemon.spriteId : '');
    return u._spriteUid + ':' + sid + ':' + (u.esShiny ? 1 : 0);
}

// El nodo GIF sobrevive al repintado, sus traslaciones temporales no.
function _restablecerSpriteReutilizado(anterior, nuevo) {
    anterior.style.transform = '';
    anterior.style.translate = '';
    anterior.style.rotate = '';
    anterior.style.scale = '';
    anterior.style.visibility = '';
    anterior.style.removeProperty('--vfx-familia-x');
    anterior.style.removeProperty('--vfx-familia-y');
    anterior.style.removeProperty('--vfx-familia-rot');
    for (const prop of ['--sprite-scale','--sprite-escala','--sprite-offset-x','--sprite-flip']) {
        anterior.style.setProperty(prop, nuevo.style.getPropertyValue(prop));
    }
}

function _reutilizarSpriteEnCelda(cell, spritesPrevios, spriteKey) {
    cell.dataset.spriteUid = spriteKey;
    const imgPrevio = spritesPrevios.get(spriteKey);
    if (!imgPrevio || imgPrevio.isConnected) return;
    const imgNuevo = cell.querySelector ? cell.querySelector('.unit-sprite') : null;
    if (!imgNuevo) return;
    // Si cambia el formato (p. ej. modo rendimiento) o el archivo, no reutilizar.
    if (imgPrevio.getAttribute('src') !== imgNuevo.getAttribute('src')) return;
    if ((imgPrevio.dataset.spriteFormato || '') !== (imgNuevo.dataset.spriteFormato || '')) return;
    imgPrevio.className = imgNuevo.className;
    imgPrevio.style.opacity = '';
    imgPrevio.style.filter = '';
    _restablecerSpriteReutilizado(imgPrevio, imgNuevo);
    imgNuevo.replaceWith(imgPrevio);
}

function renderEstrellasHtml(nivel, extraHtml = '') {
    const hayEstrellas = nivel && nivel >= 1;
    if (!hayEstrellas && !extraHtml) return '';
    const img = hayEstrellas
        ? `<img class="estrellas-img" src="${getEstrellasUrl(nivel)}" alt="${nivel}★" draggable="false">`
        : '';
    return `<span class="unit-stars-right">${img}${extraHtml || ''}</span>`;
}

// 🆕 En pantallas táctiles el evento "dblclick" no siempre llega (con
//    touch-action:none y el arrastre por pointer events se pierde), así que
//    el doble toque se detecta a mano y se llama al mismo manejador.
function registrarDoblePulsacion(celda, handler) {
    if (!celda) return;
    celda.addEventListener('dblclick', handler);
    let ultimo = 0, x0 = 0, y0 = 0, movido = false;
    celda.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        x0 = e.clientX; y0 = e.clientY; movido = false;
    });
    celda.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'touch') return;
        if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) movido = true;
    });
    celda.addEventListener('pointerup', function (e) {
        if (e.pointerType !== 'touch' || movido) return;
        const ahora = Date.now();
        if (ahora - ultimo < 400) {
            ultimo = 0;
            try { handler(e); } catch (err) { }
        } else {
            ultimo = ahora;
        }
    });
}

// ============================================================
// 🖱️ FICHA DURANTE EL COMBATE (doble clic / doble toque en el tablero)
// ------------------------------------------------------------
// En combate las casillas se repintan en cada ataque/movimiento
// (renderizarTablero), así que el doble clic se escucha de forma
// delegada en la rejilla (que sí persiste) y el clon en combate se
// traduce a su unidad original (tablero / enemyBoard).
// ============================================================
function _origenDeUnidadCombate(unidad) {
    if (!unidad) return null;
    try {
        const esEnemigo = (unidad.equipo === 'enemy' || unidad.equipo === 'enemigo');
        const lista = esEnemigo ? (window.rivales || []) : (window.jugadores || []);
        const indices = esEnemigo ? (window.rivalesIndices || []) : (window.jugadoresIndices || []);
        const k = lista.indexOf(unidad);
        if (k >= 0 && indices[k] !== undefined && indices[k] !== null) {
            return { tipo: esEnemigo ? 'enemigo' : 'tablero', indice: indices[k] };
        }
        // Si no es un clon de combate, su índice ya es el original.
        const arr = esEnemigo ? enemyBoard : tablero;
        const i = arr.indexOf(unidad);
        if (i >= 0) return { tipo: esEnemigo ? 'enemigo' : 'tablero', indice: i };
    } catch (e) { }
    return null;
}
window._origenDeUnidadCombate = _origenDeUnidadCombate;

function _engancharDobleFichaCombate(grid) {
    if (!grid || grid._dobleFichaCombateEnganchado) return;
    grid._dobleFichaCombateEnganchado = true;

    const abrirDeCelda = function (cell) {
        if (!cell) return;
        const tipo = cell.dataset.origTipo;
        const indice = parseInt(cell.dataset.origIndice, 10);
        if (!tipo || isNaN(indice)) return;
        if (typeof abrirCarta === 'function') abrirCarta(tipo, indice);
    };
    const celdaDe = function (target) {
        if (!target || !target.closest) return null;
        if (target.closest('.objetos-equipados')) return null;
        const cell = target.closest('.board-cell.has-unit');
        if (!cell || cell.dataset.origTipo === undefined) return null;
        return cell;
    };

    // 🖥️ Ratón: doble clic
    grid.addEventListener('dblclick', function (e) {
        if (typeof combatiendo === 'undefined' || !combatiendo) return;
        const cell = celdaDe(e.target);
        if (!cell) return;
        e.stopPropagation();
        abrirDeCelda(cell);
    });

    // 📱 Táctil: doble toque (tiempo + posición, por si la casilla se repintó
    // entre los dos toques)
    let ultimo = 0, ultX = 0, ultY = 0, movido = false, x0 = 0, y0 = 0;
    grid.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        x0 = e.clientX; y0 = e.clientY; movido = false;
    });
    grid.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'touch') return;
        if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) movido = true;
    });
    grid.addEventListener('pointerup', function (e) {
        if (e.pointerType !== 'touch' || movido) return;
        if (typeof combatiendo === 'undefined' || !combatiendo) return;
        const cell = celdaDe(e.target);
        if (!cell) return;
        const ahora = Date.now();
        if (ahora - ultimo < 420 && Math.abs(e.clientX - ultX) < 36 && Math.abs(e.clientY - ultY) < 36) {
            ultimo = 0;
            e.stopPropagation();
            abrirDeCelda(cell);
        } else {
            ultimo = ahora; ultX = e.clientX; ultY = e.clientY;
        }
    });
}

function renderTraitsHtml(pokemon) {
    if (pokemon && pokemon.id === 999) return '';
    let html = '';
    if (pokemon.tipos && pokemon.tipos.length > 0) html += pokemon.tipos.map(t => `<span class="trait-icon">${getIconoTipo(t)}</span>`).join('');
    if (pokemon.clase) html += `<span class="trait-icon">${getIconoClase(pokemon.clase)}</span>`;
    return html;
}

function renderBadgeFrontBack(unidad) { return ''; }
function renderBadgeInvasor(unidad, ladoTablero) { return ''; }

// ❄️ Copo de nieve con 6 ramas. Cada stack ilumina una rama; a los 6
// stacks se ilumina entero y pulsa. Más de 6 muestra un +N al lado.
function frostStacksHtml(stacks) {
    const lit = Math.min(stacks || 0, 6);
    let arms = '';
    for (let i = 0; i < 6; i++) {
        const on = i < lit ? ' on' : '';
        arms += `<g class="frost-arm${on}" transform="rotate(${i * 60} 12 12)">` +
            '<line x1="12" y1="12" x2="12" y2="2.2"/>' +
            '<path d="M12 4.6 L9.7 6.2 M12 4.6 L14.3 6.2 M12 7.6 L10.1 8.9 M12 7.6 L13.9 8.9"/>' +
            '</g>';
    }
    return `<svg class="frost-snowflake" viewBox="0 0 24 24" aria-hidden="true">` +
        arms + '<circle class="frost-core" cx="12" cy="12" r="1.6"/>' +
        '</svg>';
}

function renderFrostStacks(unidad) {
    const stacks = (unidad && typeof unidad.frostVisualStacks === 'number')
        ? unidad.frostVisualStacks
        : ((unidad && unidad.frostStacks) ? unidad.frostStacks : 0);
    if (stacks <= 0) return '';
    return `<div class="frost-stacks${stacks >= 6 ? ' full' : ''}">${frostStacksHtml(stacks)}</div>`;
}

function _shockBoltHtml(filled, ultima) {
    return `<span class="shock-bolt${filled ? ' filled' : ''}${ultima ? ' ultima' : ''}">` +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg></span>';
}

function shockStacksHtml(stacks) {
    let html = '';
    for (let i = 0; i < 6; i++) html += _shockBoltHtml(i < stacks, i === stacks - 1 && i < stacks);
    return html;
}

// 3 rayos en vertical a la izquierda + 3 en vertical a la derecha
function shockStacksSplitHtml(stacks) {
    let izq = '', der = '';
    for (let i = 0; i < 6; i++) {
        const bolt = _shockBoltHtml(i < stacks, i === stacks - 1 && i < stacks);
        if (i < 3) izq += bolt; else der += bolt;
    }
    return `<div class="shock-col shock-col-left">${izq}</div>` +
        `<div class="shock-col shock-col-right">${der}</div>`;
}

// Aura de fuego: dos arcos girando alrededor del borde de la casilla.
function renderAuraFuegoHtml() {
    return '<svg class="fuego-aura-ring" viewBox="0 0 120 48" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<ellipse class="fuego-aura-ground" cx="60" cy="33" rx="43" ry="12"></ellipse>' +
        '<ellipse class="fuego-aura-glow" cx="60" cy="33" rx="43" ry="12"></ellipse>' +
        '<ellipse class="fuego-aura-base" cx="60" cy="33" rx="43" ry="12"></ellipse>' +
        '<ellipse class="fuego-aura-arc fuego-aura-arc-a" cx="60" cy="33" rx="43" ry="12" pathLength="100"></ellipse>' +
        '<ellipse class="fuego-aura-arc fuego-aura-arc-b" cx="60" cy="33" rx="43" ry="12" pathLength="100"></ellipse></svg>';
}

function renderShockStacks(unidad, inline) {
    const stacks = (unidad && unidad.shockStacks) ? Math.min(unidad.shockStacks, 6) : 0;
    if (stacks <= 0) return '';
    return `<div class="shock-stacks shock-stacks-split${inline ? ' shock-stacks-inline' : ''}">${shockStacksSplitHtml(stacks)}</div>`;
}

function actualizarFrostStacksVisual(elemento, unidad) {
    if (!elemento || !unidad) return;
    const stacks = (typeof unidad.frostVisualStacks === 'number')
        ? unidad.frostVisualStacks
        : (unidad.frostStacks || 0);
    let container = elemento.querySelector('.frost-stacks');
    if (stacks <= 0) { if (container) container.remove(); return; }
    if (!container) { container = document.createElement('div'); container.className = 'frost-stacks'; elemento.appendChild(container); }
    container.classList.toggle('full', stacks >= 6);
    container.innerHTML = frostStacksHtml(stacks);
}

function actualizarShockStacksVisual(elemento, unidad) {
    if (!elemento || !unidad) return;
    const stacks = Math.min(unidad.shockStacks || 0, 6);
    let container = elemento.querySelector('.shock-stacks');
    if (stacks <= 0) { if (container) container.remove(); return; }
    if (!container) {
        // La unidad no tenía stacks al pintarse: crear el contenedor
        // pegado a la barra de vida, para que quede justo encima de ella.
        container = document.createElement('div');
        container.className = 'shock-stacks shock-stacks-split shock-stacks-inline';
        const hpWrap = elemento.querySelector('.hp-shock-wrap');
        if (hpWrap) {
            hpWrap.appendChild(container);
        } else {
            const objetos = elemento.querySelector('.objetos-equipados');
            const estrellas = elemento.querySelector('.unit-stars-right');
            if (objetos && objetos.parentNode === elemento) {
                objetos.insertAdjacentElement('afterend', container);
            } else if (estrellas && estrellas.parentNode === elemento) {
                estrellas.insertAdjacentElement('beforebegin', container);
            } else {
                elemento.appendChild(container);
            }
        }
    } else {
        // Compatibilidad con contenedores creados por versiones anteriores
        container.classList.add('shock-stacks-inline');
        container.classList.add('shock-stacks-split');
        const hpWrap = elemento.querySelector('.hp-shock-wrap');
        if (hpWrap && container.parentNode !== hpWrap) hpWrap.appendChild(container);
    }
    container.innerHTML = shockStacksSplitHtml(stacks);
}

// ============================================================
// BARRAS DE VIDA · DIVISIONES POR PS
// Un segmento por cada HP_SEGMENTO_PS (configurable en config.js o
// con window.HP_SEGMENTO_PS). Si la vida máxima no es múltiplo, el
// último segmento pesa proporcionalmente los PS restantes.
// ============================================================
function getHpSegmentoPs() {
    const valor = Number(window.HP_SEGMENTO_PS);
    return (isFinite(valor) && valor > 0) ? valor : 200;
}

function _hpSegmentsSignature(maxHp) {
    return String(Math.max(0, Number(maxHp) || 0)) + '|' + String(getHpSegmentoPs());
}

function renderHpSegmentsHtml(maxHp) {
    const psPorSegmento = getHpSegmentoPs();
    const total = Math.max(0, Number(maxHp) || 0);
    const pesos = [];
    if (total > 0) {
        const completos = Math.floor(total / psPorSegmento);
        const resto = total - completos * psPorSegmento;
        for (let i = 0; i < completos; i++) pesos.push(psPorSegmento);
        if (resto > 0.001) pesos.push(resto);
    }
    // Vida máxima 0 o desconocida: un único segmento que ocupa todo el ancho.
    if (pesos.length === 0) pesos.push(1);
    return pesos.map(p => `<div class="segment" style="--seg-ps:${Number(p.toFixed(3))}"></div>`).join('');
}

window.getHpSegmentoPs = getHpSegmentoPs;
window.renderHpSegmentsHtml = renderHpSegmentsHtml;

// Escudo esférico V2: una capa detrás y otra delante del GIF, sin cartas.
(function instalarEscudosEsfera() {
    const colores = {
        dark: ['225 198 255','164 118 226','60 40 127'], fire: ['255 214 145','236 119 61','126 49 34'],
        grass: ['205 255 170','113 201 104','39 103 54'], water: ['195 238 255','76 165 235','35 77 156'],
        fairy: ['255 217 239','224 135 191','132 63 126'], cotton: ['244 255 224','170 211 153','75 118 72'],
        hoopa: ['233 195 255','165 113 231','76 42 129'], goldfire: ['255 243 161','247 159 56','148 69 21'],
        ghost: ['208 185 247','135 105 205','48 33 90'], ice: ['235 255 255','148 219 243','70 124 169'],
        aqua: ['188 255 245','61 197 190','25 109 141'], dragon: ['255 240 173','222 181 82','137 96 40'],
        silver: ['235 246 255','160 187 210','76 100 134'], barrier: ['255 247 213','220 202 142','115 107 75']
    };
    const especies = {4:'fire',5:'fire',6:'fire',8:'water',9:'water',36:'fairy',131:'water',134:'aqua',149:'dragon',197:'dark',220:'ice',221:'ice',250:'goldfire',470:'grass',473:'ice',613:'ice',614:'ice',708:'ghost',709:'ghost',720:'hoopa',829:'cotton',830:'cotton',891:'water',892:'water',895:'dragon'};
    const factores = {"4":1.6202,"5":1.5854,"6":1.378,"7":1.7581,"8":1.5073,"9":1.3876,"36":1.2825,"131":1.4325,"134":1.2658,"149":1.3265,"197":1.439,"220":1.4651,"221":1.4945,"250":1.3467,"470":1.3976,"473":1.315,"613":1.6707,"614":1.4033,"708":1.6685,"709":1.2942,"720":1.6463,"752":1.2775,"829":1.6391,"830":1.6433,"834":1.3567,"891":1.4482,"892":1.2899,"895":1.4306};
    let fuentes = new WeakMap(), entradas = new WeakMap(), activos = new Map(), celdas = new WeakMap(), raf = 0;
    const id = u => String(u?.spriteIdAlternativo || u?.pokemon?.spriteId || u?.pokemon?.id || '');
    function fuente(u, color, retrasoVisual = 0) {
        if (!u) return;
        fuentes.set(u, colores[color] ? color : (especies[id(u)] || 'silver'));
        // El retraso solo afecta la primera aparición visual, nunca al escudo real.
        // No ocultar una protección que el aliado ya tenía.
        if (retrasoVisual > 0 && !(u.escudoActual > 0)) entradas.set(u, performance.now() + retrasoVisual);
        else if (color !== 'hoopa') entradas.delete(u);
    }
    function quitar(cell, estado) {
        estado?.back?.remove(); estado?.front?.remove();
        activos.delete(cell);
    }
    function crear(cell, u) {
        const back = document.createElement('span'), front = document.createElement('span');
        back.className = 'escudo-esfera escudo-esfera-back';
        front.className = 'escudo-esfera escudo-esfera-front';
        back.setAttribute('aria-hidden','true'); front.setAttribute('aria-hidden','true');
        front.innerHTML = '<i class="escudo-esfera-reflejo"></i>';
        cell.prepend(back, front);
        const e = {u,back,front,pico:0,desde:Math.max(performance.now(),entradas.get(u)||0),color:null};
        activos.set(cell,e); return e;
    }
    function pintar(cell, e, ahora) {
        const u=e.u, cantidad=Number(u.escudoActual)||0;
        if(!cell.isConnected || celdas.get(cell)!==u || !cell.classList.contains('has-unit') || u.muerto || !(u.hp>0) || cantidad<=0) {
            if(cantidad<=0) { fuentes.delete(u); entradas.delete(u); }
            quitar(cell,e); return;
        }
        const img=cell.querySelector('img.unit-sprite');
        if(!img) { quitar(cell,e); return; }
        const r=img.getBoundingClientRect(), c=cell.getBoundingClientRect();
        // Escala local incluso si el juego se muestra en pantalla completa o escalado.
        const sx=cell.offsetWidth/(c.width||1), sy=cell.offsetHeight/(c.height||1);
        if(!r.width||!r.height||!sx||!sy){e.back.style.opacity=e.front.style.opacity='0';return;}
        const nw=img.naturalWidth||r.width, nh=img.naturalHeight||r.height;
        const fit=Math.min(r.width/nw,r.height/nh), w=nw*fit,h=nh*fit;
        const d=Math.max(w,h)*(factores[id(u)]||1.43);
        const x=(r.left+r.width/2-c.left)*sx-cell.clientLeft;
        const y=(r.bottom-h/2-c.top)*sy-cell.clientTop;
        const color=fuentes.get(u)||especies[id(u)]||'silver';
        if(color!==e.color) {
            const [l,b,k]=colores[color]; e.color=color;
            for(const n of [e.back,e.front]){n.style.setProperty('--escudo-luz',l);n.style.setProperty('--escudo-base',b);n.style.setProperty('--escudo-oscuro',k);}
        }
        e.pico=Math.max(e.pico,cantidad);
        const alpha=Math.max(0,Math.min(1,(ahora-e.desde)/170))*Math.max(.4,Math.min(1,cantidad/e.pico));
        for(const n of [e.back,e.front]){
            n.style.left=x+'px';n.style.top=y+'px';n.style.width=d*sx+'px';n.style.height=d*sy+'px';
            n.style.opacity=String(alpha);
            n.style.setProperty('--escudo-entrada', String(.88+.12*Math.min(1,Math.max(0,(ahora-e.desde)/170))));
        }
    }
    function tick(ahora) {
        raf=0;
        for(const [cell,e] of activos) pintar(cell,e,ahora);
        if(activos.size) raf=requestAnimationFrame(tick);
    }
    function actualizar(u,cell) {
        if(!u||!cell||!cell.matches('.board-cell')||!cell.classList.contains('has-unit'))return;
        if(celdas.get(cell)!==u){quitar(cell,activos.get(cell));celdas.set(cell,u);}
        const e=activos.get(cell);
        if(!(u.escudoActual>0)||u.muerto||!(u.hp>0)) {quitar(cell,e);fuentes.delete(u);entradas.delete(u);return;}
        if(!e || !e.back.isConnected || !e.front.isConnected) { quitar(cell,e); crear(cell,u); }
        if(!raf)raf=requestAnimationFrame(tick);
    }
    function limpiar() {
        if(raf)cancelAnimationFrame(raf);raf=0;
        for(const [cell,e] of activos)quitar(cell,e);
        fuentes=new WeakMap();entradas=new WeakMap();celdas=new WeakMap();
    }
    window.EscudosEsfera={actualizar,fuente,limpiar};
})();

function renderHPBar(unidad) {
    const hpPercent = unidad.maxHp > 0 ? (unidad.hp / unidad.maxHp) * 100 : 0;
    const hpClamped = Math.max(0, Math.min(100, hpPercent));
    let hpFillClass = 'hp-fill';
    if (hpPercent > 50) hpFillClass = 'hp-fill';
    else if (hpPercent > 25) hpFillClass = 'hp-fill medium';
    else if (hpPercent > 10) hpFillClass = 'hp-fill low';
    else hpFillClass = 'hp-fill critical';

    let escudoHtml = '';
    if (unidad.escudoActual > 0 && unidad.maxHp > 0) {
        const escudoPercent = Math.min(100 - hpPercent, (unidad.escudoActual / unidad.maxHp) * 100);
        if (escudoPercent > 0) escudoHtml = `<div class="hp-shield" style="left:${hpPercent}%;width:${escudoPercent}%;"></div>`;
    }

    const segmentsHtml = renderHpSegmentsHtml(unidad.maxHp);
    const segSignature = _hpSegmentsSignature(unidad.maxHp);

    const teamClass = unidad.equipo === 'player' ? 'team-player' : 'team-enemy';
    // 🧹 En preparación se oculta la barra si la unidad está a tope; si viene
    // dañada de la ronda anterior, se sigue viendo.
    const hpLlena = (typeof unidad.maxHp === 'number' && unidad.hp >= unidad.maxHp);
    return `<div class="unit-hp-container${hpLlena ? ' hp-full' : ''}"><div class="unit-hp-bar tft-style ${teamClass}"><div class="${hpFillClass}" style="width:${hpClamped}%;"></div>${escudoHtml}<div class="hp-segments" data-seg-sig="${segSignature}">${segmentsHtml}</div></div></div>`;
}

function renderEnergyBar(unidad) {
    const energyPercent = unidad.energyGauge > 0 ? (unidad.energy / unidad.energyGauge) * 100 : 0;
    const clamped = Math.max(0, Math.min(100, energyPercent));
    return `<div class="energy-bar"><div class="energy-fill" style="width:${clamped}%;"></div></div>`;
}

function renderUltiBar(unidad) {
    if (!unidad.tieneDiscoUlti) return '';
    const ultiData = window.ULTIS_POKEMON && window.ULTIS_POKEMON[unidad.pokemon.nombre];
    if (!ultiData || !ultiData.carga) return '';
    const cargaActual = unidad.ultiCarga || 0;
    const cargaMax = ultiData.carga;
    const porcentaje = Math.min(100, (cargaActual / cargaMax) * 100);
    const ultiLista = unidad.ultiLista || false;
    const colorFondo = ultiLista ? 'linear-gradient(90deg, #fbbf24, #fde68a, #fbbf24)' : 'linear-gradient(90deg, #facc15, #fde047, #facc15)';
    const glow = ultiLista ? 'box-shadow: 0 0 12px rgba(251, 191, 36, 0.9), 0 0 20px rgba(251, 191, 36, 0.5); animation: pulseUlti 1s ease-in-out infinite;' : '';
    return `<div class="ulti-bar${ultiLista ? ' ulti-lista' : ''}" title="ULTI: ${ultiData.nombre} (${cargaActual}/${cargaMax})"><div class="ulti-fill" style="width:${porcentaje}%; background:${colorFondo}; ${glow}"></div></div>`;
}

function _renderSlotObjeto(obj, idx, data, tipoUnidad, indiceUnidad, claseSpan, claseImg, tamano, tamanoImg, esDisco) {
    const iconoHtml = (data.emoji && data.emoji.includes('.webp'))
        ? `<img src="${data.emoji}" class="${claseImg}" alt="${obj}" draggable="false" style="width:${tamanoImg}px;height:${tamanoImg}px;object-fit:contain;display:block;">`
        : `<span style="font-size:${esDisco ? '0.9' : '0.7'}rem;">${data.emoji || (esDisco ? '💿' : '📦')}</span>`;
    const onclickStr = `event.stopPropagation(); if(!combatiendo && typeof desequiparObjeto === 'function') desequiparObjeto('${tipoUnidad}', ${indiceUnidad}, ${idx})`;
    const borderColor = esDisco ? 'rgba(251,191,36,0.6)' : 'rgba(251,191,36,0.3)';
    const bg = esDisco ? 'rgba(251,191,36,0.2)' : 'rgba(0,0,0,0.5)';
    return `<span class="${claseSpan}" data-objeto-index="${idx}" data-objeto-nombre="${obj}" onclick="${onclickStr}" style="display:inline-flex;align-items:center;justify-content:center;width:${tamano}px;height:${tamano}px;background:${bg};border:2px solid ${borderColor};border-radius:6px;cursor:grab;padding:2px;box-sizing:border-box;">${iconoHtml}</span>`;
}

function renderObjetosEquipados(unidad, tipoUnidad, indiceUnidad, esBanquillo = false) {
    if (unidad.esZacian && esBanquillo) return '';
    const tamano = esBanquillo ? 22 : 26;
    const tamanoImg = esBanquillo ? 16 : 20;
    const claseSpan = esBanquillo ? 'objeto-equipado-banquillo' : 'objeto-equipado-tablero';
    const claseImg = esBanquillo ? 'objeto-icon-banquillo' : 'objeto-icon-tablero';
    const normales = [];
    let discoIdx = -1;
    if (unidad.objetos) {
        unidad.objetos.forEach((obj, idx) => {
            const data = OBJETOS[obj];
            if (!data) return;
            if (data.efecto && data.efecto.esDiscoUlti) discoIdx = idx;
            else normales.push({ obj, idx, data });
        });
    }
    const slots = [];
    for (let i = 0; i < 2; i++) {
        if (i < normales.length) {
            const { obj, idx, data } = normales[i];
            slots.push(_renderSlotObjeto(obj, idx, data, tipoUnidad, indiceUnidad, claseSpan, claseImg, tamano, tamanoImg, false));
        } else {
            slots.push(`<span class="${claseSpan} vacio" data-objeto-index="-1" data-objeto-nombre="" style="display:inline-flex;align-items:center;justify-content:center;width:${tamano}px;height:${tamano}px;background:rgba(0,0,0,0.15);border:2px solid rgba(42,58,90,0.3);border-radius:6px;font-size:0.5rem;color:#4a6a8a;box-sizing:border-box;">▢</span>`);
        }
    }
    if (discoIdx !== -1) {
        const obj = unidad.objetos[discoIdx];
        const data = OBJETOS[obj];
        if (data) slots.push(_renderSlotObjeto(obj, discoIdx, data, tipoUnidad, indiceUnidad, claseSpan, claseImg, tamano, tamanoImg, true));
    } else {
        slots.push(`<span class="${claseSpan} vacio slot-ulti" data-objeto-index="-1" data-objeto-nombre="" title="Slot de ULTI (Disco Definitivo)" style="display:inline-flex;align-items:center;justify-content:center;width:${tamano}px;height:${tamano}px;background:rgba(0,0,0,0.25);border:2px dashed rgba(251,191,36,0.25);border-radius:6px;font-size:${esBanquillo ? '0.55' : '0.6'}rem;color:rgba(251,191,36,0.35);box-sizing:border-box;">💿</span>`);
    }
    return slots.join('');
}

function intentarEngancharDrag(cell, tipo, indice, unidad) {
    if (!unidad || typeof engancharDrag !== 'function' || typeof puedeArrastrar !== 'function' || !puedeArrastrar(tipo, indice)) return;
    engancharDrag(cell, tipo, indice);
}

// 🆕 Marca la casilla con la zona del movimiento y programa su limpieza.
// Antes, si la casilla se repintaba con la zona activa (p. ej. al morir la
// unidad y rehacerse la celda), la marca se quedaba para siempre porque el
// temporizador vivía en el elemento antiguo.
function _renderMarcarZona(cell, zona) {
    if (!cell || !zona) return;
    cell.classList.add('mov-zone-marcada', zona.clase);
    if (zona.parpadeo) cell.classList.add('mov-zone-parpadeo');
    if (cell._movZoneLimpieza) clearTimeout(cell._movZoneLimpieza);
    const restante = Math.max(80, (typeof zona.fin === 'number' ? zona.fin : 0) - performance.now());
    cell._movZoneLimpieza = setTimeout(function () {
        if (!cell.isConnected) return;
        Array.from(cell.classList).forEach(function (c) {
            if (c.indexOf('mov-zone-') === 0) cell.classList.remove(c);
        });
        cell._movZoneLimpieza = null;
    }, restante + 80);
}

// Invocación visual localizada: los estados de combate y las posiciones no cambian.
window.EntradaZacian = (() => {
    const DURACION = 1100;
    const spriteAnimations = new WeakMap();
    function marcar(u) {
        if (u?.esZacian) u._entradaZacianPendiente = true;
    }
    function transferir(original, clon, rival = false) {
        if (!clon?.esZacian) return;
        // Si el equipo rival estaba oculto, su primera aparición es al combatir.
        clon._entradaZacianPendiente = !!original._entradaZacianPendiente ||
            (rival && !original._entradaZacianVista);
        clon._entradaZacianInicio = Number.isFinite(original._entradaZacianInicio) &&
            performance.now() - original._entradaZacianInicio < DURACION
            ? original._entradaZacianInicio : undefined;
        original._entradaZacianInicio = undefined;
        original._entradaZacianPendiente = false;
        original._entradaZacianVista = true;
    }
    function pintar(u, cell, combate = false) {
        if (!u?.esZacian || u.muerto || u.hp <= 0 || !cell) return false;
        u._entradaZacianVista = true;
        if (u._entradaZacianPendiente) {
            u._entradaZacianPendiente = false;
            u._entradaZacianInicio = performance.now();
        }
        const inicio = u._entradaZacianInicio;
        if (!Number.isFinite(inicio)) return false;
        const edad = Math.max(0, performance.now() - inicio);
        if (edad >= DURACION || document.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            u._entradaZacianInicio = undefined;
            return false;
        }
        if (cell.querySelector('.zacian-invocacion')) return false;
        const fx = document.createElement('span');
        fx.className = 'zacian-invocacion' + (u.nivel >= 3 ? ' zacian-invocacion-corona' : '');
        fx.setAttribute('aria-hidden', 'true');
        fx.style.setProperty('--zacian-retardo', '-' + edad + 'ms');
        const sprite = cell.querySelector('.unit-sprite');
        const r = cell.getBoundingClientRect?.(), sr = sprite?.getBoundingClientRect?.();
        if (r?.height > 0 && sr?.height > 0) {
            // Escalar el sello a los pies del sprite real, también en móvil.
            const pies = Math.max(26, Math.min(70, (sr.bottom-r.top)/r.height*100 - 3));
            fx.style.setProperty('--zacian-pies', pies.toFixed(1)+'%');
        }
        fx.innerHTML = '<i class="zacian-sello"></i><i class="zacian-sello-interior"></i><i class="zacian-corte"></i>' +
            Array.from({length: 9}, (_, i) => {
                const a = i * Math.PI * 2 / 9;
                return '<i class="zacian-chispa" style="--dx:' + (Math.cos(a)*110).toFixed(1) +
                    '%;--dy:' + (Math.sin(a)*110).toFixed(1) + '%;--angulo:' + (i*40) + 'deg"></i>';
            }).join('');
        cell.appendChild(fx);
        setTimeout(() => fx.remove(), DURACION - edad + 30);
        // Solo una animación por imagen; los repintados conservan el GIF.
        // No escribir transform/translate durante combate (el motor los usa).
        if (sprite?.animate && !spriteAnimations.has(sprite) && edad < 680) {
            const dir = u.equipo === 'enemy' ? 1 : -1;
            const keyframes = combate ? [
                {opacity:0.55,offset:0},{opacity:1,offset:0.45},{opacity:1,offset:1}
            ] : [
                {opacity:0,translate:(dir*14)+'px 5px',offset:0},
                {opacity:0.25,translate:(dir*12)+'px 4px',offset:0.22},
                {opacity:1,translate:'0px 0px',offset:0.75},
                {opacity:1,translate:'0px 0px',offset:1}
            ];
            try {
                const anim = sprite.animate(keyframes,{duration:680,easing:'ease-out',fill:'none'});
                anim.currentTime = edad;
                spriteAnimations.set(sprite, anim);
                const limpiar = () => { if(spriteAnimations.get(sprite)===anim) spriteAnimations.delete(sprite); };
                anim.onfinish = limpiar;
                anim.oncancel = limpiar;
            } catch (_) { /* El efecto de casilla sigue disponible sin WAAPI. */ }
        }
        return true;
    }
    return { marcar, transferir, pintar };
})();

function renderizarTableroJugador() {
    const grid = document.getElementById("playerBoard");
    if (!grid) return;
    const _canvasFuego = grid.querySelector(':scope > canvas.fuego-canvas');
    let _auraFuego = false;
    try {
        const _s = (typeof getSinergiasActivas === 'function') ? getSinergiasActivas() : null;
        _auraFuego = !!(_s && _s.types && _s.types['Fuego'] && _s.types['Fuego'].nivel >= 2);
    } catch (e) { }
    const spritesPrevios = _recogerSpritesPrevios(grid);
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = "repeat(4, 1fr)";
    grid.style.maxWidth = "720px";

    // 👀 MODO ESPÍA: solo se ve al rival espiado; mi tablero queda vacío.
    const ocultarJugadorEspia = (typeof enModoEspiaVisual === 'function' && enModoEspiaVisual());

    // estilo TFT: numero en cada casilla que puedes usar segun tu nivel
    let _maxU = 1;
    try { _maxU = (typeof maxUnidadesTablero === 'function') ? maxUnidadesTablero() : 1; } catch (e) { _maxU = 1; }
    // si acabas de subir de nivel (mas espacio), la casilla nueva se resalta
    const _prevMax = (typeof window._maxUnidadesRenderPrev === 'number') ? window._maxUnidadesRenderPrev : _maxU;
    if (_maxU > _prevMax) {
        window._slotNuevoHasta = Date.now() + 4500;
        window._slotNuevoIndice = _maxU - 1;
        try {
            if (typeof addConsoleMessage === 'function') {
                addConsoleMessage('\u2b06\ufe0f \u00a1Nivel ' + (typeof nivelJugador !== 'undefined' ? nivelJugador : '?')
                    + '! Nuevo hueco en el tablero (' + _maxU + ' unidades)', 'level');
            }
        } catch (e) { }
    }
    window._maxUnidadesRenderPrev = _maxU;
    // contador de unidades (estilo TFT: 0/5 en neon)
    try {
        let cont = document.getElementById('cuentaUnidades');
        const wrap = grid.parentElement;
        if (!cont && wrap) {
            cont = document.createElement('div');
            cont.id = 'cuentaUnidades';
            cont.innerHTML = '<span class="cu-num" id="cuNum">0</span><span class="cu-sep">/</span><span class="cu-max" id="cuMax">0</span>';
            wrap.appendChild(cont);
        }
        if (cont) {
            const usadas = ocultarJugadorEspia ? 0 : ((typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero.filter(Boolean).length : 0);
            const numEl = document.getElementById('cuNum');
            const maxEl = document.getElementById('cuMax');
            if (numEl) numEl.textContent = usadas;
            if (maxEl) maxEl.textContent = _maxU;
            cont.classList.toggle('cu-lleno', usadas >= _maxU);
            // Se oculta solo cuando el tablero esta LLENO (no queda hueco):
            // asi en cada ronda se ve cuantas unidades puedes poner todavia.
            cont.classList.toggle('cu-oculto', ocultarJugadorEspia || usadas >= _maxU);
        }
    } catch (e) { }



        for (let i = 0; i < tablero.length; i++) {
        const u = ocultarJugadorEspia ? null : tablero[i];
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.tipo = 'tablero';
        cell.dataset.indice = i;
        cell.dataset.coord = getCoordenadaCasilla(i, 'player');

        if (u) {
            cell.classList.add('has-unit', 'team-player');
            if (u.esZacian) cell.classList.add('cost-5');
            else if (u.costeOriginal) cell.classList.add('cost-' + u.costeOriginal);
            if (u.poisonStacks && u.poisonStacks.length > 0) cell.classList.add('casilla-veneno');
            if (u._quemado || u.burnDamage > 0) cell.classList.add('casilla-quemadura');

            let spriteClases = '';
            if (u.frozen) spriteClases += u._shockParalysis ? ' paralyzed' : ' frozen';
            if (u._quemado || u.burnDamage > 0) spriteClases += ' burn';

            const tieneDiscoEnObjetos = u.objetos && u.objetos.some(o => { const obj = window.OBJETOS && window.OBJETOS[o]; return obj && obj.efecto && obj.efecto.esDiscoUlti; });
            if (tieneDiscoEnObjetos !== u.tieneDiscoUlti) {
                u.tieneDiscoUlti = tieneDiscoEnObjetos;
                if (!tieneDiscoEnObjetos) { u.ultiCarga = 0; u.ultiLista = false; u._ultiAvisada = false; }
            }

            const objetosHtml = renderObjetosEquipados(u, 'tablero', i, false);
            const objetosContenedor = objetosHtml ? `<div class="objetos-equipados" style="display:flex;gap:4px;justify-content:center;align-items:center;position:relative;width:100%;padding:2px 4px;z-index:3;min-height:26px;margin-top:6px;">${objetosHtml}</div>` : '';

                        cell.innerHTML = `
                ${renderSpriteHtml(u, spriteClases, 'player')}
                <span class="unit-name ${u.esShiny ? 'shiny-name' : ''}">${u.pokemon.nombre}</span>
                <div class="unit-traits-left">${renderTraitsHtml(u.pokemon)}</div>
                <div class="hp-shock-wrap">
                    ${renderHPBar(u)}
                    ${renderShockStacks(u, true)}
                </div>
                ${renderEnergyBar(u)}
                ${renderUltiBar(u)}
                ${objetosContenedor}
                ${renderEstrellasHtml(u.nivel, renderEscudoRoto(u))}
                ${renderBadgeFrontBack(u)}
                ${renderFrostStacks(u)}
                ${renderIconoLlamarada(u)}
            `;
            _reutilizarSpriteEnCelda(cell, spritesPrevios, _claveSpriteUnidad(u));
            // DOBLE CLICK para abrir la carta (tambien en combate, para vender)
            registrarDoblePulsacion(cell, function (e) {
                e.stopPropagation();
                if (e.target.closest('.objetos-equipados')) return;
                if (objetoSeleccionado) { equiparObjetoDesdeBaul(objetoSeleccionado.index, 'tablero', i); return; }
                if (tablero[i]) abrirCarta('tablero', i);
            });

        } else {
            cell.innerHTML = '<span class="tablero-marcador-vacio" style="font-size:1.2rem;opacity:0.15;">▫</span>';
            cell.style.cssText = 'font-size:0.8rem;color:#4a6a8a;background:transparent;border:2px solid #2a3a5a;box-shadow:none;';
            cell.addEventListener('click', function (e) { e.stopPropagation(); });
        }
                grid.appendChild(cell);
        if (combatiendo || window._spritesEnCombate || u?.esMonstruo) window.EscudosEsfera?.actualizar(u, cell);
        window.EntradaZacian?.pintar(u, cell);
        intentarEngancharDrag(cell, 'tablero', i, u);

        // 🆕 FIX: volver a aplicar la zona activa si existe
        if (typeof _zonaActivaEn === 'function') {
            const coords = coordsDesdeIndice(i, 'player');
            const zona = _zonaActivaEn(coords._filaGlobal, coords._colGlobal);
            if (zona) _renderMarcarZona(cell, zona);
        }
    }
    if (_canvasFuego) grid.appendChild(_canvasFuego);
}

function renderizarBanquilloJugador() {
    const grid = document.getElementById("banquilloGrid");
    if (!grid) return;
    const spritesPrevios = _recogerSpritesPrevios(grid);
    grid.innerHTML = "";
    // 👀 MODO ESPÍA: el banquillo propio tampoco se muestra.
    const ocultarJugadorEspia = (typeof enModoEspiaVisual === 'function' && enModoEspiaVisual());
    for (let i = 0; i < banquillo.length; i++) {
        const u = ocultarJugadorEspia ? null : banquillo[i];
        const cell = document.createElement('div');
        cell.className = 'bank-cell';
        cell.dataset.tipo = 'banquillo';
        cell.dataset.indice = i;

        if (u) {
            cell.classList.add('has-unit', 'team-player');
            if (u.esZacian) cell.classList.add('cost-5');
            else if (u.costeOriginal) cell.classList.add('cost-' + u.costeOriginal);
            cell.innerHTML = `
                ${renderSpriteHtml(u, '', 'player')}
                <span class="unit-name ${u.esShiny ? 'shiny-name' : ''}">${u.pokemon.nombre}</span>
                ${renderEstrellasHtml(u.nivel)}
                <div class="unit-traits-left">${renderTraitsHtml(u.pokemon)}</div>
            `;
            _reutilizarSpriteEnCelda(cell, spritesPrevios, _claveSpriteUnidad(u));
            // DOBLE CLICK para abrir la carta (tambien en combate, para vender)
            registrarDoblePulsacion(cell, function (e) {
                e.stopPropagation();
                if (objetoSeleccionado) { equiparObjetoDesdeBaul(objetoSeleccionado.index, 'banquillo', i); return; }
                if (banquillo[i]) abrirCarta('banquillo', i);
            });
        } else {
            cell.textContent = '▢';
            cell.style.cssText = 'font-size:0.8rem;opacity:0.2;color:#4a6a8a;background:transparent;';
            cell.addEventListener('click', function (e) { e.stopPropagation(); });
        }
        grid.appendChild(cell);
        intentarEngancharDrag(cell, 'banquillo', i, u);
    }
}

function renderizarTableroEnemigo() {
    const grid = document.getElementById("enemigoBoard");
    if (!grid) return;
    const _canvasFuego = grid.querySelector(':scope > canvas.fuego-canvas');
    let _auraFuego = false;
    try {
        const _s = (typeof getSinergiasActivasEnemigo === 'function') ? getSinergiasActivasEnemigo() : null;
        _auraFuego = !!(_s && _s.types && _s.types['Fuego'] && _s.types['Fuego'].nivel >= 2);
    } catch (e) { }
    const spritesPrevios = _recogerSpritesPrevios(grid);
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = "repeat(4, 1fr)";
    grid.style.maxWidth = "720px";

    // 🕒 FASE DE PREPARACIÓN: el equipo del rival no se muestra hasta que
    //    empieza el combate (las casillas se pintan vacías).
    const ocultarRivalPrep = (typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion());

        for (let i = 0; i < enemyBoard.length; i++) {
        const u = ocultarRivalPrep ? null : enemyBoard[i];
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.tipo = 'enemigo';
        cell.dataset.indice = i;
        cell.dataset.coord = getCoordenadaCasilla(i, 'enemy');

        if (u) {
            cell.classList.add('has-unit', 'team-enemy');
            if (u.esZacian) cell.classList.add('cost-5');
            else if (u.costeOriginal) cell.classList.add('cost-' + u.costeOriginal);
            if (u.poisonStacks && u.poisonStacks.length > 0) cell.classList.add('casilla-veneno');
            if (u._quemado || u.burnDamage > 0) cell.classList.add('casilla-quemadura');

            let spriteClases = '';
            if (u.frozen) spriteClases += u._shockParalysis ? ' paralyzed' : ' frozen';
            // Los sprites rivales no llevan el tinte de quemadura

            const tieneDiscoEnObjetos = u.objetos && u.objetos.some(o => { const obj = window.OBJETOS && window.OBJETOS[o]; return obj && obj.efecto && obj.efecto.esDiscoUlti; });
            if (tieneDiscoEnObjetos !== u.tieneDiscoUlti) {
                u.tieneDiscoUlti = tieneDiscoEnObjetos;
                if (!tieneDiscoEnObjetos) { u.ultiCarga = 0; u.ultiLista = false; u._ultiAvisada = false; }
            }

            const objetosHtml = renderObjetosEquipados(u, 'enemigo', i, false);
            const objetosContenedor = objetosHtml ? `<div class="objetos-equipados" style="display:flex;gap:4px;justify-content:center;align-items:center;position:relative;width:100%;padding:2px 4px;z-index:3;min-height:26px;margin-top:6px;">${objetosHtml}</div>` : '';

                        cell.innerHTML = `
                ${renderSpriteHtml(u, spriteClases, 'enemy')}
                <span class="unit-name ${u.esShiny ? 'shiny-name' : ''}">${u.pokemon.nombre}</span>
                <div class="unit-traits-left">${renderTraitsHtml(u.pokemon)}</div>
                <div class="hp-shock-wrap">
                    ${renderHPBar(u)}
                    ${renderShockStacks(u, true)}
                </div>
                ${renderEnergyBar(u)}
                ${renderUltiBar(u)}
                ${objetosContenedor}
                ${renderEstrellasHtml(u.nivel, renderEscudoRoto(u))}
                ${renderBadgeFrontBack(u)}
                ${renderFrostStacks(u)}
                ${renderIconoLlamarada(u)}
            `;
            _reutilizarSpriteEnCelda(cell, spritesPrevios, _claveSpriteUnidad(u));

            cell.style.cursor = 'pointer';
            // 🆕 DOBLE CLICK para abrir la carta
            registrarDoblePulsacion(cell, function (e) {
                e.stopPropagation();
                // 🧪 La ficha rival también se abre durante combate creativo.
                if (combatiendo && window.modoCreativo !== true) return;
                if (e.target.closest('.objetos-equipados')) return;
                if (objetoSeleccionado && objetoSeleccionado.lado === 'enemigo' && enemyBoard[i]) { equiparObjetoAEnemigo(objetoSeleccionado.index, 'enemigo', i); return; }
                if (enemyBoard[i]) abrirCarta('enemigo', i);
            });

        } else {
            cell.innerHTML = '<span class="tablero-marcador-vacio" style="font-size:1.2rem;opacity:0.15;">▢</span>';
            cell.style.cssText = 'font-size:0.8rem;color:#4a6a8a;background:transparent;border:2px solid #2a3a5a;box-shadow:none;cursor:default;';
            cell.addEventListener('click', function (e) { e.stopPropagation(); });
        }
                grid.appendChild(cell);
        if (combatiendo || window._spritesEnCombate || u?.esMonstruo) window.EscudosEsfera?.actualizar(u, cell);
        window.EntradaZacian?.pintar(u, cell);
        intentarEngancharDrag(cell, 'enemigo', i, u);

        // 🆕 FIX: volver a aplicar la zona activa si existe
        if (typeof _zonaActivaEn === 'function') {
            const coords = coordsDesdeIndice(i, 'enemy');
            const zona = _zonaActivaEn(coords._filaGlobal, coords._colGlobal);
            if (zona) _renderMarcarZona(cell, zona);
        }
    }
    if (_canvasFuego) grid.appendChild(_canvasFuego);
}

function renderizarBanquilloEnemigo() {
    const grid = document.getElementById("enemyBanquilloGrid");
    if (!grid) return;
    const spritesPrevios = _recogerSpritesPrevios(grid);
    grid.innerHTML = "";
    // 🕒 FASE DE PREPARACIÓN: banquillo rival oculto hasta el combate.
    const ocultarRivalPrep = (typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion());
    for (let i = 0; i < enemyBanquillo.length; i++) {
        const u = ocultarRivalPrep ? null : enemyBanquillo[i];
        const cell = document.createElement('div');
        cell.className = 'bank-cell';
        cell.dataset.tipo = 'enemigoBanquillo';
        cell.dataset.indice = i;

        if (u) {
            cell.classList.add('has-unit', 'team-enemy');
            if (u.esZacian) cell.classList.add('cost-5');
            else if (u.costeOriginal) cell.classList.add('cost-' + u.costeOriginal);
            cell.innerHTML = `
                ${renderSpriteHtml(u, '', 'enemy')}
                <span class="unit-name ${u.esShiny ? 'shiny-name' : ''}">${u.pokemon.nombre}</span>
                <div class="unit-traits-left">${renderTraitsHtml(u.pokemon)}</div>
                ${renderEstrellasHtml(u.nivel)}
            `;
            _reutilizarSpriteEnCelda(cell, spritesPrevios, _claveSpriteUnidad(u));
            cell.style.cursor = 'pointer';
            // 🆕 DOBLE CLICK para abrir la carta
            registrarDoblePulsacion(cell, function (e) {
                e.stopPropagation();
                // 🧪 La ficha rival también se abre durante combate creativo.
                if (combatiendo && window.modoCreativo !== true) return;
                if (objetoSeleccionado && objetoSeleccionado.lado === 'enemigo' && enemyBanquillo[i]) { equiparObjetoAEnemigo(objetoSeleccionado.index, 'enemigoBanquillo', i); return; }
                if (enemyBanquillo[i]) abrirCarta('enemigoBanquillo', i);
            });
        } else {
            cell.textContent = '▢';
            cell.style.cssText = 'font-size:0.8rem;opacity:0.2;color:#4a6a8a;background:transparent;cursor:default;';
            cell.addEventListener('click', function (e) { e.stopPropagation(); });
        }
        grid.appendChild(cell);
        intentarEngancharDrag(cell, 'enemigoBanquillo', i, u);
    }
}

// 🕒 Refresca solo la parte visual del rival (tablero, banquillo, sinergias
//    y contadores). Se usa al entrar/salir de la fase de preparación.
function refrescarVisibilidadEquipoRival() {
    try { renderizarTableroEnemigo(); } catch (e) { }
    try { renderizarBanquilloEnemigo(); } catch (e) { }
    try { if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo(); } catch (e) { }
    try { if (typeof mostrarSinergiasConChips === 'function') mostrarSinergiasConChips('enemySinergiasTitulo'); } catch (e) { }
}
window.refrescarVisibilidadEquipoRival = refrescarVisibilidadEquipoRival;


function renderizarTiendaObjetos() {
    const shopObjetos = document.getElementById("shopObjetos");
    const tiendaObjetosGrid = document.getElementById("tiendaObjetosGrid");
    if (!shopObjetos || !tiendaObjetosGrid) return;
    // 🆕 FIX: no pintar objetos sobrantes de la ronda de objetos anterior
    if (typeof asegurarTiendaObjetosDeRonda === 'function') asegurarTiendaObjetosDeRonda();
    if (objetosEnTienda.length > 0 && debeAparecerTiendaObjetos(ronda) && !objetoCompradoEstaRonda) {
        shopObjetos.style.display = 'block';
        tiendaObjetosGrid.innerHTML = "";
        const hint = document.getElementById("shopObjetosHint");
        if (hint) hint.textContent = `Compra 1 objeto (GRATIS) - Disponible`;
        objetosEnTienda.forEach(nombre => {
            const obj = OBJETOS[nombre];
            if (!obj) return;
            const card = document.createElement('div');
            card.className = 'objeto-card';
            let iconoHtml = '';
            if (obj.emoji && obj.emoji.includes('.webp')) iconoHtml = `<img src="${obj.emoji}" class="objeto-icon" alt="${nombre}" draggable="false">`;
            else iconoHtml = obj.emoji || '📦';
            card.innerHTML = `
                <span class="objeto-emoji" style="font-size:2rem;">${iconoHtml}</span>
                <span class="objeto-nombre">${nombre}</span>
                <span class="objeto-comprado">✅ GRATIS</span>
                <div class="objeto-tooltip">
                    <span class="tooltip-titulo">${nombre}</span>
                    <span class="tooltip-desc">${obj.descripcion}</span>
                    ${obj.requerido ? `<span class="tooltip-requerido">🔒 Requiere: ${obj.requerido}</span>` : ''}
                </div>
            `;
            card.addEventListener('click', function (e) { e.stopPropagation(); comprarObjeto(nombre); });
            tiendaObjetosGrid.appendChild(card);
        });
        if (!sonidoObjetosReproducido) { playSonidoObjetos(); sonidoObjetosReproducido = true; addConsoleMessage('🔊 ¡TIENDA DE OBJETOS DISPONIBLE!', 'shop-objetos'); }
    } else {
        shopObjetos.style.display = 'none';
        sonidoObjetosReproducido = false;
    }
}

function _pintarCartaArticuno(elemento) {
    if (!elemento) return;
    elemento.className = 'board-cell has-unit team-player cost-articuno';
    elemento.classList.add('articuno-cell');
    // Usamos el mismo renderizador que el resto de unidades: aplica escala
    // (1.3), volteo correcto según el lado y fallback de sprite.
    const unidadFalsa = {
        pokemon: { nombre: 'Articuno', spriteId: 144, id: 144, tipos: ['Hielo', 'Volador'] },
        esShiny: false,
        spriteIdAlternativo: null
    };
    elemento.innerHTML = renderSpriteHtml(unidadFalsa, '', 'player');
    const nombre = document.createElement('span');
    nombre.className = 'unit-name';
    nombre.textContent = 'Articuno';
    elemento.appendChild(nombre);
    const traits = document.createElement('div');
    traits.className = 'unit-traits-left';
    traits.innerHTML = `<span class="trait-icon">${getIconoTipo('Hielo')}</span><span class="trait-icon">${getIconoTipo('Volador')}</span>`;
    elemento.appendChild(traits);
    const hpContainer = document.createElement('div');
    hpContainer.className = 'unit-hp-container';
    hpContainer.innerHTML = `<div class="unit-hp-bar tft-style team-player"><div class="hp-fill" style="width:100%;"></div><div class="hp-segments">${renderHpSegmentsHtml(800)}</div></div>`;
    elemento.appendChild(hpContainer);
    const energyBar = document.createElement('div');
    energyBar.className = 'energy-bar';
    energyBar.innerHTML = `<div class="energy-fill" style="width:0%;"></div>`;
    elemento.appendChild(energyBar);
    const badge = document.createElement('div');
    badge.style.cssText = `position:absolute;top:2px;left:50%;transform:translateX(-50%);font-size:0.35rem;font-weight:700;padding:1px 6px;border-radius:4px;z-index:10;letter-spacing:0.5px;text-transform:uppercase;font-family:'Segoe UI',Arial,sans-serif;pointer-events:none;color:#67e8f9;background:rgba(0,0,0,0.7);border:1px solid rgba(103,232,249,0.4);text-shadow:0 0 10px rgba(103,232,249,0.4);">❄️ INVOCADO</div>`;
    elemento.appendChild(badge);
    elemento.style.cursor = 'default';
    elemento.style.pointerEvents = 'none';
    elemento.style.boxShadow = '0 0 40px rgba(103, 232, 249, 0.4), inset 0 0 40px rgba(103, 232, 249, 0.15)';
}

// Índice de la casilla libre donde se coloca Articuno (la misma de antes:
// el primer hueco libre del tablero de preparación).
function _indiceCeldaArticunoVirtual() {
    if (typeof tablero === 'undefined' || !Array.isArray(tablero)) return -1;
    for (let i = 0; i < tablero.length; i++) if (tablero[i] === null) return i;
    return -1;
}

// Articuno es una invocación visual: la ocupación procede de los clones vivos,
// incluidos enemigos que ya cruzaron a nuestro lado. No alteramos su ruta.
function _indiceCeldaArticuno(lado, preferida = -1) {
    const enemy = lado === 'enemy';
    const offset = enemy ? 4 : 0;
    const ocupadas = new Set();
    for (const u of [...(window.jugadores || []), ...(window.rivales || [])]) {
        if (!u || u.muerto || u.hp <= 0 || u.esArticuno) continue;
        if (typeof movAsegurarPosicionGlobal === 'function') movAsegurarPosicionGlobal(u);
        if (Number.isInteger(u._filaGlobal) && u._colGlobal >= offset && u._colGlobal < offset + 4)
            ocupadas.add(u._filaGlobal * 4 + u._colGlobal - offset);
    }
    if (Number.isInteger(preferida) && preferida >= 0 && preferida < 20 && !ocupadas.has(preferida)) return preferida;
    // Centro trasero, laterales próximos, extremos; después la siguiente columna.
    for (const col of enemy ? [3,2,1,0] : [0,1,2,3])
        for (const fila of [2,1,3,0,4]) {
            const indice = fila * 4 + col;
            if (!ocupadas.has(indice)) return indice;
        }
    return -1;
}

function mostrarArticunoEnCasilla(lado = 'player') {
    const enemy = lado === 'enemy', clave = enemy ? '_articunoFlotanteEnemy' : '_articunoFlotantePlayer';
    if (window[clave]) return;
    if (!document.getElementById(enemy ? 'enemigoBoard' : 'playerBoard')) return;
    const img = document.createElement('img'), sombra = document.createElement('div');
    img.className = 'articuno-flotante';
    img.src = getSpriteUrl(144, 'Articuno', false); img.alt = 'Articuno';
    img.setAttribute('draggable', 'false');
    sombra.setAttribute('aria-hidden', 'true');
    img.style.cssText = 'position:fixed;z-index:6001;pointer-events:none;object-fit:contain;opacity:0;image-rendering:pixelated;transform-origin:50% 70%;filter:drop-shadow(0 3px 4px #0e26396b)';
    sombra.style.cssText = 'position:fixed;z-index:6000;pointer-events:none;opacity:0;border-radius:50%;background:radial-gradient(ellipse,#061a328c 10%,#10213660 44%,transparent 73%)';
    (document.fullscreenElement || document.body).append(sombra,img);
    img._sombraArticuno = sombra; window[clave] = img;
    let inicio = performance.now(), indice = -1, ultimaConsulta = -Infinity;
    const duracion = 1350;
    function frame(ahora) {
        if (window[clave] !== img || !img.isConnected) return;
        const grid = document.getElementById(enemy ? 'enemigoBoard' : 'playerBoard');
        if (ahora - ultimaConsulta >= 80) {
            indice = _indiceCeldaArticuno(lado,indice);
            ultimaConsulta = ahora;
        }
        const cell = indice >= 0 && grid?.children[indice];
        const r = cell && cell.getBoundingClientRect();
        // No se ocupa ni se bloquea una casilla de combate. Si toda la
        // mitad está llena, ocultar el sprite hasta que haya espacio.
        if (!r || r.width < 5 || r.height < 5) { img.style.opacity = '0'; sombra.style.opacity = '0'; }
        else {
            const own = grid.getBoundingClientRect(), other = document.getElementById(enemy?'playerBoard':'enemigoBoard')?.getBoundingClientRect();
            const dir = other ? (other.left > own.left ? 1 : -1) : (enemy ? -1 : 1);
            const size = Math.min(r.width*2,r.height*2.5,Math.min(window.innerWidth,window.innerHeight)*.28);
            const x=r.left+r.width/2,y=r.top+r.height*.9;
            const elapsed = ahora-inicio, q=Math.max(0,Math.min(1,elapsed/duracion)), smooth=q*q*(3-2*q);
            const dy=-(y+window.innerHeight*.38)*(1-smooth)+ (elapsed>duracion+350?Math.sin((elapsed-duracion-350)*.003)*r.height*.021:0);
            const dx=-dir*window.innerWidth*.10*(1-smooth)+Math.sin(q*Math.PI)*dir*window.innerWidth*.035;
            const settle=elapsed>=duracion&&elapsed<duracion+350?Math.sin((elapsed-duracion)/350*Math.PI)*r.height*.07:0;
            img.style.left=(x-size/2)+'px';img.style.top=(y-size*.79)+'px';
            img.style.width=size+'px';img.style.height=size+'px';
            img.style.opacity='1';img.style.transform='translate('+dx+'px,'+(dy+settle)+'px) scale('+(.72+.28*smooth)+') scaleX('+(-dir)+')';
            sombra.style.left=(x-r.width*.445)+'px';sombra.style.top=(y-r.height*.17)+'px';
            sombra.style.width=r.width*.89+'px';sombra.style.height=r.height*.30+'px';
            sombra.style.opacity=String(.10+.62*smooth);sombra.style.transform='scale('+(.55+.45*smooth)+')';
        }
        img._rafArticuno=requestAnimationFrame(frame);
    }
    img._rafArticuno=requestAnimationFrame(frame);
}

function ocultarArticunoEnCasilla() {
    for (const clave of ['_articunoFlotantePlayer','_articunoFlotanteEnemy']) {
        const img=window[clave];
        if(img){if(img._rafArticuno)cancelAnimationFrame(img._rafArticuno);img._sombraArticuno?.remove();img.remove();}
        window[clave]=null;
    }
    window._articunoFlotante=null;
}

function renderizarUnidadesVirtuales() {
    // Durante el combate no se pinta la carta virtual (Articuno se muestra
    // con su sprite flotante en mostrarArticunoEnCasilla).
    if (typeof combatiendo !== 'undefined' && combatiendo) return;
    if (!window.unidadesVirtuales || window.unidadesVirtuales.length === 0) return;
    const grid = document.getElementById("playerBoard");
    if (!grid) return;
    const celdasLibres = [];
    for (let i = 0; i < tablero.length; i++) if (tablero[i] === null) celdasLibres.push(i);
    window.unidadesVirtuales.forEach((unidadVirtual, idxVirtual) => {
        if (!unidadVirtual || !unidadVirtual.esArticuno) return;
        if (idxVirtual >= celdasLibres.length) return;
        const indiceCelda = celdasLibres[idxVirtual];
        const cellVirtual = grid.children[indiceCelda];
        if (!cellVirtual) return;
        _pintarCartaArticuno(cellVirtual);
    });
}

function renderizar() {
    if (window.CreativeMovLab?.sesionActiva() && combatiendo && window.jugadores && window.rivales) {
        renderizarCombate(); return;
    }
    // 🎉 Celebración de fin de combate en curso: NO se repinta el tablero ahora
    //    (destruiría las cartas que celebran y sus capas de luz/confeti). El
    //    repintado se APLAZA y se ejecuta una sola vez al terminar.
    //    Un cambio real de estado (abandonar/reiniciar/cambiar de tablero
    //    observado/nuevo combate) ya llama antes a CelebracionCombate.cancelar()
    //    desde su controlador, así que aquí no se cancela nada.
    if (window.CelebracionCombate && typeof window.CelebracionCombate.activa === 'function' && window.CelebracionCombate.activa()) {
        if (typeof window.CelebracionCombate.diferirRender === 'function') {
            window.CelebracionCombate.diferirRender(renderizar);
            console.log('[CELEBRACIÓN] renderizar() diferido: celebración en curso');
            return;
        }
    }
    aplicarSinergias();
    // 🎬 Durante la animación de evolución/fusión no se repintan las cartas
    //    del jugador: la animación usa clones visuales y llama a renderizar()
    //    en la fase de regreso, cuando la carta ya va a aterrizar.
    if (!window._evolucionFusionBloqueaRender) {
        renderizarTableroJugador();
        renderizarUnidadesVirtuales();
        renderizarBanquilloJugador();
    }
    renderizarTiendaObjetos();
    renderizarTableroEnemigo();
    renderizarBanquilloEnemigo();
    actualizarBarrasZacian();
    actualizarInfoJugador();
    actualizarInfoEnemigo();
        const faseStats = document.getElementById("faseStats");
    const faseStatsNum = document.getElementById("faseStatsNum");
    if (faseStatsNum) {
        faseStatsNum.textContent = fase;
    } else if (faseStats) {
        faseStats.innerHTML = `Ronda <span id="faseStatsNum">${fase}</span>`;
    }
    // 🆕 FIX: asegurar que el badge siempre está visible
    if (faseStats) {
        faseStats.style.display = 'inline-flex';
        faseStats.style.opacity = '1';
        faseStats.style.transform = 'scale(1)';
    }
    aplicarSinergiasEnemigo();
    actualizarBadgeBaul();
    if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();
    if (baulPanelAbierto) renderizarBaulPanel();
    if (typeof cartaSinergiaAbierta !== 'undefined' && cartaSinergiaAbierta && typeof actualizarCartaSinergia === 'function') actualizarCartaSinergia();
    actualizarObjetosVerticales('jugador');
    actualizarObjetosVerticales('enemigo');
    if (window.postCombateData) {
        const btnPost = document.getElementById('btnPostCombate');
        if (btnPost) { btnPost.style.display = 'flex'; btnPost.style.visibility = 'visible'; btnPost.style.opacity = '1'; btnPost.disabled = false; }
    }
    if (typeof refrescarDragObjetosEquipados === 'function') refrescarDragObjetosEquipados();
    // 🎞️ Precarga en segundo plano de los GIF de combate del equipo que
    // está en el tablero: al iniciar el combate el cambio estático → GIF
    // es instantáneo y no parpadea.
    if (!enCombatePrecargaGifs()) {
        try {
            const _precargarLista = (lista) => {
                if (!lista || typeof precargarSpriteAnimado !== 'function') return;
                for (let i = 0; i < lista.length; i++) {
                    const u = lista[i];
                    if (!u || !u.pokemon) continue;
                    const sid = u.spriteIdAlternativo || u.pokemon.spriteId;
                    precargarSpriteAnimado(sid, u.pokemon.nombre, u.esShiny === true);
                }
            };
            _precargarLista(typeof tablero !== 'undefined' ? tablero : null);
            _precargarLista(typeof enemyBoard !== 'undefined' ? enemyBoard : null);
            _precargarLista(typeof banquillo !== 'undefined' ? banquillo : null);
            _precargarLista(typeof enemyBanquillo !== 'undefined' ? enemyBanquillo : null);
        } catch (e) { }
    }
    window.CreativeMovLab?.refrescar();
}

function enCombatePrecargaGifs() {
    return (window._spritesEnCombate === true) || window.SPRITES_ESTATICOS === true;
}

function renderizarTablero(lado, unidades) {
    if (!unidades) return;
    const gridId = lado === 'player' ? 'playerBoard' : 'enemigoBoard';
    const grid = document.getElementById(gridId);
    if (!grid) return;
    _engancharDobleFichaCombate(grid);

    // 🔑 Preservar los <img> de sprite existentes para no reiniciar la animación
    // del GIF (lo que provocaba el parpadeo "desaparece/aparece" en cada re-render).
    const spritesPrevios = new Map();
    for (const cell of Array.from(grid.children)) {
        const key = cell.dataset && cell.dataset.spriteUid;
        if (key) {
            const img = cell.querySelector ? cell.querySelector('.unit-sprite') : null;
            if (img) spritesPrevios.set(key, img);
        }
    }

    const _canvasFuego = grid.querySelector(':scope > canvas.fuego-canvas');
    // 🆕 FIX: el aura depende del EQUIPO de la unidad, no del tablero donde se
    // pinta. Durante el combate una unidad puede cruzar a la mitad contraria y
    // antes perdía su aura de Fuego al renderizarse en el tablero rival.
    // Se calcula de forma perezosa para no duplicar trabajo en cada repintado.
    let _auraFuegoPlayer = null, _auraFuegoEnemy = null;
    const _auraFuegoDe = function (equipo) {
        if (equipo === 'player') {
            if (_auraFuegoPlayer === null) {
                try {
                    const _sp = (typeof getSinergiasActivas === 'function') ? getSinergiasActivas() : null;
                    _auraFuegoPlayer = !!(_sp && _sp.types && _sp.types['Fuego'] && _sp.types['Fuego'].nivel >= 2);
                } catch (e) { _auraFuegoPlayer = false; }
            }
            return _auraFuegoPlayer;
        }
        if (_auraFuegoEnemy === null) {
            try {
                const _se = (typeof getSinergiasActivasEnemigo === 'function') ? getSinergiasActivasEnemigo() : null;
                _auraFuegoEnemy = !!(_se && _se.types && _se.types['Fuego'] && _se.types['Fuego'].nivel >= 2);
            } catch (e) { _auraFuegoEnemy = false; }
        }
        return _auraFuegoEnemy;
    };
    grid.innerHTML = '';
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
    // El gap lo define el CSS (también en combate) para no separar los
    // tableros ni cambiar el tamaño de las cartas al empezar a pelear.
    grid.style.maxWidth = '720px';
    // No fijar el margin vertical aquí: el CSS mantiene la bajada del
    // tablero (margin-top) también durante el combate.
    grid.style.alignItems = 'start';
    const totalSlots = TOTAL_CASILLAS_LADO;
    const unidadPorIndice = new Map();
    for (let u of unidades) {
        if (!u || u.muerto || u.hp <= 0) continue;
        if (typeof movAsegurarPosicionGlobal === 'function') movAsegurarPosicionGlobal(u);
        const fila = u._filaGlobal;
        const col = u._colGlobal;
        if (typeof fila !== 'number' || typeof col !== 'number') continue;
        const ladoVisual = (col <= 3) ? 'player' : 'enemy';
        if (ladoVisual !== lado) continue;
        let indiceLocal = lado === 'player' ? fila * COLUMNAS_ARENA + col : fila * COLUMNAS_ARENA + (col - 4);
        if (indiceLocal < 0 || indiceLocal >= totalSlots) continue;
        if (unidadPorIndice.has(indiceLocal)) { for (let j = 0; j < totalSlots; j++) { if (!unidadPorIndice.has(j)) { unidadPorIndice.set(j, u); break; } } }
        else unidadPorIndice.set(indiceLocal, u);
    }

    // 🌿 El Campo de Hierba se pinta como una capa de fondo de la rejilla
    // (3×3 casillas), para que el área sea continua y sin costuras.

            for (let i = 0; i < totalSlots; i++) {
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.tipo = lado === 'player' ? 'tablero' : 'enemigo';
        cell.dataset.indice = i;
        cell.dataset.coord = (typeof getCoordenadaCasilla === 'function') ? getCoordenadaCasilla(i, lado) : `${i}`;

        const unidad = unidadPorIndice.get(i) || null;

        if (unidad && !unidad.muerto && unidad.hp > 0) {
            cell.classList.add('has-unit');
            cell.classList.add(unidad.equipo === 'player' ? 'team-player' : 'team-enemy');
            if (unidad.esZacian) cell.classList.add('cost-5');
            else if (unidad.costeOriginal) cell.classList.add('cost-' + unidad.costeOriginal);
            else if (unidad.pokemon && unidad.pokemon.coste) cell.classList.add('cost-' + unidad.pokemon.coste);
            if (unidad.poisonStacks && unidad.poisonStacks.length > 0) cell.classList.add('casilla-veneno');
            if (unidad._quemado || unidad.burnDamage > 0) cell.classList.add('casilla-quemadura');
            const tipoUnidadParaObjetos = (lado === 'player') ? 'tablero' : 'enemigo';
            let objetosHtml = '';
            if (!unidad.esZacian && !unidad.noEquiparObjetos) objetosHtml = renderObjetosEquipados(unidad, tipoUnidadParaObjetos, i, false);
            else if (unidad.esZacian) objetosHtml = renderObjetosEquipados(unidad, tipoUnidadParaObjetos, i, false);
            const objetosContenedor = objetosHtml ? `<div class="objetos-equipados" style="display:flex;gap:4px;justify-content:center;align-items:center;position:relative;width:100%;padding:2px 4px;z-index:3;min-height:26px;margin-top:6px;">${objetosHtml}</div>` : '';
                        cell.innerHTML = `
                ${renderSpriteHtml(unidad, '', unidad.equipo === 'player' ? 'player' : 'enemy', true)}
                ${(_auraFuegoDe(unidad.equipo) && unidad.pokemon.tipos && unidad.pokemon.tipos.includes('Fuego')) ? renderAuraFuegoHtml() : ''}
                ${renderFrostStacks(unidad)}
                <span class="unit-name ${unidad.esShiny ? 'shiny-name' : ''}">${unidad.pokemon.nombre}</span>
                <div class="unit-traits-left">${unidad.pokemon ? renderTraitsHtml(unidad.pokemon) : ''}</div>
                <div class="hp-shock-wrap">
                    ${renderHPBar(unidad)}
                    ${renderShockStacks(unidad, true)}
                </div>
                ${renderEnergyBar(unidad)}
                ${renderUltiBar(unidad)}
                ${objetosContenedor}
                ${renderEstrellasHtml(unidad.nivel || 1, renderEscudoRoto(unidad))}
                ${renderBadgeFrontBack(unidad)}
                ${renderIconoLlamarada(unidad)}
            `;

            // 🔑 Asignar identificador estable y reutilizar el <img> anterior para
            // que el GIF no se reinicie (evita que el sprite parpadee en combate).
            if (unidad._spriteUid === undefined) {
                unidad._spriteUid = (window._spriteUidCounter = (window._spriteUidCounter || 0) + 1);
            }
            const spriteKey = unidad._spriteUid + ':' + (unidad.spriteIdAlternativo || (unidad.pokemon ? unidad.pokemon.spriteId : '')) + ':' + (unidad.esShiny ? 1 : 0);
            cell.dataset.spriteUid = spriteKey;
            window.EstadosNombreCombate?.pintar(unidad,cell);
            const imgPrevio = spritesPrevios.get(spriteKey);
            if (imgPrevio && !imgPrevio.isConnected) {
                imgPrevio.classList.remove('faint-fade-out', 'recall-suck');
                imgPrevio.style.opacity = '';
                imgPrevio.style.filter = '';
                const imgNuevo = cell.querySelector('.unit-sprite');
                if (imgNuevo && imgPrevio.getAttribute('src') === imgNuevo.getAttribute('src')) {
                    _restablecerSpriteReutilizado(imgPrevio, imgNuevo);
                    imgNuevo.replaceWith(imgPrevio);
                }
            }

            // 🖱️ En combate: guardar a qué unidad original corresponde este
            // clon (el índice visual del tablero de combate no es el de
            // tablero/enemyBoard). Se usa al abrir su ficha con doble clic.
            if (typeof combatiendo !== 'undefined' && combatiendo) {
                const orig = _origenDeUnidadCombate(unidad);
                if (orig) {
                    cell.dataset.origTipo = orig.tipo;
                    cell.dataset.origIndice = orig.indice;
                }
            }
        } else {
            cell.classList.add('vacia');
            cell.innerHTML = '<span class="tablero-marcador-vacio" style="font-size:1.2rem;opacity:0.15;">▢</span>';
            cell.style.cssText = 'font-size:0.8rem;color:#4a6a8a;background:transparent;border:2px solid #2a3a5a;';
        }
                grid.appendChild(cell);
        window.EscudosEsfera?.actualizar(unidad, cell);
        window.EntradaZacian?.pintar(unidad, cell, true);

        // 🆕 FIX: volver a aplicar la zona activa si existe
        if (typeof _zonaActivaEn === 'function') {
            const coords = coordsDesdeIndice(i, lado === 'player' ? 'player' : 'enemy');
            const zona = _zonaActivaEn(coords._filaGlobal, coords._colGlobal);
            if (zona) _renderMarcarZona(cell, zona);
        }
    }
    if (_canvasFuego) grid.appendChild(_canvasFuego);
    _actualizarCapasCampoHierba();
}

// 🌿 Capa del Campo de Hierba: un único rectángulo sobre las 9 casillas
// (aunque cruce al tablero rival), con hojas animadas tipo Látigo Cepa.
function _htmlHojasCampo() {
    const colores = ['#4ade80', '#22c55e', '#86efac', '#16a34a'];
    let html = '';
    const n = 22;
    for (let i = 0; i < n; i++) {
        const left = (Math.random() * 96 + 2).toFixed(1);
        const dur = (3.4 + Math.random() * 2.8).toFixed(2);
        const delay = (-Math.random() * parseFloat(dur)).toFixed(2);
        const sway = ((Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 24)).toFixed(0);
        const size = 0.9 + Math.random() * 0.7;
        const color = colores[i % colores.length];
        html += '<span class="campo-hierba-hoja" style="left:' + left + '%;width:' + (16 * size).toFixed(1) + 'px;height:' + (12 * size).toFixed(1) + 'px;--sway:' + sway + 'px;animation-duration:' + dur + 's;animation-delay:' + delay + 's;">'
            + '<svg viewBox="-2 -12 34 24" aria-hidden="true"><path d="M0 0 C 7 -9 19 -11 28 -4 C 20 5 8 9 0 3 Z" fill="' + color + '" stroke="rgba(0,0,0,.25)" stroke-width=".8"/></svg></span>';
    }
    return html;
}

function _actualizarCapasCampoHierba() {
    if (window.VFXSinergias) return;
    try {
        const arena = document.querySelector('#juegoContainer .arena-row');
        if (!arena) return;
        const centros = window._campoHierbaCentros || {};
        const claves = Object.keys(centros).filter(k => {
            const c = centros[k];
            return c && typeof c.fila === 'number' && typeof c.col === 'number';
        });
        const ra = arena.getBoundingClientRect();
        const usados = new Set();

        claves.forEach((clave, n) => {
            const c = centros[clave];
            const celdas = [];
            for (let f = Math.max(0, c.fila - 1); f <= Math.min(4, c.fila + 1); f++) {
                for (let col = Math.max(0, c.col - 1); col <= Math.min(7, c.col + 1); col++) {
                    const lado = (col <= 3) ? 'player' : 'enemy';
                    const offset = (lado === 'player') ? 0 : 4;
                    const grid = document.getElementById(lado === 'player' ? 'playerBoard' : 'enemigoBoard');
                    const idx = f * 4 + (col - offset);
                    const cell = grid ? grid.children[idx] : null;
                    if (!cell) continue;
                    const r = cell.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0) celdas.push(r);
                }
            }
            if (!celdas.length) return;

            const left = Math.min(...celdas.map(r => r.left)) - ra.left - 5;
            const top = Math.min(...celdas.map(r => r.top)) - ra.top - 5;
            const right = Math.max(...celdas.map(r => r.right)) - ra.left + 5;
            const bottom = Math.max(...celdas.map(r => r.bottom)) - ra.top + 5;
            const w = right - left, h = bottom - top;
            if (w <= 0 || h <= 0) return;

            let capa = arena.querySelector('.campo-hierba-capa[data-campo="' + n + '"]');
            if (!capa) {
                capa = document.createElement('div');
                capa.className = 'campo-hierba-capa';
                capa.dataset.campo = String(n);
                capa.innerHTML = _htmlHojasCampo();
                arena.appendChild(capa);
            }
            capa.style.left = left + 'px';
            capa.style.top = top + 'px';
            capa.style.width = w + 'px';
            capa.style.height = h + 'px';
            capa.style.setProperty('--alto', h + 'px');
            usados.add(String(n));
        });

        arena.querySelectorAll('.campo-hierba-capa').forEach(el => {
            if (!usados.has(el.dataset.campo)) el.remove();
        });
    } catch (e) { }
}

function moverUnidad(origenTipo, origenIdx, destinoTipo, destinoIdx) {
    if (combatiendo) {
        if (origenTipo !== 'banquillo' || destinoTipo !== 'banquillo') {
            addConsoleMessage("⛔ Durante el combate solo puedes reorganizar el banquillo.", 'error');
            if (typeof renderizarBanquilloJugadorDuranteCombate === 'function') renderizarBanquilloJugadorDuranteCombate();
            return;
        }
    } else if (!puedeInteractuar()) return;

    const esEnemigo = origenTipo.startsWith('enemigo') || destinoTipo.startsWith('enemigo');
    if (esEnemigo && !window.modoCreativo) { addConsoleMessage('❌ Solo puedes mover enemigos en modo creativo', 'error'); return; }

    const origenJugador = origenTipo === 'tablero' || origenTipo === 'banquillo';
    const destinoJugador = destinoTipo === 'tablero' || destinoTipo === 'banquillo';
    const origenEnemigo = origenTipo === 'enemigo' || origenTipo === 'enemigoBanquillo';
    const destinoEnemigo = destinoTipo === 'enemigo' || destinoTipo === 'enemigoBanquillo';

    if ((origenJugador && destinoEnemigo) || (origenEnemigo && destinoJugador)) { addConsoleMessage('❌ No puedes cruzar unidades entre tableros', 'error'); renderizar(); return; }

    let listaOrigen, listaDestino;
    if (origenTipo === 'tablero') listaOrigen = tablero;
    else if (origenTipo === 'banquillo') listaOrigen = banquillo;
    else if (origenTipo === 'enemigo') listaOrigen = enemyBoard;
    else if (origenTipo === 'enemigoBanquillo') listaOrigen = enemyBanquillo;

    if (destinoTipo === 'tablero') listaDestino = tablero;
    else if (destinoTipo === 'banquillo') listaDestino = banquillo;
    else if (destinoTipo === 'enemigo') listaDestino = enemyBoard;
    else if (destinoTipo === 'enemigoBanquillo') listaDestino = enemyBanquillo;

    let unidadOrigen = listaOrigen[origenIdx];
    let unidadDestino = listaDestino[destinoIdx];

    if (!unidadOrigen) { renderizar(); return; }
    if (unidadOrigen.esZacian && destinoTipo === 'banquillo') { addConsoleMessage(`❌ ¡Zacian no puede moverse al banquillo! Solo puede estar en el tablero.`, 'error'); renderizar(); return; }

    if (!window.modoCreativo && origenTipo === 'banquillo' && destinoTipo === 'tablero' && !unidadDestino) {
        if (tablero.filter(u => u !== null).length >= maxUnidadesTablero()) { addConsoleMessage(`❌ ¡Tablero lleno! Máximo ${maxUnidadesTablero()} unidades (nivel ${nivelJugador})`, 'error'); renderizar(); return; }
    }

    const destinoEsBanco = (destinoTipo === 'banquillo' || destinoTipo === 'enemigoBanquillo');
    const origenEsBanco = (origenTipo === 'banquillo' || origenTipo === 'enemigoBanquillo');
    const ladoOrigen = (origenTipo === 'enemigo' || origenTipo === 'enemigoBanquillo') ? 'enemigo' : 'jugador';
    const ladoDestino = (destinoTipo === 'enemigo' || destinoTipo === 'enemigoBanquillo') ? 'enemigo' : 'jugador';

    if (destinoEsBanco && unidadOrigen.objetos && unidadOrigen.objetos.length > 0) {
        if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(unidadOrigen, ladoDestino);
    }
    if (origenEsBanco && unidadDestino && unidadDestino.objetos && unidadDestino.objetos.length > 0) {
        if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(unidadDestino, ladoOrigen);
    }

    let unidadDestinoGuardada = unidadDestino;
    listaOrigen[origenIdx] = null;
    listaDestino[destinoIdx] = null;
    listaDestino[destinoIdx] = unidadOrigen;
    listaOrigen[origenIdx] = unidadDestinoGuardada;

    document.querySelectorAll('.selected').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.drag-over').forEach(c => c.classList.remove('drag-over'));
    playButtonSound();

    if (!combatiendo) {
        aplicarSinergias();
        if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
        verificarTodasLasFusiones();
    }

    renderizar();

    // 🧩 Si hay un panel de sinergias abierto (el detalle en PC o el panel
    // completo en móvil), se cierra al mover una ficha para dejar ver el tablero.
    if (!esEnemigo && window.panelSinergiasAbierto) {
        try {
            if (typeof window.cerrarSinergiasAlMover === 'function') window.cerrarSinergiasAlMover();
            else if (typeof window.cerrarPanelSinergias === 'function') window.cerrarPanelSinergias();
        } catch (e) { }
    }

    if (unidadDestinoGuardada) addConsoleMessage(`🔄 ${unidadOrigen.pokemon.nombre} ↔ ${unidadDestinoGuardada.pokemon.nombre} intercambiados`, 'move');
    else addConsoleMessage(`✅ ${unidadOrigen.pokemon.nombre} movido correctamente`, 'move');
}

function actualizarObjetosVerticales(lado = 'jugador') {
    const esEnemigo = lado === 'enemigo';

    // 📦 Logro "Baúl lleno" (solo el baúl del jugador)
    if (!esEnemigo && typeof Logros !== 'undefined') {
        const maxBaul = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8;
        Logros.evento('baul', { cantidad: baulObjetos.length, max: maxBaul });
    }

    const gridId = esEnemigo ? 'objetosVerticalGridEnemigo' : 'objetosVerticalGrid';
    const lista = esEnemigo ? (typeof enemyBaulObjetos !== 'undefined' ? enemyBaulObjetos : []) : baulObjetos;
    const colorBorde = esEnemigo ? '#ef4444' : '#fbbf24';
    const colorBg = esEnemigo ? 'rgba(239, 68, 68, 0.08)' : 'rgba(251, 191, 36, 0.08)';
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.innerHTML = '';
    const maxSlots = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? Number(CONFIG.MAX_BAUL) : 9;
    for (let i = 0; i < maxSlots; i++) {
        const slot = document.createElement('div');
        slot.className = 'objeto-slot-vertical';
        slot.dataset.index = i;

        // 🧪 Baúl enemigo (modo creativo): conserva su estilo en línea original.
        if (esEnemigo) {
            slot.style.cssText = `width:44px;height:44px;min-width:44px;min-height:44px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:2px;box-sizing:border-box;overflow:hidden;transition:all 0.3s ease;border:2px solid #2a3a5a;background:rgba(0,0,0,0.2);color:#4a6a8a;font-size:0.8rem;cursor:default;`;
            if (i < lista.length) {
                const nombre = lista[i];
                const objeto = OBJETOS[nombre];
                slot.style.border = `2px solid ${colorBorde}`;
                slot.style.background = colorBg;
                slot.style.cursor = 'pointer';
                slot.style.color = '#ffffff';
                let imagenUrl = '';
                if (objeto && objeto.emoji && objeto.emoji.includes('.webp')) imagenUrl = objeto.emoji;
                if (imagenUrl) {
                    slot.style.backgroundImage = `url('${imagenUrl}')`;
                    slot.style.backgroundSize = 'contain';
                    slot.style.backgroundPosition = 'center';
                    slot.style.backgroundRepeat = 'no-repeat';
                    slot.innerHTML = '';
                } else {
                    slot.innerHTML = objeto ? objeto.emoji || '📦' : '📦';
                    slot.style.fontSize = '1.4rem';
                    slot.style.lineHeight = '1';
                    slot.style.textAlign = 'center';
                }
                slot.dataset.objetoNombre = nombre;
                slot.onclick = function (e) {
                    e.stopPropagation();
                    if (combatiendo) { addConsoleMessage('⛔ No puedes equipar objetos durante el combate!', 'error'); return; }
                    addConsoleMessage(`💡 Arrastra "${nombre}" a un Pokémon para equiparlo.`, 'info');
                };
                if (typeof engancharDragObjeto === 'function') engancharDragObjeto(slot, nombre, lado, i);
            } else slot.innerHTML = '▢';
            grid.appendChild(slot);
            continue;
        }

        // 🎒 Baúl del jugador: aspecto por CSS (paleta de la interfaz),
        //    imagen original del objeto en <img> y tooltip con su descripción.
        if (i < lista.length) {
            const nombre = lista[i];
            const objeto = OBJETOS[nombre];
            slot.classList.add('has-item');
            slot.dataset.objetoNombre = nombre;
            const emoji = (objeto && typeof objeto.emoji === 'string') ? objeto.emoji : '';
            if (emoji.indexOf('.webp') !== -1) {
                const img = document.createElement('img');
                img.className = 'chest-item-ico';
                img.src = emoji;
                img.alt = nombre;
                img.draggable = false;
                slot.appendChild(img);
            } else {
                const span = document.createElement('span');
                span.className = 'chest-item-emoji';
                span.textContent = emoji || '📦';
                slot.appendChild(span);
            }
            const desc = (objeto && objeto.descripcion) ? objeto.descripcion : '';
            const titulo = desc ? (nombre + ' — ' + desc) : nombre;
            slot.title = titulo;
            slot.setAttribute('aria-label', titulo);
            if (window.UIInferior && typeof window.UIInferior.esSlotNuevo === 'function' && window.UIInferior.esSlotNuevo(i)) {
                slot.classList.add('new-item');
            }
            // 🆕 Sin selección por clic (ni borde verde): así se pueden mover
            // los Pokémon siempre. Para equipar, se arrastra el objeto al Pokémon.
            slot.onclick = function (e) {
                e.stopPropagation();
                if (combatiendo) { addConsoleMessage('⛔ No puedes equipar objetos durante el combate!', 'error'); return; }
                addConsoleMessage(`💡 Arrastra "${nombre}" a un Pokémon para equiparlo.`, 'info');
            };
            if (typeof engancharDragObjeto === 'function') engancharDragObjeto(slot, nombre, lado, i);
        } else {
            slot.classList.add('is-empty');
            slot.setAttribute('aria-hidden', 'true');
        }
        grid.appendChild(slot);
    }

    // 🎒 Cabecera del baúl (icono original, título, contador real y cerrar).
    if (!esEnemigo && window.UIInferior && typeof window.UIInferior.actualizarCabeceraBaul === 'function') {
        try { window.UIInferior.actualizarCabeceraBaul(lista.length, maxSlots); } catch (e) { }
    }
}

function actualizarObjetosVerticalesEnemigo() { actualizarObjetosVerticales('enemigo'); }
function renderizarBanquilloJugadorDuranteCombate() { renderizarBanquilloJugador(); }

function equiparObjetoAEnemigo(indexBaul, tipoUnidad, idxUnidad) {
    if (combatiendo) { addConsoleMessage('⛔ No puedes equipar objetos durante el combate', 'error'); return; }
    if (typeof enemyBaulObjetos === 'undefined' || indexBaul >= enemyBaulObjetos.length) { addConsoleMessage('❌ Objeto no encontrado en el baúl enemigo', 'error'); return; }
    const nombreObjeto = enemyBaulObjetos[indexBaul];
    let unidad = tipoUnidad === 'enemigo' ? enemyBoard[idxUnidad] : enemyBanquillo[idxUnidad];
    if (!unidad) { addConsoleMessage('❌ No hay unidad enemiga en esa posición', 'error'); return; }
    if (unidad.esZacian || unidad.noEquiparObjetos) { addConsoleMessage(`❌ Zacian no puede equipar objetos manualmente!`, 'error'); return; }
    if (typeof aplicarObjeto === 'function') {
        if (aplicarObjeto(unidad, nombreObjeto)) {
            enemyBaulObjetos.splice(indexBaul, 1);
            objetoSeleccionado = null;
            addConsoleMessage(`✅ ${nombreObjeto} equipado a ${unidad.pokemon.nombre} (ENEMIGO)`, 'success');
            if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
            if (typeof renderizar === 'function') renderizar();
            if (typeof actualizarObjetosVerticalesEnemigo === 'function') actualizarObjetosVerticalesEnemigo();
        }
    }
}

function actualizarEscudoVisual(unidad) {
    if (!unidad) return;
    const pos = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(unidad) : null;
    if (!pos || !pos.elemento) return;
    window.EscudosEsfera?.actualizar(unidad, pos.elemento);
    const barraHP = pos.elemento.querySelector('.unit-hp-bar');
    if (!barraHP) return;
    const maxHp = unidad.maxHp || 1;
    const hpActual = Math.max(0, unidad.hp || 0);
    const escudo = Math.max(0, unidad.escudoActual || 0);
    const hpPercent = Math.min(100, (hpActual / maxHp) * 100);
    const escudoPercent = Math.min(100 - hpPercent, (escudo / maxHp) * 100);
    let escudoEl = barraHP.querySelector('.hp-shield');
    if (escudo > 0 && escudoPercent > 0) {
        if (!escudoEl) {
            escudoEl = document.createElement('div');
            escudoEl.className = 'hp-shield';
            const segments = barraHP.querySelector('.hp-segments');
            if (segments) barraHP.insertBefore(escudoEl, segments);
            else barraHP.appendChild(escudoEl);
        }
        escudoEl.style.left = hpPercent + '%';
        escudoEl.style.width = escudoPercent + '%';
    } else {
        if (escudoEl) escudoEl.remove();
    }
}

// 🆕 ACTUALIZAR INFO JUGADOR
function actualizarInfoJugador() {
    // 🧢 Sprite animado del entrenador del jugador según su avatar
    try { if (typeof window.actualizarSpriteJugador === 'function') window.actualizarSpriteJugador(); } catch (e) { }
    // 👀 En modo espía los contadores propios también se ocultan (0).
    const enTablero = (typeof enModoEspiaVisual === 'function' && enModoEspiaVisual()) ? 0 : tablero.filter(u => u !== null).length;
    const maxEnTablero = maxUnidadesTablero();

    const playerBoardCount = document.getElementById('playerBoardCount');
    const playerBoardMax = document.getElementById('playerBoardMax');
    if (playerBoardCount) playerBoardCount.textContent = enTablero;
    if (playerBoardMax) playerBoardMax.textContent = maxEnTablero;

    const capsule = document.getElementById('bankCapsulePlayer');
    if (capsule) {
        const BOLAS_BANCO = 6;
        const capPrevia = (typeof window._uiCapPrevia === 'number') ? window._uiCapPrevia : null;
        const nivelActual = Number(nivelJugador) || 1;
        const nivelPrevio = (typeof window._uiNivelPrevio === 'number') ? window._uiNivelPrevio : null;
        // Solo se anima el desbloqueo cuando sube el nivel de verdad y no
        // estamos espiando a otro jugador ni en una partida 2P (evita
        // falsas activaciones al cambiar de jugador observado).
        const esEspia = (typeof enModoEspiaVisual === 'function' && enModoEspiaVisual());
        const puedeAnimarCap = !esEspia && !window.modoDosJugadores && !window._onlineJugadorObservado;
        const desbloqueoNuevo = puedeAnimarCap && nivelPrevio !== null &&
            nivelActual > nivelPrevio && capPrevia !== null && maxEnTablero > capPrevia;
        window._uiNivelPrevio = nivelActual;
        // 🏐 Se reutilizan los nodos existentes (solo se crean si faltan o
        //    si el contenedor cambió de tamaño): así las clases de animación
        //    sobreviven a las llamadas repetidas de actualizarInfoJugador()
        //    (checkSubirNivel() + adelantarNivel() en el mismo tick).
        if (capsule.querySelectorAll('.p-ball').length !== BOLAS_BANCO) {
            capsule.innerHTML = '';
            for (let i = 0; i < BOLAS_BANCO; i++) {
                const ball = document.createElement('div');
                ball.className = 'p-ball';
                capsule.appendChild(ball);
            }
        }
        // 🏐 Las Pokéballs azules representan la CAPACIDAD desbloqueada
        //    (de derecha a izquierda); los círculos oscuros, la que falta.
        const bolas = capsule.querySelectorAll('.p-ball');
        for (let i = 0; i < bolas.length; i++) {
            const ball = bolas[i];
            const desbloqueada = i >= BOLAS_BANCO - maxEnTablero;
            ball.classList.toggle('filled', desbloqueada);
            if (desbloqueoNuevo && desbloqueada && i < BOLAS_BANCO - capPrevia) {
                ball.classList.remove('capacity-unlocked');
                void ball.offsetWidth; // reiniciar la animación de desbloqueo
                ball.classList.add('capacity-unlocked');
                ball.addEventListener('animationend', function () {
                    ball.classList.remove('capacity-unlocked');
                }, { once: true });
            }
        }
        // 🏐 Nueva capacidad: la Pokéball azul del botón XP viaja hasta aquí.
        if (desbloqueoNuevo && window.UIInferior) {
            try { window.UIInferior.animarDesbloqueoCapacidad(); } catch (e) { }
        }
        window._uiCapPrevia = maxEnTablero;
    }

    const header = document.getElementById('bankHeaderPlayer');
    if (header) {
        header.classList.toggle('is-full', enTablero >= maxEnTablero);
        const desplegadasPrevias = (typeof window._uiDesplegadasPrevias === 'number') ? window._uiDesplegadasPrevias : null;
        if (desplegadasPrevias !== null && enTablero !== desplegadasPrevias && window.UIInferior) {
            try { window.UIInferior.pulsarClaseTemporal(header, 'cap-counter-pulse', 320); } catch (e) { }
            if (enTablero >= maxEnTablero && desplegadasPrevias < maxEnTablero) {
                try { window.UIInferior.pulsarClaseTemporal(header, 'cap-full-pulse', 500); } catch (e) { }
            }
        }
        window._uiDesplegadasPrevias = enTablero;
    }

    const hpDisplay = document.getElementById("playerHealthDisplay");
    if (hpDisplay) hpDisplay.innerHTML = `${vidaJugador}`;

    const oroBtn = document.getElementById('tiendaOroBtn');
    if (oroBtn) {
        // 🪙 Si la animación de fin de ronda sigue en curso y el saldo real
        //    coincide con el esperado, la animación controla el contador.
        const enAnimacionOro = (typeof window.sincronizarOroConAnimacion === 'function') &&
            window.sincronizarOroConAnimacion(oro);
        if (!enAnimacionOro) oroBtn.textContent = oro;
    }

    const playerStreakEl = document.getElementById('playerStreakInfo');
    const playerStreakIconEl = document.getElementById('playerStreakIcon');
    const playerStreakValEl = document.getElementById('playerStreakValueInfo');
    if (playerStreakEl && playerStreakIconEl && playerStreakValEl) {
        let icono = '🤝', clase = 'racha-cero', texto = '0';
        if (racha > 0) { icono = '🏆'; clase = 'racha-positiva'; texto = `+${racha}`; }
        else if (racha < 0) { icono = '💀'; clase = 'racha-negativa'; texto = `${racha}`; }
        playerStreakIconEl.textContent = icono;
        playerStreakValEl.textContent = texto;
        playerStreakEl.classList.remove('racha-positiva', 'racha-negativa', 'racha-cero');
        playerStreakEl.classList.add(clase);

        // 🏷️ Chapa del banco (primera casilla): racha (el nombre se pone más abajo)
        const chipIco = document.getElementById('bankRachaPlayerIcon');
        if (chipIco) chipIco.textContent = icono;
        const chipNum = document.getElementById('bankRachaPlayerNum');
        if (chipNum) chipNum.textContent = '×' + Math.abs(racha || 0);

        // 🏆 Racha del banco: estado visual + animación al subir/bajar.
        const chipRacha = document.getElementById('bankRachaPlayer');
        if (chipRacha) {
            chipRacha.classList.remove('is-positiva', 'is-negativa', 'is-cero');
            chipRacha.classList.add(racha > 0 ? 'is-positiva' : (racha < 0 ? 'is-negativa' : 'is-cero'));
            const rachaPrevia = (typeof window._uiRachaPrevia === 'number') ? window._uiRachaPrevia : null;
            if (rachaPrevia !== null && Math.abs(racha) !== Math.abs(rachaPrevia) && window.UIInferior) {
                try {
                    if (Math.abs(racha) > Math.abs(rachaPrevia)) window.UIInferior.pulsarClaseTemporal(chipRacha, 'streak-up', 450);
                    else window.UIInferior.pulsarClaseTemporal(chipRacha, 'streak-down', 450);
                } catch (e) { }
            }
            window._uiRachaPrevia = racha;
        }
    }

    actualizarExpBar();
    const levelDisplay = document.getElementById("levelNumber");
    if (levelDisplay) levelDisplay.innerHTML = nivelJugador;
    updateShopChances();
    actualizarBotonVenderCarta();

    const playerHealthDisplayInfo = document.getElementById("playerHealthDisplayInfo");
    if (playerHealthDisplayInfo) {
        // 🩸 Aviso flotante cuando se pierde vida ("-4 ❤️")
        try {
            const _prev = (typeof window._vidaPreviaRender === 'number') ? window._vidaPreviaRender : vidaJugador;
            if (vidaJugador < _prev) {
                const perdida = _prev - vidaJugador;
                const panel = document.getElementById('playerInfoPanel');
                if (panel) {
                    const flotante = document.createElement('div');
                    flotante.className = 'hp-perdida-flotante';
                    flotante.textContent = '-' + perdida + ' ❤️';
                    panel.appendChild(flotante);
                    setTimeout(function () { if (flotante.parentNode) flotante.parentNode.removeChild(flotante); }, 1600);
                }
                // historial para el tracker de rondas
                window._histDanoRondas = window._histDanoRondas || {};
                try { window._histDanoRondas[fase] = perdida; } catch (e) { }
            }
            window._vidaPreviaRender = vidaJugador;
        } catch (e) { }
        playerHealthDisplayInfo.innerHTML = `${vidaJugador}`;
    }

        const playerHealthBarInfo = document.getElementById("playerHealthBarInfo");
    if (playerHealthBarInfo) {
        // 🆕 FIX: usar la vida MÁXIMA del jugador (50), no 100 hardcodeado.
        // Antes con 50 HP iniciales la barra arrancaba al 50%.
        const vidaMaxJugador = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
        const porcentajeHP = Math.max(0, Math.min(100, (vidaJugador / vidaMaxJugador) * 100));
        playerHealthBarInfo.style.width = `${porcentajeHP}%`;
    }

    const playerLevelInfo = document.getElementById("playerLevelInfo");
    if (playerLevelInfo) playerLevelInfo.textContent = nivelJugador;

    const playerGoldInfo = document.getElementById("playerGoldInfo");
    if (playerGoldInfo) playerGoldInfo.textContent = oro;

    // 🛒 Oro dentro de la tienda (la barra de acciones queda tapada en móvil)
    const tiendaOroEl = document.getElementById('tiendaOro');
    if (tiendaOroEl) tiendaOroEl.textContent = oro;

    const enemyLevelNumberCheck = document.getElementById("enemyLevelNumber");
    if (enemyLevelNumberCheck && typeof enemyLevel !== 'undefined') enemyLevelNumberCheck.textContent = enemyLevel;

    const playerNameEl = document.getElementById("playerName");
    const playerAvatarEl = document.getElementById("playerAvatar");
    let nombreMostrar = (typeof window.nombreJugador !== 'undefined' && window.nombreJugador) ? window.nombreJugador : "Entrenador";
    let avatarMostrar = (typeof window.avatarJugador !== 'undefined' && window.avatarJugador) ? window.avatarJugador : "rojo";
    let carpetaMostrar = 'jugador';

    if (typeof window._identidadJugador === 'function') {
        const ident = window._identidadJugador('player');
        nombreMostrar = ident.nombre;
        avatarMostrar = ident.avatar;
        carpetaMostrar = ident.carpeta;
    }

    if (playerNameEl) playerNameEl.textContent = nombreMostrar;

    // 🏷️ Nombre en la chapa del banco (primera casilla)
    const chipNombreBanco = document.getElementById('bankRachaPlayerNombre');
    if (chipNombreBanco) chipNombreBanco.textContent = nombreMostrar;

        if (playerAvatarEl) {
        const srcNuevo = `assets/avatars/${carpetaMostrar}/${avatarMostrar}.webp`;
        const imgActual = playerAvatarEl.querySelector('img');
        if (!imgActual) {
            const img = document.createElement('img');
            img.src = srcNuevo;
            img.alt = "Avatar";
            img.onerror = function() { this.style.display = 'none'; if (!playerAvatarEl.textContent.trim()) playerAvatarEl.textContent = '🧢'; };
            playerAvatarEl.innerHTML = '';
            playerAvatarEl.appendChild(img);
        } else if (!imgActual.getAttribute('src').endsWith(`/${avatarMostrar}.webp`)) {
            imgActual.src = srcNuevo;
            imgActual.style.display = 'block';
        }
    }

    // 🆕 FIX: refrescar el ranking del torneo cada vez que cambia el panel del jugador.
    // Esto cubre subidas de nivel desde +4 XP, desde la tienda, o cualquier otra vía.
    if (typeof actualizarRankingTorneo === 'function') {
        try { actualizarRankingTorneo(); } catch (e) {}
    }
}

// 🆕 ACTUALIZAR INFO ENEMIGO
function actualizarInfoEnemigo() {
    // 🗡️ Sprite animado del entrenador rival junto a su tablero
    try { if (typeof window.actualizarSpriteRival === 'function') window.actualizarSpriteRival(); } catch (e) { }
    // 🕒 En fase de preparación los contadores/pokéballs del rival se ocultan
    const ocultarRivalPrep = (typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion());
    // ============================================================
    // 🆕 FIX PvE: si es ronda PvE, mostrar datos del monstruo
    // ============================================================
    if (window.rivalActual && window.rivalActual.esMonstruo) {
        const enemyNameEl = document.getElementById("enemyName");
        const enemyAvatarEl = document.getElementById("enemyAvatar");
        const enemyHealthDisplayInfo = document.getElementById("enemyHealthDisplayInfo");
        const enemyHealthBarInfo = document.getElementById("enemyHealthBarInfo");

        if (enemyNameEl) enemyNameEl.textContent = window.rivalActual.nombre;

        // 🏷️ Chapa del banco enemigo (racha + nombre)
        const chipNombrePvE = document.getElementById('bankRachaEnemyNombre');
        if (chipNombrePvE) chipNombrePvE.textContent = window.rivalActual.nombre || 'Rival';
        const chipIcoPvE = document.getElementById('bankRachaEnemyIcon');
        if (chipIcoPvE) chipIcoPvE.textContent = '🤝';
        const chipNumPvE = document.getElementById('bankRachaEnemyNum');
        if (chipNumPvE) chipNumPvE.textContent = 'x0';

        // Avatar: usar el sprite del monstruo
        if (enemyAvatarEl) {
            let primerMonstruo = enemyBoard.find(u => u && u.esMonstruo);
            // Si ya lo hemos vencido, seguimos mostrando su sprite.
            if (!primerMonstruo && window._ultimoMonstruoPve && window._ultimoMonstruoPve.spriteId) {
                primerMonstruo = {
                    pokemon: {
                        spriteId: window._ultimoMonstruoPve.spriteId,
                        nombre: window._ultimoMonstruoPve.nombre
                    }
                };
            }
            if (primerMonstruo) {
                const srcSprite = typeof getSpriteUrl === 'function'
                    ? getSpriteUrl(primerMonstruo.pokemon.spriteId, primerMonstruo.pokemon.nombre)
                    : '';
                if (srcSprite) {
                    const imgActual = enemyAvatarEl.querySelector('img');
                    if (!imgActual || !imgActual.src.includes(String(primerMonstruo.pokemon.spriteId))) {
                        enemyAvatarEl.innerHTML = '';
                        const img = document.createElement('img');
                        img.src = srcSprite;
                        img.alt = primerMonstruo.pokemon.nombre;
                        img.onerror = function () { this.style.display = 'none'; enemyAvatarEl.textContent = '👾'; };
                        enemyAvatarEl.appendChild(img);
                    }
                } else {
                    enemyAvatarEl.textContent = '👾';
                }
            } else {
                enemyAvatarEl.textContent = '👾';
            }
        }

                // El monstruo no tiene HP de torneo → mostrar ∞
        if (enemyHealthDisplayInfo) enemyHealthDisplayInfo.textContent = '∞';
        if (enemyHealthBarInfo) {
            // 🆕 FIX: forzar width 0 antes de ocultar el contenedor.
            // Si no, al volver a PvP la barra hereda un width inválido
            // (200%) y se ve como si el rival tuviera 100 HP.
            enemyHealthBarInfo.style.width = '0%';
            const contenedorBarra = enemyHealthBarInfo.parentElement;
            if (contenedorBarra) contenedorBarra.style.display = 'none';
        }

        // Ocultar racha del monstruo
        const enemyStreakEl = document.getElementById('enemyStreakInfo');
        if (enemyStreakEl) enemyStreakEl.style.display = 'none';

        // Nivel del monstruo: 1 siempre
        const enemyLevelInfo = document.getElementById('enemyLevelInfo');
        if (enemyLevelInfo) enemyLevelInfo.textContent = '1';

        const enemyGoldInfo = document.getElementById('enemyGoldInfo');
        if (enemyGoldInfo) enemyGoldInfo.textContent = '∞';

        // Contador del banco enemigo: vacío (el monstruo no tiene banco)
        const enemyBoardCount = document.getElementById('enemyBoardCount');
        const enemyBoardMax = document.getElementById('enemyBoardMax');
        const monstruosVivos = ocultarRivalPrep ? 0 : enemyBoard.filter(u => u && u.esMonstruo).length;
        if (enemyBoardCount) enemyBoardCount.textContent = monstruosVivos;
        if (enemyBoardMax) enemyBoardMax.textContent = monstruosVivos;

        // 🏐 Pokéballs del banco enemigo en PvE (una por monstruo vivo)
        const capsuleEnemyPvE = document.getElementById('bankCapsuleEnemy');
        if (capsuleEnemyPvE) {
            capsuleEnemyPvE.innerHTML = '';
            // Igual que el jugador: de derecha a izquierda
            for (let i = 0; i < 6; i++) {
                const ball = document.createElement('div');
                ball.className = 'p-ball' + (i >= 6 - monstruosVivos ? ' filled' : '');
                capsuleEnemyPvE.appendChild(ball);
            }
        }

        // 🎯 FIX: en PvE el contador siempre está "lleno" (vivos == total),
        // así el número sale en blanco y no en naranja.
        const headerEnemy = document.getElementById('bankHeaderEnemy');
        if (headerEnemy) {
            if (ocultarRivalPrep) headerEnemy.classList.remove('is-full');
            else headerEnemy.classList.add('is-full');
        }

        return;  // No ejecutar la lógica PvP normal
    }

        // ============================================================
    // Lógica PvP normal
    // ============================================================
    // Restaurar visibilidad de la barra de vida y racha por si
    // venimos de una ronda PvE anterior
    // 🆕 FIX: reutilizamos la variable ya declarada en el bloque PvE
    // (declarada con `const` al inicio de la función).
    const enemyHealthBarInfoPvP = document.getElementById("enemyHealthBarInfo");
    if (enemyHealthBarInfoPvP) {
        const contenedorBarra = enemyHealthBarInfoPvP.parentElement;
        if (contenedorBarra) contenedorBarra.style.display = '';
    }
    const enemyStreakEl = document.getElementById('enemyStreakInfo');
    if (enemyStreakEl) enemyStreakEl.style.display = '';

    const enTableroEnemy = ocultarRivalPrep ? 0 : enemyBoard.filter(u => u !== null).length;
    const maxEnTableroEnemy = maxEnemyUnits();

    const enemyBoardCount = document.getElementById('enemyBoardCount');
    const enemyBoardMax = document.getElementById('enemyBoardMax');
    if (enemyBoardCount) enemyBoardCount.textContent = enTableroEnemy;
    if (enemyBoardMax) enemyBoardMax.textContent = maxEnTableroEnemy;

    const capsuleEnemy = document.getElementById('bankCapsuleEnemy');
    if (capsuleEnemy) {
        capsuleEnemy.innerHTML = '';
        // 🏐 Pokéballs azules = capacidad desbloqueada (de derecha a izquierda).
        for (let i = 0; i < 6; i++) {
            const ball = document.createElement('div');
            ball.className = 'p-ball' + (i >= 6 - maxEnTableroEnemy ? ' filled' : '');
            capsuleEnemy.appendChild(ball);
        }
    }

    const headerEnemy = document.getElementById('bankHeaderEnemy');
    if (headerEnemy) {
        headerEnemy.classList.toggle('is-full', enTableroEnemy >= maxEnTableroEnemy);
    }

    const enemyHealthDisplay = document.getElementById("enemyHealthDisplay");
    if (enemyHealthDisplay) enemyHealthDisplay.innerHTML = `${Math.max(0, enemyHealth)}`;
    const enemyGoldValue = document.getElementById("enemyGoldValue");
    if (enemyGoldValue) enemyGoldValue.textContent = enemyGold;
    const enemyLevelNumber = document.getElementById("enemyLevelNumber");
    if (enemyLevelNumber) enemyLevelNumber.textContent = enemyLevel;

    const enemyHealthDisplayInfo = document.getElementById("enemyHealthDisplayInfo");
    if (enemyHealthDisplayInfo) enemyHealthDisplayInfo.innerHTML = `${Math.max(0, enemyHealth)}`;

                        if (enemyHealthBarInfoPvP) {
        // 🆕 FIX: usar la vida MÁXIMA del enemigo (50), no 100 hardcodeado.
        const vidaMaxEnemigo = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
        const porcentajeHP = Math.max(0, Math.min(100, (enemyHealth / vidaMaxEnemigo) * 100));
        enemyHealthBarInfoPvP.style.width = `${porcentajeHP}%`;
    }

    const enemyLevelInfo = document.getElementById("enemyLevelInfo");
    if (enemyLevelInfo) enemyLevelInfo.textContent = enemyLevel;

    const enemyGoldInfo = document.getElementById("enemyGoldInfo");
    if (enemyGoldInfo) enemyGoldInfo.textContent = enemyGold;

    if (window.modoDosJugadores && typeof window._identidadJugador === 'function') {
        const ident = window._identidadJugador('enemy');
        const enemyNameEl = document.getElementById("enemyName");
        const enemyAvatarEl = document.getElementById("enemyAvatar");
        if (enemyNameEl) enemyNameEl.textContent = ident.nombre;
        if (enemyAvatarEl) {
            const srcNuevo = `assets/avatars/${ident.carpeta}/${ident.avatar}.webp`;
            const imgActual = enemyAvatarEl.querySelector('img');
            if (!imgActual) {
                const img = document.createElement('img');
                img.src = srcNuevo;
                img.alt = ident.nombre;
                img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
                enemyAvatarEl.innerHTML = '';
                enemyAvatarEl.appendChild(img);
            } else if (!imgActual.getAttribute('src').endsWith(`/${ident.avatar}.webp`)) {
                imgActual.src = srcNuevo;
                imgActual.style.display = 'block';
            }
        }
    }

        // 🆕 FIX: reutilizamos enemyStreakEl ya declarada arriba
    const enemyStreakIconEl = document.getElementById('enemyStreakIcon');
    const enemyStreakValEl = document.getElementById('enemyStreakValueInfo');
    if (enemyStreakEl && enemyStreakIconEl && enemyStreakValEl) {
        let rachaEnemigo = window.modoDosJugadores ? -racha : (enemyWinStreak || 0) - (enemyLossStreak || 0);
        let iconoEnemigo = '🤝', claseEnemigo = 'racha-cero', textoEnemigo = '0';
        if (rachaEnemigo > 0) { iconoEnemigo = '🏆'; claseEnemigo = 'racha-positiva'; textoEnemigo = `+${rachaEnemigo}`; }
        else if (rachaEnemigo < 0) { iconoEnemigo = '💀'; claseEnemigo = 'racha-negativa'; textoEnemigo = `${rachaEnemigo}`; }
        enemyStreakIconEl.textContent = iconoEnemigo;
        enemyStreakValEl.textContent = textoEnemigo;
        enemyStreakEl.classList.remove('racha-positiva', 'racha-negativa', 'racha-cero');
        enemyStreakEl.classList.add(claseEnemigo);

        // 🏷️ Chapa del banco enemigo (racha + nombre)
        const chipNombreE = document.getElementById('bankRachaEnemyNombre');
        const enemyNameActual = document.getElementById('enemyName');
        if (chipNombreE) {
            chipNombreE.textContent = ((enemyNameActual && enemyNameActual.textContent.trim()) ||
                (window.rivalActual && window.rivalActual.nombre) || 'Rival');
        }
        const chipIcoE = document.getElementById('bankRachaEnemyIcon');
        if (chipIcoE) chipIcoE.textContent = iconoEnemigo;
        const chipNumE = document.getElementById('bankRachaEnemyNum');
        if (chipNumE) chipNumE.textContent = 'x' + Math.abs(rachaEnemigo || 0);
    }
}

// 🆙 Animación de subida de nivel del botón de XP: cuando el jugador sube
//    de nivel, el relleno del círculo se completa hasta arriba del todo
//    (100%), hace una pequeña pausa y después baja hasta el nuevo valor
//    de experiencia (en vez de caer de golpe desde donde estaba).
let _xpBotNivelPrev = null;
let _xpBotPctObjetivo = 0;
let _xpBotAnimTimer = null;
let _xpBotAnimandoSubida = false;
// ¿El botón estaba oculto (ronda 1: body.ronda-sin-tienda → opacity 0) la
// última vez que se pintó? Si la subida de nivel ocurre con el botón oculto
// (el +4 EXP del fin de la ronda 1 sube a nivel 2), al aparecer ya en la
// ronda 2 debe salir con su nivel y SIN la animación de llenado.
let _xpBotOcultoPrev = false;
const _XP_BOT_MS_LLENADO = 470; // un poco más que la transición CSS del relleno (0.45s)
const _XP_BOT_MS_PAUSA = 220;   // pausa con el círculo lleno antes de bajar

function _xpBotCancelarAnimacion() {
    if (_xpBotAnimTimer) { clearTimeout(_xpBotAnimTimer); _xpBotAnimTimer = null; }
    _xpBotAnimandoSubida = false;
    const btn = document.getElementById("btnAdelantarNivel");
    if (btn) btn.classList.remove('exp-subiendo-nivel');
}

function actualizarExpBar() {
    let coste = getExpNecesaria();
    let porcentaje = coste > 0 ? (experiencia / coste) * 100 : 100;
    const porcentajeLimitado = Math.max(0, Math.min(100, porcentaje));
    const expBarFill = document.getElementById("expBarFill");
    if (expBarFill) expBarFill.style.width = `${porcentaje}%`;
    const expActual = document.getElementById("expActual");
    if (expActual) expActual.textContent = experiencia;
    const expMax = document.getElementById("expMax");
    if (expMax) expMax.textContent = coste;
    const levelNumber = document.getElementById("levelNumber");
    if (levelNumber) levelNumber.textContent = nivelJugador;

    // 🆙 El anillo y el propio círculo del botón de nivel + XP se rellenan
    //    con la experiencia (el círculo sube como un nivel de líquido).
    const btnExp = document.getElementById("btnAdelantarNivel");
    if (btnExp) {
        const creativo = (window.modoCreativo === true);
        // 🧪 En creativo el botón es igual que en una partida normal: enseña
        //    el progreso de XP real (+4 EXP por 4 de oro).
        const pct = porcentajeLimitado;
        const nivelActual = Number(nivelJugador) || 1;

        // 🆙 La subida de nivel se anima SOLO si el botón no estaba oculto
        //    cuando ocurrió (ronda 1 → el botón está con opacity 0).
        const subidaMientrasOculto = (_xpBotNivelPrev !== null && nivelActual > _xpBotNivelPrev && _xpBotOcultoPrev === true);

        if (_xpBotNivelPrev !== null && nivelActual > _xpBotNivelPrev && !subidaMientrasOculto) {
            // 🆙 Subida de nivel: llenar hasta arriba, pausar y luego bajar
            if (_xpBotAnimTimer) { clearTimeout(_xpBotAnimTimer); _xpBotAnimTimer = null; }
            _xpBotAnimandoSubida = true;
            btnExp.classList.add('exp-subiendo-nivel');
            btnExp.classList.add('exp-con-progreso');
            btnExp.style.setProperty("--xp-pct", "100%");
            _xpBotAnimTimer = setTimeout(function () {
                _xpBotAnimTimer = null;
                _xpBotAnimandoSubida = false;
                const btnAhora = document.getElementById("btnAdelantarNivel");
                if (btnAhora) {
                    btnAhora.classList.remove('exp-subiendo-nivel');
                    btnAhora.style.setProperty("--xp-pct", `${_xpBotPctObjetivo}%`);
                    btnAhora.classList.toggle('exp-con-progreso', _xpBotPctObjetivo > 0);
                }
            }, _XP_BOT_MS_LLENADO + _XP_BOT_MS_PAUSA);
        } else if (subidaMientrasOculto || (_xpBotNivelPrev !== null && nivelActual < _xpBotNivelPrev)) {
            // Subida con el botón oculto (ronda 1 → nivel 2) o nivel hacia
            // abajo (reinicio): se aplica el valor directamente, sin animación.
            _xpBotCancelarAnimacion();
            btnExp.style.setProperty("--xp-pct", `${pct}%`);
            btnExp.classList.toggle('exp-con-progreso', experiencia > 0 && porcentajeLimitado > 0);
        } else if (!_xpBotAnimandoSubida) {
            btnExp.style.setProperty("--xp-pct", `${pct}%`);
            btnExp.classList.toggle('exp-con-progreso', experiencia > 0 && porcentajeLimitado > 0);
        }
        _xpBotNivelPrev = nivelActual;
        _xpBotPctObjetivo = pct;
        _xpBotOcultoPrev = document.body.classList.contains('ronda-sin-tienda');
        const siguiente = nivelActual + 1;
        const nivelMax = (typeof CONFIG !== 'undefined' && CONFIG.NIVEL_MAXIMO) ? Number(CONFIG.NIVEL_MAXIMO) : 8;
        // 💿 Si el SIGUIENTE nivel entrega el Disco Definitivo (5 y 8),
        //    el botón muestra el icono del disco.
        const discoAlSubir = (creativo || nivelActual < nivelMax) && (siguiente === 5 || siguiente === 8);
        btnExp.classList.toggle('exp-disco-siguiente', discoAlSubir);
        if (discoAlSubir) {
            btnExp.setAttribute('data-disco-siguiente', String(siguiente));
        } else {
            btnExp.removeAttribute('data-disco-siguiente');
        }

        // Texto del botón: idéntico en partida normal y en creativo.
        const gainEl = btnExp.querySelector('.exp-gain');
        if (gainEl) gainEl.textContent = '4';
        const nameEl = btnExp.querySelector('.exp-name');
        if (nameEl) {
            nameEl.textContent = (nameEl.dataset.es || 'AÑADIR XP');
        }

        // Aviso también en el tooltip del botón
        if (!btnExp.dataset.titleBase) btnExp.dataset.titleBase = btnExp.title || '';
        const _tituloBase = btnExp.dataset.titleBase;
        // 🧪 Mismo tooltip que en partida normal (también en creativo).
        btnExp.title = discoAlSubir
            ? `Al subir a nivel ${siguiente} consigues un Disco Definitivo (+4 EXP por 4 de oro · E)`
            : _tituloBase;
    }
}

function updateShopChances() {
    let odds = (typeof getShopOdds === 'function') ? getShopOdds(nivelJugador) : (SHOP_ODDS[nivelJugador] || SHOP_ODDS[8]);
    const porcentajes = { 1: Math.round(odds[1] * 100), 2: Math.round(odds[2] * 100), 3: Math.round(odds[3] * 100), 4: Math.round(odds[4] * 100), 5: Math.round(odds[5] * 100) };
    const chance1 = document.getElementById('tiendaChance1'); if (chance1) chance1.textContent = porcentajes[1] + '%';
    const chance2 = document.getElementById('tiendaChance2'); if (chance2) chance2.textContent = porcentajes[2] + '%';
    const chance3 = document.getElementById('tiendaChance3'); if (chance3) chance3.textContent = porcentajes[3] + '%';
    const chance4 = document.getElementById('tiendaChance4'); if (chance4) chance4.textContent = porcentajes[4] + '%';
    const chance5 = document.getElementById('tiendaChance5'); if (chance5) chance5.textContent = porcentajes[5] + '%';
}

// EXPONER GLOBALMENTE
window.equiparObjetoAEnemigo = equiparObjetoAEnemigo;
window.renderizarTablero = renderizarTablero;
window.renderizarBanquilloJugadorDuranteCombate = renderizarBanquilloJugadorDuranteCombate;
window.obtenerRangoAtaque = obtenerRangoAtaque;
window.calcularDistanciaCasillas = calcularDistanciaCasillas;
window.calcularDistanciaEntreTableros = calcularDistanciaEntreTableros;
window.estaEnRango = estaEnRango;
window.estaEnRangoEntreTableros = estaEnRangoEntreTableros;
window.getSpriteUrlOriginal = getSpriteUrlOriginal;
window.actualizarObjetosVerticales = actualizarObjetosVerticales;
window.actualizarObjetosVerticalesEnemigo = actualizarObjetosVerticalesEnemigo;
window.renderizarTableroJugador = renderizarTableroJugador;
window.renderizarBanquilloJugador = renderizarBanquilloJugador;
window.renderizarTableroEnemigo = renderizarTableroEnemigo;
window.renderizarBanquilloEnemigo = renderizarBanquilloEnemigo;
window.actualizarFrostStacksVisual = actualizarFrostStacksVisual;
window.actualizarShockStacksVisual = actualizarShockStacksVisual;
window.actualizarEscudoVisual = actualizarEscudoVisual;
window.actualizarInfoJugador = actualizarInfoJugador;
window.actualizarInfoEnemigo = actualizarInfoEnemigo;
// ============================================================
// 🆕 ICONO DE ESCUDO ROTO (Defensa reducida)
// ============================================================
function renderEscudoRoto(unidad) {
    if (!unidad) return '';

    const ahora = performance.now();
    const tieneFisico = unidad._debuffDefFisica && unidad._debuffDefFisicaFin > ahora;
    const tieneEspecial = unidad._debuffDefEsp && unidad._debuffDefEspFin > ahora;

    // 🆕 Icono directo de escudo roto (movimientos que bajan Defensa/Def. Esp.
    // y llaman a mostrarIconoEscudoRoto sin usar los flags de porcentaje)
    const directoActivo = unidad._iconoEscudoRotoFin && unidad._iconoEscudoRotoFin > ahora;
    const tipoDirecto = unidad._iconoEscudoRotoTipo || 'fisica';
    const fisico = tieneFisico || (directoActivo && (tipoDirecto === 'fisica' || tipoDirecto === 'ambos'));
    const especial = tieneEspecial || (directoActivo && (tipoDirecto === 'especial' || tipoDirecto === 'ambos'));

    if (!fisico && !especial) return '';

    let color = '#ef4444';
    if (fisico && especial) color = '#a855f7';
    else if (especial) color = '#a855f7';

    // Se coloca dentro de .unit-stars-right (a la derecha de las estrellas);
    // su tamano y alineacion vienen del CSS de la casilla (tablero-sprites-libres.css).
    return `
        <span class="icon-def-down-render" style="
            pointer-events: none;
            filter: drop-shadow(0 0 5px ${color});
            animation: pulseEscudoRoto 1.2s ease-in-out infinite;
        ">
            <img src="assets/icons/efectos/escudo-roto.webp"
                 alt="defensa reducida"
                 draggable="false"
                 onerror="this.style.display='none';this.parentElement.textContent='🛡️';this.parentElement.style.fontSize='1em';this.parentElement.style.display='flex';this.parentElement.style.alignItems='center';this.parentElement.style.justifyContent='center';this.parentElement.style.color='${color}';">
        </span>
    `;
}

window.renderEscudoRoto = renderEscudoRoto;

(function agregarKeyframeEscudoRoto() {
    if (document.getElementById('keyframe-escudo-roto')) return;
    const style = document.createElement('style');
    style.id = 'keyframe-escudo-roto';
    style.textContent = `
        @keyframes pulseEscudoRoto {
            0%, 100% { transform: scale(1); opacity: 0.85; }
            50%      { transform: scale(1.15); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
})();

// ============================================================
// 🆕 ICONO DE LLAMARADA PERSISTENTE (4s)
// ============================================================
function renderIconoLlamarada(unidad) {
    if (!unidad) return '';

    const ahora = performance.now();
    if (!unidad._iconoLlamaradaFin || unidad._iconoLlamaradaFin <= ahora) return '';

    const iconoHtml = (typeof getIconoMovimientoHtml === 'function')
        ? getIconoMovimientoHtml('Llamarada', 28)
        : '🔥';

    return `
        <div class="icon-llamarada-render" style="
            position: absolute;
            bottom: 22px;
            right: 6px;
            width: 28px;
            height: 28px;
            pointer-events: none;
            z-index: 70;
            filter: drop-shadow(0 0 5px rgba(251, 146, 60, 1));
            animation: pulseLlamarada 0.9s ease-in-out infinite;
            line-height: 1;
        ">
            ${iconoHtml}
        </div>
    `;
}

window.renderIconoLlamarada = renderIconoLlamarada;
window.mostrarArticunoEnCasilla = mostrarArticunoEnCasilla;
window.ocultarArticunoEnCasilla = ocultarArticunoEnCasilla;

(function agregarKeyframeLlamarada() {
    if (document.getElementById('keyframe-llamarada')) return;
    const style = document.createElement('style');
    style.id = 'keyframe-llamarada';
    style.textContent = `
        @keyframes pulseLlamarada {
            0%, 100% { transform: scale(1); opacity: 0.85; }
            50%      { transform: scale(1.15); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
})();
