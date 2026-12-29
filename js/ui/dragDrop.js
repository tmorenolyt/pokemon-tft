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
        hoverElemento: null,
        rafPendiente: null,
        punteroX: 0,
        punteroY: 0,
        escalaFantasma: 1,
        // 🃏 Inclinación estilo Solitario (según la velocidad horizontal)
        rot: 0,
        ultimoX: 0,
        ultimoT: 0,
        btnVenderRects: null,
        ghostX: 0,
        ghostY: 0,
    };

    // Umbral corto: la carta "despega" casi al instante (antes 6 px, que con
    // movimientos lentos se notaba como un pequeño enganche).
    const UMBRAL_DRAG = 3;

    // ============================================================
    // HELPERS
    // ============================================================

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

    // V30: una única superficie continua por debajo de ambos tableros.
    // Los únicos nodos por casilla son las discretas marcas de colocación.
    const marcasAlcance = new Map();
    let zonaAlcanceActual = new Map();
    let lienzoAlcance = null;

    function quitarLienzoAlcance() {
        if (lienzoAlcance) lienzoAlcance.remove();
        lienzoAlcance = null;
        zonaAlcanceActual = new Map();
    }

    function limpiarColoresDeSeleccion() {
        for (const marca of marcasAlcance.values()) marca.remove();
        marcasAlcance.clear();
        quitarLienzoAlcance();
        dragState.coloresAplicados = false;
    }

    // Trazar solo aristas exteriores, descartando todas las compartidas.
    function contornosAlcance(zona, ancho, alto) {
        const aristas = new Map();
        const unir = (ax,ay,bx,by) => {
            const k = ax+':'+ay, fin = bx+':'+by;
            if (!aristas.has(k)) aristas.set(k, []);
            aristas.get(k).push(fin);
        };
        for (const i of zona) {
            const x = i % ancho, y = Math.floor(i / ancho);
            if (y === 0 || !zona.has(i-ancho)) unir(x,y,x+1,y);
            if (x === ancho-1 || !zona.has(i+1)) unir(x+1,y,x+1,y+1);
            if (y === alto-1 || !zona.has(i+ancho)) unir(x+1,y+1,x,y+1);
            if (x === 0 || !zona.has(i-1)) unir(x,y+1,x,y);
        }
        const contornos = [];
        while (aristas.size) {
            const inicial = aristas.keys().next().value, camino = [inicial];
            let actual = inicial;
            do {
                const destinos = aristas.get(actual);
                if (!destinos || !destinos.length) break;
                actual = destinos.pop();
                if (!destinos.length) aristas.delete(camino[camino.length-1]);
                camino.push(actual);
            } while (actual !== inicial);
            if (camino[camino.length-1] === inicial) contornos.push(camino);
        }
        return contornos;
    }

    // Usar las posiciones físicas de las casillas: funciona incluso con
    // la arena espejada de J2 o un tamaño de tablero diferente en móvil.
    function agruparGeometriaAlcance(casillas, zona) {
        const rects = [];
        for (const celda of casillas) {
            const indice = Number(celda.dataset.indice), tipo = celda.dataset.tipo;
            if (!['tablero','enemigo'].includes(tipo) || !Number.isInteger(indice)) continue;
            const r = celda.getBoundingClientRect();
            if (!(r.width > 0 && r.height > 0)) continue;
            const pos = coordsDesdeIndice(indice, tipo === 'tablero' ? 'player' : 'enemy');
            rects.push({celda, tipo, f:pos._filaGlobal, c:pos._colGlobal, r});
        }
        const visibles = new Set(Array.from(zona.values(), dato => dato.celda));
        const agrupar = lista => {
            const columnas = new Map(), filas = new Map();
            for (const dato of lista) {
                if (!columnas.has(dato.c)) columnas.set(dato.c, dato.r);
                if (!filas.has(dato.f)) filas.set(dato.f, dato.r);
            }
            const cols = [...columnas].sort((a,b)=>(a[1].left+a[1].right)-(b[1].left+b[1].right));
            const rows = [...filas].sort((a,b)=>(a[1].top+a[1].bottom)-(b[1].top+b[1].bottom));
            if (!cols.length || !rows.length) return null;
            const cIndex = new Map(cols.map(([c],i)=>[c,i]));
            const fIndex = new Map(rows.map(([f],i)=>[f,i]));
            const xs = [cols[0][1].left, ...cols.slice(1).map((v,i)=>(cols[i][1].right+v[1].left)/2),cols[cols.length-1][1].right];
            const ys = [rows[0][1].top, ...rows.slice(1).map((v,i)=>(rows[i][1].bottom+v[1].top)/2),rows[rows.length-1][1].bottom];
            const indices = new Set(lista.filter(d=>visibles.has(d.celda)).map(d=>fIndex.get(d.f)*cols.length+cIndex.get(d.c)));
            return {xs,ys,ancho:cols.length,alto:rows.length,indices};
        };
        // En una presentación apilada (o con una mitad desplazada) no
        // rellenar el hueco entre tableros: mostrar cada contorno separado.
        const j = rects.filter(d=>d.tipo==='tablero'), e = rects.filter(d=>d.tipo==='enemigo');
        if (j.length && e.length) {
            const limites = lista => ({
                left:Math.min(...lista.map(d=>d.r.left)),
                right:Math.max(...lista.map(d=>d.r.right)),
                top:Math.min(...lista.map(d=>d.r.top)),
                bottom:Math.max(...lista.map(d=>d.r.bottom))
            });
            const a=limites(j),b=limites(e);
            const cruzanX = Math.min(a.right,b.right)-Math.max(a.left,b.left)>2;
            const desalineados = Math.abs(a.top-b.top)>3 || Math.abs(a.bottom-b.bottom)>3;
            if (cruzanX || desalineados) return [agrupar(j),agrupar(e)].filter(Boolean);
        }
        return [agrupar(rects)].filter(Boolean);
    }

    function dibujarPerimetroAlcance(casillas, zona) {
        const arena = document.querySelector('#juegoContainer .arena-row');
        if (!arena || !zona.size) { quitarLienzoAlcance(); return; }
        if (!lienzoAlcance || !lienzoAlcance.isConnected) {
            lienzoAlcance = document.createElement('canvas');
            lienzoAlcance.className = 'alcance-perimetro-canvas';
            lienzoAlcance.setAttribute('aria-hidden','true');
            arena.appendChild(lienzoAlcance);
        }
        const box = lienzoAlcance.getBoundingClientRect();
        if (!(box.width > 0 && box.height > 0)) { quitarLienzoAlcance(); return; }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w=Math.round(box.width*dpr), h=Math.round(box.height*dpr);
        if (lienzoAlcance.width!==w || lienzoAlcance.height!==h) {
            lienzoAlcance.width=w; lienzoAlcance.height=h;
        }
        const ctx=lienzoAlcance.getContext('2d');
        if (!ctx) { quitarLienzoAlcance(); return; }
        ctx.setTransform(w/box.width,0,0,h/box.height,0,0);
        ctx.clearRect(0,0,box.width,box.height);
        ctx.lineJoin='round';ctx.lineCap='round';
        const centro = [...zona.values()].find(d=>d.centro);
        const dest = centro && centro.celda.getBoundingClientRect();
        const escala = Math.max(.65,Math.min(1.35,(dest?.width || 105)/105));
        const grupos = agruparGeometriaAlcance(casillas,zona);
        ctx.beginPath();
        for (const grupo of grupos) {
            for (const camino of contornosAlcance(grupo.indices,grupo.ancho,grupo.alto)) {
                camino.forEach((v,i)=>{
                    const [x,y]=v.split(':').map(Number);
                    const px=grupo.xs[x]-box.left, py=grupo.ys[y]-box.top;
                    if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
                });
                ctx.closePath();
            }
        }
        ctx.fillStyle='rgba(25,48,79,.17)';ctx.fill('evenodd');
        ctx.strokeStyle='rgba(20,40,59,.86)';ctx.lineWidth=2.2*escala;ctx.stroke();
        ctx.strokeStyle='rgba(195,230,246,.85)';ctx.lineWidth=.85*escala;ctx.stroke();
        // Cuatro esquinas doradas, sin rectángulo ni relleno adicional.
        if (dest && dest.width>0 && dest.height>0) {
            const pad=5*escala,l=dest.left-box.left+pad,t=dest.top-box.top+pad;
            const r=dest.right-box.left-pad,b=dest.bottom-box.top-pad;
            const n=Math.max(0,Math.min((r-l)*.23,(b-t)*.23,16*escala));
            ctx.beginPath();
            ctx.moveTo(l,t+n);ctx.lineTo(l,t);ctx.lineTo(l+n,t);
            ctx.moveTo(r-n,t);ctx.lineTo(r,t);ctx.lineTo(r,t+n);
            ctx.moveTo(r,b-n);ctx.lineTo(r,b);ctx.lineTo(r-n,b);
            ctx.moveTo(l+n,b);ctx.lineTo(l,b);ctx.lineTo(l,b-n);
            ctx.strokeStyle='rgba(24,40,58,.92)';ctx.lineWidth=3.6*escala;ctx.stroke();
            ctx.strokeStyle='#ffe0a0';ctx.lineWidth=1.65*escala;ctx.stroke();
        }
        zonaAlcanceActual=zona;
    }

    function rangoContiene(tipoBase, indiceBase, tipoCelda, indiceCelda, rango) {
        if (tipoBase === tipoCelda) return estaEnRango(indiceBase, indiceCelda, rango);
        return tipoBase === 'tablero'
            ? estaEnRangoEntreTableros(indiceBase, indiceCelda, rango)
            : estaEnRangoEntreTableros(indiceCelda, indiceBase, rango);
    }

    function origenEsBanco(tipo) {
        return tipo === 'banquillo' || tipo === 'enemigoBanquillo';
    }

    // Mismo límite que moverUnidad: si el tablero está lleno todavía se
    // puede intercambiar con una unidad que ya esté desplegada.
    function tableroLlenoParaBanco(tipoOrigen) {
        return tipoOrigen === 'banquillo' && !window.modoCreativo &&
            typeof maxUnidadesTablero === 'function' &&
            tablero.filter(u => u !== null).length >= maxUnidadesTablero();
    }

    function mostrarSoloColocacion() {
        if (origenEsBanco(dragState.tipoOrigen)) {
            aplicarColoresDeSeleccion(dragState.tipoOrigen, dragState.indiceOrigen, dragState.unidad);
        } else limpiarColoresDeSeleccion();
    }

    function aplicarColoresDeSeleccion(tipoOrigen, indiceOrigen, unidad, indiceHover = null) {
        if (!unidad || (typeof combatiendo !== 'undefined' && combatiendo)) {
            limpiarColoresDeSeleccion(); return;
        }
        const tipoBase = tipoOrigen === 'banquillo' ? 'tablero'
            : tipoOrigen === 'enemigoBanquillo' ? 'enemigo' : tipoOrigen;
        const desdeBanco = origenEsBanco(tipoOrigen);
        if (!['tablero','enemigo'].includes(tipoBase)) {
            limpiarColoresDeSeleccion(); return;
        }
        const lleno = desdeBanco && tableroLlenoParaBanco(tipoOrigen);
        const indiceBase = indiceHover === null ? (desdeBanco ? null : indiceOrigen) : indiceHover;
        const muestraRango = Number.isInteger(indiceBase) && indiceBase >= 0 &&
            (!lleno || !!obtenerUnidadDe(tipoBase, indiceBase));
        const rango = muestraRango ? obtenerRangoAtaque(unidad) : 0;
        const casillas = Array.from(document.querySelectorAll(
            '#playerBoard > .board-cell[data-indice]:not(.drag-ghost), #enemigoBoard > .board-cell[data-indice]:not(.drag-ghost)'
        ));
        const zona = new Map(), colocacion = new Map();
        const clave = (f,c) => f + ':' + c;
        for (const celda of casillas) {
            const tipo = celda.dataset.tipo;
            const indice = Number(celda.dataset.indice);
            if (!['tablero','enemigo'].includes(tipo) || !Number.isInteger(indice)) continue;
            const centro = muestraRango && tipo === tipoBase && indice === indiceBase;
            if (desdeBanco && !muestraRango && tipo === tipoBase && (!lleno || !!obtenerUnidadDe(tipo, indice))) {
                colocacion.set(celda, true);
            }
            if (!muestraRango || (!centro && !rangoContiene(tipoBase, indiceBase, tipo, indice, rango))) continue;
            const pos = coordsDesdeIndice(indice, tipo === 'tablero' ? 'player' : 'enemy');
            zona.set(clave(pos._filaGlobal, pos._colGlobal), {celda, centro, f:pos._filaGlobal, c:pos._colGlobal});
        }
        // Solo mientras se arrastra desde el banco sin destino aparecen
        // las pequeñas marcas cian. Al entrar: únicamente el perímetro.
        for (const [celda,marca] of marcasAlcance) {
            if (!colocacion.has(celda) || !marca.isConnected) {
                marca.remove(); marcasAlcance.delete(celda);
            }
        }
        for (const celda of colocacion.keys()) {
            if (marcasAlcance.has(celda)) continue;
            const marca = document.createElement('span');
            marca.className = 'indicador-suelo-drag colocacion-suelo';
            marca.setAttribute('aria-hidden','true');
            celda.appendChild(marca);
            marcasAlcance.set(celda,marca);
        }
        if (zona.size) dibujarPerimetroAlcance(casillas,zona);
        else quitarLienzoAlcance();
        dragState.coloresAplicados = marcasAlcance.size > 0 || zonaAlcanceActual.size > 0;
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

    // v26: la representación visual es independiente de las celdas y
    // de sus escalas CSS. Nunca se clona una carta ni se añade al grid.
    function crearFantasma(unidad, e, soloConstruir) {
        const origen = dragState.celdaOrigen;
        const sprite = origen && origen.querySelector('.unit-sprite');
        if (!sprite) return;
        const rect = sprite.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) return;
        const cs = getComputedStyle(sprite);
        const src = sprite.currentSrc || sprite.getAttribute('src');
        if (!src) return;

        const ghost = document.createElement('div');
        ghost.className = 'drag-ghost drag-sprite-libre';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';

        // El rect ya incluye el escalado y desplazamiento visual por especie.
        // Aplicar únicamente la orientación horizontal, nunca otra escala.
        let flip = Number(cs.getPropertyValue('--sprite-flip')) === -1 ? -1 : 1;
        const matriz = /^matrix(?:3d)?\(([^,]+)/.exec(cs.transform || '');
        if (matriz && Number(matriz[1]) !== 0) flip = Number(matriz[1]) < 0 ? -1 : 1;
        ghost.style.setProperty('--drag-sprite-flip', String(flip));

        const img = document.createElement('img');
        img.alt = '';
        img.draggable = false;
        img.src = src;
        img.style.objectFit = cs.objectFit || 'contain';
        img.style.objectPosition = cs.objectPosition || 'center';
        ghost.appendChild(img);

        // Fullscreen de un elemento concreto: su capa superior es la única
        // visible. En fullscreen de html y en modo normal, usar body.
        const pantalla = document.fullscreenElement || document.webkitFullscreenElement;
        const capa = pantalla && pantalla !== document.documentElement
            ? pantalla : document.body;

        dragState.offsetX = dragState.startX - rect.left;
        dragState.offsetY = dragState.startY - rect.top;
        dragState.fantasma = ghost;
        _moverFantasma(e.clientX - dragState.offsetX, e.clientY - dragState.offsetY);
        if (soloConstruir) ghost.classList.add('ghost-pendiente');
        capa.appendChild(ghost);
        if (!soloConstruir) activarFantasma(unidad);
    }

    function activarFantasma(unidad) {
        const ghost = dragState.fantasma;
        if (!ghost) return;
        ghost.classList.remove('ghost-pendiente');
        document.body.classList.add('dragging-active');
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
        if (typeof combatiendo !== 'undefined' && combatiendo && dragState.coloresAplicados) limpiarColoresDeSeleccion();
        if (clave === dragState.hoverClave && cell === dragState.hoverElemento &&
            (!lienzoAlcance || lienzoAlcance.isConnected)) return;
        dragState.hoverClave = clave;
        dragState.hoverElemento = cell;

        _limpiarMarcasDestino();
        if (!cell) { mostrarSoloColocacion(); return; }

        const tipoDestino = cell.dataset.tipo;
        const indiceDestino = parseInt(cell.dataset.indice, 10);
        if (isNaN(indiceDestino)) { mostrarSoloColocacion(); return; }
        const destinoEsTablero = tipoDestino === 'tablero' || tipoDestino === 'enemigo';
        const destinoLleno = tipoDestino === 'tablero' && tableroLlenoParaBanco(dragState.tipoOrigen) && !obtenerUnidadDe(tipoDestino, indiceDestino);
        const destinoValido = esDestinoValido(dragState.tipoOrigen, tipoDestino) && !destinoLleno;
        if (destinoEsTablero && destinoValido) {
            aplicarColoresDeSeleccion(dragState.tipoOrigen, dragState.indiceOrigen, dragState.unidad, indiceDestino);
        } else {
            mostrarSoloColocacion();
        }

        if (tipoDestino === dragState.tipoOrigen && indiceDestino === dragState.indiceOrigen) return;

        if (destinoValido) {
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
        // La selección y el arrastre nativos arrancan ANTES del pointermove.
        // Cancelar el default desde el inicio: los eventos pointer/click
        // siguen disponibles y los objetos equipados se excluyeron arriba.
        if (e.cancelable) e.preventDefault();
        if (e.pointerType === 'mouse') {
            try { window.getSelection()?.removeAllRanges(); } catch (_) {}
        }

        // 🧩 Al pulsar un Pokémon (incluso si se deja pulsado sin moverlo)
        // se cierra la sinergia que estuviera abierta en el panel, igual que
        // al moverlo. No espera al evento click (que solo llega al soltar).
        if (typeof window.cerrarSinergiasAlMover === 'function') {
            try { window.cerrarSinergiasAlMover(); } catch (e) { }
        }

        document.querySelectorAll('.drag-ghost:not(.drag-sprite-libre), .drag-clon').forEach(el => el.remove());
        dragState.activo = true;
        dragState.tipoOrigen = tipo;
        dragState.indiceOrigen = indice;
        dragState.unidad = unidad;
        dragState.celdaOrigen = cell;
        dragState.startX = e.clientX;
        dragState.startY = e.clientY;
        dragState.umbralSuperado = false;
        dragState.pointerId = e.pointerId;
        dragState.coloresAplicados = false;
        dragState.indiceHover = null;
        dragState.hoverClave = null;
        dragState.hoverElemento = null;
        dragState.escalaFantasma = 1;
        dragState.rot = 0;
        dragState.ultimoX = 0;
        dragState.ultimoT = 0;
        dragState.btnVenderRects = null;
        dragState.ghostX = 0;
        dragState.ghostY = 0;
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

        if (!dragState.fantasma) return;
        if (dragState.celdaOrigen && !dragState.celdaOrigen.isConnected) {
            const selector = '[data-tipo="' + dragState.tipoOrigen + '"][data-indice="' + dragState.indiceOrigen + '"]';
            dragState.celdaOrigen = document.querySelector('.board-cell' + selector + ', .bank-cell' + selector);
        }
        if (dragState.celdaOrigen) {
            dragState.celdaOrigen.classList.add('drag-origen');
        }

        // Sin rotación ni escala: la carta sigue al cursor tal cual.
        _moverFantasma(x - dragState.offsetX, y - dragState.offsetY);

        const btnVenderSobre = getBotonVenderSobre({ clientX: x, clientY: y });

        if (btnVenderSobre) {
            btnVenderSobre.classList.add('drag-hover');
            _limpiarMarcasDestino();
            limpiarColoresDeSeleccion();
            dragState.hoverClave = null;
            dragState.hoverElemento = null;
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
        dragState.hoverElemento = null;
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
            if (dragState.fantasma) { try { dragState.fantasma.remove(); } catch (e) { } dragState.fantasma = null; }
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

                // Retirar la representación visual antes del render real.
                // No hay encaje tardío ni clon que pueda parecer una carta.
                quitarFantasma();
                limpiarResaltados();
                resetEstado();

                try {
                    if (typeof moverUnidad === 'function') {
                        moverUnidad(tipoOrigen, indiceOrigen, tipoDestino, indiceDestino);
                        // 🔉 Confirmación suave al colocar (respeta Efectos)
                        try { if (typeof playUISound === 'function') playUISound('click-v2.mp3', 0.28); } catch (e) { }
                    }
                } catch (err) {
                    console.error('❌ Error al soltar en drag:', err);
                }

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
        if (dragState.fantasma) dragState.fantasma.remove();
        limpiarColoresDeSeleccion();
        document.querySelectorAll('.drag-ghost, .drag-clon').forEach(el => el.remove());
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
        dragState.ghostX = 0;
        dragState.ghostY = 0;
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
        dragState.hoverElemento = null;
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
        initDragDrop();
        cell.draggable = false;
        if (cell.dataset.dragEnganchado === '1') return;
        cell.dataset.dragEnganchado = '1';

        cell.addEventListener('pointerdown', function (e) {
            onPointerDown(e, tipo, indice, cell);
        });
    }

    let dragInicializado = false;
    let arrastresNativosBloqueados = 0;
    function initDragDrop() {
        if (dragInicializado) return;
        dragInicializado = true;
        console.log('🎴 DragDrop inicializado (v30 - perimetro suave)');

        document.addEventListener('dragstart', function (e) {
            const dentroDeCelda = e.target?.closest?.('.board-cell, .bank-cell, .drag-ghost');
            if (dragState.activo || dentroDeCelda) {
                e.preventDefault();
                arrastresNativosBloqueados++;
                return false;
            }
        }, true);

        document.addEventListener('dragover', function (e) {
            const dentroDeCelda = e.target?.closest?.('.board-cell, .bank-cell');
            if (dentroDeCelda) {
                e.preventDefault();
            }
        }, true);

        document.addEventListener('drop', function (e) {
            const dentroDeCelda = e.target?.closest?.('.board-cell, .bank-cell');
            if (dentroDeCelda) {
                e.preventDefault();
            }
        }, true);

        document.addEventListener('selectstart', function (e) {
            const dentroDeCelda = e.target?.closest?.('.board-cell, .bank-cell, .drag-ghost');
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
            if (dragState.activo && dragState.umbralSuperado) {
                dragState.hoverClave = null;
                _procesarMovimiento();
            }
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

    window.__dragPerfV = 30;
    window.diagnosticoArrastre = function () {
        const celdas = Array.from(document.querySelectorAll('#playerBoard > .board-cell.has-unit, #enemigoBoard > .board-cell.has-unit'));
        return {
            version: window.__dragPerfV,
            inicializado: dragInicializado,
            activo: dragState.activo,
            nativosBloqueados: arrastresNativosBloqueados,
            clones: Array.from(document.querySelectorAll('.drag-ghost, .drag-clon')).map(el=>el.className),
            celdas: celdas.map(el => {
                const cs = getComputedStyle(el);
                const sp = el.querySelector('.unit-sprite');
                const r = sp?.getBoundingClientRect();
                return { indice:el.dataset.indice, lado:el.dataset.tipo,
                    nombre:el.querySelector('.unit-name')?.textContent,
                    fondo:cs.background, sombra:cs.boxShadow, opacidad:cs.opacity,
                    sprite:r ? [Math.round(r.width),Math.round(r.height)] : null };
            }),
            js: document.querySelector('script[src*="js/bundle.js"]')?.getAttribute('src'),
            css: document.querySelector('link[href*="css/bundle.css"]')?.getAttribute('href')
        };
    };
    console.log('✅ dragDrop.js cargado (v30 - perimetro suave)');
})();
