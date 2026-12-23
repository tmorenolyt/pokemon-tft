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

function mostrarResultadoCombate(victoria, ganancia, daño, racha, callback, esSandbox = false) {
    let ov = document.getElementById("combatOverlay");
    if (!ov) {
        console.error("❌ Elementos del overlay de combate no encontrados");
        if (callback) callback();
        return;
    }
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
    //    solo el VICTORIA/DERROTA y la ficha del duelo.
    // 👥 En 2P SIEMPRE se muestra al GANADOR (nunca "DERROTA").
    const es2P = window.modoDosJugadores === true;
    const usarVictoria = es2P || victoria;
    const claseVictoria = usarVictoria ? 'victoria' : 'derrota';
    const texto = es2P ? textoVictoria : (victoria ? textoVictoria : textoDerrota);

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
        // 🆕 Ficha estilo TFT: avatar, nombre y barra de HP de jugador y rival
        // con el daño del perdedor en rojo al lado de su vida.
        let dueloHtml = '';
        // 🩸 La ficha solo tiene sentido en un duelo PvP de torneo: en PvE,
        // tutorial y 2P no se pierde HP (o no hay HP de rival), así que se
        // muestra el cartel de siempre sin vidas inventadas.
        let esDueloPvp = false;
        try {
            esDueloPvp = (!es2P && !esSandbox
                && window.modoTutorial !== true
                && window.enRondaPvE !== true
                && window.rivalActual && !window.rivalActual.esMonstruo
                && isFinite(enemyHealth));
            if (esDueloPvp) {
                const hpMax = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
                // 🩸 El daño se aplica DESPUÉS de mostrar el cartel: aquí se
                // pinta la vida que le queda al perdedor (restándole el daño).
                const vidaJugPost = victoria ? Number(vidaJugador) : (Number(vidaJugador) - daño);
                const vidaRivPost = victoria ? (Number(enemyHealth) - daño) : Number(enemyHealth);
                const hpJug = Math.max(0, Math.min(hpMax, vidaJugPost || 0));
                const hpRiv = Math.max(0, Math.min(hpMax, vidaRivPost || 0));
                const pctJug = Math.round((hpJug / hpMax) * 100);
                const pctRiv = Math.round((hpRiv / hpMax) * 100);
                // 🩸 La barra siempre es verde (vida restante) y el trozo
                // perdido en esta ronda se pinta en rojo a continuación.
                const vidaJugPre = Math.max(0, Math.min(hpMax, Number(vidaJugador) || 0));
                const vidaRivPre = Math.max(0, Math.min(hpMax, Number(enemyHealth) || 0));
                const pctPerdJug = Math.max(0, Math.round(((vidaJugPre - hpJug) / hpMax) * 100));
                const pctPerdRiv = Math.max(0, Math.round(((vidaRivPre - hpRiv) / hpMax) * 100));
                const pierdeJugador = !victoria;
                const escHud = function (t) {
                    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const nombreJug = window.nombreJugador && String(window.nombreJugador).trim() ? window.nombreJugador : 'Entrenador';
                const nombreRiv = window.rivalActual.nombre || 'Rival';
                // Avatar del jugador (id o archivo)
                let idJug = window.avatarJugador;
                if (idJug && typeof idJug === 'object') idJug = idJug.id;
                idJug = idJug || 'rojo';
                let archJug = idJug + '.webp';
                try {
                    if (typeof AVATARES_JUGADOR !== 'undefined') {
                        const av = AVATARES_JUGADOR.find(function (a) { return a.id === idJug; });
                        if (av && av.archivo) archJug = av.archivo;
                    }
                } catch (e) { }
                const urlJug = 'assets/avatars/jugador/' + archJug;
                const urlRiv = window.rivalActual.avatar
                    ? 'assets/avatars/rivales/' + window.rivalActual.avatar + '.webp'
                    : 'assets/avatars/rivales/rojo.webp';
                // Mismo orden que en Fase de combate (como en la imagen):
                // jugador [daño][avatar][nombre+barra][HP] · rival espejado
                // [HP][nombre+barra][avatar][daño]. Insignia de nivel en la
                // esquina interior de cada recuadro.
                const nivJugRes = (typeof nivelJugador !== 'undefined' && nivelJugador) ? nivelJugador : 1;
                const nivRivRes = (typeof enemyLevel !== 'undefined' && enemyLevel) ? enemyLevel : 1;
                const ladoJug = `<div class="crd-lado crd-jugador ${pierdeJugador ? 'perdedor' : 'ganador'}">
                        ${pierdeJugador && daño > 0 ? `<div class="crd-dano">-${daño}</div>` : ''}
                        <div class="crd-centro">
                            <div class="crd-nombre">${escHud(nombreJug)}</div>
                            <div class="crd-barra">${pctPerdJug > 0 ? `<span class="crd-barra-perdida" style="left:${pctJug}%;width:${pctPerdJug}%"></span>` : ''}<span class="crd-barra-vida" style="width:${pctJug}%"></span></div>
                        </div>
                        <div class="crd-hp">${hpJug}</div>
                        <div class="crd-avatar-box">
                            <img class="crd-avatar" src="${urlJug}" alt="" onerror="this.style.visibility='hidden'">
                            <span class="crd-nivel" title="Nivel">${escHud(nivJugRes)}</span>
                        </div>
                    </div>`;
                const ladoRiv = `<div class="crd-lado crd-rival ${pierdeJugador ? 'ganador' : 'perdedor'}">
                        ${!pierdeJugador && daño > 0 ? `<div class="crd-dano">-${daño}</div>` : ''}
                        <div class="crd-centro">
                            <div class="crd-nombre">${escHud(nombreRiv)}</div>
                            <div class="crd-barra">${pctPerdRiv > 0 ? `<span class="crd-barra-perdida" style="left:${pctRiv}%;width:${pctPerdRiv}%"></span>` : ''}<span class="crd-barra-vida" style="width:${pctRiv}%"></span></div>
                        </div>
                        <div class="crd-hp">${hpRiv}</div>
                        <div class="crd-avatar-box">
                            <img class="crd-avatar" src="${urlRiv}" alt="" onerror="this.style.visibility='hidden'">
                            <span class="crd-nivel" title="Nivel">${escHud(nivRivRes)}</span>
                        </div>
                    </div>`;
                dueloHtml = `<div class="combat-resultado-duelo">${ladoJug}<div class="crd-vs">⚔️</div>${ladoRiv}</div>`;
            }
        } catch (e) { }

        // 🩸 Fallback si la ficha fallara: negativo en ROJO del perdedor
        const danoHtml = (esDueloPvp && !dueloHtml && daño > 0)
            ? `<div class="combat-resultado-dano">-${daño} <small>HP</small></div>`
            : '';
        ov.innerHTML = `
            <div class="combat-resultado-centrado">
                <div class="combat-resultado-texto ${claseVictoria}">${texto}</div>
                ${dueloHtml}${danoHtml}
            </div>
        `;
    }
    if (usarVictoria) {
        ov.className = "combat-overlay victoria active";
        crearConfeti();
        crearSparklesVictoria();
    } else {
        ov.className = "combat-overlay derrota active";
    }
    clearTimeout(ov._timeout);
        ov._timeout = setTimeout(() => {
        ov.classList.remove("active");
        setTimeout(() => {
            // Si otro cartel (p. ej. el de ENFRENTAMIENTO) ha reutilizado el
            // overlay mientras tanto, no pisarlo ni ocultarlo.
            if (String(ov.className).indexOf('victoria') !== -1 || String(ov.className).indexOf('derrota') !== -1) {
                ov.className = "combat-overlay";
                ov.style.display = 'none';
                ov.style.opacity = '0';
            }
            if (callback) callback();
        }, 350);
        // 🕒 El panel de resultado se queda 1 s más en pantalla (4,8 s).
        //    En sandbox se mantiene en 3,8 s para no alargar la prueba.
    }, esSandbox ? 3800 : 4800);
}

// ============================================================
// ⚔️ PANEL DE ENFRENTAMIENTO (nuevo rival al cambiar de ronda)
// ------------------------------------------------------------
// Muestra el mismo cartel que el resultado de combate (ficha del
// duelo con avatar, nombre y barra de vida de jugador y rival),
// pero como anuncio del RIVAL de la nueva ronda.
// · Espera a que el cartel de VICTORIA/DERROTA termine de cerrarse
//   para no pisarlo (comparten #combatOverlay).
// · Devuelve una Promesa que se resuelve cuando el cartel se oculta.
// ============================================================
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
            || window.modoDosJugadores === true
            || window.modoTutorial === true
            || window._modoOnline === true) {
            finalizar();
            return;
        }

        const escHud = function (t) {
            return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
                return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
            });
        };

        const pintar = function () {
            try {
                const hpMax = (typeof CONFIG !== 'undefined' && CONFIG.VIDA_MAX_JUGADOR) ? CONFIG.VIDA_MAX_JUGADOR : 50;
                const hpJug = Math.max(0, Math.min(hpMax, Number(vidaJugador) || 0));
                const hpRiv = Math.max(0, Math.min(hpMax, Number(enemyHealth) || 0));
                const pctJug = Math.round((hpJug / hpMax) * 100);
                const pctRiv = Math.round((hpRiv / hpMax) * 100);

                const nombreJug = window.nombreJugador && String(window.nombreJugador).trim() ? window.nombreJugador : 'Entrenador';
                const nombreRiv = rival.nombre || 'Rival';

                // Avatar del jugador (id o archivo)
                let idJug = window.avatarJugador;
                if (idJug && typeof idJug === 'object') idJug = idJug.id;
                idJug = idJug || 'rojo';
                let archJug = idJug + '.webp';
                try {
                    if (typeof AVATARES_JUGADOR !== 'undefined') {
                        const av = AVATARES_JUGADOR.find(function (a) { return a.id === idJug; });
                        if (av && av.archivo) archJug = av.archivo;
                    }
                } catch (e) { }
                const urlJug = 'assets/avatars/jugador/' + archJug;
                const urlRiv = rival.avatar
                    ? 'assets/avatars/rivales/' + rival.avatar + '.webp'
                    : 'assets/avatars/rivales/rojo.webp';

                const titulo = (typeof tJuego === 'function') ? tJuego('Fase de combate', 'Combat phase') : 'Fase de combate';

                // Nivel de jugador y rival para la insignia de la esquina
                const nivJug = (typeof nivelJugador !== 'undefined' && nivelJugador) ? nivelJugador : 1;
                const nivRiv = (typeof enemyLevel !== 'undefined' && enemyLevel) ? enemyLevel : 1;

                const ladoJug = `<div class="crd-lado crd-jugador">
                        <div class="crd-centro">
                            <div class="crd-nombre">${escHud(nombreJug)}</div>
                            <div class="crd-barra"><span style="width:${pctJug}%"></span></div>
                        </div>
                        <div class="crd-hp">${hpJug}</div>
                        <div class="crd-avatar-box">
                            <img class="crd-avatar" src="${urlJug}" alt="" onerror="this.style.visibility='hidden'">
                            <span class="crd-nivel" title="Nivel">${escHud(nivJug)}</span>
                        </div>
                    </div>`;
                const ladoRiv = `<div class="crd-lado crd-rival">
                        <div class="crd-centro">
                            <div class="crd-nombre">${escHud(nombreRiv)}</div>
                            <div class="crd-barra"><span style="width:${pctRiv}%"></span></div>
                        </div>
                        <div class="crd-hp">${hpRiv}</div>
                        <div class="crd-avatar-box">
                            <img class="crd-avatar" src="${urlRiv}" alt="" onerror="this.style.visibility='hidden'">
                            <span class="crd-nivel" title="Nivel">${escHud(nivRiv)}</span>
                        </div>
                    </div>`;

                ov.innerHTML = `
                    <div class="combat-resultado-centrado combat-enfrentamiento-centrado">
                        <div class="enf-titulo">${escHud(titulo)}</div>
                        <div class="combat-resultado-duelo">${ladoJug}<div class="crd-vs">⚔️</div>${ladoRiv}</div>
                    </div>`;

                clearTimeout(ov._timeout);
                ov.style.display = 'flex';
                ov.style.opacity = '1';
                ov.style.pointerEvents = 'none';
                ov.className = 'combat-overlay enfrentamiento active';

                const duracion = (typeof msDuracion === 'number' && msDuracion > 0) ? msDuracion : 2500;
                ov._timeout = setTimeout(function () {
                    ov.classList.remove('active');
                    setTimeout(function () {
                        if (String(ov.className).indexOf('enfrentamiento') !== -1) {
                            ov.className = 'combat-overlay';
                            ov.style.display = 'none';
                            ov.style.opacity = '0';
                        }
                        finalizar();
                    }, 350);
                }, duracion);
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
