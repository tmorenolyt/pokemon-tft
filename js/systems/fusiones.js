// ============================================================
// SISTEMA DE FUSIONES - VERIFICAR Y APLICAR FUSIONES
// ============================================================
// 🎯 FASE 2: desbloqueo del movimiento secundario al subir a 2★
// 🛡️ v2: blindaje contra auto-referencias (Umbreon → Umbreon)
// 🎬 v3: animación de evolución con setTimeout(50) tras renderizar()
// 🎬 v4: animación de evolución estilo Pokémon
// 🎬 v5: animarEvolucionPokemon recibe { pokemon, nivel, spriteId,
//        nombreOriginal, spriteIdOriginal }
// 🎬 v5.1: window._animacionEvolucionActiva guarda la promesa
// 🎬 v5.2: FIX — la animación se dispara SIEMPRE (tablero o banquillo).
// 🆕 v9: ANIMACIÓN 1 VEZ POR FAMILIA + NIVEL
// ✨ v10: SHINY — si alguna de las 3 copias era shiny, la
//          evolución es shiny (+10% HP/Atk/SpAtk, glow dorado)
// ✨ v11: SHINY en animación de evolución — se pasa `esShiny` a
//          animarEvolucionPokemon para que el sprite de la
//          animación sea shiny (no el normal).
// 🆕 v12: FIX DOBLE GRITO — el grito del Pokémon nuevo ya NO se
//          reproduce aquí. Lo reproduce animarEvolucionPokemon()
//          cuando se revela la evolución. Aquí suena el grito
//          del Pokémon ORIGINAL al empezar la animación.
// 🆕 v13: FIX OBJETOS — al fusionar, se separan objetos normales
//          de Discos Definitivos. Se equipan primero los 2
//          normales y luego el disco. Antes el disco contaba
//          como objeto normal y se perdía la Cuchara Peculiar.
// ============================================================

window.hitosYaAnimados = window.hitosYaAnimados || new Set();

function _hitoKey(nombrePokemon, nivel) {
    if (!nombrePokemon || typeof getFamiliaEvolutiva !== 'function') return null;
    const familia = getFamiliaEvolutiva({ nombre: nombrePokemon });
    if (!familia) return null;
    return `${familia}_${nivel}`;
}

function _hitoYaAnimado(nombrePokemon, nivel) {
    const key = _hitoKey(nombrePokemon, nivel);
    if (!key) return false;
    return window.hitosYaAnimados.has(key);
}

function _marcarHitoAnimado(nombrePokemon, nivel) {
    const key = _hitoKey(nombrePokemon, nivel);
    if (!key) return;
    window.hitosYaAnimados.add(key);
}

// ============================================================
// VERIFICAR TODAS LAS FUSIONES
// ============================================================

function verificarTodasLasFusiones() {
    // ⚔️ Durante el combate NO se fusiona: si compras la 3ª copia mientras
    // pelean, se queda en el banco y la fusión/evolución (con su animación)
    // se resuelve al empezar la siguiente ronda.
    if (typeof combatiendo !== 'undefined' && combatiendo) return false;

    // 🌱 Las copias de 1★ de una familia que ya tienes en 3★ (p. ej. las que
    //    entrega la Semilla Revivir) se quedan en el banco para que el jugador
    //    decida si las vende o las conserva: antes se vendían solas al instante.
    let fusionRealizada = false;
    let animacionesFusion = [];
    let maxIter = 20;
    let iteracionesUsadas = 0;
    let fusionesRealizadas = 0;

    for (let iter = 0; iter < maxIter; iter++) {
        iteracionesUsadas = iter + 1;
        let fusionEnEstaIteracion = false;
        let todasLasUnidades = [];

        for (let i = 0; i < tablero.length; i++) {
            if (tablero[i] && !tablero[i].esZacian) {
                todasLasUnidades.push({
                    unidad: tablero[i],
                    ubicacion: 'tablero',
                    indice: i,
                    nombre: tablero[i].pokemon.nombre,
                    nivel: tablero[i].nivel,
                    baseId: tablero[i].baseId,
                    costeOriginal: tablero[i].costeOriginal,
                    objetos: tablero[i].objetos ? [...tablero[i].objetos] : [],
                    familia: getFamiliaEvolutiva(tablero[i].pokemon),
                    esShiny: tablero[i].esShiny === true
                });
            }
        }
        for (let i = 0; i < banquillo.length; i++) {
            if (banquillo[i] && !banquillo[i].esZacian) {
                todasLasUnidades.push({
                    unidad: banquillo[i],
                    ubicacion: 'banquillo',
                    indice: i,
                    nombre: banquillo[i].pokemon.nombre,
                    nivel: banquillo[i].nivel,
                    baseId: banquillo[i].baseId,
                    costeOriginal: banquillo[i].costeOriginal,
                    objetos: banquillo[i].objetos ? [...banquillo[i].objetos] : [],
                    familia: getFamiliaEvolutiva(banquillo[i].pokemon),
                    esShiny: banquillo[i].esShiny === true
                });
            }
        }

        let grupos = {};
        for (let item of todasLasUnidades) {
            let clave = `${item.familia}_${item.nivel}`;
            // 🦊 Línea Eevee: Eevee y sus evoluciones con piedra comparten
            // grupo de fusión a 3★ (2★): 1 evolución 2★ + 2 Eevee 2★ →
            // esa evolución 3★ (6 Eevee 1★). Sin evolución → 3× Eevee → Eevee 3★.
            if (item.nivel === 2 && typeof esDelGrupoEeveeExclusivo === 'function' && esDelGrupoEeveeExclusivo(item.nombre)) {
                clave = '__linea_eevee_2';
            }
            if (!grupos[clave]) grupos[clave] = [];
            grupos[clave].push(item);
        }

        let fusionEncontrada = false;
        for (let clave in grupos) {
            let items = null;
            if (clave === '__linea_eevee_2') {
                items = (typeof seleccionarFusionLineaEevee === 'function')
                    ? seleccionarFusionLineaEevee(grupos[clave])
                    : null;
            } else if (grupos[clave].length >= 3) {
                items = grupos[clave].slice(0, 3);
            }
            if (items && items.length === 3) {
                let primero = items[0];
                let original = primero.unidad;
                let nombreOriginal = original.pokemon.nombre;
                let nivelOriginal = original.nivel;
                let evol = original.pokemon.evolucion;
                let nuevoNivel = nivelOriginal + 1;
                let baseId = primero.baseId;
                let costeOriginal = primero.costeOriginal;
                let objetosFusion = [];

                for (let item of items) {
                    if (item.objetos && item.objetos.length > 0) {
                        for (let obj of item.objetos) {
                            if (!objetosFusion.includes(obj)) objetosFusion.push(obj);
                        }
                    }
                }

                let primerIndice = items[0].indice;
                let primerUbicacion = items[0].ubicacion;
                let movimientoActivoOriginal = original.movimientoActivo || 'principal';

                const eraShiny = items.some(item => item.esShiny === true);

                for (let item of items) {
                    if (item.ubicacion === 'tablero') {
                        tablero[item.indice] = null;
                    } else {
                        banquillo[item.indice] = null;
                    }
                }

                if (nuevoNivel > 3) {
                    for (let item of items) {
                        let nuevaUnidad = new Unidad(original.pokemon, nivelOriginal, baseId, costeOriginal);
                        if (objetosFusion.length > 0) {
                            // 🆕 FIX v13: separar objetos normales de discos
                            const normalesFusion = [];
                            const discosFusion = [];
                            for (let obj of objetosFusion) {
                                const data = OBJETOS[obj];
                                if (!data) continue;
                                if (data.efecto && data.efecto.esDiscoUlti) discosFusion.push(obj);
                                else normalesFusion.push(obj);
                            }
                            let equipadosNormales = 0;
                            for (let obj of normalesFusion) {
                                if (equipadosNormales >= 2) break;
                                if (!nuevaUnidad.objetos.includes(obj)) {
                                    if (aplicarObjeto(nuevaUnidad, obj)) equipadosNormales++;
                                }
                            }
                            for (let obj of discosFusion) {
                                if (!nuevaUnidad.objetos.includes(obj)) {
                                    aplicarObjeto(nuevaUnidad, obj);
                                }
                            }
                        }
                        if (nivelOriginal >= 2) {
                            nuevaUnidad.movSecundarioDesbloqueado = true;
                        }
                        nuevaUnidad.movimientoActivo = movimientoActivoOriginal;

                        if (eraShiny) {
                            nuevaUnidad.esShiny = true;
                            nuevaUnidad.pokemon.shiny = true;
                            nuevaUnidad.actualizarStats();
                        }

                        if (item.ubicacion === 'tablero') tablero[item.indice] = nuevaUnidad;
                        else banquillo[item.indice] = nuevaUnidad;
                    }
                    continue;
                }

                let evolucionData = null;
                if (!evolucionData && evol) {
                    evolucionData = getPokemonPorNombre(evol);
                }
                if (!evolucionData) {
                    evolucionData = getPokemonPorNombre(nombreOriginal);
                }
                if (!evolucionData) {
                    for (let item of items) {
                        let nuevaUnidad = new Unidad(original.pokemon, nivelOriginal, baseId, costeOriginal);
                        if (objetosFusion.length > 0) {
                            // 🆕 FIX v13: separar objetos normales de discos
                            const normalesFusion = [];
                            const discosFusion = [];
                            for (let obj of objetosFusion) {
                                const data = OBJETOS[obj];
                                if (!data) continue;
                                if (data.efecto && data.efecto.esDiscoUlti) discosFusion.push(obj);
                                else normalesFusion.push(obj);
                            }
                            let equipadosNormales = 0;
                            for (let obj of normalesFusion) {
                                if (equipadosNormales >= 2) break;
                                if (!nuevaUnidad.objetos.includes(obj)) {
                                    if (aplicarObjeto(nuevaUnidad, obj)) equipadosNormales++;
                                }
                            }
                            for (let obj of discosFusion) {
                                if (!nuevaUnidad.objetos.includes(obj)) {
                                    aplicarObjeto(nuevaUnidad, obj);
                                }
                            }
                        }
                        if (nivelOriginal >= 2) {
                            nuevaUnidad.movSecundarioDesbloqueado = true;
                        }
                        nuevaUnidad.movimientoActivo = movimientoActivoOriginal;

                        if (eraShiny) {
                            nuevaUnidad.esShiny = true;
                            nuevaUnidad.pokemon.shiny = true;
                            nuevaUnidad.actualizarStats();
                        }

                        if (item.ubicacion === 'tablero') tablero[item.indice] = nuevaUnidad;
                        else banquillo[item.indice] = nuevaUnidad;
                    }
                    continue;
                }

                let nuevaUnidad = new Unidad(evolucionData, nuevoNivel, baseId, costeOriginal);

                if (nuevoNivel >= 2) {
                    nuevaUnidad.movSecundarioDesbloqueado = true;
                }

                nuevaUnidad.movimientoActivo = movimientoActivoOriginal;

                if (eraShiny) {
                    nuevaUnidad.esShiny = true;
                    nuevaUnidad.pokemon.shiny = true;
                    nuevaUnidad.actualizarStats();
                    addConsoleMessage(`✨ ¡${evolucionData.nombre} ${nuevoNivel}★ es SHINY! ✨`, 'success');
                }

                if (objetosFusion.length > 0) {
                    // 🆕 FIX v13: separar objetos normales de discos
                    const normalesFusion = [];
                    const discosFusion = [];
                    for (let obj of objetosFusion) {
                        const data = OBJETOS[obj];
                        if (!data) continue;
                        if (data.efecto && data.efecto.esDiscoUlti) discosFusion.push(obj);
                        else normalesFusion.push(obj);
                    }

                    let equipadosNormales = 0;
                    for (let obj of normalesFusion) {
                        if (equipadosNormales >= 2) break;
                        if (!nuevaUnidad.objetos.includes(obj)) {
                            if (aplicarObjeto(nuevaUnidad, obj)) {
                                equipadosNormales++;
                                addConsoleMessage(`📦 Objeto ${obj} preservado en ${evolucionData.nombre}`, 'success');
                            }
                        }
                    }

                    for (let obj of discosFusion) {
                        if (!nuevaUnidad.objetos.includes(obj)) {
                            if (aplicarObjeto(nuevaUnidad, obj)) {
                                addConsoleMessage(`💿 Disco ${obj} preservado en ${evolucionData.nombre}`, 'success');
                            }
                        }
                    }
                }

                let ubicado = false;

                if (primerUbicacion === 'tablero') {
                    if (tablero[primerIndice] === null) {
                        let unidadesEnTablero = tablero.filter(u => u !== null).length;
                        let maxUnidades = maxUnidadesTablero();
                        if (unidadesEnTablero < maxUnidades) {
                            tablero[primerIndice] = nuevaUnidad;
                            ubicado = true;
                        }
                    }
                } else {
                    if (banquillo[primerIndice] === null) {
                        banquillo[primerIndice] = nuevaUnidad;
                        ubicado = true;
                    }
                }

                if (!ubicado) {
                    let libreTablero = tablero.findIndex(cell => cell === null);
                    let unidadesEnTablero = tablero.filter(u => u !== null).length;
                    let maxUnidades = maxUnidadesTablero();

                    if (libreTablero !== -1 && unidadesEnTablero < maxUnidades) {
                        tablero[libreTablero] = nuevaUnidad;
                        ubicado = true;
                        primerUbicacion = 'tablero';
                        primerIndice = libreTablero;
                    } else {
                        let libreBanquillo = banquillo.findIndex(cell => cell === null);
                        if (libreBanquillo !== -1) {
                            banquillo[libreBanquillo] = nuevaUnidad;
                            ubicado = true;
                            primerUbicacion = 'banquillo';
                            primerIndice = libreBanquillo;
                        }
                    }
                }

                if (!ubicado) {
                    let vendido = false;
                    for (let i = 0; i < banquillo.length; i++) {
                        if (banquillo[i] && banquillo[i].nivel === 1 && (!banquillo[i].objetos || banquillo[i].objetos.length === 0) && !banquillo[i].esZacian) {
                            if (banquillo[i].pokemon.nombre === nombreOriginal) continue;
                            let valor = banquillo[i].costeOriginal || banquillo[i].pokemon.coste || 1;
                            oro += valor;
                            devolverAlPool(banquillo[i].baseId, 1);
                            addConsoleMessage(`💸 Vendiste automáticamente ${banquillo[i].pokemon.nombre} para hacer espacio`, 'sell');
                            banquillo[i] = null;
                            vendido = true;
                            break;
                        }
                    }
                    if (!vendido) {
                        for (let i = 0; i < tablero.length; i++) {
                            if (tablero[i] && tablero[i].nivel === 1 && (!tablero[i].objetos || tablero[i].objetos.length === 0) && !tablero[i].esZacian) {
                                if (tablero[i].pokemon.nombre === nombreOriginal) continue;
                                let valor = tablero[i].costeOriginal || tablero[i].pokemon.coste || 1;
                                oro += valor;
                                devolverAlPool(tablero[i].baseId, 1);
                                addConsoleMessage(`💸 Vendiste automáticamente ${tablero[i].pokemon.nombre} del tablero para hacer espacio`, 'sell');
                                tablero[i] = null;
                                vendido = true;
                                break;
                            }
                        }
                    }

                    if (vendido) {
                        let libreTablero2 = tablero.findIndex(cell => cell === null);
                        let unidadesEnTablero2 = tablero.filter(u => u !== null).length;
                        let maxUnidades2 = maxUnidadesTablero();

                        if (libreTablero2 !== -1 && unidadesEnTablero2 < maxUnidades2) {
                            tablero[libreTablero2] = nuevaUnidad;
                            ubicado = true;
                            primerUbicacion = 'tablero';
                            primerIndice = libreTablero2;
                        } else {
                            let libreBanquillo2 = banquillo.findIndex(cell => cell === null);
                            if (libreBanquillo2 !== -1) {
                                banquillo[libreBanquillo2] = nuevaUnidad;
                                ubicado = true;
                                primerUbicacion = 'banquillo';
                                primerIndice = libreBanquillo2;
                            }
                        }
                    }
                }

                if (ubicado) {
                    fusionEnEstaIteracion = true;
                    fusionRealizada = true;
                    fusionesRealizadas++;
                    // Se comunica antes de cualquier animación larga.
                    if (typeof window.notificarEvolucionOnline === 'function') {
                        try { window.notificarEvolucionOnline(evolucionData, nuevoNivel, eraShiny); } catch (e) { }
                    }

                    const esAutoReferencia = (evol === nombreOriginal);
                    const esEvolucionReal = !!(evolucionData && evolucionData.nombre !== nombreOriginal &&
                        (evol && !esAutoReferencia));

                    // 📖 Al evolucionar de verdad, la nueva forma queda
                    // registrada en la Pokédex (por forma exacta).
                    if (esEvolucionReal && evolucionData && evolucionData.nombre &&
                        typeof Pokedex !== 'undefined' && typeof Pokedex.registrarCompra === 'function') {
                        try { Pokedex.registrarCompra(evolucionData.nombre, eraShiny === true); } catch (e) { }
                    }

                    const spriteIdOrig = original.pokemon.spriteId || original.pokemon.id;
                    const spriteIdNuevo = evolucionData.spriteId || evolucionData.id;

                    const especieHito = nombreOriginal;
                    const hitoYaAnimado = _hitoYaAnimado(especieHito, nuevoNivel);

                    console.log('🎬 fusiones.js → datos para animación:', {
                        ubicacion: primerUbicacion,
                        indice: primerIndice,
                        nombreOriginal: nombreOriginal,
                        spriteIdOriginal: spriteIdOrig,
                        nombreNuevo: evolucionData.nombre,
                        spriteIdNuevo: spriteIdNuevo,
                        esEvolucionReal: esEvolucionReal,
                        sonDistintos: spriteIdOrig !== spriteIdNuevo,
                        nuevoNivel: nuevoNivel,
                        hitoYaAnimado: hitoYaAnimado,
                        eraShiny: eraShiny
                    });

                    if (spriteIdOrig === spriteIdNuevo) {
                        console.warn('⚠️ fusiones.js: spriteIdOriginal === spriteIdNuevo, el flicker no se verá');
                    }

                    // 🎬 Solo se muestra la animación de 2★ la PRIMERA vez que
                    // esa familia evoluciona a 2★ en la partida. Las copias
                    // 2★ repetidas de la misma familia no repiten la carta.
                    // La evolución a 3★ sí se anima siempre.
                    const repetido2 = (nuevoNivel === 2) && _hitoYaAnimado(especieHito, 2);
                    const debeAnimar = esEvolucionReal && spriteIdOrig !== spriteIdNuevo && !repetido2;

                    if (debeAnimar) {
                        animacionesFusion.push({
                            ubicacion: primerUbicacion,
                            indice: primerIndice,
                            tipo: 'evolucion',
                            pokemon: evolucionData,
                            nivel: nuevoNivel,
                            spriteId: spriteIdNuevo,
                            nombreOriginal: nombreOriginal,
                            spriteIdOriginal: spriteIdOrig,
                            esShiny: eraShiny,
                            nivelOriginal: nivelOriginal,
                            copias: items.map(it => ({
                                ubicacion: it.ubicacion,
                                indice: it.indice,
                                nombre: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.nombre : it.nombre,
                                nivel: it.nivel,
                                spriteId: (it.unidad && it.unidad.pokemon) ? (it.unidad.pokemon.spriteId || it.unidad.pokemon.id) : null,
                                esShiny: it.esShiny === true,
                                coste: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.coste : 1,
                                tipos: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.tipos : [],
                                clase: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.clase : ''
                            })),
                            destino: { ubicacion: primerUbicacion, indice: primerIndice }
                        });
                        _marcarHitoAnimado(especieHito, nuevoNivel);
                        console.log(`🎬 fusiones.js: ANIMACIÓN (nuevoNivel=${nuevoNivel}, hitoYaAnimado=${hitoYaAnimado}, esShiny=${eraShiny})`);
                    } else if (nuevoNivel === 3) {
                        // 🎬 3★ sin evolución (Machamp, Snorlax, Urshifu...):
                        // antes no se mostraba carta y quedaba a la vista la
                        // animación anterior de 2★. Mostramos la mejora a 3★
                        // con su carta y sus 3 estrellas.
                        animacionesFusion.push({
                            ubicacion: primerUbicacion,
                            indice: primerIndice,
                            tipo: 'mejora3',
                            pokemon: evolucionData || original.pokemon,
                            nivel: 3,
                            spriteId: spriteIdNuevo,
                            nombreOriginal: nombreOriginal,
                            spriteIdOriginal: spriteIdOrig,
                            esShiny: eraShiny,
                            nivelOriginal: nivelOriginal,
                            copias: items.map(it => ({
                                ubicacion: it.ubicacion,
                                indice: it.indice,
                                nombre: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.nombre : it.nombre,
                                nivel: it.nivel,
                                spriteId: (it.unidad && it.unidad.pokemon) ? (it.unidad.pokemon.spriteId || it.unidad.pokemon.id) : null,
                                esShiny: it.esShiny === true,
                                coste: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.coste : 1,
                                tipos: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.tipos : [],
                                clase: (it.unidad && it.unidad.pokemon) ? it.unidad.pokemon.clase : ''
                            })),
                            destino: { ubicacion: primerUbicacion, indice: primerIndice }
                        });
                        _marcarHitoAnimado(nombreOriginal, 3);
                        console.log(`🎬 fusiones.js: ANIMACIÓN MEJORA 3★ (${nombreOriginal})`);
                    } else {
                        console.log(`🎬 fusiones.js: SIN animación (nuevoNivel=${nuevoNivel}, hitoYaAnimado=${hitoYaAnimado}, esEvolucionReal=${esEvolucionReal})`);

                        if (evolucionData && evolucionData.id && typeof playPokemonCry === 'function') {
                            try {
                                playPokemonCry(evolucionData.id);
                            } catch (e) {
                                console.warn('⚠️ Error reproduciendo grito fallback:', e);
                            }
                        } else if (typeof playSonidoEvolucion === 'function') {
                            playSonidoEvolucion();
                        }
                    }

                    let mensaje = '';
                    if (esEvolucionReal) {
                        mensaje = `✅ EVOLUCIÓN: 3 ${nombreOriginal} (${nivelOriginal}★) → ${evolucionData.nombre} (${nuevoNivel}★)`;
                    } else {
                        mensaje = `✅ MEJORA: 3 ${nombreOriginal} (${nivelOriginal}★) → ${nombreOriginal} (${nuevoNivel}★)`;
                    }
                    if (eraShiny) {
                        mensaje += ' ✨ SHINY';
                    }
                    addConsoleMessage(mensaje, 'fusion');
                    playFusionSound();

                    if (nuevoNivel === 3) {
                        mostrarFlash3EstrellasJugador(evolucionData.nombre || nombreOriginal);
                        // ⭐ Logro: primera unidad 3★ / 5 en una partida / coste 5
                        if (typeof Logros !== 'undefined') {
                            Logros.evento('fusion', {
                                nivel: 3,
                                coste: Number(costeOriginal) || 0,
                                nombre: evolucionData.nombre || nombreOriginal
                            });
                        }
                    }
                } else {
                    for (let item of items) {
                        let fallback = new Unidad(original.pokemon, nivelOriginal, baseId, costeOriginal);
                        if (objetosFusion.length > 0) {
                            const normalesFusion = [];
                            const discosFusion = [];
                            for (let obj of objetosFusion) {
                                const data = OBJETOS[obj];
                                if (!data) continue;
                                if (data.efecto && data.efecto.esDiscoUlti) discosFusion.push(obj);
                                else normalesFusion.push(obj);
                            }
                            let equipadosNormales = 0;
                            for (let obj of normalesFusion) {
                                if (equipadosNormales >= 2) break;
                                if (!fallback.objetos.includes(obj)) {
                                    if (aplicarObjeto(fallback, obj)) equipadosNormales++;
                                }
                            }
                            for (let obj of discosFusion) {
                                if (!fallback.objetos.includes(obj)) {
                                    aplicarObjeto(fallback, obj);
                                }
                            }
                        }
                        if (nivelOriginal >= 2) {
                            fallback.movSecundarioDesbloqueado = true;
                        }
                        fallback.movimientoActivo = movimientoActivoOriginal;

                        if (eraShiny) {
                            fallback.esShiny = true;
                            fallback.pokemon.shiny = true;
                            fallback.actualizarStats();
                        }

                        if (item.ubicacion === 'tablero') tablero[item.indice] = fallback;
                        else banquillo[item.indice] = fallback;
                    }
                    addConsoleMessage(`❌ No se pudo completar la fusión de ${evolucionData.nombre}`, 'error');
                }

                fusionEncontrada = true;
                break;
            }
        }
        if (!fusionEncontrada) break;
    }

    if (fusionRealizada) {
        // 🆕 Al evolucionar un Pokémon se cierra la tienda: las cartas que
        //    había ya no valen y el jugador debe ver la evolución.
        try {
            if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta &&
                typeof cerrarTienda === 'function') {
                cerrarTienda();
            }
        } catch (e) { }

        if (animacionesFusion.length > 0) {
            // 🎬 v2: la animación clona visualmente las 3 cartas antes de que
            //     el tablero se repinte. Se bloquea el repintado de las cartas
            //     del jugador hasta que la última animación aterrice (o se
            //     salte), momento en el que la propia animación llama a
            //     renderizar() con la casilla destino oculta.
            window._evolucionFusionBloqueaRender = true;
            window._evolucionSaltarRestantes = false;

            window._animacionEvolucionActiva = new Promise(async (resolveAnim) => {
                await new Promise(r => setTimeout(r, 50));

                try {
                    for (let i = 0; i < animacionesFusion.length; i++) {
                        const ev = animacionesFusion[i];
                        const selectorCelda = (ev.ubicacion === 'banquillo')
                            ? `#banquilloGrid .bank-cell:nth-child(${ev.indice + 1})`
                            : `#playerBoard .board-cell:nth-child(${ev.indice + 1})`;
                        const cell = document.querySelector(selectorCelda);

                        if ((ev.tipo === 'evolucion' || ev.tipo === 'mejora3') && typeof animarEvolucionPokemon === 'function') {
                            console.log('🎬 fusiones.js: LLAMANDO a animarEvolucionPokemon');
                            console.log('   → ubicacion:', ev.ubicacion);
                            console.log('   → indice:', ev.indice);
                            console.log('   → pokemon:', ev.pokemon ? ev.pokemon.nombre : 'NULL');
                            console.log('   → nivel:', ev.nivel);
                            console.log('   → spriteId:', ev.spriteId);
                            console.log('   → nombreOriginal:', ev.nombreOriginal);
                            console.log('   → spriteIdOriginal:', ev.spriteIdOriginal);
                            console.log('   → esShiny:', ev.esShiny);

                            if (ev.pokemon) {
                                try {
                                    await animarEvolucionPokemon({
                                        pokemon: ev.pokemon,
                                        nivel: ev.nivel,
                                        spriteId: ev.spriteId,
                                        nombreOriginal: ev.nombreOriginal,
                                        spriteIdOriginal: ev.spriteIdOriginal,
                                        esShiny: ev.esShiny,
                                        nivelOriginal: ev.nivelOriginal,
                                        copias: ev.copias,
                                        destino: ev.destino,
                                        esUltima: i === animacionesFusion.length - 1
                                    });
                                    console.log('✅ fusiones.js: animarEvolucionPokemon completado');
                                } catch (err) {
                                    console.error('❌ fusiones.js: error en animarEvolucionPokemon:', err);
                                }
                            }
                        } else if (cell && cell.querySelector('.unit-sprite') && typeof mostrarAnimacionSubidaEstrella === 'function') {
                            console.log('⭐ fusiones.js: LLAMANDO a mostrarAnimacionSubidaEstrella');
                            mostrarAnimacionSubidaEstrella(cell, ev.tipo);
                        }
                    }
                } finally {
                    // Limpieza defensiva: si algo falla o se salta la animación,
                    // el tablero debe quedar siempre en su estado real.
                    window._evolucionFusionBloqueaRender = false;
                    window._evolucionSaltarRestantes = false;
                    try {
                        document.querySelectorAll('.evo-merge-clon, .evo-trail, .evo-temp-final, .evo-arrival-ring').forEach(el => el.remove());
                        document.querySelectorAll('.evo-origen-oculta').forEach(c => c.classList.remove('evo-origen-oculta'));
                    } catch (e) {}
                    try { renderizar(); } catch (e) {}
                    window._animacionEvolucionActiva = null;
                    resolveAnim();
                }
            });
        } else {
            renderizar();
        }

        if (typeof actualizarCartaSinergia === 'function') {
            actualizarCartaSinergia();
        }
    }

    if (fusionRealizada) {
        console.log(`🔄 verificarTodasLasFusiones: ${iteracionesUsadas} iteraciones, ${fusionesRealizadas} fusiones realizadas`);
    }

    return fusionRealizada;
}

function mostrarFlash3EstrellasJugador(nombrePokemon) {
    // Solo aviso en consola: antes "secuestraba" el overlay de combate
    // (fondo dorado a pantalla completa y temblor del tablero) y parecia
    // que habia empezado una victoria/combate durante la tienda.
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(`\u2b50\u2b50\u2b50 \u00a1\u00a1\u00a1TIENES UN POK\u00c9MON 3\u2605!!! (${nombrePokemon})`, 'battle');
    }
}

// ============================================================
// 🆕 RESET DEL SET DE HITOS ANIMADOS
// ============================================================
function resetHitosYaAnimados() {
    window.hitosYaAnimados = new Set();
    console.log('🎬 resetHitosYaAnimados: Set limpiado');
}

window.verificarTodasLasFusiones = verificarTodasLasFusiones;
window.mostrarFlash3EstrellasJugador = mostrarFlash3EstrellasJugador;
window.resetHitosYaAnimados = resetHitosYaAnimados;
