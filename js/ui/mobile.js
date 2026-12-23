// ============================================================
// MODO MÓVIL - ayudas de UI
// - En móvil SIEMPRE horizontal: en retrato se bloquea con un aviso.
// - Botón para pantalla completa + bloqueo de orientación (Android).
// - Botón 🏆 del header para abrir el ranking (oculto en móvil).
// ============================================================
(function () {
    function esPantallaPequena() {
        return window.matchMedia('(max-width: 900px)').matches;
    }
    function esTactil() {
        return window.matchMedia('(pointer: coarse)').matches;
    }

    function actualizarClases() {
        const movil = esPantallaPequena() || esTactil();
        document.body.classList.toggle('is-mobile', movil);
        const paisaje = window.innerWidth > window.innerHeight;
        document.body.classList.toggle('mob-landscape', movil && paisaje && window.innerHeight <= 560);
        ajustarAltoBancosMovil();
    }

    // ------------------------------------------------------------
    // 📱 Alto exacto de los bancos en móvil
    // En el navegador del móvil la barra superior/inferior no siempre
    // se descuenta con vh/%, así que el banco podía quedarse corto.
    // ⚠️ El alto se limita al borde de la FILA de la arena
    // (.arena-row), no solo al viewport: .vs-section recorta por abajo
    // y si el banco se estiraba hasta el fondo, la 8ª casilla caía
    // fuera del recorte y solo se veían 7.
    // ------------------------------------------------------------
    // ------------------------------------------------------------
    // 📐 Paneles laterales a la altura del ranking
    // El ranking va centrado en vertical (top:50% + translateY(-50%)), así
    // que su techo depende del alto de la pantalla. El baúl y el panel de
    // datos de combate usan --spl-top-movil: se calcula aquí SIEMPRE (no
    // solo cuando el panel de sinergias ya se ha medido), para que los
    // tres paneles arranquen exactamente a la misma altura.
    // ------------------------------------------------------------
    function alinearPanelesRanking() {
        const body = document.body;
        const bajo = window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
        if (!bajo) {
            body.style.removeProperty('--spl-top-movil');
            const btnFuera = document.getElementById('btnAdelantarNivel');
            if (btnFuera) btnFuera.style.removeProperty('--xp-badge');
            return;
        }
        const rk = document.getElementById('rankingTorneo');
        if (!rk) return;
        const r = rk.getBoundingClientRect();
        if (r.height <= 0 || r.top <= 0) return;
        const v = Math.round(r.top) + 'px';
        if (body.style.getPropertyValue('--spl-top-movil') !== v) {
            body.style.setProperty('--spl-top-movil', v);
        }

        // 🆙 Tamaño del círculo de XP: el máximo que cabe entre el final del
        // ranking (con separación) y el borde inferior. Así el botón puede
        // crecer sin llegar a tocar el ranking en ninguna pantalla.
        const btnXp = document.getElementById('btnAdelantarNivel');
        if (btnXp) {
            // Si el ranking no está visible (creativo), no hay tope: grande.
            let badge = 58;
            if (r.bottom > 0) {
                const margenRanking = 8;   // separación mínima con el ranking
                const fondoBtn = 4;        // 'bottom' del botón en CSS
                const extraPildora = 7;    // alto total - alto del círculo (2 + 15 - 10)
                const libre = window.innerHeight - fondoBtn - extraPildora - (r.bottom + margenRanking);
                badge = Math.max(44, Math.min(64, Math.round(libre)));
            }
            const valor = badge + 'px';
            if (btnXp.style.getPropertyValue('--xp-badge') !== valor) {
                btnXp.style.setProperty('--xp-badge', valor);
            }
        }
    }

    // 📐 Botón de COMPRAR XP en móvil: SIEMPRE en la misma posición, dejando
    // sitio al botón de vender que aparece a la izquierda del banco mientras
    // arrastras (así el de XP no se mueve al empezar o terminar de arrastrar).
    function colocarXpMovil() {
        const xp = document.getElementById('btnAdelantarNivel');
        if (!xp) return;

        if (!document.body.classList.contains('bancos-horizontal-movil')) {
            xp.style.removeProperty('right');
            return;
        }

        const banco = document.querySelector('.side-column-player .bank-container-player');
        if (!banco) return;
        const rBanco = banco.getBoundingClientRect();
        const rXp = xp.getBoundingClientRect();
        if (!rBanco.width || !rXp.width) return;

        const tienda = document.getElementById('btnAbrirTiendaAccion');
        const rTienda = tienda ? tienda.getBoundingClientRect() : null;
        // Hueco reservado para el botón de vender (mismo ancho que la tienda)
        const anchoVender = (rTienda && rTienda.width > 0) ? rTienda.width : 96;
        const separacion = (rTienda && rTienda.width > 0) ? Math.max(0, rTienda.left - rBanco.right) : 6;

        let derecha = rBanco.left - separacion - anchoVender - 4;
        // Sin salirse por la izquierda de la pantalla
        derecha = Math.max(6 + rXp.width, derecha);

        const valor = Math.round(window.innerWidth - derecha) + 'px';
        if (xp.style.getPropertyValue('right') !== valor) {
            xp.style.setProperty('right', valor, 'important');
        }
    }

    function ajustarAltoBancosMovil() {
        alinearPanelesRanking();
        colocarXpMovil();
        const bajo = window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches;
        const lados = ['player', 'enemy'];

        // 📱 BANCOS ESTILO PC: son filas horizontales fijas (CSS), así que no
        //    hay que fijarles alto por JS. La clase activa ese layout.
        //    Solo en pantallas bajas de verdad (móvil en horizontal): en
        //    tablets (600 px de alto) se queda el banco vertical de siempre.
        const horizontal = bajo && document.body.classList.contains('tft-layout') && window.innerHeight <= 560;
        document.body.classList.toggle('bancos-horizontal-movil', horizontal);
        if (horizontal) {
            for (let i = 0; i < lados.length; i++) {
                const bank = document.querySelector('#juegoContainer .side-column-' + lados[i] + ' .bank-container-' + lados[i]);
                if (!bank) continue;
                bank.style.removeProperty('height');
                bank.style.removeProperty('min-height');
                bank.style.removeProperty('max-height');
                bank.style.removeProperty('flex');
                bank.removeAttribute('data-alto-banco');
            }
            // Sin alto de banco vertical: los paneles (baúl/sinergias) usan
            // su posición por defecto, justo bajo el dock lateral.
            document.body.style.removeProperty('--bank-top');
            document.body.style.removeProperty('--bank-h');
            return;
        }

        const activo = document.body.classList.contains('tft-layout') && bajo;
        for (let i = 0; i < lados.length; i++) {
            const lado = lados[i];
            const bank = document.querySelector('#juegoContainer .side-column-' + lado + ' .bank-container-' + lado);
            if (!bank) continue;
            if (!activo) {
                bank.style.removeProperty('height');
                bank.style.removeProperty('min-height');
                bank.style.removeProperty('max-height');
                bank.style.removeProperty('flex');
                bank.removeAttribute('data-alto-banco');
                document.body.style.removeProperty('--bank-top');
                document.body.style.removeProperty('--bank-h');
                continue;
            }
            const vv = window.visualViewport;
            // Usamos el MAYOR de los altos disponibles: en algunos navegadores
            // móviles visualViewport se queda corto y encogería de más el banco.
            const vh = Math.round(Math.max(
                (vv && vv.height) || 0,
                document.documentElement.clientHeight || 0,
                window.innerHeight || 0
            ));
            const top = Math.round(bank.getBoundingClientRect().top);
            if (!top || !vh) continue;

            // 🆕 Borde inferior real disponible: lo que antes llegue, el final
            // de la fila de la arena o el borde visible de la ventana.
            const fila = document.querySelector('#juegoContainer .arena-row');
            const finFila = fila ? Math.round(fila.getBoundingClientRect().bottom) : vh;
            // El banco llega hasta el límite de la barra de acciones (final de
            // la fila de la arena), sin bajar más.
            const fin = Math.max(top + 120, Math.min(vh, finFila));

            // 🆕 Solo 2 px de margen: así el banco gana unos píxeles de alto y
            //    los Pokémon de cada casilla se ven un poco más grandes.
            const alto = Math.max(120, fin - top - 2);
            // 🆕 Posición real del banco del jugador, para que el baúl y los
            //    paneles se coloquen exactamente a su altura (como en PC),
            //    sin depender de que el panel de sinergias ya se haya medido.
            if (lado === 'player') {
                document.body.style.setProperty('--bank-top', top + 'px');
                document.body.style.setProperty('--bank-h', alto + 'px');
            }
            const firma = alto + '@' + top;
            if (bank.getAttribute('data-alto-banco') === firma) continue;
            bank.setAttribute('data-alto-banco', firma);
            // Con 'important' para ganar a las reglas CSS que traen !important.
            bank.style.setProperty('flex', '0 0 auto', 'important');
            bank.style.setProperty('height', alto + 'px', 'important');
            bank.style.setProperty('min-height', alto + 'px', 'important');
            bank.style.setProperty('max-height', alto + 'px', 'important');
        }
    }

    // ------------------------------------------------------------
    // Aviso "gira el móvil" (bloquea el juego en vertical)
    // ------------------------------------------------------------
    function _htmlAvisoRotacion() {
        const _t = (es, en) => (typeof window.tJuego === 'function' ? window.tJuego(es, en) : es);
        return `
            <div class="mob-rotate-card">
                <div class="mob-rotate-icon">📱</div>
                <h3>${_t('Gira el móvil', 'Rotate your phone')}</h3>
                <p>${_t('Pokémon TFT solo se puede jugar en <b>horizontal</b>: así ves los dos tableros, la tienda y los objetos a la vez.',
                    'Pokémon TFT can only be played in <b>landscape</b>: that way you see both boards, the shop and the items at once.')}</p>
                <button id="mobRotateFull" class="mob-rotate-full" type="button">${_t('⛶ Pantalla completa horizontal', '⛶ Landscape fullscreen')}</button>
                <div class="mob-rotate-hint">${_t('Si el botón no hace nada (iPhone), gira el móvil manualmente.', 'If the button does nothing (iPhone), rotate your phone manually.')}</div>
            </div>`;
    }

    // Repinta el aviso con el idioma activo (lo llama aplicarIdiomaGlobal).
    function _pintarAvisoRotacion() {
        const d = document.getElementById('mobRotate');
        if (!d) return;
        d.innerHTML = _htmlAvisoRotacion();
        const btn = document.getElementById('mobRotateFull');
        if (btn) btn.addEventListener('click', intentarHorizontal);
    }
    window._refrescarTextosRotacion = _pintarAvisoRotacion;

    function crearAvisoRotacion() {
        if (document.getElementById('mobRotate')) return;
        const d = document.createElement('div');
        d.id = 'mobRotate';
        document.body.appendChild(d);
        _pintarAvisoRotacion();
    }

    // Intenta pantalla completa + bloqueo de orientación (solo Android/Chrome;
    // en iOS no está soportado y el usuario tendrá que girar el móvil).
    function intentarHorizontal() {
        try {
            const el = document.documentElement;
            const pedirFull = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
            const p = pedirFull ? pedirFull.call(el) : null;
            const lock = () => {
                try {
                    if (screen.orientation && typeof screen.orientation.lock === 'function') {
                        screen.orientation.lock('landscape').catch(() => { });
                    }
                } catch (e) { }
            };
            if (p && typeof p.then === 'function') p.then(lock).catch(() => lock());
            else lock();
        } catch (e) { }
    }

    // ------------------------------------------------------------
    // Botón 🏆 para abrir/cerrar el ranking en móvil
    // ------------------------------------------------------------
    function crearBotonRanking() {
        if (document.getElementById('mobRankingBtn')) return;
        const right = document.querySelector('#juegoContainer .header-right');
        if (!right) return;
        const b = document.createElement('button');
        b.id = 'mobRankingBtn';
        b.className = 'btn-volver-menu';
        b.type = 'button';
        b.title = 'Ranking del torneo';
        b.textContent = '🏆';
        b.addEventListener('click', (e) => {
            e.preventDefault();
            // Exclusividad: cerrar sinergias y baúl al abrir el ranking
            if (typeof window.cerrarPanelSinergias === 'function') window.cerrarPanelSinergias();
            if (typeof window.cerrarBaulPanel === 'function') window.cerrarBaulPanel();
            document.body.classList.toggle('mob-ranking-open');
            b.classList.toggle('activo', document.body.classList.contains('mob-ranking-open'));
        });
        right.insertBefore(b, right.firstChild);
    }

    // ------------------------------------------------------------
    // Botón 📦 para abrir/cerrar el baúl de objetos en móvil
    // (antes eran dos tiras laterales que robaban ancho al tablero)
    // ------------------------------------------------------------
    function crearBotonBaul() {
        // Ya hay un 📦 estático en el dock (btnDockBaul)
        if (document.getElementById('btnDockBaul')) return;
        if (document.getElementById('mobBaulBtn')) return;
        const right = document.querySelector('#juegoContainer .header-right');
        if (!right) return;
        const b = document.createElement('button');
        b.id = 'mobBaulBtn';
        b.className = 'btn-volver-menu';
        b.type = 'button';
        b.title = 'Baúl de objetos';
        b.textContent = '📦';
        b.addEventListener('click', (e) => {
            e.preventDefault();
            document.body.classList.toggle('mob-baul-open');
            b.classList.toggle('activo', document.body.classList.contains('mob-baul-open'));
        });
        right.insertBefore(b, right.firstChild);
    }

    // Abrir el desplegable del baúl desde cualquier otro sitio (por ejemplo
    // al comprar un objeto en la tienda). En escritorio no hace nada: el
    // botón 📦 solo existe en móvil.
    function abrirBaul() {
        // No abrir encima de la tienda ni en mitad de un combate.
        const tienda = document.getElementById('tiendaOverlay');
        if (tienda && getComputedStyle(tienda).display !== 'none') return false;
        if (typeof combatiendo !== 'undefined' && combatiendo) return false;

        // 🆕 Usar el panel del dock (solo móvil, como antes)
        if (typeof window.abrirBaulPanel === 'function') {
            if (!window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches) return false;
            window.abrirBaulPanel(true);
            return true;
        }

        const btn = document.getElementById('mobBaulBtn');
        if (!btn) return false;
        document.body.classList.add('mob-baul-open');
        btn.classList.add('activo');
        return true;
    }
    window.abrirBaulMovil = abrirBaul;

    // Al tocar un objeto del baúl se cierra el desplegable para poder
    // tocar el Pokémon y equiparlo (flujo tocar-objeto → tocar-Pokémon).
    document.addEventListener('click', (e) => {
        if (!document.body.classList.contains('mob-baul-open')) return;
        const slot = e.target && e.target.closest ? e.target.closest('.objeto-slot-vertical') : null;
        if (slot && slot.dataset && slot.dataset.objetoNombre) {
            setTimeout(() => {
                document.body.classList.remove('mob-baul-open');
                const btn = document.getElementById('mobBaulBtn');
                if (btn) btn.classList.remove('activo');
                const dock = document.getElementById('btnDockBaul');
                if (dock) dock.classList.remove('activo');
            }, 0);
        }
    }, true);

    // ------------------------------------------------------------
    // Botón ⚔️ para abrir/cerrar las sinergias en móvil
    // ------------------------------------------------------------
    function crearBotonSinergias() {
        // Ya hay un ⚔️ estático en el dock (btnDockSinergias)
        if (document.getElementById('btnDockSinergias')) return;
        if (document.getElementById('mobTraitsBtn')) return;
        const right = document.querySelector('#juegoContainer .header-right');
        if (!right) return;
        const b = document.createElement('button');
        b.id = 'mobTraitsBtn';
        b.className = 'btn-volver-menu';
        b.type = 'button';
        b.title = 'Sinergias';
        b.textContent = '📊';
        b.addEventListener('click', (e) => {
            e.preventDefault();

            // 🆕 El botón ⚔️ abre el panel de sinergias (lista + detalle)
            if (typeof window.abrirPanelSinergias === 'function') {
                // Si la tienda está abierta, se cierra (con su animación) en este clic.
                if (typeof window.cerrarTiendaPorInteraccion === 'function') {
                    try { window.cerrarTiendaPorInteraccion('sinergia'); } catch (err) { }
                }
                const lista = (window.sinergiasActuales && window.sinergiasActuales.player) || [];
                const primera = lista.find(s => s.activa) || lista[0];
                window.abrirPanelSinergias(
                    primera ? primera.nombre : null,
                    primera ? primera.tipo === 'clase' : false,
                    'player'
                );
                b.classList.toggle('activo', !!window.panelSinergiasAbierto);
                return;
            }

            document.body.classList.toggle('mob-traits-open');
            b.classList.toggle('activo', document.body.classList.contains('mob-traits-open'));
        });
        right.insertBefore(b, right.firstChild);
    }

    // Al cerrar el ranking o las sinergias tocando fuera
    document.addEventListener('click', (e) => {
        if (document.body.classList.contains('mob-ranking-open')) {
            const rk = document.getElementById('rankingTorneo');
            const btn = document.getElementById('mobRankingBtn');
            if (rk && !rk.contains(e.target) && !(btn && btn.contains(e.target))) {
                document.body.classList.remove('mob-ranking-open');
                if (btn) btn.classList.remove('activo');
            }
        }
        if (document.body.classList.contains('mob-traits-open')) {
            const tr = document.querySelector('#juegoContainer .side-column-player .traits-vertical');
            const btn = document.getElementById('mobTraitsBtn');
            if (tr && !tr.contains(e.target) && !(btn && btn.contains(e.target))) {
                document.body.classList.remove('mob-traits-open');
                if (btn) btn.classList.remove('activo');
            }
        }
        if (document.body.classList.contains('mob-baul-open')) {
            const b1 = document.getElementById('objetosVerticalContainer');
            const b2 = document.getElementById('objetosVerticalContainerEnemigo');
            const btn = document.getElementById('mobBaulBtn');
            const dock = document.getElementById('btnDockBaul');
            // 🛒 Al pulsar los botones de la tienda no se cierra el baúl en
            // este handler: abrir la tienda ya cierra el baúl (exclusividad
            // baúl ↔ tienda), evitando un parpadeo.
            const enTienda = e.target && e.target.closest
                ? !!e.target.closest('#tiendaOverlay, #btnAbrirTiendaAccion, #btnAbrirTienda')
                : false;
            const dentro = enTienda || (b1 && b1.contains(e.target)) || (b2 && b2.contains(e.target)) || (btn && btn.contains(e.target)) || (dock && dock.contains(e.target));
            if (!dentro) {
                document.body.classList.remove('mob-baul-open');
                if (btn) btn.classList.remove('activo');
                if (dock) dock.classList.remove('activo');
            }
        }
    }, true);

    function init() {
        actualizarClases();
        crearAvisoRotacion();
        crearBotonRanking();
        crearBotonSinergias();
        crearBotonBaul();
        // Reajustar cuando terminen de cargar fuentes/HUD y al entrar en partida
        [200, 700, 1500, 2600].forEach(function (ms) { setTimeout(ajustarAltoBancosMovil, ms); });
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(init, 60);
    } else {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 60); });
    }

    let t = null;
    window.addEventListener('resize', function () {
        clearTimeout(t);
        t = setTimeout(actualizarClases, 180);
    });
    window.addEventListener('orientationchange', () => setTimeout(actualizarClases, 250));
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () { ajustarAltoBancosMovil(); });
    }
    // Red de seguridad: el HUD puede cambiar de alto tras pintar la partida.
    setInterval(ajustarAltoBancosMovil, 600);

    window.mobileUI = { actualizarClases, intentarHorizontal, abrirBaul, ajustarAltoBancosMovil, alinearPanelesRanking, colocarXpMovil };
})();
