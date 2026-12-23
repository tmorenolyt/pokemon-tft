// ============================================================
// ICONOS DE MOVIMIENTOS - VERSIÓN SIMPLIFICADA
// ============================================================
// Un nombre = un PNG. Sin variantes, sin @pokemon, sin slugs.
//
// Para nombres duplicados (ej. dos "Bomba Lodo"), se usa el
// sufijo numérico en la clave del icono:
//   "Bomba Lodo"     → bomba-lodo.webp
//   "Bomba Lodo 2"   → bomba-lodo2.webp
//
// El nombre visible del movimiento sigue siendo "Bomba Lodo";
// el `iconoKey` del Pokémon es lo que apunta al sufijo.
//
// 🆕 FIX TRAGAMISIL: onerror del <img> ahora reemplaza por ⚔️
//    si el PNG no existe, para que el icono nunca quede invisible.
// ============================================================

const MOVIMIENTO_ICONS = {
    // ============================================================
    // COSTE 1
    // ============================================================
    "Látigo Cepa": "latigo-cepa.webp",
    "Bomba Lodo": "bomba-lodo.webp",
    "Lanzallamas": "lanzallamas.webp",
    "Puño Fuego": "puno-fuego.webp",
    "Vendaval": "vendaval.webp",
    "Tajo Aéreo": "tajo-aereo.webp",
    "Trampa Rocas": "trampa-rocas.webp",
    "Tijera X": "tijera-x.webp",
    "Tajo Cruzado": "tajo-cruzado.webp",
    "Sumisión": "sumision.webp",
    "Torbellino": "torbellino.webp",
    "Carantoña": "carantona.webp",
    "Divide Dolor": "divide-dolor.webp",
    "Asta Drenaje": "asta-drenaje.webp",
    "Bola Voltio": "bola-voltio.webp",
    "Placaje Eléctrico": "placaje-electrico.webp",
    "Fuerza Lunar": "fuerza-lunar.webp",
    "Premonición": "premonicion.webp",
    "Colmillo Hielo": "colmillo-hielo.webp",
    "Terremoto": "terremoto.webp",
    "Finta": "finta.webp",
    "Garra Umbría": "garra-umbria.webp",
    "Ataque Rápido": "ataque-rapido.webp",
    "Refuerzo": "refuerzo.webp",
    "Meteoros": "meteoros.webp",

    // ============================================================
    // COSTE 2
    // ============================================================
    "Bomba Ácida": "bomba-acida.webp",
    "Picotazo Veneno": "picotazo-veneno.webp",
    "Espada Lamento": "espada-lamento.webp",
    "Psicocorte": "psicocorte.webp",
    "Nieve Polvo": "nieve-polvo.webp",
    "Chuzos": "chuzos.webp",
    "Giro Fuego": "giro-fuego.webp",
    "Nitrocarga": "nitrocarga.webp",
    "Hoja Afilada": "hoja-afilada.webp",
    "Hoja Aguda": "hoja-aguda.webp",
    "Velocidad Extrema": "velocidad-extrema.webp",
    "A Bocajarro": "a-bocajarro.webp",
    "Cambiafuerza": "cambiafuerza.webp",
    "Psíquico": "psiquico.webp",
    "Sombra Vil": "sombra-vil.webp",
    "Lluevehojas": "lluevehojas.webp",
    "Ascuas": "ascuas.webp",
    "Patada Ígnea": "patada-ignea.webp",
    "Envite Ígneo": "flare-blitz.png",
    "Hidrobomba": "hidrobomba.webp",
    "Giro Rápido": "giro-rapido.webp",
    "Martillo Hielo": "martillo-hielo.webp",
    "Martillo Colosal": "martillo-colosal.webp",
    "Alarido": "alarido.webp",
    "Mal de Ojo": "mal-de-ojo.webp",
    "Ventisca": "ventisca.webp",
    "Alud": "alud.webp",
    "Voltiocambio": "voltiocambio.webp",
    "Voltio Cruel": "voltio-cruel.webp",

    // ============================================================
    // COSTE 3
    // ============================================================
    "Tajo Umbrío": "tajo-umbrio.webp",
    "Golpe Bajo": "golpe-bajo.webp",
    "Señuelo": "senuelo.webp",
    "Luz Lunar": "luz-lunar.webp",
    "Psicocarga": "psicocarga.webp",
    "Viento Hielo": "viento-hielo.webp",
    "Carámbano": "carambano.webp",
    "Rizo Algodón": "rizo-algodon.webp",
    "Ciclón de Hojas": "ciclon-de-hojas.webp",
    "Comesueños": "comesuenos.webp",
    "Azote Torrencial": "azote-torrencial.webp",
    "Hidroariete": "hidroariete.webp",
    "Hidropulso": "hidropulso.webp",
    "Acua Aro": "aqua-ring.png",
    "Canto Mortal": "canto-mortal.webp",
    "Pistola Agua": "pistola-agua.webp",
    "Rayo Carga": "rayo-carga.webp",

    // ============================================================
    // COSTE 4
    // ============================================================
    "Danza Dragón": "danza-dragon.webp",
    "Enfado": "enfado.webp",
    "Bote": "bote.webp",
    "Acua Cola": "acua-cola.webp",
    "Truco": "truco.webp",
    "Bola Sombra": "bola-sombra.webp",
    "Descanso": "descanso.webp",
    "Bostezo": "bostezo.webp",
    "Llama Embrujada": "llama-embrujada.webp",
    "Vozarrón": "vozarron.webp",
    "Roca Afilada": "roca-afilada.webp",
    "Tormenta de Arena": "tormenta-de-arena.webp",

    // ============================================================
    // COSTE 5
    // ============================================================
    "Llama Reavivadora": "llama-reavivadora.webp",
    "Giro Fuego Ho-Oh": "giro-fuego2.webp",
    "Teletransporte": "teletransporte.webp",
    "Psicoonda": "psicoonda.webp",
    "Cometa Draco": "cometa-draco.webp",

    // ============================================================
    // ESPECIALES
    // ============================================================
    "Garra Metal": "garra-metal.webp",
    "Tajo Supremo": "tajo-supremo.webp",

    // ============================================================
    // ULTIS - COSTE 1 y 2
    // ============================================================
    "Rayo Solar": "rayo-solar.webp",
    "Tragamisil": "tragamisil.webp",
    "Remolino Pétreo": "remolino-petreo.webp",
    "Somanta Épica": "somanta-epica.webp",
    "Bosquridad Espectral": "bosquridad-espectral.webp",
    "Trueno": "trueno.webp",
    "Planca Corpulenta": "planca-corpulenta.webp",
    "Pulso Medianoche": "pulso-medianoche.webp",
    "Deslumbrar": "deslumbrar.webp",
    "Espadazo Espectral": "espadazo-espectral.webp",
    "Paisaje Nevado": "paisaje-nevado.webp",
    "Cuchilla Solar": "cuchilla-solar.webp",
    "Ataque Óseo": "ataque-oseo.webp",
    "Pasen y Vean": "pasen-y-vean.webp",
    "Amago": "amago.webp",
    "Salpicar": "salpicar.webp",
    "Besito y a Mimir": "besito-y-a-mimir.webp",
    "Pirueta del Eclipse": "pirueta-del-eclipse.webp",
    "Velo Aurora": "velo-aurora.webp",
    "Chispazo": "chispazo.webp",

    // ============================================================
    // ULTIS - COSTE 3
    // ============================================================
    "Cercenador Umbrío": "cercenador-umbrio.webp",
    "Beso Drenaje": "beso-drenaje.webp",
    "Poder Reserva": "poder-reserva.webp",
    "Campo Glacial": "campo-glacial.webp",
    "Danza Pelusa": "danza-pelusa.webp",
    "Sobresalto": "sobresalto.webp",
    "Torrente Furioso": "torrente-furioso.webp",
    "A Todo Lapras": "a-todo-lapras.webp",
    "Aguijón Letal": "aguijon-letal.webp",
    "Rayo": "rayo.webp",

    // ============================================================
    // ULTIS - COSTE 4 (🆕 NUEVAS)
    // ============================================================
    "Salto Sideral": "salto-sideral.webp",
    "Chapuzón del Dragón": "chapuzon-del-dragon.webp",
    "Chapuzón Aguamarina": "chapuzon-del-dragon.webp",
    "Portal Desatado": "portal-desatado.webp",
    "Remolón sin Parangón": "remolon-sin-parangon.webp",
    "Donaire Feérico": "donaire-feerico.webp",
    "Cólera Titánica": "colera-titanica.webp",

    // ============================================================
    // ULTIS - COSTE 5 (🆕 NUEVAS)
    // ============================================================
    "Viento Afín": "viento-afin.webp",
    "Espacio Raro": "espacio-raro.webp",
    "Motor Hadrónico": "motor-hadronico.webp",

    // ============================================================
    // VARIANTES NUMÉRICAS (iconos específicos por Pokémon)
    // ============================================================
    "Bola Voltio 2": "bola-voltio2.webp",
    "Voltiocambio 2": "volt-switch.png",
    "Bomba Lodo 2": "bomba-lodo2.webp",
    "Premonición 2": "premonicion2.webp",
    "Rayo Carga 2": "rayo-carga2.webp",
    "Hidroariete 2": "hidroariete2.webp",
    "Llamarada": "llamarada.webp",
    "Llamarada 2": "llamarada2.webp",
    "Hoja Afilada 2": "hoja-afilada2.webp",

    // ============================================================
    // MOVIMIENTOS SECUNDARIOS EEVEEVOLUCIONES
    // ============================================================
    "Agua Lodosa": "muddy-water.png",
    "Pin Misil": "pin-missile.png",
    "Llamarada Flareon": "fire-blast.png",
};

// ============================================================
// FUNCIÓN: obtener URL del icono
// ============================================================

function getIconoMovimiento(nombreMovimiento) {
    if (!nombreMovimiento) return null;

    // Limpiar el nombre
    const nombreLimpio = String(nombreMovimiento).trim();

    // Buscar match exacto
    if (MOVIMIENTO_ICONS[nombreLimpio]) {
        return CONFIG.ICON_BASE_URL + 'movimientos/' + MOVIMIENTO_ICONS[nombreLimpio];
    }

    // Buscar sin acentos
    const sinAcentos = nombreLimpio.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const key in MOVIMIENTO_ICONS) {
        const keySinAcentos = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (keySinAcentos === sinAcentos) {
            return CONFIG.ICON_BASE_URL + 'movimientos/' + MOVIMIENTO_ICONS[key];
        }
    }

    return null;
}

// ============================================================
// FUNCIÓN: HTML del icono
// ============================================================
// 🆕 FIX: si el PNG falla al cargar, el onerror reemplaza
//    el contenido del padre por ⚔️ para que nunca quede invisible.
// ============================================================

function getIconoMovimientoHtml(nombreMovimiento, size = 20, idExplicito = null) {
    let nombreParaBuscar = nombreMovimiento;
    if (idExplicito) {
        nombreParaBuscar = idExplicito;
    }

    const iconoUrl = getIconoMovimiento(nombreParaBuscar);

    if (iconoUrl) {
        return `<img src="${iconoUrl}" 
                     alt="${nombreMovimiento}" 
                     draggable="false"
                     style="width:${size}px;height:${size}px;object-fit:contain;border-radius:4px;flex-shrink:0;display:inline-block;vertical-align:middle;"
                     onerror="this.style.display='none'; if(this.parentElement){ this.parentElement.textContent='⚔️'; this.parentElement.style.fontSize='${Math.round(size * 0.7)}px'; }">`;
    }

    return `<span style="font-size:${size * 0.7}px;">⚔️</span>`;
}

// ============================================================
// EXPONER
// ============================================================

window.MOVIMIENTO_ICONS = MOVIMIENTO_ICONS;
window.getIconoMovimiento = getIconoMovimiento;
window.getIconoMovimientoHtml = getIconoMovimientoHtml;
