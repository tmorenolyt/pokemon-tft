// ============================================================
// MAIN · RIVALES
// Extraído de js/main.js (sin cambios de lógica).
// ============================================================

function asignarRivalAleatorio() {
    if (window._rivalAsignadoUnaVez === true) {
        return;
    }
    window._rivalAsignadoUnaVez = true;
    asignarRivalAleatorioInmediato();
}

function asignarRivalAleatorioInmediato() {
    if (window._modoOnline) return; // online 1v1: sin rival IA

    // 🔒 Nunca cambiar de rival mientras se está espiando: al salir del
    // espía se restauraba el equipo del rival espiado y se pisaba el del
    // rival nuevo (se veían Pokémon de otro rival al empezar la ronda).
    try {
        if (document.body.classList.contains('modo-espia') && typeof cerrarEspia === 'function') {
            cerrarEspia();
        }
    } catch (eEspiaRival) { }

    const rivalAnterior = window.rivalActual ? { ...window.rivalActual } : null;

    // 🆕 Desactivar parejas de la ronda anterior ANTES de recalcular.
    // Se volverán a preparar al final de esta función con el nuevo rival.
    if (typeof desactivarParejasRanking === 'function') {
        desactivarParejasRanking();
    }

    if (window.torneoRivales && window.torneoRivales.length > 0 && !window._rivalForzado) {
        const vivos = window.torneoRivales.filter(r => !r.eliminado);

        // 🆕 FIX: llevar un registro de rivales ya combatidos para
        // no repetir hasta haber luchado contra todos los vivos.
        if (!window._rivalesYaCombatidos) window._rivalesYaCombatidos = [];

        // Filtrar los que ya hemos combatido (y siguen vivos)
        const noCombatidos = vivos.filter(r => !window._rivalesYaCombatidos.includes(r.nombre));

        let candidatos;
        if (noCombatidos.length > 0) {
            candidatos = noCombatidos;
        } else {
            window._rivalesYaCombatidos = [];
            candidatos = vivos;
        }

        // Evitar repetir el último rival combatido (por si acaso)
        if (candidatos.length > 1 && window._ultimoRivalCombatido) {
            const sinRepetir = candidatos.filter(r => r.nombre !== window._ultimoRivalCombatido);
            if (sinRepetir.length > 0) {
                candidatos = sinRepetir;
            }
        }

        if (candidatos.length > 0) {
            const elegidoTorneo = candidatos[Math.floor(Math.random() * candidatos.length)];

            // 🆕 FIX: marcar al elegido como combatido
            if (!window._rivalesYaCombatidos.includes(elegidoTorneo.nombre)) {
                window._rivalesYaCombatidos.push(elegidoTorneo.nombre);
            }

            rivalActual = {
                nombre: elegidoTorneo.nombre,
                avatar: elegidoTorneo.avatar,
                estrategia: elegidoTorneo.estrategia,
                frases: elegidoTorneo.frases
            };
            window.rivalActual = rivalActual;
            // Rival del torneo para el tracker de la barra.
            try {
                window._nombresRondas = window._nombresRondas || {};
                const _fNomTorneo = (typeof fase === 'number' && fase > 0) ? fase : 1;
                window._nombresRondas[_fNomTorneo] = rivalActual.nombre;
            } catch (eNomTorneo) { }
            // Rival nuevo: se descarta el ultimo monstruo PvE del panel.
            window._ultimoMonstruoPve = null;

            // 🆕 FIX TORNEO: enemyLevel lo controla restaurarEquipoRival() a partir
            // del nivel guardado del rival (no lo reseteamos aquí a mano).

            if (typeof enemyGold !== 'undefined') {
                enemyGold = (typeof elegidoTorneo.oro === 'number') ? elegidoTorneo.oro : 10;
            }

            if (typeof enemyHealth !== 'undefined') {
                enemyHealth = (typeof elegidoTorneo.vida === 'number') ? elegidoTorneo.vida : 50;
            }

            // 🆕 FIX: cargar la racha del rival desde el torneo
            if (typeof enemyWinStreak !== 'undefined' && typeof enemyLossStreak !== 'undefined') {
                const rachaTorneo = (typeof elegidoTorneo.racha === 'number') ? elegidoTorneo.racha : 0;
                if (rachaTorneo > 0) {
                    enemyWinStreak = rachaTorneo;
                    enemyLossStreak = 0;
                } else if (rachaTorneo < 0) {
                    enemyWinStreak = 0;
                    enemyLossStreak = Math.abs(rachaTorneo);
                } else {
                    enemyWinStreak = 0;
                    enemyLossStreak = 0;
                }
            }

            const enemyNameEl = document.getElementById("enemyName");
            const enemyAvatarEl = document.getElementById("enemyAvatar");
            if (enemyNameEl) enemyNameEl.textContent = rivalActual.nombre;
            if (enemyAvatarEl) {
                enemyAvatarEl.innerHTML = '';
                const img = document.createElement('img');
                img.src = `assets/avatars/rivales/${rivalActual.avatar}.webp`;
                img.alt = rivalActual.nombre;
                img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
                enemyAvatarEl.appendChild(img);
            }
            if (typeof actualizarSpriteRival === 'function') actualizarSpriteRival();
                        if (typeof addConsoleMessage === 'function') {
                addConsoleMessage(`🎭 RIVAL DEL TORNEO: ${rivalActual.nombre} — ${rivalActual.estrategia.descripcion}`, 'enemy');
            }
            if (typeof enemyElegirEstrategia === 'function') enemyElegirEstrategia();

            // 🆕 FIX TORNEO: restaurar el equipo COMPLETO del rival
            //    (no solo 1 Pokémon inicial). Si es la primera vez que
            //    sale, restaurarEquipoRival genera el equipo completo a
            //    partir de su nivel.
            if (typeof restaurarEquipoRival === 'function') {
                restaurarEquipoRival(elegidoTorneo, `(entrando en ronda ${fase})`);
            } else {
                console.warn('⚠️ restaurarEquipoRival no está definida. ¿torneo.js v3 cargado?');
            }

                        // 🆕 FIX: si la ronda actual es de tienda de objetos, generar la tienda.
            //    En rondas de objetos NO se meten objetos iniciales al baúl
            //    (enemyBaulObjetos = []), solo se genera la tienda para que el
            //    rival compre 1. Así nunca se duplican objetos.
            if (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase)) {
                if (typeof generarObjetosTienda === 'function') {
                    enemyObjetosEnTienda = generarObjetosTienda().filter(nombre =>
                        typeof esPiedraEvolutiva !== 'function' || !esPiedraEvolutiva(nombre) ||
                        (typeof _enemigoQuierePiedraEvolutiva === 'function' && _enemigoQuierePiedraEvolutiva(nombre))
                    );

                    // 🆕 FIX: si el rival ya compró su objeto en avanzarRivalUnTurno
                    // (torneo.js), marcamos enemyObjetoCompradoEstaRonda = true
                    // para que NO compre un segundo objeto al entrar al combate.
                    const rivalEnTorneoCheck = window.torneoRivales
                        ? window.torneoRivales.find(r => r.nombre === elegidoTorneo.nombre)
                        : null;

                    if (rivalEnTorneoCheck && rivalEnTorneoCheck._objetoCompradoEstaRonda) {
                        enemyObjetoCompradoEstaRonda = true;
                    } else {
                        enemyObjetoCompradoEstaRonda = false;
                    }
                }
            } else {
                enemyObjetosEnTienda = [];
                enemyObjetoCompradoEstaRonda = false;
            }

            // El equipo ya se restauró arriba, antes de generar la tienda.
            // No volver a equipar ni clonar las unidades por segunda vez.

            // 🆕 Preparar parejas del ranking (solo si hay torneo real)
            if (window.torneoRivales && window.torneoRivales.length > 0) {
                if (typeof prepararParejasRanking === 'function') {
                    prepararParejasRanking();
                }
                if (typeof actualizarRankingTorneo === 'function') {
                    actualizarRankingTorneo();
                }
            }

            return;
        } else {
            // 🆕 FIX: no quedan rivales vivos en el torneo. No caer al
            // rival genérico "Rival"; marcar null para que ejecutarFinDeRonda
            // detecte el fin del torneo.
            rivalActual = null;
            window.rivalActual = null;
            return;
        }
    }

    const rivales = window.RIVALES_INFO || [];
    if (rivales.length === 0) { rivalActual = null; window.rivalActual = null; return; }

    let rivalElegido;

    if (window._rivalForzado) {
        rivalElegido = rivales.find(r => r.nombre === window._rivalForzado);
        if (rivalElegido) {
        } else {
            console.warn(`⚠️ Rival "${window._rivalForzado}" no encontrado, usando aleatorio`);
            rivalElegido = rivales[Math.floor(Math.random() * rivales.length)];
        }
    } else {
        rivalElegido = rivales[Math.floor(Math.random() * rivales.length)];
    }
    rivalActual = rivalElegido;
    window.rivalActual = rivalElegido;
    // Rival nuevo: se descarta el ultimo monstruo PvE del panel.
    window._ultimoMonstruoPve = null;
    // Nombre del rival para el tracker de la barra (solo al asignarse).
    try {
        window._nombresRondas = window._nombresRondas || {};
        const _faseNom = (typeof fase === 'number' && fase > 0) ? fase : 1;
        window._nombresRondas[_faseNom] = rivalElegido.nombre;
    } catch (eNomRival) { }


    const enemyNameEl = document.getElementById("enemyName");
    const enemyAvatarEl = document.getElementById("enemyAvatar");
    if (!window._modoOnline) { // online: el panel rival es el jugador 2, no la IA
        if (enemyNameEl) enemyNameEl.textContent = rivalElegido.nombre;
        if (enemyAvatarEl) {
            enemyAvatarEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = `assets/avatars/rivales/${rivalElegido.avatar}.webp`;
            img.alt = rivalElegido.nombre;
            img.onerror = function() { this.style.display = 'none'; enemyAvatarEl.textContent = '👤'; };
            enemyAvatarEl.appendChild(img);
        }
    }
    if (typeof actualizarSpriteRival === 'function') actualizarSpriteRival();
    if (typeof addConsoleMessage === 'function') addConsoleMessage(`🎭 RIVAL: ${rivalElegido.nombre} — ${rivalElegido.estrategia.descripcion}`, 'enemy');
    if (typeof enemyElegirEstrategia === 'function') enemyElegirEstrategia();

    // 🆕 FIX: objetos iniciales SOLO si NO es ronda de objetos
    if (typeof enemyBaulObjetos !== 'undefined' && Array.isArray(enemyBaulObjetos)) {
        enemyBaulObjetos = [];
        const esRondaObjetosActual = (!window._modoOnline && typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase));
        if (!window._modoOnline && !esRondaObjetosActual) {
            const objetosIniciales = Math.floor((fase - 1) / 3);
            const MAX_OBJETOS_INICIALES = 4;
            if (objetosIniciales > 0 && typeof generarObjetosTienda === 'function') {
                const total = Math.min(objetosIniciales, MAX_OBJETOS_INICIALES);
                for (let i = 0; i < total; i++) {
                    if (enemyBaulObjetos.length >= CONFIG.MAX_BAUL) break;
                    const objetosPosibles = generarObjetosTienda().filter(nombre =>
                        typeof esPiedraEvolutiva !== 'function' || !esPiedraEvolutiva(nombre) ||
                        (typeof _enemigoQuierePiedraEvolutiva === 'function' && _enemigoQuierePiedraEvolutiva(nombre))
                    );
                    if (objetosPosibles.length > 0) {
                        const elegido = objetosPosibles[Math.floor(Math.random() * objetosPosibles.length)];
                        enemyBaulObjetos.push(elegido);
                    }
                }
            }
        }
    }

    // 🆕 FIX: si la ronda actual es de tienda de objetos, generar la tienda.
    if (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase)) {
        if (typeof generarObjetosTienda === 'function') {
            enemyObjetosEnTienda = generarObjetosTienda().filter(nombre =>
                typeof esPiedraEvolutiva !== 'function' || !esPiedraEvolutiva(nombre) ||
                (typeof _enemigoQuierePiedraEvolutiva === 'function' && _enemigoQuierePiedraEvolutiva(nombre))
            );
            enemyObjetoCompradoEstaRonda = false;
        }
    } else {
        enemyObjetosEnTienda = [];
        enemyObjetoCompradoEstaRonda = false;
    }
}

// ============================================================
// 🆕 HELPER: genera un equipo placeholder para un rival del torneo
// ============================================================
function generarEquipoPlaceholderRival(rival) {
    const tiposRival = (rival.estrategia && rival.estrategia.tipos) ? rival.estrategia.tipos : [];
    const nivelRival = rival.nivel || 1;

    // 🆕 FIX TORNEO: apuntar al MÁXIMO del nivel, no al mínimo.
    // Un rival de nivel 8 debe entrar con 6 unidades, no con 5.
    const maxSlot = (typeof TABLA_MAX_UNIDADES !== 'undefined' && TABLA_MAX_UNIDADES[nivelRival])
        ? TABLA_MAX_UNIDADES[nivelRival]
        : 3;
    const minUnidades = maxSlot;

    const tablero = new Array(20).fill(null);

    // 1) Pokémon inicial (coste 1, del tipo del rival si se puede)
    const candidatosInicial = (typeof POKEMONS_COSTE1 !== 'undefined' ? POKEMONS_COSTE1 : []).filter(p =>
        p.base !== false && (!tiposRival.length || (p.tipos && p.tipos.some(t => tiposRival.includes(t))))
    );
    const pokeInicial = candidatosInicial.length > 0
        ? candidatosInicial[Math.floor(Math.random() * candidatosInicial.length)]
        : (typeof POKEMONS_COSTE1 !== 'undefined' ? POKEMONS_COSTE1 : [])[0];

    let colocados = 0;
    let oroGastado = 0;

    if (pokeInicial && pokeInicial.id) {
        const u = new Unidad(pokeInicial, 1, pokeInicial.id, pokeInicial.coste || 1);
        u.equipo = 'enemy';
        tablero[8] = u;  // E3 (frente)
        colocados = 1;
        // 🆕 NO se descuenta el coste del inicial: es "gratis" como el del jugador
    }

    // 2) Rellenar hasta llegar a minUnidades
    let pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p =>
        p.base !== false && p.coste <= 2 &&
        (!tiposRival.length || (p.tipos && p.tipos.some(t => tiposRival.includes(t))))
    );

    if (pool.length === 0) {
        pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => p.base !== false && p.coste <= 2);
    }
    if (pool.length === 0) {
        pool = (typeof POKEMONS !== 'undefined' ? POKEMONS : []).filter(p => p.base !== false);
    }

    // Oro simulado del rival (por defecto 10 como el jugador en ronda 1)
    let oroRival = (typeof rival.oro === 'number' && !isNaN(rival.oro)) ? rival.oro : 10;
    // 🆕 FIX TORNEO: si el rival es de nivel alto y no tiene oro, darle un mínimo
    if (nivelRival >= 5 && oroRival < 20) oroRival = 20;
    if (nivelRival >= 7 && oroRival < 40) oroRival = 40;

    for (let i = 0; i < tablero.length && colocados < minUnidades; i++) {
        if (tablero[i] !== null) continue;
        if (i === 8) continue;

        // 🆕 FIX TORNEO: umbral de oro mínimo a 1 (antes 2)
        if (oroRival < 1) break;

        const p = pool[Math.floor(Math.random() * pool.length)];
        if (!p) break;
        if (oroRival < p.coste) continue;

        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'enemy';
        tablero[i] = u;
        colocados++;
        oroGastado += (p.coste || 1);
        oroRival -= (p.coste || 1);
    }

    // 🆕 Devolver cuánto oro ha gastado para que el caller lo descuente
    return {
        tablero: tablero,
        banquillo: new Array(8).fill(null),
        oroGastado: oroGastado
    };
}

// 🆕 Función para cambiar el fondo de la arena según el rival
// ============================================================
// 🆕 FUNCIÓN CENTRALIZADA PARA APLICAR EL TERRENO
// ============================================================
// Decide el terreno según el modo:
//   - Modo Creativo → SIEMPRE terreno-creativo.webp
//   - Modo 1J/Torneo → terreno según el rival (o terreno-salvaje en PvE)
//   - Modo 2J → terreno según el rival (igual que 1J)
//
// Esta función es la ÚNICA que toca --terreno-actual.
// Cualquier otro sitio que quiera cambiar el terreno debe llamar aquí.
// ============================================================
// Una única URL por imagen en todos los dispositivos, miniaturas y combate.
// La versión del servidor tiene prioridad sobre la que guardó el build.
// Las URL absolutas evitan resolver rutas distintas al usarlas desde CSS.
function rutaTerrenoVersionada(archivo) {
    const nombre = /^terreno(?:-?[a-z0-9]+)?\.webp$/i.test(archivo || '') ? archivo : 'terreno.webp';
    const meta = document.querySelector('meta[name="arena-revision"]');
    const revision = String(meta?.content || '');
    const script = document.querySelector('script[src*="js/bundle.js?v="]');
    const build = script && String(script.src || '').match(/[?&]v=([a-f0-9]{10})/i);
    const generada = String(window.__revisionTerrenosBuild || '');
    const version = /^[a-f0-9]{16}$/i.test(revision) ? revision
        : (/^[a-f0-9]{16}$/i.test(generada) ? generada : (build ? build[1] : 'arenas-20261227'));
    const relativa = 'assets/backgrounds/' + nombre + '?v=' + version;
    try { if (document.baseURI) return new URL(relativa, document.baseURI).href; } catch (e) { }
    return relativa;
}
window.rutaTerrenoVersionada = rutaTerrenoVersionada;
function urlTerrenoActual(archivo) {
    return "url('" + rutaTerrenoVersionada(archivo) + "')";
}
window.urlTerrenoActual = urlTerrenoActual;

function aplicarTerrenoActual(rival, opciones) {
    // Al finalizar, manda el puesto real, NO el número de rivales que queden
    // vivos después de la eliminación del jugador ni el mapa del rival.
    const puestoFinal = Number(opciones && opciones.puestoFinal);
    if (Number.isInteger(puestoFinal) && puestoFinal >= 1 && puestoFinal <= 8) {
        const mapa = (typeof Logros !== 'undefined' && typeof Logros.mapaActual === 'function')
            ? Logros.mapaActual() : null;
        const archivo = puestoFinal <= 4 ? 'terreno-final.webp'
            : (mapa && mapa.archivo ? mapa.archivo : 'terreno.webp');
        document.body.style.setProperty('--terreno-actual', urlTerrenoActual(archivo));
        const arena = document.querySelector('.arena-row');
        if (arena) arena.style.backgroundImage = 'none';
        return;
    }
    // 🆕 MODO CREATIVO: terreno elegido a mano en el laboratorio.
    // Tiene prioridad sobre cualquier otro criterio (salvo la vista previa PvE).
    if (window.modoCreativo === true && window._creativoPveActivo !== true && window._terrenoForzadoCreativo) {
        document.body.style.setProperty('--terreno-actual', urlTerrenoActual(window._terrenoForzadoCreativo));
        const arena = document.querySelector('.arena-row');
        if (arena) arena.style.backgroundImage = 'none';
        return;
    }
    // 🆕 MODO CREATIVO: terreno creativo por defecto.
    // Si en el laboratorio se ha elegido un rival concreto en el selector,
    // se aplica el terreno correspondiente a ese rival (y al volver a
    // "Rival Aleatorio" se restaura el creativo).
    let rivalForzadoCreativo = false;
    if (window.modoCreativo === true && window._creativoPveActivo !== true) {
        const nombreForzado = window._rivalForzado;
        if (!nombreForzado) {
            document.body.style.setProperty('--terreno-actual', urlTerrenoActual('terreno-creativo.webp'));
            const arena = document.querySelector('.arena-row');
            if (arena) arena.style.backgroundImage = 'none';
            return;
        }
        rivalForzadoCreativo = true;
        const rivalElegido = (window.RIVALES_INFO || []).find(function (r) { return r && r.nombre === nombreForzado; });
        if (rivalElegido) rival = rivalElegido;
    }

    // 👀 MODO ESPÍA: mientras se espía a un rival se muestra SIEMPRE su
    //    terreno (aunque la ronda sea de mapa propio, esté activa la
    //    preparación o sea la fase final del torneo).
    if (rival && typeof enModoEspiaVisual === 'function' && enModoEspiaVisual()) {
        _aplicarTerrenoDeRival(rival, { ignorarPvE: true });
        return;
    }

    // 🏆 Fase final: exactamente la misma condición que usan la música
    // y el aviso de preparación: cuatro participantes EN TOTAL (incluido tú).
    // El estadio se comparte entre partida rápida y online, incluso al espectar.
    if (!rivalForzadoCreativo &&
        typeof esFaseFinalTorneo === 'function' && esFaseFinalTorneo()) {
        document.body.style.setProperty('--terreno-actual', urlTerrenoActual('terreno-final.webp'));
        const arena = document.querySelector('.arena-row');
        if (arena) arena.style.backgroundImage = 'none';
        return;
    }

    const observado = opciones?.observado || (window._modoOnline && window._modoSpectador ? window._onlineJugadorObservado : null);

    // 🕒 FASE DE PREPARACIÓN: el terreno del rival (o del monstruo PvE) no
    //    se muestra durante la cuenta atrás; se ve el fondo de casa (y en la
    //    fase final, el estadio final, que ya salió arriba). Al empezar el
    //    combate se vuelve a llamar a esta función con la fase ya terminada
    //    y se aplica el terreno que toque.
    if (typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion()) {
        if (observado) {
            _aplicarTerrenoDeRival({ mapa: observado.mapa }, { ignorarPvE: true });
            return;
        }
        const mapaElegidoPrep = (typeof Logros !== 'undefined' && typeof Logros.mapaActual === 'function') ? Logros.mapaActual() : null;
        const archivoCasaPrep = (mapaElegidoPrep && mapaElegidoPrep.archivo) ? mapaElegidoPrep.archivo : 'terreno.webp';
        document.body.style.setProperty('--terreno-actual', urlTerrenoActual(archivoCasaPrep));
        const arenaPrep = document.querySelector('.arena-row');
        if (arenaPrep) arenaPrep.style.backgroundImage = 'none';
        return;
    }

    // 👾 TERRENO PROPIO DE JEFES PvE
    // Drednaw → terreno-pantano.webp · Regidrago → terreno-regidrago.webp
    // Tiene prioridad sobre el mapa elegido: son arenas temáticas del jefe.
    if ((window.enRondaPvE === true || (rival && rival.esMonstruo)) && window.monstruoActual) {
        const cfg = window.monstruoActual;
        let archivo = cfg.terreno;
        if (!archivo && Array.isArray(cfg.unidades) && cfg.unidades[0]) {
            const clave = String(cfg.unidades[0].pokemon || '').toLowerCase();
            if (clave === 'drednaw') archivo = 'terreno-pantano.webp';
            else if (clave === 'regidrago') archivo = 'terreno-regidrago.webp';
            else if (clave === 'araquanid') archivo = 'terreno-araquanid.webp';
        }
        if (archivo) {
            document.body.style.setProperty('--terreno-actual', urlTerrenoActual(archivo));
            const arena = document.querySelector('.arena-row');
            if (arena) arena.style.backgroundImage = 'none';
            return;
        }
    }
    // FONDO DE CASA / RIVAL ALTERNADO:
    //    rondas impares -> tu fondo (o terreno.webp si no has elegido mapa),
    //    rondas pares   -> el fondo del rival segun su tipo.
    // En creativo con un rival seleccionado se salta la alternancia y se
    // muestra siempre el terreno propio de ese rival.
    if (!rivalForzadoCreativo && (observado || (typeof Logros !== 'undefined' && typeof Logros.mapaActual === 'function'))) {
        const mapaElegido = observado ? null : Logros.mapaActual();
        let rondaActual = 1;
        try {
            if (typeof ronda !== 'undefined' && Number(ronda) > 0) rondaActual = Number(ronda);
            else if (typeof fase !== 'undefined' && Number(fase) > 0) rondaActual = Number(fase);
        } catch (e) { }
        const usarMio = (rondaActual % 2 === 1);
        if (usarMio) {
            if (observado) {
                _aplicarTerrenoDeRival({ mapa: observado.mapa }, { ignorarPvE: true });
                return;
            }
            const archivoCasa = (mapaElegido && mapaElegido.archivo) ? mapaElegido.archivo : 'terreno.webp';
            document.body.style.setProperty('--terreno-actual', urlTerrenoActual(archivoCasa));
            const arena = document.querySelector('.arena-row');
            if (arena) arena.style.backgroundImage = 'none';
            return;
        }
        // Ronda par: sigue abajo con el terreno del rival.
    }

    // --- Modo normal (1J / 2J / Torneo) ---
    _aplicarTerrenoDeRival(rival);
}

// 🗺️ Aplica el terreno propio de un rival según el tipo principal de su
// estrategia ('salvaje' en PvE y terreno.webp si no tiene terreno propio).
function _aplicarTerrenoDeRival(rival, opciones) {
    let tipoPrincipal = 'default';
    if (rival && rival.estrategia && rival.estrategia.tipos && rival.estrategia.tipos.length > 0) {
        tipoPrincipal = rival.estrategia.tipos[0].toLowerCase();
    }

    tipoPrincipal = tipoPrincipal.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    if (rival && rival.mapa && rival.mapa !== 'auto') tipoPrincipal = String(rival.mapa).toLowerCase();
    if (!opciones?.ignorarPvE && (window.enRondaPvE === true || (rival && rival.esMonstruo))) {
        tipoPrincipal = 'salvaje';
    }

    const terrenosDisponibles = ['fuego', 'agua', 'planta', 'electrico', 'psiquico', 'siniestro', 'hada', 'fantasma', 'lucha', 'veneno', 'hielo', 'dragon', 'roca', 'volador', 'acero', 'eevee', 'salvaje'];

    const archivoTerreno = terrenosDisponibles.includes(tipoPrincipal)
        ? `terreno-${tipoPrincipal}.webp`
        : 'terreno.webp';
    document.body.style.setProperty('--terreno-actual', urlTerrenoActual(archivoTerreno));

    const arena = document.querySelector('.arena-row');
    if (arena) arena.style.backgroundImage = 'none';
}

// 🆕 Alias para no romper el código existente que llama a cambiarTerrenoPorRival
function cambiarTerrenoPorRival(rival) {
    aplicarTerrenoActual(rival);
}

// ============================================================
// 🗡️ SPRITE ANIMADO DEL ENTRENADOR RIVAL (a la derecha del tablero enemigo)
// ------------------------------------------------------------
// Muestra el sprite pixel-art del entrenador rival que se está
// enfrentando (carpeta de sprites 'rivales-entrenador', un archivo
// por avatar). Solo existen sprites para algunos rivales; si el rival actual no
// tiene sprite (o es PvE, 2 jugadores u online) se oculta.
// ============================================================
const RIVAL_ENTRENADOR_SPRITES = ['rojo', 'rival', 'misty', 'bruno', 'lance', 'sabrina', 'koga', 'erika', 'blaine', 'karen', 'gary', 'n', 'lectro', 'alana', 'cheren', 'lorelei', 'agatha', 'noa', 'valeria'];

function actualizarSpriteRival() {
    const cont = document.getElementById('entrenadorSpriteEnemy');
    if (!cont) return;
    const img = cont.querySelector('img');
    if (!img) return;

    let clave = null;
    const rival = window.rivalActual;
    // 🕒 FASE DE PREPARACIÓN: el sprite del entrenador rival tampoco se
    //    muestra hasta que empieza el combate.
    const ocultoEnPrep = (typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion());
    let humano = false;
    if (rival && !rival.esMonstruo && (!window.modoDosJugadores || window._modoOnline) && !ocultoEnPrep) {
        const av = String(rival.avatar || '').toLowerCase();
        humano = window._modoOnline === true && rival.tipo === 'humano';
        if (humano) clave = 'humano:' + ((typeof window.claveSpriteEntrenador === 'function' && window.claveSpriteEntrenador(av)) || AVATAR_ENTRENADOR_SPRITES[av] || 'rojo');
        else if (RIVAL_ENTRENADOR_SPRITES.includes(av)) clave = av;
    }
    cont.classList.toggle('sprite-rival-humano', humano);

    if (!clave) {
        if (cont.dataset.clave) {
            cont.dataset.clave = '';
            cont.classList.remove('visible');
            img.onload = null;
            img.onerror = null;
            img.removeAttribute('src');
        }
        return;
    }
    if (cont.dataset.clave === clave && cont.classList.contains('visible')) return;

    cont.dataset.clave = clave;
    cont.classList.remove('visible');
    img.onload = function () {
        if (cont.dataset.clave === clave) cont.classList.add('visible');
    };
    img.onerror = function () {
        if (cont.dataset.clave === clave) {
            cont.classList.remove('visible');
            cont.dataset.clave = '';
        }
    };
    img.src = humano ? ((typeof window.rutaSpriteEntrenador === "function" && window.rutaSpriteEntrenador(rival.avatar)) || `assets/avatars/entrenador-${clave.slice(7)}.webp?v=2`) : `assets/avatars/rivales-entrenador/${clave}.webp?v=1`;
}
window.actualizarSpriteRival = actualizarSpriteRival;

// ============================================================
// 🧢 SPRITE ANIMADO DEL ENTRENADOR DEL JUGADOR (a la izquierda del tablero)
// ------------------------------------------------------------
// Según el avatar elegido (window.avatarJugador) se muestra un sprite
// distinto, siempre mirando hacia la derecha:
//   · rojo     → Rojo
//   · azul     → Gary (mismo retrato que rivales/gary.webp)
//   · plata    → Rival (sprite "rival")
//   · verde    → Verde (Mei)
//   · cristal  → Cristal (Gerania)
//   · amarillo → Amarillo (Paul)
//   · oro      → Oro (Calem)
//   · rubi     → Rubí (Brendan)
// Si el avatar no tiene sprite propio se muestra Rojo (comportamiento
// anterior).
// ============================================================
const AVATAR_ENTRENADOR_SPRITES = {
    rojo: 'rojo',
    azul: 'gary',
    gary: 'gary',
    plata: 'rival',
    rival: 'rival',
    verde: 'verde',
    cristal: 'cristal',
    amarillo: 'amarillo',
    oro: 'oro',
    rubi: 'rubi'
};

function actualizarSpriteJugador() {
    const cont = document.getElementById('entrenadorSpritePlayer');
    if (!cont) return;
    const img = cont.querySelector('img');
    if (!img) return;

    let av = (window._onlineJugadorObservado && window._onlineJugadorObservado.avatar) || window.avatarJugador || '';
    if (!av) { try { av = localStorage.getItem('avatarJugador') || ''; } catch (e) { } }
    if (!av) av = 'rojo';
    const clave = (typeof window.claveSpriteEntrenador === 'function' && window.claveSpriteEntrenador(av)) || AVATAR_ENTRENADOR_SPRITES[String(av).toLowerCase()] || 'rojo';

    // El aspecto personalizado pertenece solo a J1: no modificar el catálogo compartido ni los rivales.
    const personalizado = !window._onlineJugadorObservado && window.AspectoAvatar?.rutaLocal(av);
    const src = personalizado || (typeof window.rutaSpriteEntrenador === "function" && window.rutaSpriteEntrenador(av)) || `assets/avatars/entrenador-${clave}.webp?v=2`;
    if (cont.dataset.clave === clave && (img.getAttribute?.('src') || img.src) === src) return;
    cont.dataset.clave = clave;
    img.src = src;
}
window.actualizarSpriteJugador = actualizarSpriteJugador;
