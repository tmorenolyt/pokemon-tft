// ============================================================
// MODO CREATIVO - FASES A + B + C + D + LAYOUT MEJORADO
// + SELECTOR DE LADO PARA OBJETOS (JUGADOR / ENEMIGO)
// ============================================================

let panelCreativoAbierto = false;
let filtroCreative = {
    pokemonJugador: { texto: '', tipo: 'todos', coste: 'todos' },
    pokemonEnemigo: { texto: '', tipo: 'todos', coste: 'todos' },
    objetos: { texto: '', tipo: 'todos' }
};

// ⬅️ NUEVO: lado activo para objetos ('jugador' o 'enemigo')
let ladoObjetosActivo = 'jugador';

// 🆕 Estado de la configuración del Pokémon seleccionado en el catálogo
let creativeConfig = {
    seleccion: null,          // { nombre, destino: 'jugador' | 'enemigo' }
    estrellas: 1,             // 1..3
    movimiento: 'principal',  // 'principal' | 'secundario'
    objetos: ['', '', ''],    // 2 objetos normales + Disco Definitivo
    destino: 'tablero'        // 'tablero' | 'banquillo'
};
window._terrenoForzadoCreativo = window._terrenoForzadoCreativo || null;
if (!Number.isFinite(Number(window._velocidadCombateCreativo))) window._velocidadCombateCreativo = 1;

// 🎒 Banco enemigo visible en el laboratorio (se puede ocultar)
const CREATIVE_BANCO_ENEMIGO_KEY = 'pktft_creativo_banco_enemigo';
let bancoEnemigoCreativoVisible = (function () {
    try { return localStorage.getItem(CREATIVE_BANCO_ENEMIGO_KEY) !== '0'; } catch (e) { return true; }
})();

function _creativeAplicarBancoEnemigo() {
    const ocultar = (window.modoCreativo === true) && !bancoEnemigoCreativoVisible;
    document.body.classList.toggle('creativo-sin-banco-enemigo', ocultar);
    const btn = document.getElementById('creativeBtnBancoEnemigo');
    if (btn) {
        btn.classList.toggle('activo', bancoEnemigoCreativoVisible);
        btn.setAttribute('aria-checked', bancoEnemigoCreativoVisible ? 'true' : 'false');
        const txt = btn.querySelector('.cr2-toggle-txt');
        if (txt) txt.textContent = bancoEnemigoCreativoVisible ? 'ON' : 'OFF';
        else btn.textContent = bancoEnemigoCreativoVisible ? '🎒 Banco enemigo: ON' : '🚫 Banco enemigo: OFF';
    }
}

window.creativeToggleBancoEnemigo = function () {
    bancoEnemigoCreativoVisible = !bancoEnemigoCreativoVisible;
    try { localStorage.setItem(CREATIVE_BANCO_ENEMIGO_KEY, bancoEnemigoCreativoVisible ? '1' : '0'); } catch (e) { }
    _creativeAplicarBancoEnemigo();
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(bancoEnemigoCreativoVisible ? '🎒 Banco enemigo visible' : '🚫 Banco enemigo oculto', 'info');
    }
};

// ============================================================
// ABRIR / CERRAR PANEL
// ============================================================

function abrirPanelCreativo() {
    if (!window.modoCreativo) {
        addConsoleMessage('❌ El modo creativo no está activado', 'error');
        return;
    }
    
    let panel = document.getElementById('creativePanel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'creativePanel';
        panel.className = 'creative-panel';
        panel.innerHTML = construirHtmlPanel();
        document.body.appendChild(panel);
        conectarEventosPanel();
    }
    
    panel.style.display = 'flex';
    panelCreativoAbierto = true;
    _creativeAplicarBancoEnemigo();
    sincronizarAjustesCreativos();
    renderizarContenidoPanel();
    renderizarConfigPokemon();
    actualizarTerrenoUIPanel();
}

function cerrarPanelCreativo() {
    const panel = document.getElementById('creativePanel');
    if (panel) panel.style.display = 'none';
    panelCreativoAbierto = false;
}

function togglePanelCreativo() {
    if (panelCreativoAbierto) {
        cerrarPanelCreativo();
    } else {
        abrirPanelCreativo();
    }
}

// ============================================================
// HTML DEL PANEL
// ============================================================

function construirHtmlPanel() {
    return `
        <div class="creative-modal cr2-modal">
            <header class="creative-header cr2-header">
                <div class="cr2-header-left">
                    <div class="cr2-title-block">
                        <div class="creative-titulo cr2-titulo">⚔️ Modo Creativo – Laboratorio</div>
                        <div class="cr2-subtitulo">Prueba, configura y equilibra tus partidas</div>
                    </div>
                </div>
                <div class="cr2-header-actions">
                    <button type="button" class="creative-btn cr2-top-btn cr2-only-compact" id="creativeBtnConfigIzq" title="Configuración del combate">⚙️</button>
                    <button type="button" class="creative-btn cr2-top-btn" id="creativeBtnComposiciones">📁 Composiciones</button>
                    <button type="button" class="creative-btn cr2-top-btn" id="creativeBtnGuardar">💾 Guardar</button>
                    <button type="button" class="creative-btn cr2-top-btn" id="creativeBtnCargar">📤 Cargar</button>
                    <button type="button" class="creative-btn cr2-top-btn cr2-help-btn" id="creativeBtnAyuda" title="Ayuda" aria-label="Ayuda del laboratorio">?</button>
                </div>
                <button type="button" class="creative-cerrar cr2-close" id="creativeBtnCerrar" title="Cerrar laboratorio (F1)" aria-label="Cerrar laboratorio">✕</button>
            </header>

            <div class="cr2-body">
                <!-- ===== COLUMNA IZQUIERDA: CONFIGURACIÓN DEL COMBATE ===== -->
                <aside class="cr2-left" id="creativeLeft">
                    <div class="cr2-panel-title"><span class="cr2-panel-ico">⚙️</span> Configuración del combate</div>

                    <label class="cr2-label" for="creativeSelectRondaPve">Modo de ronda</label>
                    <select id="creativeSelectRondaPve" class="creative-select cr2-select">
                        <option value="">👾 PvE: Ninguna (rival normal)</option>
                        ${htmlOpcionesRondasPve()}
                    </select>

                    <label class="cr2-label" for="creativeSelectRival">Rival</label>
                    <select id="creativeSelectRival" class="creative-select cr2-select">
                        <option value="">🤖 Rival aleatorio (por defecto)</option>
                    </select>

                    <div class="cr2-switch-row">
                        <span>💀 Banco enemigo</span>
                        <button type="button" class="cr2-toggle activo" id="creativeBtnBancoEnemigo" role="switch" aria-checked="true" title="Mostrar / ocultar banco enemigo">
                            <span class="cr2-toggle-txt">ON</span>
                            <span class="cr2-toggle-knob"></span>
                        </button>
                    </div>

                    <div class="cr2-divider"></div>

                    <label class="cr2-label">🗺️ Terreno</label>
                    <button type="button" class="cr2-terreno-btn" id="creativeTerrenoBtn" title="Elegir el terreno del combate">
                        <span class="cr2-terreno-thumb" id="creativeTerrenoThumb"></span>
                        <span class="cr2-terreno-txt">
                            <span class="cr2-terreno-name" id="creativeTerrenoName">Creativo</span>
                            <span class="cr2-terreno-sub">Cambiar escenario</span>
                        </span>
                    </button>

                    <div class="cr2-divider"></div>

                    <div class="cr2-panel-title cr2-panel-title-sub"><span class="cr2-panel-ico">🧪</span> Ajustes de prueba</div>
                    <div class="cr2-setting-row">
                        <span>📊 Nivel</span>
                        <select id="creativeSelectNivel" class="creative-select cr2-select-sm"></select>
                    </div>
                    <div class="cr2-setting-row">
                        <span>💰 Oro</span>
                        <select id="creativeSelectOro" class="creative-select cr2-select-sm"></select>
                    </div>
                    <div class="cr2-setting-row">
                        <span>❤️ Vida</span>
                        <select id="creativeSelectVida" class="creative-select cr2-select-sm"></select>
                    </div>
                    <div class="cr2-label">⚡ Velocidad de combate</div>
                    <div class="cr2-speed-row" id="creativeSpeedRow">
                        <button type="button" class="cr2-speed-btn active" data-vel="1">▶ x1</button>
                        <button type="button" class="cr2-speed-btn" data-vel="2">▶ x2</button>
                        <button type="button" class="cr2-speed-btn" data-vel="4">▶ x4</button>
                    </div>

                    <div class="cr2-divider"></div>

                    <div class="cr2-panel-title cr2-panel-title-sub"><span class="cr2-panel-ico">⚡</span> Acciones rápidas</div>
                    <div class="cr2-quick-grid">
                        <button class="creative-btn cr2-quick-btn" id="creativeBtn3Estrellas">⭐ Poner 3★</button>
                        <button class="creative-btn cr2-quick-btn" id="creativeBtnLimpiar">🧹 Limpiar todo</button>
                        <button class="creative-btn cr2-quick-btn" id="creativeBtnOro">💰 +100 oro</button>
                        <button class="creative-btn cr2-quick-btn" id="creativeBtnNivelMax">⬆️ Nivel máximo</button>
                        <button class="creative-btn cr2-quick-btn" id="creativeBtnRonda">🎲 Ronda +1</button>
                        <button class="creative-btn cr2-quick-btn" id="creativeBtnResetQuick">🗑️ Reset completo</button>
                    </div>
                </aside>

                <!-- ===== COLUMNA CENTRAL: CATÁLOGO ===== -->
                <section class="cr2-center">
                    <div class="creative-tabs cr2-tabs">
                        <button class="creative-tab active" data-tab="pokemon">🐾 Mi Pokémon</button>
                        <button class="creative-tab" data-tab="enemigo">⚔️ Enemigo</button>
                        <button class="creative-tab" data-tab="objetos">📦 Objetos</button>
                    </div>
                    <div class="creative-contenido" id="creativeContenido">
                        <!-- El contenido se rellena por JS -->
                    </div>
                </section>

                <!-- ===== COLUMNA DERECHA: CONFIGURACIÓN DEL POKÉMON ===== -->
                <aside class="cr2-right" id="creativeConfigPanel">
                    <button type="button" class="cr2-drawer-close" id="creativeBtnCerrarConfig" title="Cerrar">✕</button>
                    <div class="cr2-panel-title"><span class="cr2-panel-ico">🎯</span> Configuración del Pokémon</div>

                    <div class="cr2-preview" id="creativeConfigPreview">
                        <span class="cr2-preview-empty">◓</span>
                    </div>
                    <div class="cr2-config-nombre" id="creativeConfigNombre">Selecciona un Pokémon</div>
                    <div class="cr2-config-tipos" id="creativeConfigTipos"></div>

                    <div class="cr2-label">⭐ Estrellas</div>
                    <div class="cr2-star-row" id="creativeConfigEstrellas">
                        <button type="button" data-estrellas="1" class="active">★ 1</button>
                        <button type="button" data-estrellas="2">★★ 2</button>
                        <button type="button" data-estrellas="3">★★★ 3</button>
                    </div>

                    <label class="cr2-label" for="creativeConfigMovimiento">⚔️ Movimiento</label>
                    <select id="creativeConfigMovimiento" class="creative-select cr2-select" disabled>
                        <option value="principal">Principal</option>
                    </select>

                    <div class="cr2-label">🎁 Objetos (máx. 3)</div>
                    <div class="cr2-objetos-slots" id="creativeConfigObjetos">
                        <select class="creative-select cr2-select-sm" id="creativeObjSlot0" data-obj-slot="0" title="Objeto 1"></select>
                        <select class="creative-select cr2-select-sm" id="creativeObjSlot1" data-obj-slot="1" title="Objeto 2"></select>
                        <select class="creative-select cr2-select-sm" id="creativeObjSlot2" data-obj-slot="2" title="Disco Definitivo"></select>
                    </div>

                    <div class="cr2-label">🎯 Destino</div>
                    <div class="cr2-destino-row" id="creativeConfigDestino">
                        <button type="button" data-destino="tablero" class="active">▦ Tablero</button>
                        <button type="button" data-destino="banquillo">🛋 Banquillo</button>
                    </div>

                    <button type="button" class="cr2-add-btn" id="creativeConfigAdd" disabled>Añadir</button>
                </aside>
            </div>

            <!-- ===== PIE: COMBATE ===== -->
            <footer class="creative-footer cr2-footer">
                <button type="button" class="creative-btn-combatir cr2-combatir" id="creativeBtnCombatir">⚔️ Combatir</button>
                <button type="button" class="creative-btn cr2-footer-btn" id="creativeBtnMovLab">⚗ Probar movimientos</button>
                <button type="button" class="creative-btn cr2-footer-btn" id="creativeBtnRepetir">🔄 Repetir combate</button>
                <button type="button" class="creative-btn cr2-footer-btn" id="creativeBtnStats">📊 Ver estadísticas</button>
            </footer>

            <!-- ===== OVERLAYS (TERRENO / COMPOSICIONES / AYUDA) ===== -->
            <div class="cr2-overlay" id="creativeTerrenoOverlay" hidden>
                <div class="cr2-overlay-card">
                    <div class="cr2-overlay-head">
                        <span>🗺️ Seleccionar terreno</span>
                        <button type="button" class="cr2-overlay-close" data-cerrar-overlay="1" title="Cerrar">✕</button>
                    </div>
                    <div class="cr2-terreno-grid" id="creativeTerrenoGrid"></div>
                </div>
            </div>

            <div class="cr2-overlay" id="creativeComposicionesOverlay" hidden>
                <div class="cr2-overlay-card cr2-comp-card">
                    <div class="cr2-overlay-head">
                        <span>📁 Composiciones guardadas</span>
                        <button type="button" class="cr2-overlay-close" data-cerrar-overlay="1" title="Cerrar">✕</button>
                    </div>
                    <div class="cr2-comp-lista" id="creativeComposicionesLista"></div>
                </div>
            </div>

            <div class="cr2-overlay" id="creativeAyudaOverlay" hidden>
                <div class="cr2-overlay-card cr2-help-card">
                    <div class="cr2-overlay-head">
                        <span>❓ Ayuda del laboratorio</span>
                        <button type="button" class="cr2-overlay-close" data-cerrar-overlay="1" title="Cerrar">✕</button>
                    </div>
                    <div class="cr2-help-body">
                        <p><strong>1.</strong> Elige una pestaña (<em>Mi Pokémon</em>, <em>Enemigo</em> u <em>Objetos</em>) y filtra por nombre, sinergia o coste.</p>
                        <p><strong>2.</strong> Haz clic en una carta para seleccionarla. En la columna derecha configura sus <strong>estrellas</strong> (1–3), su <strong>movimiento</strong>, sus <strong>objetos</strong> y el <strong>destino</strong>; pulsa <strong>Añadir</strong>. Doble clic la añade directamente.</p>
                        <p><strong>3.</strong> En <em>Objetos</em> eliges el lado (jugador o enemigo) y lo envías a su baúl.</p>
                        <p><strong>4.</strong> Reúne 3 copias de la misma familia y nivel para evolucionar (como en partida normal). Las evoluciones no aparecen en el catálogo: se consiguen fusionando.</p>
                        <p><strong>5.</strong> En la columna izquierda eliges el <strong>terreno</strong>, el rival, la ronda PvE, los ajustes de prueba y la velocidad del combate sandbox.</p>
                        <p><strong>6.</strong> <em>Guardar</em> almacena tus equipos y el terreno elegido; <em>Composiciones</em> / <em>Cargar</em> permiten recuperarlos.</p>
                        <p>Pulsa <strong>F1</strong> o la X de la esquina superior derecha para cerrar el laboratorio y volver al tablero.</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ============================================================
// 🆕 OPCIONES DEL SELECTOR DE RONDAS PvE (monstruos)
// ============================================================

function htmlOpcionesRondasPve() {
    const cfg = (typeof MONSTRUOS_PVE !== 'undefined') ? MONSTRUOS_PVE : (window.MONSTRUOS_PVE || {});
    const claves = Object.keys(cfg).map(n => parseInt(n, 10)).filter(n => !isNaN(n)).sort((a, b) => a - b);
    return claves.map(n => `<option value="${n}">👾 Ronda ${n} · ${cfg[n] && cfg[n].nombre ? cfg[n].nombre : 'Monstruo PvE'}</option>`).join('');
}

// ============================================================
// CONECTAR EVENTOS DEL PANEL
// ============================================================

function conectarEventosPanel() {
    document.getElementById('creativeBtnCerrar')?.addEventListener('click', cerrarPanelCreativo);
    document.getElementById('creativeBtnMovLab')?.addEventListener('click', () => { cerrarPanelCreativo(); window.CreativeMovLab?.abrir(); });
    document.getElementById('creativeBtn3Estrellas')?.addEventListener('click', accionPoner3Estrellas);
    document.getElementById('creativeBtnLimpiar')?.addEventListener('click', accionLimpiarTodo);
    document.getElementById('creativeBtnOro')?.addEventListener('click', accionDarOro);
    document.getElementById('creativeBtnNivelMax')?.addEventListener('click', accionNivelMaximo);
    document.getElementById('creativeBtnRonda')?.addEventListener('click', accionAvanzarRonda);
    document.getElementById('creativeBtnBancoEnemigo')?.addEventListener('click', window.creativeToggleBancoEnemigo);
    document.getElementById('creativeBtnCombatir')?.addEventListener('click', accionCombatir);

    document.querySelectorAll('.creative-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.creative-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            // Si se cambia de lado (jugador/enemigo) se limpia la selección
            // para no añadir un Pokémon del lado equivocado.
            const lado = (this.dataset.tab === 'enemigo') ? 'enemigo' : (this.dataset.tab === 'pokemon' ? 'jugador' : null);
            if (lado && creativeConfig.seleccion && creativeConfig.seleccion.destino !== lado) {
                creativeConfig.seleccion = null;
                creativeConfig.estrellas = 1;
                creativeConfig.movimiento = 'principal';
                creativeConfig.objetos = ['', '', ''];
            }
            renderizarContenidoPanel();
        });
    });

    // 🆕 RELLENAR Y CONECTAR SELECTOR DE RIVALES
    const selectRival = document.getElementById('creativeSelectRival');
    if (selectRival && typeof window.RIVALES_INFO !== 'undefined') {
        window.RIVALES_INFO.forEach(rival => {
            const opt = document.createElement('option');
            opt.value = rival.nombre;
            opt.textContent = `🎭 ${rival.nombre} (${rival.estrategia.descripcion})`;
            selectRival.appendChild(opt);
        });

        if (window._rivalForzado) {
            selectRival.value = window._rivalForzado;
        }

        selectRival.addEventListener('change', function() {
            const nombreRival = this.value;
            // El rival elegido manda sobre el terreno manual del selector
            window._terrenoForzadoCreativo = null;
            actualizarTerrenoUIPanel();
            // Si había un monstruo PvE en vista previa, se retira antes de cambiar de rival
            if (window._creativoPveActivo === true) { try { creativeLimpiarPve(true); } catch (ePrevPve) { } }
            if (!nombreRival) {
                window._rivalForzado = null;
                // Volver al terreno creativo al quitar el rival seleccionado
                if (typeof cambiarTerrenoPorRival === 'function') cambiarTerrenoPorRival(window.rivalActual);
                if (typeof addConsoleMessage === 'function') addConsoleMessage(`🎲 Rival aleatorio para el próximo combate`, 'info');
                return;
            }

                        const rivalData = window.RIVALES_INFO.find(r => r.nombre === nombreRival);
            if (rivalData) {
                window._rivalForzado = nombreRival;
                window.rivalActual = rivalData;
                
                // 1. ACTUALIZAR INTERFAZ (Nombre y Avatar)
                const enemyNameEl = document.getElementById("enemyName");
                const enemyAvatarEl = document.getElementById("enemyAvatar");
                
                if (enemyNameEl) enemyNameEl.textContent = rivalData.nombre;
                if (enemyAvatarEl) {
                    enemyAvatarEl.innerHTML = '';
                    const img = document.createElement('img');
                    img.src = `assets/avatars/rivales/${rivalData.avatar}.webp`;
                    img.alt = rivalData.nombre;
                    img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
                    enemyAvatarEl.appendChild(img);
                }
                if (typeof actualizarSpriteRival === 'function') actualizarSpriteRival();

                // 2. REINICIAR EQUIPO ENEMIGO
                if (typeof enemyBoard !== 'undefined' && typeof enemyBanquillo !== 'undefined') {
                    for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
                    for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;
                }

                // 3. APLICAR ESTRATEGIA Y TERRENO
                if (typeof enemyElegirEstrategia === 'function') enemyElegirEstrategia();
                if (typeof cambiarTerrenoPorRival === 'function') cambiarTerrenoPorRival(rivalData);

                // 4. GENERAR POKÉMON INICIAL PARA EL NUEVO RIVAL
                if (typeof elegirPokemonInicialEnemigo === 'function' && typeof Unidad !== 'undefined') {
                    let pokemonEnemigo = elegirPokemonInicialEnemigo();
                    if (pokemonEnemigo && typeof consumirDelPool === 'function') {
                        if (consumirDelPool(pokemonEnemigo.id)) {
                            const rolEnemigo = typeof rolColocacionDesdePokemonData === 'function' 
                                ? rolColocacionDesdePokemonData(pokemonEnemigo) 
                                : 'melee';
                            
                            const mejorPos = typeof obtenerIndiceColocacionInicial === 'function' 
                                ? obtenerIndiceColocacionInicial('enemy', rolEnemigo, 0) 
                                : 0;

                            const nuevaUnidad = new Unidad(pokemonEnemigo, 1, pokemonEnemigo.id, pokemonEnemigo.coste);
                            nuevaUnidad.equipo = 'enemy';
                            enemyBoard[mejorPos] = nuevaUnidad;
                            
                            // Quitar de la tienda enemiga si por lo que sea estaba ahí
                            if (typeof enemyTienda !== 'undefined') {
                                let idxTienda = enemyTienda.findIndex(p => p && p.id === pokemonEnemigo.id);
                                if (idxTienda !== -1) enemyTienda.splice(idxTienda, 1);
                            }

                            if (typeof addConsoleMessage === 'function') {
                                addConsoleMessage(`🎁 ${rivalData.nombre} empieza con ${pokemonEnemigo.nombre}`, 'enemy');
                            }
                        }
                    }
                }
                
                // 5. REFRESCAR EL TABLERO VISUALMENTE
                if (typeof renderizar === 'function') renderizar();

                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`🎭 Rival seleccionado: ${nombreRival} (${rivalData.estrategia.descripcion})`, 'enemy');
                }
            }
        });
    }

    // 🆕 SELECTOR DE RONDA PvE: invoca el monstruo de la ronda elegida
    const selectRondaPve = document.getElementById('creativeSelectRondaPve');
    if (selectRondaPve) {
        selectRondaPve.addEventListener('change', function() {
            const valor = this.value;
            if (!valor) {
                creativeLimpiarPve();
                return;
            }
            creativeInvocarPve(parseInt(valor, 10));
        });
    }

    // 🆕 Eventos del nuevo laboratorio (terreno, configuración, overlays...)
    _conectarEventosPanelNuevo();
}

// ============================================================
// RENDERIZAR CONTENIDO SEGÚN LA PESTAÑA ACTIVA
// ============================================================

function renderizarContenidoPanel() {
    const contenedor = document.getElementById('creativeContenido');
    if (!contenedor) return;
    
    const tabActiva = document.querySelector('.creative-tab.active')?.dataset.tab || 'pokemon';
    
    if (tabActiva === 'pokemon') {
        contenedor.innerHTML = construirCatalogoPokemon('jugador');
        conectarEventosCatalogo('jugador');
    } else if (tabActiva === 'enemigo') {
        contenedor.innerHTML = construirCatalogoPokemon('enemigo');
        conectarEventosCatalogo('enemigo');
    } else if (tabActiva === 'objetos') {
        contenedor.innerHTML = construirCatalogoObjetos();
        conectarEventosCatalogoObjetos();
    }

    // Mantener sincronizada la columna de configuración y la selección
    renderizarSeleccionCatalogo();
    renderizarConfigPokemon();
}

// ============================================================
// CATÁLOGO DE POKÉMON (jugador o enemigo)
// ============================================================

function construirCatalogoPokemon(destino) {
    const filtro = filtroCreative[destino === 'jugador' ? 'pokemonJugador' : 'pokemonEnemigo'];
    
    const todos = (typeof TODOS_POKEMONS !== 'undefined' && TODOS_POKEMONS.length > 0)
        ? TODOS_POKEMONS
        : (typeof POKEMONS !== 'undefined' ? POKEMONS : []);
    
    let lista = todos.filter(p => {
        // 🧪 En modo creativo solo se ofrecen formas base: las evoluciones se
        // consiguen reuniendo 3 copias (como en una partida normal).
        if (window.modoCreativo === true && p.base === false) return false;
        if (filtro.texto && !p.nombre.toLowerCase().includes(filtro.texto.toLowerCase())) return false;
        if (filtro.coste !== 'todos' && p.coste !== parseInt(filtro.coste)) return false;
        if (filtro.tipo !== 'todos') {
            const coincideTipo = p.tipos && p.tipos.some(t => t === filtro.tipo);
            const coincideClase = p.clase === filtro.tipo;
            if (!coincideTipo && !coincideClase) return false;
        }
        return true;
    });
    
    lista.sort((a, b) => {
        if ((a.coste || 0) !== (b.coste || 0)) return (a.coste || 0) - (b.coste || 0);
        return a.nombre.localeCompare(b.nombre);
    });
    
    const listaActual = destino === 'jugador' ? tablero : enemyBoard;
    const banquilloActual = destino === 'jugador' ? banquillo : enemyBanquillo;
    const maxUnidades = destino === 'jugador' 
        ? (typeof maxUnidadesTablero === 'function' ? maxUnidadesTablero() : 6)
        : (typeof maxEnemyUnits === 'function' ? maxEnemyUnits() : 6);
    
    // 🆕 Sinergias ordenadas alfabéticamente (ignorando tildes)
    const TIPOS_ORDENADOS = ['Fuego','Agua','Planta','Eléctrico','Psíquico','Siniestro','Hada','Fantasma','Lucha','Veneno','Hielo','Dragón','Roca','Normal','Volador','Acero','Eevee']
        .slice()
        .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
    
    const CLASES_ORDENADAS = ['Equilibrado','Ofensivo','At. Especial','Movimiento','Ágil','Defensor','Auxiliar']
        .slice()
        .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
    
    let html = `
        <div class="creative-catalogo-header">
            <input type="text" class="creative-input" id="creativeBuscar-${destino}" 
                   placeholder="🔍 Buscar Pokémon..." 
                   value="${filtro.texto}">
            <select class="creative-select" id="creativeTipo-${destino}">
                <option value="todos">⚔️ Todas las sinergias</option>
                <optgroup label="Tipos">
                    ${TIPOS_ORDENADOS.map(t => 
                        `<option value="${t}" ${filtro.tipo === t ? 'selected' : ''}>${t}</option>`
                    ).join('')}
                </optgroup>
                <optgroup label="Clases">
                    ${CLASES_ORDENADAS.map(c => 
                        `<option value="${c}" ${filtro.tipo === c ? 'selected' : ''}>${c}</option>`
                    ).join('')}
                </optgroup>
            </select>
            <select class="creative-select" id="creativeCoste-${destino}">
                <option value="todos">💰 Todos los costes</option>
                ${[1,2,3,4,5].map(c => 
                    `<option value="${c}" ${filtro.coste == c ? 'selected' : ''}>⭐ Coste ${c}</option>`
                ).join('')}
            </select>
        </div>
        
        <div class="creative-estado">
            <span>📍 Tablero: <strong>${listaActual.filter(u => u).length}/${maxUnidades}</strong></span>
            <span>🎒 Banco: <strong>${banquilloActual.filter(u => u).length}/${CONFIG.BANQUILLO_MAXIMO}</strong></span>
            <span>📊 Resultados: <strong>${lista.length}</strong></span>
        </div>
        
        <div class="creative-grid" id="creativeGrid-${destino}">
    `;
    
    if (lista.length === 0) {
        html += `<div class="creative-vacio">No hay Pokémon que coincidan con los filtros</div>`;
    } else {
        for (let p of lista) {
            const spriteId = p.spriteId || p.id;
            const spriteUrl = typeof getSpriteUrl === 'function' 
                ? getSpriteUrl(spriteId, p.nombre) 
                : '';
            const escalaSprite = typeof getSpriteScale === 'function' ? getSpriteScale(spriteId) : 1;
            const offsetXSprite = typeof getSpriteOffsetX === 'function' ? getSpriteOffsetX(spriteId) : '0px';
            const coste = p.coste || 1;
            
            let tiposHtml = '';
            if (p.tipos) {
                tiposHtml = p.tipos.map(t => {
                    const icon = typeof getIconoTipo === 'function' ? getIconoTipo(t) : t;
                    return `<span class="creative-tipo-icon" title="${t}">${icon}</span>`;
                }).join('');
            }
            if (p.clase) {
                const icon = typeof getIconoClase === 'function' ? getIconoClase(p.clase) : p.clase;
                tiposHtml += `<span class="creative-tipo-icon" title="${p.clase}">${icon}</span>`;
            }
            
            const seleccionada = !!(creativeConfig.seleccion && creativeConfig.seleccion.nombre === p.nombre && creativeConfig.seleccion.destino === destino);
            html += `
                <div class="creative-card cost-${coste}${seleccionada ? ' seleccionado' : ''}" data-nombre="${p.nombre}" data-destino="${destino}" tabindex="0" role="button" aria-pressed="${seleccionada ? 'true' : 'false'}" title="${p.nombre} · Coste ${coste}">
                    <div class="creative-card-tipos">${tiposHtml}</div>
                    <div class="creative-card-coste">💰 ${coste}</div>
                    <img class="creative-card-sprite" src="${spriteUrl}" alt="${p.nombre}" style="--sprite-scale: ${escalaSprite}; --sprite-offset-x: ${offsetXSprite}" onerror="this.style.display='none'">
                    <div class="creative-card-nombre">${p.nombre}</div>
                </div>
            `;
        }
    }
    
    html += `</div>`;
    return html;
}

function conectarEventosCatalogo(destino) {
    const filtroKey = destino === 'jugador' ? 'pokemonJugador' : 'pokemonEnemigo';
    const input = document.getElementById(`creativeBuscar-${destino}`);
    const selectTipo = document.getElementById(`creativeTipo-${destino}`);
    const selectCoste = document.getElementById(`creativeCoste-${destino}`);
    const grid = document.getElementById(`creativeGrid-${destino}`);
    
    if (input) {
        input.addEventListener('input', function() {
            filtroCreative[filtroKey].texto = this.value;
            renderizarContenidoPanel();
        });
    }
    if (selectTipo) {
        selectTipo.addEventListener('change', function() {
            filtroCreative[filtroKey].tipo = this.value;
            renderizarContenidoPanel();
        });
    }
    if (selectCoste) {
        selectCoste.addEventListener('change', function() {
            filtroCreative[filtroKey].coste = this.value;
            renderizarContenidoPanel();
        });
    }
    
    if (grid) {
        grid.querySelectorAll('.creative-card').forEach(card => {
            card.addEventListener('click', function() {
                creativeSeleccionarPokemon(this.dataset.nombre, destino);
            });
            card.addEventListener('dblclick', function() {
                const nombre = this.dataset.nombre;
                creativeSeleccionarPokemon(nombre, destino);
                creativeAñadirSeleccionado();
            });
            card.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    creativeSeleccionarPokemon(this.dataset.nombre, destino);
                    if (e.key === 'Enter') creativeAñadirSeleccionado();
                }
            });
        });
    }
}

// ============================================================
// AÑADIR POKÉMON AL TABLERO
// ============================================================

function creativeAñadirPokemon(nombrePokemon, destino, opciones) {
    if (combatiendo) {
        addConsoleMessage('⛔ No puedes añadir Pokémon durante el combate', 'error');
        return;
    }

    opciones = opciones || {};
    const data = creativeBuscarData(nombrePokemon);

    if (!data) {
        addConsoleMessage(`❌ No se encontró ${nombrePokemon}`, 'error');
        return;
    }

    // 🆕 Estrellas (1..3). Si se pide 2★ o 3★ de una forma base se resuelve
    // su evolución como al fusionar 3 copias. Sin opciones se mantiene el
    // comportamiento clásico: base → 1★, evolución → 2★.
    const estrellasPedidas = (opciones.estrellas !== undefined && opciones.estrellas !== null)
        ? Math.max(1, Math.min(3, parseInt(opciones.estrellas, 10) || 1))
        : (data.base === false ? 2 : 1);
    const dataFinal = (data.base !== false && estrellasPedidas > 1)
        ? creativeResolverPokemonEstrellas(data, estrellasPedidas)
        : data;
    const nivelInicial = estrellasPedidas;

    const listaTablero = destino === 'jugador' ? tablero : enemyBoard;
    const listaBanquillo = destino === 'jugador' ? banquillo : enemyBanquillo;
    const maxUnidades = destino === 'jugador' 
        ? (typeof maxUnidadesTablero === 'function' ? maxUnidadesTablero() : 6)
        : (typeof maxEnemyUnits === 'function' ? maxEnemyUnits() : 6);

    let hueco = -1;
    let ubicacionFinal = null;
    const intentarTablero = function () {
        // En creativo, el tablero admite todas sus casillas físicas, igual
        // que al arrastrar una unidad desde el banco. El nivel no limita
        // las composiciones de prueba (ni del jugador ni del rival).
        if (window.modoCreativo !== true && listaTablero.filter(u => u).length >= maxUnidades) return false;
        hueco = listaTablero.findIndex(x => x === null);
        if (hueco === -1) return false;
        ubicacionFinal = 'tablero';
        return true;
    };
    const intentarBanquillo = function () {
        hueco = listaBanquillo.findIndex(x => x === null);
        if (hueco === -1) return false;
        ubicacionFinal = 'banquillo';
        return true;
    };
    const quiereBanquillo = (opciones.ubicacion === 'banquillo');
    const destinoExplicito = window.modoCreativo === true &&
        (opciones.ubicacion === 'tablero' || quiereBanquillo);
    if (quiereBanquillo) {
        if (!intentarBanquillo() && !destinoExplicito) intentarTablero();
    } else {
        if (!intentarTablero() && !destinoExplicito) intentarBanquillo();
    }
    if (!ubicacionFinal) {
        const zona = quiereBanquillo ? 'el banquillo' : 'el tablero';
        addConsoleMessage(destinoExplicito
            ? `❌ No hay casillas libres en ${zona} ${destino === 'jugador' ? 'del jugador' : 'del rival'}`
            : '❌ No hay espacio en tablero ni banquillo', 'error');
        return;
    }

    const unidad = new Unidad(dataFinal, nivelInicial, data.id, data.coste);
    unidad.equipo = destino === 'jugador' ? 'player' : 'enemy';
    if (nivelInicial >= 2) {
        unidad.movSecundarioDesbloqueado = true;
    }

    // 🎯 Movimiento activo elegido en el laboratorio
    const movs = (typeof getMovimientosPokemon === 'function') ? getMovimientosPokemon(dataFinal.nombre) : null;
    const quiereSecundario = (opciones.movimiento === 'secundario') && Array.isArray(movs) && movs.length > 1;
    if (quiereSecundario) {
        unidad.movimientoActivo = 'secundario';
        unidad.movSecundarioDesbloqueado = true;
    } else {
        unidad.movimientoActivo = 'principal';
    }

    // 🎁 Objetos equipados (con las reglas reales del juego). Si una validación
    // falla en sandbox, se equipa igualmente para poder probar combinaciones.
    const objetosPedidos = Array.isArray(opciones.objetos) ? opciones.objetos : [];
    for (const obj of objetosPedidos) {
        if (!obj) continue;
        let aplicado = false;
        if (typeof aplicarObjeto === 'function') {
            try { aplicado = aplicarObjeto(unidad, obj) === true; } catch (eObj) { aplicado = false; }
        }
        if (!aplicado && typeof OBJETOS !== 'undefined' && OBJETOS[obj] && !(unidad.objetos || []).includes(obj)) {
            unidad.objetos = unidad.objetos || [];
            unidad.objetos.push(obj);
            if (typeof recalcularEfectosObjetos === 'function') { try { recalcularEfectosObjetos(unidad); } catch (eRec) { } }
        }
    }
    if (typeof unidad.actualizarStats === 'function') {
        try { unidad.actualizarStats(); unidad.hp = unidad.maxHp; } catch (eStats) { }
    }

    if (ubicacionFinal === 'tablero') {
        listaTablero[hueco] = unidad;
    } else {
        listaBanquillo[hueco] = unidad;
    }
    addConsoleMessage(`✅ ${dataFinal.nombre} ${nivelInicial}★ añadido al ${ubicacionFinal} (${destino})`, 'success');
    
    // 🧪 Como en una partida normal: al reunir 3 copias de la misma familia
    // y nivel se fusionan/evolucionan (jugador y rival).
    if (destino === 'jugador') {
        if (typeof verificarTodasLasFusiones === 'function') {
            try { verificarTodasLasFusiones(); } catch (eFus) { }
        }
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
    } else {
        if (typeof enemyVerificarTodasLasFusiones === 'function') {
            try { enemyVerificarTodasLasFusiones(); } catch (eFusE) { }
        }
        if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
    }
    
    if (typeof renderizar === 'function') renderizar();
    if (typeof actualizarInfoJugador === 'function') { try { actualizarInfoJugador(); } catch (eInfo) { } }
    if (typeof actualizarInfoEnemigo === 'function') { try { actualizarInfoEnemigo(); } catch (eInfoE) { } }
    renderizarContenidoPanel();
}

// ============================================================
// 🧪 NUEVO LABORATORIO: TERRENO, CONFIGURACIÓN Y COMPOSICIONES
// ============================================================

const CREATIVE_COMP_KEY = 'pktft_creativo_composiciones_v1';

function creativeEscHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
}

function creativeBuscarData(nombre) {
    const todos = (typeof TODOS_POKEMONS !== 'undefined' && TODOS_POKEMONS.length > 0)
        ? TODOS_POKEMONS
        : (typeof POKEMONS !== 'undefined' ? POKEMONS : []);
    return todos.find(p => p.nombre === nombre) || null;
}

// ── TERRENOS ────────────────────────────────────────────────

function _creativeTerrenoUrl(archivo) {
    if (typeof window.rutaTerrenoVersionada === 'function') {
        try { return window.rutaTerrenoVersionada(archivo); } catch (e) { }
    }
    return 'assets/backgrounds/' + (archivo || 'terreno-creativo.webp');
}

function creativeListaTerrenos() {
    const lista = [{ id: 'creativo', nombre: 'Creativo', icono: '🧪', archivo: 'terreno-creativo.webp' }];
    const vistos = new Set(['terreno-creativo.webp']);
    const mapas = (typeof Logros !== 'undefined' && Array.isArray(Logros.MAPAS)) ? Logros.MAPAS : [];
    for (const m of mapas) {
        if (!m || m.auto || !m.archivo) continue;
        if (vistos.has(m.archivo)) continue;
        vistos.add(m.archivo);
        lista.push({
            id: m.id || m.archivo,
            nombre: m.nombre || m.id || m.archivo,
            icono: m.icono || '🗺️',
            archivo: m.archivo
        });
    }
    const extras = [
        { id: 'clasico2', nombre: 'Campo clásico II', icono: '🏞️', archivo: 'terreno2.webp' },
        { id: 'costa2', nombre: 'Costa II', icono: '🌙', archivo: 'terreno-agua1.webp' },
        { id: 'glaciar2', nombre: 'Glaciar II', icono: '🧊', archivo: 'terreno-hielo2.webp' },
        { id: 'nebulosa2', nombre: 'Nebulosa II', icono: '✨', archivo: 'terreno-psiquico1.webp' },
        { id: 'jungla2', nombre: 'Jungla II', icono: '🍃', archivo: 'terreno-salvaje1.webp' },
        { id: 'araquanid', nombre: 'Araquanid', icono: '🕷️', archivo: 'terreno-araquanid.webp' },
        { id: 'pantano-jefe', nombre: 'Pantano del jefe', icono: '🐊', archivo: 'terreno-pantano.webp' },
        { id: 'regidrago', nombre: 'Regidrago', icono: '🐲', archivo: 'terreno-regidrago.webp' },
        { id: 'arena-final', nombre: 'Arena final', icono: '🏆', archivo: 'terreno-final.webp' }
    ];
    for (const e of extras) {
        if (!vistos.has(e.archivo)) {
            vistos.add(e.archivo);
            lista.push(e);
        }
    }
    return lista;
}

function creativeTerrenoActualInfo() {
    const lista = creativeListaTerrenos();
    const archivo = window._terrenoForzadoCreativo;
    if (!archivo) return lista[0];
    return lista.find(t => t.archivo === archivo) || { id: 'custom', nombre: archivo, icono: '🗺️', archivo: archivo };
}

function actualizarTerrenoUIPanel() {
    const nameEl = document.getElementById('creativeTerrenoName');
    const thumbEl = document.getElementById('creativeTerrenoThumb');
    if (!nameEl && !thumbEl) return;
    const info = creativeTerrenoActualInfo();
    // Si hay un rival elegido y no hay override manual, se muestra el terreno del rival.
    let archivoMostrado = info.archivo;
    let nombreMostrado = info.nombre;
    let iconoMostrado = info.icono;
    if (!window._terrenoForzadoCreativo && window._rivalForzado) {
        const rival = (window.RIVALES_INFO || []).find(r => r && r.nombre === window._rivalForzado);
        if (rival && rival.mapa && rival.mapa !== 'auto') {
            const mapa = (typeof Logros !== 'undefined' && Array.isArray(Logros.MAPAS))
                ? Logros.MAPAS.find(m => m && m.id === rival.mapa) : null;
            if (mapa && mapa.archivo) {
                archivoMostrado = mapa.archivo;
                nombreMostrado = mapa.nombre + ' (rival)';
                iconoMostrado = mapa.icono || '🎭';
            }
        }
    }
    if (nameEl) nameEl.textContent = (iconoMostrado ? iconoMostrado + ' ' : '') + nombreMostrado;
    if (thumbEl) thumbEl.style.backgroundImage = `url('${_creativeTerrenoUrl(archivoMostrado)}')`;
}

function creativeAplicarTerreno(archivo, opciones) {
    opciones = opciones || {};
    window._terrenoForzadoCreativo = archivo || null;
    if (typeof window.aplicarTerrenoActual === 'function') {
        try { window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
    } else if (typeof window.urlTerrenoActual === 'function') {
        document.body.style.setProperty('--terreno-actual', window.urlTerrenoActual(archivo || 'terreno-creativo.webp'));
    }
    actualizarTerrenoUIPanel();
    if (!opciones.silencioso) {
        const info = creativeTerrenoActualInfo();
        if (typeof addConsoleMessage === 'function') addConsoleMessage(`🗺️ Terreno: ${info.nombre}`, 'info');
    }
}

function creativeQuitarTerrenoForzado() {
    window._terrenoForzadoCreativo = null;
    actualizarTerrenoUIPanel();
}

function abrirSelectorTerreno() {
    const ov = document.getElementById('creativeTerrenoOverlay');
    const grid = document.getElementById('creativeTerrenoGrid');
    if (!ov || !grid) return;
    const lista = creativeListaTerrenos();
    const activoArchivo = window._terrenoForzadoCreativo || '';
    grid.innerHTML = lista.map(t => {
        const esActivo = (t.archivo === (activoArchivo || 'terreno-creativo.webp')) && (!!activoArchivo || t.id === 'creativo');
        const valor = (t.id === 'creativo') ? '' : t.archivo;
        return `
            <button type="button" class="cr2-terreno-item${esActivo ? ' active' : ''}" data-archivo="${creativeEscHtml(valor)}" title="${creativeEscHtml(t.nombre)}">
                <span class="cr2-terreno-item-thumb" style="background-image:url('${_creativeTerrenoUrl(t.archivo)}')"></span>
                <span class="cr2-terreno-item-name">${creativeEscHtml((t.icono || '') + ' ' + t.nombre)}</span>
            </button>`;
    }).join('');
    grid.querySelectorAll('.cr2-terreno-item').forEach(btn => {
        btn.addEventListener('click', function () {
            const archivo = this.dataset.archivo || null;
            creativeAplicarTerreno(archivo);
            ov.hidden = true;
        });
    });
    ov.hidden = false;
}

// ── CONFIGURACIÓN DEL POKÉMON SELECCIONADO ─────────────────

function creativeResolverPokemonEstrellas(data, estrellas) {
    let actual = data;
    const nivel = Math.max(1, Math.min(3, parseInt(estrellas, 10) || 1));
    for (let i = 1; i < nivel && actual; i++) {
        if (!actual.evolucion) break;
        const evo = (typeof getPokemonPorNombre === 'function')
            ? getPokemonPorNombre(actual.evolucion)
            : creativeBuscarData(actual.evolucion);
        if (!evo) break;
        actual = evo;
    }
    return actual || data;
}

function creativeSeleccionarPokemon(nombre, destino) {
    if (!nombre) return;
    const destinoFinal = (destino === 'enemigo') ? 'enemigo' : 'jugador';
    const actual = creativeConfig.seleccion;
    const misma = !!(actual && actual.nombre === nombre && actual.destino === destinoFinal);
    creativeConfig.seleccion = { nombre: nombre, destino: destinoFinal };
    if (!misma) {
        creativeConfig.estrellas = 1;
        creativeConfig.movimiento = 'principal';
        creativeConfig.objetos = ['', '', ''];
        creativeConfig.destino = 'tablero';
    }
    renderizarSeleccionCatalogo();
    renderizarConfigPokemon();
    // En móvil/compacto se abre el cajón de configuración
    try {
        if (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches) {
            const modal = document.querySelector('.creative-modal');
            if (modal) modal.classList.add('mostrar-config-der');
        }
    } catch (e) { }
}

function renderizarSeleccionCatalogo() {
    const sel = creativeConfig.seleccion;
    document.querySelectorAll('.creative-card').forEach(card => {
        const activo = !!(sel && card.dataset.nombre === sel.nombre && card.dataset.destino === sel.destino);
        card.classList.toggle('seleccionado', activo);
        card.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });
}

function _creativeObjetosPorTipo(tipo) {
    if (typeof OBJETOS === 'undefined') return [];
    const lista = Object.keys(OBJETOS).filter(nombre => {
        const obj = OBJETOS[nombre];
        const efe = (obj && obj.efecto) || {};
        if (tipo === 'disco') return efe.esDiscoUlti === true;
        if (efe.esDiscoUlti === true) return false;
        if (efe.evolucionaA) return false;
        return true;
    });
    return lista.sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
}

function _poblarSelectsObjetosConfig() {
    const configs = [
        { id: 'creativeObjSlot0', tipo: 'normal', vacio: '— Vacío —', slot: 0 },
        { id: 'creativeObjSlot1', tipo: 'normal', vacio: '— Vacío —', slot: 1 },
        { id: 'creativeObjSlot2', tipo: 'disco', vacio: '— Disco Definitivo —', slot: 2 }
    ];
    const haySeleccion = !!creativeConfig.seleccion;
    configs.forEach(cfg => {
        const sel = document.getElementById(cfg.id);
        if (!sel) return;
        const lista = _creativeObjetosPorTipo(cfg.tipo);
        const valorActual = creativeConfig.objetos[cfg.slot] || '';
        const opciones = lista.slice();
        if (valorActual && !opciones.includes(valorActual)) opciones.unshift(valorActual);
        sel.innerHTML = `<option value="">${cfg.vacio}</option>` +
            opciones.map(o => `<option value="${creativeEscHtml(o)}">${creativeEscHtml(o)}</option>`).join('');
        sel.value = valorActual;
        sel.disabled = !haySeleccion;
    });
}

function renderizarConfigPokemon() {
    const sel = creativeConfig.seleccion;
    const data = sel ? creativeBuscarData(sel.nombre) : null;

    document.querySelectorAll('#creativeConfigEstrellas button[data-estrellas]').forEach(btn => {
        btn.classList.toggle('active', (parseInt(btn.dataset.estrellas, 10) || 1) === creativeConfig.estrellas);
    });
    document.querySelectorAll('#creativeConfigDestino button[data-destino]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.destino === creativeConfig.destino);
    });

    const preview = document.getElementById('creativeConfigPreview');
    const nombreEl = document.getElementById('creativeConfigNombre');
    const tiposEl = document.getElementById('creativeConfigTipos');
    const movSel = document.getElementById('creativeConfigMovimiento');
    const addBtn = document.getElementById('creativeConfigAdd');

    if (!data) {
        if (preview) preview.innerHTML = '<span class="cr2-preview-empty">◓</span>';
        if (nombreEl) nombreEl.textContent = 'Selecciona un Pokémon';
        if (tiposEl) tiposEl.innerHTML = '';
        if (movSel) {
            movSel.innerHTML = '<option value="principal">Principal</option>';
            movSel.disabled = true;
        }
        if (addBtn) addBtn.disabled = true;
        _poblarSelectsObjetosConfig();
        return;
    }

    const dataFinal = (data.base !== false && creativeConfig.estrellas > 1)
        ? creativeResolverPokemonEstrellas(data, creativeConfig.estrellas)
        : data;
    const spriteId = dataFinal.spriteId || dataFinal.id;
    const spriteUrl = (typeof getSpriteUrl === 'function') ? getSpriteUrl(spriteId, dataFinal.nombre) : '';
    const escalaSprite = (typeof getSpriteScale === 'function') ? getSpriteScale(spriteId) : 1;
    const offsetXSprite = (typeof getSpriteOffsetX === 'function') ? getSpriteOffsetX(spriteId) : '0px';

    if (preview) {
        preview.innerHTML = `
            <img class="cr2-preview-img" src="${spriteUrl}" alt="${creativeEscHtml(dataFinal.nombre)}" style="--sprite-scale: ${escalaSprite}; --sprite-offset-x: ${offsetXSprite}" onerror="this.style.display='none'">
            <span class="cr2-preview-stars">${'★'.repeat(creativeConfig.estrellas)}</span>
            <span class="cr2-preview-cost">💰 ${data.coste || 1}</span>
        `;
    }
    if (nombreEl) {
        nombreEl.textContent = dataFinal.nombre !== data.nombre
            ? `${dataFinal.nombre} · ${data.nombre}`
            : dataFinal.nombre;
    }
    if (tiposEl) {
        let html = '';
        (dataFinal.tipos || []).forEach(t => {
            const icon = (typeof getIconoTipo === 'function') ? getIconoTipo(t) : creativeEscHtml(t);
            html += `<span class="cr2-tipo" title="${creativeEscHtml(t)}">${icon}<span>${creativeEscHtml(t)}</span></span>`;
        });
        if (dataFinal.clase) {
            const icon = (typeof getIconoClase === 'function') ? getIconoClase(dataFinal.clase) : creativeEscHtml(dataFinal.clase);
            html += `<span class="cr2-tipo" title="${creativeEscHtml(dataFinal.clase)}">${icon}<span>${creativeEscHtml(dataFinal.clase)}</span></span>`;
        }
        tiposEl.innerHTML = html;
    }

    if (movSel) {
        const movs = (typeof getMovimientosPokemon === 'function') ? getMovimientosPokemon(dataFinal.nombre) : [];
        const principal = (movs && movs[0] && movs[0].nombre) ? movs[0].nombre : 'Principal';
        const secundario = (movs && movs[1] && movs[1].nombre) ? movs[1].nombre : null;
        if (!secundario) creativeConfig.movimiento = 'principal';
        movSel.innerHTML =
            `<option value="principal">${creativeEscHtml(principal)}</option>` +
            (secundario
                ? `<option value="secundario">${creativeEscHtml(secundario)}${creativeConfig.estrellas < 2 ? ' (2★+)' : ''}</option>`
                : `<option value="secundario" disabled>— Sin movimiento secundario —</option>`);
        movSel.value = creativeConfig.movimiento;
        movSel.disabled = false;
    }

    if (addBtn) addBtn.disabled = false;
    _poblarSelectsObjetosConfig();
}

function creativeAñadirSeleccionado() {
    const sel = creativeConfig.seleccion;
    if (!sel) {
        addConsoleMessage('⚠️ Selecciona primero un Pokémon del catálogo', 'info');
        return;
    }
    creativeAñadirPokemon(sel.nombre, sel.destino, {
        estrellas: creativeConfig.estrellas,
        movimiento: creativeConfig.movimiento,
        objetos: [...creativeConfig.objetos],
        ubicacion: creativeConfig.destino
    });
}

// ── AJUSTES DE PRUEBA (NIVEL / ORO / VIDA / VELOCIDAD) ─────

function _creativeAsegurarOpcionSelect(sel, valor, etiqueta) {
    if (!sel) return;
    const v = String(valor);
    let existe = false;
    for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === v) { existe = true; break; }
    }
    if (!existe) {
        const opt = document.createElement('option');
        opt.value = v;
        opt.textContent = etiqueta || v;
        sel.appendChild(opt);
    }
    sel.value = v;
}

function sincronizarAjustesCreativos() {
    const maxNivel = (typeof CONFIG !== 'undefined' && CONFIG.NIVEL_MAXIMO) ? CONFIG.NIVEL_MAXIMO : 8;

    const selNivel = document.getElementById('creativeSelectNivel');
    if (selNivel) {
        let html = '';
        for (let n = 1; n <= maxNivel; n++) html += `<option value="${n}">Nv. ${n}</option>`;
        selNivel.innerHTML = html;
        const nivelActual = (typeof nivelJugador !== 'undefined') ? nivelJugador : 1;
        _creativeAsegurarOpcionSelect(selNivel, nivelActual, `Nv. ${nivelActual}`);
    }

    const selOro = document.getElementById('creativeSelectOro');
    if (selOro) {
        selOro.innerHTML = [0, 50, 100, 200, 500].map(v => `<option value="${v}">${v} 💰</option>`).join('');
        const oroActual = (typeof oro !== 'undefined') ? oro : 0;
        _creativeAsegurarOpcionSelect(selOro, oroActual, `${oroActual} 💰`);
    }

    const selVida = document.getElementById('creativeSelectVida');
    if (selVida) {
        selVida.innerHTML = [25, 50, 100, 200].map(v => `<option value="${v}">${v} ❤️</option>`).join('');
        const vidaActual = (typeof vidaJugador !== 'undefined') ? vidaJugador : 50;
        _creativeAsegurarOpcionSelect(selVida, vidaActual, `${vidaActual} ❤️`);
    }

    const vel = Math.max(1, Math.min(4, Number(window._velocidadCombateCreativo) || 1));
    document.querySelectorAll('#creativeSpeedRow .cr2-speed-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.vel) === vel);
    });

    const selRival = document.getElementById('creativeSelectRival');
    if (selRival && window._rivalForzado) selRival.value = window._rivalForzado;

    actualizarTerrenoUIPanel();
}

// ── EVENTOS DEL NUEVO PANEL ────────────────────────────────

function _conectarEventosPanelNuevo() {
    // Terreno
    document.getElementById('creativeTerrenoBtn')?.addEventListener('click', abrirSelectorTerreno);

    // Estrellas
    document.querySelectorAll('#creativeConfigEstrellas button[data-estrellas]').forEach(btn => {
        btn.addEventListener('click', function () {
            creativeConfig.estrellas = parseInt(this.dataset.estrellas, 10) || 1;
            renderizarConfigPokemon();
            if (typeof playButtonSound === 'function') { try { playButtonSound(); } catch (e) { } }
        });
    });

    // Movimiento
    document.getElementById('creativeConfigMovimiento')?.addEventListener('change', function () {
        creativeConfig.movimiento = (this.value === 'secundario') ? 'secundario' : 'principal';
    });

    // Objetos
    document.querySelectorAll('#creativeConfigObjetos select[data-obj-slot]').forEach(sel => {
        sel.addEventListener('change', function () {
            const slot = parseInt(this.dataset.objSlot, 10);
            if (!Number.isFinite(slot)) return;
            creativeConfig.objetos[slot] = this.value || '';
        });
    });

    // Destino
    document.querySelectorAll('#creativeConfigDestino button[data-destino]').forEach(btn => {
        btn.addEventListener('click', function () {
            creativeConfig.destino = (this.dataset.destino === 'banquillo') ? 'banquillo' : 'tablero';
            renderizarConfigPokemon();
        });
    });

    // Añadir / cerrar cajón de configuración
    document.getElementById('creativeConfigAdd')?.addEventListener('click', creativeAñadirSeleccionado);
    document.getElementById('creativeBtnCerrarConfig')?.addEventListener('click', function () {
        document.querySelector('.creative-modal')?.classList.remove('mostrar-config-der');
    });

    // Ajustes: nivel / oro / vida
    const selNivel = document.getElementById('creativeSelectNivel');
    if (selNivel) selNivel.addEventListener('change', function () {
        const v = parseInt(this.value, 10) || 1;
        if (typeof nivelJugador !== 'undefined') nivelJugador = v;
        if (typeof enemyLevel !== 'undefined') enemyLevel = v;
        if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
        if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
        if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
        if (typeof renderizar === 'function') renderizar();
        renderizarContenidoPanel();
        addConsoleMessage(`📊 Nivel fijado a ${v}`, 'info');
    });
    const selOro = document.getElementById('creativeSelectOro');
    if (selOro) selOro.addEventListener('change', function () {
        const v = Math.max(0, parseInt(this.value, 10) || 0);
        if (typeof oro !== 'undefined') oro = v;
        if (typeof enemyGold !== 'undefined') enemyGold = v;
        if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
        if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
        addConsoleMessage(`💰 Oro fijado a ${v}`, 'info');
    });
    const selVida = document.getElementById('creativeSelectVida');
    if (selVida) selVida.addEventListener('change', function () {
        const v = Math.max(1, parseInt(this.value, 10) || 50);
        if (typeof vidaJugador !== 'undefined') vidaJugador = v;
        if (typeof enemyHealth !== 'undefined') enemyHealth = v;
        if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
        if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
        addConsoleMessage(`❤️ Vida fijada a ${v}`, 'info');
    });

    // Velocidad de combate sandbox
    document.querySelectorAll('#creativeSpeedRow .cr2-speed-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const vel = Math.max(1, Math.min(4, parseInt(this.dataset.vel, 10) || 1));
            window._velocidadCombateCreativo = vel;
            sincronizarAjustesCreativos();
            addConsoleMessage(`⚡ Velocidad de combate sandbox: x${vel}`, 'info');
        });
    });

    // Cabecera
    document.getElementById('creativeBtnComposiciones')?.addEventListener('click', abrirComposicionesModal);
    document.getElementById('creativeBtnCargar')?.addEventListener('click', abrirComposicionesModal);
    document.getElementById('creativeBtnGuardar')?.addEventListener('click', creativeGuardarComposicionActual);
    document.getElementById('creativeBtnAyuda')?.addEventListener('click', function () {
        const ov = document.getElementById('creativeAyudaOverlay');
        if (ov) ov.hidden = !ov.hidden;
    });
    document.getElementById('creativeBtnConfigIzq')?.addEventListener('click', function () {
        document.querySelector('.creative-modal')?.classList.toggle('mostrar-config-izq');
    });
    document.getElementById('creativeBtnResetQuick')?.addEventListener('click', () => accionResetCompleto(false));

    // Pie
    document.getElementById('creativeBtnRepetir')?.addEventListener('click', accionCombatir);
    document.getElementById('creativeBtnStats')?.addEventListener('click', creativeVerEstadisticas);

    // Overlays (cerrar con fondo o botón ✕)
    document.querySelectorAll('.cr2-overlay').forEach(ov => {
        ov.addEventListener('click', function (e) {
            if (e.target === ov) ov.hidden = true;
        });
        ov.querySelectorAll('[data-cerrar-overlay]').forEach(btn => {
            btn.addEventListener('click', function () { ov.hidden = true; });
        });
    });
}

// ── COMPOSICIONES (GUARDAR / CARGAR) ───────────────────────

function _creativeLeerComposiciones() {
    try {
        const raw = localStorage.getItem(CREATIVE_COMP_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function _creativeEscribirComposiciones(lista) {
    try { localStorage.setItem(CREATIVE_COMP_KEY, JSON.stringify(lista || [])); } catch (e) { }
}

function _creativeSerializarUnidad(u) {
    if (!u || !u.pokemon || u.esZacian || u.esArticuno) return null;
    return {
        nombre: u.pokemon.nombre,
        nivel: u.nivel || 1,
        baseId: (u.baseId !== undefined && u.baseId !== null) ? u.baseId : u.pokemon.id,
        costeOriginal: (u.costeOriginal !== undefined && u.costeOriginal !== null) ? u.costeOriginal : u.pokemon.coste,
        equipo: u.equipo || 'player',
        movimientoActivo: u.movimientoActivo || 'principal',
        movSecundarioDesbloqueado: u.movSecundarioDesbloqueado === true,
        objetos: Array.isArray(u.objetos) ? [...u.objetos] : [],
        esShiny: u.esShiny === true
    };
}

function _creativeSerializarEquipos() {
    const mapear = arr => (Array.isArray(arr) ? arr.map(_creativeSerializarUnidad) : []);
    return {
        tablero: mapear(tablero),
        banquillo: mapear(banquillo),
        enemyBoard: mapear(enemyBoard),
        enemyBanquillo: mapear(enemyBanquillo),
        terreno: window._terrenoForzadoCreativo || ''
    };
}

function creativeGuardarComposicionActual() {
    if (typeof combatiendo !== 'undefined' && combatiendo) {
        addConsoleMessage('⛔ Espera a que termine el combate para guardar', 'error');
        return;
    }
    const lista = _creativeLeerComposiciones();
    const nombrePorDefecto = `Composición ${lista.length + 1}`;
    let nombre = null;
    try { nombre = window.prompt('Nombre de la composición:', nombrePorDefecto); } catch (e) { nombre = null; }
    if (nombre === null) return;
    nombre = String(nombre).trim() || nombrePorDefecto;
    const datos = _creativeSerializarEquipos();
    const existente = lista.find(c => c && c.nombre === nombre);
    if (existente) {
        existente.datos = datos;
        existente.fecha = Date.now();
    } else {
        lista.push({ nombre: nombre, fecha: Date.now(), datos: datos });
    }
    _creativeEscribirComposiciones(lista);
    addConsoleMessage(`💾 Composición guardada: ${nombre}`, 'success');
    const ov = document.getElementById('creativeComposicionesOverlay');
    if (ov && !ov.hidden) abrirComposicionesModal();
}

function _creativeDeserializarUnidad(item) {
    if (!item || !item.nombre) return null;
    const data = creativeBuscarData(item.nombre);
    if (!data) return null;
    const nivel = Math.max(1, Math.min(3, parseInt(item.nivel, 10) || 1));
    const baseId = (item.baseId !== undefined && item.baseId !== null) ? item.baseId : data.id;
    const costeOriginal = (item.costeOriginal !== undefined && item.costeOriginal !== null) ? item.costeOriginal : data.coste;
    const unidad = new Unidad(data, nivel, baseId, costeOriginal);
    unidad.equipo = (item.equipo === 'enemy') ? 'enemy' : 'player';
    unidad.movimientoActivo = (item.movimientoActivo === 'secundario') ? 'secundario' : 'principal';
    unidad.movSecundarioDesbloqueado = item.movSecundarioDesbloqueado === true || nivel >= 2;
    if (item.esShiny === true) {
        unidad.esShiny = true;
        unidad.pokemon.shiny = true;
    }
    if (Array.isArray(item.objetos)) {
        for (const obj of item.objetos) {
            if (!obj) continue;
            let aplicado = false;
            if (typeof aplicarObjeto === 'function') {
                try { aplicado = aplicarObjeto(unidad, obj) === true; } catch (eObj) { aplicado = false; }
            }
            if (!aplicado && typeof OBJETOS !== 'undefined' && OBJETOS[obj] && !(unidad.objetos || []).includes(obj)) {
                unidad.objetos = unidad.objetos || [];
                unidad.objetos.push(obj);
                if (typeof recalcularEfectosObjetos === 'function') { try { recalcularEfectosObjetos(unidad); } catch (eRec) { } }
            }
        }
    }
    if (typeof unidad.actualizarStats === 'function') {
        try { unidad.actualizarStats(); unidad.hp = unidad.maxHp; } catch (eStats) { }
    }
    return unidad;
}

function creativeCargarComposicion(nombre) {
    if (typeof combatiendo !== 'undefined' && combatiendo) {
        addConsoleMessage('⛔ Espera a que termine el combate para cargar', 'error');
        return;
    }
    const lista = _creativeLeerComposiciones();
    const comp = lista.find(c => c && c.nombre === nombre);
    if (!comp || !comp.datos) {
        addConsoleMessage(`❌ No se encontró la composición ${nombre}`, 'error');
        return;
    }
    const d = comp.datos;
    const volcar = function (destinoArr, origenArr) {
        if (!Array.isArray(destinoArr)) return;
        const src = Array.isArray(origenArr) ? origenArr : [];
        for (let i = 0; i < destinoArr.length; i++) {
            destinoArr[i] = src[i] ? _creativeDeserializarUnidad(src[i]) : null;
        }
    };
    volcar(tablero, d.tablero);
    volcar(banquillo, d.banquillo);
    volcar(enemyBoard, d.enemyBoard);
    volcar(enemyBanquillo, d.enemyBanquillo);

    window._terrenoForzadoCreativo = d.terreno ? d.terreno : null;

    if (typeof aplicarSinergias === 'function') aplicarSinergias();
    if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
    if (typeof renderizar === 'function') renderizar();
    if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual);
    sincronizarAjustesCreativos();
    renderizarContenidoPanel();

    const ov = document.getElementById('creativeComposicionesOverlay');
    if (ov) ov.hidden = true;
    addConsoleMessage(`📤 Composición cargada: ${nombre}`, 'success');
}

function abrirComposicionesModal() {
    const ov = document.getElementById('creativeComposicionesOverlay');
    const listaEl = document.getElementById('creativeComposicionesLista');
    if (!ov || !listaEl) return;
    const lista = _creativeLeerComposiciones();
    if (!lista.length) {
        listaEl.innerHTML = `<div class="cr2-comp-vacio">Aún no has guardado ninguna composición.<br>Configura tus equipos y pulsa <strong>💾 Guardar</strong>.</div>`;
    } else {
        listaEl.innerHTML = lista.slice().reverse().map(c => {
            const d = (c && c.datos) || {};
            const contar = arr => (Array.isArray(arr) ? arr.filter(u => u && u.nombre).length : 0);
            const tu = contar(d.tablero) + contar(d.banquillo);
            const ri = contar(d.enemyBoard) + contar(d.enemyBanquillo);
            let fecha = '';
            try { fecha = c.fecha ? new Date(c.fecha).toLocaleString('es-ES') : ''; } catch (eFecha) { }
            return `
                <div class="cr2-comp-item">
                    <div class="cr2-comp-info">
                        <div class="cr2-comp-nombre">${creativeEscHtml(c.nombre)}</div>
                        <div class="cr2-comp-sub">🛡️ Tú: ${tu} · 🗡️ Rival: ${ri}${fecha ? ' · ' + creativeEscHtml(fecha) : ''}</div>
                    </div>
                    <div class="cr2-comp-acciones">
                        <button type="button" class="creative-btn cr2-quick-btn" data-comp-cargar="${creativeEscHtml(c.nombre)}">📤 Cargar</button>
                        <button type="button" class="creative-btn cr2-quick-btn" data-comp-borrar="${creativeEscHtml(c.nombre)}" title="Borrar">🗑️</button>
                    </div>
                </div>`;
        }).join('');
        listaEl.querySelectorAll('[data-comp-cargar]').forEach(btn => {
            btn.addEventListener('click', function () { creativeCargarComposicion(this.dataset.compCargar); });
        });
        listaEl.querySelectorAll('[data-comp-borrar]').forEach(btn => {
            btn.addEventListener('click', function () {
                const nombre = this.dataset.compBorrar;
                const restantes = _creativeLeerComposiciones().filter(c => c && c.nombre !== nombre);
                _creativeEscribirComposiciones(restantes);
                addConsoleMessage(`🗑️ Composición borrada: ${nombre}`, 'info');
                abrirComposicionesModal();
            });
        });
    }
    ov.hidden = false;
}

// ── ESTADÍSTICAS DEL ÚLTIMO COMBATE ────────────────────────

function creativeVerEstadisticas() {
    const hayDatos = !!(window.postCombateData && window.postCombateData.statsJugadores)
        || !!(window.statsCombateEnVivo && window.statsCombateEnVivo.activo);
    if (!hayDatos) {
        addConsoleMessage('📊 Aún no hay estadísticas. Pulsa ⚔️ Combatir para generar un combate.', 'info');
        return;
    }
    cerrarPanelCreativo();
    setTimeout(function () {
        if (typeof togglePanelDatosCombate === 'function') togglePanelDatosCombate();
        else if (typeof abrirPanelDatosCombate === 'function') abrirPanelDatosCombate();
    }, 150);
}

// ============================================================
// CATÁLOGO DE OBJETOS - CON SELECTOR DE LADO
// ============================================================

function construirCatalogoObjetos() {
    const filtro = filtroCreative.objetos;
    const todos = (typeof OBJETOS !== 'undefined') ? Object.keys(OBJETOS) : [];
    
    let lista = todos.filter(nombre => {
        if (filtro.texto && !nombre.toLowerCase().includes(filtro.texto.toLowerCase())) return false;
        if (filtro.tipo !== 'todos') {
            const obj = OBJETOS[nombre];
            if (filtro.tipo === 'chips' && !nombre.startsWith('Chip')) return false;
            if (filtro.tipo === 'normales' && nombre.startsWith('Chip')) return false;
            if (filtro.tipo === 'unico' && !obj.unico) return false;
        }
        return true;
    });
    
    lista.sort((a, b) => a.localeCompare(b));
    
    // ⬅️ Info de ambos baúles
    const baulJugadorCount = (typeof baulObjetos !== 'undefined') ? baulObjetos.length : 0;
    const baulEnemigoCount = (typeof enemyBaulObjetos !== 'undefined') ? enemyBaulObjetos.length : 0;
    const maxBaul = CONFIG.MAX_BAUL || 8;
    
    let html = `
        <div class="creative-catalogo-header">
            <input type="text" class="creative-input" id="creativeBuscar-objetos" 
                   placeholder="🔍 Buscar objeto..." 
                   value="${filtro.texto}">
            <select class="creative-select" id="creativeTipo-objetos">
                <option value="todos">📦 Todos los objetos</option>
                <option value="normales" ${filtro.tipo === 'normales' ? 'selected' : ''}>🎁 Objetos normales</option>
                <option value="chips" ${filtro.tipo === 'chips' ? 'selected' : ''}>🧩 Chips de tipo</option>
                <option value="unico" ${filtro.tipo === 'unico' ? 'selected' : ''}>⭐ Únicos</option>
            </select>
        </div>
        
        <!-- ⬅️ SELECTOR DE LADO -->
        <div class="creative-lado-selector">
            <div class="creative-lado-titulo">🎯 ¿A quién le das el objeto?</div>
            <div class="creative-lado-botones">
                <button class="creative-lado-btn ${ladoObjetosActivo === 'jugador' ? 'active jugador' : ''}" 
                        data-lado="jugador">
                    🛡️ JUGADOR
                    <span class="creative-lado-contador">${baulJugadorCount}/${maxBaul}</span>
                </button>
                <button class="creative-lado-btn ${ladoObjetosActivo === 'enemigo' ? 'active enemigo' : ''}" 
                        data-lado="enemigo">
                    🗡️ ENEMIGO
                    <span class="creative-lado-contador">${baulEnemigoCount}/${maxBaul}</span>
                </button>
            </div>
        </div>
        
        <div class="creative-estado">
            <span>🛡️ Baúl jugador: <strong>${baulJugadorCount}/${maxBaul}</strong></span>
            <span>🗡️ Baúl enemigo: <strong>${baulEnemigoCount}/${maxBaul}</strong></span>
            <span>📊 Resultados: <strong>${lista.length}</strong></span>
        </div>
        
        <div class="creative-grid creative-grid-objetos" id="creativeGrid-objetos">
    `;
    
    if (lista.length === 0) {
        html += `<div class="creative-vacio">No hay objetos que coincidan con los filtros</div>`;
    } else {
        for (let nombre of lista) {
            const obj = OBJETOS[nombre];
            
            let iconoHtml = '';
            if (obj.emoji && obj.emoji.includes('.webp')) {
                iconoHtml = `<img src="${obj.emoji}" class="creative-objeto-icon" alt="${nombre}" onerror="this.style.display='none'">`;
            } else {
                iconoHtml = `<span class="creative-objeto-emoji">${obj.emoji || '📦'}</span>`;
            }
            
            // ⬅️ Clase según el lado activo
            const ladoClass = ladoObjetosActivo === 'jugador' ? 'lado-jugador' : 'lado-enemigo';
            
            html += `
                <div class="creative-objeto-card ${ladoClass}" data-nombre="${nombre}" title="${obj.descripcion || ''}">
                    ${iconoHtml}
                    <div class="creative-objeto-nombre">${nombre}</div>
                </div>
            `;
        }
    }
    
    html += `</div>`;
    return html;
}

function conectarEventosCatalogoObjetos() {
    const input = document.getElementById('creativeBuscar-objetos');
    const selectTipo = document.getElementById('creativeTipo-objetos');
    const grid = document.getElementById('creativeGrid-objetos');
    
    // ⬅️ Botones del selector de lado
    document.querySelectorAll('.creative-lado-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            ladoObjetosActivo = this.dataset.lado;
            addConsoleMessage(`🎯 Objetos ahora van al baúl: ${ladoObjetosActivo.toUpperCase()}`, 'info');
            renderizarContenidoPanel();
        });
    });
    
    if (input) {
        input.addEventListener('input', function() {
            filtroCreative.objetos.texto = this.value;
            renderizarContenidoPanel();
        });
    }
    if (selectTipo) {
        selectTipo.addEventListener('change', function() {
            filtroCreative.objetos.tipo = this.value;
            renderizarContenidoPanel();
        });
    }
    
    if (grid) {
        grid.querySelectorAll('.creative-objeto-card').forEach(card => {
            card.addEventListener('click', function() {
                const nombre = this.dataset.nombre;
                creativeAñadirObjeto(nombre, ladoObjetosActivo);
            });
        });
    }
}

// ============================================================
// AÑADIR OBJETO AL BAÚL (jugador o enemigo)
// ============================================================

function creativeAñadirObjeto(nombreObjeto, lado) {
    if (combatiendo) {
        addConsoleMessage('⛔ No puedes añadir objetos durante el combate', 'error');
        return;
    }
    
    const maxBaul = CONFIG.MAX_BAUL || 8;
    
    if (lado === 'jugador') {
        if (typeof baulObjetos === 'undefined') {
            addConsoleMessage('❌ baulObjetos no está definido', 'error');
            return;
        }
        if (baulObjetos.length >= maxBaul) {
            addConsoleMessage(`❌ Baúl del jugador lleno (${maxBaul} objetos máximo)`, 'error');
            return;
        }
        baulObjetos.push(nombreObjeto);
        addConsoleMessage(`✅ ${nombreObjeto} → Baúl JUGADOR`, 'success');
        
        if (typeof actualizarBadgeBaul === 'function') actualizarBadgeBaul();
        if (typeof actualizarObjetosVerticales === 'function') actualizarObjetosVerticales();
    } else {
        if (typeof enemyBaulObjetos === 'undefined') {
            addConsoleMessage('❌ enemyBaulObjetos no está definido', 'error');
            return;
        }
        if (enemyBaulObjetos.length >= maxBaul) {
            addConsoleMessage(`❌ Baúl del enemigo lleno (${maxBaul} objetos máximo)`, 'error');
            return;
        }
        enemyBaulObjetos.push(nombreObjeto);
        addConsoleMessage(`✅ ${nombreObjeto} → Baúl ENEMIGO`, 'success');
        
        if (typeof actualizarObjetosVerticalesEnemigo === 'function') actualizarObjetosVerticalesEnemigo();
    }
    
    if (typeof renderizar === 'function') renderizar();
    renderizarContenidoPanel();
}

// ============================================================
// ACCIONES RÁPIDAS
// ============================================================

function accionPoner3Estrellas() {
    if (combatiendo) {
        addConsoleMessage('⛔ No puedes hacer esto durante el combate', 'error');
        return;
    }
    
    let count = 0;
    
    function procesarLista(lista) {
        for (let i = 0; i < lista.length; i++) {
            if (lista[i] && !lista[i].esZacian) {
                let unidadActual = lista[i];
                for (let n = unidadActual.nivel; n < 3; n++) {
                    const evolucion = unidadActual.pokemon.evolucion;
                    if (evolucion) {
                        const evolData = getPokemonPorNombre(evolucion);
                        if (evolData) {
                            const nueva = new Unidad(evolData, n + 1, unidadActual.baseId, unidadActual.costeOriginal);
                            nueva.objetos = [...(unidadActual.objetos || [])];
                            nueva.equipo = unidadActual.equipo;
                            lista[i] = nueva;
                            unidadActual = nueva;
                        } else {
                            unidadActual.nivel = n + 1;
                            unidadActual.actualizarStats();
                        }
                    } else {
                        unidadActual.nivel = n + 1;
                        unidadActual.actualizarStats();
                    }
                }
                count++;
            }
        }
    }
    
    procesarLista(tablero);
    procesarLista(banquillo);
    procesarLista(enemyBoard);
    procesarLista(enemyBanquillo);
    
    aplicarSinergias();
    aplicarSinergiasEnemigo();
    renderizar();
    renderizarContenidoPanel();
    addConsoleMessage(`⭐ ${count} unidades puestas a 3★`, 'success');
}

function accionLimpiarTodo() {
    if (combatiendo) {
        addConsoleMessage('⛔ No puedes hacer esto durante el combate', 'error');
        return;
    }

    // Si hay un monstruo PvE en vista previa, también se limpia su estado
    if (window._creativoPveActivo === true) { try { creativeLimpiarPve(true); } catch (eLimpPve) { } }
    
    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] && !tablero[i].esZacian) tablero[i] = null;
    }
    for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
    for (let i = 0; i < enemyBoard.length; i++) {
        if (enemyBoard[i] && !enemyBoard[i].esZacian) enemyBoard[i] = null;
    }
    for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;
    
    aplicarSinergias();
    aplicarSinergiasEnemigo();
    renderizar();
    renderizarContenidoPanel();
    addConsoleMessage('🧹 Tableros limpiados', 'success');
}

function accionDarOro() {
    oro += 100;
    if (typeof enemyGold !== 'undefined') enemyGold += 100;
    
    actualizarInfoJugador();
    actualizarInfoEnemigo();
    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    addConsoleMessage(`💰 +100 oro (total: ${oro})`, 'success');
}

function accionNivelMaximo() {
    nivelJugador = CONFIG.NIVEL_MAXIMO;
    if (typeof enemyLevel !== 'undefined') enemyLevel = CONFIG.NIVEL_MAXIMO;
    experiencia = 0;
    
    actualizarInfoJugador();
    actualizarInfoEnemigo();
    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    addConsoleMessage(`⬆️ Nivel máximo (${nivelJugador})`, 'success');
}

function accionAvanzarRonda() {
    fase++;
    ronda = fase;
    // El badge viejo "Ronda N" ya no existe (ahora lo pinta el tracker)
    const badgeRonda = document.getElementById('faseStats');
    if (badgeRonda) badgeRonda.innerHTML = `Ronda ${fase}`;
    
    if (!tiendaBloqueada) {
        generarTienda();
    }
    generarTiendaEnemigo();
    
    renderizar();
    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    // 🧪 HUD en pausa: actualizar ronda/tracker y ranking sin avanzar reloj
    try { if (typeof window.actualizarTipoRonda === 'function') window.actualizarTipoRonda(); } catch (e) { }
    try { if (typeof window.actualizarRankingTorneo === 'function') window.actualizarRankingTorneo(); } catch (e) { }
    addConsoleMessage(`🎲 Ronda avanzada a ${fase}`, 'success');
}

function accionResetCompleto(forzar = false) {
    const sinConfirmar = (forzar === true);
    if (!sinConfirmar && !confirm('¿Resetear TODO el estado del juego? (tableros, oro, nivel, ronda)')) return;
    if (typeof combatiendo !== 'undefined' && combatiendo) {
        addConsoleMessage('⏳ Espera a que termine el combate para resetear', 'info');
        return;
    }

    // Retirar vista previa PvE si estaba activa (restaura rival/ronda antes del reset)
    if (window._creativoPveActivo === true || window.monstruoActual || window.enRondaPvE === true) {
        try { creativeLimpiarPve(true); } catch (eResetPve) { }
    }

    oro = 100;
    nivelJugador = 1;
    experiencia = 0;
    fase = 1;
    ronda = 1;
    vidaJugador = 50;
    racha = 0;
    victorias = 0;

    if (typeof enemyGold !== 'undefined') enemyGold = 100;
    if (typeof enemyLevel !== 'undefined') enemyLevel = 1;
    if (typeof enemyHealth !== 'undefined') enemyHealth = 50;
    if (typeof enemyWinStreak !== 'undefined') enemyWinStreak = 0;
    if (typeof enemyLossStreak !== 'undefined') enemyLossStreak = 0;
    if (typeof primerCombateRealizado !== 'undefined') primerCombateRealizado = false;
    if (typeof enemyPrimerCombateRealizado !== 'undefined') enemyPrimerCombateRealizado = false;

    // Devolver objetos al baúl antes de limpiar (incluye Zacian/Articuno)
    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] && !tablero[i].esZacian && !tablero[i].esArticuno) {
            if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(tablero[i], 'jugador');
        }
        tablero[i] = null;
    }
    for (let i = 0; i < banquillo.length; i++) {
        if (banquillo[i] && !banquillo[i].esZacian && !banquillo[i].esArticuno) {
            if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(banquillo[i], 'jugador');
        }
        banquillo[i] = null;
    }
    for (let i = 0; i < enemyBoard.length; i++) {
        if (enemyBoard[i] && !enemyBoard[i].esZacian && !enemyBoard[i].esArticuno) {
            if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(enemyBoard[i], 'enemigo');
        }
        enemyBoard[i] = null;
    }
    for (let i = 0; i < enemyBanquillo.length; i++) {
        if (enemyBanquillo[i] && !enemyBanquillo[i].esZacian && !enemyBanquillo[i].esArticuno) {
            if (typeof autoDevolverObjetosAlBaul === 'function') autoDevolverObjetosAlBaul(enemyBanquillo[i], 'enemigo');
        }
        enemyBanquillo[i] = null;
    }

    baulObjetos = [];
    if (typeof enemyBaulObjetos !== 'undefined') enemyBaulObjetos = [];
    tienda = [];
    if (typeof enemyTienda !== 'undefined') enemyTienda = [];
    if (typeof objetosEnTienda !== 'undefined') objetosEnTienda = [];
    if (typeof enemyObjetosEnTienda !== 'undefined') enemyObjetosEnTienda = [];
    window._rondaObjetosGenerada = null; window._rondaObjetosGeneradaInactivo = null;
    if (typeof tiendaRonda2Comprada !== 'undefined') tiendaRonda2Comprada = false;
    if (typeof objetoCompradoEstaRonda !== 'undefined') objetoCompradoEstaRonda = false;
    if (typeof enemyObjetoCompradoEstaRonda !== 'undefined') enemyObjetoCompradoEstaRonda = false;

    window._ultimaVictoriaJugador = undefined;
    window._ultimoDanoRecibidoJugador = 0;
    window._rankingResultadosListos = true;
    window._ultimoRivalCombatido = null;
    window.fearAuraStacks = 0;
    window.enemyFearAuraStacks = 0;

    // Limpiar invocaciones especiales
    if (typeof zacianUnidad !== 'undefined') zacianUnidad = null;
    if (typeof articunoUnidad !== 'undefined') articunoUnidad = null;
    if (typeof zacianNivel !== 'undefined') zacianNivel = 0;
    if (typeof articunoActivado !== 'undefined') articunoActivado = false;
    if (typeof articunoVisible !== 'undefined') articunoVisible = false;
    window.zacianEnemigoUnidad = null;
    window.articunoEnemigoUnidad = null;
    const zc = document.getElementById('zacianContainer');
    if (zc) zc.style.display = 'none';
    const ac = document.getElementById('articunoContainer');
    if (ac) ac.style.display = 'none';

    // Quitar restos visuales del último combate
    const cov = document.getElementById('combatOverlay');
    if (cov) { cov.style.display = 'none'; cov.className = 'combat-overlay'; }
    const post = document.getElementById('postCombateOverlay');
    if (post) { post.classList.remove('visible'); post.style.display = 'none'; }
    document.body.classList.remove('celebrando', 'combatiendo');
    document.querySelectorAll('.board-cell.muerto').forEach(cell => { cell.style.display = ''; });

    // 🗺️ Volver al terreno por defecto del laboratorio
    window._terrenoForzadoCreativo = null;
    if (typeof window.aplicarTerrenoActual === 'function') {
        try { window.aplicarTerrenoActual(window.rivalActual); } catch (eTerr) { }
    }

    aplicarSinergias();
    aplicarSinergiasEnemigo();
    renderizar();
    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof actualizarContadorRondaVisual === 'function') actualizarContadorRondaVisual();
    try { if (typeof window.actualizarTipoRonda === 'function') window.actualizarTipoRonda(); } catch (e) { }
    try { if (typeof window.actualizarRankingTorneo === 'function') window.actualizarRankingTorneo(); } catch (e) { }
    addConsoleMessage('🗑️ Sandbox reiniciado: tableros, oro, objetos y nivel a cero.', 'success');
}

// 🧪 Botón RESET del sandbox: sin confirm para poder repetir rápido.
window.resetSandbox = function() { accionResetCompleto(true); };


function accionCombatir() {
    if (combatiendo) {
        addConsoleMessage('⛔ Ya hay un combate en curso', 'error');
        return;
    }
    
    if (tablero.filter(u => u).length === 0) {
        addConsoleMessage('❌ No tienes Pokémon en el tablero', 'error');
        return;
    }
    
    cerrarPanelCreativo();
    setTimeout(() => {
        if (typeof combatir === 'function') combatir();
    }, 300);
}

// ============================================================
// 🆕 VISTA PREVIA DE MONSTRUO PvE POR RONDA (MODO CREATIVO)
// ------------------------------------------------------------
// Permite elegir una ronda PvE (1, 6, 12, 18) e invocar su monstruo
// en el tablero enemigo para verlo y probarlo (stats, escudo, terreno).
// ============================================================

function _pintarRivalEnPanel(rival) {
    try {
        const enemyNameEl = document.getElementById('enemyName');
        const enemyAvatarEl = document.getElementById('enemyAvatar');
        if (enemyNameEl) enemyNameEl.textContent = (rival && rival.nombre) ? rival.nombre : 'Rival (creativo)';
        if (enemyAvatarEl) {
            enemyAvatarEl.innerHTML = '';
            if (rival && !rival.esMonstruo && rival.avatar) {
                const img = document.createElement('img');
                img.src = `assets/avatars/rivales/${rival.avatar}.webp`;
                img.alt = rival.nombre || '';
                img.onerror = function () { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
                enemyAvatarEl.appendChild(img);
            } else if (rival && rival.esMonstruo) {
                enemyAvatarEl.textContent = '👾';
            } else {
                enemyAvatarEl.textContent = '👤';
            }
        }
    } catch (e) { }
}

function creativeInvocarPve(rondaPve) {
    if (window.modoCreativo !== true) return;
    if (typeof combatiendo !== 'undefined' && combatiendo) {
        addConsoleMessage('⛔ Espera a que termine el combate', 'error');
        const sel = document.getElementById('creativeSelectRondaPve');
        if (sel) sel.value = '';
        return;
    }
    const r = parseInt(rondaPve, 10);
    const cfg = (typeof MONSTRUOS_PVE !== 'undefined' && MONSTRUOS_PVE) ? MONSTRUOS_PVE[r] : null;
    if (!r || !cfg || typeof spawnearMonstruoPvE !== 'function') {
        addConsoleMessage(`❌ No hay monstruo PvE configurado para la ronda ${rondaPve}`, 'error');
        return;
    }

    // Guardar rival/ronda actuales solo la primera vez (para restaurarlos al quitar la vista previa)
    if (window._creativoPveActivo !== true) {
        window._rivalPrevioCreativoPve = window.rivalActual || null;
        window._fasePreviaCreativoPve = (typeof fase !== 'undefined') ? fase : 1;
        window._enemyLevelPrevioCreativoPve = (typeof enemyLevel !== 'undefined') ? enemyLevel : 1;
    }

    // Situar la ronda elegida para que todo lo que dependa de `fase`/`ronda` cuadre
    try { fase = r; ronda = r; } catch (e) { }

    // Activar la vista previa ANTES de spawnear para que `aplicarTerrenoActual`
    // no fuerce el terreno creativo y aplique el terreno propio del monstruo.
    // El terreno manual del selector se retira para respetar el del monstruo.
    window._terrenoForzadoCreativo = null;
    window._creativoPveActivo = true;
    const spawneado = spawnearMonstruoPvE(r, true);
    if (!spawneado) {
        window._creativoPveActivo = false;
        addConsoleMessage(`❌ No se pudo invocar el monstruo de la ronda ${r}`, 'error');
        return;
    }
    if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual);

    // Mostrar en consola los stats del monstruo (útil para rediseñarlo)
    try {
        const datosMon = (typeof POKEMON_MONSTRUOS !== 'undefined') ? POKEMON_MONSTRUOS : {};
        addConsoleMessage(`👾 PvE ronda ${r}: ${cfg.nombre}`, 'enemy');
        (cfg.unidades || []).forEach(u => {
            const pd = datosMon[u.pokemon];
            if (!pd) return;
            addConsoleMessage(
                `   📊 ${pd.nombre} (Nv ${u.nivel || 1}) · HP ${pd.hp} · Atq ${pd.ataque} · AtqEsp ${pd.spAttack} · Def ${pd.defense} · DefEsp ${pd.spDefense} · Vel ${pd.attackSpeed} · Rango ${pd.rangoAtaque}` +
                (u.escudoInicial ? ` · Escudo ${u.escudoInicial}` : ''),
                'info'
            );
        });
    } catch (eStats) { }

    // Refrescar interfaz (nombre, avatar, terreno del monstruo, ficha...)
    if (typeof actualizarSpriteRival === 'function') actualizarSpriteRival();
    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof actualizarContadorRondaVisual === 'function') actualizarContadorRondaVisual();
    if (typeof renderizar === 'function') renderizar();
    _pintarRivalEnPanel(window.rivalActual);
    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    addConsoleMessage('🧪 Vista previa PvE: pulsa COMBATIR para probarlo', 'info');
}

function creativeLimpiarPve(silencioso = false) {
    if (window.modoCreativo !== true) return;
    if (window._creativoPveActivo !== true && !window.monstruoActual && window.enRondaPvE !== true) return;

    window._creativoPveActivo = false;

    if (typeof limpiarMonstruoPvE === 'function') limpiarMonstruoPvE();

    // Restaurar ronda, nivel enemigo y rival previos
    if (typeof window._fasePreviaCreativoPve === 'number') {
        try { fase = window._fasePreviaCreativoPve; ronda = fase; } catch (e) { }
        window._fasePreviaCreativoPve = null;
    }
    if (typeof window._enemyLevelPrevioCreativoPve === 'number') {
        try { enemyLevel = window._enemyLevelPrevioCreativoPve; } catch (e) { }
        window._enemyLevelPrevioCreativoPve = null;
    }
    const rivalPrevio = window._rivalPrevioCreativoPve || null;
    window._rivalPrevioCreativoPve = null;

    if (rivalPrevio) {
        window.rivalActual = rivalPrevio;
    } else {
        window.rivalActual = {
            nombre: 'Rival (creativo)', avatar: 'rival', esMonstruo: false,
            estrategia: { tipos: [], clases: [], prioridad: [], descripcion: '' }, frases: {}
        };
    }

    if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual);
    if (typeof actualizarSpriteRival === 'function') actualizarSpriteRival();
    if (typeof actualizarInfoEnemigo === 'function') actualizarInfoEnemigo();
    if (typeof actualizarContadorRondaVisual === 'function') actualizarContadorRondaVisual();
    _pintarRivalEnPanel(window.rivalActual);
    if (typeof renderizar === 'function') renderizar();

    const selectRondaPve = document.getElementById('creativeSelectRondaPve');
    if (selectRondaPve) selectRondaPve.value = '';

    renderizarContenidoPanel();
    sincronizarAjustesCreativos();
    if (!silencioso) addConsoleMessage('🧹 Vista previa PvE retirada (rival creativo normal)', 'info');
}

// ============================================================
// INICIALIZAR MODO CREATIVO
// ============================================================

function initModoCreativo() {
    console.log('🧪 Inicializando modo creativo...');
    window.modoCreativo = true;
    document.body.classList.add('modo-creativo');
    window.CreativeMovLab?.iniciar();
    window._terrenoForzadoCreativo = null;
    window._velocidadCombateCreativo = 1;
    window._creativoPveActivo = false;
    window._rivalPrevioCreativoPve = null;
    window._fasePreviaCreativoPve = null;
    window._enemyLevelPrevioCreativoPve = null;

    // ?? Sandbox: fuera el monstruo PvE y el equipo enemigo inicial, para
    //    construir a mano contra quien quieras pelear.
    try {
        if (typeof limpiarMonstruoPvE === 'function') limpiarMonstruoPvE();
        window.enRondaPvE = false;
        window.monstruoActual = null;
        if (Array.isArray(window.enemyBoard)) window.enemyBoard.fill(null);
        if (Array.isArray(window.enemyBanquillo)) window.enemyBanquillo.fill(null);
        if (typeof renderizar === 'function') renderizar();
        // Nombre del panel rival neutro (antes quedaba "Emboscada Aipom");
        // se cambia DESPUES de renderizar para que no lo vuelva a pintar.
        const _nomEnemigo = document.getElementById('enemyName');
        if (_nomEnemigo) _nomEnemigo.textContent = 'Rival (creativo)';
    } catch (eLimpiar) { }

    if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();

    // 🧪 Mostrar el botón RESET solo en sandbox
    const btnResetSandbox = document.getElementById('btnResetSandbox');
    if (btnResetSandbox) btnResetSandbox.style.display = 'inline-flex';

    // 🧪 Boton LAB: abre/cierra el panel creativo (tambien en movil)
    const btnPanelCreative = document.getElementById('btnPanelCreative');
    if (btnPanelCreative) {
        btnPanelCreative.style.display = 'inline-flex';
        btnPanelCreative.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();
            togglePanelCreativo();
        };
        // 📱 En móvil el botón LAB pasa al dock lateral derecho, justo debajo
        // del botón ⚗ (Laboratorio · Pruebas de combate), con aspecto de
        // botón redondo del dock. Así la barra inferior solo lleva COMBATIR
        // y el banco queda centrado abajo como en una partida normal.
        const dockLateral = document.getElementById('dockLateral');
        const btnDockLab = document.getElementById('btnDockLaboratorio');
        if (dockLateral && btnPanelCreative.parentElement !== dockLateral) {
            btnPanelCreative.classList.add('dock-btn');
            dockLateral.insertBefore(btnPanelCreative, btnDockLab ? btnDockLab.nextSibling : null);
        }
    }

    // 🧪 En creativo se muestra el HUD normal (ranking a la izquierda,
    //    tiempo/ronda arriba y tracker central) pero en pausa.
    try {
        if (typeof window.detenerCronometroPartida === 'function') window.detenerCronometroPartida();
        const relojTxt = document.getElementById('partidaTimerValue');
        if (relojTxt) relojTxt.textContent = '00:00';
        if (typeof window.actualizarTipoRonda === 'function') window.actualizarTipoRonda();
        if (typeof window.actualizarRankingTorneo === 'function') window.actualizarRankingTorneo();
    } catch (eHud) { }
    _creativeAplicarBancoEnemigo();

            // 🆕 FIX: forzar el terreno creativo al entrar en Modo Creativo.
    // Usamos la función centralizada para que quede coherente.
    if (typeof window.aplicarTerrenoActual === 'function') {
        window.aplicarTerrenoActual(window.rivalActual);
    } else {
        document.body.style.setProperty('--terreno-actual', window.urlTerrenoActual('terreno-creativo.webp'));
    }
    console.log('🎨 Terreno forzado a creativo (Modo Creativo)');
    
    // ?? Reforzar la limpieza poco despues: init() puede terminar de montar
    //    la ronda (y el monstruo PvE) cuando ya estamos en creativo.
    [250, 900].forEach(function (ms) {
        setTimeout(function () {
            if (window.modoCreativo !== true) return;
            // No pisar una vista previa PvE que el jugador acabe de invocar
            if (window._creativoPveActivo === true) return;
            try {
                if (Array.isArray(window.enemyBoard)) window.enemyBoard.fill(null);
                if (Array.isArray(window.enemyBanquillo)) window.enemyBanquillo.fill(null);
                window.enRondaPvE = false;
                window.monstruoActual = null;
                if (typeof renderizar === 'function') renderizar();
                if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
                _creativeAplicarBancoEnemigo();
                const nomRef = document.getElementById('enemyName');
                if (nomRef) nomRef.textContent = 'Rival (creativo)';
            } catch (eReforzar) { }
        }, ms);
    });

    abrirPanelCreativo();
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'F1' && window.modoCreativo) {
            e.preventDefault();
            togglePanelCreativo();
        }
    });
    
    addConsoleMessage('🧪 MODO CREATIVO ACTIVADO - Pulsa F1 para abrir el panel', 'success');
}

// ============================================================
// EXPONER GLOBALMENTE
// ============================================================

window.abrirPanelCreativo = abrirPanelCreativo;
window.cerrarPanelCreativo = cerrarPanelCreativo;
window.togglePanelCreativo = togglePanelCreativo;
window.initModoCreativo = initModoCreativo;
window.creativeAñadirObjeto = creativeAñadirObjeto;
window.creativeInvocarPve = creativeInvocarPve;
window.creativeLimpiarPve = creativeLimpiarPve;
window.creativeAplicarTerreno = creativeAplicarTerreno;
window.creativeQuitarTerrenoForzado = creativeQuitarTerrenoForzado;
window.creativeListaTerrenos = creativeListaTerrenos;
window.creativeSeleccionarPokemon = creativeSeleccionarPokemon;
window.creativeAñadirSeleccionado = creativeAñadirSeleccionado;
window.creativeAñadirPokemon = creativeAñadirPokemon;
window.creativeGuardarComposicionActual = creativeGuardarComposicionActual;
window.creativeCargarComposicion = creativeCargarComposicion;
window.sincronizarAjustesCreativos = sincronizarAjustesCreativos;
