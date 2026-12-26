// ============================================================
// MITIGACIÓN POR DEFENSA
// daño = ataque × (1 − defensa / (defensa + DEFENSA_K))
// 100 = fórmula original; 300 = menos mitigación y combates más cortos.
// ============================================================
window.DEFENSA_K = 300;

// ============================================================
// BARRAS DE VIDA · SEGMENTOS
// Un segmento por cada X PS. Si la vida máxima no es múltiplo,
// el último segmento se dibuja proporcionalmente a los PS que
// sobran. Cambia este valor para ajustar todas las barras.
// ============================================================
window.HP_SEGMENTO_PS = 200;

// ============================================================
// CONFIGURACIÓN GLOBAL DEL JUEGO - v3 (POOL RESTA AL COMPRAR)
// ============================================================

const CONFIG = {
    NIVEL_MAXIMO: 8,
    TOTAL_CASILLAS: 20,
    BANQUILLO_MAXIMO: 8,
    MAX_BAUL: 9,
    COSTES_NIVEL: [4, 8, 20, 24, 36, 48, 60],
    VIDA_MAX_JUGADOR: 50,   // 🆕 vida máxima para la barra de HP

    // 🆕 POOL_LIMITS: copias totales por coste.
    // El pool RESTA al comprar y NO se recupera al fusionar.
    // Subidos para que Mewtwo 3★ sea posible (necesita 9 copias).
    //   1: 20 → 2× Venusaur 3★ (9+9) + 2 sobrantes
    //   2: 16 → 1× Blastoise 3★ (9) + 7 sobrantes
    //   3: 13 → 1× Absol 3★ (9) + 4 sobrantes
    //   4: 11 → 1× Dragonite 3★ (9) + 2 sobrantes
    //   5: 10 → 1× Mewtwo 3★ (9) + 1 sobrante ✅
    POOL_LIMITS: { 1: 20, 2: 16, 3: 13, 4: 11, 5: 10 },

    SPRITE_BASE_URL: "assets/sprites/pokemon/",
    SOUND_BASE_URL: "assets/sounds/",
    ICON_BASE_URL: "assets/icons/",
    CRY_BASE_URL: "assets/sounds/cries/",
    UI_SOUND_URL: "assets/sounds/ui/",

    SPRITE_EXTENSION_PREFERIDA: 'gif',
    SPRITE_EXTENSION_FALLBACK: 'webp'
};

const SHOP_ODDS = {
    1: {1:1.00, 2:0.00, 3:0.00, 4:0.00, 5:0.00},
    2: {1:0.73, 2:0.27, 3:0.00, 4:0.00, 5:0.00},
    3: {1:0.65, 2:0.35, 3:0.00, 4:0.00, 5:0.00},
    4: {1:0.57, 2:0.40, 3:0.03, 4:0.00, 5:0.00},
    5: {1:0.40, 2:0.50, 3:0.10, 4:0.00, 5:0.00},
    6: {1:0.35, 2:0.40, 3:0.22, 4:0.03, 5:0.00},
    7: {1:0.24, 2:0.36, 3:0.30, 4:0.10, 5:0.02},
    8: {1:0.10, 2:0.20, 3:0.40, 4:0.26, 5:0.04}
};

// 🆕 FIX: probabilidades de tienda NORMALIZADAS.
// La fila del nivel 7 sumaba 1.02 (24+36+30+10+2), así que el tramo de coste 5
// (0,02) quedaba fuera del rango de Math.random() [0,1): los Pokémon de 5 de
// coste eran IMPOSIBLES a nivel 7, y el 4-cost recibía menos peso del mostrado.
// Normalizar mantiene los pesos relativos y garantiza suma 1 aunque la tabla se
// edite a mano en el futuro.
function getShopOdds(nivel) {
    const base = SHOP_ODDS[nivel] || SHOP_ODDS[8];
    let total = 0;
    for (let coste = 1; coste <= 5; coste++) total += (base[coste] || 0);
    if (!(total > 0) || Math.abs(total - 1) < 1e-9) return base;
    const out = {};
    for (let coste = 1; coste <= 5; coste++) out[coste] = (base[coste] || 0) / total;
    return out;
}
window.getShopOdds = getShopOdds;

// Elige un coste (1-5) a partir de las probabilidades y un número [0,1).
// Se extrae para poder probar la tienda con RNG controlado.
function costePorOdds(odds, r) {
    let acum = 0;
    for (let coste = 1; coste <= 5; coste++) {
        acum += (odds && odds[coste]) || 0;
        if (r <= acum) return coste;
    }
    return 5;
}
window.costePorOdds = costePorOdds;

window.DEBUG_SINERGIAS = false;
window.DEBUG_COMBATE = false;

// 🔇 Flags de depuración (por defecto APAGADOS en producción).
//    Actívalos en consola (F12):  window.DEBUG = true
//      o  window.DEBUG_COMBATE_LOG = true  para ver el spam de ataques básicos.
window.DEBUG = false;              // Flag maestro: habilita logs de TRAZA (spam).
window.DEBUG_COMBATE_LOG = false;  // Solo el spam "⚔️ BÁSICO …" de cada ataque básico.

function debugLog(...args) {
    if (window.DEBUG_SINERGIAS) console.log(...args);
}

function debugLogCombate(...args) {
    if (window.DEBUG_COMBATE) console.log(...args);
}

// Log genérico de traza: solo imprime cuando el flag maestro está activo.
function debugTrace(...args) {
    if (window.DEBUG) console.log(...args);
}

// ============================================================
// ICONOS DE TIPO / CLASE
// ============================================================

function getIconoTipo(tipo) {
    const iconos = {
        "Fuego": "tipos/fuego.webp",
        "Agua": "tipos/agua.webp",
        "Planta": "tipos/planta.webp",
        "Eléctrico": "tipos/electrico.webp",
        "Psíquico": "tipos/psiquico.webp",
        "Siniestro": "tipos/siniestro.webp",
        "Hada": "tipos/hada.webp",
        "Fantasma": "tipos/fantasma.webp",
        "Lucha": "tipos/lucha.webp",
        "Veneno": "tipos/veneno.webp",
        "Hielo": "tipos/hielo.webp",
        "Dragón": "tipos/dragon.webp",
        "Roca": "tipos/roca.webp",
        "Normal": "tipos/normal.webp",
        "Volador": "tipos/volador.webp",
        "Acero": "tipos/acero.webp",
        "Eevee": "tipos/eevee.webp"
    };

    if (iconos[tipo]) {
        return `<img src="${CONFIG.ICON_BASE_URL}${iconos[tipo]}" class="tipo-icon" alt="${tipo}" title="${tipo}">`;
    }

    const emojis = {
        "Fuego":"🔥", "Agua":"💧", "Planta":"🌿", "Eléctrico":"⚡",
        "Psíquico":"🧠", "Siniestro":"🌙", "Hada":"🎀", "Fantasma":"👻",
        "Lucha":"👊", "Veneno":"☠️", "Hielo":"❄️", "Dragón":"🐉",
        "Roca":"🪨", "Normal":"⚪", "Volador":"🪶", "Acero":"🔩",
        "Eevee":"🦊"
    };
    return emojis[tipo] || "⭐";
}

function getIconoClase(clase) {
    const iconos = {
        "Equilibrado": "clases/equilibrado.webp",
        "Ofensivo": "clases/atacante.webp",
        "At. Especial": "clases/at_especial.webp",
        "Movimiento": "clases/movimiento.webp",
        "Ágil": "clases/agil.webp",
        "Defensor": "clases/defensa.webp",
        "Auxiliar": "clases/auxiliar.webp"
    };

    if (iconos[clase]) {
        return `<img src="${CONFIG.ICON_BASE_URL}${iconos[clase]}" class="clase-icon" alt="${clase}" title="${clase}">`;
    }

    const emojis = {
        "Equilibrado":"💪", "Ofensivo":"🥊", "At. Especial":"🎯",
        "Movimiento":"💥", "Ágil":"💫", "Defensor":"🛡️", "Auxiliar":"💛"
    };
    return emojis[clase] || "⭐";
}

// ============================================================
// ✨ SHINY - CONSTANTES Y HELPERS
// ============================================================

// Probabilidad de shiny por slot de tienda (1/512 ≈ 0.20%)
const SHINY_CHANCE = 1 / 512;
window.SHINY_CHANCE = SHINY_CHANCE;

function tirarDadoShiny() {
    return Math.random() < SHINY_CHANCE;
}
window.tirarDadoShiny = tirarDadoShiny;

// ============================================================
// 🖼️ SPRITES - AHORA CON PARÁMETRO esShiny
// ============================================================

// Extensión real del sprite según el manifiesto (js/data/spritesDisponibles.js).
// Sin manifiesto cae al comportamiento antiguo (gif y cadena onerror).
function _extensionSprite(spriteId, esShiny) {
    try {
        const m = window.SPRITE_FORMATOS;
        if (m) {
            const f = esShiny ? (m.shiny && m.shiny[spriteId]) : (m.normal && m.normal[spriteId]);
            if (f) return f;
        }
    } catch (e) { }
    return CONFIG.SPRITE_EXTENSION_PREFERIDA;
}

// Modo rendimiento: usa PNG estáticos (assets/sprites/pokemon/static) en vez
// de GIF animados. Decodificar 10 GIF a la vez es lo que provoca los tirones
// en móvil; el PNG se decodifica una vez y no consume CPU por frame.
window.SPRITES_ESTATICOS = false;

// ID real del archivo de sprite (Vulpix/Ninetales alola usan IDs propios).
function _spriteIdArchivo(spriteId, nombre) {
    if (nombre === "Vulpix") return 10103;
    if (nombre === "Ninetales") return 10104;
    return spriteId;
}

// 📱 Detección de dispositivo móvil/táctil. Se usa para decidir si el
// tablero y el banquillo usan el GIF animado (PC) o el WebP estático (móvil,
// para ahorrar CPU y batería). No depende del tamaño de la ventana.
function esDispositivoMovil() {
    try {
        const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
        if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            if (window.matchMedia('(pointer: coarse)').matches) return true;
        }
        return false;
    } catch (e) { return false; }
}
window.esDispositivoMovil = esDispositivoMovil;

// 👀 Modo espía: se está inspeccionando el equipo de otro rival. En ese modo
// solo se ve lo del rival espiado (equipo, sprite y terreno); el equipo y el
// sprite propios no se muestran.
function enModoEspiaVisual() {
    try { return !!(document.body && document.body.classList.contains('modo-espia')); } catch (e) { return false; }
}
window.enModoEspiaVisual = enModoEspiaVisual;

// 🕒 FASE DE PREPARACIÓN (cuenta atrás de 29 s en partida normal 1J).
// Mientras está activa, el equipo y el terreno del rival permanecen ocultos
// hasta que empieza el combate. En creativo, tutorial, 2P y online no aplica.
function equipoRivalOcultoEnPreparacion() {
    if (window._modoOnline === true) {
        return window._onlineCombateVisible !== true && !window._onlineEspiando
            && !enModoEspiaVisual() && !window._modoSpectadorCombate && !window._onlineRivalObservado
            && window.enRondaPvE !== true;
    }
    if (window._fasePreparacionActiva !== true) return false;
    if (window.modoCreativo === true) return false;
    if (window.modoTutorial === true) return false;
    if (window.modoDosJugadores === true) return false;
    // 👀 Si el jugador está espiando a otro rival, sí debe ver su equipo.
    if (enModoEspiaVisual()) return false;
    // 👾 En las rondas PvE (monstruo) SÍ se muestran el monstruo y su terreno
    //    durante la fase de preparación; solo se oculta el rival PvP.
    if (window.enRondaPvE === true) return false;
    return true;
}
window.equipoRivalOcultoEnPreparacion = equipoRivalOcultoEnPreparacion;

// ============================================================
// 🖼️ SISTEMA CENTRALIZADO DE SPRITES (pixel art)
// ------------------------------------------------------------
// Hay dos recursos pixel art por Pokémon:
//   · static/[shiny/]<id>.webp  → sprite ESTÁTICO (móvil en preparación y
//                                 banco; tienda, listados, arrastre y PCs
//                                 con modo rendimiento)
//   · [shiny/]<id>.gif          → sprite ANIMADO (tablero y banco en PC,
//                                 combate, hover, detalle)
// El <id>.webp de la raíz es un render 3D y se conserva como recurso
// alternativo (historiales/resúmenes); NO es el pixel art animado.
// Ambos formatos tienen las mismas dimensiones, así que el cambio
// entre ellos nunca desplaza ni redimensiona nada.
// ============================================================

// Sprite pixel art ESTÁTICO (WebP de assets/sprites/pokemon/static/).
function getSpriteUrlEstatico(spriteId, nombre, esShiny = false) {
    const idFinal = _spriteIdArchivo(spriteId, nombre);
    const carpeta = esShiny ? 'shiny/' : '';
    return `${CONFIG.SPRITE_BASE_URL}static/${carpeta}${idFinal}.webp`;
}
window.getSpriteUrlEstatico = getSpriteUrlEstatico;

// Sprite pixel art ANIMADO (GIF). Si el Pokémon no tiene GIF (p. ej. 24a
// solo existe como WebP) se usa automáticamente su estático pixel art.
// Con el modo rendimiento activado también devuelve el estático.
function getSpriteUrlAnimado(spriteId, nombre, esShiny = false) {
    if (window.SPRITES_ESTATICOS) return getSpriteUrlEstatico(spriteId, nombre, esShiny);
    const idFinal = _spriteIdArchivo(spriteId, nombre);
    const ext = _extensionSprite(idFinal, esShiny);
    if (ext !== 'gif') return getSpriteUrlEstatico(spriteId, nombre, esShiny);
    const carpeta = esShiny ? 'shiny/' : '';
    return `${CONFIG.SPRITE_BASE_URL}${carpeta}${idFinal}.gif`;
}
window.getSpriteUrlAnimado = getSpriteUrlAnimado;

// Devuelve el estático a partir de una URL animada (para el clon de
// arrastre, que siempre debe mostrar el sprite estático).
function getSpriteUrlEstaticoDesdeUrl(url) {
    if (!url) return url;
    if (url.indexOf('/pokemon/static/') !== -1) return url;
    return url.replace('/pokemon/', '/pokemon/static/').replace(/\.gif(\?|$)/, '.webp').replace(/\.webp(\?|$)/, '.webp');
}
window.getSpriteUrlEstaticoDesdeUrl = getSpriteUrlEstaticoDesdeUrl;

// Compatibilidad: comportamiento histórico. Usa el estático si el modo
// rendimiento está activo; si no, el formato animado disponible.
function getSpriteUrl(spriteId, nombre, esShiny = false) {
    if (window.SPRITES_ESTATICOS) return getSpriteUrlEstatico(spriteId, nombre, esShiny);
    const idFinal = _spriteIdArchivo(spriteId, nombre);
    const ext = _extensionSprite(idFinal, esShiny);
    const carpeta = esShiny ? 'shiny/' : '';
    if (ext === 'gif') return `${CONFIG.SPRITE_BASE_URL}${carpeta}${idFinal}.gif`;
    return `${CONFIG.SPRITE_BASE_URL}${carpeta}${idFinal}.${ext}`;
}
window.getSpriteUrl = getSpriteUrl;

// Precarga de GIFs animados (solo los necesarios). Se guarda en un Set
// para no pedir dos veces la misma imagen.
const SPRITES_ANIMADOS_PRECARGADOS = new Set();
function precargarSpriteAnimado(spriteId, nombre, esShiny = false) {
    try {
        const url = getSpriteUrlAnimado(spriteId, nombre, esShiny);
        if (!url || SPRITES_ANIMADOS_PRECARGADOS.has(url)) return url;
        SPRITES_ANIMADOS_PRECARGADOS.add(url);
        if (typeof Image !== 'undefined') {
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
        }
        return url;
    } catch (e) { return ''; }
}
window.precargarSpriteAnimado = precargarSpriteAnimado;

// Sprite WebP de la carpeta principal de Pokémon (no la de static)
// para historiales y resúmenes: no anima y pesa menos.
function getSpriteUrlWebp(spriteId, nombre, esShiny = false) {
    let idFinal = spriteId;
    if (nombre === "Vulpix") idFinal = 10103;
    else if (nombre === "Ninetales") idFinal = 10104;
    const carpeta = esShiny ? 'shiny/' : '';
    return `${CONFIG.SPRITE_BASE_URL}${carpeta}${idFinal}.webp`;
}
window.getSpriteUrlWebp = getSpriteUrlWebp;

function getSpriteUrlFallback(spriteId, nombre, esShiny = false) {
    let idFinal = spriteId;
    if (nombre === "Vulpix") idFinal = 10103;
    else if (nombre === "Ninetales") idFinal = 10104;

    const carpeta = esShiny ? 'shiny/' : '';
    return `${CONFIG.SPRITE_BASE_URL}${carpeta}${idFinal}.${CONFIG.SPRITE_EXTENSION_FALLBACK}`;
}

// ¿Existe el sprite shiny de esta forma? (según el manifiesto)
// Con esto la Pokédex no pide una imagen que no existe si algún día
// se añade un Pokémon sin variante shiny.
function tieneSpriteShiny(spriteId, nombre) {
    let idFinal = spriteId;
    if (nombre === "Vulpix") idFinal = 10103;
    else if (nombre === "Ninetales") idFinal = 10104;
    try {
        const m = window.SPRITE_FORMATOS;
        if (m && m.shiny) return !!m.shiny[idFinal];
    } catch (e) { }
    return true;
}
window.tieneSpriteShiny = tieneSpriteShiny;

function getSpriteUrlOriginal(unidad) {
    if (!unidad || !unidad.pokemon) return '';
    const spriteId = unidad.pokemon.spriteId || unidad.pokemon.id;
    const esShiny = unidad.esShiny === true;
    return getSpriteUrlFallback(spriteId, unidad.pokemon.nombre, esShiny);
}

function getSpriteScale(spriteId) {
    if (typeof SPRITE_SCALE === 'undefined') return 1;
    const key = String(spriteId);
    return SPRITE_SCALE[key] || 1;
}

function getSpriteOffsetX(spriteId) {
    if (typeof SPRITE_OFFSET_X === 'undefined') return '0px';
    const key = String(spriteId);
    return SPRITE_OFFSET_X[key] || '0px';
}

// ============================================================
// PRECARGA DE SPRITES + CACHÉ DE FORMATO (evita parpadeo GIF→PNG)
// ============================================================

// Caché del formato resuelto por sprite (gif | png) según sea shiny o no.
// Cada sprite se resuelve una sola vez al arrancar, de modo que render.js
// pueda emitir directamente la URL correcta sin la cadena onerror que
// provocaba el parpadeo (GIF roto → PNG) en cada re-render del tablero.
const SPRITE_FORMATO_CACHE = {};
window.SPRITE_FORMATO_CACHE = SPRITE_FORMATO_CACHE;

function claveSprite(spriteId, esShiny) {
    return (esShiny ? 's:' : 'n:') + spriteId;
}

function formatoSpriteResuelto(spriteId, esShiny) {
    return SPRITE_FORMATO_CACHE[claveSprite(spriteId, esShiny)] || null;
}
window.formatoSpriteResuelto = formatoSpriteResuelto;

function _probarFormatoSprite(spriteId, esShiny) {
    const carpeta = esShiny ? 'shiny/' : '';
    const base = CONFIG.SPRITE_BASE_URL + carpeta + spriteId;
    const key = claveSprite(spriteId, esShiny);
    const img = new Image();
    img.onload = function () { SPRITE_FORMATO_CACHE[key] = 'gif'; };
    img.onerror = function () {
        // El GIF no existe → probamos el PNG de fallback
        const img2 = new Image();
        img2.onload = function () { SPRITE_FORMATO_CACHE[key] = 'png'; };
        img2.onerror = function () { SPRITE_FORMATO_CACHE[key] = 'png'; };
        img2.src = base + '.' + CONFIG.SPRITE_EXTENSION_FALLBACK;
    };
    img.src = base + '.' + CONFIG.SPRITE_EXTENSION_PREFERIDA;
}

function precargarSprites() {
    if (typeof document === 'undefined') return;

    // ✅ Con el manifiesto basta con rellenar la caché: 0 peticiones.
    // Antes se descargaban TODOS los sprites (~5,2 MB) solo para saber si
    // cada uno era .gif o .webp, y eso se notaba muchísimo en móvil.
    const man = window.SPRITE_FORMATOS;
    if (man) {
        for (const id in (man.normal || {})) {
            SPRITE_FORMATO_CACHE[claveSprite(id, false)] = man.normal[id];
        }
        for (const id in (man.shiny || {})) {
            SPRITE_FORMATO_CACHE[claveSprite(id, true)] = man.shiny[id];
        }
        return;
    }

    // Respaldo (sin manifiesto): comportamiento antiguo, solo para no romper.
    if (typeof TODOS_POKEMONS === 'undefined') return;
    const spriteIds = new Set();
    for (let p of TODOS_POKEMONS) {
        if (p.spriteId) spriteIds.add(p.spriteId);
    }
    for (let id of spriteIds) {
        _probarFormatoSprite(id, false);
    }
}

window.precargarSprites = precargarSprites;

// ============================================================
// ESTRELLAS
// ============================================================

function getEstrellasUrl(nivel) {
    // ?v=3 fuerza a recargar los iconos si el navegador tenía cacheados
    // los antiguos (rank3 llegó a verse con 2 estrellas por caché).
    const n = Math.max(1, Math.min(3, Math.round(Number(nivel) || 1)));
    if (n <= 1) return `${CONFIG.ICON_BASE_URL}estrellas/rank1.webp?v=3`;
    if (n === 2) return `${CONFIG.ICON_BASE_URL}estrellas/rank2.webp?v=3`;
    return `${CONFIG.ICON_BASE_URL}estrellas/rank3.webp?v=3`;
}

// getPokemonPorNombre / getPokemonPorCoste viven en js/data/pokemon.js
// (antes estaban duplicadas aquí; se eliminó la copia para no tener dos
// definiciones idénticas y evitar confusión al buscar quién las define).

function getFamiliaEvolutiva(pokemon) {
    if (!pokemon) return null;
    let base = pokemon;
    let encontrado = true;
    let maxIter = 20;
    let iter = 0;
    while (encontrado && iter < maxIter) {
        encontrado = false;
        iter++;
        for (let p of TODOS_POKEMONS) {
            if (p.evolucion === base.nombre) {
                base = p;
                encontrado = true;
                break;
            }
        }
    }
    return base.nombre;
}

// 🦊 Evoluciones de Eevee con piedra (Piedra Trueno / Agua / Fuego).
const EEVEE_EVOLUCIONES_PIEDRA = ['Jolteon', 'Vaporeon', 'Flareon'];

// 🦊 Línea Eevee: Eevee puede convivir con UNA de sus evoluciones con piedra
// (Jolteon, Vaporeon o Flareon) porque es su material de fusión: 1 evolución
// 2★ + 2 Eevee 2★ (= 6 Eevee 1★) → esa evolución 3★. Lo que NUNCA puede
// haber en un mismo equipo son dos evoluciones distintas (p. ej. Jolteon +
// Vaporeon, o Flareon + Jolteon). Mientras Eevee esté junto a sus evoluciones,
// la sinergia Eevee cuenta como 1 (ver ajustarConteoEevee).
const GRUPO_EEVEE_EXCLUSIVO = ['Eevee', 'Jolteon', 'Vaporeon', 'Flareon'];
function esDelGrupoEeveeExclusivo(nombre) {
    return GRUPO_EEVEE_EXCLUSIVO.indexOf(nombre) !== -1;
}
function esEvolucionEeveePiedra(nombre) {
    return EEVEE_EVOLUCIONES_PIEDRA.indexOf(nombre) !== -1;
}

// Devuelve true si añadir `nombre` al equipo (tablero + banquillo) es válido:
// - Eevee y cualquier Pokémon fuera del grupo: siempre permitido.
// - Evolución con piedra (Jolteon/Vaporeon/Flareon): permitido si no hay otra
//   evolución DISTINTA en el equipo (varias copias de la misma sí).
// `ignorarUnidad` excluye a la propia unidad (p. ej. al evolucionar con piedra).
function puedeAnadirAlEquipoGrupoEevee(nombre, equipo, ignorarUnidad) {
    if (!esEvolucionEeveePiedra(nombre)) return true;
    for (const u of (equipo || [])) {
        if (!u || u === ignorarUnidad || !u.pokemon) continue;
        const n = u.pokemon.nombre;
        if (esEvolucionEeveePiedra(n) && n !== nombre) return false;
    }
    return true;
}

// 🦊 Selección de las 3 unidades que fusionan a 3★ dentro de la línea Eevee
// (solo nivel 2★). `items` son objetos con { nombre, nivel }.
// - Si hay una evolución con piedra presente, el resultado será esa evolución
//   3★ y la evolución se coloca primero (Eevee actúa de material: 1 evolución
//   2★ + 2 Eevee 2★ = 6 Eevee 1★).
// - Sin evolución presente: 3× Eevee 2★ → Eevee 3★ (fusión normal).
// - Si hubiera dos evoluciones distintas (no debería ocurrir), no fusiona.
function seleccionarFusionLineaEevee(items) {
    if (!Array.isArray(items)) return null;
    const grupo = items.filter(it => it && it.nivel === 2 && GRUPO_EEVEE_EXCLUSIVO.indexOf(it.nombre) !== -1);
    if (grupo.length < 3) return null;
    const evolItems = grupo.filter(it => it.nombre !== 'Eevee');
    const eeveeItems = grupo.filter(it => it.nombre === 'Eevee');
    if (evolItems.length === 0) return eeveeItems.slice(0, 3);
    const especies = new Set(evolItems.map(it => it.nombre));
    if (especies.size !== 1) return null;
    if (evolItems.length >= 3) return evolItems.slice(0, 3);
    return [...evolItems, ...eeveeItems].slice(0, 3);
}

// Equipos completos (tablero + banquillo) de jugador y rival.
function equipoJugadorCompleto() {
    const eq = [];
    if (typeof tablero !== 'undefined' && Array.isArray(tablero)) eq.push(...tablero);
    if (typeof banquillo !== 'undefined' && Array.isArray(banquillo)) eq.push(...banquillo);
    return eq;
}
function equipoEnemigoCompleto() {
    // Si la IA está procesando a un rival del torneo (equipo guardado local),
    // se usa ese equipo en lugar del rival activo global. Se acepta tanto un
    // array de unidades como el objeto vivo { tablero, banco }.
    const _ov = (typeof window !== 'undefined') ? window._equipoRivalEnProceso : null;
    if (Array.isArray(_ov)) return _ov;
    if (_ov && typeof _ov === 'object' && (Array.isArray(_ov.tablero) || Array.isArray(_ov.banco))) {
        return [...(_ov.tablero || []), ...(_ov.banco || [])];
    }
    const eq = [];
    if (typeof enemyBoard !== 'undefined' && Array.isArray(enemyBoard)) eq.push(...enemyBoard);
    if (typeof enemyBanquillo !== 'undefined' && Array.isArray(enemyBanquillo)) eq.push(...enemyBanquillo);
    return eq;
}

// 🦊 Regla de sinergia Eevee: si Eevee está en el equipo, sus evoluciones
// con piedra (Jolteon, Vaporeon y Flareon) NO suman otra unidad Eevee:
// cuentan junto a Eevee como 1 solo punto de sinergia Eevee. Sus tipos
// principales (Eléctrico / Agua / Fuego) y su clase siguen contando igual.
// `tipoCount` ya viene con el conteo por familias únicas; esta función
// descuenta el Eevee extra que aportaban esas evoluciones.
function ajustarConteoEevee(equipo, tipoCount) {
    if (!tipoCount || !tipoCount['Eevee'] || !equipo) return;
    let hayEeveeBase = false;
    const familiasEvolucion = new Set();
    for (const u of equipo) {
        if (!u || u.esZacian || u.esArticuno || !u.pokemon) continue;
        const nombre = u.pokemon.nombre;
        if (nombre === 'Eevee') {
            hayEeveeBase = true;
        } else if (EEVEE_EVOLUCIONES_PIEDRA.indexOf(nombre) !== -1) {
            familiasEvolucion.add((typeof getFamiliaEvolutiva === 'function' && getFamiliaEvolutiva(u.pokemon)) || nombre);
        }
    }
    if (!hayEeveeBase || familiasEvolucion.size === 0) return;
    tipoCount['Eevee'] = Math.max(1, tipoCount['Eevee'] - familiasEvolucion.size);
}

function getTodosLosTiposYClases(unidad) {
    let tipos = unidad.pokemon.tipos || [];
    let clases = unidad.pokemon.clase ? [unidad.pokemon.clase] : [];
    return { tipos, clases };
}

// ============================================================
// TIENDA DE OBJETOS + RONDAS PvE
// ============================================================
// Rondas PvE (monstruos): 1, 6, 12, 18, 24, 30...
//   Fórmula: r === 1 || (r >= 6 && (r - 6) % 6 === 0)
//
// Rondas con tienda de objetos + tienda Pokémon + oro (PvP): 3, 9, 15, 21, 27...
//   Fórmula: r >= 3 && (r - 3) % 6 === 0
//
// El resto de rondas PvP: solo tienda de Pokémon + oro normal.
// ============================================================

const RONDAS_PVE = [1, 6, 12, 18, 24, 30, 36, 42];

function esRondaPvEConfig(rondaParam) {
    const r = (typeof rondaParam === 'number') ? rondaParam : fase;
    if (r === 1) return true;
    if (r >= 6 && (r - 6) % 6 === 0) return true;
    return false;
}

function esRondaTiendaObjetosConfig(rondaParam) {
    const r = (typeof rondaParam === 'number') ? rondaParam : fase;
    
    // Ronda 1: sin tienda de objetos
    if (r === 1) return false;
    
    // 🆕 FIX PUNTO 3: Las rondas PvE (6, 12, 18, 24...) NO tienen tienda de objetos.
    // La tienda sale en la ronda SIGUIENTE (7, 13, 19, 25...).
    if (r >= 6 && (r - 6) % 6 === 0) return false;
    
    // Rondas PvP con tienda de objetos: 3, 7, 9, 13, 15, 19, 21, 25...
    if (r >= 3 && (r - 3) % 6 === 0) return true;   // 3, 9, 15, 21...
    if (r >= 7 && (r - 7) % 6 === 0) return true;   // 7, 13, 19, 25...
    
    return false;
}

// Alias para no romper el código existente que llama a debeAparecerTiendaObjetos()
function debeAparecerTiendaObjetos(rondaParam) {
    return esRondaTiendaObjetosConfig(rondaParam);
}

// ============================================================
// MAX UNIDADES
// ============================================================

const TABLA_MAX_UNIDADES = {
    1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 5, 7: 6, 8: 6
};

function maxUnidadesTablero() {
    // Niveles por encima de la tabla (creativo) mantienen el máximo conocido
    let maximo = TABLA_MAX_UNIDADES[nivelJugador];
    if (typeof maximo !== 'number') maximo = TABLA_MAX_UNIDADES[CONFIG.NIVEL_MAXIMO] || 1;
    let tieneZacian = false;
    for (let u of tablero) {
        if (u && u.esZacian) { tieneZacian = true; break; }
    }
    if (tieneZacian) return maximo + 1;
    return maximo;
}

function getExpNecesaria() {
    if (nivelJugador >= CONFIG.NIVEL_MAXIMO) return 0;
    return CONFIG.COSTES_NIVEL[nivelJugador - 1];
}

function maxEnemyUnits() {
    let maximo = TABLA_MAX_UNIDADES[enemyLevel] || 1;
    let tieneZacianEnemigo = false;
    for (let u of enemyBoard) {
        if (u && u.esZacian) { tieneZacianEnemigo = true; break; }
    }
    if (tieneZacianEnemigo) return maximo + 1;
    return maximo;
}

function getInteres() {
    return Math.min(3, Math.floor(oro / 10));
}

function getRachaBonus() {
    return racha >= 5 ? 3 : (racha >= 3 ? 2 : (racha >= 2 ? 1 : (racha <= -4 ? 2 : (racha <= -2 ? 1 : 0))));
}

// Economía de fin de ronda, con parámetros (probable en tests).
// Reglas: 5 base + interés (1 por cada 10 de oro, máx. 3) + 1 por victoria
// + bonus de racha. La ronda 1 (arranque) NO da oro. Las rondas PvE
// (6, 12, 18…) SÍ dan oro con esta misma fórmula, igual que las PvP: si
// ganas al monstruo cobras el +1 de victoria; si pierdes, no. Los objetos
// "moneda extra" solo suman al ganar.
function calcularGananciaOro(fase, oroActual, victoria, rachaActual, esPvE, monedaExtraTotal) {
    const f = Number(fase) || 1;
    const oro = Number(oroActual) || 0;
    const r = Number(rachaActual) || 0;
    const interes = Math.min(3, Math.floor(oro / 10));
    const rachaBonus = r >= 5 ? 3 : (r >= 3 ? 2 : (r >= 2 ? 1 : (r <= -4 ? 2 : (r <= -2 ? 1 : 0))));
    if (f <= 1) return { ganancia: 0, interes, rachaBonus };
    let ganancia = 5 + interes + (victoria ? 1 : 0) + rachaBonus;
    if (victoria) ganancia += Number(monedaExtraTotal) || 0;
    return { ganancia, interes, rachaBonus };
}
window.calcularGananciaOro = calcularGananciaOro;

// ============================================================
// DAÑO POR DERROTA - MODELO POR TRAMOS
// ============================================================
// Daño total = BASE_DE_LA_RONDA + nº de unidades vivas del ganador
//
// Base por tramos de ronda (tabla acordada):
//   Ronda 1-9    → +2   (3 vivos = 5 HP)
//   Ronda 10-12  → +3   (3 vivos = 6 HP)
//   Ronda 13-19  → +4   (3 vivos = 7 HP)
//   Ronda 20     → +5   (3 vivos = 8 HP)
//   Ronda 21+    → +7   (3 vivos = 10 HP)
//
// Extra: +1 HP por CADA Pokémon vivo del ganador.
// Rondas PvE en 1J: nadie pierde HP.
// ============================================================

function getDañoBasePorRonda(ronda) {
    const r = (typeof ronda === 'number') ? ronda : fase;
    // Tabla de dano base por ronda (sin contar las unidades vivas del ganador):
    //   R2-4   -> +1
    //   R5-8   -> +2
    //   R9-11  -> +3
    //   R13-15 -> +4
    //   R16-17 -> +5
    //   R19    -> +7
    //   R20-21 -> +8
    //   R22-23 -> +10   (y se mantiene en +10 a partir de ahi)
    if (r <= 1) return 0;
    if (r <= 4) return 1;
    if (r <= 8) return 2;
    if (r <= 11) return 3;
    if (r <= 15) return 4;
    if (r <= 17) return 5;
    if (r === 18) return 5;   // ronda PvE: el dano real es 0
    if (r === 19) return 7;
    if (r <= 21) return 8;
    return 10;
}

// ============================================================
// 💿 DISCOS DEFINITIVOS POR EQUIPO (espejo del jugador: nivel 5 y 8)
// ============================================================
function maxDiscosPorNivelEquipo(nivel) {
    const n = Number(nivel) || 1;
    if (n >= 8) return 2;   // nivel 8 → 2º disco
    if (n >= 5) return 1;   // nivel 5 → 1er disco
    return 0;
}

function contarDiscosEnUnidades(unidades) {
    let n = 0;
    for (const u of (unidades || [])) {
        if (!u || !Array.isArray(u.objetos)) continue;
        for (const o of u.objetos) {
            const od = (typeof OBJETOS !== 'undefined') ? OBJETOS[o] : null;
            if (od && od.efecto && od.efecto.esDiscoUlti) n++;
        }
    }
    return n;
}

function getDañoPorDerrota() {
    const base = getDañoBasePorRonda(fase);
    // Si la ronda es PvE, el daño es 0.
    // 👥 En 2P no hay rondas PvE (PvP puro): nunca devolvemos 0 por esto.
    if (window.modoDosJugadores !== true && typeof esRondaPvE === 'function' && esRondaPvE(fase)) {
        return 0;
    }
    return base;
}

function getDañoRealPorDerrota(unidadesVivasGanador, ronda) {
    const r = (typeof ronda === 'number') ? ronda : fase;
    const es2P = (window.modoDosJugadores === true);

    // Rondas PvE: nadie pierde HP (en 2P no hay PvE, así que no aplica).
    if (!es2P && typeof esRondaPvE === 'function' && esRondaPvE(r)) {
        return 0;
    }

    const base = getDañoBasePorRonda(r);

    const vivas = Math.max(0, Math.floor(unidadesVivasGanador || 0));

    // +1 por CADA unidad viva del ganador (sistema chino)
    const dañoTotal = base + vivas;

    // Cap de seguridad: nunca más de 20 HP de golpe
    return Math.min(dañoTotal, 20);
}

window.getDañoBasePorRonda = getDañoBasePorRonda;
window.getDañoPorDerrota = getDañoPorDerrota;
window.getDañoRealPorDerrota = getDañoRealPorDerrota;
window.maxDiscosPorNivelEquipo = maxDiscosPorNivelEquipo;
window.contarDiscosEnUnidades = contarDiscosEnUnidades;

function calcularFearAuraBonus(stacks) {
    if (stacks >= 60) return 0.60;
    if (stacks >= 40) return 0.40;
    if (stacks >= 25) return 0.30;
    if (stacks >= 15) return 0.20;
    if (stacks >= 5) return 0.10;
    return 0;
}

function contarHadasEnTablero() {
    let count = 0;
    for (let u of tablero) {
        if (!u || u.esZacian || u.esArticuno) continue;
        if (u.pokemon.tipos && u.pokemon.tipos.includes("Hada")) count++;
        if (u.objetos && u.objetos.length > 0) {
            for (let objNombre of u.objetos) {
                const objeto = OBJETOS[objNombre];
                if (objeto && objeto.efecto && objeto.efecto.tipoBonus === "Hada") {
                    count += objeto.efecto.bonusExtra || 1;
                }
            }
        }
    }
    return count;
}

// ============================================================
// ICONOS DE OBJETOS
// ============================================================

const ICONOS_OBJETOS = "assets/icons/objetos/";

function getIconoObjeto(nombre) {
    const archivos = {
        "Moneda Amuleto": "moneda-amuleto.webp",
        "Chaleco Asalto": "chaleco-asalto.webp",
        "Barrera Auxiliar": "barrera-auxiliar.webp",
        "Colgante Carga": "colgante-carga.webp",
        "Pañuelo Elección": "panuelo-eleccion.webp",
        "Gafas Elección": "gafas-eleccion.webp",
        "Capa Furtiva": "capa-furtiva.webp",
        "Brazalete Condena": "brazalete-condena.webp",
        "Incienso Condena": "incienso-condena.webp",
        "Corona Drenaje": "corona-drenaje.webp",
        "Cinta Focus": "cinta-focus.webp",
        "Roca del Rey": "roca-rey.webp",
        "Restos": "restos.webp",
        "Huevo Suerte": "huevo-suerte.webp",
        "Metrónomo": "metronomo.webp",
        "Cinta Fuerte": "cinta-fuerte.webp",
        "Garra Rápida": "garra-rapida.webp",
        "Máscara de Ira": "mascara-ira.webp",
        "Pañuelo Combo": "panuelo-combo.webp",
        "Capucha Rescate": "capucha-rescate.webp",
        "Casco Dentado": "casco-dentado.webp",
        "Cuchara Peculiar": "cuchara-peculiar.webp",
        "Bola de Humo": "bola-humo.webp",
        "Seguro Debilidad": "seguro-debilidad.webp",
        "Gafas Especiales": "gafas-especiales.webp",
        "Chip Siniestro": "chip-siniestro.webp",
        "Chip Eevee": "chip-eevee.webp",
        "Chip Hada": "chip-hada.webp",
        "Chip Lucha": "chip-lucha.webp",
        "Chip Fuego": "chip-fuego.webp",
        "Chip Planta": "chip-planta.webp",
        "Chip Hielo": "chip-hielo.webp",
        "Chip Veneno": "chip-veneno.webp",
        "Chip Psíquico": "chip-psiquico.webp"
    };
    const archivo = archivos[nombre] || "default.webp";
    return `${ICONOS_OBJETOS}${archivo}`;
}

// ============================================================
// MODELO HORIZONTAL 4×5 LINEAL
// ============================================================

const COLUMNAS_ARENA = 4;
const FILAS_ARENA = 5;
const TOTAL_CASILLAS_LADO = COLUMNAS_ARENA * FILAS_ARENA;
const COLUMNAS_GLOBALES = COLUMNAS_ARENA * 2;
const TOTAL_FILAS_GLOBALES = FILAS_ARENA;

const LETRAS_JUGADOR = ['A', 'B', 'C', 'D'];
const LETRAS_ENEMIGO = ['E', 'F', 'G', 'H'];

function coordsDesdeIndice(indice, lado) {
    const filaLocal = Math.floor(indice / COLUMNAS_ARENA);
    const colLocal  = indice % COLUMNAS_ARENA;

    if (lado === 'player') {
        return { _filaGlobal: filaLocal, _colGlobal: colLocal };
    } else {
        return { _filaGlobal: filaLocal, _colGlobal: 4 + colLocal };
    }
}

function indiceDesdeCoords(_filaGlobal, _colGlobal) {
    if (_filaGlobal < 0 || _filaGlobal >= FILAS_ARENA) return null;
    if (_colGlobal < 0 || _colGlobal >= COLUMNAS_GLOBALES) return null;

    if (_colGlobal <= 3) {
        return { lado: 'player', indice: _filaGlobal * COLUMNAS_ARENA + _colGlobal };
    } else {
        return { lado: 'enemy', indice: _filaGlobal * COLUMNAS_ARENA + (_colGlobal - 4) };
    }
}

function indiceLocalDesdeCoords(_filaGlobal, _colGlobal, lado) {
    if (_filaGlobal < 0 || _filaGlobal >= FILAS_ARENA) return -1;

    if (lado === 'player') {
        if (_colGlobal < 0 || _colGlobal > 3) return -1;
        return _filaGlobal * COLUMNAS_ARENA + _colGlobal;
    } else {
        if (_colGlobal < 4 || _colGlobal > 7) return -1;
        return _filaGlobal * COLUMNAS_ARENA + (_colGlobal - 4);
    }
}

function distanciaManhattanGlobal(a, b) {
    if (!a || !b) return Infinity;
    const fa = (typeof a._filaGlobal === 'number') ? a._filaGlobal : 0;
    const ca = (typeof a._colGlobal  === 'number') ? a._colGlobal  : 0;
    const fb = (typeof b._filaGlobal === 'number') ? b._filaGlobal : 0;
    const cb = (typeof b._colGlobal  === 'number') ? b._colGlobal  : 0;
    return Math.abs(fa - fb) + Math.abs(ca - cb);
}

function distanciaChebyshevGlobal(a, b) {
    if (!a || !b) return Infinity;
    const fa = (typeof a._filaGlobal === 'number') ? a._filaGlobal : 0;
    const ca = (typeof a._colGlobal  === 'number') ? a._colGlobal  : 0;
    const fb = (typeof b._filaGlobal === 'number') ? b._filaGlobal : 0;
    const cb = (typeof b._colGlobal  === 'number') ? b._colGlobal  : 0;
    return Math.max(Math.abs(fa - fb), Math.abs(ca - cb));
}

function casillaValidaGlobal(_filaGlobal, _colGlobal) {
    return _filaGlobal >= 0 && _filaGlobal < FILAS_ARENA &&
           _colGlobal  >= 0 && _colGlobal  < COLUMNAS_GLOBALES;
}

function ladoDesdeColGlobal(_colGlobal) {
    return (_colGlobal <= 3) ? 'player' : 'enemy';
}

function inicializarCoordsGlobales(unidad, indice, lado) {
    if (!unidad) return;
    if (typeof unidad._filaGlobal === 'number' && typeof unidad._colGlobal === 'number') return;
    const coords = coordsDesdeIndice(indice, lado);
    unidad._filaGlobal = coords._filaGlobal;
    unidad._colGlobal  = coords._colGlobal;
    unidad._indiceTablero = lado;
    unidad._indiceActual  = indice;
}

function setCoordsGlobales(unidad, _filaGlobal, _colGlobal) {
    if (!unidad) return false;
    if (!casillaValidaGlobal(_filaGlobal, _colGlobal)) return false;

    unidad._filaGlobal = _filaGlobal;
    unidad._colGlobal  = _colGlobal;

    const lado = ladoDesdeColGlobal(_colGlobal);
    const indiceLocal = indiceLocalDesdeCoords(_filaGlobal, _colGlobal, lado);

    unidad._indiceTablero = lado;
    unidad._indiceActual  = indiceLocal;

    return true;
}

function getCoordenadaCasilla(indice, lado = 'player') {
    const fila = Math.floor(indice / COLUMNAS_ARENA) + 1;
    const col = indice % COLUMNAS_ARENA;
    const letras = (lado === 'enemy') ? LETRAS_ENEMIGO : LETRAS_JUGADOR;
    return letras[col] + fila;
}

function getIndiceDesdeCoordenada(coord) {
    if (!coord || coord.length < 2) return -1;
    const letra = coord[0].toUpperCase();
    const fila = parseInt(coord.slice(1), 10);
    if (isNaN(fila) || fila < 1 || fila > FILAS_ARENA) return -1;

    let col = LETRAS_JUGADOR.indexOf(letra);
    let lado = 'player';
    if (col === -1) {
        col = LETRAS_ENEMIGO.indexOf(letra);
        lado = 'enemy';
    }
    if (col === -1) return -1;
    return { indice: (fila - 1) * COLUMNAS_ARENA + col, lado };
}

const _PATRONES_COLOCACION = {
    player: {
        melee: [
            'D3', 'D2', 'D4', 'D1', 'D5',
            'C3', 'C2', 'C4', 'C1', 'C5',
            'B3', 'B2', 'B4', 'B1', 'B5',
            'A3', 'A2', 'A4', 'A1', 'A5'
        ],
        backline: [
            'A3', 'A2', 'A4', 'A1', 'A5',
            'B3', 'B2', 'B4', 'B1', 'B5',
            'C3', 'C2', 'C4', 'C1', 'C5',
            'D3', 'D2', 'D4', 'D1', 'D5'
        ]
    },
    enemy: {
        melee: [
    'E3', 'E2', 'E4', 'E1', 'E5',
    'F3', 'F2', 'F4', 'F1', 'F5',
    'G3', 'G2', 'G4', 'G1', 'G5'
    // 🆕 FIX v16: quitadas las H (traseras). Un melee nunca va a H.
],
        backline: [
    'H3', 'H2', 'H4', 'H1', 'H5',
    'G3', 'G2', 'G4', 'G1', 'G5',
    'F3', 'F2', 'F4', 'F1', 'F5'
    // 🆕 FIX v16: quitadas las E (frontales). Un backline nunca va a E.
]
    }
};

function obtenerIndiceColocacionInicial(lado, rol, yaColocadas) {
    const patrones = _PATRONES_COLOCACION[lado];
    if (!patrones) return 0;

    const lista = patrones[rol] || patrones.melee;
    if (yaColocadas < lista.length) {
        const coord = lista[yaColocadas];
        const r = getIndiceDesdeCoordenada(coord);
        if (r && r.indice >= 0) return r.indice;
    }

    const listaTablero = (lado === 'player') ? tablero : enemyBoard;
    if (Array.isArray(listaTablero)) {
        const libre = listaTablero.findIndex(x => x === null);
        if (libre !== -1) return libre;
    }
    return 0;
}

function rolColocacionDesdePokemonData(pokemon) {
    if (!pokemon) return 'melee';

    if (pokemon.rol === 'frontline') return 'melee';
    if (pokemon.rol === 'backline') return 'backline';

    const clase = pokemon.clase || '';
    const clasesFrontline = ['Defensor', 'Equilibrado', 'Lucha'];
    if (clasesFrontline.includes(clase)) return 'melee';

    const clasesBackline = ['At. Especial', 'Ágil', 'Auxiliar', 'Movimiento', 'Ofensivo'];
    if (clasesBackline.includes(clase)) return 'backline';

    return 'melee';
}

window.obtenerIndiceColocacionInicial = obtenerIndiceColocacionInicial;
window.rolColocacionDesdePokemonData = rolColocacionDesdePokemonData;
window._PATRONES_COLOCACION = _PATRONES_COLOCACION;

// ============================================================
// LOGS
// ============================================================


// ============================================================
// REGISTRO EN LÍNEA (quién juega, cuándo y si termina)
// ------------------------------------------------------------
// Sin servidor propio: se usa ntfy.sh (gratis y sin cuenta) como
// buzón público. Cambia 'topic' por uno tuyo para no mezclarte
// con nadie.
// ============================================================
window.ONLINE_STATS = {
    activado: true,
    base: 'https://ntfy.sh',
    topic: 'tft-arena-jugadores-antonio-7k2x',
    retencion: '48h'
};
