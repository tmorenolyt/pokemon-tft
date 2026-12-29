// ============================================================
// PANEL DE DATOS DE COMBATE - MODAL CENTRADO
// v4.1 - FIX: Ignorar valores de daño absurdos (>100.000) para
//        que las barras del jugador se vean correctamente.
//        FIX: Mínimo visual del 2% para que las barras no
//        desaparezcan cuando la diferencia de daño es enorme.
// ============================================================
// - Lee stats EN VIVO (window.statsCombateEnVivo) durante el combate.
// - Fallback a stats FINALES (window.postCombateData) al terminar.
// - Auto-refresh cada 500ms mientras el panel está abierto.
// - Cierra tienda y carta si están abiertas al abrir panel.
// ============================================================

let panelDatosCombateAbierto = false;
let panelDatosCombateFiltro = 'damage';
let panelDatosIntervalId = null;
// Lado visible del panel: primero tus aliados, la flechita muestra al rival
let panelDatosLado = 'jugador';

// ============================================================
// ABRIR / CERRAR
// ============================================================

function abrirPanelDatosCombate() {
    window.CreativeMovLab?.ocultar(false);
    const panel = document.getElementById('panelDatosCombate');
    if (!panel) {
        console.error('❌ #panelDatosCombate no existe en el DOM');
        return;
    }

    // Cerrar tienda si está abierta
    try {
        if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta) {
            if (typeof cerrarTienda === 'function') {
                cerrarTienda();
            }
        }
    } catch (e) {}

    // Cerrar carta si está abierta
    try {
        if (typeof cartaAbierta !== 'undefined' && cartaAbierta) {
            if (typeof cerrarCarta === 'function') {
                cerrarCarta();
            }
        }
    } catch (e) {}

    // 🎒 Cerrar el baúl si estaba abierto (al pulsar DATOS DE COMBATE)
    try {
        if (document.body.classList.contains('mob-baul-open') ||
            document.body.classList.contains('baul-flotante-open')) {
            if (typeof window.cerrarBaulPanel === 'function') window.cerrarBaulPanel();
        }
    } catch (e) {}

    panelDatosCombateAbierto = true;
    window.panelDatosCombateAbierto = true;

    // Al abrir se muestran siempre tus aliados primero
    panelDatosLado = 'jugador';
    aplicarLadoPanelDatos();

    // 🆕 Modal centrado: click fuera cierra
    panel.onclick = function(e) {
        if (e.target === panel) {
            cerrarPanelDatosCombate();
        }
    };

    panel.style.display = 'flex';
    panel.style.animation = 'none';
    // Mientras se ven los datos de combate, el ranking se oculta
    document.body.classList.add('pd-abierto');
    void panel.offsetWidth;

    // El panel de sinergias (y el baúl) se quedan abiertos: la ventana de
    // datos de combate es un modal centrado y no debe cerrar el panel
    // lateral, que debe seguir visible mientras se consultan los datos.

    renderizarPanelDatosCombate();
    iniciarAutoRefreshPanelDatos();
    actualizarDockDatos();

    if (typeof playButtonSound === 'function') playButtonSound();
}

function cerrarPanelDatosCombate() {
    const panel = document.getElementById('panelDatosCombate');
    if (!panel) return;

    panelDatosCombateAbierto = false;
    window.panelDatosCombateAbierto = false;
    panel.style.display = 'none';
    panel.onclick = null;
    document.body.classList.remove('pd-abierto');

    detenerAutoRefreshPanelDatos();
    actualizarDockDatos();
}

function togglePanelDatosCombate() {
    if (panelDatosCombateAbierto) {
        cerrarPanelDatosCombate();
    } else {
        abrirPanelDatosCombate();
    }
}

// 🆕 Abrir el panel con un filtro concreto (daño / recibido / curación)
function abrirPanelDatosConFiltro(filtro) {
    const nuevoFiltro = filtro || 'damage';

    // Si ya está abierto con ese mismo filtro, el botón actúa como toggle
    if (panelDatosCombateAbierto && panelDatosCombateFiltro === nuevoFiltro) {
        cerrarPanelDatosCombate();
        return;
    }

    panelDatosCombateFiltro = nuevoFiltro;
    document.querySelectorAll('.panel-datos-filtro').forEach(function (b) {
        b.classList.toggle('activo', b.dataset.filtro === panelDatosCombateFiltro);
    });

    if (!panelDatosCombateAbierto) {
        abrirPanelDatosCombate();
    } else {
        renderizarPanelDatosCombate();
        actualizarDockDatos();
    }
}

// ============================================================
// LADO VISIBLE (TÚ / RIVAL) — la flechita del panel
// ============================================================

function aplicarLadoPanelDatos() {
    const ladoJ = document.getElementById('pdLadoJugador');
    const ladoE = document.getElementById('pdLadoEnemigo');
    const btn = document.getElementById('pdCambiarLado');
    const esJugador = panelDatosLado !== 'enemigo';

    if (ladoJ) ladoJ.style.display = esJugador ? '' : 'none';
    if (ladoE) ladoE.style.display = esJugador ? 'none' : '';

    if (btn) {
        // En tu equipo el botón lleva al rival (‹) y en el rival vuelve al tuyo (›)
        btn.textContent = esJugador ? '\u2039' : '\u203A';
        btn.title = esJugador ? 'Ver equipo rival' : 'Ver tu equipo';
        btn.setAttribute('aria-label', btn.title);
    }
}

function alternarLadoPanelDatos() {
    panelDatosLado = (panelDatosLado === 'enemigo') ? 'jugador' : 'enemigo';
    aplicarLadoPanelDatos();

    // Deslizamiento suave del contenido
    const cuerpo = document.querySelector('#panelDatosCombate .pd-cuerpo');
    if (cuerpo) {
        cuerpo.classList.remove('pd-slide-der', 'pd-slide-izq');
        void cuerpo.offsetWidth;
        cuerpo.classList.add(panelDatosLado === 'enemigo' ? 'pd-slide-der' : 'pd-slide-izq');
        cuerpo.scrollTop = 0;
    }

    if (typeof playButtonSound === 'function') playButtonSound();
}

// 🆕 Estado activo de los dos botones del dock derecho
function actualizarDockDatos() {
    const activo = panelDatosCombateAbierto;
    const f = panelDatosCombateFiltro;
    const bd = document.getElementById('btnPostCombate');
    const br = document.getElementById('btnDatosRecibido');
    if (bd) bd.classList.toggle('activo', activo && f === 'damage');
    if (br) br.classList.toggle('activo', activo && f === 'received');
}

// ============================================================
// AUTO-REFRESH
// ============================================================

function iniciarAutoRefreshPanelDatos() {
    if (panelDatosIntervalId) return;
    panelDatosIntervalId = setInterval(() => {
        if (panelDatosCombateAbierto) {
            renderizarPanelDatosCombate();
        } else {
            clearInterval(panelDatosIntervalId);
            panelDatosIntervalId = null;
        }
    }, 500);
}

function detenerAutoRefreshPanelDatos() {
    if (panelDatosIntervalId) {
        clearInterval(panelDatosIntervalId);
        panelDatosIntervalId = null;
    }
}

// ============================================================
// RENDERIZAR
// ============================================================

function renderizarPanelDatosCombate() {
    // Título del filtro (también cuando aún no hay datos de combate)
    const tituloEl = document.getElementById('panelDatosTituloFiltro');
    const titulos = {
        damage: 'Daño infligido',
        received: 'Daño recibido',
        heal: 'Curaciones'
    };
    if (tituloEl) tituloEl.textContent = titulos[panelDatosCombateFiltro] || '';

    let data = null;

    // Prioridad: stats en vivo durante el combate
    if (window.statsCombateEnVivo && window.statsCombateEnVivo.activo) {
        data = {
            statsJugadores: window.statsCombateEnVivo.jugadores || [],
            statsRivales: window.statsCombateEnVivo.rivales || []
        };
    }
    // Fallback: stats finales
    else if (window.postCombateData) {
        data = window.postCombateData;
    }

    if (!data) {
        const listaJ = document.getElementById('panelDatosListaJugador');
        const listaE = document.getElementById('panelDatosListaEnemigo');
        if (listaJ) listaJ.innerHTML = '<div class="pd-vacio">Sin datos todavía</div>';
        if (listaE) listaE.innerHTML = '<div class="pd-vacio">Sin datos todavía</div>';
        const totalJEl = document.getElementById('panelDatosTotalJugador');
        const totalEEl = document.getElementById('panelDatosTotalEnemigo');
        if (totalJEl) totalJEl.textContent = '0';
        if (totalEEl) totalEEl.textContent = '0';
        return;
    }

        // ===== Avatares + nombres =====
    // 🆕 FIX: si estamos en la SIGUIENTE ronda (ya hay postCombateData
    // pero el combate nuevo aún no ha empezado), mostramos el rival
    // ANTERIOR (el que acaba de pelear), no el nuevo.
    //
    // - Durante el combate: window.statsCombateEnVivo.activo === true
    //   → usar window.rivalActual (el rival en curso).
    // - Después del combate, antes del siguiente:
    //   → usar window.rivalAnterior (el rival que acaba de pelear).
    const enCombateActivo = !!(window.statsCombateEnVivo && window.statsCombateEnVivo.activo);
    const rivalActual = enCombateActivo
        ? window.rivalActual
        : (window.rivalAnterior || window.rivalActual);

    // 👥 En 2P se resuelven ambos lados (activo/inactivo) con nombre+avatar propios.
    let nombreMostrar = (typeof window.nombreJugador !== 'undefined' && window.nombreJugador)
        ? window.nombreJugador : "Entrenador";
    let avatarMostrar = (typeof window.avatarJugador !== 'undefined' && window.avatarJugador)
        ? window.avatarJugador : "rojo";
    let carpetaPlayer = 'jugador';
    if (window._onlineJugadorObservado) {
        nombreMostrar = window._onlineJugadorObservado.nombre || nombreMostrar;
        avatarMostrar = window._onlineJugadorObservado.avatar || avatarMostrar;
    }

        let nombreEnemigo = rivalActual ? rivalActual.nombre : "Rival";
    let avatarEnemigo = rivalActual ? rivalActual.avatar : null;
    let carpetaEnemigo = 'rivales';

    // 🆕 Si es un monstruo PvE, no tiene avatar de rivales.
    if (rivalActual && rivalActual.esMonstruo) {
        avatarEnemigo = null;
        nombreEnemigo = rivalActual.nombre + ' (PvE)';
    }

    // Online: identificar al rival real (humano o CPU), nunca al primer conectado.
    if (window._modoOnline && !(rivalActual && rivalActual.esMonstruo)) {
        const rivalOnline = window._rivalEspectado || window._onlineRivalObservado || window._rivalOnlineActual;
        if (rivalOnline) {
            nombreEnemigo = rivalOnline.nombre || nombreEnemigo;
            avatarEnemigo = rivalOnline.avatar || avatarEnemigo;
            carpetaEnemigo = rivalOnline.tipo === 'humano' ? 'jugador' : 'rivales';
        }
    }

    // 👥 2P: lados FIJOS — J1 siempre a la izquierda, J2 a la derecha
    // (independientemente de quién tenga el turno activo).
    let ladosFijos2P = false;
    if (window.modoDosJugadores && !window._modoOnline) {
        const nombreJ1 = (window.nombreJugador || 'Jugador 1');
        const avatarJ1 = (window.avatarJugador || 'rojo');
        const nombreJ2 = (window.nombreJugador2 || 'Jugador 2');
        const avatarJ2 = (window.avatarJugador2 || 'azul');

        nombreMostrar = nombreJ1;
        avatarMostrar = avatarJ1;
        carpetaPlayer = 'jugador';

        nombreEnemigo = nombreJ2;
        avatarEnemigo = avatarJ2;
        carpetaEnemigo = 'jugador';

        // Los datos vienen de un combate concreto: si en ese combate el lado
        // "jugador" era J2 (quien abrió la ronda), los intercambiamos para que
        // J1 quede SIEMPRE a la izquierda y J2 a la derecha.
        ladosFijos2P = (window._ultimoCombateJugadorEsJ2 === true);
    }

    const nombreJugadorEl = document.getElementById('panelDatosNombreJugador');
    if (nombreJugadorEl) nombreJugadorEl.textContent = nombreMostrar;

    const nombreEnemigoEl = document.getElementById('panelDatosNombreEnemigo');
    if (nombreEnemigoEl) nombreEnemigoEl.textContent = nombreEnemigo;

    const avatarJugadorEl = document.getElementById('panelDatosAvatarJugador');
    if (avatarJugadorEl) {
        const srcJugador = `assets/avatars/${carpetaPlayer}/${avatarMostrar}.webp`;
        if (!avatarJugadorEl.querySelector('img')) {
            avatarJugadorEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = srcJugador;
            img.alt = nombreMostrar;
            img.onerror = function () {
                this.style.display = 'none';
                avatarJugadorEl.textContent = '🧢';
            };
            avatarJugadorEl.appendChild(img);
        } else {
            const imgActual = avatarJugadorEl.querySelector('img');
            if (imgActual && !imgActual.src.includes(avatarMostrar)) {
                imgActual.src = srcJugador;
            }
        }
    }

    const avatarEnemigoEl = document.getElementById('panelDatosAvatarEnemigo');
    if (avatarEnemigoEl) {
        if (avatarEnemigo) {
            const srcEnemigo = `assets/avatars/${carpetaEnemigo}/${avatarEnemigo}.webp`;
            if (!avatarEnemigoEl.querySelector('img')) {
                avatarEnemigoEl.innerHTML = '';
                const img = document.createElement('img');
                img.src = srcEnemigo;
                img.alt = nombreEnemigo;
                img.onerror = function () {
                    this.style.display = 'none';
                    avatarEnemigoEl.textContent = '👤';
                };
                avatarEnemigoEl.appendChild(img);
            } else {
                const imgActual = avatarEnemigoEl.querySelector('img');
                if (imgActual && !imgActual.src.includes(avatarEnemigo)) {
                    imgActual.src = srcEnemigo;
                }
            }
        } else {
            avatarEnemigoEl.innerHTML = '';
            avatarEnemigoEl.textContent = '👤';
        }
    }

    // ===== Listas =====
    let statsJugadores = (data.statsJugadores || []).slice();
    let statsRivales = (data.statsRivales || []).slice();

    // 👥 2P con lados fijos: si J2 es el activo, espejamos los datos para que
    // coincidan con J1 (izquierda) / J2 (derecha).
    if (ladosFijos2P) {
        const tmp = statsJugadores;
        statsJugadores = statsRivales;
        statsRivales = tmp;
    }

    function ordenarPorFiltro(lista) {
        if (panelDatosCombateFiltro === 'damage') {
            lista.sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0));
        } else if (panelDatosCombateFiltro === 'received') {
            lista.sort((a, b) => (b.damageTaken || 0) - (a.damageTaken || 0));
        } else if (panelDatosCombateFiltro === 'heal') {
            lista.sort((a, b) => (b.healingDone || 0) - (a.healingDone || 0));
        }
        return lista;
    }

    ordenarPorFiltro(statsJugadores);
    ordenarPorFiltro(statsRivales);

    const todos = [...statsJugadores, ...statsRivales];
    let maxValor = 1;
    
    // 🆕 FIX v4.1: Ignorar valores absurdos (>100.000) para calcular el máximo
    for (let s of todos) {
        let v = 0;
        if (panelDatosCombateFiltro === 'damage') v = s.damageDealt || 0;
        else if (panelDatosCombateFiltro === 'received') v = s.damageTaken || 0;
        else if (panelDatosCombateFiltro === 'heal') v = s.healingDone || 0;
        
        if (v > maxValor && v < 100000) {
            maxValor = v;
        }
    }

    renderizarListaPanel(statsJugadores, 'panelDatosListaJugador', maxValor);
    renderizarListaPanel(statsRivales, 'panelDatosListaEnemigo', maxValor);

    function sumaTotal(lista) {
        let total = 0;
        for (let s of lista) {
            if (panelDatosCombateFiltro === 'damage') total += (s.damageDealt || 0);
            else if (panelDatosCombateFiltro === 'received') total += (s.damageTaken || 0);
            else if (panelDatosCombateFiltro === 'heal') total += (s.healingDone || 0);
        }
        return Math.round(total);
    }

    const totalJEl = document.getElementById('panelDatosTotalJugador');
    const totalEEl = document.getElementById('panelDatosTotalEnemigo');
    const fmt = function (n) { return Math.round(n).toLocaleString('es-ES'); };
    if (totalJEl) totalJEl.textContent = fmt(sumaTotal(statsJugadores));
    if (totalEEl) totalEEl.textContent = fmt(sumaTotal(statsRivales));
}

// ============================================================
// RENDERIZAR LISTA
// ============================================================

function renderizarListaPanel(lista, contenedorId, maxValor) {
    const cont = document.getElementById(contenedorId);
    if (!cont) return;

    if (lista.length === 0) {
        cont.innerHTML = '<div class="pd-vacio">Sin datos</div>';
        return;
    }

    let html = '';
    for (let s of lista) {
        let valor = 0;
        let claseBarra = 'damage';

        if (panelDatosCombateFiltro === 'damage') {
            valor = s.damageDealt || 0;
            if (s.tipoAtaque === 'especial') {
                claseBarra = 'damage-especial';
            } else {
                claseBarra = 'damage';
            }
        } else if (panelDatosCombateFiltro === 'received') {
            valor = s.damageTaken || 0;
            claseBarra = 'received';
        } else if (panelDatosCombateFiltro === 'heal') {
            valor = s.healingDone || 0;
            claseBarra = 'heal';
        }

        let porcentaje = maxValor > 0 ? Math.min(100, (valor / maxValor) * 100) : 0;
        
        // 🆕 FIX v4.1: Mínimo visual del 2% si el valor es mayor que 0
        // para que las barras no desaparezcan en comparaciones extremas.
        if (valor > 0 && porcentaje < 2) {
            porcentaje = 2;
        }
        
        // Si el valor es mayor a 100.000, lo limitamos visualmente al 100%
        // (aunque el número de texto seguirá mostrando el valor real)
        if (porcentaje > 100) porcentaje = 100;

        // ✨ Shiny: mismo sprite brillante que en el tablero (si existe)
        const spriteId = s.spriteId || s.id;
        const esShiny = s.esShiny === true
            && (typeof tieneSpriteShiny !== 'function' || tieneSpriteShiny(spriteId, s.nombre));
        const spriteUrl = typeof getSpriteUrl === 'function'
            ? getSpriteUrl(spriteId, s.nombre, esShiny)
            : '';

        const nivel = Math.max(1, Math.min(3, s.nivel || 1));
        const estrellas = '\u2605'.repeat(nivel);

        html += `
            <div class="pd-item${s.muerto ? ' muerto' : ''}${esShiny ? ' pd-shiny' : ''}">
                <div class="pd-sprite">
                    <img src="${spriteUrl}" alt="${s.nombre}" onerror="this.style.display='none'">
                    <span class="pd-stars">${estrellas}</span>
                </div>
                <div class="pd-info">
                    <span class="pd-valor">${Math.round(valor)}</span>
                    <div class="pd-bar">
                        <i class="pd-fill ${claseBarra}" style="width:${porcentaje}%;"></i>
                    </div>
                </div>
            </div>
        `;
    }

    cont.innerHTML = html;
}

// ============================================================
// FILTROS
// ============================================================

function conectarFiltrosPanelDatos() {
    document.querySelectorAll('.panel-datos-filtro').forEach(btn => {
        btn.addEventListener('click', function () {
            const filtro = this.dataset.filtro;
            if (!filtro) return;

            document.querySelectorAll('.panel-datos-filtro').forEach(b => b.classList.remove('activo'));
            this.classList.add('activo');

            panelDatosCombateFiltro = filtro;
            renderizarPanelDatosCombate();
            actualizarDockDatos();
        });
    });
}

// ============================================================
// INICIALIZAR
// ============================================================

function initPanelDatosCombate() {
    try {
        const btnCerrar = document.getElementById('btnCerrarPanelDatos');
        if (btnCerrar) {
            btnCerrar.addEventListener('click', cerrarPanelDatosCombate);
        }

        // Un clic fuera del panel lo cierra (y el ranking vuelve a verse).
        // Fase de captura: las casillas del tablero hacen stopPropagation().
        document.addEventListener('click', function (e) {
            if (!panelDatosCombateAbierto) return;
            const t = e.target;
            if (t && t.closest) {
                if (t.closest('#panelDatosCombate .panel-datos-contenido')) return;
                if (t.closest('#btnPostCombate, #btnDatosRecibido')) return;
            }
            cerrarPanelDatosCombate();
        }, true);

        // Flechita: alterna entre tu equipo y el del rival
        const btnLado = document.getElementById('pdCambiarLado');
        if (btnLado) {
            btnLado.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                alternarLadoPanelDatos();
            });
        }

        conectarFiltrosPanelDatos();

        // 🆕 Botón 🛡️ del dock derecho: daño recibido
        const btnRecibido = document.getElementById('btnDatosRecibido');
        if (btnRecibido) {
            btnRecibido.addEventListener('click', function (e) {
                e.preventDefault();
                abrirPanelDatosConFiltro('received');
            });
        }

        console.log('✅ panelDatosCombate.js inicializado correctamente');
    } catch (e) {
        console.error('❌ Error en initPanelDatosCombate:', e);
    }
}

// ============================================================
// 🔴 EXPONER GLOBALMENTE
// ============================================================

try {
    window.abrirPanelDatosCombate = abrirPanelDatosCombate;
    window.cerrarPanelDatosCombate = cerrarPanelDatosCombate;
    window.togglePanelDatosCombate = togglePanelDatosCombate;
    window.abrirPanelDatosConFiltro = abrirPanelDatosConFiltro;
    window.actualizarDockDatos = actualizarDockDatos;
    window.renderizarPanelDatosCombate = renderizarPanelDatosCombate;
    window.iniciarAutoRefreshPanelDatos = iniciarAutoRefreshPanelDatos;
    window.detenerAutoRefreshPanelDatos = detenerAutoRefreshPanelDatos;
    window.initPanelDatosCombate = initPanelDatosCombate;
    window.alternarLadoPanelDatos = alternarLadoPanelDatos;
    window.aplicarLadoPanelDatos = aplicarLadoPanelDatos;

    // Usar getters/setters para que panelDatosCombateAbierto esté sincronizado
    Object.defineProperty(window, 'panelDatosCombateAbierto', {
        get: function() { return panelDatosCombateAbierto; },
        set: function(v) { panelDatosCombateAbierto = v; },
        configurable: true
    });

    console.log('✅ panelDatosCombate.js: funciones expuestas globalmente');
} catch (e) {
    console.error('❌ Error al exponer funciones globalmente:', e);
}

// ============================================================
// INICIALIZACIÓN
// ============================================================

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(initPanelDatosCombate, 0);
} else {
    document.addEventListener('DOMContentLoaded', initPanelDatosCombate);
}