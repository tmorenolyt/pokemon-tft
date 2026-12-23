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
        btn.textContent = bancoEnemigoCreativoVisible ? '🎒 Banco enemigo: ON' : '🚫 Banco enemigo: OFF';
        btn.classList.toggle('activo', bancoEnemigoCreativoVisible);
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
    renderizarContenidoPanel();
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
        <div class="creative-modal">
            <div class="creative-header">
                <span class="creative-titulo">🧪 MODO CREATIVO - Laboratorio</span>
                <button class="creative-cerrar" id="creativeBtnCerrar">✕</button>
            </div>

            <!-- 🆕 SELECTOR DE RIVAL PARA LA IA -->
            <div class="creative-tabs" style="margin-top: 10px;">
                <select id="creativeSelectRival" class="creative-select" style="width: 100%; max-width: 300px; margin: 0 auto; display: block;">
                    <option value="">🤖 Rival Aleatorio (por defecto)</option>
                </select>
            </div>

            <!-- 🆕 SELECTOR DE RONDA PvE: invoca el monstruo de esa ronda para verlo/probarlo -->
            <div class="creative-tabs" style="margin-top: 8px;">
                <select id="creativeSelectRondaPve" class="creative-select" style="width: 100%; max-width: 300px; margin: 0 auto; display: block;">
                    <option value="">👾 Ronda PvE: ninguna (rival normal)</option>
                    ${htmlOpcionesRondasPve()}
                </select>
            </div>

            <!-- 🎒 Mostrar / ocultar el banco enemigo en el laboratorio -->
            <div class="creative-tabs" style="margin-top: 8px;">
                <button type="button" class="creative-btn" id="creativeBtnBancoEnemigo" style="max-width: 300px; margin: 0 auto;">🎒 Banco enemigo: ON</button>
            </div>

            <div class="creative-tabs">
                <button class="creative-tab active" data-tab="pokemon">🐾 Mi Pokémon</button>
                <button class="creative-tab" data-tab="enemigo">👹 Enemigo</button>
                <button class="creative-tab" data-tab="objetos">📦 Objetos</button>
            </div>

            <div class="creative-contenido" id="creativeContenido">
                <!-- El contenido se rellena por JS -->
            </div>

            <div class="creative-acciones">
                <div class="creative-acciones-titulo">⚡ ACCIONES RÁPIDAS</div>
                <div class="creative-acciones-grid">
                    <button class="creative-btn" id="creativeBtn3Estrellas">⭐ Poner 3★</button>
                    <button class="creative-btn" id="creativeBtnLimpiar">🧹 Limpiar todo</button>
                    <button class="creative-btn" id="creativeBtnOro">💰 +100 oro</button>
                    <button class="creative-btn" id="creativeBtnNivelMax">⬆️ Nivel máximo</button>
                    <button class="creative-btn" id="creativeBtnRonda">🎲 Ronda +1</button>
                    <button class="creative-btn" id="creativeBtnReset">🗑️ Reset completo</button>
                </div>
            </div>

            <div class="creative-footer">
                <button class="creative-btn-combatir" id="creativeBtnCombatir">▶️ COMBATIR</button>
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
    document.getElementById('creativeBtn3Estrellas')?.addEventListener('click', accionPoner3Estrellas);
    document.getElementById('creativeBtnLimpiar')?.addEventListener('click', accionLimpiarTodo);
    document.getElementById('creativeBtnOro')?.addEventListener('click', accionDarOro);
    document.getElementById('creativeBtnNivelMax')?.addEventListener('click', accionNivelMaximo);
    document.getElementById('creativeBtnRonda')?.addEventListener('click', accionAvanzarRonda);
    document.getElementById('creativeBtnBancoEnemigo')?.addEventListener('click', window.creativeToggleBancoEnemigo);
    document.getElementById('creativeBtnReset')?.addEventListener('click', () => accionResetCompleto(false));
    document.getElementById('creativeBtnCombatir')?.addEventListener('click', accionCombatir);
    
        document.querySelectorAll('.creative-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.creative-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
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
            
            html += `
                <div class="creative-card cost-${coste}" data-nombre="${p.nombre}" data-destino="${destino}">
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
                const nombre = this.dataset.nombre;
                creativeAñadirPokemon(nombre, destino);
            });
        });
    }
}

// ============================================================
// AÑADIR POKÉMON AL TABLERO
// ============================================================

function creativeAñadirPokemon(nombrePokemon, destino) {
    if (combatiendo) {
        addConsoleMessage('⛔ No puedes añadir Pokémon durante el combate', 'error');
        return;
    }
    
    const data = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
        .find(p => p.nombre === nombrePokemon);
    
    if (!data) {
        addConsoleMessage(`❌ No se encontró ${nombrePokemon}`, 'error');
        return;
    }
    
    const listaTablero = destino === 'jugador' ? tablero : enemyBoard;
    const listaBanquillo = destino === 'jugador' ? banquillo : enemyBanquillo;
    const maxUnidades = destino === 'jugador' 
        ? (typeof maxUnidadesTablero === 'function' ? maxUnidadesTablero() : 6)
        : (typeof maxEnemyUnits === 'function' ? maxEnemyUnits() : 6);
    
    let hueco = -1;
    const ocupadasTablero = listaTablero.filter(u => u).length;
    
    if (ocupadasTablero < maxUnidades) {
        hueco = listaTablero.findIndex(x => x === null);
    }
    
        // 🆕 FIX: si el Pokémon es una evolución (base: false), forzar nivel 2★
    // para evitar que las fusiones salten niveles (Charmeleon 1★ → Charizard 2★).
    // Los Pokémon base siguen entrando a 1★ como antes.
    const esEvolucion = (data.base === false);
    const nivelInicial = esEvolucion ? 2 : 1;

    if (hueco === -1) {
        hueco = listaBanquillo.findIndex(x => x === null);
        if (hueco === -1) {
            addConsoleMessage(`❌ No hay espacio en tablero ni banquillo`, 'error');
            return;
        }
        const unidad = new Unidad(data, nivelInicial, data.id, data.coste);
        unidad.equipo = destino === 'jugador' ? 'player' : 'enemy';
        if (nivelInicial >= 2) {
            unidad.movSecundarioDesbloqueado = true;
        }
        listaBanquillo[hueco] = unidad;
        addConsoleMessage(`✅ ${nombrePokemon} ${nivelInicial}★ añadido al banquillo (${destino})`, 'success');
    } else {
        const unidad = new Unidad(data, nivelInicial, data.id, data.coste);
        unidad.equipo = destino === 'jugador' ? 'player' : 'enemy';
        if (nivelInicial >= 2) {
            unidad.movSecundarioDesbloqueado = true;
        }
        listaTablero[hueco] = unidad;
        addConsoleMessage(`✅ ${nombrePokemon} ${nivelInicial}★ añadido al tablero (${destino})`, 'success');
    }
    
    if (destino === 'jugador') {
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
    } else {
        if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
    }
    
    if (typeof renderizar === 'function') renderizar();
    renderizarContenidoPanel();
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
    addConsoleMessage(`💰 +100 oro (total: ${oro})`, 'success');
}

function accionNivelMaximo() {
    nivelJugador = CONFIG.NIVEL_MAXIMO;
    if (typeof enemyLevel !== 'undefined') enemyLevel = CONFIG.NIVEL_MAXIMO;
    experiencia = 0;
    
    actualizarInfoJugador();
    actualizarInfoEnemigo();
    renderizarContenidoPanel();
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

    aplicarSinergias();
    aplicarSinergiasEnemigo();
    renderizar();
    renderizarContenidoPanel();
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
    if (!silencioso) addConsoleMessage('🧹 Vista previa PvE retirada (rival creativo normal)', 'info');
}

// ============================================================
// INICIALIZAR MODO CREATIVO
// ============================================================

function initModoCreativo() {
    console.log('🧪 Inicializando modo creativo...');
    window.modoCreativo = true;
    document.body.classList.add('modo-creativo');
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
        document.body.style.setProperty('--terreno-actual', `url('../assets/backgrounds/terreno-creativo.webp')`);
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
