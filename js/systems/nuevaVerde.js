// ============================================================
// SISTEMA "SEMILLAS REVIVIR" - v5 (con debug logs)
// ============================================================
// - Los tramos son PRECIOS REPETIBLES, no hitos únicos.
// - Puedes canjear cualquier tramo tantas veces como quieras
//   mientras tengas semillas suficientes.
// - Las semillas NO se capan.
// - UI compacta.
//
// 🆕 v5: contadores SEPARADOS para jugador y enemigo (2P).
//        window.semillasNuevaVerde        → Jugador activo (o J1 en 1P)
//        window.semillasEnemigoNuevaVerde → Rival (solo en 2P)
//        + logs [debug] para diagnosticar
// ============================================================

window.semillasNuevaVerde = 0;
window.semillasEnemigoNuevaVerde = 0;

const TRAMOS_NUEVA_VERDE = [
    {
        semillas: 10,
        recompensas: [
            { tipo: 'pokemon', coste: 1, nivel: 1, cantidad: 1 }
        ],
        etiqueta: "1 Pokémon coste 1"
    },
    {
        semillas: 40,
        recompensas: [
            { tipo: 'pokemon', coste: 2, nivel: 1, cantidad: 1 }
        ],
        etiqueta: "1 Pokémon coste 2"
    },
    {
        semillas: 80,
        recompensas: [
            { tipo: 'pokemon', coste: 2, nivel: 2, cantidad: 1 }
        ],
        etiqueta: "1 Pokémon coste 2 · 2★"
    },
    {
        semillas: 120,
        recompensas: [
            { tipo: 'pokemon', coste: 3, nivel: 2, cantidad: 1 },
            { tipo: 'objeto', cantidad: 1 }
        ],
        etiqueta: "1 Pokémon coste 3 · 2★ + 1 objeto"
    },
    {
        semillas: 180,
        recompensas: [
            { tipo: 'pokemon', coste: 4, nivel: 2, cantidad: 2 },
            { tipo: 'objeto', cantidad: 1 }
        ],
        etiqueta: "2 Pokémon coste 4 · 2★ + 1 objeto"
    }
];

// ============================================================
// HELPERS
// ============================================================

function getRevivePointsDesdeTablero(lado = 'player') {
    try {
        if (typeof getSinergiasActivas !== 'function') {
            return 0;
        }

        let sinergias;
        if (lado === 'player') {
            sinergias = getSinergiasActivas();
        } else {
            sinergias = (typeof getSinergiasActivasEnemigo === 'function')
                ? getSinergiasActivasEnemigo()
                : getSinergiasActivas();
        }


        if (!sinergias || !sinergias.types || !sinergias.types["Planta"]) return 0;
        const bonus = sinergias.types["Planta"].bonus;
        return (bonus && bonus.revivePoints) ? bonus.revivePoints : 0;
    } catch (e) {
        console.error(`🌱 getRevivePointsDesdeTablero:`, e);
        return 0;
    }
}

// ============================================================
// ACUMULAR SEMILLAS
// ============================================================

function sumarSemillasPorCaido(unidadCaida, lado = 'player') {

    if (!unidadCaida || !unidadCaida.pokemon) return 0;

    const es2P = !!window.modoDosJugadores;

    // En 1P, el enemigo (IA) no acumula semillas.
    if (lado === 'enemy' && !es2P) {
        return 0;
    }

    const puntosBase = getRevivePointsDesdeTablero(lado);

    if (puntosBase <= 0) return 0;

    let puntosExtra = 0;
    if (unidadCaida.pokemon.tipos && unidadCaida.pokemon.tipos.includes("Planta")) {
        puntosExtra = 1;
    }

    const totalPuntos = puntosBase + puntosExtra;

    if (lado === 'enemy') {
        if (typeof window.semillasEnemigoNuevaVerde !== 'number' || isNaN(window.semillasEnemigoNuevaVerde)) {
            window.semillasEnemigoNuevaVerde = 0;
        }
        window.semillasEnemigoNuevaVerde += totalPuntos;

        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(
                `🌱 +${totalPuntos} Semillas Revivir (ENEMIGO) — Total: ${window.semillasEnemigoNuevaVerde}`,
                'enemy'
            );
        }
    } else {
        if (typeof window.semillasNuevaVerde !== 'number' || isNaN(window.semillasNuevaVerde)) {
            window.semillasNuevaVerde = 0;
        }
        window.semillasNuevaVerde += totalPuntos;

        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(
                `🌱 +${totalPuntos} Semillas Revivir (${puntosBase} base${puntosExtra ? ' +1 Planta' : ''}) — Total: ${window.semillasNuevaVerde}`,
                'info'
            );
        }
    }

    if (typeof refrescarPanelNuevaVerde === 'function') {
        setTimeout(refrescarPanelNuevaVerde, 50);
    }

    // 🌱 Refrescar también el panel de sinergias: la Semilla Milagro que se
    // muestra en la fila de Planta cambia de tramo al acumular semillas.
    if (typeof window.actualizarPanelSinergias === 'function') {
        setTimeout(function () { window.actualizarPanelSinergias(); }, 60);
    }

    return totalPuntos;
}

// ============================================================
// COMPROBAR ESPACIO
// ============================================================

function contarHuecosLibres() {
    if (typeof banquillo === 'undefined' || typeof tablero === 'undefined') return 0;
    let huecosBanco = banquillo.filter(u => u === null).length;
    let huecosTablero = 0;
    if (typeof maxUnidadesTablero === 'function') {
        huecosTablero = maxUnidadesTablero() - tablero.filter(u => u !== null).length;
    }
    return huecosBanco + huecosTablero;
}

function contarPokemonsEnRecompensas(tramo) {
    let count = 0;
    for (let r of tramo.recompensas) {
        if (r.tipo === 'pokemon') count += r.cantidad;
    }
    return count;
}

function contarObjetosEnRecompensas(tramo) {
    let count = 0;
    for (let r of tramo.recompensas) {
        if (r.tipo === 'objeto') count += r.cantidad;
    }
    return count;
}

// 🆕 FIX: los tramos de 120 y 180 incluyen un objeto. Antes solo se comprobaba
// el espacio de tablero/banquillo, así que con el baúl lleno se cobraban las
// semillas y el objeto se perdía (darObjetoAleatorio devolvía null).
function hayHuecosEnBaul(necesarios) {
    if (!necesarios || necesarios <= 0) return true;
    if (typeof baulObjetos === 'undefined' || !Array.isArray(baulObjetos)) return false;
    const maxBaul = (typeof CONFIG !== 'undefined' && typeof CONFIG.MAX_BAUL === 'number')
        ? CONFIG.MAX_BAUL
        : 9;
    return (baulObjetos.length + necesarios) <= maxBaul;
}

function hayEspacioParaRecompensas(tramo) {
    if (contarHuecosLibres() < contarPokemonsEnRecompensas(tramo)) return false;
    return hayHuecosEnBaul(contarObjetosEnRecompensas(tramo));
}

// ============================================================
// CANJEAR TRAMO
// ============================================================

function canjearTramoNuevaVerde(semillasTramo) {
    const tramo = TRAMOS_NUEVA_VERDE.find(t => t.semillas === semillasTramo);
    if (!tramo) {
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(`🌱 Tramo ${semillasTramo} no existe`, 'error');
        }
        return false;
    }

    if (window.semillasNuevaVerde < tramo.semillas) {
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(
                `🌱 No tienes suficientes Semillas Revivir (${window.semillasNuevaVerde}/${tramo.semillas})`,
                'error'
            );
        }
        return false;
    }

    if (!hayEspacioParaRecompensas(tramo)) {
        const necesarios = contarPokemonsEnRecompensas(tramo);
        const disponibles = contarHuecosLibres();
        const objetosNecesarios = contarObjetosEnRecompensas(tramo);
        if (typeof addConsoleMessage === 'function') {
            if (disponibles < necesarios) {
                addConsoleMessage(
                    `🌱 Necesitas ${necesarios} hueco(s) libre(s) pero tienes ${disponibles}`,
                    'error'
                );
            } else {
                addConsoleMessage(
                    `🌱 El baúl no tiene sitio para ${objetosNecesarios} objeto(s). Vacíalo antes de canjear.`,
                    'error'
                );
            }
        }
        return false;
    }

    window.semillasNuevaVerde -= tramo.semillas;

    let mensajesRecompensa = [];
    let recompensasPedidas = 0;
    let recompensasEntregadas = 0;

    for (let recompensa of tramo.recompensas) {
        if (recompensa.tipo === 'pokemon') {
            for (let i = 0; i < recompensa.cantidad; i++) {
                recompensasPedidas++;
                const pokemon = darPokemonAleatorio(recompensa.coste, recompensa.nivel);
                if (pokemon) {
                    recompensasEntregadas++;
                    mensajesRecompensa.push(`${pokemon.nombre} ${recompensa.nivel}★`);
                }
            }
        } else if (recompensa.tipo === 'objeto') {
            for (let i = 0; i < recompensa.cantidad; i++) {
                recompensasPedidas++;
                const objeto = darObjetoAleatorio();
                if (objeto) {
                    recompensasEntregadas++;
                    mensajesRecompensa.push(`📦 ${objeto}`);
                }
            }
        }
    }

    // 🆕 FIX: si no se pudo entregar NADA, se devuelven las semillas.
    // Antes se cobraban igualmente (p. ej. pool agotado o baúl lleno).
    if (recompensasEntregadas === 0 && recompensasPedidas > 0) {
        window.semillasNuevaVerde += tramo.semillas;
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(
                `🌱 No se pudo entregar ninguna recompensa. Se devuelven ${tramo.semillas} semillas.`,
                'error'
            );
        }
        if (typeof refrescarPanelNuevaVerde === 'function') refrescarPanelNuevaVerde();
        return false;
    }

    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(
            `🌱 ¡Canjeado tramo de ${tramo.semillas} Semillas Revivir! Recibidos: ${mensajesRecompensa.join(', ') || 'nada'} — Quedan: ${window.semillasNuevaVerde}`,
            'success'
        );
    }

    if (typeof playFusionSound === 'function') playFusionSound();
    if (typeof renderizar === 'function') renderizar();
    if (typeof refrescarPanelNuevaVerde === 'function') refrescarPanelNuevaVerde();
    if (typeof actualizarCartaSinergia === 'function') actualizarCartaSinergia();

    return true;
}

// ============================================================
// DAR POKÉMON ALEATORIO
// ============================================================

function darPokemonAleatorio(coste, nivel) {
    if (typeof POKEMONS === 'undefined') return null;
    if (typeof Unidad === 'undefined') return null;

    // 🆕 FIX: una unidad de nivel N consume 3^(N-1) copias del pool, igual que
    // si se hubiera fusionado. Antes una 2★ gastaba 1 sola copia, así que las
    // Semillas regalaban hasta 3 veces más unidades de las que permite el pool.
    const nivelFinal = Math.max(1, Math.min(3, Math.floor(Number(nivel) || 1)));
    const copiasNecesarias = Math.pow(3, nivelFinal - 1);
    const poolOk = (p) => (typeof getCopiasDisponibles === 'function')
        ? getCopiasDisponibles(p) >= copiasNecesarias
        : true;
    // 🦊 Exclusividad Eevee: no regalar Eevee si el equipo ya tiene una de
    // sus evoluciones (Jolteon, Vaporeon o Flareon).
    const grupoEeveeOk = (p) => (typeof puedeAnadirAlEquipoGrupoEevee !== 'function')
        ? true
        : puedeAnadirAlEquipoGrupoEevee(p.nombre, equipoJugadorCompleto());

    let candidatos = POKEMONS.filter(p =>
        p.coste === coste &&
        p.base !== false &&
        !p.esEspecial &&
        p.id !== 999 &&
        poolOk(p) &&
        grupoEeveeOk(p)
    );

    let costeActual = coste;
    while (candidatos.length === 0 && costeActual > 1) {
        costeActual--;
        candidatos = POKEMONS.filter(p =>
            p.coste === costeActual &&
            p.base !== false &&
            !p.esEspecial &&
            p.id !== 999 &&
            poolOk(p) &&
            grupoEeveeOk(p)
        );
    }

    if (candidatos.length === 0) {
        candidatos = POKEMONS.filter(p =>
            p.base !== false && !p.esEspecial && p.id !== 999 && poolOk(p) && grupoEeveeOk(p)
        );
    }
    if (candidatos.length === 0) return null;

    const elegido = candidatos[Math.floor(Math.random() * candidatos.length)];

    if (typeof consumirDelPool === 'function') {
        if (!consumirDelPool(elegido.id, copiasNecesarias)) return null;
    }

    let nuevaUnidad;
    try {
        nuevaUnidad = new Unidad(elegido, nivelFinal, elegido.id, elegido.coste);
    } catch (e) {
        console.error('🌱 Error creando unidad de Semillas Revivir:', e);
        if (typeof devolverAlPool === 'function') devolverAlPool(elegido.id, copiasNecesarias);
        return null;
    }

    let colocado = false;

    if (typeof banquillo !== 'undefined') {
        for (let i = 0; i < banquillo.length; i++) {
            if (banquillo[i] === null) {
                banquillo[i] = nuevaUnidad;
                colocado = true;
                break;
            }
        }
    }

    if (!colocado && typeof tablero !== 'undefined' && typeof maxUnidadesTablero === 'function') {
        const maxTab = maxUnidadesTablero();
        const ocupadas = tablero.filter(u => u !== null).length;
        if (ocupadas < maxTab) {
            for (let i = 0; i < tablero.length; i++) {
                if (tablero[i] === null) {
                    tablero[i] = nuevaUnidad;
                    colocado = true;
                    break;
                }
            }
        }
    }

    if (!colocado) {
        if (typeof devolverAlPool === 'function') devolverAlPool(elegido.id, copiasNecesarias);
        return null;
    }

    if (typeof verificarTodasLasFusiones === 'function') verificarTodasLasFusiones();
    if (typeof aplicarSinergias === 'function') aplicarSinergias();

    return elegido;
}

// ============================================================
// DAR OBJETO ALEATORIO
// ============================================================

function darObjetoAleatorio() {
    if (typeof OBJETOS === 'undefined') return null;
    if (typeof baulObjetos === 'undefined') return null;
    if (typeof CONFIG === 'undefined' || typeof CONFIG.MAX_BAUL === 'undefined') return null;

    if (baulObjetos.length >= CONFIG.MAX_BAUL) {
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage('🌱 Baúl lleno, no se pudo dar el objeto', 'error');
        }
        return null;
    }

    const todosObjetos = Object.keys(OBJETOS);
    if (todosObjetos.length === 0) return null;

    const elegido = todosObjetos[Math.floor(Math.random() * todosObjetos.length)];
    baulObjetos.push(elegido);

    if (typeof actualizarBadgeBaul === 'function') actualizarBadgeBaul();
    if (typeof actualizarObjetosVerticales === 'function') actualizarObjetosVerticales();

    return elegido;
}

// ============================================================
// RESET
// ============================================================

function resetNuevaVerde() {
    window.semillasNuevaVerde = 0;
    window.semillasEnemigoNuevaVerde = 0;
    console.log('🌱 resetNuevaVerde() ejecutado');
}

// ============================================================
// UI - PANEL HTML (compacto)
// ============================================================

// 🆕 Devuelve el tramo MÁS ALTO alcanzado con las semillas actuales.
//    Si `exigirEspacio` es true, solo cuenta tramos cuya recompensa quepa.
function tramoNuevaVerdeAlcanzado(semillas, exigirEspacio) {
    let mejor = null;
    for (let t of TRAMOS_NUEVA_VERDE) {
        if (semillas < t.semillas) continue;
        if (exigirEspacio && !hayEspacioParaRecompensas(t)) continue;
        mejor = t;
    }
    return mejor;
}

// 🆕 Un solo botón: canjea el tramo más alto que alcances y descuenta sus semillas.
function canjearMejorTramoNuevaVerde(lado) {
    const ladoFinal = lado || 'player';
    if (ladoFinal === 'enemy') return false;

    const semillas = window.semillasNuevaVerde || 0;
    const tramo = tramoNuevaVerdeAlcanzado(semillas, true);

    if (!tramo) {
        if (typeof addConsoleMessage === 'function') {
            const alto = tramoNuevaVerdeAlcanzado(semillas, false);
            addConsoleMessage(alto
                ? '🌱 No hay hueco en el tablero, banquillo o baúl para la recompensa'
                : `🌱 Necesitas al menos ${TRAMOS_NUEVA_VERDE[0].semillas} semillas (tienes ${semillas})`,
                'error');
        }
        return false;
    }

    return canjearTramoNuevaVerde(tramo.semillas);
}
window.canjearMejorTramoNuevaVerde = canjearMejorTramoNuevaVerde;
window.tramoNuevaVerdeAlcanzado = tramoNuevaVerdeAlcanzado;

function construirPanelNuevaVerdeHTML(lado = 'player') {
    // 🆕 Elegir el contador correcto según el lado
    const semillas = (lado === 'enemy')
        ? (window.semillasEnemigoNuevaVerde || 0)
        : (window.semillasNuevaVerde || 0);
    const esEnemigo = (lado === 'enemy');

    // Tramo más alto por semillas y el que realmente se puede canjear (con hueco)
    const tramoMax = tramoNuevaVerdeAlcanzado(semillas, false);
    const tramoOk = esEnemigo ? tramoMax : tramoNuevaVerdeAlcanzado(semillas, true);
    const siguiente = TRAMOS_NUEVA_VERDE.find(t => semillas < t.semillas);

    let tramosHtml = '';
    for (let tramo of TRAMOS_NUEVA_VERDE) {
        const alcanzado = semillas >= tramo.semillas;
        const esActual = !!(tramoMax && tramoMax.semillas === tramo.semillas);

        let clase = '';
        if (esActual) clase = 'nv-tramo-alcanzado nv-tramo-actual';
        else if (alcanzado) clase = 'nv-tramo-alcanzado';

        // Sin candado: solo se marca el tramo actual (⭐) y los ya superados (✅)
        const estado = esActual ? '⭐' : (alcanzado ? '✅' : '');

        tramosHtml += `
            <div class="nv-tramo ${clase}">
                <span class="nv-tramo-semillas">[${tramo.semillas}]</span>
                <span class="nv-tramo-texto">${tramo.etiqueta}</span>
                <span class="nv-tramo-estado">${estado}</span>
            </div>
        `;
    }

    const puede = !!tramoOk && !esEnemigo;
    let aviso = '';
    if (esEnemigo) aviso = 'Panel del rival (solo informativo)';
    else if (!tramoMax) aviso = siguiente ? `Te faltan ${siguiente.semillas - semillas} semillas` : '';
    else if (!tramoOk) aviso = 'Sin hueco para la recompensa';

    return `
        <div class="nv-panel">
            <div class="nv-header" title="Las semillas se acumulan sin límite. El botón canjea siempre el tramo más alto que alcances.">
                <div class="nv-titulo">
                    <span class="nv-icono">🌱</span>
                    <span class="nv-nombre">SEMILLAS REVIVIR</span>
                </div>
                <div class="nv-contador" title="Semillas acumuladas. 180 es el precio del tramo más caro: las semillas no tienen tope.">
                    <span class="nv-contador-base">${semillas}</span>
                    <span class="nv-contador-sep">/</span>
                    <span class="nv-contador-max">180</span>
                </div>
            </div>
            <div class="nv-descripcion">Se acumulan al caer tus Pokémon. Con un solo botón canjeas el tramo más alto que alcances.</div>
            <div class="nv-cuerpo">
                <div class="nv-tramos">
                    ${tramosHtml}
                </div>
                <div class="nv-accion">
                    <div class="nv-accion-tit">VAS A CONSEGUIR</div>
                    <div class="nv-accion-txt">${tramoOk ? tramoOk.etiqueta : '—'}</div>
                    <button type="button" class="nv-btn-obtener" ${puede ? '' : 'disabled'}
                            onclick="canjearMejorTramoNuevaVerde('${lado}')"
                            title="${puede ? 'Canjear el tramo alcanzado' : (aviso || 'Semillas insuficientes')}">
                        Obtener
                    </button>
                    ${aviso ? `<div class="nv-accion-aviso">${aviso}</div>` : ''}
                </div>
            </div>
            <div class="nv-nota">Al obtener se descuentan las semillas del tramo más alto alcanzado.</div>
        </div>
    `;
}

// ============================================================
// REFRESCAR PANEL
// ============================================================

function refrescarPanelNuevaVerde(lado = 'player') {
    const contenedor = document.getElementById('nuevaVerdeContainer');
    if (contenedor) {
        // 🆕 Leer el lado del contenedor o del data-attribute
        const ladoFinal = contenedor.dataset.lado || lado;
        contenedor.innerHTML = construirPanelNuevaVerdeHTML(ladoFinal);
    }

    // Panel auxiliar del panel de sinergias (Planta)
    const contSpl = document.getElementById('splNuevaVerde');
    if (contSpl && contSpl.style.display !== 'none' && contSpl.dataset.lado) {
        contSpl.innerHTML = construirPanelNuevaVerdeHTML(contSpl.dataset.lado);
    }
}

// ============================================================
// EXPONER GLOBALMENTE
// ============================================================

window.sumarSemillasPorCaido = sumarSemillasPorCaido;
window.canjearTramoNuevaVerde = canjearTramoNuevaVerde;
window.construirPanelNuevaVerdeHTML = construirPanelNuevaVerdeHTML;
window.refrescarPanelNuevaVerde = refrescarPanelNuevaVerde;
window.resetNuevaVerde = resetNuevaVerde;
window.TRAMOS_NUEVA_VERDE = TRAMOS_NUEVA_VERDE;
