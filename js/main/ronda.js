// ============================================================
// MAIN · RONDA
// Extraído de js/main.js (sin cambios de lógica).
// ============================================================

// ============================================================
// 🆕 CONTADOR DE RONDA - OCULTAR / MOSTRAR
// ============================================================
function ocultarContadorRonda() {
    // 🆕 FIX: el contador de ronda debe estar SIEMPRE visible.
    // En vez de ocultarlo, solo hacemos un pequeño "pop" cuando cambia la ronda.
    if (window.modoDosJugadores) return;
    const badge = document.querySelector('.round-badge-tienda');
    if (!badge) return;
    badge.style.display = 'inline-flex';
    badge.style.opacity = '1';
    badge.style.transform = 'scale(1)';
}

function mostrarContadorRonda() {
    if (window.modoDosJugadores) return;
    const badge = document.querySelector('.round-badge-tienda');
    if (!badge) return;
    badge.style.display = 'inline-flex';
    badge.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    void badge.offsetWidth;
    badge.style.opacity = '1';
    badge.style.transform = 'scale(1)';
}

function esperar(ms) {
    // ⏸️ Respeta la pausa de Ajustes: el tiempo de espera no corre mientras está pausado
    return new Promise(function (resolve) {
        let restante = ms;
        const paso = function () {
            if (window._pausaJuego && window._pausaJuego.activa) {
                setTimeout(paso, 100);
                return;
            }
            const inicio = performance.now();
            const trozo = Math.min(restante, 100);
            setTimeout(function () {
                restante -= Math.min(trozo, performance.now() - inicio);
                if (restante > 0) paso(); else resolve();
            }, trozo);
        };
        paso();
    });
}

async function ejecutarFinDeRonda(victoria, esPvE, opciones = {}) {
    if (window._finRondaEnCurso) {
        console.warn('⚠️ ejecutarFinDeRonda ya en curso, ignorando llamada');
        return;
    }
    window._finRondaEnCurso = true;
    const generacion = window._generacionTransicionPartida || 0;
    const vigente = () => (window._generacionTransicionPartida || 0) === generacion;
    const rondaNueva = fase;
    // 🎓 Tutorial: las rondas avanzan (para ver la tienda, objetos...), pero
    // no hay simulación de rivales ni final de torneo ni game over.
    const esTutorialRonda = (window.modoTutorial === true);

    // 🌐 ONLINE: el servidor gobierna el torneo (ranking de 8, emparejamientos,
    // HP, fin de partida). No se ejecuta la transición local del torneo de 1J
    // (evitaba que apareciera una IA con el nombre del amigo, game over local,
    // simulación de rivales IA y repintado del ranking con datos locales).
    if (window._modoOnline) {
        window._finRondaEnCurso = false;
        try { if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion(); } catch (e) { }
        return;
    }

    // 🔒 Si el jugador estaba espiando a otro rival al terminar la ronda, se
    // sale del espía ANTES de nada. Si no, el rival de la ronda y su equipo
    // se mezclaban con los del rival espiado (salían Pokémon que no eran).
    try {
        if (document.body.classList.contains('modo-espia') && typeof cerrarEspia === 'function') {
            cerrarEspia();
        }
    } catch (eEspiaFinRonda) { }

    // 🆕 FIX TORNEO: capturar la ronda que acaba de terminar ANTES de
    // asignar el rival de la siguiente. Si no, la simulación excluye al
    // rival nuevo y hace pelear dos veces al que acaba de combatir.
    // `_ultimoRivalCombatido` lo fija combate.js antes de subir `fase`,
    // así que sigue siendo válido aunque la próxima ronda sea PvE.
    const rivalRondaTerminada = window._ultimoRivalCombatido
        ? { nombre: window._ultimoRivalCombatido }
        : (window.rivalActual ? { nombre: window.rivalActual.nombre } : null);
    const parejasRondaTerminada = (window._parejasRanking || []).map(p => p.slice());

    // 🆕 FIX: si el jugador ha muerto, no seguir con la ronda.
    if (typeof vidaJugador === 'number' && vidaJugador <= 0) {
        console.log('💀 Jugador muerto, terminando partida...');
        if (typeof gameOver === 'function') gameOver();
        window._finRondaEnCurso = false;
        return;
    }

    // 🏆 Si este combate eliminó al último rival, NO hacer la transición de
    // ronda (limpiar el tablero/baúl del rival, asignar otro, etc.):
    // snapshot final + igualar objetos + pantalla de victoria total ya.
    // Así no se ven durante segundos el rival siguiente ni su baúl.
    if (window._torneoTerminado === true && !esTutorialRonda) {
        try { if (typeof snapshotRivalActivo === 'function') snapshotRivalActivo(); } catch (e) { }
        try { if (typeof igualarObjetosRivales === 'function') igualarObjetosRivales(); } catch (e) { }
        // comprobarFinTorneo también registra el logro de torneo ganado.
        if (typeof comprobarFinTorneo === 'function') {
            comprobarFinTorneo();
        } else if (typeof mostrarVictoriaJuego === 'function') {
            mostrarVictoriaJuego();
        }
        window._finRondaEnCurso = false;
        if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
        return;
    }

    // 🆕 FIX: usar la SIGUIENTE ronda (nuevaRondaEsPvE), no el combate
    // que acaba de terminar (esPvE). Si la ronda 1 fue PvE pero la 2
    // es PvP, hay que asignar rival igualmente.
    // 👥 En 2P no hay PvE ni torneo: se gestiona aparte.
    const es2PFinRonda = (window.modoDosJugadores === true);
    const nuevaRondaEsPvE = (!es2PFinRonda && typeof esRondaPvE === 'function' && esRondaPvE(fase));

    // 🆕 FIX CRÍTICO: declarar rondaRecienTerminadaEsPvE ANTES de usarla.
    const rondaRecienTerminadaEsPvE = (!es2PFinRonda && esPvE === true);

    // 🆕 Resolver los combates rival-vs-rival de la ronda que acaba de
    // terminar ANTES de asignar el rival de la nueva ronda. Así:
    //   · el rival nuevo siempre está vivo (no se pelea contra un eliminado)
    //   · las parejas de la ronda no incluyen rivales que acaban de caer
    //   · nadie queda marcado como eliminado y luego "revive" con 1 de vida
    if (!es2PFinRonda && !rondaRecienTerminadaEsPvE && !esTutorialRonda && typeof simularCombatesRivales === 'function') {
        try {
            simularCombatesRivales(rivalRondaTerminada, parejasRondaTerminada);
        } catch (e) {
            console.error('❌ Error simulando combates entre rivales:', e);
        }

        // 🏅 Ya están todos los resultados de la ronda: el ranking puede
        // enseñar de golpe todos los ✔ / ✖ / -X (nunca a medias).
        window._rankingResultadosListos = true;

        // Si la simulación ha eliminado al último rival, se gana el torneo
        // aquí mismo (sin asignar un rival nuevo que ya no existe).
        if (!esTutorialRonda && typeof comprobarFinTorneo === 'function' && comprobarFinTorneo()) {
            window._torneoTerminado = true;
            try { if (typeof snapshotRivalActivo === 'function') snapshotRivalActivo(); } catch (e) { }
            try { if (typeof igualarObjetosRivales === 'function') igualarObjetosRivales(); } catch (e) { }
            window._finRondaEnCurso = false;
            if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
            return;
        }
    }


    try {
        // 🆕 FIX: solapar overlay y bocadillo.
        // El combate local ya esperó el cierre real del resultado y del audio.
        // Conservamos la espera anterior para otros llamadores antiguos.
        if (!opciones.presentacionTerminada) {
            await esperar(Math.max(TIEMPOS_FIN_RONDA.RESULTADO_MS, TIEMPOS_FIN_RONDA.BOCADILLO_MS));
            if (!vigente()) return;
        }

        if (es2PFinRonda) {
            // 👥 2P: no se toca el torneo, no se spawnea PvE y no se
            // simulan rivales. Solo se abre la tienda del jugador activo.
            if (typeof actualizarContadorRondaVisual === 'function') actualizarContadorRondaVisual();
            if (typeof mostrarTiendaPostRonda === 'function') mostrarTiendaPostRonda();
            if (typeof renderizar === 'function') renderizar();
            if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion();
            if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
            return;
        }

        // 🕒 FASE DE PREPARACIÓN: desde aquí (transición a la nueva ronda)
        //    el equipo y el terreno del rival permanecen ocultos hasta que
        //    empieza el combate. El cartel «Fase de preparación» sale abajo.
        window._fasePreparacionActiva = true;
        try { if (typeof refrescarVisibilidadEquipoRival === 'function') refrescarVisibilidadEquipoRival(); } catch (e) { }

        if (!nuevaRondaEsPvE) {
            // 1) Devolver objetos de las unidades del rival anterior al baúl
            if (typeof autoDevolverObjetosAlBaul === 'function') {
                for (let i = 0; i < enemyBoard.length; i++) {
                    if (enemyBoard[i] && enemyBoard[i].objetos && enemyBoard[i].objetos.length > 0) {
                        try { autoDevolverObjetosAlBaul(enemyBoard[i], 'enemigo'); } catch (e) {}
                    }
                }
                for (let i = 0; i < enemyBanquillo.length; i++) {
                    if (enemyBanquillo[i] && enemyBanquillo[i].objetos && enemyBanquillo[i].objetos.length > 0) {
                        try { autoDevolverObjetosAlBaul(enemyBanquillo[i], 'enemigo'); } catch (e) {}
                    }
                }
            }

            // 2) Limpiar tablero, banquillo, baúl y tienda del rival anterior
            for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
            for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;
            if (typeof enemyBaulObjetos !== 'undefined') enemyBaulObjetos = [];
            if (typeof enemyObjetosEnTienda !== 'undefined') enemyObjetosEnTienda = [];
            if (typeof enemyObjetoCompradoEstaRonda !== 'undefined') enemyObjetoCompradoEstaRonda = false;

            // 3) Entrar al NUEVO rival (asignarRivalAleatorioInmediato ya
            //    restaura el equipo completo con restaurarEquipoRival,
            //    mete los objetos iniciales en enemyBaulObjetos y genera
            //    la tienda si la ronda es de objetos).
            if (typeof asignarRivalAleatorioInmediato === 'function') {
                asignarRivalAleatorioInmediato();
            }
            // 🆕 FIX: si el torneo ya terminó (sin rivales vivos), finalizar
            // en vez de seguir la ronda con un rival genérico / null.
            if (!esTutorialRonda && window.torneoRivales && window.torneoRivales.length > 0
                && typeof comprobarFinTorneo === 'function'
                && comprobarFinTorneo()) {
                window._torneoTerminado = true;
                return;
            }
            if (typeof cambiarTerrenoPorRival === 'function' && window.rivalActual) {
                cambiarTerrenoPorRival(window.rivalActual);
            }
            await esperar(TIEMPOS_FIN_RONDA.CAMBIO_RIVAL_MS);
            if (!vigente()) return;

            // 4) 🆕 El equipo ya lo restauró asignarRivalAleatorioInmediato()
            //    (llamado en el paso 3). Aquí solo renderizamos para que
            //    se vea actualizado antes de la IA.
            if (typeof renderizar === 'function') renderizar();
            await esperar(TIEMPOS_FIN_RONDA.RESET_TABLERO_MS);
            if (!vigente()) return;
        } else if (typeof spawnearMonstruoPvE === 'function') {
            // El resultado ya se cerró y la simulación ya ha terminado.
            spawnearMonstruoPvE(rondaNueva);
        }

        // 🆕 FIX: upgradeEnemyTeam hace que el rival compre Pokémon,
        //    suba de nivel, fusione y equipe objetos del baúl.
        if (!nuevaRondaEsPvE && typeof upgradeEnemyTeam === 'function') {
            await upgradeEnemyTeam();
            if (!vigente()) return;
            await esperar(TIEMPOS_FIN_RONDA.IA_MS);
            if (!vigente()) return;
        }

        // 🆕 FIX: compra de objeto GARANTIZADA en rondas de tienda de objetos.
        if (!nuevaRondaEsPvE && typeof enemyComprarObjetoGarantizado === 'function') {
            enemyComprarObjetoGarantizado();
        }

        // 🆕 FIX ECONOMÍA: En rondas PvE los rivales NO combaten entre sí
        // y NO ganan oro (igual que el jugador en la ronda 1).
                if (rondaRecienTerminadaEsPvE) {
            // 🆕 FIX v5: en ronda PvE los rivales TAMBIÉN ganan su recompensa.
            // No descansan: todos se llevan oro + objeto, igual que el jugador.

            // 1) Simular "victoria contra el monstruo" para todos los rivales vivos.
            //    NADIE pierde HP. Todos ganan oro, racha y posible subida de nivel.
            if (typeof simularCombatesPvE === 'function') {
                // 🆕 FIX: usar el rival de la ronda terminada (el monstruo),
                // no el que se acaba de asignar para la ronda siguiente.
                // En PvE el monstruo no está en torneoRivales, así que no
                // se excluye a nadie y todos los rivales cobran su premio.
                simularCombatesPvE(fase - 1, rivalRondaTerminada);
            }

            // 🏅 Resultados de la ronda PvE completos (todos ganan):
            // revelar los ✔ del ranking de golpe.
            window._rankingResultadosListos = true;

            // 2) Objeto aleatorio de recompensa (igual que antes).
            // 3) Asegurar equipo inicial si no lo tiene.
            if (window.torneoRivales && window.torneoRivales.length > 0) {
                for (let rival of window.torneoRivales) {
                    if (rival.eliminado) continue;

                                        // 🆕 FIX: en la ronda PvE 1 (arranque) NO se da objeto a nadie.
                    // Solo se da a partir de la ronda 6 (la primera PvE "real").
                    // Así los rivales no acumulan objetos gratis en la ronda 1.
                    const rondaPvEActual = fase - 1;  // la que acaba de terminar
                    const esPvEArranque = (rondaPvEActual <= 1);

                    if (!esPvEArranque && typeof OBJETOS !== 'undefined' && typeof generarObjetosTienda === 'function') {
                        const objetosPosibles = generarObjetosTienda();
                        if (objetosPosibles.length > 0) {
                            // 🆕 FIX: no dar chips de tipos ajenos a la estrategia del rival.
                            const tiposRival = (rival.estrategia && rival.estrategia.tipos) || [];
                            const objetosFiltrados = objetosPosibles.filter(nombre => {
                                const obj = OBJETOS[nombre];
                                if (!obj) return false;
                                if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombre)) {
                                    return typeof _rivalQuierePiedraEvolutiva === 'function' && _rivalQuierePiedraEvolutiva(rival, nombre);
                                }
                                if (obj.efecto && obj.efecto.tipoBonus) {
                                    return tiposRival.includes(obj.efecto.tipoBonus);
                                }
                                return true; // objetos normales: siempre válidos
                            });
                            if (objetosFiltrados.length > 0) {
                                const objetoElegido = objetosFiltrados[Math.floor(Math.random() * objetosFiltrados.length)];
                                if (!rival.objetosAcumulados) rival.objetosAcumulados = [];
                                rival.objetosAcumulados.push(objetoElegido);
                            }
                        }
                    } else if (esPvEArranque) {
                    }

                    const tieneEquipoPrev = rival._equipoGuardado && rival._equipoGuardado.tablero && rival._equipoGuardado.tablero.some(Boolean);
                    if (!tieneEquipoPrev && typeof generarEquipoPlaceholderRival === 'function') {
                        if (!rival.nivel || rival.nivel < 2) {
                            rival.nivel = 2;
                        }
                        if (typeof rival.oro !== 'number') rival.oro = 10;

                        const equipoGen = generarEquipoPlaceholderRival(rival);
                        rival._equipoGuardado = {
                            tablero: equipoGen.tablero,
                            banquillo: equipoGen.banquillo
                        };

                        if (typeof equipoGen.oroGastado === 'number' && equipoGen.oroGastado > 0) {
                            rival.oro = Math.max(0, rival.oro - equipoGen.oroGastado);
                        }
                    }
                }
            }
        }
        // (Los combates rival-vs-rival de la ronda terminada se simulan
        //  arriba, antes de asignar el rival nuevo.)

                // 🆕 FIX: NO limpiar los estados del ranking aquí.
        // Los ✔ / ✖ / -X se mantienen visibles durante varios segundos
        // después de la ronda para que el jugador los vea, incluido el
        // suyo propio. Se limpian en el timeout de 5s de abajo.
        //
        // 🆕 Mantener las parejas visibles durante toda la ronda.
        // Se desactivarán al inicio de la SIGUIENTE ronda (cuando
        // asignarRivalAleatorioInmediato() recalcule las parejas).
        // Así el ranking muestra "Tú vs Valeria / Erika vs Rojo / ..."
        // hasta que empiece la ronda 3.
        // 🏅 Red de seguridad: si algún camino no pasó por la simulación
        // (tutorial, etc.), aquí ya no hay más resultados que calcular.
        window._rankingResultadosListos = true;
        if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo();
        // Si este combate elimino al ultimo rival se guarda el snapshot, pero
        // NO se salta la espera: primero se ve la celebracion y el mensaje
        // del rival, y luego sale la pantalla de victoria total.
        if (window._torneoTerminado) {
            try { if (typeof snapshotRivalActivo === 'function') snapshotRivalActivo(); } catch (e) { }
            try { if (typeof igualarObjetosRivales === 'function') igualarObjetosRivales(); } catch (e) { }
        }

        await esperar(TIEMPOS_FIN_RONDA.TORNEO_MS);
        if (!vigente()) return;

        // 🆕 Después de unos segundos, ocultar los ✔ / ✖ / -X de los rivales
        // y también los del jugador (solo los visuales; los datos de vida
        // y el daño ya están aplicados en el HP de cada uno).
        setTimeout(() => {
            if (!vigente() || fase !== rondaNueva || combatiendo) return;
            window._ultimaVictoriaJugador = undefined;
            window._ultimoDanoRecibidoJugador = 0;
            // 🏅 Preparado para la próxima ronda: sin marcas pendientes.
            window._rankingResultadosListos = true;
            if (window.torneoRivales) {
                window.torneoRivales.forEach(r => {
                    r._estadoRonda = null;
                    r._danoRonda = null;
                });
            }
            if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo();
        }, 5000); // 5 segundos visibles

        if (!esTutorialRonda && typeof comprobarFinTorneo === 'function') {
            if (comprobarFinTorneo()) {
                window._torneoTerminado = true;
                return;
            }
        }

        // Se prepara primero el estado completo; la tienda y el reloj
        // arrancan juntos después de mostrar el título de preparación.

        // ============================================================
        // 🆕 SNAPSHOT de TODOS los rivales vivos al final de la ronda
        // ============================================================
        if (window.torneoRivales) {

            // 1) Snapshot del rival ACTIVO (SIEMPRE, PvE o PvP)
            if (window.rivalActual) {
                const rivalActivo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
                if (rivalActivo) {
                    rivalActivo.vida = Math.max(0, enemyHealth);
                    rivalActivo.oro = enemyGold;
                    rivalActivo.nivel = enemyLevel;
                    rivalActivo.racha = (enemyWinStreak || 0) - (enemyLossStreak || 0);
                    rivalActivo.eliminado = rivalActivo.vida <= 0;
                    rivalActivo._equipoGuardado = {
                        tablero: enemyBoard.map(u => u ? u.clonarParaCombate() : null),
                        banquillo: enemyBanquillo.map(u => u ? u.clonarParaCombate() : null)
                    };

                                        // 🆕 FIX v2: NO volcar enemyBaulObjetos a rival.objetosAcumulados.
                    //    El baúl enemigo se resetea al entrar al siguiente rival
                    //    (asignarRivalAleatorioInmediato → enemyBaulObjetos = []),
                    //    así que volcarlo aquí hacía que los objetos se DUPLICARAN
                    //    entre rondas (1 en el baúl + 1 en objetosAcumulados = 2).
                    //    Ahora los objetos equipados se guardan en _equipoGuardado
                    //    (con los objetos dentro de cada unidad), y los NO equipados
                    //    se pierden al cambiar de rival (que es lo correcto: el rival
                    //    se lleva su equipo, no deja objetos sueltos).

                                        const totalU = (enemyBoard.filter(Boolean).length + enemyBanquillo.filter(Boolean).length);
                    const estrellas = {};
                    for (let u of [...enemyBoard, ...enemyBanquillo]) {
                        if (!u || u.esZacian || u.esArticuno) continue;
                        estrellas[u.nivel || 1] = (estrellas[u.nivel || 1] || 0) + 1;
                    }
                    const resumenEstrellas = Object.keys(estrellas).sort().map(k => `${estrellas[k]}×${k}★`).join(' ');
                }
            }

                       // 2) 🆕 FIX TORNEO: TODOS los rivales vivos avanzan un turno
            //    (nivel, equipo completo, fusiones, objetos).
            //    El rival activo ya lo procesó upgradeEnemyTeam durante el combate.
            if (!rondaRecienTerminadaEsPvE && typeof avanzarRivalUnTurno === 'function') {
                for (const r of window.torneoRivales) {
                    if (r.eliminado) continue;
                    if (window.rivalActual && r.nombre === window.rivalActual.nombre) continue;
                    avanzarRivalUnTurno(r);
                }
            }

                                    // 3) 🆕 FORZAR FUSIONES DE TODOS LOS RIVALES VIVOS
            //    🆕 FIX: ya NO se toca el tablero/banquillo global del
            //    jugador. forzarFusionesRival(rival) trabaja sobre una
            //    copia local de rival._equipoGuardado.
            if (!rondaRecienTerminadaEsPvE) {
                if (window.torneoRivales && typeof forzarFusionesRival === 'function') {
                    for (const r of window.torneoRivales) {
                        if (r.eliminado) continue;
                        try { forzarFusionesRival(r); } catch (e) { console.error('Error forzando fusión de', r.nombre, e); }
                    }
                }
            }
        }

        // ⚖️ Igualar el número de objetos equipados de los rivales vivos con
        // el del equipo del jugador en esta ronda (rivales más justos).
        if (typeof igualarObjetosRivales === 'function') {
            try { igualarObjetosRivales(); } catch (e) { console.warn('⚠️ igualarObjetosRivales:', e); }
        }

        if (!vigente() || window._torneoTerminado || vidaJugador <= 0) return;
        if (typeof liberarEstadoCombate === 'function') liberarEstadoCombate();
        if (typeof renderizar === 'function') renderizar();
        // Con todos los resultados ya aplicados, terreno, música y aviso
        // consultan el mismo estado de participantes al entrar en preparación.
        if (!esTutorialRonda && typeof window.aplicarTerrenoActual === 'function') {
            try { window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
        }
        // El número de ronda no depende de que Audio.play() tenga éxito.
        if (typeof actualizarContadorRondaVisual === 'function') actualizarContadorRondaVisual();
        if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion();

        if (!esTutorialRonda && typeof mostrarPanelFasePreparacion === 'function') {
            try { await mostrarPanelFasePreparacion(); } catch (e) {}
        }
        if (!vigente()) return;
        await esperar(TIEMPOS_FIN_RONDA.TIENDA_DELAY_MS);
        if (!vigente()) return;
        if (typeof mostrarTiendaPostRonda === 'function') mostrarTiendaPostRonda(true);

    } finally {
        if (!vigente()) return;
        // 🆕 FIX: el contador de ronda SIEMPRE debe quedar visible al terminar la ronda
        if (typeof mostrarContadorRonda === 'function') {
            mostrarContadorRonda();
        }
        window._finRondaEnCurso = false;
        // 🕒 Ronda automática: al terminar la ronda empieza la preparación
        //    de la siguiente (29 s) y el combate arranca solo al llegar a 0.
        if (!(window._torneoTerminado || vidaJugador <= 0 || window._bannerFinPartidaEnCurso) && typeof iniciarPrepAuto === 'function') {
            try { iniciarPrepAuto(); } catch (e) { }
        }
        // 🆕 El panel de sinergias se vuelve a abrir al empezar la ronda
        //    (algunas transiciones de ronda lo cerraban y ya no volvía).
        setTimeout(function () {
            try {
                if (vigente() && fase === rondaNueva && !window._bannerFinPartidaEnCurso && !window._torneoTerminado && typeof window.mantenerPanelSinergias === 'function') window.mantenerPanelSinergias();
            } catch (e) { }
        }, 600);
    }
}

function checkSubirNivel() {
    let coste = getExpNecesaria();
    while (experiencia >= coste && coste > 0 && Number(nivelJugador) < CONFIG.NIVEL_MAXIMO) {
        experiencia -= coste;
        nivelJugador = Number(nivelJugador) + 1;
        coste = getExpNecesaria();
        playSonidoSubirNivel();
        if (typeof Logros !== 'undefined') Logros.evento('nivel', { nivel: nivelJugador });
        addConsoleMessage(`⬆️ ¡NIVEL ${nivelJugador}! 🎉`, 'level');
        if (Number(nivelJugador) === 5 || Number(nivelJugador) === 8) {
            if (typeof darDiscoDefinitivo === 'function') darDiscoDefinitivo();
        }
    }
    actualizarInfoJugador();

    // 🆕 FIX: actualizar el ranking del torneo cuando sube de nivel el jugador
    if (typeof actualizarRankingTorneo === 'function') {
        actualizarRankingTorneo();
    }
}
function adelantarNivel() {
    if (window._modoOnline && window._modoSpectador) return;
    // Se permite comprar experiencia tambien durante el combate.
    if (!combatiendo && !puedeInteractuar()) return;

    // 🧪 El botón de XP es IDÉNTICO al de una partida normal (+4 EXP por
    //    4 de oro). En creativo sólo cambia que está disponible desde el
    //    principio y que, en el nivel máximo, sigue subiendo 1 nivel para
    //    poder probar niveles altos.
    const creativo = window.modoCreativo === true;

    // 🆕 Desde la ronda 2 ya se puede comprar experiencia (la ronda 1 sigue
    //    siendo solo de arranque). En creativo está siempre disponible.
    if (!creativo && fase <= 1) { addConsoleMessage(`🔒 +4 EXP no disponible en ronda 1`, 'info'); return; }

    if (Number(nivelJugador) < CONFIG.NIVEL_MAXIMO && oro >= 4) {
        oro -= 4;
        // 🪙 Si la animación de monedas de fin de ronda seguía en curso,
        //    se reconcilia con el saldo real para no mostrar oro incorrecto.
        if (typeof window.cancelarAnimacionOro === 'function') window.cancelarAnimacionOro(oro);
        experiencia += 4;
        checkSubirNivel();
        actualizarInfoJugador();
        if (tiendaAbierta && typeof renderizarTiendaIndependiente === 'function') renderizarTiendaIndependiente(false);
        else renderizar();
        // 🎵 Sonido propio del botón COMPRAR XP (clip recortado y nivelado al volumen del clic de tienda)
        try { playUISound('comprar-xp-v3.mp3', 0.5); } catch (e) { playButtonSound(); }
        addConsoleMessage(`⬆️ +4 EXP (${experiencia}/${getExpNecesaria()})`, 'level');
    } else if (Number(nivelJugador) >= CONFIG.NIVEL_MAXIMO) {
        if (creativo) {
            // 🧪 Creativo: al llegar al máximo sigue subiendo 1 nivel.
            nivelJugador = Number(nivelJugador) + 1;
            experiencia = 0;
            try { if (typeof playSonidoSubirNivel === 'function') playSonidoSubirNivel(); } catch (e) { }
            addConsoleMessage(`⬆️ NIVEL ${nivelJugador} (creativo)`, 'level');
            actualizarInfoJugador();
            try { if (typeof actualizarExpBar === 'function') actualizarExpBar(); } catch (e) { }
            if (typeof actualizarRankingTorneo === 'function') actualizarRankingTorneo();
            try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
            return;
        }
        addConsoleMessage(`⭐ ¡Ya estás en nivel máximo!`, 'info');
    } else {
        addConsoleMessage(`💰 Oro insuficiente! Necesitas 4💰`, 'error');
    }
}

// ============================================================
// 🆕 FIX: pintar el nº de ronda cuando arranca la música de previa
// ============================================================
function actualizarContadorRondaVisual() {
    const faseStatsNumEl = document.getElementById("faseStatsNum");
    const faseStatsEl = document.getElementById("faseStats");

    if (faseStatsNumEl) {
        if (faseStatsNumEl.textContent !== String(fase)) {
            faseStatsNumEl.textContent = fase;
            faseStatsNumEl.classList.remove('ronda-pop');
            void faseStatsNumEl.offsetWidth;
            faseStatsNumEl.classList.add('ronda-pop');
            setTimeout(() => faseStatsNumEl.classList.remove('ronda-pop'), 650);
        }
    } else if (faseStatsEl) {
        faseStatsEl.innerHTML = `Ronda <span id="faseStatsNum">${fase}</span>`;
    }
    if (faseStatsEl) {
        faseStatsEl.style.display = 'inline-flex';
        faseStatsEl.style.opacity = '1';
        faseStatsEl.style.transform = 'scale(1)';
    }
}
