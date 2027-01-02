// ============================================================
// TUTORIAL 1 JUGADOR
// Pasos contextuales sobre la partida real. No bloquea la
// interacción: el jugador puede seguir jugando mientras lee.
// ============================================================

(function () {
    let tutorialActivo = false;
    let tutorialPaso = 0;
    let tutorialInterval = null;
    let tutorialResizeBound = false;
    let tutorialDone = false;

    const CLAVE_VISTO = 'tutorial1jVisto';

    const PASOS = [
        {
            titulo: 'Tu banco',
            texto: 'Soy el Profesor Oak y te acompañaré en tu primera partida. Este es tu banco: en sus 8 huecos aparecen los Pokémon que compras. Ahora mismo tienes uno esperando.',
            target: '.bank-container-player',
            alternativo: '#banquilloGrid',
            posicion: 'centro'
        },
        {
            titulo: 'Coloca tu Pokémon',
            texto: 'Arrastra el Pokémon desde el banco hasta una casilla de tu lado del tablero. El contador de arriba indica cuántas unidades puedes llevar al combate: empieza en 1 y sube al subir de nivel.',
            // Se marca la zona del tablero del jugador (donde hay que soltar)
            target: '#playerBoard',
            alternativo: '.bank-container-player',
            // …y también el Pokémon del banco que hay que arrastrar
            targetExtra: '#banquilloGrid .bank-cell.has-unit, .bank-container-player .bank-cell.has-unit',
            posicion: 'centro',
            condicion: function () {
                return typeof tablero !== 'undefined' && tablero.some(Boolean);
            }
        },
        {
            titulo: 'Empieza el combate',
            // 🕒 En una partida normal no hay botón: cuando la cuenta atrás de
            //    preparación llega a 0, el combate arranca solo. En el tutorial
            //    se explica eso y se ofrece el botón para empezar sin prisa.
            texto: 'En una partida normal no hay que pulsar nada: cuando la cuenta atrás de preparación llega a 0, el combate empieza solo. Aquí no hay prisa, así que prepárate y pulsa «Empezar combate» cuando quieras. La ronda 1 es contra un monstruo PvE: todavía no hay tienda.',
            posicion: 'centro',
            accionTexto: '⚔️ Empezar combate',
            accion: function () {
                if (typeof window.lanzarCombateAuto === 'function') {
                    window.lanzarCombateAuto();
                } else if (typeof combatir === 'function') {
                    combatir();
                }
            },
            condicion: function () {
                return typeof tiendaAbierta !== 'undefined' && tiendaAbierta === true;
            }
        },
        {
            titulo: 'La tienda',
            texto: 'Esta es la tienda: cada ronda ofrece varios Pokémon al azar y cada uno tiene un coste en oro (lo ves en su carta). Compra un Pokémon y aparecerá en tu banco. En la ronda 2 es obligatorio comprar al menos uno antes de combatir. En la esquina inferior derecha tienes el botón de cambiar (o tecla R) para pedir otra oferta por 2 de oro, y el candado 🔒 para mantener la tienda hasta la siguiente ronda (al comprar un Pokémon de esa tienda, el candado se suelta solo).',
            target: '#tiendaOverlay',
            alternativo: '#tiendaGridTienda',
            posicion: 'centro',
            // Abre la tienda al mostrar el paso para poder señalarla
            alMostrar: function () {
                if (typeof window.abrirTienda === 'function') {
                    try { window.abrirTienda(); } catch (e) { }
                }
            },
            // Si se pasa de ronda sin comprar, el paso se salta en vez de
            // bloquear el tutorial para siempre.
            saltarSi: function () {
                return (typeof fase !== 'undefined' && fase > 2) &&
                    !(typeof tiendaRonda2Comprada !== 'undefined' && tiendaRonda2Comprada === true);
            },
            condicion: function () {
                return typeof tiendaRonda2Comprada !== 'undefined' && tiendaRonda2Comprada === true;
            }
        },
        {
            titulo: 'Activa tus sinergias',
            texto: 'Cada Pokémon tiene un TIPO (Fuego, Agua, Psíquico...) y una CLASE (Ofensivo, Defensor...). Con 2, 3 o 4 unidades del mismo tipo o clase se activa una sinergia que da bonus al equipo. Aquí tienes tu panel de sinergias: muestra las activas y cuánto te falta para la siguiente (también puedes abrirlo con el botón 📊 del dock).',
            // Se marca el panel de sinergias del jugador y también su botón
            target: '#playerTraitsPanel',
            alternativo: '#playerSinergiasTitulo',
            targetExtra: '#btnDockSinergias',
            posicion: 'centro',
            // El paso aparece cuando ya hay 2 unidades en el tablero
            esperar: function () {
                return typeof tablero !== 'undefined' && tablero.filter(Boolean).length >= 2;
            },
            // Refresca el panel de sinergias para asegurarse de que tiene contenido
            alMostrar: function () {
                if (typeof window.mostrarSinergiasConChips === 'function') {
                    try { window.mostrarSinergiasConChips('playerSinergiasTitulo'); } catch (e) { }
                }
            }
        },
        {
            titulo: 'Sube de nivel',
            texto: 'El botón +4 EXP (o la tecla E) compra 4 puntos de experiencia por 4 de oro. Al subir de nivel puedes llevar más unidades al tablero y aparecen Pokémon mejores en la tienda. Subir de nivel es una de las decisiones más importantes.',
            target: '#btnAdelantarNivel',
            posicion: 'arriba'
        },
        {
            titulo: 'Cambiar la tienda y el candado',
            texto: 'En la tienda (ábrela con 🛒 o B si está cerrada), el botón de cambiar (o la tecla R) pide otros Pokémon por 2 de oro. El candado 🔒 deja la tienda fija para la siguiente ronda (desde la ronda 2); al comprar un Pokémon de esa tienda, el candado se suelta solo y la tienda vuelve a renovarse. No hace falta cambiar siempre.',
            target: '#btnRefrescarTienda',
            alternativo: '#btnAbrirTiendaAccion',
            // Marca también el candado, que está al lado del de cambiar
            targetExtra: '#btnLockShopTienda',
            posicion: 'arriba',
            // Abre la tienda para poder señalar los dos botones
            alMostrar: function () {
                if (typeof window.abrirTienda === 'function') {
                    try { window.abrirTienda(); } catch (e) { }
                }
            }
        },
        {
            titulo: 'Objetos y baúl',
            texto: 'Las rondas de objetos salen de vez en cuando: eliges 1 objeto gratis y los que compres se guardan en el baúl (📦 del dock de arriba). Arrástralos sobre un Pokémon para equiparlos: caben 2 por Pokémon, más un Disco Definitivo aparte.',
            target: '#btnDockBaul',
            alternativo: '#objetosVerticalContainer'
        },
        {
            titulo: 'El ranking y el torneo',
            texto: 'Empiezas con 50 HP y compites contra 7 rivales. Pierdes HP al perder combates y gana el último en pie. El ranking (la lista lateral con los rivales y su vida) es la clasificación: fíjate en quién sube y baja cada ronda.',
            target: '#rankingTorneo',
            posicion: 'centro'
        }
    ];

    function crearOverlay() {
        if (document.getElementById('tutorial1jTooltip')) return;

        const spot = document.createElement('div');
        spot.id = 'tutorial1jSpotlight';
        document.body.appendChild(spot);

        // Segundo foco (p. ej. el Pokémon del banco que hay que arrastrar)
        const spot2 = document.createElement('div');
        spot2.id = 'tutorial1jSpotlight2';
        document.body.appendChild(spot2);

        const tooltip = document.createElement('div');
        tooltip.id = 'tutorial1jTooltip';
        tooltip.innerHTML = `
            <div class="tutorial1j-oak-avatar">
                <img src="assets/avatars/personajes/oakfull.webp" alt="Profesor Oak" draggable="false">
            </div>
            <div class="tutorial1j-top">
                <span class="tutorial1j-badge tutorial1j-oak-badge">Profesor Oak</span>
                <span class="tutorial1j-step"></span>
            </div>
            <h3></h3>
            <p></p>
            <div class="tutorial1j-actions">
                <button type="button" class="tutorial1j-cta">▶ Empezar combate</button>
                <button type="button" class="tutorial1j-skip">Saltar tutorial</button>
                <button type="button" class="tutorial1j-next">Siguiente</button>
            </div>
        `;
        document.body.appendChild(tooltip);

        tooltip.querySelector('.tutorial1j-skip').addEventListener('click', function () {
            finalizarTutorial(true);
        });
        tooltip.querySelector('.tutorial1j-next').addEventListener('click', function () {
            avanzarTutorial();
        });

        // ▶ Acción contextual del paso (p. ej. empezar el combate sin prisa)
        tooltip.querySelector('.tutorial1j-cta').addEventListener('click', function () {
            const paso = PASOS[tutorialPaso];
            if (!paso || typeof paso.accion !== 'function') return;
            this.disabled = true;
            this.textContent = '⏳ Combate en curso…';
            try { paso.accion(); } catch (e) { }

            // El globo desaparece durante el combate; el siguiente paso
            // del tutorial volverá a aparecer al empezar la nueva ronda.
            tooltip.style.display = 'none';
            const s1 = document.getElementById('tutorial1jSpotlight');
            const s2 = document.getElementById('tutorial1jSpotlight2');
            if (s1) s1.style.display = 'none';
            if (s2) s2.style.display = 'none';
        });

        if (!tutorialResizeBound) {
            tutorialResizeBound = true;
            window.addEventListener('resize', function () {
                if (tutorialActivo) posicionarTutorial();
            });
        }
    }

    function moverInicialAlBanco() {
        try {
            if (typeof tablero === 'undefined' || typeof banquillo === 'undefined') return;
            if (!tablero.some(Boolean)) return;
            const indiceLibreBanco = banquillo.findIndex(function (u) { return !u; });
            if (indiceLibreBanco === -1) return;
            const indiceTablero = tablero.findIndex(Boolean);
            if (indiceTablero === -1) return;
            banquillo[indiceLibreBanco] = tablero[indiceTablero];
            tablero[indiceTablero] = null;
            if (typeof renderizar === 'function') renderizar();
            if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
        } catch (e) {}
    }

    function obtenerTarget(paso) {
        const selectores = [paso.target, paso.alternativo].filter(Boolean);
        for (let i = 0; i < selectores.length; i++) {
            const el = document.querySelector(selectores[i]);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            const estilo = getComputedStyle(el);
            if (estilo.display !== 'none' && estilo.visibility !== 'hidden' && rect.width > 1 && rect.height > 1) {
                return el;
            }
        }
        return null;
    }

    function posicionarTutorial() {
        if (!tutorialActivo) return;
        const spot = document.getElementById('tutorial1jSpotlight');
        const tooltip = document.getElementById('tutorial1jTooltip');
        if (!spot || !tooltip) return;

        const paso = PASOS[tutorialPaso];
        if (!paso) return;

        const spot2 = document.getElementById('tutorial1jSpotlight2');
        const target = obtenerTarget(paso);
        if (!target) {
            spot.style.display = 'none';
            if (spot2) spot2.style.display = 'none';
            tooltip.style.top = '110px';
            tooltip.style.bottom = 'auto';
            return;
        }

        const rect = target.getBoundingClientRect();
        const pad = 6;
        spot.style.display = 'block';
        spot.style.left = (rect.left - pad) + 'px';
        spot.style.top = (rect.top - pad) + 'px';
        spot.style.width = (rect.width + pad * 2) + 'px';
        spot.style.height = (rect.height + pad * 2) + 'px';

        // Segundo foco opcional (además del principal)
        if (spot2) {
            let extra = null;
            if (paso.targetExtra) {
                try { extra = document.querySelector(paso.targetExtra); } catch (e) { extra = null; }
            }
            if (extra) {
                const r2 = extra.getBoundingClientRect();
                spot2.style.display = 'block';
                spot2.style.left = (r2.left - pad) + 'px';
                spot2.style.top = (r2.top - pad) + 'px';
                spot2.style.width = (r2.width + pad * 2) + 'px';
                spot2.style.height = (r2.height + pad * 2) + 'px';
            } else {
                spot2.style.display = 'none';
            }
        }

        if (paso.posicion === 'arriba') {
            tooltip.style.top = 'auto';
            tooltip.style.bottom = 'calc(var(--action-bar-height, 72px) + 26px)';
        } else if (rect.top < 280) {
            const top = Math.min(rect.bottom + 16, window.innerHeight - 250);
            tooltip.style.top = Math.max(16, top) + 'px';
            tooltip.style.bottom = 'auto';
        } else {
            tooltip.style.top = '110px';
            tooltip.style.bottom = 'auto';
        }
    }

    function limpiarIntervalo() {
        if (tutorialInterval) {
            clearInterval(tutorialInterval);
            tutorialInterval = null;
        }
    }

    function mostrarPaso(indice) {
        if (!tutorialActivo) return;
        const paso = PASOS[indice];
        if (!paso) return;

        tutorialPaso = indice;
        tutorialDone = false;
        limpiarIntervalo();

        const tooltip = document.getElementById('tutorial1jTooltip');
        if (!tooltip) return;

        // ⏭️ Paso que ya no aplica (p. ej. el de la tienda de objetos cuando
        // la partida ya pasó esa ronda): se salta sin mostrarlo.
        if (typeof paso.saltarSi === 'function') {
            let saltar = false;
            try { saltar = paso.saltarSi(); } catch (e) {}
            if (saltar) {
                avanzarTutorial();
                return;
            }
        }

        // ⏳ Paso que todavía no toca: se oculta el globo y se reintenta cada
        // 400 ms hasta que `esperar()` devuelva true (p. ej. la tienda, que no
        // está disponible hasta la ronda 2). Así el tutorial no explica algo
        // que el jugador aún no puede usar.
        if (typeof paso.esperar === 'function') {
            let listo = false;
            try { listo = paso.esperar(); } catch (e) {}
            if (!listo) {
                tooltip.style.display = 'none';
                const spotOculto = document.getElementById('tutorial1jSpotlight');
                if (spotOculto) spotOculto.style.display = 'none';
                const spotOculto2 = document.getElementById('tutorial1jSpotlight2');
                if (spotOculto2) spotOculto2.style.display = 'none';
                tutorialInterval = setInterval(function () {
                    if (!tutorialActivo) return;
                    if (typeof paso.saltarSi === 'function') {
                        let saltar = false;
                        try { saltar = paso.saltarSi(); } catch (e) {}
                        if (saltar) {
                            limpiarIntervalo();
                            avanzarTutorial();
                            return;
                        }
                    }
                    let ahora = false;
                    try { ahora = paso.esperar(); } catch (e) {}
                    if (!ahora) return;
                    limpiarIntervalo();
                    mostrarPaso(indice);
                }, 400);
                return;
            }
        }
        tooltip.classList.remove('done');
        tooltip.querySelector('h3').textContent = paso.titulo;
        tooltip.querySelector('p').textContent = paso.texto;
        tooltip.querySelector('.tutorial1j-step').textContent =
            'Paso ' + (indice + 1) + '/' + PASOS.length;
        const btnNext = tooltip.querySelector('.tutorial1j-next');
        btnNext.textContent = (indice === PASOS.length - 1) ? 'Terminar' : 'Siguiente';
        btnNext.disabled = false;

        // Botón de acción del paso (solo si el paso lo define)
        const btnCta = tooltip.querySelector('.tutorial1j-cta');
        if (btnCta) {
            if (typeof paso.accion === 'function') {
                btnCta.style.display = 'inline-flex';
                btnCta.textContent = paso.accionTexto || '▶ Continuar';
                btnCta.disabled = false;
                // Si el paso tiene una acción propia (empezar combate), no se
                // muestra «Siguiente» para no confundir al jugador.
                btnNext.style.display = 'none';
            } else {
                btnCta.style.display = 'none';
                btnNext.style.display = '';
            }
        }

        tooltip.style.display = 'block';
        posicionarTutorial();
        // Recolocar un poco después por si la interfaz cambia de tamaño
        setTimeout(posicionarTutorial, 350);
        setTimeout(posicionarTutorial, 900);

        // Acción al mostrar el paso (p. ej. abrir la tienda para señalarla)
        if (typeof paso.alMostrar === 'function') {
            try { paso.alMostrar(); } catch (e) { }
            setTimeout(posicionarTutorial, 400);
        }

        if (typeof paso.condicion === 'function') {
            tutorialInterval = setInterval(function () {
                if (!tutorialActivo || tutorialDone) return;
                let cumple = false;
                try { cumple = paso.condicion(); } catch (e) {}
                if (!cumple) return;

                tutorialDone = true;
                clearInterval(tutorialInterval);
                tutorialInterval = null;
                tooltip.classList.add('done');
                btnNext.textContent = '✓ Hecho';
                setTimeout(function () {
                    if (tutorialActivo) avanzarTutorial();
                }, 900);
            }, 350);
        }
    }

    function avanzarTutorial() {
        if (!tutorialActivo) return;
        limpiarIntervalo();
        if (tutorialPaso >= PASOS.length - 1) {
            finalizarTutorial(false);
            return;
        }
        mostrarPaso(tutorialPaso + 1);
    }

    function finalizarTutorial(saltado) {
        limpiarIntervalo();
        tutorialActivo = false;
        tutorialDone = false;
        window.modoTutorial = false;

        const spot = document.getElementById('tutorial1jSpotlight');
        const spot2 = document.getElementById('tutorial1jSpotlight2');
        const tooltip = document.getElementById('tutorial1jTooltip');
        if (spot) spot.remove();
        if (spot2) spot2.remove();
        if (tooltip) tooltip.remove();

        try { localStorage.setItem(CLAVE_VISTO, '1'); } catch (e) {}

        // Volver al ritmo normal: relojes y cuenta atrás de preparación
        try {
            if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
            const juego = document.getElementById('juegoContainer');
            if (juego && juego.style.display !== 'none' && !window._finPartidaMostrada) {
                if (typeof iniciarPrepAuto === 'function') iniciarPrepAuto();
            }
        } catch (e) { }

        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage(
                saltado ? '🎓 Tutorial saltado. Puedes repetirlo desde 1 jugador.' : '🎓 Tutorial completado. ¡Suerte en el torneo!',
                'info'
            );
        }
    }

    function iniciarTutorial1j() {
        if (window.modoDosJugadores) return;
        if (window.modoCreativo) return;

        // Si ya había uno, limpiar antes de empezar
        const viejoSpot = document.getElementById('tutorial1jSpotlight');
        const viejoSpot2 = document.getElementById('tutorial1jSpotlight2');
        const viejoTooltip = document.getElementById('tutorial1jTooltip');
        if (viejoSpot) viejoSpot.remove();
        if (viejoSpot2) viejoSpot2.remove();
        if (viejoTooltip) viejoTooltip.remove();

        tutorialActivo = true;
        tutorialPaso = 0;
        // 🎓 Modo tutorial: sin cuentas atrás ni final de partida. El jugador
        // avanza a su ritmo y el combate se lanza con el botón COMBATIR.
        window.modoTutorial = true;
        try { if (typeof pararPrepAuto === 'function') pararPrepAuto(); } catch (e) { }
        try {
            const relojPrep = document.getElementById('combateTimerHeader');
            if (relojPrep) relojPrep.style.display = 'none';
            const hudReloj = document.getElementById('hudReloj');
            if (hudReloj) hudReloj.style.display = 'none';
            if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
        } catch (e) { }
        moverInicialAlBanco();
        crearOverlay();
        mostrarPaso(0);

        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage('🎓 Tutorial 1J iniciado. Puedes saltarlo cuando quieras.', 'info');
        }
    }

    window.iniciarTutorial1j = iniciarTutorial1j;
    window.finalizarTutorial1j = finalizarTutorial;
    window.avanzarTutorial1j = avanzarTutorial;
    window.tutorial1jActivo = function () { return tutorialActivo; };
})();
