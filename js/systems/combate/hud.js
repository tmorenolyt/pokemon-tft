// ============================================================
// COMBATE · HUD
// Extraído de js/systems/combate.js (sin cambios de lógica).
// ============================================================

function actualizarCopiaEstadisticas(unidad, statKey, valor) {
    if (!unidad) return;
    
    // 🆕 Evitar que un bug de DoT desborde el panel (se vio un caso de 37M).
    // El umbral era 5000, pero un golpe legítimo de 3★ (Snorlax, Ho-Oh...)
    // puede superarlo y se perdía en las estadísticas. 100.000 sigue
    // filtrando el bug sin ocultar hits reales.
    if (typeof valor !== 'number' || isNaN(valor) || valor < 0 || valor > 100000) {
        return;
    }

    for (let copia of equipoCompletoJugador) {
        if (copia && copia.pokemon && unidad.pokemon && copia.pokemon.id === unidad.pokemon.id && copia.baseId === unidad.baseId) {
            if (statKey === 'damageDealt') copia.damageDealt = (copia.damageDealt || 0) + valor;
            else if (statKey === 'damageTaken') copia.damageTaken = (copia.damageTaken || 0) + valor;
            else if (statKey === 'healingDone') copia.healingDone = (copia.healingDone || 0) + valor;
            else if (statKey === 'damageBlocked') copia.damageBlocked = (copia.damageBlocked || 0) + valor;
            copia.hp = unidad.hp;
            copia.muerto = unidad.muerto || false;
            return;
        }
    }
    for (let copia of equipoCompletoEnemigo) {
        if (copia && copia.pokemon && unidad.pokemon && copia.pokemon.id === unidad.pokemon.id && copia.baseId === unidad.baseId) {
            if (statKey === 'damageDealt') copia.damageDealt = (copia.damageDealt || 0) + valor;
            else if (statKey === 'damageTaken') copia.damageTaken = (copia.damageTaken || 0) + valor;
            else if (statKey === 'healingDone') copia.healingDone = (copia.healingDone || 0) + valor;
            else if (statKey === 'damageBlocked') copia.damageBlocked = (copia.damageBlocked || 0) + valor;
            copia.hp = unidad.hp;
            copia.muerto = unidad.muerto || false;
            return;
        }
    }
}

function actualizarBarraVidaPokemon(elemento, hp, maxHp, dañoRecibido = 0, unidad = null) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    try {
        if (unidad) { window.EstadosNombreCombate?.pintar(unidad,elemento); window.EscudosEsfera?.actualizar(unidad,elemento); }
        const hpBar = elemento.querySelector('.hp-fill');
        if (!hpBar) return;
        const percent = Math.max(0, Math.min(100, (hp / maxHp) * 100));
        if (unidad && unidad._reviviendo) {
            hpBar.style.transition = 'none';
            hpBar.style.width = percent + '%';
            void hpBar.offsetWidth;
            requestAnimationFrame(() => {
                if (hpBar && hpBar.style) hpBar.style.transition = '';
            });
        } else {
            hpBar.style.width = percent + '%';
        }
        hpBar.className = 'hp-fill';
        if (percent > 50) hpBar.className = 'hp-fill';
        else if (percent > 25) hpBar.className = 'hp-fill medium';
        else if (percent > 10) hpBar.className = 'hp-fill low';
        else hpBar.className = 'hp-fill critical';
        if (dañoRecibido > 0) {
            hpBar.classList.add('damage-flash');
            setTimeout(() => {
                if (hpBar && hpBar.classList) hpBar.classList.remove('damage-flash');
            }, 300);
        }
        const barraHP = elemento.querySelector('.unit-hp-bar');
        // Recalcular las divisiones si cambió la vida máxima (evoluciones,
        // objetos, sinergias, efectos...) o el tamaño configurable del segmento.
        if (barraHP && typeof renderHpSegmentsHtml === 'function') {
            const segments = barraHP.querySelector('.hp-segments');
            if (segments) {
                const psSeg = (typeof getHpSegmentoPs === 'function') ? getHpSegmentoPs() : 200;
                const sig = String(Math.max(0, Number(maxHp) || 0)) + '|' + String(psSeg);
                if (segments.dataset.segSig !== sig) {
                    segments.innerHTML = renderHpSegmentsHtml(maxHp);
                    segments.dataset.segSig = sig;
                }
            }
        }
        if (unidad) {
            if (barraHP) {
                const escudoExistente = barraHP.querySelector('.hp-shield');
                let escudoActualizado = false;
                if (unidad.escudoActual && unidad.escudoActual > 0 && maxHp > 0) {
                    const escudoPercent = Math.min(100 - percent, (unidad.escudoActual / maxHp) * 100);
                    if (escudoPercent > 0) {
                        if (escudoExistente) {
                            escudoExistente.style.left = percent + '%';
                            escudoExistente.style.width = escudoPercent + '%';
                        } else {
                            const nuevoEscudo = document.createElement('div');
                            nuevoEscudo.className = 'hp-shield';
                            nuevoEscudo.style.left = percent + '%';
                            nuevoEscudo.style.width = escudoPercent + '%';
                            const segments = barraHP.querySelector('.hp-segments');
                            if (segments) barraHP.insertBefore(nuevoEscudo, segments);
                            else barraHP.appendChild(nuevoEscudo);
                        }
                        escudoActualizado = true;
                    }
                }
                if (!escudoActualizado && escudoExistente) escudoExistente.remove();
                if (unidad.poisonStacks && unidad.poisonStacks.length > 0) elemento.classList.add('casilla-veneno');
                else elemento.classList.remove('casilla-veneno');
            }
            const sprite = elemento.querySelector('.unit-sprite');
            if (sprite) {
                if (unidad.frozen) {
                    sprite.classList.toggle('paralyzed', !!unidad._shockParalysis);
                    sprite.classList.toggle('frozen', !unidad._shockParalysis);
                } else {
                    sprite.classList.remove('frozen');
                    sprite.classList.remove('paralyzed');
                }
                // El tinte de quemadura solo se muestra en tus unidades, no en las rivales
                if ((unidad._quemado || unidad.burnDamage > 0) && unidad.equipo !== 'enemy') sprite.classList.add('burn');
                else sprite.classList.remove('burn');
            }
            if (unidad._quemado || unidad.burnDamage > 0) elemento.classList.add('casilla-quemadura');
            else elemento.classList.remove('casilla-quemadura');
        }
    } catch (e) {
        console.warn('⚠️ actualizarBarraVidaPokemon: elemento ya no existe en el DOM');
    }
}

// ☠️ Veneno Grave (Veneno nivel 5+): añade un stack de 280 daño/s
// que dura hasta el final de la ronda (veneno infinito).
function aplicarVenenoGrave(objetivo, dano) {
    if (!objetivo || objetivo.hp <= 0 || objetivo.muerto) return false;
    if (!Array.isArray(objetivo.poisonStacks)) objetivo.poisonStacks = [];
    objetivo.poisonStacks.push({ daño: dano, multiplicador: 1, tiempoRestante: Infinity });
    const pos = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(objetivo) : null;
    if (pos && pos.elemento) pos.elemento.classList.add('casilla-veneno');
    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(`☠️ ¡Veneno Grave! ${objetivo.pokemon.nombre} recibe +${dano} daño de veneno/s`, 'battle');
    }
    return true;
}

function procesarVeneno(unidad, deltaTiempo) {
    if (!unidad || unidad.hp <= 0 || unidad.muerto) return;
    if (!unidad.poisonStacks || unidad.poisonStacks.length === 0) {
        unidad._venenoTickGlobal = 0;
        return;
    }

    // ============================================================
    // 1) Tick GLOBAL compartido por todos los stacks
    // ============================================================
    unidad._venenoTickGlobal = (unidad._venenoTickGlobal || 0) + deltaTiempo;

    let dañoBaseTotal = 0;
    let stacksQueCuentan = 0;
    const multiplicadoresEnJuego = new Set();

    if (unidad._venenoTickGlobal >= 1) {
        unidad._venenoTickGlobal -= 1;

        for (let i = unidad.poisonStacks.length - 1; i >= 0; i--) {
            const stack = unidad.poisonStacks[i];
            if (!stack) {
                unidad.poisonStacks.splice(i, 1);
                continue;
            }

            if (stacksQueCuentan < MAX_STACKS_VENENO_DANO) {
                const multStack = (typeof stack.multiplicador === 'number' && !isNaN(stack.multiplicador))
                    ? stack.multiplicador
                    : 1;

                dañoBaseTotal += (stack.daño || 0) * multStack;
                stacksQueCuentan++;
                multiplicadoresEnJuego.add(multStack);
            }
        }
    }

    // ============================================================
    // 2) Avanzar tiempo restante de cada stack (independiente del tick)
    // ============================================================
    for (let i = unidad.poisonStacks.length - 1; i >= 0; i--) {
        const stack = unidad.poisonStacks[i];
        if (!stack) continue;
        stack.tiempoRestante = (stack.tiempoRestante || 0) - deltaTiempo;
        if (stack.tiempoRestante <= 0) {
            unidad.poisonStacks.splice(i, 1);
        }
    }

    if (dañoBaseTotal <= 0) return;

    // ============================================================
    // 3) Aplicar daño
    // ============================================================
    const dañoTotal = Math.floor(dañoBaseTotal);
    if (typeof dañoTotal !== 'number' || isNaN(dañoTotal) || dañoTotal <= 0) return;

    unidad.hp = Math.max(0, unidad.hp - dañoTotal);
    unidad.damageTaken += dañoTotal;

    if (typeof actualizarCopiaEstadisticas === 'function') {
        actualizarCopiaEstadisticas(unidad, 'damageTaken', dañoTotal);
    }

    const pos = obtenerPosicionUnidadActual(unidad);

    if (pos) {
        if (typeof mostrarNumeroDaño === 'function') {
            mostrarNumeroDaño(pos.x, pos.y - 20, dañoTotal, false, false, false, pos.elemento || null);
        }
        if (pos.elemento && typeof actualizarBarraVidaPokemon === 'function') {
            actualizarBarraVidaPokemon(pos.elemento, unidad.hp, unidad.maxHp, dañoTotal, unidad);
        }
    }

    if (typeof addConsoleMessage === 'function') {
        const detalleMult = multiplicadoresEnJuego.size === 1
            ? ` × ${Array.from(multiplicadoresEnJuego)[0]}x`
            : '';
        addConsoleMessage(
            `☠️ ${unidad.pokemon.nombre} recibe ${dañoTotal} daño de veneno (${stacksQueCuentan} stack(s)${detalleMult})`,
            'battle'
        );
    }

    if (unidad.hp <= 0) {
        unidad.muerto = true;
        if (pos && pos.elemento && typeof ocultarUnidadMuerta === 'function') {
            ocultarUnidadMuerta(pos.elemento);
        }
    }
}

// 🌿 ¿La unidad está dentro del área 3×3 de su Campo de Hierba?
function _unidadEnCampoHierba(unidad) {
    try {
        const centros = window._campoHierbaCentros;
        if (!unidad || !centros) return false;
        const c = centros[unidad.equipo];
        if (!c || typeof c.fila !== 'number' || typeof c.col !== 'number') return false;
        const f = unidad._filaGlobal, col = unidad._colGlobal;
        if (typeof f !== 'number' || typeof col !== 'number') return false;
        return Math.abs(f - c.fila) <= 1 && Math.abs(col - c.col) <= 1;
    } catch (e) {
        return false;
    }
}

function procesarRegeneracion(unidad, tickInterval) {
    if (!unidad || unidad.hp <= 0 || unidad.muerto) return;
    if (unidad.regenPorSegundo > 0) {
        const tieneRestosReal = unidad.objetos && unidad.objetos.some(o => {
            const obj = window.OBJETOS && window.OBJETOS[o];
            return obj && obj.efecto && obj.efecto.regenPorSegundo;
        });
        if (!tieneRestosReal) {
            unidad.regenPorSegundo = 0;
            unidad.regenTimer = 0;
        }
    }
    if (unidad.regenPerSecond > 0) {
        unidad._regenAccumulator = (unidad._regenAccumulator || 0) + tickInterval;
        if (unidad._regenAccumulator >= 1) {
            unidad._regenAccumulator -= 1;
            let curacion = Math.floor(unidad.maxHp * unidad.regenPerSecond);
            let curado = unidad.curar(curacion);
            if (curado > 0) {
                let pos = obtenerPosicionUnidadActual(unidad);
                if (pos && curado >= unidad.maxHp * COMBAT_CONFIG.UMBRAL_CURACION_VISIBLE) {
                    if (typeof mostrarNumeroCuracion === 'function') mostrarNumeroCuracion(pos.x, pos.y, curado);
                }
                unidad.healingDone += curado;
                if (typeof actualizarCopiaEstadisticas === 'function') actualizarCopiaEstadisticas(unidad, 'healingDone', curado);
                if (pos && pos.elemento) actualizarBarraVidaPokemon(pos.elemento, unidad.hp, unidad.maxHp, 0, unidad);
            }
        }
    }
    if (unidad.regenPorSegundo > 0) {
        unidad.regenTimer = (unidad.regenTimer || 0) + tickInterval;
        if (unidad.regenTimer >= unidad.regenIntervalo) {
            unidad.regenTimer = 0;
            let curacion = Math.floor(unidad.maxHp * unidad.regenPorSegundo);
            let curado = unidad.curar(curacion);
            if (curado > 0) {
                let pos = obtenerPosicionUnidadActual(unidad);
                if (pos && curado >= unidad.maxHp * COMBAT_CONFIG.UMBRAL_CURACION_VISIBLE) {
                    if (typeof mostrarNumeroCuracion === 'function') mostrarNumeroCuracion(pos.x, pos.y, curado);
                }
                unidad.healingDone += curado;
                if (typeof actualizarCopiaEstadisticas === 'function') actualizarCopiaEstadisticas(unidad, 'healingDone', curado);
                if (pos && pos.elemento) actualizarBarraVidaPokemon(pos.elemento, unidad.hp, unidad.maxHp, 0, unidad);
            }
        }
    }
    // 🌿 Planta nivel 6: Campo de Hierba (4% HP máx/s solo para los
    // aliados que estén dentro del área de 3×3).
    if (unidad.grassyFieldHeal > 0 && _unidadEnCampoHierba(unidad)) {
        unidad._grassyAccumulator = (unidad._grassyAccumulator || 0) + tickInterval;
        if (unidad._grassyAccumulator >= 1) {
            unidad._grassyAccumulator -= 1;
            let curacion = Math.floor(unidad.maxHp * unidad.grassyFieldHeal);
            let curado = unidad.curar(curacion);
            if (curado > 0) {
                window.VFXSinergias?.curacion(unidad);
                let pos = obtenerPosicionUnidadActual(unidad);
                if (pos && curado >= unidad.maxHp * COMBAT_CONFIG.UMBRAL_CURACION_VISIBLE) {
                    if (typeof mostrarNumeroCuracion === 'function') mostrarNumeroCuracion(pos.x, pos.y, curado);
                }
                unidad.healingDone += curado;
                if (typeof actualizarCopiaEstadisticas === 'function') actualizarCopiaEstadisticas(unidad, 'healingDone', curado);
                if (pos && pos.elemento) actualizarBarraVidaPokemon(pos.elemento, unidad.hp, unidad.maxHp, 0, unidad);
            }
        }
    }
}

function actualizarStatsEnVivo(jugadores, rivales) {
    if (!window.statsCombateEnVivo) window.statsCombateEnVivo = { activo: true, jugadores: [], rivales: [] };
    if (!window.statsCombateEnVivo.activo) return;
    let statsJugadores = [], zacianVisto = false;
    for (let j of jugadores) {
        if (!j || !j.pokemon) continue;
        if (j.esZacian) { if (zacianVisto) continue; zacianVisto = true; }
        let tipoAtaque = 'fisico';
        if (j.ataqueEspecial > j.ataque * 1.2) tipoAtaque = 'especial';
        statsJugadores.push({
            nombre: j.pokemon.nombre, spriteId: j.pokemon.spriteId || j.pokemon.id,
            esShiny: (j.esShiny === true || j.pokemon.shiny === true),
            nivel: j.nivel || 1, damageDealt: j.damageDealt || 0, damageTaken: j.damageTaken || 0,
            healingDone: j.healingDone || 0, damageBlocked: j.damageBlocked || 0,
            maxHitDealt: j.maxHitDealt || 0, maxHitTaken: j.maxHitTaken || 0,
            hp: j.hp || 0, maxHp: j.maxHp || 0, muerto: j.muerto || false, equipo: 'jugador',
            tipoAtaque, esFrontline: esPokemonFrontline(j), esZacian: j.esZacian || false, esMelee: esPokemonMelee(j)
        });
    }
    let statsRivales = [], zacianEnemigoVisto = false;
    for (let r of rivales) {
        if (!r || !r.pokemon) continue;
        if (r.esZacian) { if (zacianEnemigoVisto) continue; zacianEnemigoVisto = true; }
        let tipoAtaque = 'fisico';
        if (r.ataqueEspecial > r.ataque * 1.2) tipoAtaque = 'especial';
        statsRivales.push({
            nombre: r.pokemon.nombre, spriteId: r.pokemon.spriteId || r.pokemon.id,
            esShiny: (r.esShiny === true || r.pokemon.shiny === true),
            nivel: r.nivel || 1, damageDealt: r.damageDealt || 0, damageTaken: r.damageTaken || 0,
            healingDone: r.healingDone || 0, damageBlocked: r.damageBlocked || 0,
            maxHitDealt: r.maxHitDealt || 0, maxHitTaken: r.maxHitTaken || 0,
            hp: r.hp || 0, maxHp: r.maxHp || 0, muerto: r.muerto || false, equipo: 'enemigo',
            tipoAtaque, esFrontline: esPokemonFrontline(r), esZacian: r.esZacian || false, esMelee: esPokemonMelee(r)
        });
    }
    window.statsCombateEnVivo.jugadores = statsJugadores;
    window.statsCombateEnVivo.rivales = statsRivales;
}

function registrarEstadisticasCombate(jugadores, rivales, victoria, duracion) {
    debugLogCombate("📊 REGISTRANDO ESTADÍSTICAS DEL COMBATE");
    let statsJugadores = [], zacianEncontrado = false;
    for (let j of jugadores) {
        if (j && j.pokemon) {
            if (j.esZacian) { if (zacianEncontrado) continue; zacianEncontrado = true; }
            let tipoAtaque = 'fisico';
            if (j.ataqueEspecial > j.ataque * 1.2) tipoAtaque = 'especial';
            let copiaActualizada = null;
            for (let c of equipoCompletoJugador) {
                if (c && c.pokemon && c.pokemon.id === j.pokemon.id && c.baseId === j.baseId) { copiaActualizada = c; break; }
            }
            statsJugadores.push({
                nombre: j.pokemon.nombre, spriteId: j.pokemon.spriteId || j.pokemon.id,
                esShiny: (j.esShiny === true || j.pokemon.shiny === true),
                nivel: j.nivel || 1,
                damageDealt: copiaActualizada ? copiaActualizada.damageDealt || 0 : j.damageDealt || 0,
                damageTaken: copiaActualizada ? copiaActualizada.damageTaken || 0 : j.damageTaken || 0,
                healingDone: copiaActualizada ? copiaActualizada.healingDone || 0 : j.healingDone || 0,
                damageBlocked: copiaActualizada ? copiaActualizada.damageBlocked || 0 : j.damageBlocked || 0,
                maxHitDealt: j.maxHitDealt || 0, maxHitTaken: j.maxHitTaken || 0,
                hp: j.hp || 0, maxHp: j.maxHp || 0, muerto: j.muerto || false, equipo: 'jugador',
                tipoAtaque, esFrontline: esPokemonFrontline(j), esZacian: j.esZacian || false, esMelee: esPokemonMelee(j)
            });
        }
    }
    let statsRivales = [], zacianEnemigoEncontrado = false;
    for (let r of rivales) {
        if (r && r.pokemon) {
            if (r.esZacian) { if (zacianEnemigoEncontrado) continue; zacianEnemigoEncontrado = true; }
            let tipoAtaque = 'fisico';
            if (r.ataqueEspecial > r.ataque * 1.2) tipoAtaque = 'especial';
            let copiaActualizada = null;
            for (let c of equipoCompletoEnemigo) {
                if (c && c.pokemon && c.pokemon.id === r.pokemon.id && c.baseId === r.baseId) { copiaActualizada = c; break; }
            }
            statsRivales.push({
                nombre: r.pokemon.nombre, spriteId: r.pokemon.spriteId || r.pokemon.id,
                esShiny: (r.esShiny === true || r.pokemon.shiny === true),
                nivel: r.nivel || 1,
                damageDealt: copiaActualizada ? copiaActualizada.damageDealt || 0 : r.damageDealt || 0,
                damageTaken: copiaActualizada ? copiaActualizada.damageTaken || 0 : r.damageTaken || 0,
                healingDone: copiaActualizada ? copiaActualizada.healingDone || 0 : r.healingDone || 0,
                damageBlocked: copiaActualizada ? copiaActualizada.damageBlocked || 0 : r.damageBlocked || 0,
                maxHitDealt: r.maxHitDealt || 0, maxHitTaken: r.maxHitTaken || 0,
                hp: r.hp || 0, maxHp: r.maxHp || 0, muerto: r.muerto || false, equipo: 'enemigo',
                tipoAtaque, esFrontline: esPokemonFrontline(r), esZacian: r.esZacian || false, esMelee: esPokemonMelee(r)
            });
        }
    }
    let totalDañoJugador = statsJugadores.reduce((sum, s) => sum + (s.damageDealt || 0), 0);
    let totalDañoRecibido = statsJugadores.reduce((sum, s) => sum + (s.damageTaken || 0), 0);
    let totalCuracion = statsJugadores.reduce((sum, s) => sum + (s.healingDone || 0), 0);
    window.postCombateData = {
        victoria, duracion, statsJugadores, statsRivales,
        totalDañoJugador: Math.round(totalDañoJugador),
        totalDañoRecibido: Math.round(totalDañoRecibido),
        totalCuracion: Math.round(totalCuracion)
    };
    postCombateData = window.postCombateData;
    const btnPost = document.getElementById('btnPostCombate');
    if (btnPost) {
        btnPost.style.display = 'flex';
        btnPost.style.visibility = 'visible';
        btnPost.style.opacity = '1';
        btnPost.disabled = false;
    }
    estadisticasGlobales.totalDaño += totalDañoJugador;
    estadisticasGlobales.totalRecibido += totalDañoRecibido;
    estadisticasGlobales.totalCuracion += totalCuracion;
    if (victoria) estadisticasGlobales.victorias++;
    estadisticasGlobales.rondas++;
    let mejorJugador = null, mejorPuntuacion = -1;
    for (let s of statsJugadores) {
        let puntuacion = (s.damageDealt || 0) + (s.healingDone || 0) * 0.5 + (s.damageBlocked || 0) * 0.3;
        if (puntuacion > mejorPuntuacion) { mejorPuntuacion = puntuacion; mejorJugador = s; }
    }
    if (mejorJugador) {
        estadisticasGlobales.mvp = mejorJugador.nombre;
        if ((mejorJugador.damageDealt || 0) > estadisticasGlobales.topDaño) estadisticasGlobales.topDaño = mejorJugador.damageDealt || 0;
        if ((mejorJugador.damageTaken || 0) > estadisticasGlobales.topRecibido) estadisticasGlobales.topRecibido = mejorJugador.damageTaken || 0;
    }
    if (!estadisticasGlobales.mejoresPokemon) estadisticasGlobales.mejoresPokemon = [];
    const todosStats = [...statsJugadores, ...statsRivales];
    for (let s of todosStats) {
        if (!s || !s.nombre) continue;
        let existente = null;
        for (let m of estadisticasGlobales.mejoresPokemon) {
            if (m.nombre === s.nombre && m.equipo === s.equipo) { existente = m; break; }
        }
        if (existente) {
            existente.damageDealt += s.damageDealt || 0;
            existente.damageTaken += s.damageTaken || 0;
            existente.damageBlocked += s.damageBlocked || 0;
            existente.healingDone += s.healingDone || 0;
            if ((s.nivel || 1) > (existente.nivel || 1)) existente.nivel = s.nivel || 1;
        } else {
            estadisticasGlobales.mejoresPokemon.push({
                nombre: s.nombre, spriteId: s.spriteId, esShiny: s.esShiny === true, equipo: s.equipo,
                nivel: s.nivel || 1, damageDealt: s.damageDealt || 0, damageTaken: s.damageTaken || 0,
                damageBlocked: s.damageBlocked || 0, healingDone: s.healingDone || 0, tipoAtaque: s.tipoAtaque || 'fisico'
            });
        }
    }
    return postCombateData;
}

function crearConfeti() {
    const colores = ['#fbbf24', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899', '#f97316', '#06b6d4'];
    const overlay = document.getElementById('combatOverlay');
    if (!overlay) return;
    overlay.querySelectorAll('.confeti-particle').forEach(el => el.remove());
    for (let i = 0; i < 60; i++) {
        const confeti = document.createElement('div');
        confeti.className = 'confeti-particle';
        const size = Math.random() * 8 + 4;
        const esCirculo = Math.random() > 0.5;
        const x = Math.random() * 100;
        const delay = Math.random() * 0.8;
        const duracion = Math.random() * 2 + 2;
        const color = colores[Math.floor(Math.random() * colores.length)];
        confeti.style.cssText = `
            position: absolute; width: ${size}px; height: ${esCirculo ? size : size * 0.4}px;
            background: ${color}; border-radius: ${esCirculo ? '50%' : '2px'}; top: -10px; left: ${x}%;
            opacity: 0; pointer-events: none; z-index: 10000;
            animation: confetiFall ${duracion}s ease-in forwards; animation-delay: ${delay}s;
            transform: rotate(${Math.random() * 360}deg); box-shadow: 0 0 6px rgba(255,255,255,0.1);
        `;
        overlay.appendChild(confeti);
        setTimeout(() => { if (confeti.parentNode) confeti.remove(); }, (duracion + delay) * 1000 + 100);
    }
}

function crearSparklesVictoria() {
    const colores = ['#fbbf24', '#fff7d6', '#ffd700', '#fde68a', '#ffffff'];
    const cx = window.innerWidth / 2, cy = 130;
    for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        const dist = 55 + Math.random() * 95;
        const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist;
        const size = 4 + Math.random() * 7;
        const color = colores[Math.floor(Math.random() * colores.length)];
        const sparkle = document.createElement('div');
        sparkle.style.cssText = `
            position: fixed; left: ${cx}px; top: ${cy}px; width: ${size}px; height: ${size}px;
            margin-left: ${-size / 2}px; margin-top: ${-size / 2}px; background: ${color};
            border-radius: 50%; --dx: ${dx}px; --dy: ${dy}px; box-shadow: 0 0 8px ${color};
            pointer-events: none; z-index: 6000; animation: sparkleBurst 0.9s ease-out forwards;
        `;
        document.body.appendChild(sparkle);
        setTimeout(() => { if (sparkle.parentNode) sparkle.remove(); }, 900);
    }
}

function animarSaltoGanadoresDerrota() {
    try {
        const celdas = document.querySelectorAll(
            '#playerBoard .board-cell.has-unit.team-enemy:not(.muerto), ' +
            '#enemigoBoard .board-cell.has-unit.team-enemy:not(.muerto)'
        );
        celdas.forEach((cell, i) => {
            cell.classList.add('salto-victoria');
            cell.style.animationDelay = (i * 0.12) + 's';
        });
    } catch (e) {
        console.error('❌ animarSaltoGanadoresDerrota:', e);
    }
}

function animarSaltoGanadoresJugador() {
    try {
        const celdas = document.querySelectorAll(
            '#playerBoard .board-cell.has-unit.team-player:not(.muerto), ' +
            '#enemigoBoard .board-cell.has-unit.team-player:not(.muerto)'
        );
        celdas.forEach((cell, i) => {
            cell.classList.add('salto-victoria');
            cell.style.animationDelay = (i * 0.12) + 's';
        });
    } catch (e) {
        console.error('❌ animarSaltoGanadoresJugador:', e);
    }
}

// ============================================================
// 🎬 TÍTULO DE FASE + PANELES DE ENFRENTAMIENTO
// ------------------------------------------------------------
// Los títulos (preparación, combate, victoria/derrota, ronda final...)
// los pinta el componente cinematográfico js/ui/titulosFase.js.
// Los paneles de enfrentamiento (#matchup-overlay) los pinta
// js/ui/panelesEnfrentamiento.js dentro de #combatOverlay y se
// colocan justo debajo del título, centrados sobre el tablero.
// ============================================================
// Separación vertical entre el título y los paneles: un poco menor que antes
// (20 px de referencia a 1920) y proporcional a la anchura de la pantalla.
function _hudGapPaneles() {
    const vw = window.innerWidth || 1920;
    return Math.max(12, Math.min(16, Math.round(16 * vw / 1920)));
}

function _hudPanelesBajoTitulo(ov) {
    if (!ov || !ov.style) return;
    let rect = null;
    try {
        rect = (window.TitulosFase && typeof window.TitulosFase.rectActual === 'function')
            ? window.TitulosFase.rectActual()
            : null;
    } catch (e) { }
    let bottom = 0;
    if (rect && rect.bottom > 0) bottom = rect.bottom;
    if (!bottom) {
        // Fallback: un poco por encima del centro de la pantalla.
        const vh = window.innerHeight || 900;
        bottom = vh * 0.42 + 90;
    }
    // Centrar los paneles respecto al TABLERO (no respecto a los paneles laterales).
    const vw = window.innerWidth || 1920;
    let padL = 0, padR = 0;
    if (rect && rect.cx > 0) {
        const delta = Math.round(rect.cx * 2 - vw);
        if (delta > 0) padL = delta; else padR = -delta;
    }
    // Sin transición para que los paneles no se deslicen desde su posición anterior.
    ov.style.transition = 'none';
    ov.style.alignItems = 'flex-start';
    ov.style.justifyContent = 'center';
    ov.style.paddingTop = Math.max(0, Math.round(bottom + _hudGapPaneles())) + 'px';
    ov.style.paddingBottom = '0px';
    ov.style.paddingLeft = padL > 0 ? padL + 'px' : '';
    ov.style.paddingRight = padR > 0 ? padR + 'px' : '';
    const raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : function (fn) { setTimeout(fn, 0); };
    raf(function () {
        try { ov.style.transition = ''; } catch (e) { }
    });
}

function _hudQuitarOffsetFicha(ov) {
    if (!ov || !ov.style) return;
    ov.style.transition = 'none';
    ov.style.alignItems = '';
    ov.style.justifyContent = '';
    ov.style.paddingTop = '';
    ov.style.paddingBottom = '';
    ov.style.paddingLeft = '';
    ov.style.paddingRight = '';
    const raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : function (fn) { setTimeout(fn, 0); };
    raf(function () {
        try { ov.style.transition = ''; } catch (e) { }
    });
}

// Datos reales de jugador y rival para los paneles de enfrentamiento.
function _hudNombreJugador() {
    if (window._onlineJugadorObservado) return window._onlineJugadorObservado.nombre || 'Entrenador';
    return (window.nombreJugador && String(window.nombreJugador).trim())
        ? String(window.nombreJugador)
        : 'Entrenador';
}

function _hudAvatarJugadorUrl() {
    let idJug = (window._onlineJugadorObservado && window._onlineJugadorObservado.avatar) || window.avatarJugador;
    if (idJug && typeof idJug === 'object') idJug = idJug.id;
    idJug = idJug || 'rojo';
    let archJug = idJug + '.webp';
    try {
        if (typeof AVATARES_JUGADOR !== 'undefined') {
            const av = AVATARES_JUGADOR.find(function (a) { return a.id === idJug; });
            if (av && av.archivo) archJug = av.archivo;
        }
    } catch (e) { }
    return 'assets/avatars/jugador/' + archJug;
}

function _hudAvatarRivalUrl(rival) {
    const a = (rival && rival.avatar) ? rival.avatar : 'rojo';
    return 'assets/avatars/' + (window._modoOnline && rival && rival.tipo === 'humano' ? 'jugador/' : 'rivales/') + a + '.webp';
}

// El motor local mantiene enemyHealth como valor ficticio en online.
function _hudVidaRivalVisual() {
    const rv = window._onlineRivalObservado || window._rivalOnlineActual;
    if (window._modoOnline && rv && Number.isFinite(rv.hp)) return rv.hp;
    return typeof enemyHealth !== 'undefined' ? enemyHealth : 0;
}

function _hudDatosLado(nombre, avatar, nivel, vidaAnterior, vidaNueva, vidaMax) {
    return {
        nombre: nombre,
        avatar: avatar,
        nivel: nivel,
        vidaAnterior: vidaAnterior,
        vidaNueva: vidaNueva,
        vidaMax: vidaMax
    };
}

// Restaura el tablero (cartas visibles) y cierra el diálogo del entrenador.
// Solo visual: no toca el estado, las posiciones ni la vida de las unidades.
function _hudRestaurarTableroResultado(conservarCelebracion = false) {
    // 🎉 Un cartel de fase / resultado nuevo nunca debe convivir con una
    //    celebración de fin de combate pendiente.
    try { if (!conservarCelebracion && window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('nuevo cartel de resultado/fase'); } catch (e) { }
    try { document.body.classList.remove('is-showing-result'); } catch (e) { }
    _hudIntroCombatTerminar();
    try { if (typeof window.cerrarComicBubble === 'function') window.cerrarComicBubble(true); } catch (e) { }
}

// ============================================================
// 🎬 PRESENTACIÓN DE INICIO DE COMBATE (solo visual)
// ------------------------------------------------------------
// Al aparecer el cartel COMBATE (PvP con paneles y PvE solo título):
//   · Desde la ronda 2, las cartas se ocultan con una clase en <body>
//     (`is-showing-combat-intro`), igual que en el resultado.
//   · El título y los paneles entran escalonados (lo ritma el CSS de
//     ui-inicio-combate.css).
//   · A los 1650 ms se quita la ocultación y las cartas reales de
//     #playerBoard / #enemigoBoard entran con un pequeño deslizamiento
//     desde su lado (300 ms + retardo progresivo, máx. 300 ms).
// No toca el estado, la vida, las posiciones ni las hitboxes de las
// unidades; no alarga ni acorta la transición existente (la duración
// la manda el título cinematográfico COMBATE: 2,8 s; 1,6 s con
// movimiento reducido).
// ============================================================
const _INTRO_COMBATE_REVELAR_MS = 1650;
const _INTRO_COMBATE_DURACION_MS = 300;
const _INTRO_COMBATE_PASO_MS = 60;
const _INTRO_COMBATE_RETRASO_MAX_MS = 300;
let _introCombatActivo = null;

function _hudIntroCombateReducido() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

function _hudIntroCombateQuitarRevelado() {
    try {
        const celdas = document.querySelectorAll('#playerBoard .board-cell.pokemon-reveal-own, #enemigoBoard .board-cell.pokemon-reveal-rival');
        for (let i = 0; i < celdas.length; i++) {
            const cell = celdas[i];
            cell.classList.remove('pokemon-reveal-own', 'pokemon-reveal-rival');
            cell.style.removeProperty('--reveal-delay');
            cell.style.removeProperty('--reveal-duration');
        }
    } catch (e) { }
}

// Quita la ocultación y anima la aparición progresiva de ambos equipos.
function _hudIntroCombateRevelar() {
    try { document.body.classList.remove('is-showing-combat-intro'); } catch (e) { }
    if (_hudIntroCombateReducido()) { _hudIntroCombateQuitarRevelado(); return; }
    const ctrl = _introCombatActivo;
    // Se usa la propiedad real de cada carta (team-player / team-enemy),
    // nunca la posición ni el color de la barra.
    const lados = [
        { sel: '#playerBoard .board-cell.has-unit.team-player', clase: 'pokemon-reveal-own' },
        { sel: '#enemigoBoard .board-cell.has-unit.team-enemy', clase: 'pokemon-reveal-rival' }
    ];
    for (let l = 0; l < lados.length; l++) {
        const lado = lados[l];
        let celdas = [];
        try { celdas = Array.prototype.slice.call(document.querySelectorAll(lado.sel)); } catch (e) { }
        for (let i = 0; i < celdas.length; i++) {
            const cell = celdas[i];
            const retraso = Math.min(i * _INTRO_COMBATE_PASO_MS, _INTRO_COMBATE_RETRASO_MAX_MS);
            cell.style.setProperty('--reveal-delay', retraso + 'ms');
            cell.style.setProperty('--reveal-duration', _INTRO_COMBATE_DURACION_MS + 'ms');
            cell.classList.add(lado.clase);
            const limpiar = function () {
                cell.classList.remove(lado.clase);
                cell.style.removeProperty('--reveal-delay');
                cell.style.removeProperty('--reveal-duration');
            };
            const alTerminar = function (ev) {
                if (ev.target !== cell) return;
                cell.removeEventListener('animationend', alTerminar);
                limpiar();
            };
            cell.addEventListener('animationend', alTerminar);
            // Red de seguridad por si la animación no llega a disparar
            // animationend (la celda se sustituye por un renderizar()).
            if (ctrl) ctrl.timers.push(setTimeout(limpiar, retraso + _INTRO_COMBATE_DURACION_MS + 150));
        }
    }
}

function _hudIntroCombatIniciar(dueno, rondaCartel) {
    _hudIntroCombatTerminar();
    const ctrl = { dueno: dueno, timers: [], terminado: false };
    _introCombatActivo = ctrl;
    // Ronda 1: conservar el cartel y su duración, sin ocultar las cartas
    // de ninguno de los dos equipos ni programar su animación de entrada.
    // Durante el anticipo todavía se puede jugar la preparación. El
    // cartel no debe ocultar las unidades ni impedir moverlas al final.
    if (Number(rondaCartel) === 1 || document.body.classList.contains('anticipo-combate')) return ctrl;
    try { document.body.classList.add('is-showing-combat-intro'); } catch (e) { }
    // Con movimiento reducido no hay animación: las cartas se quedan
    // ocultas hasta que termina el cartel y se restauran al cerrarlo.
    if (!_hudIntroCombateReducido()) {
        ctrl.timers.push(setTimeout(function () {
            if (ctrl.terminado || _introCombatActivo !== ctrl) return;
            _hudIntroCombateRevelar();
        }, _INTRO_COMBATE_REVELAR_MS));
    }
    return ctrl;
}

// ¿Hay una presentación de inicio de combate en curso?
function _hudIntroCombatActiva() {
    return !!_introCombatActivo && !_introCombatActivo.terminado;
}

// Cancela la presentación (cambio de fase, otro cartel, combate inmediato
// o desmontaje de la interfaz) y deja todas las cartas visibles al instante.
// `dueno` opcional: solo actúa si la presentación activa es la de ese dueño.
function _hudIntroCombatTerminar(dueno) {
    const ctrl = _introCombatActivo;
    if (dueno !== undefined && ctrl && ctrl.dueno !== dueno) return;
    _introCombatActivo = null;
    if (ctrl) {
        ctrl.terminado = true;
        for (let i = 0; i < ctrl.timers.length; i++) { try { clearTimeout(ctrl.timers[i]); } catch (e) { } }
        ctrl.timers.length = 0;
    }
    try { document.body.classList.remove('is-showing-combat-intro'); } catch (e) { }
    _hudIntroCombateQuitarRevelado();
}

// Cancelación explícita de un resultado al salir de la partida. Resuelve
// la espera del combate viejo sin iniciar otra ronda ni entregar monedas.
function cancelarResultadoCombate() {
    const ov = document.getElementById("combatOverlay");
    if (!ov || !ov._resultadoCerrar) return;
    const cerrar = ov._resultadoCerrar;
    ov._resultadoGen = (ov._resultadoGen || 0) + 1;
    clearTimeout(ov._timeout);
    clearTimeout(ov._tResultadoSalida);
    try { if (window.PanelEnfrentamiento) window.PanelEnfrentamiento.desmontar(ov); } catch (e) {}
    ov.className = "combat-overlay";
    ov.style.display = 'none';
    ov.style.opacity = '0';
    _hudRestaurarTableroResultado();
    cerrar(false);
}

function mostrarResultadoCombate(victoria, ganancia, daño, racha, callback, esSandbox = false, opciones = {}) {
    let ov = document.getElementById("combatOverlay");
    if (!ov) {
        console.error("❌ Elementos del overlay de combate no encontrados");
        if (callback) callback();
        return;
    }
    cancelarResultadoCombate();
    _hudQuitarOffsetFicha(ov);
    _hudRestaurarTableroResultado();
    try {
        if (window.PanelEnfrentamiento) window.PanelEnfrentamiento.desmontar(ov);
    } catch (e) { }
    let ganadorNombre2P = null;
    if (window.modoDosJugadores) {
        const prim = window.primerTurnoJugador || 1;
        const numGanador = victoria ? prim : (prim === 1 ? 2 : 1);
        const nom = numGanador === 1
            ? (window.nombreJugador && String(window.nombreJugador).trim() ? window.nombreJugador : 'Jugador 1')
            : (window.nombreJugador2 && String(window.nombreJugador2).trim() ? window.nombreJugador2 : 'Jugador 2');
        ganadorNombre2P = nom;
    }
    ov.querySelectorAll('.confeti-particle').forEach(el => el.remove());
    ov.style.display = 'flex';
    ov.style.opacity = '1';
    ov.style.pointerEvents = 'none';
    const _vt = (typeof tJuego === 'function') ? tJuego('¡VICTORIA!', 'VICTORY!') : '¡VICTORIA!';
    const _dt = (typeof tJuego === 'function') ? tJuego('¡DERROTA!', 'DEFEAT!') : '¡DERROTA!';
    const _gana = (typeof tJuego === 'function') ? tJuego('Gana', 'Wins') : 'Gana';
    const textoVictoria = ganadorNombre2P ? `${_vt.replace('!', '')} ${(typeof tJuego === 'function') ? tJuego('de', 'by') : 'de'} ${ganadorNombre2P}!` : _vt;
    const textoDerrota = ganadorNombre2P ? `${_dt} ${_gana} ${ganadorNombre2P}` : _dt;
    // 🧹 En el cartel de resultado NO se muestra oro, ni racha, ni copa:
    //    solo el VICTORIA/DERROTA y los paneles del enfrentamiento.
    // 👥 En 2P SIEMPRE se muestra al GANADOR (nunca "DERROTA").
    const es2P = window.modoDosJugadores === true && !window._modoOnline;
    const usarVictoria = es2P || victoria;
    const claseVictoria = usarVictoria ? 'victoria' : 'derrota';
    const texto = es2P ? textoVictoria : (victoria ? textoVictoria : textoDerrota);
    // 🎬 El banner cinematográfico no se usa en el cartel de sandbox (tiene el suyo propio).
    const _hayBanner = !esSandbox && (typeof window.mostrarTituloFase === 'function');
    // 🎬 Paneles de enfrentamiento: solo en duelos PvP de torneo (hay vida
    //    real de jugador y rival). En PvE, tutorial, 2P y sandbox solo se
    //    muestra el título cinematográfico, como hasta ahora.
    let datosPaneles = null;
    let montarPaneles = false;

    if (esSandbox) {
        // 🧪 Cartel de sandbox: sin oro, sin HP, sin racha.
        ov.innerHTML = `
            <div class="combat-resultado-centrado">
                <div class="combat-resultado-icono">🧪</div>
                <div class="combat-resultado-texto ${claseVictoria}">SANDBOX</div>
                <div class="combat-resultado-monedas">${victoria ? 'Victoria' : 'Derrota'} · Sin recompensas</div>
            </div>
        `;
    } else {
        try {
            const esDueloPvp = (!es2P && !esSandbox
                && window.modoTutorial !== true
                && window.enRondaPvE !== true
                && window.rivalActual && !window.rivalActual.esMonstruo
                && isFinite(enemyHealth));
            if (esDueloPvp && typeof window.PanelEnfrentamiento !== 'undefined') {
                const hpMax = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
                // 🩸 El daño se aplica DESPUÉS de mostrar el cartel: aquí se
                // pinta la vida anterior y la que le queda al perdedor. La
                // animación es SOLO visual (no aplica daño ni lo duplica).
                const vidas = opciones.vidasServidor || {};
                const limitarHP = n => Math.max(0, Math.min(hpMax, Number(n) || 0));
                const oldJug = limitarHP(vidas.jugadorAntes ?? vidaJugador);
                const oldRiv = limitarHP(vidas.rivalAntes ?? _hudVidaRivalVisual());
                const danio = Math.max(0, Number(daño) || 0);
                const newJug = limitarHP(vidas.jugadorDespues ?? (victoria ? oldJug : oldJug - danio));
                const newRiv = limitarHP(vidas.rivalDespues ?? (victoria && !(window._modoOnline && window.rivalActual.fantasma) ? oldRiv - danio : oldRiv));
                const nivJug = (typeof nivelJugador !== 'undefined' && nivelJugador) ? nivelJugador : 1;
                const nivRiv = (typeof enemyLevel !== 'undefined' && enemyLevel) ? enemyLevel : 1;
                datosPaneles = {
                    jugador: _hudDatosLado(_hudNombreJugador(), _hudAvatarJugadorUrl(), nivJug, oldJug, newJug, hpMax),
                    rival: _hudDatosLado(window.rivalActual.nombre || 'Rival', _hudAvatarRivalUrl(window.rivalActual), nivRiv, oldRiv, newRiv, hpMax),
                    ganador: victoria ? 'jugador' : 'rival'
                };
                montarPaneles = true;
            }
        } catch (e) {
            console.error('❌ mostrarResultadoCombate (datos de paneles):', e);
            datosPaneles = null;
            montarPaneles = false;
        }
        // 🎬 El título VICTORIA/DERROTA lo pinta el componente cinematográfico
        //    (#phase-banner). Si no estuviera disponible, se conserva el texto clásico.
        const _tituloHtml = _hayBanner
            ? ''
            : `<div class="combat-resultado-texto ${claseVictoria}">${texto}</div>`;
        ov.innerHTML = _tituloHtml
            ? `<div class="combat-resultado-centrado">${_tituloHtml}</div>`
            : '';
    }
    if (usarVictoria) {
        ov.className = "combat-overlay victoria active";
    } else {
        ov.className = "combat-overlay derrota active";
    }
    // Diagnóstico del panel de resultado (una línea por combate).
    console.log('[RESULTADO] Mostrando panel', {
        resultado: usarVictoria ? 'victoria' : 'derrota',
        sandbox: !!esSandbox,
        ronda: (typeof fase !== 'undefined') ? fase : null
    });
    // Token para que los temporizadores visuales de este resultado no afecten
    // a un resultado/cartel posterior que reutilice el mismo overlay.
    const _genResultado = (ov._resultadoGen = (ov._resultadoGen || 0) + 1);
    const terminar = function (normal) {
        if (ov._resultadoCerrar !== terminar) return;
        ov._resultadoCerrar = null;
        if (callback) callback(normal);
    };
    ov._resultadoCerrar = terminar;
    // 🎬 Título cinematográfico de resultado de ronda (victoria / derrota).
    //    En 2P se indica el ganador en la línea extra del título.
    //    El título reserva su turno ya (retraso solo de animación) para que
    //    el fin de partida pueda encolarse detrás.
    // Dar 1,5 s más de lectura al resultado, dentro de la duración
    // existente de la celebración. En PvP normal el título y las fichas
    // terminan juntos (5500 ms + 400 ms de salida de las fichas).
    const extraTituloResultadoMs = 1500;
    const duracionOverlayMs = esSandbox ? 3800 : (Number(opciones.duracionMs) || 4800);
    if (_hayBanner) {
        try {
            window.mostrarTituloFase(usarVictoria ? 'victory' : 'defeat', {
                nota: ganadorNombre2P ? `${_gana} ${ganadorNombre2P}` : '',
                retraso: 0,
                duracion: Math.min(duracionOverlayMs, (montarPaneles ? 4400 : 2800) + extraTituloResultadoMs),
                duracionReducida: 1600 + extraTituloResultadoMs
            });
        } catch (e) { }
    }
    // Montar antes de colocar a los supervivientes para poder medir el
    // espacio ocupado. Sin paneles (p. ej. PvE) se mantiene el tablero.
    if (montarPaneles && datosPaneles) {
        try {
            datosPaneles.salidaMs = opciones.despedida ? 6500 : 5500;
            window.PanelEnfrentamiento.montarResultado(ov, datosPaneles);
            if (_hayBanner) _hudPanelesBajoTitulo(ov);
            document.body.classList.add('is-showing-result');
        } catch (e) {
            console.error('❌ mostrarResultadoCombate (paneles):', e);
        }
    }
    clearTimeout(ov._timeout);
    ov._timeout = setTimeout(() => {
        ov.classList.remove("active");
        ov._tResultadoSalida = setTimeout(() => {
            if (ov._resultadoGen !== _genResultado) return;
            // Si otro cartel (p. ej. el de ENFRENTAMIENTO) ha reutilizado el
            // overlay mientras tanto, no pisarlo ni ocultarlo.
            if (String(ov.className).indexOf('victoria') !== -1 || String(ov.className).indexOf('derrota') !== -1) {
                try {
                    if (window.PanelEnfrentamiento) window.PanelEnfrentamiento.desmontar(ov);
                } catch (e) { }
                _hudQuitarOffsetFicha(ov);
                ov.className = "combat-overlay";
                ov.style.display = 'none';
                ov.style.opacity = '0';
            }
            // Restaurar el tablero y cerrar el diálogo antes de continuar.
            _hudRestaurarTableroResultado(true);
            terminar(true);
        }, 350);
        // El modo creativo conserva su duración propia.
    }, duracionOverlayMs);
}

// ============================================================
// 🕒/⚔️ TÍTULOS DE FASE (#phase-banner + ficha en #combatOverlay)
// ------------------------------------------------------------
// · mostrarPanelFasePreparacion(): «PREPARACIÓN · RONDA N»
//   («RONDA FINAL · EL ÚLTIMO DESAFÍO» la primera vez que se entra
//   en la fase final del torneo).
// · mostrarPanelEnfrentamiento(): «COMBATE» + ficha del duelo (PvP).
// · mostrarPanelFaseCombate(): elige ficha (PvP) o solo título (PvE).
// El título lo pinta el componente cinematográfico (mostrarTituloFase);
// la ficha del duelo se queda en #combatOverlay, debajo del título.
// ============================================================

// 🎬 ¿Toca anunciar la entrada en la fase final del torneo? (≤ 4 participantes
// vivos, incluido el jugador). Se anuncia UNA sola vez por partida, sustituyendo ese turno al
// título de preparación para no alargar la transición.
function _hudDebeAnunciarRondaFinal() {
    try {
        if (window._tituloRondaFinalMostrado === true) return false;
        if (window.modoCreativo === true
            || (window.modoDosJugadores === true && !window._modoOnline)
            || window.modoTutorial === true) return false;
        const ronda = (typeof fase !== 'undefined') ? Number(fase) : 0;
        if (!(ronda > 1)) return false;
        if (typeof esFaseFinalTorneo === 'function' && esFaseFinalTorneo()) {
            window._tituloRondaFinalMostrado = true;
            return true;
        }
    } catch (e) { }
    return false;
}

// Pinta un cartel de fase reutilizando #combatOverlay: título cinematográfico
// y, si se pasan `panelesDatos`, los paneles de enfrentamiento debajo.
// El token (_cartelFaseGen) evita que el cierre diferido de un cartel anterior
// oculte uno nuevo.
function _hudPintarCartelFase(ov, html, msDuracion, finalizar, duracionPorDefecto, tipoBanner, opcionesBanner, panelesDatos) {
    const gen = (ov._cartelFaseGen = (ov._cartelFaseGen || 0) + 1);
    clearTimeout(ov._timeout);
    ov._timeout = null;
    // Un cartel de fase (preparación/combate) nunca debe heredar el ocultado
    // de cartas ni los temporizadores visuales de un resultado anterior.
    _hudRestaurarTableroResultado();
    try {
        if (window.PanelEnfrentamiento) window.PanelEnfrentamiento.desmontar(ov);
    } catch (e) { }
    ov.innerHTML = html;
    ov.style.display = 'flex';
    ov.style.opacity = '1';
    ov.style.pointerEvents = 'none';
    ov.className = 'combat-overlay enfrentamiento active';

    const duracion = (typeof msDuracion === 'number' && msDuracion > 0)
        ? msDuracion
        : ((typeof duracionPorDefecto === 'number' && duracionPorDefecto > 0) ? duracionPorDefecto : 2200);

    let promesaBanner = null;
    let tituloPintado = false;
    if (tipoBanner && typeof window.mostrarTituloFase === 'function') {
        try {
            // 🎬 Presentación de inicio de combate: ocultar las cartas del
            //    tablero y revelarlas progresivamente (solo visual).
            if (tipoBanner === 'combat') _hudIntroCombatIniciar(gen, opcionesBanner && opcionesBanner.ronda);
            promesaBanner = window.mostrarTituloFase(tipoBanner, opcionesBanner || {});
            tituloPintado = true;
        } catch (e) {
            console.error('❌ _hudPintarCartelFase (título):', e);
            promesaBanner = null;
            if (tipoBanner === 'combat') _hudIntroCombatTerminar(gen);
        }
    }
    // 🤝 Paneles de enfrentamiento debajo del título (si hay datos reales).
    if (panelesDatos && typeof window.PanelEnfrentamiento !== 'undefined') {
        try {
            window.PanelEnfrentamiento.montarPrecombate(ov, panelesDatos);
            if (tituloPintado) _hudPanelesBajoTitulo(ov);
        } catch (e) {
            console.error('❌ _hudPintarCartelFase (paneles):', e);
        }
    }

    const cerrar = function () {
        if (ov._cartelFaseGen !== gen) { finalizar(); return; }
        _hudIntroCombatTerminar(gen);
        try {
            if (window.PanelEnfrentamiento) window.PanelEnfrentamiento.desmontar(ov);
        } catch (e) { }
        ov.classList.remove('active');
        if (String(ov.className).indexOf('enfrentamiento') !== -1) {
            ov.className = 'combat-overlay';
            ov.style.display = 'none';
            ov.style.opacity = '0';
        }
        _hudQuitarOffsetFicha(ov);
        finalizar();
    };

    if (promesaBanner && typeof promesaBanner.then === 'function') {
        // Los paneles se quedan exactamente lo que dura el título (2,8 s; menos
        // con movimiento reducido) y luego se cierran a la vez que la pelea empieza.
        Promise.resolve(promesaBanner).then(cerrar, cerrar);
    } else {
        ov._timeout = setTimeout(cerrar, duracion);
    }
}

// Título cinematográfico sin ficha (preparación / combate PvE). Espera a que
// el overlay de resultado (si sigue visible) termine de cerrarse.
function _hudMostrarTituloFase(tipo, opciones) {
    return new Promise(function (resolve) {
        let terminado = false;
        function finalizar() {
            if (terminado) return;
            terminado = true;
            if (tipo === 'combat') _hudIntroCombatTerminar();
            resolve();
        }

        const ov = document.getElementById('combatOverlay');
        if (window.modoCreativo === true
            || (window.modoDosJugadores === true && !window._modoOnline)
            || window.modoTutorial === true
            || typeof window.mostrarTituloFase !== 'function') {
            finalizar();
            return;
        }

        let intentos = 0;
        const esperarLibre = function () {
            if (ov && ov.classList.contains('active') && intentos < 90) {
                intentos++;
                setTimeout(esperarLibre, 100);
                return;
            }
            try {
                // 🎬 Presentación de inicio de combate (PvE): mismas cartas
                //    ocultas y aparición progresiva que en PvP.
                if (tipo === 'combat') _hudIntroCombatIniciar('pve', opciones && opciones.ronda);
                Promise.resolve(window.mostrarTituloFase(tipo, opciones || {})).then(finalizar, finalizar);
            } catch (e) {
                console.error('❌ _hudMostrarTituloFase:', e);
                finalizar();
            }
        };
        esperarLibre();
    });
}

// 🕒 Anuncio de inicio de la fase de preparación.
function mostrarPanelFasePreparacion(msDuracion) {
    const ronda = (typeof fase !== 'undefined' && Number(fase) > 0) ? Number(fase) : 1;
    const tipo = _hudDebeAnunciarRondaFinal() ? 'finalRound' : 'preparation';
    return _hudMostrarTituloFase(tipo, { ronda: ronda });
}
window.mostrarPanelFasePreparacion = mostrarPanelFasePreparacion;

// ⚔️ Anuncio de inicio de la fase de combate: ficha de duelo en PvP y solo
//    título en PvE (el monstruo no tiene ficha de jugador vs rival).
function mostrarPanelFaseCombate(callback, msDuracion) {
    const rival = window.rivalActual;
    const esPvE = (window.enRondaPvE === true) || !!(rival && rival.esMonstruo);
    if (!esPvE) return mostrarPanelEnfrentamiento(callback, msDuracion);
    const ronda = (typeof fase !== 'undefined' && Number(fase) > 0) ? Number(fase) : 1;
    return _hudMostrarTituloFase('combat', { ronda: ronda }).then(function () {
        if (typeof callback === 'function') { try { callback(); } catch (e) { } }
    });
}
window.mostrarPanelFaseCombate = mostrarPanelFaseCombate;

function mostrarPanelEnfrentamiento(callback, msDuracion) {
    return new Promise(function (resolve) {
        let terminado = false;
        function finalizar() {
            if (terminado) return;
            terminado = true;
            if (typeof callback === 'function') { try { callback(); } catch (e) { } }
            resolve();
        }

        const ov = document.getElementById('combatOverlay');
        const rival = window.rivalActual;
        // Solo en duelos reales de torneo: ni PvE/monstruo, ni tutorial, ni 2P.
        if (!ov || !rival || rival.esMonstruo
            || (window.modoDosJugadores === true && !window._modoOnline)
            || window.modoTutorial === true) {
            finalizar();
            return;
        }

        const pintar = function () {
            try {
                const hpMax = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
                const hpJug = Math.max(0, Math.min(hpMax, Number(vidaJugador) || 0));
                const hpRiv = Math.max(0, Math.min(hpMax, Number(_hudVidaRivalVisual()) || 0));
                const nivJug = (typeof nivelJugador !== 'undefined' && nivelJugador) ? nivelJugador : 1;
                const nivRiv = (typeof enemyLevel !== 'undefined' && enemyLevel) ? enemyLevel : 1;

                // 🤝 Paneles jugador (borde dorado) vs rival (borde rojo) con
                //    su vida y nivel actuales; se muestran lo que dura el
                //    título cinematográfico «COMBATE» y salen antes del combate.
                const datosPaneles = {
                    jugador: _hudDatosLado(_hudNombreJugador(), _hudAvatarJugadorUrl(), nivJug, hpJug, hpJug, hpMax),
                    rival: _hudDatosLado(rival.nombre || 'Rival', _hudAvatarRivalUrl(rival), nivRiv, hpRiv, hpRiv, hpMax),
                    ganador: null
                };
                const ronda = (typeof fase !== 'undefined' && Number(fase) > 0) ? Number(fase) : 1;
                _hudPintarCartelFase(ov, '', msDuracion, finalizar, 2500, 'combat', { ronda: ronda }, datosPaneles);
            } catch (e) {
                console.error('❌ mostrarPanelEnfrentamiento:', e);
                finalizar();
            }
        };

        // Esperar a que el cartel de VICTORIA/DERROTA (si sigue visible)
        // termine de cerrarse antes de pintar el de enfrentamiento.
        let intentos = 0;
        const esperarLibre = function () {
            if (ov.classList.contains('active') && intentos < 90) {
                intentos++;
                setTimeout(esperarLibre, 100);
                return;
            }
            pintar();
        };
        esperarLibre();
    });
}
window.mostrarPanelEnfrentamiento = mostrarPanelEnfrentamiento;
