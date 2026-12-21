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

        document.querySelectorAll('#playerBoard .board-cell').forEach((cell, i) => {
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

        document.querySelectorAll('#enemigoBoard .board-cell').forEach((cell, i) => {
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

            document.querySelectorAll('#playerBoard .board-cell').forEach((cell, i) => {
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

            document.querySelectorAll('#enemigoBoard .board-cell').forEach((cell, i) => {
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
                document.querySelectorAll('#playerBoard .board-cell').forEach(cell => {
                    cell.style.setProperty('outline', '3px solid ' + AZUL, 'important');
                    cell.style.setProperty('outline-offset', '-3px', 'important');
                    cell.style.setProperty('box-shadow',
                        '0 0 25px rgba(' + AZUL_RGB + ', 0.5), inset 0 0 25px rgba(' + AZUL_RGB + ', 0.12)',
                        'important');
                });
                document.querySelectorAll('#enemigoBoard .board-cell').forEach(cell => {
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
            document.querySelectorAll('#enemigoBoard .board-cell, #enemyBanquilloGrid .bank-cell').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
            });
        }

        if (tipoOrigen === 'enemigo') {
            document.querySelectorAll('#enemigoBoard .board-cell').forEach((cell, i) => {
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
            document.querySelectorAll('#playerBoard .board-cell, #banquilloGrid .bank-cell').forEach(cell => {
                cell.style.removeProperty('outline');
                cell.style.removeProperty('outline-offset');
                cell.style.removeProperty('box-shadow');
                cell.style.removeProperty('background');
            });
        }

        if (tipoOrigen === 'enemigoBanquillo') {
            document.querySelectorAll('#enemigoBoard .board-cell').forEach(cell => {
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
    // crearFantasma
    // ============================================================

    // 🚀 Mueve el fantasma con transform (lo resuelve el compositor) en vez
    // de `left/top` (que obliga a recalcular layout en cada frame).
    function _moverFantasma(x, y) {
        const g = dragState.fantasma;
        if (!g) return;
        const rot = (dragState.rot || 0).toFixed(2);
        g.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0) rotate(' + rot + 'deg) scale(' +
            (dragState.escalaFantasma || 1) + ')';
    }

    // 🛬 Encaje rápido del fantasma sobre la casilla destino. La ficha ya
    // está colocada en el tablero: esto es solo un golpe visual corto (90 ms)
    // para que se sienta el "clic" de encajar sin retrasar nada.
    // Acepta una casilla (viva) o un DOMRect ya medido: tras moverUnidad()
    // el tablero se vuelve a pintar y la casilla antigua queda desconectada.
    function _encajarFantasma(celOrRect, ghost) {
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
        const ancho = ghost.offsetWidth || 0;
        const alto = ghost.offsetHeight || 0;
        const x = r.left + (r.width - ancho) / 2;
        const y = r.top + (r.height - alto) / 2;
        ghost.style.transition =
            'transform 90ms cubic-bezier(0.22, 1, 0.36, 1), opacity 60ms ease-out 30ms';
        ghost.style.transform =
            'translate3d(' + x + 'px, ' + y + 'px, 0) rotate(0deg) scale(1.04)';
        ghost.style.opacity = '0';
        setTimeout(function () {
            try { ghost.remove(); } catch (e) { }
        }, 95);
    }

    function crearFantasma(unidad, e, soloConstruir) {
        const celdaOrigen = dragState.celdaOrigen;

        let anchoFantasma = 90;
        let altoFantasma = 105;

        if (celdaOrigen) {
            const rect = celdaOrigen.getBoundingClientRect();
            // Mismo tamano que la casilla de origen (sin factor extra).
            anchoFantasma = Math.max(40, rect.width);
            altoFantasma  = Math.max(40, rect.height);
        }
        const costeOriginal = unidad.costeOriginal || (unidad.pokemon && unidad.pokemon.coste) || 1;
        const claseCoste = unidad.esZacian ? 'cost-5' : ('cost-' + costeOriginal);

        const ghost = document.createElement('div');
        ghost.className = 'drag-ghost ' + claseCoste;

        ghost.style.width = anchoFantasma + 'px';
        ghost.style.height = altoFantasma + 'px';

        const spriteId = unidad.spriteIdAlternativo || (unidad.pokemon && unidad.pokemon.spriteId) || 0;

        const esShinyGhost = unidad.esShiny === true;

        const spriteUrl = (typeof getSpriteUrl === 'function')
            ? getSpriteUrl(spriteId, unidad.pokemon.nombre, esShinyGhost)
            : '';

        const escalaGhost = _getSpriteScaleSafe(spriteId);
        const offsetXGhost = _getSpriteOffsetXSafe(spriteId);

        const miraDerechaGhost = _spriteMiraDerechaSafe(spriteId);
        const flipGhost = miraDerechaGhost ? 1 : -1;

        const transformGhost = `translateX(${offsetXGhost}) scaleX(${flipGhost}) scale(${escalaGhost})`;

        let estrellasHtml = '';
        if (unidad.nivel >= 1 && typeof getEstrellasUrl === 'function') {
            estrellasHtml = '<img class="ghost-estrellas" src="' + getEstrellasUrl(unidad.nivel) + '" alt="' + unidad.nivel + '★" draggable="false">';
        }

        let traitsHtml = '';
        if (unidad.pokemon.tipos && unidad.pokemon.tipos.length > 0 && typeof getIconoTipo === 'function') {
            traitsHtml += unidad.pokemon.tipos.map(t => '<span class="ghost-trait">' + getIconoTipo(t) + '</span>').join('');
        }
        if (unidad.pokemon.clase && typeof getIconoClase === 'function') {
            traitsHtml += '<span class="ghost-trait">' + getIconoClase(unidad.pokemon.clase) + '</span>';
        }

        const claseShinyGhost = esShinyGhost ? ' shiny' : '';
        const sufijoShiny = esShinyGhost ? ' ✨' : '';

        ghost.innerHTML =
            '<div class="ghost-traits-top">' + traitsHtml + '</div>' +
            estrellasHtml +
            '<img class="ghost-sprite' + claseShinyGhost + '" src="' + spriteUrl + '" alt="' + unidad.pokemon.nombre + sufijoShiny + '" draggable="false" style="transform: ' + transformGhost + ' !important; -webkit-transform: ' + transformGhost + ' !important; --sprite-flip: ' + flipGhost + '; --sprite-scale: ' + escalaGhost + '; --sprite-offset-x: ' + offsetXGhost + ';" onerror="this.style.display=\'none\'">' +
            '<span class="ghost-name">' + unidad.pokemon.nombre + sufijoShiny + '</span>';

        document.body.appendChild(ghost);

        // Mantener el punto de agarre: si coges la esquina, la carta se
        // queda en la esquina (antes saltaba al centro del cursor).
        if (dragState.grabX !== null && dragState.grabX !== undefined && dragState.origenW > 0) {
            const escX = ghost.offsetWidth / dragState.origenW;
            const escY = ghost.offsetHeight / (dragState.origenH || dragState.origenW);
            dragState.offsetX = dragState.grabX * (isFinite(escX) && escX > 0 ? escX : 1);
            dragState.offsetY = dragState.grabY * (isFinite(escY) && escY > 0 ? escY : 1);
        } else {
            dragState.offsetX = ghost.offsetWidth / 2;
            dragState.offsetY = ghost.offsetHeight / 2;
        }
        dragState.fantasma = ghost;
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
    // (colores de alcance, botones de vender, celda de origen atenuada).
    function activarFantasma(unidad) {
        const ghost = dragState.fantasma;
        if (ghost) ghost.classList.remove('ghost-pendiente');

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

    // ?? Ajusta el fantasma al tamano de la casilla destino (pixel perfect).
    function ajustarTamanoFantasma(celda) {
        const g = dragState.fantasma;
        if (!g) return;
        const ref = celda || dragState.celdaOrigen;
        if (!ref || typeof ref.getBoundingClientRect !== 'function') return;
        const r = ref.getBoundingClientRect();
        if (!(r.width > 0) || !(r.height > 0)) return;
        g.style.width = Math.max(40, r.width) + 'px';
        g.style.height = Math.max(40, r.height) + 'px';
        dragState.offsetX = Math.max(40, r.width) / 2;
        dragState.offsetY = Math.max(40, r.height) / 2;
    }

    // Rellena la casilla destino de amarillo por dentro (sin tocar el borde).
    // Se usa estilo inline porque durante el arrastre los colores de seleccion
    // tambien van inline y taparian la regla CSS.
    const RELLENO_AMARILLO = 'rgba(251, 191, 36, 0.22)';
    const BRILLO_AMARILLO = 'inset 0 0 26px rgba(251, 191, 36, 0.5)';

    function _marcarCasillaDestino(cell) {
        if (!cell) return;
        if (dragState.celdaMarcada && dragState.celdaMarcada !== cell) {
            _desmarcarCasillaDestino(dragState.celdaMarcada);
        }
        cell.classList.add('drag-over-valida');
        try {
            // Solo relleno interior: el borde de la casilla se queda igual
            cell.style.setProperty('box-shadow', BRILLO_AMARILLO, 'important');
            cell.style.setProperty('background', RELLENO_AMARILLO, 'important');
        } catch (e) { }
        dragState.celdaMarcada = cell;
        dragState.escalaFantasma = 1;
    }

    function _desmarcarCasillaDestino(cell) {
        if (!cell) return;
        try {
            cell.classList.remove('drag-over-valida');
            cell.style.removeProperty('box-shadow');
            cell.style.removeProperty('background');
        } catch (e) { }
        if (dragState.celdaMarcada === cell) dragState.celdaMarcada = null;
        dragState.escalaFantasma = 1;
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
        // lo ignora. (Antes se ocultaba y mostraba en cada frame: eso forzaba
        // un repintado completo y era una de las causas del lag.)
        const el = document.elementFromPoint(punto.clientX, punto.clientY);
        const cell = el && el.closest('.board-cell, .bank-cell');

        // 🚀 Si seguimos sobre la misma casilla, no hay nada que repintar.
        const clave = cell
            ? (String(cell.dataset.tipo) + ':' + String(cell.dataset.indice))
            : 'ninguna';
        if (clave === dragState.hoverClave) return;
        dragState.hoverClave = clave;

        _limpiarMarcasDestino();

        if (!cell) {
            if (dragState.fantasma) dragState.fantasma.classList.remove('ghost-snap');
            dragState.escalaFantasma = 1;
            _moverFantasma(dragState.punteroX - dragState.offsetX, dragState.punteroY - dragState.offsetY);
            if (dragState.tipoOrigen === 'tablero' && dragState.indiceHover !== null) {
                dragState.indiceHover = null;
                aplicarColoresDeSeleccion(
                    dragState.tipoOrigen,
                    dragState.indiceOrigen,
                    dragState.unidad,
                    null
                );
            }
            return;
        }

        const tipoDestino = cell.dataset.tipo;
        const indiceDestino = parseInt(cell.dataset.indice, 10);

        if (isNaN(indiceDestino)) return;

        if (tipoDestino === 'tablero' &&
            (dragState.tipoOrigen === 'tablero' || dragState.tipoOrigen === 'banquillo')) {
            if (dragState.indiceHover !== indiceDestino) {
                dragState.indiceHover = indiceDestino;
                aplicarColoresDeSeleccion(
                    dragState.tipoOrigen,
                    dragState.indiceOrigen,
                    dragState.unidad,
                    indiceDestino
                );
            }
        }

        if (tipoDestino === dragState.tipoOrigen && indiceDestino === dragState.indiceOrigen) {
            return;
        }
        if (esDestinoValido(dragState.tipoOrigen, tipoDestino)) {
            _marcarCasillaDestino(cell);
            // El fantasma mantiene SIEMPRE su tamano (antes cambiaba al
            // entrar en cada casilla y parecia que daba saltos).
            if (dragState.fantasma) dragState.fantasma.classList.add('ghost-snap');
            dragState.escalaFantasma = 1;
        } else {
            if (dragState.fantasma) dragState.fantasma.classList.remove('ghost-snap');
            dragState.escalaFantasma = 1;
            cell.classList.add('drag-over-invalida');
            dragState.celdaInvalida = cell;
        }

        // Aplicar la nueva escala en el mismo frame (snap inmediato).
        _moverFantasma(dragState.punteroX - dragState.offsetX, dragState.punteroY - dragState.offsetY);
    }

    function onPointerDown(e, tipo, indice, cell) {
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
            } else {
                dragState.grabX = null;
                dragState.grabY = null;
            }
        } catch (err) {
            dragState.grabX = null;
            dragState.grabY = null;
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
        if (dragState.rafPendiente) {
            cancelAnimationFrame(dragState.rafPendiente);
            dragState.rafPendiente = null;
        }

        // 🚀 El fantasma se construye YA (oculto) para que al mover 3 px salga
        // sin esperar a crear el DOM en mitad del movimiento.
        try { crearFantasma(unidad, { clientX: e.clientX, clientY: e.clientY }, true); } catch (err) { }

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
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
            e.preventDefault();
            // 🆕 Si la carta de datos está abierta, se cierra al empezar a
            // arrastrar para poder mover el Pokémon sin estorbar.
            if (typeof cartaAbierta !== 'undefined' && cartaAbierta &&
                typeof cerrarCarta === 'function') {
                cerrarCarta();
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

        if (!dragState.fantasma) {
            crearFantasma(dragState.unidad, { clientX: x, clientY: y });
        } else if (dragState.fantasma.classList.contains('ghost-pendiente')) {
            // Ya se construyó en el pointerdown: solo hay que enseñarlo
            activarFantasma(dragState.unidad);
        }

        if (dragState.celdaOrigen && !dragState.coloresAplicados) {
            dragState.celdaOrigen.classList.add('drag-origen');
            dragState.coloresAplicados = true;
            aplicarColoresDeSeleccion(
                dragState.tipoOrigen,
                dragState.indiceOrigen,
                dragState.unidad,
                null
            );
        }

        // 🃏 Inclinación según la velocidad horizontal (se suaviza y vuelve a 0
        //    al detenerse). Máx. ±5º para que no parezca que la carta se cae.
        const ahora = performance.now();
        let vx = 0;
        if (dragState.ultimoT) {
            const dt = Math.max(8, ahora - dragState.ultimoT);
            vx = (x - dragState.ultimoX) / dt;   // px/ms
        }
        dragState.ultimoX = x;
        dragState.ultimoT = ahora;
        const objetivoRot = Math.max(-5, Math.min(5, -vx * 3.5));
        dragState.rot += (objetivoRot - dragState.rot) * 0.35;

        _moverFantasma(x - dragState.offsetX, y - dragState.offsetY);

        const btnVenderSobre = getBotonVenderSobre({ clientX: x, clientY: y });

        if (btnVenderSobre) {
            btnVenderSobre.classList.add('drag-hover');
            _limpiarMarcasDestino();
            dragState.hoverClave = null;
            if (dragState.coloresAplicados && dragState.tipoOrigen === 'tablero') {
                if (dragState.indiceHover !== null) {
                    dragState.indiceHover = null;
                    aplicarColoresDeSeleccion(
                        dragState.tipoOrigen,
                        dragState.indiceOrigen,
                        dragState.unidad,
                        null
                    );
                }
            }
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

        if (dragState.rafPendiente) {
            cancelAnimationFrame(dragState.rafPendiente);
            dragState.rafPendiente = null;
        }
        dragState.hoverClave = null;
        dragState.escalaFantasma = 1;

        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);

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

        if (!superoUmbral) {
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
                // 📐 Medir la casilla ANTES de repintar: renderizar() recrea
                // las casillas y esta quedaría desconectada (rect = 0).
                let rectDestino = null;
                try { rectDestino = cellDestino.getBoundingClientRect(); } catch (e) { }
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
                        '.board-cell[data-tipo="' + tipoDestino + '"][data-indice="' + indiceDestino + '"], ' +
                        '.bank-cell[data-tipo="' + tipoDestino + '"][data-indice="' + indiceDestino + '"]'
                    );
                } catch (e) { }
                _encajarFantasma(celdaFinal || rectDestino, ghost);

                const resto = document.querySelector('.drag-origen');
                if (resto) resto.classList.remove('drag-origen');
                return;
            }
        }

        // ---------- Fuera de una casilla o destino inválido ----------
        quitarFantasma();
        if (dragState.celdaOrigen) dragState.celdaOrigen.classList.remove('drag-origen');
        limpiarResaltados();
        resetEstado();
    }

    function resetEstado() {
        if (dragState.celdaOrigen) {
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
        // 🔎 Marca de versión: si en consola ves v22, el navegador ya cargó
        //    las mejoras de fluidez (transform + rAF + encaje instantáneo).
        window.__dragPerfV = 22;
        console.log('🎴 DragDrop estilo Solitario inicializado (v22 - encaje instantáneo)');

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

    console.log('✅ dragDrop.js cargado (v19 - FIX drag de objetos)');
})();
