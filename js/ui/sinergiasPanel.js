// ============================================================
// PANEL DE SINERGIAS — LISTA + DETALLE (estilo TFT)
// Archivo: js/ui/sinergiasPanel.js
// ------------------------------------------------------------
// Se abre al hacer clic en cualquier sinergia (tipo o clase) y
// muestra, a la izquierda, la lista completa con sus contadores y,
// a la derecha, el detalle de la sinergia seleccionada:
//   - bonus actual y escalado por niveles (2★ → 6★)
//   - campeones que tienen esa sinergia, resaltando los tuyos
//
// Reutiliza obtenerDatosSinergia() de sinergiaCarta.js, así que no
// duplica el cálculo de familias, chips ni niveles.
// ============================================================
(function () {
    'use strict';

    const ESTADO = {
        abierto: false,
        lado: 'player',
        seleccion: null,        // { nombre, esClase }
        el: null,
        listaEl: null,
        detalleEl: null,
        subtituloEl: null,
        pieEl: null,
        debounce: null,
        firma: ''
    };

    // ------------------------------------------------------------
    // HELPERS
    // ------------------------------------------------------------
    function esc(texto) {
        return String(texto == null ? '' : texto)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // ============================================================
    // 🌱 SEMILLA MILAGRO (solo en la fila de Planta)
    // Tramos acumulativos: 0/10 · 10/40 · 40/80 · 80/120 · 120/180
    // El icono cambia de aspecto en cada tramo.
    // ============================================================
    const TRAMOS_SEMILLA = [10, 40, 80, 120, 180];
    const TRAMOS_AURA = [5, 15, 25, 40, 60];

    // Contador "actual / siguiente umbral" (6 → 6/10, 10 → 10/40, 45 → 45/80…)
    function tramoDe(valores, total) {
        const n = Math.max(0, Math.floor(Number(total) || 0));
        for (let i = 0; i < valores.length; i++) {
            if (n < valores[i]) return { nivel: i + 1, texto: n + '/' + valores[i] };
        }
        const max = valores[valores.length - 1];
        return { nivel: valores.length, texto: max + '/' + max };
    }

    function tramoSemillaMilagro(total) {
        return tramoDe(TRAMOS_SEMILLA, total);
    }

    function semillasDelLado() {
        if (ESTADO.lado === 'enemy') {
            return (typeof window.semillasEnemigoNuevaVerde === 'number') ? window.semillasEnemigoNuevaVerde : 0;
        }
        return (typeof window.semillasNuevaVerde === 'number') ? window.semillasNuevaVerde : 0;
    }

    // 🌑 Stacks del Aura de Miedo del lado que se está viendo
    function stacksAuraDelLado() {
        if (ESTADO.lado === 'enemy') {
            return (typeof window.enemyFearAuraStacks === 'number') ? window.enemyFearAuraStacks : 0;
        }
        return (typeof window.fearAuraStacks === 'number') ? window.fearAuraStacks : 0;
    }

    // s.icono / data.icono es un string con <img src="..."> o un emoji
    function iconoHTML(icono) {
        if (!icono) return '';
        const m = String(icono).match(/src="([^"]+)"/);
        if (m) return '<img src="' + m[1] + '" alt="" loading="lazy">';
        return '<span class="spl-emoji">' + esc(icono) + '</span>';
    }

    function sinergiasDelLado() {
        const todas = window.sinergiasActuales || {};
        const lista = todas[ESTADO.lado] || [];
        return Array.isArray(lista) ? lista : [];
    }

    // En escritorio el panel vive siempre visible (como el ranking): el
    // botón 📦 lo cambia por el baúl y ⚔️ lo vuelve a poner. En pantallas
    // pequeñas se mantiene el comportamiento de abrir/cerrar a mano.
    function autoPanel() {
        if (window.innerWidth >= 761 && window.innerHeight >= 620) return true;
        // 🆕 En móvil horizontal ancho los paneles van FIJOS a los lados,
        //    igual que en PC (ver css/mobile.css → "PANELES FIJOS A LOS
        //    LADOS"). Por debajo de 770 px se mantiene el abrir/cerrar manual.
        return window.matchMedia('(max-height: 700px) and (min-width: 770px) and (max-width: 1100px)').matches;
    }

    function enPartida() {
        const j = document.getElementById('juegoContainer');
        if (!j) return false;
        const cs = window.getComputedStyle(j);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return j.getBoundingClientRect().width > 0;
    }

    // El contenedor puede estar visible un instante antes de tener medidas
    // (transición de entrada): la clase de layout se aplica igual para no
    // enseñar ni un frame de la interfaz antigua.
    function juegoVisible() {
        const j = document.getElementById('juegoContainer');
        if (!j) return false;
        const cs = window.getComputedStyle(j);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
    }

    function actualizarClaseLayout() {
        // En escritorio el layout nuevo se aplica SIEMPRE (también con el
        // juego oculto en el menú, donde no afecta a nada porque todas las
        // reglas van dentro de #juegoContainer). Así, al darle a Jugar el
        // juego ya nace con la interfaz nueva: ni un frame de la antigua.
        //
        // 📱 En móvil horizontal también se aplica el layout nuevo (bancos
        // verticales + barra de monedas + sinergias en el dock). Las medidas
        // finas las ajusta css/mobile.css.
        const esMovilHorizontal = window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
        const on = autoPanel() || esMovilHorizontal;
        document.body.classList.toggle('tft-layout', on);
        return on;
    }

    // El panel va pegado a la DERECHA (el ranking ocupa la izquierda),
    // arrancando justo debajo de la cabecera y terminando antes del
    // banquillo: así no tapa información ni impide arrastrar desde el banco.
    function aplicarGeometria() {
        const body = document.body;
        const quitar = function () {
            body.style.removeProperty('--spl-top');
            body.style.removeProperty('--spl-h');
            body.style.removeProperty('--spl-left');
            body.style.removeProperty('--spl-right');
            body.style.removeProperty('--spl-top-movil');
            body.style.removeProperty('--spl-bank-shift');
        };

        // Clase estable de layout: no depende de si el panel de sinergias
        // o el baúl están abiertos, así al abrir datos de combate (o
        // cualquier otro panel) la interfaz NO vuelve a la antigua.
        if (!actualizarClaseLayout()) {
            quitar();
            return;
        }

        // Si aún no hay medidas (primer frame de la entrada), esperamos al
        // siguiente tick para calcular la geometría, pero la clase ya está.
        if (!enPartida()) { quitar(); return; }

        const col = document.querySelector('#juegoContainer .side-column-player');
        const traits = col ? col.querySelector('.traits-vertical') : null;
        if (!traits) { quitar(); return; }

        // El panel arranca bajo el panel del entrenador y llega hasta el
        // final de la columna, así queda alto y estrecho.
        const info = col.querySelector('.player-info-panel');
        const cr = col.getBoundingClientRect();
        const ir = info ? info.getBoundingClientRect() : traits.getBoundingClientRect();
        let top = Math.round(ir.bottom + 8);
        const esMovil = window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
        // 🕹️ En móvil el dock lateral va centrado a la derecha del panel, así
        // que no hay que empujar el panel hacia abajo por su culpa.
        // 🏆 El panel se alinea con la parte de arriba del ranking.
        if (esMovil) {
            const rk = document.getElementById('rankingTorneo');
            if (rk) {
                const rr = rk.getBoundingClientRect();
                if (rr.height > 0 && rr.top > 0) {
                    body.style.setProperty('--spl-top-movil', Math.round(rr.top) + 'px');
                }
            }
        }
        // Nunca más allá del borde visible de la ventana (la columna puede
        // ser más alta que la pantalla y el panel quedaría cortado).
        let fondo = Math.min(cr.bottom, window.innerHeight) - 8;

        // 🚫 No invadir el banco: la lista termina justo encima de él.
        // Antes llegaba hasta el fondo de la columna y, como el panel es
        // clicable, se comía el pointerdown de las casillas del banco
        // (parecía que el arrastre "no enganchaba").
        const banco = col.querySelector('.bank-container-player');
        const rb = banco ? banco.getBoundingClientRect() : null;
        if (rb && rb.height > 0 && rb.top > top) {
            fondo = Math.min(fondo, Math.round(rb.top) - 8);
        }
        const alto = Math.max(120, Math.round(fondo - top));

        body.style.setProperty('--spl-top', top + 'px');
        body.style.setProperty('--spl-h', alto + 'px');

        // 🆕 La LISTA va pegada al borde DERECHO (--spl-right). Se sigue
        // guardando --spl-left para el baúl del creativo (que va a la
        // izquierda, como espejo del baúl del rival).
        body.style.setProperty('--spl-right', '8px');
        body.style.setProperty('--spl-left', '8px');

        // El panel ya no vive a la izquierda, así que el banco vertical no
        // necesita apartarse hacia la derecha.
        body.style.setProperty('--spl-bank-shift', '0px');

        // Si hay una sinergia abierta, recalcular su separación del banco
        ajustarDetalleDerechaBanco();
    }

    // 🆕 Con el panel a la derecha, el detalle se abre a la IZQUIERDA de la
    // lista (row-reverse). El banco queda abajo o en la columna izquierda,
    // así que no hay que apartar el detalle: solo se limpian los márgenes
    // que pudieran quedar de la posición antigua.
    function ajustarDetalleDerechaBanco() {
        const det = ESTADO.detalleEl;
        if (!det) return;
        det.style.marginLeft = '';
        det.style.marginRight = '';
    }

    // Mantiene el panel abierto mientras se juega en escritorio.
    function mantenerPanel() {
        if (window.CreativeMovLab?.visible) return;
        // En la pantalla de resultados finales (victoria/derrota total) el
        // panel no debe aparecer.
        if (window._pantallaFinalAbierta) {
            if (ESTADO.abierto) cerrar();
            return;
        }
        if (!enPartida()) {
            // Si el contenedor está visible pero aún no tiene medidas
            // (primer frame de la entrada) NO cerramos: evitaría el
            // parpadeo abrir/cerrar. Solo se cierra fuera del juego.
            if (!juegoVisible()) {
                if (ESTADO.abierto) cerrar();
            }
            actualizarClaseLayout();
            return;
        }
        // En pantallas pequeñas se mantiene el abrir/cerrar manual.
        if (!autoPanel()) return;
        if (baulAbierto()) return;   // el baúl ocupa el mismo hueco
        aplicarGeometria();
        if (ESTADO.abierto) return;
        if (window.panelDatosCombateAbierto) return;
        abrir(null, false, 'player');
    }

    // Firma de la lista: evita re-renderizar (y perder el scroll/alineación)
    // cuando getSinergiasActivas() se llama muchas veces por segundo.
    function firmaLista() {
        return sinergiasDelLado().map(function (s) {
            return (s.tipo || 'tipo') + ':' + s.nombre + ':' + s.nivelActual + ':' + s.nivelMaximo + ':' + (s.activa ? 1 : 0);
        }).join('|') + '#sem:' + semillasDelLado() + '#aura:' + stacksAuraDelLado();
    }

    function esClaseDe(s) {
        return s && s.tipo === 'clase';
    }

    // ------------------------------------------------------------
    // ANIMACIONES DE LA LISTA (cuadrados, activación, cartas y FLIP)
    // ------------------------------------------------------------
    // Todo es presentación: los datos (nivel, umbrales, activa) vienen
    // siempre de sinergiasActuales. Las filas se reutilizan por id de
    // sinergia para poder animar la reordenación y no parpadear.
    const ANIM = {
        lado: null,                 // lado del último render (detecta espía/cambio de lado)
        estado: new Map(),          // id -> { count, tier, active }
        filas: new Map(),           // id -> button.spl-row
        temporales: new WeakMap(),  // elemento -> { clase: timer }
        efectos: new Set(),         // nodos .synergy-card-effect vivos
        timersEfectos: new Set(),
        slots: new Map()            // índice de casilla -> Set de huecos ocupados
    };
    const mqMovimientoReducido = (typeof window.matchMedia === 'function')
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };
    const ORDEN_HUECOS = [0, 1, -1, 2, -2, 3, -3];

    function movimientoReducido() {
        return !!(mqMovimientoReducido && mqMovimientoReducido.matches);
    }

    function idSinergia(s) {
        return (esClaseDe(s) ? 'clase:' : 'tipo:') + s.nombre;
    }

    // Umbrales reales de activación definidos por el juego.
    function umbralesSinergia(s) {
        const datos = esClaseDe(s)
            ? (typeof CLASS_SYNERGIES !== 'undefined' ? CLASS_SYNERGIES : null)
            : (typeof TYPE_SYNERGIES !== 'undefined' ? TYPE_SYNERGIES : null);
        const def = datos ? datos[s.nombre] : null;
        if (!def) return [];
        return Object.keys(def)
            .map(Number)
            .filter(function (n) { return !isNaN(n); })
            .sort(function (a, b) { return a - b; });
    }

    // Nivel activo = cuántos umbrales reales se han alcanzado.
    function nivelDeSinergia(s) {
        const umbrales = umbralesSinergia(s);
        const n = Number(s.nivelActual) || 0;
        let nivel = 0;
        for (let i = 0; i < umbrales.length; i++) {
            if (n >= umbrales[i]) nivel++;
        }
        return nivel;
    }

    // Ruta de la imagen original de la sinergia (s.icono trae un <img>).
    function srcIconoSinergia(s) {
        const m = String(s.icono || '').match(/src="([^"]+)"/);
        return m ? m[1] : '';
    }

    // Clase temporal: se quita sola pasados `ms` (relanzable).
    function claseTemporal(el, clase, ms) {
        if (!el) return;
        let timers = ANIM.temporales.get(el);
        if (!timers) { timers = {}; ANIM.temporales.set(el, timers); }
        if (timers[clase]) clearTimeout(timers[clase]);
        el.classList.remove(clase);
        void el.offsetWidth;
        el.classList.add(clase);
        timers[clase] = setTimeout(function () {
            el.classList.remove(clase);
            delete timers[clase];
        }, ms + 40);
    }

    // ---------------- Efecto temporal sobre cartas aliadas ----------------
    function reservarHueco(indice) {
        let usados = ANIM.slots.get(indice);
        if (!usados) { usados = new Set(); ANIM.slots.set(indice, usados); }
        for (let i = 0; i < ORDEN_HUECOS.length; i++) {
            if (!usados.has(ORDEN_HUECOS[i])) {
                usados.add(ORDEN_HUECOS[i]);
                return ORDEN_HUECOS[i];
            }
        }
        return 0;
    }

    function liberarHueco(indice, hueco) {
        const usados = ANIM.slots.get(indice);
        if (!usados) return;
        usados.delete(hueco);
        if (!usados.size) ANIM.slots.delete(indice);
    }

    // Índices del tablero aliado cuyas unidades aportan a la sinergia.
    // Solo tablero propio: nunca rival, banquillo ni unidades ajenas.
    function indicesContribuyentes(s) {
        if (ESTADO.lado !== 'player') return [];
        if (typeof enModoEspiaVisual === 'function' && enModoEspiaVisual()) return [];
        if (typeof tablero === 'undefined' || !Array.isArray(tablero)) return [];
        const indices = [];
        for (let i = 0; i < tablero.length; i++) {
            const u = tablero[i];
            if (!u || !u.pokemon || u.esZacian) continue;
            if (esClaseDe(s)) {
                if (u.pokemon.clase === s.nombre) indices.push(i);
            } else if (Array.isArray(u.pokemon.tipos) && u.pokemon.tipos.indexOf(s.nombre) !== -1) {
                indices.push(i);
            }
        }
        return indices;
    }

    function mostrarEfectoCarta(indice, s) {
        if (movimientoReducido()) return;
        const src = srcIconoSinergia(s);
        if (!src) return;
        const wrapper = document.querySelector('#juegoContainer .board-wrapper-player')
            || document.querySelector('.board-wrapper-player');
        const cell = document.querySelector('#playerBoard .board-cell[data-tipo="tablero"][data-indice="' + indice + '"]');
        if (!wrapper || !cell || !cell.classList.contains('has-unit')) return;
        const cr = cell.getBoundingClientRect();
        const wr = wrapper.getBoundingClientRect();
        if (cr.width < 2 || cr.height < 2) return;

        const hueco = reservarHueco(indice);
        const efecto = document.createElement('div');
        efecto.className = 'synergy-card-effect';
        efecto.dataset.synergyId = idSinergia(s);
        efecto.style.left = Math.round(cr.left - wr.left) + 'px';
        efecto.style.top = Math.round(cr.top - wr.top) + 'px';
        efecto.style.width = Math.round(cr.width) + 'px';
        efecto.style.height = Math.round(cr.height) + 'px';

        const icono = document.createElement('img');
        icono.className = 'synergy-floating-icon';
        icono.src = src;
        icono.alt = '';
        icono.draggable = false;
        // Varias activaciones a la vez en la misma carta: iconos repartidos
        // horizontalmente para que no se superpongan.
        icono.style.setProperty('--floating-x', (hueco * 32) + 'px');
        efecto.appendChild(icono);
        wrapper.appendChild(efecto);
        ANIM.efectos.add(efecto);

        const timer = setTimeout(function () {
            ANIM.timersEfectos.delete(timer);
            ANIM.efectos.delete(efecto);
            if (efecto.parentNode) efecto.parentNode.removeChild(efecto);
            liberarHueco(indice, hueco);
        }, 1100);
        ANIM.timersEfectos.add(timer);
    }

    function iluminarCartas(s) {
        if (movimientoReducido()) return;
        const indices = indicesContribuyentes(s);
        for (let i = 0; i < indices.length; i++) mostrarEfectoCarta(indices[i], s);
    }

    function limpiarTemporalesFila(row) {
        if (!row) return;
        const timers = ANIM.temporales.get(row);
        if (timers) {
            Object.keys(timers).forEach(function (c) { clearTimeout(timers[c]); });
            ANIM.temporales.delete(row);
        }
        row.classList.remove('is-activating');
        const pips = row.querySelectorAll('.synergy-pip');
        for (let i = 0; i < pips.length; i++) {
            const t = ANIM.temporales.get(pips[i]);
            if (t) {
                Object.keys(t).forEach(function (c) { clearTimeout(t[c]); });
                ANIM.temporales.delete(pips[i]);
            }
            pips[i].classList.remove('is-new');
        }
        try {
            row.getAnimations().forEach(function (a) {
                if (a.id === 'synergy-reorder') a.cancel();
            });
        } catch (e) { }
    }

    function limpiarEfectosCartas() {
        ANIM.timersEfectos.forEach(function (t) { clearTimeout(t); });
        ANIM.timersEfectos.clear();
        ANIM.efectos.forEach(function (el) {
            if (el.parentNode) el.parentNode.removeChild(el);
        });
        ANIM.efectos.clear();
        ANIM.slots.clear();
    }

    // Deja la lista sin estado de animación (primera apertura, cambio de
    // jugador observado, cierre o partida nueva).
    function reiniciarAnimaciones(lado) {
        ANIM.estado.clear();
        ANIM.slots.clear();
        limpiarEfectosCartas();
        ANIM.filas.forEach(function (row) { limpiarTemporalesFila(row); });
        ANIM.lado = (lado === undefined) ? null : lado;
    }

    // ------------------------------------------------------------
    // CREAR DOM (una sola vez)
    // ------------------------------------------------------------
    function crearPanel() {
        // Si el nodo se quedó fuera del documento (p. ej. tras cambiar de
        // partida), se vuelve a crear en lugar de reutilizar uno huérfano.
        if (ESTADO.el && !document.body.contains(ESTADO.el)) {
            ESTADO.el = null;
            ESTADO.abierto = false;
        }
        if (ESTADO.el) return;

        const overlay = document.createElement('div');
        overlay.id = 'panelSinergiasOverlay';
        overlay.className = 'spl-overlay';
        overlay.innerHTML = `
            <div class="spl-shell" role="dialog" aria-modal="true" aria-label="Sinergias">
                <div class="spl-list">
                    <div class="spl-head">
                        <div class="spl-head-ico">📊</div>
                        <div class="spl-title">
                            <b>SINERGIAS</b>
                            <span class="spl-sub">0 sinergias</span>
                        </div>
                        <button type="button" class="spl-close" aria-label="Cerrar sinergias">✕</button>
                    </div>
                    <div class="spl-rows"></div>
                    <div class="spl-foot"><span class="spl-foot-count"><b>0</b> sinergias</span></div>
                </div>
                <div class="spl-detail"></div>
                <div class="spl-nv" id="splNuevaVerde"></div>
                <div class="spl-nv" id="splAuraMiedo"></div>
            </div>
        `;
        document.body.appendChild(overlay);

        // Panel nuevo: las filas se crean de cero y sin animaciones.
        ANIM.filas.clear();
        reiniciarAnimaciones();
        ESTADO.firma = '';

        ESTADO.el = overlay;
        ESTADO.listaEl = overlay.querySelector('.spl-rows');
        ESTADO.detalleEl = overlay.querySelector('.spl-detail');
        ESTADO.subtituloEl = overlay.querySelector('.spl-sub');
        ESTADO.pieEl = overlay.querySelector('.spl-foot-count');

        // 🖱️ Pulsar un Pokémon de tu equipo en el detalle abre su ficha
        // (y, al abrirse, se cierra la sinergia que estuviera seleccionada).
        ESTADO.detalleEl.addEventListener('click', function (e) {
            const ch = (e.target && e.target.closest) ? e.target.closest('.spl-champ.clickable') : null;
            if (!ch) return;
            e.stopPropagation();
            const tipo = ch.dataset.cartaTipo;
            const idx = parseInt(ch.dataset.cartaIndice, 10);
            if (!tipo || isNaN(idx)) return;
            if (typeof abrirCarta === 'function') abrirCarta(tipo, idx);
        });

        overlay.addEventListener('click', function (e) {
            // En escritorio el panel vive siempre abierto (como el ranking),
            // así que un clic fuera no lo cierra.
            if (e.target === overlay && !autoPanel()) cerrar();
        });
        overlay.querySelector('.spl-close').addEventListener('click', cerrar);

        // Un clic fuera del panel (tablero, banco, tienda...) cierra la
        // sinergia abierta: en PC se oculta solo el detalle y la lista sigue
        // abierta como el ranking; en móvil (panel desplegable) se cierra
        // todo el panel, igual que al mover un Pokémon.
        // Fase de captura: las casillas del tablero hacen stopPropagation().
        document.addEventListener('click', function (e) {
            if (!ESTADO.abierto) return;
            const t = e.target;
            if (t && t.closest) {
                if (t.closest('#panelSinergiasOverlay')) return;
                if (t.closest('#btnDockSinergias, #mobTraitsBtn')) return;
            }
            if (autoPanel()) {
                if (ESTADO.seleccion) limpiarSeleccion();
            } else {
                cerrar();
            }
        }, true);
    }

    // ------------------------------------------------------------
    // LISTA (filas persistentes por id + animaciones)
    // ------------------------------------------------------------
    // Crea una fila con la estructura del rediseño:
    //   [contador especial?] [nombre + cuadrados] [icono]
    function crearFilaSinergia(s) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'spl-row synergy-row';
        row.dataset.synergyId = idSinergia(s);

        // Contador especial (Semilla Milagro / Aura de Miedo) a la izquierda.
        const seed = document.createElement('span');
        seed.className = 'spl-seed';
        seed.style.display = 'none';
        row.appendChild(seed);

        const content = document.createElement('span');
        content.className = 'synergy-content';

        const name = document.createElement('span');
        name.className = 'synergy-name spl-row-name';

        const progress = document.createElement('span');
        progress.className = 'synergy-progress';

        content.appendChild(name);
        content.appendChild(progress);
        row.appendChild(content);

        const iconBox = document.createElement('span');
        iconBox.className = 'synergy-icon';

        const img = document.createElement('img');
        img.alt = '';
        img.draggable = false;
        img.loading = 'lazy';

        const emoji = document.createElement('span');
        emoji.className = 'synergy-icon-emoji';
        emoji.style.display = 'none';

        iconBox.appendChild(img);
        iconBox.appendChild(emoji);
        row.appendChild(iconBox);

        row._spl = {
            seed: seed,
            name: name,
            progress: progress,
            img: img,
            emoji: emoji,
            pips: [],
            max: -1
        };

        // Un solo listener por fila: el id de sinergia es estable.
        row.addEventListener('click', function (e) {
            e.stopPropagation();
            const actual = sinergiasDelLado().find(function (x) {
                return idSinergia(x) === row.dataset.synergyId;
            });
            if (actual) seleccionar(actual.nombre, esClaseDe(actual));
        });

        return row;
    }

    // Contador especial de Planta (Semilla Milagro) y Siniestro (Aura de Miedo).
    function actualizarSeedFila(row, s) {
        const seed = row._spl.seed;
        const esPlanta = !esClaseDe(s) && s.nombre === 'Planta';
        const esSiniestro = !esClaseDe(s) && s.nombre === 'Siniestro';

        if (!esPlanta && !esSiniestro) {
            row.classList.remove('con-semilla');
            if (seed.dataset.tipo) {
                seed.dataset.tipo = '';
                seed.innerHTML = '';
            }
            seed.style.display = 'none';
            return;
        }

        row.classList.toggle('con-semilla', true);
        const tipo = esPlanta ? 'verde' : 'aura';
        const total = esPlanta ? semillasDelLado() : stacksAuraDelLado();
        const tramo = esPlanta ? tramoSemillaMilagro(total) : tramoDe(TRAMOS_AURA, total);

        if (seed.dataset.tipo !== tipo) {
            seed.dataset.tipo = tipo;
            seed.innerHTML = esPlanta
                ? '<span class="spl-seed-ico"><span class="spl-seed-emoji">🌱</span></span><span class="spl-seed-num"></span>'
                : '<span class="spl-seed-ico"><img src="assets/icons/tipos/siniestro.webp" alt=""></span><span class="spl-seed-num"></span>';
        }

        seed.className = 'spl-seed spl-seed-' + tipo + ' spl-seed-t' + tramo.nivel;
        seed.style.display = '';
        seed.title = esPlanta
            ? ('Semilla Milagro \u00b7 ' + total + ' semillas')
            : ('Aura de Miedo \u00b7 ' + total + ' stacks');
        const num = seed.querySelector('.spl-seed-num');
        if (num && num.textContent !== tramo.texto) num.textContent = tramo.texto;
    }

    // Sincroniza una fila con los datos reales y lanza las animaciones
    // que correspondan (cuadrado nuevo, activación / nuevo nivel).
    function sincronizarFila(row, s, animar) {
        const refs = row._spl;
        const id = idSinergia(s);
        const esClase = esClaseDe(s);
        const color = s.color || (esClase ? '#E1D7BC' : '#ef7941');
        const active = !!s.activa;
        const max = Math.min(Math.max(Number(s.nivelMaximo) || 0, 1), 6);
        const count = Math.max(0, Number(s.nivelActual) || 0);
        const countVisual = Math.min(count, max);
        const tier = nivelDeSinergia(s);
        const nombreVisible = (typeof tSinergia === 'function') ? tSinergia(s.nombre) : s.nombre;

        row.style.setProperty('--synergy-color', color);
        row.classList.toggle('is-active', active);
        row.classList.toggle('is-inactive', !active);
        row.classList.toggle('sel', !!(ESTADO.seleccion &&
            ESTADO.seleccion.nombre === s.nombre &&
            ESTADO.seleccion.esClase === esClase));
        row.dataset.synergyId = id;

        const txtUnid = (typeof tJuego === 'function') ? tJuego('unidades', 'units') : 'unidades';
        const txtEstado = active
            ? ((typeof tJuego === 'function') ? tJuego('activa', 'active') : 'activa')
            : ((typeof tJuego === 'function') ? tJuego('inactiva', 'inactive') : 'inactiva');
        row.setAttribute('aria-label', nombreVisible + ': ' + count + ' ' + txtUnid + ', ' + txtEstado);
        row.title = s.desc ? (nombreVisible + ' \u2014 ' + s.desc) : nombreVisible;

        if (refs.name.textContent !== nombreVisible) refs.name.textContent = nombreVisible;

        // Icono original del juego (emoji solo como respaldo si no hay imagen).
        const src = srcIconoSinergia(s);
        if (src) {
            if (refs.img.getAttribute('src') !== src) refs.img.src = src;
            refs.img.style.display = '';
            refs.emoji.style.display = 'none';
        } else {
            refs.img.style.display = 'none';
            refs.emoji.style.display = '';
            const txt = String(s.icono || '\u2b50');
            if (refs.emoji.textContent !== txt) refs.emoji.textContent = txt;
        }

        // Cuadrados: máximo real de la sinergia (nivelMaximo), sin 2 fijo.
        // El primer hijo va a la DERECHA (flex-direction: row-reverse).
        if (refs.max !== max) {
            refs.progress.innerHTML = '';
            refs.pips = [];
            for (let i = 0; i < max; i++) {
                const pip = document.createElement('span');
                pip.className = 'synergy-pip';
                refs.progress.appendChild(pip);
                refs.pips.push(pip);
            }
            refs.max = max;
        }

        const prev = ANIM.estado.get(id) || null;
        const prevVisual = prev ? Math.min(prev.count, max) : 0;

        for (let i = 0; i < refs.pips.length; i++) {
            refs.pips[i].classList.toggle('is-filled', i < countVisual);
        }

        if (animar && !movimientoReducido()) {
            // Cuadrados nuevos (siempre de derecha a izquierda).
            if (countVisual > prevVisual) {
                for (let i = prevVisual; i < countVisual; i++) {
                    claseTemporal(refs.pips[i], 'is-new', 450);
                }
            }
        }

        // Activación o subida de nivel con los umbrales reales.
        let seActiva = false;
        if (animar) {
            if (prev) seActiva = active && (tier > prev.tier || !prev.active);
            else seActiva = active; // fila nueva que nace ya activa
        }

        if (seActiva) {
            if (!movimientoReducido()) claseTemporal(row, 'is-activating', 900);
            iluminarCartas(s);
        } else if (!active) {
            // Desactivación: sin destellos; se corta un destello en curso.
            const timers = ANIM.temporales.get(row);
            if (timers && timers['is-activating']) {
                clearTimeout(timers['is-activating']);
                delete timers['is-activating'];
            }
            row.classList.remove('is-activating');
        }

        actualizarSeedFila(row, s);
        ANIM.estado.set(id, { count: count, tier: tier, active: active });
    }

    function vaciarFilasLista() {
        ANIM.filas.forEach(function (row) {
            limpiarTemporalesFila(row);
            if (row.parentNode) row.parentNode.removeChild(row);
        });
        ANIM.filas.clear();
        ANIM.estado.clear();
    }

    function renderLista(animar) {
        if (!ESTADO.el) return;
        animar = animar === true;

        const lista = sinergiasDelLado();
        const activas = lista.filter(s => s.activa).length;

        // 🆕 Sin sinergias: el panel no se muestra (antes quedaba un hueco
        //    con el texto "Sin sinergias todavía").
        ESTADO.el.classList.toggle('spl-oculto', lista.length === 0);

        const tituloEl = ESTADO.el.querySelector('.spl-title b');
        if (tituloEl) {
            tituloEl.textContent =
                (ESTADO.lado === 'enemy')
                    ? ((typeof tJuego === 'function') ? tJuego('SINERGIAS RIVAL', 'RIVAL SYNERGIES') : 'SINERGIAS RIVAL')
                    : ((typeof tJuego === 'function') ? tJuego('SINERGIAS', 'SYNERGIES') : 'SINERGIAS');
        }
        const _sin = (typeof tJuego === 'function') ? tJuego('sinergias', 'synergies') : 'sinergias';
        const _act = (typeof tJuego === 'function') ? tJuego('activas', 'active') : 'activas';
        if (ESTADO.subtituloEl) ESTADO.subtituloEl.textContent = lista.length + ' ' + _sin + ' \u00b7 ' + activas + ' ' + _act;
        if (ESTADO.pieEl) ESTADO.pieEl.innerHTML = '<b>' + lista.length + '</b> ' + _sin;

        // Cambio de jugador observado (jugador ↔ rival / espía): se refresca
        // sin reproducir falsos efectos de activación.
        if (ANIM.lado !== ESTADO.lado) {
            reiniciarAnimaciones(ESTADO.lado);
            animar = false;
        }

        if (!lista.length) {
            vaciarFilasLista();
            ESTADO.firma = '';
            renderDetalle();
            return;
        }

        const cont = ESTADO.listaEl;

        // FIRST: posiciones actuales para la reordenación FLIP.
        const posiciones = new Map();
        if (animar && !movimientoReducido()) {
            ANIM.filas.forEach(function (row, id) {
                if (row.isConnected) posiciones.set(id, row.getBoundingClientRect().top);
            });
        }
        // Cancelar cualquier FLIP en curso antes de mover filas.
        ANIM.filas.forEach(function (row) {
            try {
                row.getAnimations().forEach(function (a) {
                    if (a.id === 'synergy-reorder') a.cancel();
                });
            } catch (e) { }
        });

        // Quitar filas de sinergias que ya no están.
        const idsLista = new Set(lista.map(idSinergia));
        Array.from(ANIM.filas.keys()).forEach(function (id) {
            if (idsLista.has(id)) return;
            const row = ANIM.filas.get(id);
            limpiarTemporalesFila(row);
            if (row && row.parentNode) row.parentNode.removeChild(row);
            ANIM.filas.delete(id);
            ANIM.estado.delete(id);
        });

        // Crear / actualizar / colocar en el orden real que da el juego.
        lista.forEach(function (s, idx) {
            const id = idSinergia(s);
            let row = ANIM.filas.get(id);
            if (!row || !cont.contains(row)) {
                if (row && !cont.contains(row)) {
                    limpiarTemporalesFila(row);
                    ANIM.estado.delete(id);
                }
                row = crearFilaSinergia(s);
                ANIM.filas.set(id, row);
            }
            const actual = cont.children[idx];
            if (actual !== row) cont.insertBefore(row, actual || null);
            sincronizarFila(row, s, animar);
        });

        ESTADO.firma = firmaLista();

        // LAST / INVERT / PLAY: animar los desplazamientos verticales.
        if (animar && !movimientoReducido()) {
            ANIM.filas.forEach(function (row, id) {
                const antes = posiciones.get(id);
                if (antes === undefined) return;
                const ahora = row.getBoundingClientRect().top;
                const delta = antes - ahora;
                if (Math.abs(delta) < 1) return;
                try {
                    const anim = row.animate(
                        [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }],
                        { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                    );
                    anim.id = 'synergy-reorder';
                } catch (e) { }
            });
        }

        // Dejar visible la fila seleccionada (la lista puede tener scroll).
        const filaSel = ESTADO.listaEl.querySelector('.spl-row.sel');
        if (filaSel) {
            const cajaLista = ESTADO.listaEl.getBoundingClientRect();
            const cajaFila = filaSel.getBoundingClientRect();
            const top = (cajaFila.top - cajaLista.top) + ESTADO.listaEl.scrollTop;
            const bottom = top + filaSel.offsetHeight;
            const visibleTop = ESTADO.listaEl.scrollTop;
            const visibleBottom = visibleTop + ESTADO.listaEl.clientHeight;
            if (top < visibleTop) {
                ESTADO.listaEl.scrollTop = Math.max(0, top - 4);
            } else if (bottom > visibleBottom) {
                ESTADO.listaEl.scrollTop = bottom - ESTADO.listaEl.clientHeight + 4;
            }
        }

        renderDetalle();
    }

    // ------------------------------------------------------------
    // DETALLE
    // ------------------------------------------------------------
    function renderDetalle() {
        if (!ESTADO.detalleEl) return;

        if (!ESTADO.seleccion) {
            // Abierto desde el botón ⚔️: solo la lista, sin detalle
            ESTADO.detalleEl.style.display = 'none';
            ESTADO.detalleEl.innerHTML = '';
            ESTADO.detalleEl.style.marginTop = '0px';
            actualizarPanelesExtra();
            return;
        }

        const datos = (typeof obtenerDatosSinergia === 'function')
            ? obtenerDatosSinergia(ESTADO.seleccion.nombre, ESTADO.seleccion.esClase, ESTADO.lado)
            : null;

        if (!datos) {
            ESTADO.detalleEl.style.display = 'none';
            ESTADO.detalleEl.innerHTML = '';
            actualizarPanelesExtra();
            return;
        }

        ESTADO.detalleEl.style.display = '';

        const fila = sinergiasDelLado().find(function (s) {
            return s.nombre === datos.nombre && esClaseDe(s) === !!datos.esClase;
        });
        const activa = !!(fila && fila.activa);
        const nivelActivo = datos.nivelActivo || 0;

        const tiers = (datos.niveles || []).map(function (t) {
            const on = t.nivel === nivelActivo;
            return `<div class="spl-tier${on ? ' on' : ''}">
                <span class="spl-tier-n">${t.nivel} <s>★</s></span>
                <span class="spl-tier-d">${esc(t.desc)}</span>
                ${on ? '<span class="spl-tier-p">AHORA</span>' : ''}
            </div>`;
        }).join('');

        const champs = (datos.pokemons || []).map(function (p) {
            const spriteId = p.spriteId || p.id;
            const nivel = p.nivelPokemon > 1 ? `<span class="spl-champ-lvl">${p.nivelPokemon}★</span>` : '';
            const donde = p.activo
                ? (p.ubicacion === 'banquillo' ? ' · banquillo' : ' · tablero')
                : '';
            // 🖱️ Los Pokémon que tienes en el equipo se pueden pulsar para
            // abrir su ficha (eso cierra esta sinergia).
            const puedeAbrir = p.activo && p.tipoUbicacion && p.indiceReal !== undefined && p.indiceReal !== -1;
            const tipoCarta = (ESTADO.lado === 'enemy')
                ? (p.tipoUbicacion === 'banquillo' ? 'enemigoBanquillo' : 'enemigo')
                : (p.tipoUbicacion === 'banquillo' ? 'banquillo' : 'tablero');
            const extra = puedeAbrir
                ? ` data-carta-tipo="${tipoCarta}" data-carta-indice="${p.indiceReal}" role="button" tabindex="0"`
                : '';
            return `<div class="spl-champ ${p.activo ? 'own' : 'no'}${puedeAbrir ? ' clickable' : ''}" title="${esc(p.nombre + donde)}"${extra}>
                <img src="assets/sprites/pokemon/${spriteId}.webp" alt="${esc(p.nombre)}" loading="lazy"
                     onerror="this.style.display='none'">
                ${nivel}
            </div>`;
        }).join('');

        const next = (datos.niveles || []).find(function (t) { return !t.alcanzado; });
        let descPrincipal;
        if (nivelActivo > 0 && datos.bonusActivo) {
            descPrincipal = '<b>' + esc(datos.bonusActivo) + '</b>';
        } else if (next) {
            const faltan = Math.max(1, next.nivel - datos.nivelActual);
            descPrincipal = '<b>Sin bonus activo</b> · ' + (faltan === 1 ? 'falta 1' : 'faltan ' + faltan) + ' para nivel ' + next.nivel;
        } else {
            descPrincipal = '<b>Sin bonus activo</b>';
        }

        const propios = (datos.pokemons || []).filter(function (p) { return p.activo; }).length;
        const color = datos.color || '#fbbf24';

        ESTADO.detalleEl.innerHTML = `
            <div class="spl-d-head">
                <div class="spl-d-ico" style="--c:${esc(color)}">${iconoHTML(datos.icono)}</div>
                <div class="spl-d-title">
                    <b>${esc(datos.nombre)}</b>
                    <div class="spl-d-tags">
                        <span class="spl-tag lvl">Nivel ${datos.nivelActual} / ${datos.nivelMaximo}</span>
                        <span class="spl-tag ${activa ? 'on' : 'off'}">${activa ? 'Activa' : 'Inactiva'}</span>
                    </div>
                </div>
                <div class="spl-d-now">Ahora<b>${nivelActivo ? nivelActivo + '★' : '—'}</b></div>
            </div>

            <div class="spl-d-desc" style="--c:${esc(color)}">${descPrincipal}</div>

            <div class="spl-d-label">Escalado</div>
            <div class="spl-tiers">${tiers}</div>

            <div class="spl-d-label">${datos.esClase ? `Pokémon de clase ${esc(datos.nombre)}` : `Pokémon tipo ${esc(datos.nombre)}`}</div>
            <div class="spl-champs">${champs || '<span class="spl-muted">Sin Pokémon disponibles.</span>'}</div>

            <div class="spl-d-foot">
                <span><b>${propios}</b> de <b>${(datos.pokemons || []).length}</b> Pokémon en tu equipo</span>
            </div>
        `;

        alinearDetalle();
        ajustarDetalleDerechaBanco();
        actualizarPanelesExtra();
    }

    // Paneles auxiliares del detalle (a su derecha, separación mínima):
    //  · Planta    → Semillas Revivir
    //  · Siniestro → Aura del Miedo
    function actualizarPanelesExtra() {
        const sel = ESTADO.seleccion;
        const abierto = !!ESTADO.abierto;
        const mt = (ESTADO.detalleEl && ESTADO.detalleEl.style.marginTop) || '0px';

        const nv = document.getElementById('splNuevaVerde');
        if (nv) {
            const esPlanta = !!(abierto && sel && !sel.esClase && sel.nombre === 'Planta' &&
                typeof window.construirPanelNuevaVerdeHTML === 'function');
            if (esPlanta) {
                nv.dataset.lado = ESTADO.lado;
                nv.innerHTML = window.construirPanelNuevaVerdeHTML(ESTADO.lado);
                nv.style.display = 'block';
                nv.style.marginTop = mt;
            } else {
                nv.style.display = 'none';
                nv.innerHTML = '';
            }
        }

        const am = document.getElementById('splAuraMiedo');
        if (am) {
            const esSiniestro = !!(abierto && sel && !sel.esClase && sel.nombre === 'Siniestro' &&
                typeof window.construirPanelAuraMiedoHTML === 'function');
            if (esSiniestro) {
                am.dataset.lado = ESTADO.lado;
                am.innerHTML = window.construirPanelAuraMiedoHTML(ESTADO.lado);
                am.style.display = 'block';
                am.style.marginTop = mt;
            } else {
                am.style.display = 'none';
                am.innerHTML = '';
            }
        }
    }

    // Coloca la tarjeta de detalle a la altura de la fila seleccionada
    function alinearDetalle() {
        const det = ESTADO.detalleEl;
        if (!det) return;
        det.style.marginTop = '0px';

        // En móvil (vertical u horizontal) el detalle arranca arriba, a la
        // misma altura que la lista: así aprovecha todo el alto disponible
        // y no se queda cortado contra el banco.
        if (window.matchMedia('(max-width: 760px), (max-height: 700px) and (max-width: 1100px)').matches) return;

        // Alineación SÍNCRONA (forzando reflow). Con rAF/setTimeout la
        // tarjeta podía quedarse arriba si la pestaña estaba en segundo
        // plano o el navegador estrangulaba los timers.
        if (!ESTADO.el || !ESTADO.abierto) return;
        const fila = ESTADO.el.querySelector('.spl-row.sel');
        const shell = ESTADO.el.querySelector('.spl-shell');
        if (!fila || !shell) return;

        const top = fila.getBoundingClientRect().top - shell.getBoundingClientRect().top;
        const altoDet = det.offsetHeight; // fuerza layout
        const max = Math.max(0, shell.clientHeight - altoDet - 6);
        det.style.marginTop = Math.max(0, Math.min(top, max)) + 'px';

        // Si la tarjeta queda recortada por abajo, mover la flecha para
        // que siga apuntando a la fila seleccionada.
        const centroFila = fila.getBoundingClientRect().top + fila.offsetHeight / 2;
        const centroTarjeta = det.getBoundingClientRect().top;
        const alto = det.offsetHeight;
        const flecha = Math.max(16, Math.min(alto - 26, centroFila - centroTarjeta));
        det.style.setProperty('--arrow-top', flecha + 'px');

        // El panel de semillas acompaña al detalle a su misma altura.
        const nv = document.getElementById('splNuevaVerde');
        if (nv && nv.style.display !== 'none') nv.style.marginTop = det.style.marginTop;
    }

    // ------------------------------------------------------------
    // SELECCIÓN / APERTURA / CIERRE
    // ------------------------------------------------------------
    // Quita la selección y oculta el detalle (la lista sigue abierta).
    function limpiarSeleccion() {
        if (!ESTADO.seleccion) return;
        ESTADO.seleccion = null;
        if (ESTADO.el) {
            Array.prototype.forEach.call(ESTADO.el.querySelectorAll('.spl-row'), function (btn) {
                btn.classList.remove('sel');
            });
        }
        renderDetalle();
    }

    function seleccionar(nombre, esClase) {
        // 🛒 Si la tienda está abierta, se cierra en este mismo clic (con su
        // animación) mientras la sinergia se selecciona y abre su detalle.
        // No altera el contenido, el oro ni el candado de la tienda.
        if (typeof window.cerrarTiendaPorInteraccion === 'function') {
            try { window.cerrarTiendaPorInteraccion('sinergia'); } catch (e) { }
        }

        // Si ya estaba seleccionada, el segundo clic cierra el detalle
        // (pero deja el panel de la lista abierto).
        if (ESTADO.seleccion &&
            ESTADO.seleccion.nombre === nombre &&
            ESTADO.seleccion.esClase === !!esClase) {
            limpiarSeleccion();
            return;
        }

        ESTADO.seleccion = { nombre: nombre, esClase: !!esClase };
        // Actualizar la marca de la fila sin rehacer toda la lista
        Array.prototype.forEach.call(ESTADO.el.querySelectorAll('.spl-row'), function (btn) {
            btn.classList.remove('sel');
        });
        const lista = sinergiasDelLado();
        const idx = lista.findIndex(function (s) {
            return s.nombre === nombre && esClaseDe(s) === !!esClase;
        });
        if (idx >= 0) {
            const filas = ESTADO.el.querySelectorAll('.spl-row');
            if (filas[idx]) filas[idx].classList.add('sel');
        }
        renderDetalle();
    }

    function abrir(nombre, esClase, lado) {
        window.CreativeMovLab?.ocultar(false);
        // ??? En modo espia, el panel muestra las sinergias del rival espiado.
        if (!lado && document.body.classList.contains('modo-espia')) lado = 'enemy';
        lado = (lado === 'enemy') ? 'enemy' : 'player';

        // Cerrar carta de Pokémon / panel de datos como hacía la carta antigua
        if (typeof cartaAbierta !== 'undefined' && cartaAbierta && typeof cerrarCarta === 'function') {
            cerrarCarta();
        }
        if (typeof panelDatosCombateAbierto !== 'undefined' && panelDatosCombateAbierto &&
            typeof cerrarPanelDatosCombate === 'function') {
            cerrarPanelDatosCombate();
        }

        // 🆕 Exclusividad: cerrar el baúl y el ranking al abrir sinergias
        cerrarBaul();
        document.body.classList.remove('mob-ranking-open', 'mob-traits-open');
        const rbtn = document.getElementById('mobRankingBtn');
        if (rbtn) rbtn.classList.remove('activo');

        // Si ya está abierto con la misma sinergia, se cierra (toggle).
        // En escritorio el panel no se cierra: sólo se oculta el detalle.
        if (ESTADO.abierto && ESTADO.lado === lado && ESTADO.seleccion &&
            ESTADO.seleccion.nombre === nombre && ESTADO.seleccion.esClase === !!esClase) {
            if (autoPanel()) {
                ESTADO.seleccion = null;
                if (ESTADO.el) {
                    Array.prototype.forEach.call(ESTADO.el.querySelectorAll('.spl-row'), function (btn) {
                        btn.classList.remove('sel');
                    });
                }
                renderDetalle();
            } else {
                cerrar();
            }
            return;
        }

        crearPanel();
        ESTADO.abierto = true;
        ESTADO.lado = lado;
        window.panelSinergiasAbierto = true;

        const lista = sinergiasDelLado();
        let seleccion = null;
        if (nombre) {
            const encontrada = lista.find(function (s) {
                return s.nombre === nombre && esClaseDe(s) === !!esClase;
            });
            if (encontrada) seleccion = { nombre: encontrada.nombre, esClase: esClaseDe(encontrada) };
        }
        // Si se abre desde el botón ⚔️ (nombre = null), NO se selecciona
        // ninguna sinergia: el detalle queda oculto hasta que el usuario
        // pulse un icono/fila concreto.
        ESTADO.seleccion = seleccion;

        aplicarGeometria();
        ESTADO.el.classList.add('open');
        document.body.classList.add('spl-abierto');
        const dockBtn = document.getElementById('btnDockSinergias');
        if (dockBtn) dockBtn.classList.add('activo');
        // Abrir (o cambiar de jugador observado) = sin animaciones.
        renderLista(false);
    }

    function cerrar() {
        if (!ESTADO.el) return;
        ESTADO.abierto = false;
        window.panelSinergiasAbierto = false;
        // Cierre / fin de partida: cancela animaciones y efectos pendientes.
        reiniciarAnimaciones();
        ESTADO.el.classList.remove('open');
        document.body.classList.remove('spl-abierto');
        const btn = document.getElementById('mobTraitsBtn');
        if (btn) btn.classList.remove('activo');
        const dock = document.getElementById('btnDockSinergias');
        if (dock) dock.classList.remove('activo');
    }

    // ------------------------------------------------------------
    // ACTUALIZACIÓN EN VIVO
    // (mostrarSinergiasConChips() la llama al recalcular sinergias)
    // ------------------------------------------------------------
    function actualizar() {
        if (!ESTADO.abierto) return;
        // Throttle (no reset del timer): si nos llaman cada frame, el
        // timeout debe poder ejecutarse igualmente.
        if (ESTADO.debounce) return;
        ESTADO.debounce = setTimeout(function () {
            ESTADO.debounce = null;
            if (!ESTADO.abierto) return;

            const lista = sinergiasDelLado();
            if (!lista.length) {
                if (!ESTADO.firma) return;
                ESTADO.seleccion = null;
                renderLista(false);
                return;
            }

            // Mantener la selección vacía si se abrió desde el botón ⚔️;
            // si la sinergia seleccionada desaparece, ocultar el detalle.
            if (ESTADO.seleccion && !lista.some(function (s) {
                return s.nombre === ESTADO.seleccion.nombre && esClaseDe(s) === ESTADO.seleccion.esClase;
            })) {
                ESTADO.seleccion = null;
            }

            // Nada cambió: no re-renderizar (evita parpadeo y saltos y
            // que se repitan animaciones durante el combate).
            if (firmaLista() === ESTADO.firma) return;

            renderLista(true);
        }, 120);
    }

    // ------------------------------------------------------------
    // API GLOBAL
    // ------------------------------------------------------------
    // ?? Se expone para poder reabrir el panel tras cada ronda si el layout
    //    lo mantiene automaticamente (PC y movil horizontal ancho).

    // Al empezar el combate: si el baul estaba abierto, volver a sinergias.
    window.cerrarBaulAlEmpezarCombate = function () {
        try {
            if (baulAbierto()) {
                cerrarBaul();
                if (typeof window.abrirPanelSinergias === 'function') {
                    window.abrirPanelSinergias(null, false, 'player');
                }
            }
        } catch (e) { }
    };

    window.mantenerPanelSinergias = mantenerPanel;
    window.abrirPanelSinergias = abrir;
    window.cerrarPanelSinergias = cerrar;

    // Cierra solo la sinergia seleccionada (detalle + paneles extra) y
    // deja la lista abierta. Se usa al empezar un combate.
    window.cerrarDetalleSinergias = function () {
        if (!ESTADO.el || !ESTADO.seleccion) return;
        ESTADO.seleccion = null;
        Array.prototype.forEach.call(ESTADO.el.querySelectorAll('.spl-row'), function (b) {
            b.classList.remove('sel');
        });
        renderDetalle();
    };

    // 🧩 Al mover un Pokémon: cierra lo que esté abierto encima del
    // tablero. En escritorio el panel lateral es fijo, así que solo se
    // oculta el detalle de la sinergia seleccionada; en móvil (panel
    // desplegable) se cierra el panel completo.
    window.cerrarSinergiasAlMover = function () {
        if (!ESTADO.abierto) return;
        if (ESTADO.seleccion) {
            ESTADO.seleccion = null;
            if (ESTADO.el) {
                Array.prototype.forEach.call(ESTADO.el.querySelectorAll('.spl-row'), function (b) {
                    b.classList.remove('sel');
                });
            }
            renderDetalle();
        }
        if (!autoPanel()) cerrar();
    };

    // Oculta sinergias y baúl al mostrar la pantalla de fin de partida.
    window.ocultarPanelesFinPartida = function () {
        window._pantallaFinalAbierta = true;
        if (ESTADO.abierto) cerrar();
        cerrarBaul();
    };
    window.actualizarPanelSinergias = actualizar;
    window.panelSinergiasAbierto = false;

    // ------------------------------------------------------------
    // DOCK ⚔️ / 📦 (arriba a la izquierda)
    // Solo un panel abierto a la vez, como en TFT.
    // ------------------------------------------------------------
    function abrirDesdeBoton() {
        // Abre la lista completa SIN seleccionar ninguna sinergia.
        // Si estaba abierto el baúl, ⚔️ lo cambia otra vez por sinergias.
        if (baulAbierto()) cerrarBaul();
        // 🛒 Si la tienda está abierta, se cierra (con su animación) al pulsar
        // el botón de sinergias; el panel se abre igualmente en este clic.
        if (typeof window.cerrarTiendaPorInteraccion === 'function') {
            try { window.cerrarTiendaPorInteraccion('sinergia'); } catch (err) { }
        }
        abrir(null, false, 'player');
    }

    // ---------------- BAÚL ----------------
    function layoutBaulMovil() {
        return window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
    }

    function baulAbierto() {
        return document.body.classList.contains('mob-baul-open') ||
            document.body.classList.contains('baul-flotante-open');
    }

    function cerrarBaul() {
        document.body.classList.remove('mob-baul-open', 'baul-flotante-open');
        const b = document.getElementById('btnDockBaul');
        if (b) b.classList.remove('activo');
        const mb = document.getElementById('mobBaulBtn');
        if (mb) mb.classList.remove('activo');
    }

    function abrirBaul(mostrar) {
        if (mostrar) window.CreativeMovLab?.ocultar(false);
        // Exclusividad: sinergias, tienda, datos de combate y ranking se cierran.
        // Si el baúl se abre con la tienda abierta, la tienda se cierra.
        if (mostrar) {
            const _ovT = document.getElementById('tiendaOverlay');
            const _tiendaVisible = (typeof tiendaAbierta !== 'undefined' && tiendaAbierta) ||
                !!(_ovT && (_ovT.classList.contains('visible') || getComputedStyle(_ovT).display === 'flex'));
            if (_tiendaVisible && typeof cerrarTienda === 'function') {
                try { cerrarTienda(); } catch (e) { }
            }
        }
        if (ESTADO.abierto) cerrar();
        if (window.panelDatosCombateAbierto && typeof window.cerrarPanelDatosCombate === 'function') {
            window.cerrarPanelDatosCombate();
        }
        document.body.classList.remove('mob-ranking-open', 'mob-traits-open');
        const rb = document.getElementById('mobRankingBtn');
        if (rb) rb.classList.remove('activo');

        document.body.classList.remove('mob-baul-open', 'baul-flotante-open');
        if (mostrar) {
            aplicarGeometria();
            document.body.classList.add(layoutBaulMovil() ? 'mob-baul-open' : 'baul-flotante-open');
        } else if (autoPanel() && enPartida()) {
            // Al cerrar el baúl vuelve la lista de sinergias (siempre visible).
            abrir(null, false, 'player');
        }

        const b = document.getElementById('btnDockBaul');
        if (b) b.classList.toggle('activo', !!mostrar);
        const mb = document.getElementById('mobBaulBtn');
        if (mb) mb.classList.toggle('activo', !!mostrar);
    }

    window.abrirBaulPanel = abrirBaul;
    window.cerrarBaulPanel = cerrarBaul;

    // Contador de objetos en el badge del 📦
    function actualizarBadgeBaul() {
        const grid = document.getElementById('objetosVerticalGrid');
        const badge = document.getElementById('btnDockBaulBadge');
        if (!grid || !badge) return;
        const n = grid.querySelectorAll('.objeto-slot-vertical[data-objeto-nombre]').length;
        badge.textContent = n;
        badge.style.display = n > 0 ? 'flex' : 'none';
    }

    function observarBaul() {
        const grid = document.getElementById('objetosVerticalGrid');
        if (!grid) return;
        if (!grid.dataset.badgeObs) {
            grid.dataset.badgeObs = '1';
            const mo = new MutationObserver(actualizarBadgeBaul);
            mo.observe(grid, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['data-objeto-nombre', 'style', 'class']
            });
        }
        actualizarBadgeBaul();
    }

    function bindDock() {
        const bs = document.getElementById('btnDockSinergias');
        if (bs && !bs.dataset.splBound) {
            bs.dataset.splBound = '1';
            bs.addEventListener('click', function (e) {
                e.preventDefault();
                // ⚔️ muestra siempre sinergias (en escritorio no se cierran).
                if (window.panelSinergiasAbierto && !baulAbierto() && !autoPanel()) cerrar();
                else abrirDesdeBoton();
            });
        }

        const bb = document.getElementById('btnDockBaul');
        if (bb && !bb.dataset.splBound) {
            bb.dataset.splBound = '1';
            bb.addEventListener('click', function (e) {
                e.preventDefault();
                abrirBaul(!baulAbierto());
            });
        }

        // 🏆 El ranking está siempre visible: ya no hay botón de copa en el HUD.
        // En móviles muy estrechos (<770 px) el ranking no cabe fijo y se usa
        // el botón 🏆 antiguo del header (#mobRankingBtn), creado en mobile.js.
        document.body.classList.remove('ranking-oculto');

        observarBaul();
        actualizarBadgeBaul();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindDock);
    } else {
        bindDock();
    }
    setTimeout(bindDock, 300);
    setTimeout(observarBaul, 1200);

    // Layout nuevo desde el primer momento (en escritorio); el juego
    // nace ya con la interfaz nueva al pulsar Jugar.
    actualizarClaseLayout();

    // Panel siempre visible como el ranking (sólo mientras se juega).
    setInterval(mantenerPanel, 700);
    setTimeout(mantenerPanel, 800);

    // 🆕 Mientras haya un objeto en el baúl se abre solo, en PC y en móvil:
    //    así se ve hasta que se equipa, sin tener que pulsar 📦.
    let _objetosVistos = 0;
    // 🎒 Apertura automática del baúl (p. ej. al comprar un objeto en la
    // tienda). Sincroniza el contador para que autoAbrirBaul no lo vuelva a
    // abrir después de cerrarlo.
    window.abrirBaulAuto = function () {
        try {
            if (typeof baulObjetos === 'undefined' || !Array.isArray(baulObjetos)) return;
            _objetosVistos = baulObjetos.length;
            abrirBaul(true);
        } catch (e) { }
    };
    function autoAbrirBaul() {
        try {
            if (!enPartida()) { _objetosVistos = 0; return; }
            if (typeof baulObjetos === 'undefined' || !Array.isArray(baulObjetos)) return;
            if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta) return;
            if (window.panelDatosCombateAbierto) return;
            const n = baulObjetos.length;
            // Solo se abre al COMPRAR un objeto nuevo (cuando aumenta el
            // numero). Si el jugador cambia al panel de sinergias se queda
            // en sinergias aunque queden objetos en el baul.
            if (n > _objetosVistos) {
                abrirBaul(true);
            }
            _objetosVistos = n;
        } catch (e) { }
    }
    setInterval(autoAbrirBaul, 700);
    setTimeout(autoAbrirBaul, 900);
    window.addEventListener('resize', function () { setTimeout(aplicarGeometria, 60); });

    // Evita el parpadeo de la interfaz antigua al entrar en partida:
    // en cuanto se muestra #juegoContainer aplicamos el layout nuevo
    // (clase tft-layout + panel) sin esperar al primer tick.
    (function observarEntradaPartida() {
        const juego = document.getElementById('juegoContainer');
        if (!juego || typeof MutationObserver === 'undefined') return;
        let pendiente = false;
        const aplicar = function () {
            if (pendiente) return;
            pendiente = true;
            Promise.resolve().then(function () {
                pendiente = false;
                // 1º la clase (aunque aún no haya medidas) para que no se
                // vea ni un frame de la interfaz antigua.
                if (!actualizarClaseLayout()) return;
                // 📱 En móvil el panel de sinergias NO se abre solo: se abre
                // con el botón ⚔️ del dock (como el baúl con 📦).
                if (window.CreativeMovLab?.visible || !autoPanel()) return;
                // Pantalla de fin de partida: no reabrir el panel.
                if (window._pantallaFinalAbierta) return;
                // En el menú (juego oculto) no se toca ningún panel.
                if (!juegoVisible()) return;
                aplicarGeometria();
                // 2º abrir el panel ya, sin esperar al tick de 700 ms.
                if (!ESTADO.abierto && !window.panelDatosCombateAbierto && !baulAbierto()) {
                    abrir(null, false, 'player');
                }
            });
        };
        const obs = new MutationObserver(aplicar);
        obs.observe(juego, { attributes: true, attributeFilter: ['style', 'class'] });
        obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    })();
})();
