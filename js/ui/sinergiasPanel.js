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
            return s.nombre + ':' + s.nivelActual + ':' + s.nivelMaximo + ':' + (s.activa ? 1 : 0);
        }).join('|') + '#sem:' + semillasDelLado() + '#aura:' + stacksAuraDelLado();
    }

    function esClaseDe(s) {
        return s && s.tipo === 'clase';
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
    // LISTA
    // ------------------------------------------------------------
    function renderLista() {
        if (!ESTADO.el) return;

        const lista = sinergiasDelLado();
        const activas = lista.filter(s => s.activa).length;
        const inactivas = lista.length - activas;

        // 🆕 Sin sinergias: el panel no se muestra (antes quedaba un hueco
        //    con el texto "Sin sinergias todavía").
        ESTADO.el.classList.toggle('spl-oculto', lista.length === 0);

    ESTADO.el.querySelector('.spl-title b').textContent =
        (ESTADO.lado === 'enemy')
            ? ((typeof tJuego === 'function') ? tJuego('SINERGIAS RIVAL', 'RIVAL SYNERGIES') : 'SINERGIAS RIVAL')
            : ((typeof tJuego === 'function') ? tJuego('SINERGIAS', 'SYNERGIES') : 'SINERGIAS');
    const _sin = (typeof tJuego === 'function') ? tJuego('sinergias', 'synergies') : 'sinergias';
    const _act = (typeof tJuego === 'function') ? tJuego('activas', 'active') : 'activas';
    ESTADO.subtituloEl.textContent = lista.length + ' ' + _sin + ' \u00b7 ' + activas + ' ' + _act;
    if (ESTADO.pieEl) ESTADO.pieEl.innerHTML = '<b>' + lista.length + '</b> ' + _sin;

        if (!lista.length) {
            ESTADO.listaEl.innerHTML = '';
            ESTADO.firma = '';
            renderDetalle();
            return;
        }

        let html = '';
        let separadorPuesto = false;

        lista.forEach(function (s) {
            if (!s.activa && !separadorPuesto && activas > 0) {
                html += '<div class="spl-sep">' + ((typeof tJuego === 'function') ? tJuego('INACTIVAS', 'INACTIVE') : 'INACTIVAS') + ' · ' + inactivas + '</div>';
                separadorPuesto = true;
            }

            const sel = ESTADO.seleccion &&
                ESTADO.seleccion.nombre === s.nombre &&
                ESTADO.seleccion.esClase === esClaseDe(s);

            const max = Math.min(Math.max(s.nivelMaximo || 0, 1), 6);
            const n = Math.min(Math.max(s.nivelActual || 0, 0), max);
            let dots = '';
            // 🆕 El nivel se pinta de DERECHA a IZQUIERDA
            for (let i = 0; i < max; i++) {
                dots += '<s class="' + (i >= max - n ? 'f' : '') + '"></s>';
            }

            // 🌱 Semilla Milagro (Planta) y 🌑 Aura de Miedo (Siniestro):
            //    contador a la izquierda de la fila, por tramos.
            const esPlanta = !esClaseDe(s) && s.nombre === 'Planta';
            const esSiniestro = !esClaseDe(s) && s.nombre === 'Siniestro';
            let semillaHtml = '';
            if (esPlanta) {
                const totalSem = semillasDelLado();
                const tramo = tramoSemillaMilagro(totalSem);
                // El icono es el mismo que usa el juego para las semillas (🌱)
                semillaHtml = `<span class="spl-seed spl-seed-t${tramo.nivel}" title="Semilla Milagro \u00b7 ${totalSem} semillas">
                        <span class="spl-seed-ico"><span class="spl-seed-emoji">🌱</span></span>
                        <span class="spl-seed-num">${tramo.texto}</span>
                    </span>`;
            } else if (esSiniestro) {
                const stacks = stacksAuraDelLado();
                const tramo = tramoDe(TRAMOS_AURA, stacks);
                semillaHtml = `<span class="spl-seed spl-seed-aura spl-seed-t${tramo.nivel}" title="Aura de Miedo \u00b7 ${stacks} stacks">
                        <span class="spl-seed-ico"><img src="assets/icons/tipos/siniestro.webp" alt=""></span>
                        <span class="spl-seed-num">${tramo.texto}</span>
                    </span>`;
            }
            const llevaBadge = esPlanta || esSiniestro;

            html += `
                <button type="button" class="spl-row ${s.activa ? 'on' : 'off'}${sel ? ' sel' : ''}${llevaBadge ? ' con-semilla' : ''}" style="--c:${esc(s.color || '#fbbf24')}">
                    ${semillaHtml}
                    <span class="spl-row-txt">
                        <span class="spl-row-name">${esc((typeof tSinergia === 'function') ? tSinergia(s.nombre) : s.nombre)}</span>
                        <span class="spl-row-meta">
                            <span class="spl-row-dots">${dots}</span>
                        </span>
                    </span>
                    <span class="spl-row-logo">${iconoHTML(s.icono)}</span>
                </button>`;
        });

        ESTADO.listaEl.innerHTML = html;

        // Asignar clicks recorriendo de nuevo la lista en orden
        let idx = 0;
        Array.prototype.forEach.call(ESTADO.listaEl.querySelectorAll('.spl-row'), function (btn) {
            const s = lista[idx++];
            if (!s) return;
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                seleccionar(s.nombre, esClaseDe(s));
            });
        });

        // Dejar visible la fila seleccionada (la lista puede tener scroll)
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

        ESTADO.firma = firmaLista();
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
        renderLista();
    }

    function cerrar() {
        if (!ESTADO.el) return;
        ESTADO.abierto = false;
        window.panelSinergiasAbierto = false;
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
                renderLista();
                return;
            }

            // Mantener la selección vacía si se abrió desde el botón ⚔️;
            // si la sinergia seleccionada desaparece, ocultar el detalle.
            if (ESTADO.seleccion && !lista.some(function (s) {
                return s.nombre === ESTADO.seleccion.nombre && esClaseDe(s) === ESTADO.seleccion.esClase;
            })) {
                ESTADO.seleccion = null;
            }

            // Nada cambió: no re-renderizar (evita parpadeo y saltos)
            if (firmaLista() === ESTADO.firma) return;

            renderLista();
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
                if (!autoPanel()) return;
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
