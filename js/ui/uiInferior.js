// ============================================================
// INTERFAZ INFERIOR — rediseño visual (XP, tienda, baúl, banco…)
// Archivo: js/ui/uiInferior.js
// ------------------------------------------------------------
// Solo presentación. No toca economía, experiencia, tienda,
// inventario, reglas ni combate: únicamente construye la
// cabecera del baúl y lanza animaciones visuales que el resto
// de módulos llama en sus eventos reales.
//   · render.js      → animarDesbloqueoCapacidad / pulsos
//   · tiendaOverlay  → volarObjetoAlBaul / resaltarSlotBaul
//   · carta.js       → marcarObjetoEquipado
// ============================================================
(function () {
    'use strict';

    const mqReducido = (typeof window.matchMedia === 'function')
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

    function reducirMovimiento() {
        return !!(mqReducido && mqReducido.matches);
    }

    function pulsarClaseTemporal(el, clase, ms) {
        if (!el || !clase) return;
        if (reducirMovimiento()) return;
        el.classList.remove(clase);
        void el.offsetWidth;
        el.classList.add(clase);
        const previo = el.dataset['uiPulso_' + clase];
        if (previo) clearTimeout(Number(previo));
        const t = setTimeout(function () {
            el.classList.remove(clase);
            delete el.dataset['uiPulso_' + clase];
        }, ms || 450);
        el.dataset['uiPulso_' + clase] = String(t);
    }

    // ============================================================
    // BAÚL: cabecera (icono original del cofre + título + contador
    // + cerrar) y pista de uso. El icono es el mismo SVG del botón
    // de OBJETOS: no se añade ningún recurso nuevo.
    // ============================================================
    function clonarIconoBaul() {
        const origen = document.querySelector('#btnAbrirTiendaAccion .btn-objetos-icono-abrir');
        if (!origen || typeof origen.cloneNode !== 'function') return null;
        const clon = origen.cloneNode(true);
        clon.removeAttribute('id');
        clon.classList.add('chest-header-icon');
        clon.setAttribute('aria-hidden', 'true');
        clon.setAttribute('focusable', 'false');
        // Evitar ids duplicados de los degradados del SVG original.
        const mapa = { boLid: 'chestLidGrad', boBody: 'chestBodyGrad' };
        clon.querySelectorAll('[id]').forEach(function (n) {
            const nuevo = mapa[n.getAttribute('id')];
            if (nuevo) n.setAttribute('id', nuevo);
        });
        clon.querySelectorAll('[fill], [stroke]').forEach(function (n) {
            ['fill', 'stroke'].forEach(function (attr) {
                const v = n.getAttribute(attr);
                if (!v || v.indexOf('url(#') !== 0) return;
                const id = v.slice(5, -1);
                if (mapa[id]) n.setAttribute(attr, 'url(#' + mapa[id] + ')');
            });
        });
        return clon;
    }

    function inyectarCabeceraBaul() {
        const cont = document.getElementById('objetosVerticalContainer');
        if (!cont || cont.dataset.chestUi === '1') return;
        const label = cont.querySelector('.objetos-vertical-label');
        if (!label) return;

        const max = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? Number(CONFIG.MAX_BAUL) : 9;

        label.innerHTML = '';
        const ico = clonarIconoBaul();
        if (ico) {
            const spanIco = document.createElement('span');
            spanIco.className = 'chest-header-ico';
            spanIco.appendChild(ico);
            label.appendChild(spanIco);
        }

        const titulo = document.createElement('span');
        titulo.className = 'chest-title';
        titulo.textContent = 'Baúl';
        label.appendChild(titulo);

        const cuenta = document.createElement('span');
        cuenta.className = 'chest-count';
        const num = document.createElement('span');
        num.id = 'chestCountNum';
        num.textContent = '0';
        const sep = document.createElement('span');
        sep.className = 'chest-count-sep';
        sep.textContent = '/';
        const maxEl = document.createElement('span');
        maxEl.id = 'chestCountMax';
        maxEl.textContent = String(max);
        cuenta.appendChild(num);
        cuenta.appendChild(sep);
        cuenta.appendChild(maxEl);
        label.appendChild(cuenta);

        const cerrar = document.createElement('button');
        cerrar.type = 'button';
        cerrar.className = 'chest-close';
        cerrar.setAttribute('aria-label', 'Cerrar baúl');
        cerrar.title = 'Cerrar baúl';
        cerrar.textContent = '×';
        cerrar.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.cerrarBaulPanel === 'function') window.cerrarBaulPanel();
            else if (typeof window.abrirBaulPanel === 'function') window.abrirBaulPanel(false);
        });
        label.appendChild(cerrar);

        if (!cont.querySelector('.chest-hint')) {
            const hint = document.createElement('p');
            hint.className = 'chest-hint';
            hint.textContent = 'Arrastra un objeto a un Pokémon';
            cont.appendChild(hint);
        }

        cont.dataset.chestUi = '1';
    }

    function actualizarCabeceraBaul(cantidad, maximo) {
        inyectarCabeceraBaul();
        const num = document.getElementById('chestCountNum');
        if (num) num.textContent = String(Math.max(0, Number(cantidad) || 0));
        const max = document.getElementById('chestCountMax');
        if (max && Number.isFinite(Number(maximo))) max.textContent = String(Number(maximo));
    }

    // ---------------- Slot recién conseguido ----------------
    let _slotNuevo = null; // { indice, hasta }

    function marcarSlotNuevo(indice, duracionMs) {
        const i = Number(indice);
        if (!Number.isFinite(i) || i < 0) return;
        _slotNuevo = { indice: i, hasta: performance.now() + (Number(duracionMs) || 1300) };
    }

    function esSlotNuevo(indice) {
        if (!_slotNuevo) return false;
        if (performance.now() > _slotNuevo.hasta) { _slotNuevo = null; return false; }
        return Number(indice) === _slotNuevo.indice;
    }

    function resaltarSlotBaul(indice) {
        marcarSlotNuevo(indice, 1400);
        const slot = document.querySelector('#objetosVerticalGrid .objeto-slot-vertical[data-index="' + Number(indice) + '"]');
        if (!slot) return;
        slot.classList.remove('new-item');
        void slot.offsetWidth;
        slot.classList.add('new-item');
        setTimeout(function () { if (slot.isConnected) slot.classList.remove('new-item'); }, 1000);
    }

    // ============================================================
    // OBJETO → BAÚL: copia visual que viaja de la tarjeta a la
    // casilla real del inventario. No mueve el elemento original.
    // ============================================================
    function volarObjetoAlBaul(origenRect, imagenSrc, indiceSlot) {
        return new Promise(function (resolve) {
            if (reducirMovimiento() || !origenRect || !imagenSrc) { resolve(false); return; }
            const panel = document.getElementById('objetosVerticalContainer');
            let destino = document.querySelector('#objetosVerticalGrid .objeto-slot-vertical[data-index="' + Number(indiceSlot) + '"]');
            if (!destino || !destino.getBoundingClientRect().width) {
                destino = (panel && panel.getBoundingClientRect().width > 0) ? panel : null;
            }
            if (!destino) { resolve(false); return; }

            const rd = destino.getBoundingClientRect();
            const sx = origenRect.left + origenRect.width / 2;
            const sy = origenRect.top + origenRect.height / 2;
            const ex = rd.left + rd.width / 2;
            const ey = rd.top + rd.height / 2;

            const img = document.createElement('img');
            img.src = imagenSrc;
            img.alt = '';
            img.draggable = false;
            img.className = 'item-flight';
            img.setAttribute('aria-hidden', 'true');
            img.style.left = (sx - 24) + 'px';
            img.style.top = (sy - 24) + 'px';
            document.body.appendChild(img);

            const dx = ex - sx;
            const dy = ey - sy;
            let terminada = false;
            const fin = function () {
                if (terminada) return;
                terminada = true;
                img.remove();
                resolve(true);
            };
            try {
                const anim = img.animate([
                    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                    { transform: 'translate(' + (dx * 0.5) + 'px, ' + (dy * 0.5 - 34) + 'px) scale(1.08)', opacity: 1, offset: 0.5 },
                    { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.55)', opacity: 0.85 }
                ], {
                    duration: 500,
                    easing: 'cubic-bezier(0.4, 0, 0.6, 1)'
                });
                anim.finished.then(fin).catch(fin);
            } catch (e) { fin(); }
            setTimeout(fin, 700);
        });
    }

    // ============================================================
    // CAPACIDAD DEL TABLERO: la Pokéball azul del botón de XP
    // viaja hasta el indicador cuando se desbloquea una casilla.
    // ============================================================
    function animarDesbloqueoCapacidad() {
        if (reducirMovimiento()) return;
        const balls = document.querySelectorAll('#bankCapsulePlayer .p-ball.filled');
        const destino = balls[balls.length - 1];
        const origen = document.querySelector('#btnAdelantarNivel .exp-ball');
        if (!destino || !origen) return;
        const ro = origen.getBoundingClientRect();
        const rd = destino.getBoundingClientRect();
        if (!(ro.width > 0 && rd.width > 0)) return;

        const pelota = document.createElement('span');
        pelota.className = 'capacity-fly-ball';
        pelota.setAttribute('aria-hidden', 'true');
        pelota.style.left = (ro.left + ro.width / 2) + 'px';
        pelota.style.top = (ro.top + ro.height / 2) + 'px';
        document.body.appendChild(pelota);

        const dx = (rd.left + rd.width / 2) - (ro.left + ro.width / 2);
        const dy = (rd.top + rd.height / 2) - (ro.top + ro.height / 2);
        try {
            const anim = pelota.animate([
                { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                { transform: 'translate(calc(-50% + ' + (dx * 0.5) + 'px), calc(-50% + ' + (dy * 0.5 - 40) + 'px)) scale(1.15)', opacity: 1, offset: 0.5 },
                { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0.7)', opacity: 0.25 }
            ], {
                duration: 560,
                delay: 420,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'both'
            });
            anim.finished.then(function () { pelota.remove(); }).catch(function () { pelota.remove(); });
        } catch (e) { pelota.remove(); }
        setTimeout(function () { if (pelota.isConnected) pelota.remove(); }, 1200);
    }

    // ============================================================
    // OBJETO EQUIPADO: destello breve en la casilla de destino.
    // ============================================================
    function marcarObjetoEquipado(tipoUnidad, indice) {
        if (reducirMovimiento()) return;
        const esTablero = (tipoUnidad === 'tablero' || tipoUnidad === 'enemigo');
        const grid = esTablero ? '#playerBoard .board-cell' : '#banquilloGrid .bank-cell';
        const cell = document.querySelector(grid + '[data-indice="' + Number(indice) + '"]');
        if (!cell) return;
        cell.classList.remove('item-equipped');
        void cell.offsetWidth;
        cell.classList.add('item-equipped');
        setTimeout(function () { if (cell.isConnected) cell.classList.remove('item-equipped'); }, 480);
    }

    // ============================================================
    // INIT
    // ============================================================
    function iniciar() {
        inyectarCabeceraBaul();
        // Por si el DOM del baúl se reconstruye o tarda en montar.
        setTimeout(inyectarCabeceraBaul, 600);
        setTimeout(inyectarCabeceraBaul, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }

    window.UIInferior = {
        reducirMovimiento: reducirMovimiento,
        pulsarClaseTemporal: pulsarClaseTemporal,
        inyectarCabeceraBaul: inyectarCabeceraBaul,
        actualizarCabeceraBaul: actualizarCabeceraBaul,
        marcarSlotNuevo: marcarSlotNuevo,
        esSlotNuevo: esSlotNuevo,
        resaltarSlotBaul: resaltarSlotBaul,
        volarObjetoAlBaul: volarObjetoAlBaul,
        animarDesbloqueoCapacidad: animarDesbloqueoCapacidad,
        marcarObjetoEquipado: marcarObjetoEquipado
    };
})();
