// ============================================================
// DRAG & DROP ESTILO SOLITARIO - v19 (FIX drag de objetos)
// ============================================================
// v19:
//   - FIX: el pointerdown sobre el CONTENEDOR de objetos equipados
//     (.objetos-equipados) ya NO arrastra el Pokémon. Antes, si
//     pulsabas en el hueco/padding entre iconos, el evento burbujeaba
//     a la celda y dragDrop.js arrastraba la unidad.
//   - FIX: se ignoran también los pointerdown dentro de
//     .objetos-equipados aunque el target sea el contenedor.
//
// v18:
//   - SHINY en el fantasma del drag
//   - El sprite de la celda origen mira a la DERECHA durante el drag
// ============================================================

(function () {
    'use strict';

    const AZUL       = '#67bed9';
    const AZUL_RGB   = '103, 190, 217';
    const BEIGE      = '#e1d0ab';
    const BEIGE_RGB  = '225, 208, 171';
    const ROJO       = '#ef4444';
    const ROJO_RGB   = '239, 68, 68';

    const RANGO_CUBRE_TODO = 11;

    const dragState = {
        activo: false,
        tipoOrigen: null,
        indiceOrigen: null,
        unidad: null,
        celdaOrigen: null,
        fantasma: null,
        offsetX: 0,
        offsetY: 0,
        startX: 0,
        startY: 0,
        umbralSuperado: false,
        pointerId: null,
        coloresAplicados: false,
        indiceHover: null,
        celdaMarcada: null,
        // 🚀 Casilla marcada como destino inválido (para no recorrer todas
        // las casillas del tablero en cada cambio de hover)
        celdaInvalida: null,
        // 🚀 Rendimiento del drag: hit-test una vez por celda, no por frame
        hoverClave: null,
        rafPendiente: null,
        punteroX: 0,
        punteroY: 0,
        escalaFantasma: 1,
        // 🃏 Inclinación estilo Solitario (según la velocidad horizontal)
        rot: 0,
        ultimoX: 0,
        ultimoT: 0,
        btnVenderRects: null,
        grabX: null,
        grabY: null,
        origenW: 0,
        origenH: 0,
        origenRect: null,
        ghostX: 0,
        ghostY: 0,
        ghostDesacoplado: false,
    };

    // Umbral corto: la carta "despega" casi al instante (antes 6 px, que con
    // movimientos lentos se notaba como un pequeño enganche).
    const UMBRAL_DRAG = 3;

    // ============================================================
    // HELPERS
    // ============================================================

    function _spriteMiraDerechaSafe(spriteId) {
        if (typeof window._spriteMiraDerecha === 'function') {
            try {
                return window._spriteMiraDerecha(spriteId);
            } catch (e) {
                return false;
            }
        }
        return false;
    }

    function _getSpriteScaleSafe(spriteId) {
        if (typeof getSpriteScale === 'function') {
            try { return getSpriteScale(spriteId); } catch (e) {}
        }
        return 1;
    }

    function _getSpriteOffsetXSafe(spriteId) {
        if (typeof getSpriteOffsetX === 'function') {
            try { return getSpriteOffsetX(spriteId); } catch (e) {}
        }
        return '0px';
    }

    function puedeArrastrar(tipo, indice) {
        if (typeof combatiendo !== 'undefined' && combatiendo) {
            return tipo === 'banquillo';
        }
        if (tipo === 'enemigo' || tipo === 'enemigoBanquillo') {
            return !!window.modoCreativo;
        }
        return tipo === 'tablero' || tipo === 'banquillo';
    }

    function obtenerUnidadDe(tipo, indice) {
        if (tipo === 'tablero') return tablero[indice] || null;
        if (tipo === 'banquillo') return banquillo[indice] || null;
        if (tipo === 'enemigo') return enemyBoard[indice] || null;
        if (tipo === 'enemigoBanquillo') return enemyBanquillo[indice] || null;
        return null;
    }

    function esDestinoValido(tipoOrigen, tipoDestino) {
        // Durante el combate solo se puede reorganizar el banquillo.
        if (typeof combatiendo !== 'undefined' && combatiendo) {
            return tipoOrigen === 'banquillo' && tipoDestino === 'banquillo';
        }

        const origenJugador = tipoOrigen === 'tablero' || tipoOrigen === 'banquillo';
        const destinoJugador = tipoDestino === 'tablero' || tipoDestino === 'banquillo';
        const origenEnemigo = tipoOrigen === 'enemigo' || tipoOrigen === 'enemigoBanquillo';
        const destinoEnemigo = tipoDestino === 'enemigo' || tipoDestino === 'enemigoBanquillo';

        if ((origenJugador && destinoEnemigo) || (origenEnemigo && destinoJugador)) {
            return false;
        }
        if (destinoEnemigo && !window.modoCreativo) {
            return false;
        }
        return true;
    }

    function bloquearClicksGlobales(ms) {
        if (document.body.dataset.dragBlockClicks === '1') return;
        document.body.dataset.dragBlockClicks = '1';

        const blocker = function (e) {
            e.stopPropagation();
            e.preventDefault();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        };

        // 🚀 Solo se bloquea el CLICK sintético posterior al drag. Antes también
        // se bloqueaban pointerdown/pointerup: tras soltar una unidad no se
        // podía empezar a arrastrar otra en 250 ms (parecía que el juego se
        // quedaba congelado).
        document.addEventListener('click', blocker, true);

        setTimeout(() => {
            document.removeEventListener('click', blocker, true);
            delete document.body.dataset.dragBlockClicks;
        }, ms);
    }

    window.bloquearClicksGlobales = bloquearClicksGlobales;

    // Pinta el alcance de una unidad como si estuviera en `indiceBase` del
    // tablero del jugador (beige = dentro del alcance, azul = fuera).
    function _pintarRangoDesde(indiceBase, unidad) {
        let rango = 1;
        if (typeof obtenerRangoAtaque === 'function') rango = obtenerRangoAtaque(unidad);
        const rangoCubreTodo = (rango >= RANGO_CUBRE_TODO);

        document.querySelectorAll('#playerBoard .board-cell:not(.drag-ghost)').forEach((cell, i) => {
            if (i === indiceBase) return;
            let enRango = rangoCubreTodo;
            if (!rangoCubreTodo && typeof estaEnRango === 'function') {
                enRango = estaEnRango(indiceBase, i, rango);
            }
            if (enRango) {
                cell.style.setProperty('outline', '3px solid ' + BEIGE, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 25px rgba(' + BEIGE_RGB + ', 0.5), inset 0 0 25px rgba(' + BEIGE_RGB + ', 0.12)',
                    'important');
            } else {
                cell.style.setProperty('outline', '3px solid ' + AZUL, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 25px rgba(' + AZUL_RGB + ', 0.4), inset 0 0 25px rgba(' + AZUL_RGB + ', 0.10)',
                    'important');
            }
        });

        document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost)').forEach((cell, i) => {
            let enRango = rangoCubreTodo;
            if (!rangoCubreTodo && typeof estaEnRangoEntreTableros === 'function') {
                enRango = estaEnRangoEntreTableros(indiceBase, i, rango);
            }
            if (enRango) {
                cell.style.setProperty('outline', '3px solid ' + BEIGE, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 25px rgba(' + BEIGE_RGB + ', 0.5), inset 0 0 25px rgba(' + BEIGE_RGB + ', 0.12)',
                    'important');
            } else {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
            }
        });
    }

    function aplicarColoresDeSeleccion(tipoOrigen, indiceOrigen, unidad, indiceHover, esHover) {
        if (indiceHover === undefined) indiceHover = null;
        if (esHover === undefined) esHover = false;

        limpiarColoresDeSeleccion();

        const indiceBase = (indiceHover !== null) ? indiceHover : indiceOrigen;

        if (tipoOrigen === 'tablero') {
            let rango = 1;
            if (typeof obtenerRangoAtaque === 'function') {
                rango = obtenerRangoAtaque(unidad);
            }

            const rangoCubreTodo = (rango >= RANGO_CUBRE_TODO);

            document.querySelectorAll('#playerBoard .board-cell:not(.drag-ghost)').forEach((cell, i) => {
                if (i === indiceBase) return;

                let enRango = rangoCubreTodo;
                if (!rangoCubreTodo && typeof estaEnRango === 'function') {
                    enRango = estaEnRango(indiceBase, i, rango);
                }

                if (enRango) {
                    cell.style.setProperty('outline', '3px solid ' + BEIGE, 'important');
                    cell.style.setProperty('outline-offset', '-3px', 'important');
                    cell.style.setProperty('box-shadow',
                        '0 0 25px rgba(' + BEIGE_RGB + ', 0.5), inset 0 0 25px rgba(' + BEIGE_RGB + ', 0.12)',
                        'important');
                } else {
                    cell.style.setProperty('outline', '3px solid ' + AZUL, 'important');
                    cell.style.setProperty('outline-offset', '-3px', 'important');
                    cell.style.setProperty('box-shadow',
                        '0 0 25px rgba(' + AZUL_RGB + ', 0.4), inset 0 0 25px rgba(' + AZUL_RGB + ', 0.10)',
                        'important');
                }
            });

            document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost)').forEach((cell, i) => {
                let enRango = rangoCubreTodo;
                if (!rangoCubreTodo && typeof estaEnRangoEntreTableros === 'function') {
                    enRango = estaEnRangoEntreTableros(indiceBase, i, rango);
                }

                if (enRango) {
                    cell.style.setProperty('outline', '3px solid ' + BEIGE, 'important');
                    cell.style.setProperty('outline-offset', '-3px', 'important');
                    cell.style.setProperty('box-shadow',
                        '0 0 25px rgba(' + BEIGE_RGB + ', 0.5), inset 0 0 25px rgba(' + BEIGE_RGB + ', 0.12)',
                        'important');
                } else {
                    cell.style.removeProperty('outline');
                    cell.style.removeProperty('outline-offset');
                    cell.style.removeProperty('box-shadow');
                }
            });

            // 🖱️ Al pasar el ratón (hover) NO se marcan las casillas del banco;
            // solo al ARRASTRAR se resalta el banco como posible destino.
            // El banco NO se marca al mover una unidad del tablero:
            // solo se resalta el tablero (y la casilla destino en amarillo).
            document.querySelectorAll('#banquilloGrid .bank-cell').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
                cell.style.removeProperty('background');
            });
        }

        if (tipoOrigen === 'banquillo') {
            // Solo se marca el TABLERO. Si el cursor esta sobre una casilla
            // del tablero, se muestra el ALCANCE como si el Pokemon ya
            // estuviera colocado ahi.
            if (indiceHover !== null) {
                _pintarRangoDesde(indiceHover, unidad);
            } else {
                document.querySelectorAll('#playerBoard .board-cell:not(.drag-ghost)').forEach(cell => {
                    cell.style.setProperty('outline', '3px solid ' + AZUL, 'important');
                    cell.style.setProperty('outline-offset', '-3px', 'important');
                    cell.style.setProperty('box-shadow',
                        '0 0 25px rgba(' + AZUL_RGB + ', 0.5), inset 0 0 25px rgba(' + AZUL_RGB + ', 0.12)',
                        'important');
                });
                document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost)').forEach(cell => {
                    cell.style.removeProperty('outline');
                    cell.style.removeProperty('outline-offset');
                    cell.style.removeProperty('box-shadow');
                });
            }
            document.querySelectorAll('#banquilloGrid .bank-cell').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
            });
            document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost), #enemyBanquilloGrid .bank-cell:not(.drag-ghost)').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
            });
        }

        if (tipoOrigen === 'enemigo') {
            document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost)').forEach((cell, i) => {
                if (i === indiceBase) return;
                cell.style.setProperty('outline', '3px solid ' + ROJO, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 25px rgba(' + ROJO_RGB + ', 0.4), inset 0 0 25px rgba(' + ROJO_RGB + ', 0.10)',
                    'important');
            });
            document.querySelectorAll('#enemyBanquilloGrid .bank-cell').forEach(cell => {
                cell.style.setProperty('outline', '3px solid ' + ROJO, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 20px rgba(' + ROJO_RGB + ', 0.3), inset 0 0 20px rgba(' + ROJO_RGB + ', 0.08)',
                    'important');
            });
            document.querySelectorAll('#playerBoard .board-cell:not(.drag-ghost), #banquilloGrid .bank-cell:not(.drag-ghost)').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
                cell.style.removeProperty('background');
            });
        }

        if (tipoOrigen === 'enemigoBanquillo') {
            document.querySelectorAll('#enemigoBoard .board-cell:not(.drag-ghost)').forEach(cell => {
                cell.style.setProperty('outline', '3px solid ' + ROJO, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 25px rgba(' + ROJO_RGB + ', 0.5), inset 0 0 25px rgba(' + ROJO_RGB + ', 0.12)',
                    'important');
            });
            document.querySelectorAll('#enemyBanquilloGrid .bank-cell').forEach(cell => {
                cell.style.setProperty('outline', '3px solid ' + ROJO, 'important');
                cell.style.setProperty('outline-offset', '-3px', 'important');
                cell.style.setProperty('box-shadow',
                    '0 0 20px rgba(' + ROJO_RGB + ', 0.3), inset 0 0 20px rgba(' + ROJO_RGB + ', 0.08)',
                    'important');
            });
        }

        dragState.coloresAplicados = true;
    }

    function limpiarColoresDeSeleccion() {
        document.querySelectorAll(
            '#playerBoard .board-cell, #enemigoBoard .board-cell, ' +
            '#banquilloGrid .bank-cell, #enemyBanquilloGrid .bank-cell'
        ).forEach(cell => {
            cell.style.removeProperty('outline');
            cell.style.removeProperty('outline-offset');
            cell.style.removeProperty('box-shadow');
        });
        dragState.coloresAplicados = false;
    }

    function posicionarBotonVenderDrag() {
        const btn = document.getElementById('btnVenderDrag');
        const btnIzq = document.getElementById('btnVenderDragIzq');

        // 🛒 El botón de vender OCUPA EL SITIO del botón de la tienda:
        // mismo tamaño y misma posición (la tienda se oculta al arrastrar).
        const tienda = document.getElementById('btnAbrirTiendaAccion');
        const actionBar = document.querySelector('.action-bar');
        const ancla = (tienda && tienda.getBoundingClientRect().width > 0) ? tienda : actionBar;
        if (!ancla) return;

        const rect = ancla.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        if (btn && btn.style.display !== 'none') {
            btn.style.left = rect.left + 'px';
            btn.style.top = rect.top + 'px';
            btn.style.width = rect.width + 'px';
            btn.style.height = rect.height + 'px';
        }

        // 🛒 Gemelo a la IZQUIERDA del banco: se coloca a la MISMA distancia
        // del banco que el de la derecha (la que hay entre la tienda y el
        // banco). Si ahí pisara el botón de COMPRAR XP, se centra en el hueco
        // libre o se pone a la izquierda del XP; si no cupiera de ninguna
        // forma (pantallas muy estrechas) se queda solo el de la derecha.
        if (btnIzq && btnIzq.dataset.puede === '1') {
            const banco = document.querySelector('.side-column-player .bank-container-player');
            const rBanco = banco ? banco.getBoundingClientRect() : null;
            const xp = document.getElementById('btnAdelantarNivel');
            const rXp = xp ? xp.getBoundingClientRect() : null;
            const csXp = xp ? getComputedStyle(xp) : null;
            // Solo cuenta el botón de XP si de verdad se ve (en la ronda 1
            // está oculto y no debe empujar el botón de vender).
            const xpVisible = !!(xp && rXp && rXp.width > 0 && csXp &&
                csXp.visibility !== 'hidden' &&
                csXp.display !== 'none' &&
                Number(csXp.opacity || 1) > 0.05);

            let left = null;

            if (rBanco && rBanco.width > 0) {
                const separacion = Math.max(0, rect.left - rBanco.right);
                const simetrica = rBanco.left - separacion - rect.width;
                const chocaXp = xpVisible && simetrica < rXp.right && (simetrica + rect.width) > rXp.left;

                if (!chocaXp && simetrica >= 8) {
                    left = simetrica;
                } else if (xpVisible) {
                    const hueco = rBanco.left - rXp.right;
                    if (hueco >= rect.width + 2) {
                        left = rXp.right + (hueco - rect.width) / 2;
                    } else if (rXp.left - 10 - rect.width >= 8) {
                        left = rXp.left - 10 - rect.width;
                    }
                } else {
                    left = Math.max(8, simetrica);
                }
            } else {
                left = Math.max(8, rect.left - rect.width - 10);
            }

            if (left === null) {
                btnIzq.style.display = 'none';
            } else {
                btnIzq.style.display = 'flex';
                btnIzq.style.left = left + 'px';
                btnIzq.style.top = rect.top + 'px';
                btnIzq.style.width = rect.width + 'px';
                btnIzq.style.height = rect.height + 'px';
            }
        }
    }

    function mostrarBotonVenderDrag(tipoOrigen, unidad) {
        const btn = document.getElementById('btnVenderDrag');
        const btnIzq = document.getElementById('btnVenderDragIzq');
        if (!btn) return;

        const esJugador = tipoOrigen === 'tablero' || tipoOrigen === 'banquillo';
        // 🚫 Ronda 1 (sin tienda): todavía no se puede vender, así que al
        // arrastrar no deben salir los botones de vender.
        const enRonda1 = document.body.classList.contains('ronda-sin-tienda') ||
            (typeof fase !== 'undefined' && fase <= 1 &&
                window.modoCreativo !== true && window.modoTutorial !== true);
        const esVendible = esJugador && unidad && !unidad.esZacian && !enRonda1;
        // 🆕 El gemelo de la izquierda en escritorio y en móvil con el banco
        // horizontal (mismo diseño que en PC).
        const conGemelo = window.innerWidth >= 1101 ||
            document.body.classList.contains('bancos-horizontal-movil');

        if (!esVendible) {
            btn.style.display = 'none';
            if (btnIzq) btnIzq.style.display = 'none';
            mostrarTiendaVender(false);
            return;
        }

        const costeBase = unidad.costeOriginal || (unidad.pokemon && unidad.pokemon.coste) || 1;
        let multiplicador = 1;
        if (unidad.nivel === 2) multiplicador = 3;
        else if (unidad.nivel === 3) multiplicador = 9;

        const precio = costeBase * multiplicador;

        document.querySelectorAll('[data-vender-precio]').forEach(el => {
            el.textContent = precio;
        });

        btn.style.display = 'flex';
        btn.classList.remove('drag-hover');
        btn.classList.remove('drag-invalido');
        if (btnIzq) {
            btnIzq.dataset.puede = conGemelo ? '1' : '0';
            btnIzq.style.display = conGemelo ? 'flex' : 'none';
            btnIzq.classList.remove('drag-hover');
            btnIzq.classList.remove('drag-invalido');
        }

        // 🔁 Solo la tienda desaparece mientras arrastras: en su sitio queda
        // el de vender. El botón de XP se queda visible siempre.
        mostrarTiendaVender(true);
        posicionarBotonVenderDrag();
        cachearRectsVender();

        // 🔁 El botón de XP ajusta su escala/posición en el frame siguiente
        // (js/ui/botonXP.js). Se vuelve a colocar el gemelo después para
        // respetar su hueco definitivo.
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(function () {
                if (!dragState.activo) return;
                posicionarBotonVenderDrag();
                cachearRectsVender();
            });
        }
    }

    // 📐 Cachear los rectángulos: durante el arrastre no cambian, así no se
    // pide layout en cada frame para saber si el cursor está encima.
    function cachearRectsVender() {
        const rects = [];
        ['btnVenderDrag', 'btnVenderDragIzq'].forEach(id => {
            const el = document.getElementById(id);
            if (!el || el.style.display === 'none') return;
            const r = el.getBoundingClientRect();
            rects.push({ id: el.id, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        });
        dragState.btnVenderRects = rects;
    }

    // 🛒 Oculta (visibility) el botón de la tienda mientras se vende, para
    // que el de vender lo sustituya sin mover nada de la barra.
    function mostrarTiendaVender(ocultar) {
        const tienda = document.getElementById('btnAbrirTiendaAccion');
        if (tienda) tienda.classList.toggle('tienda-oculta-vender', !!ocultar);
    }

    function ocultarBotonVenderDrag() {
        dragState.btnVenderRects = null;
        ['btnVenderDrag', 'btnVenderDragIzq'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.style.display = 'none';
            el.classList.remove('drag-hover');
            el.classList.remove('drag-invalido');
        });
        mostrarTiendaVender(false);
    }

    function getBotonVenderSobre(e) {
        const rects = dragState.btnVenderRects;
        if (!rects) return null;
        for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            if (e.clientX >= r.left && e.clientX <= r.right &&
                e.clientY >= r.top && e.clientY <= r.bottom) {
                return document.getElementById(r.id);
            }
        }
        return null;
    }

    // ============================================================
    // CLON DE LA CARTA / FANTASMA DE ARRASTRE
    // ============================================================

    // 🚀 Mueve el fantasma con transform (lo resuelve el compositor) en vez
    // de `left/top` (que obliga a recalcular layout en cada frame).
    function _moverFantasma(x, y) {
        const g = dragState.fantasma;
        if (!g) return;
        dragState.ghostX = x;
        dragState.ghostY = y;
        g.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
    }

    // Copia los estilos calculados de la carta a estilos inline. Así el clon
    // conserva exactamente su aspecto aunque salga de la rejilla para animar
    // el encaje o la vuelta al origen (moverUnidad repinta las casillas).
    function _copiarEstilosComputados(root) {
        // El banco usa reglas !important ligadas a #banquilloGrid. Conservar
        // su aspecto al salir del contenedor sin recalcular por cada frame.
        const banco = root.classList.contains('bank-cell');
        const estilos = [];
        const nodos = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
        for (let ni = 0; ni < nodos.length; ni++) {
            const nodo = nodos[ni];
            if (!nodo || nodo.nodeType !== 1) continue;
            const cs = getComputedStyle(nodo);
            const partes = [];
            for (let i = 0; i < cs.length; i++) {
                const prop = cs[i];
                if (prop.startsWith('--')) continue;
                if (prop === 'transition' || prop.startsWith('transition-')) continue;
                if (prop === 'animation' || prop.startsWith('animation-')) continue;
                if (ni === 0 && prop === 'transform') continue;
                const valor = cs.getPropertyValue(prop);
                if (valor) {
                    const fijar = banco && (ni > 0 || /^(background|border|padding|width|height|min-|max-|box-sizing)/.test(prop));
                    partes.push(prop + ':' + valor + (fijar ? ' !important' : ''));
                }
            }
            estilos[ni] = partes.join(';');
        }
        // Leer el árbol completo antes de modificarlo. Los hijos conservan
        // los estilos heredados y no se fuerza un recálculo por cada nodo.
        for (let ni = 0; ni < nodos.length; ni++) {
            const nodo = nodos[ni];
            if (estilos[ni] === undefined) continue;
            nodo.style.cssText = estilos[ni];
            if (ni > 0) nodo.style.setProperty('pointer-events', 'none', 'important');
        }
    }

    // Saca el clon de la rejilla y lo cuelga de body con los estilos ya
    // congelados. Así sobrevive al repintado de moverUnidad() y puede animar.
    function _desacoplarFantasma(ghost) {
        if (!ghost || ghost.dataset.dragDesacoplado === '1') return;
        // Al soltar antes del primer frame no congelar un clon oculto.
        ghost.classList.remove('ghost-pendiente');
        const x = dragState.ghostX;
        const y = dragState.ghostY;
        _copiarEstilosComputados(ghost);
        ghost.style.position = 'fixed';
        ghost.style.left = '0';
        ghost.style.top = '0';
        ghost.style.margin = '0';
        ghost.style.zIndex = '100001';
        if (ghost.classList.contains('bank-cell') && dragState.origenRect) {
            ghost.style.setProperty('box-sizing', 'border-box', 'important');
            ghost.style.setProperty('width', dragState.origenRect.width + 'px', 'important');
            ghost.style.setProperty('height', dragState.origenRect.height + 'px', 'important');
        }
        ghost.style.pointerEvents = 'none';
        ghost.style.opacity = '1';
        ghost.style.visibility = 'visible';
        ghost.style.transition = 'none';
        ghost.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
        ghost.style.transformOrigin = 'center center';
        ghost.style.willChange = 'transform';
        ghost.style.setProperty('box-shadow', 'var(--drag-carta-sombra)', 'important');
        ghost.style.setProperty('pointer-events', 'none', 'important');
        ghost.dataset.dragDesacoplado = '1';
        document.body.appendChild(ghost);
        dragState.ghostDesacoplado = true;
    }

    // 🛬 Encaje sin escala ni rebotes. La ficha ya está colocada: el clon
    // viaja hasta la casilla y se funde. 120 ms normal, 180 ms en intercambio.
    function _encajarFantasma(celOrRect, ghost, duracion) {
        if (!celOrRect || !ghost) return;
        let r = null;
        if (typeof celOrRect.getBoundingClientRect === 'function') {
            r = celOrRect.getBoundingClientRect();
        } else if (typeof celOrRect.left === 'number') {
            r = celOrRect;
        }
        if (!r || !(r.width > 0) || !(r.height > 0)) {
            try { ghost.remove(); } catch (e) { }
            return;
        }
        _desacoplarFantasma(ghost);
        const ancho = ghost.offsetWidth || r.width;
        const alto = ghost.offsetHeight || r.height;
        const x = r.left + (r.width - ancho) / 2;
        const y = r.top + (r.height - alto) / 2;
        const ms = Math.max(80, duracion || 120);
        const fadeMs = Math.max(50, Math.round(ms * 0.55));
        const fadeDelay = Math.max(0, ms - fadeMs);
        void ghost.offsetWidth;
        ghost.style.transition =
            'transform ' + ms + 'ms cubic-bezier(0.22, 1, 0.36, 1), ' +
            'opacity ' + fadeMs + 'ms ease-out ' + fadeDelay + 'ms';
        ghost.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
        ghost.style.opacity = '0';
        setTimeout(function () {
            try { ghost.remove(); } catch (e) { }
        }, ms + 12);
    }

    // ↩️ Soltar fuera de una casilla o en destino inválido: vuelve suavemente
    // a la casilla de origen y se funde con la carta real.
    function _devolverFantasmaAlOrigen(ghost) {
        if (!ghost) return;
        const r = dragState.origenRect;
        if (!r || !(r.width > 0) || !(r.height > 0)) {
            try { ghost.remove(); } catch (e) { }
            return;
        }
        _desacoplarFantasma(ghost);
        const ms = 180;
        void ghost.offsetWidth;
        ghost.style.transition =
            'transform ' + ms + 'ms cubic-bezier(0.2, 0.8, 0.2, 1), ' +
            'opacity 110ms ease-out 70ms';
        ghost.style.transform = 'translate3d(' + r.left + 'px, ' + r.top + 'px, 0)';
        ghost.style.opacity = '0';
        setTimeout(function () {
            try { ghost.remove(); } catch (e) { }
        }, ms + 12);
    }

    function crearFantasma(unidad, e, soloConstruir) {
        const celdaOrigen = dragState.celdaOrigen;
        if (!celdaOrigen) return;

        const rect = celdaOrigen.getBoundingClientRect();
        // Tamaño exacto de la casilla, incluso en móvil (donde puede ser < 40 px).
        const anchoFantasma = rect.width > 0 ? rect.width : 40;
        const altoFantasma = rect.height > 0 ? rect.height : 40;

        // 🃏 Clon real de la casilla: hereda el diseño exacto de la carta
        // (fondo, borde, sprite, nombre, barras, estrellas, sinergias y objetos).
        const ghost = celdaOrigen.cloneNode(true);
        ghost.classList.remove(
            'drag-origen', 'selected', 'drag-over', 'drag-over-valida',
            'drag-over-intercambio', 'drag-over-invalida',
            'evolucionando', 'mejora', 'evolucion'
        );
        ghost.classList.add('drag-ghost', 'drag-clon');
        ghost.removeAttribute('id');
        ghost.removeAttribute('data-drag-enganchado');
        // El renderizador no debe reutilizar el IMG de un clon como unidad real.
        ghost.removeAttribute('data-sprite-uid');
        ghost.dataset.dragClon = '1';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
        ghost.querySelectorAll('.sprite-drag-derecha').forEach(function (el) {
            el.classList.remove('sprite-drag-derecha');
            el.style.removeProperty('--sprite-drag-flip');
            el.style.removeProperty('--sprite-drag-offset-x');
            el.style.removeProperty('--sprite-drag-scale');
        });

        // Mantener el mismo archivo (GIF/WebP, normal o shiny) que la
        // unidad real: cambiar de formato durante un drag altera su silueta.

        // !important para conservar el tamaño exacto también en móvil, donde
        // las casillas del tablero usan width/height 100% !important.
        ghost.style.setProperty('width', anchoFantasma + 'px', 'important');
        ghost.style.setProperty('height', altoFantasma + 'px', 'important');

        // El clon se cuelga del mismo grid para que sigan aplicándole los
        // selectores del tablero y banco. Al activar el arrastre desde el
        // banco, se usa body desde el primer frame visible.
        const parent = celdaOrigen.parentNode || document.body;
        parent.appendChild(ghost);

        // Conservar el punto exacto de agarre: el clon mide lo mismo que la
        // casilla de origen, así que no hay salto al empezar a arrastrar.
        if (dragState.grabX !== null && dragState.grabX !== undefined && dragState.origenW > 0) {
            dragState.offsetX = dragState.grabX;
            dragState.offsetY = dragState.grabY;
        } else {
            dragState.offsetX = anchoFantasma / 2;
            dragState.offsetY = altoFantasma / 2;
        }
        dragState.fantasma = ghost;
        dragState.ghostDesacoplado = false;
        _moverFantasma(e.clientX - dragState.offsetX, e.clientY - dragState.offsetY);

        // 🚀 Se construye en el pointerdown (invisible) para que al mover el
        // ratón 3 px la carta aparezca al instante, sin hitch de por medio.
        if (soloConstruir) {
            ghost.classList.add('ghost-pendiente');
            return;
        }

        activarFantasma(unidad);
    }

    // Muestra el fantasma ya construido y arranca todo lo del arrastre
    // (botones de vender y celda de origen atenuada).
    function activarFantasma(unidad) {
        const ghost = dragState.fantasma;
        if (ghost) {
            ghost.classList.remove('ghost-pendiente');
            ghost.classList.add('drag-clon-activo');
            // El banco se centra con transform y usa backdrop-filter. Dentro
            // de él, position:fixed toma el banco como referencia y suma su
            // posición a clientX/clientY. El clon debe seguir al puntero en
            // coordenadas de la ventana antes de ocultar el original.
            if (ghost.classList.contains('bank-cell')) _desacoplarFantasma(ghost);
        }

        document.body.classList.add('dragging-active');

        if (dragState.celdaOrigen) {
            const spriteOrigen = dragState.celdaOrigen.querySelector('.unit-sprite');
            if (spriteOrigen) {
                const spriteIdOrigen = unidad.spriteIdAlternativo || (unidad.pokemon && unidad.pokemon.spriteId) || 0;
                const miraDerechaOrigen = _spriteMiraDerechaSafe(spriteIdOrigen);
                const flipOrigen = miraDerechaOrigen ? 1 : -1;
                const offsetXOrigen = _getSpriteOffsetXSafe(spriteIdOrigen);
                const escalaOrigen = _getSpriteScaleSafe(spriteIdOrigen);

                spriteOrigen.style.setProperty('--sprite-drag-flip', flipOrigen);
                spriteOrigen.style.setProperty('--sprite-drag-offset-x', offsetXOrigen);
                spriteOrigen.style.setProperty('--sprite-drag-scale', escalaOrigen);
                spriteOrigen.classList.add('sprite-drag-derecha');
            }
        }

        mostrarBotonVenderDrag(dragState.tipoOrigen, unidad);
    }

    function _marcarCasillaDestino(cell, tipo) {
        if (!cell) return;
        if (dragState.celdaMarcada && dragState.celdaMarcada !== cell) {
            _desmarcarCasillaDestino(dragState.celdaMarcada);
        }
        cell.classList.remove('drag-over-valida', 'drag-over-intercambio');
        cell.classList.add(tipo === 'intercambio' ? 'drag-over-intercambio' : 'drag-over-valida');
        dragState.celdaMarcada = cell;
    }

    function _desmarcarCasillaDestino(cell) {
        if (!cell) return;
        try {
            cell.classList.remove('drag-over-valida', 'drag-over-intercambio');
        } catch (e) { }
        if (dragState.celdaMarcada === cell) dragState.celdaMarcada = null;
    }

    // 🚀 Solo toca las casillas marcadas (antes se recorría el tablero entero
    // con querySelectorAll en cada cambio de casilla, y eso daba tirones).
    function _limpiarMarcasDestino() {
        if (dragState.celdaMarcada) _desmarcarCasillaDestino(dragState.celdaMarcada);
        if (dragState.celdaInvalida) {
            try { dragState.celdaInvalida.classList.remove('drag-over-invalida'); } catch (e) { }
            dragState.celdaInvalida = null;
        }
    }

    function resaltarCeldaDestino(punto) {
        // El fantasma tiene pointer-events:none, así que elementFromPoint ya
        // lo ignora. Solo se resalta la casilla bajo la carta.
        const el = document.elementFromPoint(punto.clientX, punto.clientY);
        const cell = el && el.closest('.board-cell, .bank-cell');

        // 🚀 Si seguimos sobre la misma casilla, no hay nada que repintar.
        const clave = cell
            ? (String(cell.dataset.tipo) + ':' + String(cell.dataset.indice))
            : 'ninguna';
        if (clave === dragState.hoverClave) return;
        dragState.hoverClave = clave;

        _limpiarMarcasDestino();

        if (!cell) return;

        const tipoDestino = cell.dataset.tipo;
        const indiceDestino = parseInt(cell.dataset.indice, 10);
        if (isNaN(indiceDestino)) return;

        if (tipoDestino === dragState.tipoOrigen && indiceDestino === dragState.indiceOrigen) {
            return;
        }

        if (esDestinoValido(dragState.tipoOrigen, tipoDestino)) {
            const ocupada = !!obtenerUnidadDe(tipoDestino, indiceDestino);
            _marcarCasillaDestino(cell, ocupada ? 'intercambio' : 'valida');
        } else {
            cell.classList.add('drag-over-invalida');
            dragState.celdaInvalida = cell;
        }
    }

    function onPointerDown(e, tipo, indice, cell) {
        if (dragState.activo) return;
        if (e.button !== undefined && e.button !== 0) return;

        // ============================================================
        // 🆕 FIX v19: ignorar pointerdown sobre CUALQUIER cosa dentro
        // de .objetos-equipados (iconos, huecos, padding del contenedor).
        // Antes solo se ignoraba si el target era el icono exacto,
        // así que pulsar en el hueco entre iconos arrastraba el Pokémon.
        // ============================================================
        if (e.target && typeof e.target.closest === 'function' &&
            e.target.closest('.objetos-equipados, .objeto-equipado-tablero, .objeto-equipado-banquillo')) {
            return;
        }

        // 🆕 Ya no se bloquea el arrastre de Pokémon porque haya un objeto
        // "seleccionado" en el baúl: primero siempre se puede mover el equipo.

        const unidad = obtenerUnidadDe(tipo, indice);
        if (!unidad) return;

        // 🧩 Al pulsar un Pokémon (incluso si se deja pulsado sin moverlo)
        // se cierra la sinergia que estuviera abierta en el panel, igual que
        // al moverlo. No espera al evento click (que solo llega al soltar).
        if (typeof window.cerrarSinergiasAlMover === 'function') {
            try { window.cerrarSinergiasAlMover(); } catch (e) { }
        }

        dragState.activo = true;
        dragState.tipoOrigen = tipo;
        dragState.indiceOrigen = indice;
        dragState.unidad = unidad;
        dragState.celdaOrigen = cell;
        dragState.startX = e.clientX;
        dragState.startY = e.clientY;
        // Punto exacto donde se agarra la carta (evita el salto al centro)
        try {
            const r = cell && cell.getBoundingClientRect ? cell.getBoundingClientRect() : null;
            if (r && r.width > 0) {
                dragState.grabX = e.clientX - r.left;
                dragState.grabY = e.clientY - r.top;
                dragState.origenW = r.width;
                dragState.origenH = r.height;
                dragState.origenRect = {
                    left: r.left,
                    top: r.top,
                    width: r.width,
                    height: r.height
                };
            } else {
                dragState.grabX = null;
                dragState.grabY = null;
                dragState.origenRect = null;
            }
        } catch (err) {
            dragState.grabX = null;
            dragState.grabY = null;
            dragState.origenRect = null;
        }
        dragState.umbralSuperado = false;
        dragState.pointerId = e.pointerId;
        dragState.coloresAplicados = false;
        dragState.indiceHover = null;
        dragState.hoverClave = null;
        dragState.escalaFantasma = 1;
        dragState.rot = 0;
        dragState.ultimoX = 0;
        dragState.ultimoT = 0;
        dragState.btnVenderRects = null;
        dragState.ghostX = 0;
        dragState.ghostY = 0;
        dragState.ghostDesacoplado = false;
        if (dragState.rafPendiente) {
            cancelAnimationFrame(dragState.rafPendiente);
            dragState.rafPendiente = null;
        }

        // 🚀 El fantasma se construye YA (oculto) para que al mover 3 px salga
        // sin esperar a crear el DOM en mitad del movimiento.
        try { crearFantasma(unidad, { clientX: e.clientX, clientY: e.clientY }, true); } catch (err) { }

        // En Safari móvil la barra del navegador puede capturar el gesto de
        // scroll incluso con Pointer Events; impedirlo solo mientras se arrastra.
        if (e.pointerType === 'touch') window.addEventListener('touchmove', impedirScrollDuranteDrag, { passive: false });
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
        window.addEventListener('blur', onPointerUp);
    }

    function impedirScrollDuranteDrag(e) {
        if (dragState.activo && e.cancelable) e.preventDefault();
    }

    function onPointerMove(e) {
        if (!dragState.activo) return;
        if (dragState.pointerId !== null && e.pointerId !== dragState.pointerId) return;

        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (!dragState.umbralSuperado && dist < UMBRAL_DRAG) return;

        // El umbral se supera una sola vez. El fantasma y los colores se
        // crean dentro del rAF para no bloquear la entrada de eventos.
        if (!dragState.umbralSuperado) {
            dragState.umbralSuperado = true;
            if (e.cancelable) e.preventDefault();
            // Safari/Chrome móvil pueden desplazar la página o perder el nodo
            // original si se repinta la carta; retener el gesto en el tablero.
            if (e.pointerType === 'touch') {
                const cont = document.getElementById('juegoContainer');
                try { if (cont && cont.setPointerCapture) cont.setPointerCapture(e.pointerId); } catch (err) { }
            }
            // 🆕 Si la carta de datos está abierta, se cierra al empezar a
            // arrastrar para poder mover el Pokémon sin estorbar.
            if (typeof cartaAbierta !== 'undefined' && cartaAbierta &&
                typeof cerrarCarta === 'function') {
                cerrarCarta();
            }
            // 🛒 Si la tienda está abierta, se cierra automáticamente en cuanto
            // empieza el arrastre real (superado el umbral; una simple pulsación
            // no la cierra). Usa el cierre centralizado con su animación, sin
            // repintar el tablero ni tocar el contenido/estado de la tienda, así
            // que no interrumpe el arrastre.
            if (dragState.tipoOrigen === 'tablero' || dragState.tipoOrigen === 'banquillo') {
                if (typeof window.cerrarTiendaPorInteraccion === 'function') {
                    try { window.cerrarTiendaPorInteraccion('drag'); } catch (err) { }
                }
            }
        } else if (e.cancelable) {
            e.preventDefault();
        }

        dragState.punteroX = e.clientX;
        dragState.punteroY = e.clientY;

        // 🚀 Un solo trabajo pesado por frame, aunque el navegador dispare
        // varios pointermove entre dos repintados.
        if (!dragState.rafPendiente) {
            dragState.rafPendiente = requestAnimationFrame(function () {
                dragState.rafPendiente = null;
                _procesarMovimiento();
            });
        }
    }

    function _procesarMovimiento() {
        if (!dragState.activo || !dragState.umbralSuperado) return;
        const x = dragState.punteroX;
        const y = dragState.punteroY;

        if (!dragState.fantasma || !dragState.fantasma.isConnected) {
            // Si un repintado destruyó el clon durante el arrastre, se recrea.
            dragState.fantasma = null;
            crearFantasma(dragState.unidad, { clientX: x, clientY: y });
        } else if (dragState.fantasma.classList.contains('ghost-pendiente')) {
            // Ya se construyó en el pointerdown: solo hay que enseñarlo
            activarFantasma(dragState.unidad);
        }

        if (dragState.celdaOrigen && !dragState.coloresAplicados) {
            dragState.celdaOrigen.classList.add('drag-origen');
            dragState.coloresAplicados = true;
        }

        // Sin rotación ni escala: la carta sigue al cursor tal cual.
        _moverFantasma(x - dragState.offsetX, y - dragState.offsetY);

        const btnVenderSobre = getBotonVenderSobre({ clientX: x, clientY: y });

        if (btnVenderSobre) {
            btnVenderSobre.classList.add('drag-hover');
            _limpiarMarcasDestino();
            dragState.hoverClave = null;
        } else {
            ['btnVenderDrag', 'btnVenderDragIzq'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.remove('drag-hover');
            });
            resaltarCeldaDestino({ clientX: x, clientY: y });
        }
    }

    function onPointerUp(e) {
        if (!dragState.activo) return;
        if (e.type !== 'blur' && dragState.pointerId != null && e.pointerId !== dragState.pointerId) return;

        if (dragState.rafPendiente) {
            cancelAnimationFrame(dragState.rafPendiente);
            dragState.rafPendiente = null;
        }
        dragState.hoverClave = null;
        dragState.escalaFantasma = 1;

        try {
            const cont = document.getElementById('juegoContainer');
            if (cont && cont.hasPointerCapture && cont.hasPointerCapture(dragState.pointerId)) cont.releasePointerCapture(dragState.pointerId);
        } catch (err) { }
        window.removeEventListener('touchmove', impedirScrollDuranteDrag);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('blur', onPointerUp);

        const superoUmbral = dragState.umbralSuperado;

        const tipoOrigen = dragState.tipoOrigen;
        const indiceOrigen = dragState.indiceOrigen;

        // Limpieza común: resaltados, colores de alcance y modo arrastre.
        const limpiarResaltados = function () {
            _limpiarMarcasDestino();
            if (dragState.coloresAplicados) { limpiarColoresDeSeleccion(); }
            document.body.classList.remove('dragging-active');
        };

        const quitarFantasma = function () {
            if (dragState.fantasma) { try { dragState.fantasma.remove(); } catch (e) { } }
        };

        // Cancelar nunca debe ejecutar una venta ni un movimiento.
        if (!superoUmbral || e.type === 'pointercancel' || e.type === 'blur') {
            quitarFantasma();
            if (dragState.celdaOrigen) dragState.celdaOrigen.classList.remove('drag-origen');
            limpiarResaltados();
            resetEstado();
            return;
        }

        // 🚀 Solo se traga el clic residual del mismo gesto (antes 200 ms y se
        // notaba como que no podías coger otra carta enseguida).
        bloquearClicksGlobales(50);

        // ---------- Vender ----------
        if (getBotonVenderSobre(e)) {
            if (tipoOrigen === 'tablero' || tipoOrigen === 'banquillo') {
                const unidad = obtenerUnidadDe(tipoOrigen, indiceOrigen);
                if (unidad && !unidad.esZacian && typeof vender === 'function') {
                    quitarFantasma();
                    if (dragState.celdaOrigen) dragState.celdaOrigen.classList.remove('drag-origen');
                    limpiarResaltados();
                    ocultarBotonVenderDrag();

                    try {
                        vender(tipoOrigen, indiceOrigen);
                    } catch (err) {
                        console.error('❌ Error al vender por drag:', err);
                    }

                    resetEstado();
                    return;
                }
            }
        }

        // ---------- Destino válido: la carta vuela hasta la casilla ----------
        const elDestino = document.elementFromPoint(e.clientX, e.clientY);
        const cellDestino = elDestino ? elDestino.closest('.board-cell, .bank-cell') : null;

        if (cellDestino) {
            const tipoDestino = cellDestino.dataset.tipo;
            const indiceDestino = parseInt(cellDestino.dataset.indice, 10);

            if (!isNaN(indiceDestino) &&
                esDestinoValido(tipoOrigen, tipoDestino) &&
                !(tipoDestino === tipoOrigen && indiceDestino === indiceOrigen)) {

                const ghost = dragState.fantasma;
                const esIntercambio = !!obtenerUnidadDe(tipoDestino, indiceDestino);
                // 📐 Medir la casilla ANTES de repintar: renderizar() recrea
                // las casillas y esta quedaría desconectada (rect = 0).
                let rectDestino = null;
                try { rectDestino = cellDestino.getBoundingClientRect(); } catch (e) { }
                // El tablero ya coloca el sprite real inmediatamente. No
                // dejar un clon de carta superpuesto al repintar: al salir
                // de la rejilla pierde sus estilos y cambia de tamaño.
                // Solo el banco conserva su encaje animado entre huecos.
                const soloBanco = (tipoOrigen === 'banquillo' || tipoOrigen === 'enemigoBanquillo') &&
                    (tipoDestino === 'banquillo' || tipoDestino === 'enemigoBanquillo');
                if (ghost) {
                    if (soloBanco) _desacoplarFantasma(ghost);
                    else ghost.remove();
                }
                limpiarResaltados();
                resetEstado();

                // 🚀 Se coloca AL INSTANTE (antes la carta volaba 158 ms y la
                // ficha no aparecía hasta el final: eso era lo que se notaba
                // lento). El fantasma solo hace un encaje corto encima.
                try {
                    if (typeof moverUnidad === 'function') {
                        moverUnidad(tipoOrigen, indiceOrigen, tipoDestino, indiceDestino);
                        // 🔉 Confirmación suave al colocar (respeta Efectos)
                        try { if (typeof playUISound === 'function') playUISound('click-v2.mp3', 0.28); } catch (e) { }
                    }
                } catch (err) {
                    console.error('❌ Error al soltar en drag:', err);
                }

                // 🎯 Buscar la casilla recién pintada para encajar sobre su
                // posición real (si ya no existe, se usa la medida previa).
                let celdaFinal = null;
                try {
                    celdaFinal = document.querySelector(
                        '.board-cell[data-tipo="' + tipoDestino + '"][data-indice="' + indiceDestino + '"]:not(.drag-ghost), ' +
                        '.bank-cell[data-tipo="' + tipoDestino + '"][data-indice="' + indiceDestino + '"]:not(.drag-ghost)'
                    );
                } catch (e) { }
                if (soloBanco) _encajarFantasma(celdaFinal || rectDestino, ghost, esIntercambio ? 180 : 120);

                return;
            }
        }

        // ---------- Fuera de una casilla o destino inválido ----------
        // Al cancelar un drag de tablero se restaura el sprite real en
        // el mismo frame, sin desprender el clon de su contenedor CSS.
        const ghostVuelta = dragState.fantasma;
        if (ghostVuelta) {
            if (tipoOrigen === 'banquillo' || tipoOrigen === 'enemigoBanquillo') {
                _devolverFantasmaAlOrigen(ghostVuelta);
            } else {
                ghostVuelta.remove();
            }
        }
        if (dragState.celdaOrigen) dragState.celdaOrigen.classList.remove('drag-origen');
        limpiarResaltados();
        resetEstado();
    }

    function resetEstado() {
        if (dragState.celdaOrigen) {
            // También se restaura si moverUnidad rechaza el destino o si
            // el render de la partida se aplaza durante la celebración.
            dragState.celdaOrigen.classList.remove('drag-origen');
            const spriteOrigen = dragState.celdaOrigen.querySelector('.unit-sprite');
            if (spriteOrigen) {
                spriteOrigen.classList.remove('sprite-drag-derecha');
                spriteOrigen.style.removeProperty('--sprite-drag-flip');
                spriteOrigen.style.removeProperty('--sprite-drag-offset-x');
                spriteOrigen.style.removeProperty('--sprite-drag-scale');
            }
        }

        dragState.activo = false;
        dragState.tipoOrigen = null;
        dragState.indiceOrigen = null;
        dragState.unidad = null;
        dragState.celdaOrigen = null;
        dragState.fantasma = null;
        dragState.origenRect = null;
        dragState.ghostX = 0;
        dragState.ghostY = 0;
        dragState.ghostDesacoplado = false;
        dragState.offsetX = 0;
        dragState.offsetY = 0;
        dragState.startX = 0;
        dragState.startY = 0;
        dragState.umbralSuperado = false;
        dragState.pointerId = null;
        dragState.coloresAplicados = false;
        dragState.celdaInvalida = null;
        dragState.indiceHover = null;
        dragState.hoverClave = null;
        dragState.escalaFantasma = 1;
        dragState.rot = 0;
        dragState.ultimoX = 0;
        dragState.ultimoT = 0;
        dragState.btnVenderRects = null;
        if (dragState.rafPendiente) {
            cancelAnimationFrame(dragState.rafPendiente);
            dragState.rafPendiente = null;
        }
        document.body.classList.remove('dragging-active');

        ocultarBotonVenderDrag();
    }

    function engancharDrag(cell, tipo, indice) {
        if (!cell) return;
        if (cell.dataset.dragEnganchado === '1') return;
        cell.dataset.dragEnganchado = '1';

        cell.addEventListener('pointerdown', function (e) {
            onPointerDown(e, tipo, indice, cell);
        });
    }

    function initDragDrop() {
        window.__dragPerfV = 25;
        console.log('🎴 DragDrop inicializado (v25 - arrastre táctil sin pantalla completa)');

        document.addEventListener('dragstart', function (e) {
            const dentroDeCelda = e.target.closest('.board-cell, .bank-cell, .drag-ghost');
            if (dentroDeCelda) {
                e.preventDefault();
                return false;
            }
        }, true);

        document.addEventListener('dragover', function (e) {
            const dentroDeCelda = e.target.closest('.board-cell, .bank-cell');
            if (dentroDeCelda) {
                e.preventDefault();
            }
        }, true);

        document.addEventListener('drop', function (e) {
            const dentroDeCelda = e.target.closest('.board-cell, .bank-cell');
            if (dentroDeCelda) {
                e.preventDefault();
            }
        }, true);

        document.addEventListener('selectstart', function (e) {
            const dentroDeCelda = e.target.closest('.board-cell, .bank-cell, .drag-ghost');
            if (dentroDeCelda) {
                e.preventDefault();
                return false;
            }
        }, true);

        ['btnVenderDrag', 'btnVenderDragIzq'].forEach(id => {
            const btnVender = document.getElementById(id);
            if (!btnVender) return;
            btnVender.addEventListener('pointerdown', function (e) {
                e.stopPropagation();
            });
            btnVender.addEventListener('click', function (e) {
                e.stopPropagation();
                e.preventDefault();
            });
        });

        window.addEventListener('resize', function () {
            posicionarBotonVenderDrag();
        });

        window.addEventListener('scroll', function () {
            posicionarBotonVenderDrag();
        }, { passive: true });
    }

    window.initDragDrop = initDragDrop;
    window.puedeArrastrar = puedeArrastrar;
    window.engancharDrag = engancharDrag;
    window.ocultarBotonVenderDrag = ocultarBotonVenderDrag;
    window.posicionarBotonVenderDrag = posicionarBotonVenderDrag;
    // Reutilizados por el resaltado al pasar el ratón (hover sobre un Pokémon).
    window.aplicarColoresDeSeleccion = aplicarColoresDeSeleccion;
    window.limpiarColoresDeSeleccion = limpiarColoresDeSeleccion;
    window.estaArrastrando = function () { return dragState.activo; };

    console.log('✅ dragDrop.js cargado (v25 - arrastre táctil sin pantalla completa)');
})();
