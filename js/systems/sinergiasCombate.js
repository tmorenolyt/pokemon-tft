// ============================================================
// SISTEMA DE SINERGIAS - APLICAR BONUS A LAS UNIDADES
// Archivo: js/systems/sinergiasCombate.js
//
// 🔧 v9: Zacian con coste 5 (visual dorado) + tipos Hada/Acero
//        (visual). No es comprable (id:999, esEspecial:true, no
//        está en POKEMONS). Sigue siendo invocación.
//
// 🆕 v10 FIX #2: aplicarSinergias() y aplicarSinergiasEnemigo()
//    YA NO resetean a 0 bonusDefense, bonusSpDefense, bonusHp,
//    bonusAttack, bonusSpAttack ni bonusDamage. Ahora guardan y
//    restauran los valores de objetos, y luego SUMAN los de
//    sinergia. Los objetos defensivos (Chaleco Asalto, Barrera
//    Auxiliar, Incienso Condena, Corona Drenaje, Casco Dentado,
//    Capucha Rescate, Gafas Especiales) vuelven a funcionar
//    tras cada renderizar().
//
// 🆕 v10 FIX #3: Zacian con hp<=0 se trata como "no existe" y se
//    elimina de tablero antes de recrearlo (evita "zombi").
//
// 🆕 v10 FIX #4: aplicarSinergiasEnemigo resetea _slowBase /
//    _slowsActivos al inicio de ronda (slow residual).
//
// 🆕 v10 FIX #5: Articuno enemigo se crea UNA SOLA VEZ por combate
//    (antes se recreaba en cada aplicarSinergiasEnemigo → en cada
//    renderizar() si el jugador no había invocado su Articuno).
//
// 🆕 v11 FIX #40: _guardarBonusObjetos y _restaurarBonusObjetos
//    ahora guardan SOLO el delta de objetos, no el valor absoluto.
//    Antes el valor absoluto incluía las sinergias de renders
//    anteriores, así que al restaurar + re-aplicar sinergias, el
//    bonusAttack (y compañía) crecía EXPONENCIALMENTE:
//      Render 1: 1 × 1.15 = 1.15
//      Render 2: 1.15 × 1.15 = 1.32
//      Render 3: 1.32 × 1.15 = 1.52
//      Render 10: 1.15^10 = 4.05
//    Eso hacía que Leafeon (Atk 55) hiciera 99 de daño en vez de
//    21, y los combates duraran 7s en vez de 30s.
//
//    Ahora el flujo es:
//      1. Guardar delta de objetos (multiplicadores puros).
//      2. Resetear a neutro (1 para mult, 0 para aditivos).
//      3. Restaurar delta de objetos.
//      4. Aplicar sinergias encima.
//    El bonusAttack se queda estable en 1.15 entre renders.
//
// 🆕 v13 FIX AURA DE MIEDO:
//    - Sincronización real entre fearAuraStacks (local) y
//      window.fearAuraStacks (global) en AMBOS sentidos.
//    - Si el jugador NO tiene Siniestro ≥ 2 activo, se RESETEAN
//      ambos contadores (antes el panel se quedaba congelado con
//      el último valor mostrado).
//    - Se añade window.enemyFearAuraStacks para el Aura del
//      enemigo (necesario en modo 2P y para mostrarla en el panel).
//    - Se sincroniza también al final de aplicarSinergiasEnemigo.
// ============================================================

function getSinergiasActivas() {
    let tipoCount = {}, claseCount = {}, familiasProcesadas = new Set();
    let bonusChips = {};

    for (let u of tablero) {
        if (!u) continue;
        if (u.esZacian) continue;
        if (u.esArticuno) continue;

        let familia = getFamiliaEvolutiva(u.pokemon);
        if (!familia || familiasProcesadas.has(familia)) continue;
        familiasProcesadas.add(familia);
        for (let tipo of u.pokemon.tipos) {
            tipoCount[tipo] = (tipoCount[tipo] || 0) + 1;
        }
        let clase = u.pokemon.clase;
        claseCount[clase] = (claseCount[clase] || 0) + 1;
    }

    for (let u of tablero) {
        if (!u) continue;
        if (u.esZacian) continue;
        if (u.esArticuno) continue;
        if (u.objetos && u.objetos.length > 0) {
            for (let objNombre of u.objetos) {
                const objeto = OBJETOS[objNombre];
                if (objeto && objeto.efecto && objeto.efecto.tipoBonus) {
                    const tipoBonus = objeto.efecto.tipoBonus;
                    const bonusExtra = objeto.efecto.bonusExtra || 1;
                    if (!bonusChips[tipoBonus]) bonusChips[tipoBonus] = 0;
                    bonusChips[tipoBonus] += bonusExtra;
                }
            }
        }
    }

    for (let tipo in bonusChips) {
        if (tipoCount[tipo] !== undefined) {
            tipoCount[tipo] += bonusChips[tipo];
        }
    }

    let activas = { types: {}, classes: {} };

    for (let tipo in tipoCount) {
        let count = tipoCount[tipo];
        let synergy = TYPE_SYNERGIES[tipo];
        if (synergy) {
            let niveles = Object.keys(synergy).map(Number).sort((a, b) => b - a);
            for (let nivel of niveles) {
                if (count >= nivel) {
                    activas.types[tipo] = { nivel, bonus: synergy[nivel] };
                    break;
                }
            }
        }
    }

    for (let clase in claseCount) {
        let count = claseCount[clase];
        let synergy = CLASS_SYNERGIES[clase];
        if (synergy) {
            let niveles = Object.keys(synergy).map(Number).sort((a, b) => b - a);
            for (let nivel of niveles) {
                if (count >= nivel) {
                    activas.classes[clase] = { nivel, bonus: synergy[nivel] };
                    break;
                }
            }
        }
    }

    return activas;
}

// ============================================================
// 🆕 v11 FIX #40: guardar SOLO el delta de objetos
// ============================================================
function _guardarBonusObjetos(unidad) {
    if (!unidad) return null;

    let deltaAttack = 1;
    let deltaSpAttack = 1;
    let deltaDamage = 1;
    let deltaHp = 1;
    let deltaAttackSpeed = 1;
    let deltaDamageReduction = 1;
    let deltaMoveDamage = 1;
    let deltaHpFijo = 0;
    let deltaDefense = 0;
    let deltaSpDefense = 0;
    let deltaExtraMoveGauge = 0;

    if (unidad.objetos && unidad.objetos.length > 0) {
        for (let objNombre of unidad.objetos) {
            const objData = OBJETOS[objNombre];
            if (!objData || !objData.efecto) continue;
            const ef = objData.efecto;
            if (ef.attackPercent) deltaAttack *= (1 + ef.attackPercent);
            if (ef.spAttackPercent) deltaSpAttack *= (1 + ef.spAttackPercent);
            if (ef.damagePercent) deltaDamage *= (1 + ef.damagePercent);
            if (ef.damagePercentExtra) deltaDamage *= (1 + ef.damagePercentExtra);
            if (ef.attackSpeedPercent) deltaAttackSpeed *= (1 + ef.attackSpeedPercent);
            if (ef.hpBonus) deltaHpFijo += ef.hpBonus;
            if (ef.defense) deltaDefense += ef.defense;
            if (ef.spDefense) deltaSpDefense += ef.spDefense;
            if (ef.damageReduction) deltaDamageReduction *= (1 - ef.damageReduction);
            if (ef.damageReductionExtra) deltaDamageReduction *= (1 - ef.damageReductionExtra);
            if (ef.moveDamagePercent) deltaMoveDamage *= (1 + ef.moveDamagePercent);
            if (ef.extraMoveGauge) deltaExtraMoveGauge += ef.extraMoveGauge;
        }
    }

    return {
        deltaAttack,
        deltaSpAttack,
        deltaDamage,
        deltaHp,
        deltaAttackSpeed,
        deltaDamageReduction,
        deltaMoveDamage,
        deltaHpFijo,
        deltaDefense,
        deltaSpDefense,
        deltaExtraMoveGauge
    };
}

function _resetearBonusNeutro(unidad) {
    if (!unidad) return;
    unidad.bonusDamage = 1;
    unidad.bonusAttack = 1;
    unidad.bonusSpAttack = 1;
    unidad.bonusHp = 1;
    unidad.bonusHpFijo = 0;
    unidad.bonusDefense = 0;
    unidad.bonusSpDefense = 0;
    unidad.bonusAttackSpeed = 1;
    unidad.bonusDamageReduction = 1;
    unidad.bonusMoveDamage = 1;
    unidad.extraEnergyPerAttack = 0;
    // 🥊 Lucha: quitar la acumulación de Vel. Ataque y el bonus de básicos.
    unidad.attackSpeedPerBasic = 0;
    unidad.basicAttackDamageMultiplier = 1;
    // 🌿 Planta: el Campo de Hierba se asigna por lado tras el reset.
    unidad.grassyFieldHeal = 0;

    // 🆕 FIX E: recalcular stats tras resetear (para que maxHp baje
    // al quitar objetos). Si no, el maxHp se queda inflado hasta el
    // siguiente actualizarStats() externo.
    unidad.actualizarStats();
}

function _restaurarBonusObjetos(unidad, guardado) {
    if (!unidad || !guardado) return;
    unidad.bonusAttack = guardado.deltaAttack;
    unidad.bonusSpAttack = guardado.deltaSpAttack;
    unidad.bonusDamage = guardado.deltaDamage;
    unidad.bonusHp = guardado.deltaHp;
    unidad.bonusAttackSpeed = guardado.deltaAttackSpeed;
    unidad.bonusDamageReduction = guardado.deltaDamageReduction;
    unidad.bonusMoveDamage = guardado.deltaMoveDamage;
    unidad.bonusHpFijo = guardado.deltaHpFijo;
    unidad.bonusDefense = guardado.deltaDefense;
    unidad.bonusSpDefense = guardado.deltaSpDefense;
    // 🧠 La energía extra por ataque solo puede venir de OBJETOS. La de la
    // sinergia Psíquico va aparte (energyPerSecond), así que aquí se
    // reconstruye desde cero y no se queda pegada al perder la sinergia.
    unidad.extraMoveGauge = guardado.deltaExtraMoveGauge || 0;

    // 🆕 FIX E: recalcular maxHp tras restaurar bonusHpFijo
    // Antes el maxHp se quedaba con el valor del reset (sin hpBonus),
    // y por eso los Pokémon con Chaleco Asalto/Casco Dentado perdían
    // el HP extra entre renders.
    unidad.actualizarStats();
}

// ============================================================
// 🆕 AURA DE MIEDO: aplica (o limpia) la penalización del rival
// ------------------------------------------------------------
// `reductionBonus` es el `bonus` de la sinergia Siniestro del lado que
// ataca, o null para limpiar. Solo escribe los campos fearReduction* de
// cada unidad y recalcula: es IDEMPOTENTE, así que llamar a
// aplicarSinergias/aplicarSinergiasEnemigo muchas veces no acumula nada.
// ============================================================
// Inmunidad a impedimentos que viene SOLO de objetos (Capa Furtiva).
// La sinergia Acero se aplica aparte en cada render, para que al perderla
// la unidad recupere su estado real.
function _inmunidadPorObjetos(unidad) {
    try {
        const objs = (unidad && Array.isArray(unidad.objetos)) ? unidad.objetos : [];
        for (const nombre of objs) {
            const o = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombre] : null;
            if (o && o.efecto && o.efecto.inmuneImpedimentos) return true;
        }
    } catch (e) { }
    return false;
}

function _aplicarAuraMiedoSobreUnidades(unidades, reductionBonus) {
    let atk = 0, spAtk = 0, defPct = 0, defFlat = 0;
    if (reductionBonus) {
        atk = reductionBonus.attackPercent || 0;
        spAtk = reductionBonus.spAttackPercent || 0;
        if (typeof reductionBonus.defenseReduction === 'number') {
            if (reductionBonus.defenseReduction < 1) defPct = reductionBonus.defenseReduction;
            else defFlat += reductionBonus.defenseReduction;
        }
        defFlat += reductionBonus.defenseReductionFlat || 0;
    }
    for (const u of (unidades || [])) {
        if (!u) continue;
        // Si ya tiene exactamente estos valores, no hace falta recalcular
        // (esta función se llama en cada render).
        if (u.fearReductionAtk === atk &&
            u.fearReductionSpAtk === spAtk &&
            u.fearReductionDefPct === defPct &&
            u.fearReductionDefFlat === defFlat) {
            continue;
        }
        u.fearReductionAtk = atk;
        u.fearReductionSpAtk = spAtk;
        u.fearReductionDefPct = defPct;
        u.fearReductionDefFlat = defFlat;
        u.actualizarStats();
    }
}

// ============================================================
// APLICAR SINERGIAS - JUGADOR
// ============================================================
function aplicarSinergias() {
    debugLog("🔍 ===== APLICANDO SINERGIAS =====");

    let sinergias = getSinergiasActivas();

    // 🔗 Logros de sinergias (nivel máximo de tipo / 3 tipos o clases a nivel 3+)
    if (typeof Logros !== 'undefined') {
        Logros.evento('sinergias', { sinergias: sinergias });
    }

    let fearBonus = calcularFearAuraBonus(fearAuraStacks);
    let nivelSiniestro = 0;
    if (sinergias.types["Siniestro"]) {
        nivelSiniestro = sinergias.types["Siniestro"].nivel;
    }
    // 🐉 Dragón: el bonus de Velocidad de Ataque va a TODOS los aliados.
    const dragonBonus = (sinergias.types && sinergias.types["Dragón"])
        ? sinergias.types["Dragón"].bonus : null;

    debugLog("🔍 SINERGIAS ACTIVAS:", Object.keys(sinergias.types));
    debugLog("🔍 HADA:", sinergias.types["Hada"]);
    debugLog("🔍 Tablero:", tablero.map(u => u ? u.pokemon.nombre : "vacío"));

    let zacianExistente = null;
    let zacianIndice = -1;
    let zacianObjetos = [];

    for (let i = 0; i < tablero.length; i++) {
        if (tablero[i] && tablero[i].esZacian) {
            if (tablero[i].hp <= 0 || tablero[i].muerto) {
                debugLog("💀 Zacian existente con hp<=0, eliminándolo de tablero");
                tablero[i] = null;
                continue;
            }
            zacianExistente = tablero[i];
            zacianIndice = i;
            if (zacianExistente.objetos) {
                zacianObjetos = [...zacianExistente.objetos];
            }
            break;
        }
    }

    const hadaSinergia = sinergias.types["Hada"];
    let debeTenerZacian = false;
    let starLevel = 0;
    let bonusHada = {};

    if (hadaSinergia) {
        const bonus = hadaSinergia.bonus;
        starLevel = bonus.zacianStar || 0;
        debugLog("🎀 Zacian starLevel:", starLevel);
        if (starLevel > 0) {
            debeTenerZacian = true;
            bonusHada = bonus;
            debugLog("🎀 ¡ZACIAN DEBE APARECER! Nivel:", starLevel);
        }
    } else {
        debugLog("❌ NO hay sinergia Hada activa");
    }

    if (!debeTenerZacian && zacianExistente) {
        if (zacianIndice !== -1) {
            let objetosReales = zacianObjetos.filter(obj => obj !== "Corona Drenaje" && obj !== "Disco Definitivo");

            if (objetosReales.length > 0) {
                for (let obj of objetosReales) {
                    if (baulObjetos.length < CONFIG.MAX_BAUL) {
                        baulObjetos.push(obj);
                        addConsoleMessage(`📦 Objeto ${obj} devuelto al baúl (Zacian eliminado)`, 'move');
                    }
                }
                actualizarBadgeBaul();
            }

            tablero[zacianIndice] = null;
            zacianUnidad = null;
            zacianNivel = 0;
            debugLog("❌ Zacian eliminado del tablero (sinergia Hada perdida)");
            addConsoleMessage(`❌ Zacian eliminado del tablero (sinergia Hada perdida)`, 'info');
        }
    }

    // ============================================================
    // CREACIÓN DE ZACIAN (coste 5 visual + HP escalable)
    // ============================================================
    if (debeTenerZacian && !zacianExistente) {
        debugLog("🎀 Intentando crear Zacian...");

        // 🆕 Zacian se coloca en la columna D (D1..D5): la primera casilla
        //    libre de esa columna. Si no cabe, cae a cualquier hueco libre.
        let casillaLibre = -1;
        try {
            if (typeof getIndiceDesdeCoordenada === 'function') {
                for (let filaD = 1; filaD <= 5; filaD++) {
                    const rD = getIndiceDesdeCoordenada('D' + filaD);
                    if (rD && rD.indice >= 0 && tablero[rD.indice] === null) {
                        casillaLibre = rD.indice;
                        break;
                    }
                }
            }
        } catch (eD) { }
        if (casillaLibre === -1) casillaLibre = tablero.findIndex(cell => cell === null);

        if (casillaLibre === -1) {
            debugLog("⚠️ No hay casilla libre en el tablero para Zacian!");
            addConsoleMessage(`⚠️ No hay casilla libre en el tablero para Zacian!`, 'error');
        } else {
            debugLog("🎀 Casilla libre encontrada en índice:", casillaLibre);

            const ZACIAN_STATS = {
                1: { hp: 800,  ataque: 80,  spAttack: 30, defense: 225, spDefense: 220, attackSpeed: 0.7 },
                2: { hp: 1400, ataque: 115, spAttack: 45, defense: 225, spDefense: 220, attackSpeed: 0.85 },
                3: { hp: 2800, ataque: 185, spAttack: 70, defense: 280, spDefense: 280, attackSpeed: 1.0 }
            };
            const stats = ZACIAN_STATS[starLevel];
            const hadaCount = contarHadasEnTablero();

            let hpTotalAliados = 0;
            for (let u of tablero) {
                if (!u || u.esZacian || u.esArticuno) continue;
                hpTotalAliados += u.maxHp || 0;
            }
            const hpBonusAliados = Math.floor(hpTotalAliados * 0.25);
            const hpBonusHadas = hadaCount * 100;
            const hpFinalZacian = stats.hp + hpBonusAliados + hpBonusHadas;

            debugLog("🎀 Hadas en tablero (sin Zacian):", hadaCount);
            debugLog(`🎀 HP: ${stats.hp} base + ${hpBonusAliados} (aliados) + ${hpBonusHadas} (hadas) = ${hpFinalZacian}`);

            const zacianPokemon = {
                id: 999,
                nombre: "Zacian",
                // 🆕 3★ usa el sprite de Zacian Coronado (10188.gif)
                spriteId: starLevel >= 3 ? 10188 : 888,
                tipos: ["Hada", "Acero"],
                clase: "Atacante",
                rol: "frontline",
                hp: hpFinalZacian,
                ataque: stats.ataque,
                spAttack: stats.spAttack,
                defense: stats.defense,
                spDefense: stats.spDefense,
                attackSpeed: stats.attackSpeed,
                critRate: 0,
                critDamage: 2.0,
                startingEnergy: 0,
                energyGauge: 50,
                coste: 5,
                evolucion: null,
                esEspecial: true,
                noEquiparObjetos: true
            };

            let zacian = new Unidad(zacianPokemon, starLevel, 999, 0);
            zacian.esZacian = true;
            zacian.noEquiparObjetos = true;
            zacian.metalClaw = bonusHada.metalClaw || false;
            zacian.crowned = bonusHada.crowned || false;
            zacian.drainCrown = bonusHada.drainCrown || false;
            zacian.behemothBlade = bonusHada.behemothBlade || false;

            if (starLevel >= 2) {
                zacian.zacianMovimiento = "garra-metal";
            } else {
                zacian.zacianMovimiento = "basico";
            }

            zacian.tieneDiscoUlti = bonusHada.behemothBlade ? true : false;

            zacian.energy = zacian.pokemon.startingEnergy || 0;
            zacian.equipo = 'player';

            const hadaBonus = 1 + (hadaCount * 0.05);
            zacian.bonusAttack *= hadaBonus;
            zacian.bonusSpAttack *= hadaBonus;
            zacian.actualizarStats();
            zacian.hp = zacian.maxHp;

            if (bonusHada.drainCrown) {
                // 🆕 Corona Drenaje debe coincidir con el objeto de la tienda:
                // RoboVida +25%, Atk/AtqEsp +10%, Def/DefEsp +100 (sin HP extra).
                zacian.lifesteal = 0.25;
                zacian.bonusAttack = (zacian.bonusAttack || 1) * 1.10;
                zacian.bonusSpAttack = (zacian.bonusSpAttack || 1) * 1.10;
                zacian.bonusDefense = (zacian.bonusDefense || 0) + 100;
                zacian.bonusSpDefense = (zacian.bonusSpDefense || 0) + 100;
                zacian.actualizarStats();
                zacian.hp = zacian.maxHp;

                if (!zacian.objetos) zacian.objetos = [];
                if (!zacian.objetos.includes("Corona Drenaje")) {
                    zacian.objetos.unshift("Corona Drenaje");
                }
                if (typeof zacianObjetos !== 'undefined') {
                    zacianObjetos = [...zacian.objetos];
                }

                addConsoleMessage(`👑 Corona Drenaje equipada automáticamente a Zacian (Nivel 5 Hada)`, 'fusion');
            }

            if (bonusHada.behemothBlade) {
                if (!zacian.objetos) zacian.objetos = [];
                if (!zacian.objetos.includes("Disco Definitivo")) {
                    zacian.objetos.push("Disco Definitivo");
                }
                if (typeof zacianObjetos !== 'undefined') {
                    zacianObjetos = [...zacian.objetos];
                }

                addConsoleMessage(`💿 Disco Definitivo equipado automáticamente a Zacian (Nivel 6 Hada)`, 'fusion');
            }

            if (zacianObjetos.length > 0) {
                for (let obj of zacianObjetos) {
                    if (obj === "Corona Drenaje" || obj === "Disco Definitivo") continue;
                    if (baulObjetos.length < CONFIG.MAX_BAUL) {
                        baulObjetos.push(obj);
                        addConsoleMessage(`📦 ${obj} devuelto al baúl (Zacian no puede equipar objetos manualmente)`, 'move');
                    }
                }
                actualizarBadgeBaul();
            }

            tablero[casillaLibre] = zacian;

            zacianUnidad = zacian;
            zacianNivel = starLevel;

            debugLog(`🎀 ¡Zacian ${starLevel}★ invocado al TABLERO en casilla ${casillaLibre}!`);
            addConsoleMessage(`🎀 ¡Zacian ${starLevel}★ invocado! HP: ${stats.hp} + ${hpBonusAliados} (aliados) + ${hpBonusHadas} (hadas) = ${hpFinalZacian}`, 'fusion');

            if (typeof playPokemonCry === 'function') {
                playPokemonCry(888);
            } else {
                if (typeof playSonidoEvolucion === 'function') {
                    playSonidoEvolucion();
                }
            }

            const board = document.getElementById('playerBoard');
            if (board) {
                board.style.transition = 'box-shadow 0.5s ease, background 0.5s ease';
                board.style.boxShadow = '0 0 60px rgba(251, 191, 36, 0.4), inset 0 0 60px rgba(251, 191, 36, 0.1)';
                board.style.background = 'rgba(251, 191, 36, 0.05)';
                setTimeout(() => {
                    board.style.boxShadow = '';
                    board.style.background = '';
                }, 1500);
            }
        }
    }

    // ============================================================
    // ACTUALIZACIÓN DE ZACIAN EXISTENTE
    // ============================================================
    if (debeTenerZacian && zacianExistente) {
        debugLog("🎀 Actualizando Zacian existente...");

        const ZACIAN_STATS = {
            1: { hp: 800,  ataque: 80,  spAttack: 30, defense: 225, spDefense: 220, attackSpeed: 0.7 },
            2: { hp: 1400, ataque: 115, spAttack: 45, defense: 225, spDefense: 220, attackSpeed: 0.85 },
            3: { hp: 2800, ataque: 185, spAttack: 70, defense: 280, spDefense: 280, attackSpeed: 1.0 }
        };
        const stats = ZACIAN_STATS[starLevel];
        const hadaCount = contarHadasEnTablero();

        const nivelAnterior = zacianExistente.nivel;

        let hpTotalAliados = 0;
        for (let u of tablero) {
            if (!u || u === zacianExistente || u.esZacian || u.esArticuno) continue;
            hpTotalAliados += u.maxHp || 0;
        }
        const hpBonusAliados = Math.floor(hpTotalAliados * 0.25);
        const hpBonusHadas = hadaCount * 100;
        const hpFinalZacian = stats.hp + hpBonusAliados + hpBonusHadas;

        zacianExistente.pokemon.hp = hpFinalZacian;
        zacianExistente.pokemon.ataque = stats.ataque;
        zacianExistente.pokemon.spAttack = stats.spAttack;
        zacianExistente.pokemon.defense = stats.defense;
        zacianExistente.pokemon.spDefense = stats.spDefense;
        zacianExistente.pokemon.attackSpeed = stats.attackSpeed;
        zacianExistente.nivel = starLevel;

        zacianExistente.pokemon.tipos = ["Hada", "Acero"];
        // 🆕 3★ usa el sprite de Zacian Coronado; 1★/2★ el normal.
        zacianExistente.pokemon.spriteId = starLevel >= 3 ? 10188 : 888;

        zacianExistente.metalClaw = bonusHada.metalClaw || false;
        zacianExistente.crowned = bonusHada.crowned || false;
        zacianExistente.drainCrown = bonusHada.drainCrown || false;
        zacianExistente.behemothBlade = bonusHada.behemothBlade || false;

        if (starLevel >= 2) {
            zacianExistente.zacianMovimiento = "garra-metal";
        } else {
            zacianExistente.zacianMovimiento = "basico";
        }

        zacianExistente.tieneDiscoUlti = bonusHada.behemothBlade ? true : false;

        const hadaBonus = 1 + (hadaCount * 0.05);
        zacianExistente.bonusAttack = hadaBonus;
        zacianExistente.bonusSpAttack = hadaBonus;
        zacianExistente.bonusHp = 1;

        if (bonusHada.drainCrown) {
            // 🆕 Mismos valores que el objeto Corona Drenaje de la tienda.
            zacianExistente.lifesteal = 0.25;
            zacianExistente.bonusAttack *= 1.10;
            zacianExistente.bonusSpAttack *= 1.10;
            zacianExistente.bonusDefense = 100;
            zacianExistente.bonusSpDefense = 100;

            if (!zacianExistente.objetos) zacianExistente.objetos = [];
            if (!zacianExistente.objetos.includes("Corona Drenaje")) {
                zacianExistente.objetos.unshift("Corona Drenaje");
            }
            zacianObjetos = [...zacianExistente.objetos];
        } else {
            zacianExistente.lifesteal = 0;
            zacianExistente.bonusDefense = 0;
            zacianExistente.bonusSpDefense = 0;
            if (zacianExistente.objetos && zacianExistente.objetos.includes("Corona Drenaje")) {
                zacianExistente.objetos = zacianExistente.objetos.filter(o => o !== "Corona Drenaje");
            }
        }

        if (bonusHada.behemothBlade) {
            if (!zacianExistente.objetos) zacianExistente.objetos = [];
            if (!zacianExistente.objetos.includes("Disco Definitivo")) {
                zacianExistente.objetos.push("Disco Definitivo");
            }
            zacianObjetos = [...zacianExistente.objetos];
        } else {
            if (zacianExistente.objetos && zacianExistente.objetos.includes("Disco Definitivo")) {
                zacianExistente.objetos = zacianExistente.objetos.filter(o => o !== "Disco Definitivo");
            }
            zacianObjetos = [...(zacianExistente.objetos || [])];
        }

        zacianExistente.actualizarStats();
        // 🩹 Entre rondas Zacian debe empezar al máximo, como el resto del
        // equipo. Antes conservaba el daño del combate anterior y aparecía
        // a media vida en la ronda siguiente.
        zacianExistente.hp = zacianExistente.maxHp;

        zacianUnidad = zacianExistente;
        zacianNivel = starLevel;

        if (nivelAnterior !== starLevel) {
            debugLog(`🎀 Zacian actualizado a ${starLevel}★ (${hadaCount} Hadas activas)`);
            addConsoleMessage(`🎀 Zacian actualizado a ${starLevel}★ — HP ${stats.hp} + ${hpBonusAliados} (aliados) + ${hpBonusHadas} (hadas) = ${hpFinalZacian}`, 'info');
        }
    }

    // ============================================================
    // 🆕 FIX #40: Guardar delta de objetos ANTES de resetear
    // ============================================================
    const _bonusObjetosGuardados = new Map();
    for (let unit of tablero) {
        if (!unit) continue;
        if (unit.esZacian) continue;
        if (unit.esArticuno) continue;
        _bonusObjetosGuardados.set(unit, _guardarBonusObjetos(unit));
    }

    // ============================================================
    // Resetear flags de sinergia (no de objetos) y neutralizar
    // ============================================================
    for (let unit of tablero) {
        if (unit) {
            if (unit.esZacian) continue;
            if (unit.esArticuno) continue;

            let objetosGuardados = {
                lifesteal: unit.lifesteal || 0,
                extraMoveGauge: unit.extraMoveGauge || 0,
                regenPercent: unit.regenPercent || 0,
                escudoPorcentaje: unit.escudoPorcentaje,
                escudoIntervalo: unit.escudoIntervalo,
                escudoDuracion: unit.escudoDuracion,
                escudoTimer: unit.escudoTimer || 0,
                escudoActivo: unit.escudoActivo || false,
                cargaGolpes: unit.cargaGolpes,
                cargaDaño: unit.cargaDaño,
                golpesAcumulados: unit.golpesAcumulados || 0,
                cargaActiva: unit.cargaActiva || false,
                maldicionDaño: unit.maldicionDaño,
                maldicionCuracion: unit.maldicionCuracion,
                maldicionRadio: unit.maldicionRadio,
                reduccionDañoPorHP: unit.reduccionDañoPorHP || false,
                reduccionMaxima: unit.reduccionMaxima || 0.30,
                reduceDefense: unit.reduceDefense,
                reduceSpDefense: unit.reduceSpDefense,
                duracionReduccion: unit.duracionReduccion || 3,
                regenPorSegundo: unit.regenPorSegundo,
                regenIntervalo: unit.regenIntervalo || 3,
                regenTimer: unit.regenTimer || 0,
                expExtraDerrota: unit.expExtraDerrota,
                metronomoPorAtaque: unit.metronomoPorAtaque,
                metronomoMaximo: unit.metronomoMaximo || 20,
                metronomoStacks: unit.metronomoStacks || 0,
                dañoPorcentajeMaxHP: unit.dañoPorcentajeMaxHP,
                dañoMaxHPIntervalo: unit.dañoMaxHPIntervalo || 0.3,
                movimientoInicial: unit.movimientoInicial || false,
                iraDaño: unit.iraDaño,
                iraVelocidad: unit.iraVelocidad || 0.20,
                iraActiva: unit.iraActiva || false,
                iraAliadosCaidos: unit.iraAliadosCaidos || 0,
                comboAtaques: unit.comboAtaques,
                comboVelocidad: unit.comboVelocidad || 0.50,
                comboDuracion: unit.comboDuracion || 6,
                comboContador: unit.comboContador || 0,
                comboActivo: unit.comboActivo || false,
                comboTimer: unit.comboTimer || 0,
                velocidadVsEscudo: unit.velocidadVsEscudo,
                curacionEscudoBonus: unit.curacionEscudoBonus,
                dañoReflejo: unit.dañoReflejo,
                reflejoIntervalo: unit.reflejoIntervalo || 1,
                reflejoTimer: unit.reflejoTimer || 0,
                invulnerablePorcentaje: unit.invulnerablePorcentaje,
                invulnerableDuracion: unit.invulnerableDuracion || 2.5,
                invulnerableActivo: unit.invulnerableActivo || false,
                invulnerableUsado: unit.invulnerableUsado || false,
                debilidadStack: unit.debilidadStack,
                debilidadMaxStacks: unit.debilidadMaxStacks || 5,
                debilidadDuracion: unit.debilidadDuracion || 4,
                debilidadStacks: unit.debilidadStacks || 0,
                debilidadTimer: unit.debilidadTimer || 0,
                inmuneImpedimentos: unit.inmuneImpedimentos || false,
                monedaExtra: unit.monedaExtra,
                objetos: unit.objetos ? [...unit.objetos] : [],
                tieneChip: unit.tieneChip || false,
                bonusTipo: unit.bonusTipo,
                bonusTipoExtra: unit.bonusTipoExtra || 1,
                focusActivo: unit.focusActivo || false
            };

            _resetearBonusNeutro(unit);

            unit.meteorShower = false;
            unit.burnRate = 0;
            unit.critGuaranteed = false;
            unit.areaDamage = false;
            unit.hasLastStand = false;
            unit.regenPercent = 0;
            unit.revivePoints = 0;
            unit.maxHpDamage = 0;
            unit.moveMaxHpDamage = 0;
            unit.grassyField = false;
            unit.giantWave = false;
            unit.giantWaveBoosted = false;
            unit.cleanse = false;
            unit.poisonInfinite = false;
            unit.poisonStackable = false;
            unit.poisonDamageMultiplier = 1;
            unit.badlyPoison = false;
            unit.badlyPoisonDamage = 0;
            unit.fixedDamage = false;
            unit.fearAura = false;
            unit.fearAuraAttackBonus = 0;
            unit.frostDamageBonus = 0;
            unit.shockStacksBonus = 0;
            unit.shockParalysis = 0;
            unit.windBarrierActive = false;
            unit.windGustActive = false;
            unit.whirlwindActive = false;
            unit.ghostPermanent = false;
            unit.ghostTimer = 0;
            unit.moveDamageStacks = 0;
            unit.moveDamageMaxStacks = 10;
            unit.psychicMoveDamageBonus = 1;
            unit.psiquicoMovimientoInicial = false;
            unit.energyPerSecond = 0;
            unit.inmuneImpedimentos = false;

            unit.lifesteal = objetosGuardados.lifesteal || 0;
            unit.extraMoveGauge = objetosGuardados.extraMoveGauge || 0;
            unit.regenPercent = objetosGuardados.regenPercent || 0;
            unit.escudoPorcentaje = objetosGuardados.escudoPorcentaje;
            unit.escudoIntervalo = objetosGuardados.escudoIntervalo;
            unit.escudoDuracion = objetosGuardados.escudoDuracion;
            unit.escudoTimer = objetosGuardados.escudoTimer || 0;
            unit.escudoActivo = objetosGuardados.escudoActivo || false;
            unit.cargaGolpes = objetosGuardados.cargaGolpes;
            unit.cargaDaño = objetosGuardados.cargaDaño;
            unit.golpesAcumulados = objetosGuardados.golpesAcumulados || 0;
            unit.cargaActiva = objetosGuardados.cargaActiva || false;
            unit.maldicionDaño = objetosGuardados.maldicionDaño;
            unit.maldicionCuracion = objetosGuardados.maldicionCuracion;
            unit.maldicionRadio = objetosGuardados.maldicionRadio;
            unit.reduccionDañoPorHP = objetosGuardados.reduccionDañoPorHP || false;
            unit.reduccionMaxima = objetosGuardados.reduccionMaxima || 0.30;
            unit.reduceDefense = objetosGuardados.reduceDefense;
            unit.reduceSpDefense = objetosGuardados.reduceSpDefense;
            unit.duracionReduccion = objetosGuardados.duracionReduccion || 3;
            unit.regenPorSegundo = objetosGuardados.regenPorSegundo;
            unit.regenIntervalo = objetosGuardados.regenIntervalo || 3;
            unit.regenTimer = objetosGuardados.regenTimer || 0;
            unit.expExtraDerrota = objetosGuardados.expExtraDerrota;
            unit.metronomoPorAtaque = objetosGuardados.metronomoPorAtaque;
            unit.metronomoMaximo = objetosGuardados.metronomoMaximo || 20;
            unit.metronomoStacks = objetosGuardados.metronomoStacks || 0;
            unit.dañoPorcentajeMaxHP = objetosGuardados.dañoPorcentajeMaxHP;
            unit.dañoMaxHPIntervalo = objetosGuardados.dañoMaxHPIntervalo || 0.3;
            unit.movimientoInicial = objetosGuardados.movimientoInicial || false;
            unit.iraDaño = objetosGuardados.iraDaño;
            unit.iraVelocidad = objetosGuardados.iraVelocidad || 0.20;
            unit.iraActiva = objetosGuardados.iraActiva || false;
            unit.iraAliadosCaidos = objetosGuardados.iraAliadosCaidos || 0;
            unit.comboAtaques = objetosGuardados.comboAtaques;
            unit.comboVelocidad = objetosGuardados.comboVelocidad || 0.50;
            unit.comboDuracion = objetosGuardados.comboDuracion || 6;
            unit.comboContador = objetosGuardados.comboContador || 0;
            unit.comboActivo = objetosGuardados.comboActivo || false;
            unit.comboTimer = objetosGuardados.comboTimer || 0;
            unit.velocidadVsEscudo = objetosGuardados.velocidadVsEscudo;
            unit.curacionEscudoBonus = objetosGuardados.curacionEscudoBonus;
            unit.dañoReflejo = objetosGuardados.dañoReflejo;
            unit.reflejoIntervalo = objetosGuardados.reflejoIntervalo || 1;
            unit.reflejoTimer = objetosGuardados.reflejoTimer || 0;
            unit.invulnerablePorcentaje = objetosGuardados.invulnerablePorcentaje;
            unit.invulnerableDuracion = objetosGuardados.invulnerableDuracion || 2.5;
            unit.invulnerableActivo = objetosGuardados.invulnerableActivo || false;
            unit.invulnerableUsado = objetosGuardados.invulnerableUsado || false;
            unit.debilidadStack = objetosGuardados.debilidadStack;
            unit.debilidadMaxStacks = objetosGuardados.debilidadMaxStacks || 5;
            unit.debilidadDuracion = objetosGuardados.debilidadDuracion || 4;
            unit.debilidadStacks = objetosGuardados.debilidadStacks || 0;
            unit.debilidadTimer = objetosGuardados.debilidadTimer || 0;
            unit.inmuneImpedimentos = _inmunidadPorObjetos(unit);
            unit.monedaExtra = objetosGuardados.monedaExtra;
            if (objetosGuardados.objetos.length > 0) {
                unit.objetos = [...objetosGuardados.objetos];
            }
            unit.tieneChip = objetosGuardados.tieneChip || false;
            unit.bonusTipo = objetosGuardados.bonusTipo;
            unit.bonusTipoExtra = objetosGuardados.bonusTipoExtra || 1;
            unit.focusActivo = objetosGuardados.focusActivo || false;

            // 🆕 FIX #40: restaurar SOLO el delta de objetos
            _restaurarBonusObjetos(unit, _bonusObjetosGuardados.get(unit));
        }
    }

    // ============================================================
    // 🆕 FIX #40: aplicar sinergias SUMANDO sobre el delta de objetos
    // ============================================================
    for (let unit of tablero) {
        if (unit) {
            if (unit.esZacian) continue;
            if (unit.esArticuno) continue;

            for (let tipo of unit.pokemon.tipos) {
                if (sinergias.types[tipo]) {
                    let bonus = sinergias.types[tipo].bonus;
                    // ⚠️ Siniestro NO da bonus propios: sus attackPercent /
                    // defenseReduction son la PENALIZACIÓN al rival, no un buff.
                    // Antes se aplicaban aquí como mejora (+8/12/15% de Atk a
                    // tus propios Siniestro) además de restarse al enemigo.
                    // Roca tampoco: su +320 Def.Esp. va a TODOS los aliados
                    // (se aplica después del bucle, una sola vez).
                    if (tipo !== "Siniestro" && tipo !== "Dragón" && tipo !== "Roca") {
                        let bonusUnidad = bonus;
                        if (tipo === "Psíquico" && bonus.extraMoveGauge) {
                            // 🧠 La energía Psíquica va POR SEGUNDO a TODOS los
                            // aliados (energyPerSecond), no por ataque. Se quita
                            // aquí para que no se aplique dos veces.
                            bonusUnidad = Object.assign({}, bonus);
                            delete bonusUnidad.extraMoveGauge;
                        }
                        unit.aplicarBonus(bonusUnidad);
                    }
                    // 🧠 Nivel 5+: los Pokémon Psíquicos empiezan con el
                    // movimiento listo (se consume al inicio del combate).
                    if (tipo === "Psíquico" && bonus.moveAtStart) {
                        unit.psiquicoMovimientoInicial = true;
                    }

                    if (tipo === "Siniestro" && nivelSiniestro >= 2) {
                        // ⚠️ El bonus de Aura de Miedo se guarda SOLO en
                        // `fearAuraAttackBonus`: `Unidad.actualizarStats()` ya lo
                        // aplica multiplicando por (1 + fearAttackBonus).
                        // Antes se multiplicaba además `bonusAttack`/`bonusSpAttack`
                        // aquí, así que el bonus se aplicaba DOS veces (con 60%
                        // de stacks el aumento real era +156% en vez de +60%).
                        unit.fearAura = true;
                        unit.fearAuraAttackBonus = fearBonus;
                    }
                    if (tipo === "Eléctrico" && bonus.shockStacks) {
                        unit.shockStacksBonus = bonus.shockStacks;
                        unit.shockDamageMultiplier = bonus.shockDamageMultiplier || 1;
                    }
                    if (tipo === "Fantasma") {
                        unit.ghostPermanent = bonus.ghostPermanent || false;
                        unit.ghostBonuses = {
                            attackSpeed: bonus.ghostAttackSpeed || 0,
                            attackPercent: bonus.ghostAttackPercent || 0,
                            spAttackPercent: bonus.ghostSpAttackPercent || 0,
                            damageReduction: bonus.ghostDamageReduction || 0
                        };
                        unit.ghostActivationTime = bonus.ghostActivationTime || 2;
                        unit.ghostIntervalo = bonus.ghostIntervalo || 0;
                    }
                    if (tipo === "Hielo" && bonus.frostDamage) {
                        unit.frostDamageBonus = bonus.frostDamage;
                        unit.frostReduceStats = bonus.frostReduceStats || false;
                    }
                    if (tipo === "Acero" && bonus.inmuneImpedimentos) {
                        unit.inmuneImpedimentos = true;
                    }
                    if (tipo === "Veneno" && bonus.poisonInfinite) {
                        unit.poisonInfinite = true;
                        unit.poisonStackable = bonus.poisonStackable || false;
                        unit.poisonDamageMultiplier = bonus.poisonDamageMultiplier || 1;
                    }
                }
            }
            if (unit.pokemon.clase && sinergias.classes[unit.pokemon.clase]) {
                unit.aplicarBonus(sinergias.classes[unit.pokemon.clase].bonus);
            }
            // 🐉 Dragón: +Vel. de Ataque a TODOS los aliados, no solo a los Dragón.
            if (dragonBonus && dragonBonus.attackSpeedPercent) {
                unit.bonusAttackSpeed *= (1 + dragonBonus.attackSpeedPercent);
            }
            // 👻 Si sigue en estado Fantasma, reaplicar sus bonus tras el reset
            if (unit.ghostState && unit.ghostBonuses) {
                const _gb = unit.ghostBonuses;
                unit.bonusAttackSpeed *= (1 + (_gb.attackSpeed || 0));
                unit.bonusAttack *= (1 + (_gb.attackPercent || 0));
                unit.bonusSpAttack *= (1 + (_gb.spAttackPercent || 0));
                unit.bonusDamageReduction *= (1 - Math.min(_gb.damageReduction || 0, 0.95));
            }
            unit.actualizarStats();
        }
    }

    // 🌿 Planta nivel 6: Campo de Hierba -> todos los aliados del lado
    // curan un 4% de su HP máximo por segundo (además de su regeneración).
    try {
        const plantaJugador = sinergias.types["Planta"];
        const campoJugador = !!(plantaJugador && plantaJugador.bonus && plantaJugador.bonus.grassyField);
        for (let u of tablero) {
            if (!u) continue;
            u.grassyFieldHeal = campoJugador ? 0.04 : 0;
        }
    } catch (e) { }

    // 🪨 Roca: +320 Def. Esp. a TODOS los aliados (no solo a los Roca).
    try {
        const rocaJugador = sinergias.types["Roca"];
        if (rocaJugador && rocaJugador.bonus && rocaJugador.bonus.spDefense) {
            for (let u of tablero) {
                if (!u) continue;
                u.bonusSpDefense += rocaJugador.bonus.spDefense;
                u.actualizarStats();
            }
        }
    } catch (e) { }

    // 🧠 Psíquico: energía extra POR SEGUNDO para TODOS los aliados
    // (no solo los Psíquicos), como dice la carta.
    const psiquicoJugador = sinergias.types["Psíquico"];
    const energiaPsiquicaJugador = (psiquicoJugador && psiquicoJugador.bonus && psiquicoJugador.bonus.extraMoveGauge)
        ? psiquicoJugador.bonus.extraMoveGauge : 0;
    for (let u of tablero) {
        if (!u) continue;
        u.energyPerSecond = energiaPsiquicaJugador;
    }

    // ============================================================
    // AURA DE MIEDO (Siniestro) sobre enemigos
    // 🆕 v14: la penalización se guarda en campos de la unidad
    // (fearReduction*) y la aplica Unidad.actualizarStats(). Antes se
    // mutaba bonusAttack/Defense y se "restauraba" con un _ataqueOriginal
    // que se quedaba obsoleto al cambiar objetos, y que además se perdía
    // en cada aplicarSinergiasEnemigo posterior.
    // ============================================================
    if (nivelSiniestro >= 2) {
        // 🆕 FIX v13: sincronizar AMBOS stacks con el panel
        window.fearAuraStacks = (typeof fearAuraStacks === 'number') ? fearAuraStacks : 0;
        window.enemyFearAuraStacks = (typeof window.enemyFearAuraStacks === 'number') ? window.enemyFearAuraStacks : 0;

        _aplicarAuraMiedoSobreUnidades(enemyBoard, sinergias.types["Siniestro"].bonus);
    } else {
        // 🆕 Si el jugador NO tiene Siniestro ≥ 2, resetear SOLO sus
        // stacks (los del rival son independientes y no deben borrarse).
        fearAuraStacks = 0;
        window.fearAuraStacks = 0;
        // 🆕 y quitar la penalización que el Aura pudiera haber dejado puesta
        _aplicarAuraMiedoSobreUnidades(enemyBoard, null);
    }

    // ============================================================
    // ARTICUNO (Hielo 6) - jugador
    // ============================================================
    const hieloSinergia = sinergias.types["Hielo"];
    if (hieloSinergia && hieloSinergia.bonus && hieloSinergia.bonus.articunoBlizzard) {
        // ❄️ Articuno ya no se invoca en preparación: aparece a los 10s del
        // combate (iniciarTimerArticuno / actualizarArticunoTimer).
    } else {
        if (typeof articunoUnidad !== 'undefined' && articunoUnidad && articunoVisible) {
            if (typeof quitarArticunoDelTablero === 'function') {
                quitarArticunoDelTablero();
            }
            articunoUnidad = null;
            articunoVisible = false;
            articunoTimer = 0;
            articunoActivado = false;
            if (typeof articunoContainer !== 'undefined' && articunoContainer) {
                articunoContainer.style.display = 'none';
            }
            addConsoleMessage(`❄️ Articuno desaparece (sinergia Hielo < 6)`, 'info');
        }
    }

    mostrarSinergiasConChips('playerSinergiasTitulo');

    return sinergias;
}

// ============================================================
// GET SINERGIAS ACTIVAS ENEMIGO
// ============================================================
function getSinergiasActivasEnemigo() {
    let tipoCount = {}, claseCount = {}, familiasProcesadas = new Set();
    let bonusChips = {};

    for (let u of enemyBoard) {
        if (!u) continue;
        if (u.esZacian) continue;
        if (u.esArticuno) continue;

        let familia = getFamiliaEvolutiva(u.pokemon);
        if (!familia || familiasProcesadas.has(familia)) continue;
        familiasProcesadas.add(familia);
        for (let tipo of u.pokemon.tipos) {
            tipoCount[tipo] = (tipoCount[tipo] || 0) + 1;
        }
        let clase = u.pokemon.clase;
        claseCount[clase] = (claseCount[clase] || 0) + 1;
    }

    for (let u of enemyBoard) {
        if (!u) continue;
        if (u.esZacian) continue;
        if (u.esArticuno) continue;
        if (u.objetos && u.objetos.length > 0) {
            for (let objNombre of u.objetos) {
                const objeto = OBJETOS[objNombre];
                if (objeto && objeto.efecto && objeto.efecto.tipoBonus) {
                    const tipoBonus = objeto.efecto.tipoBonus;
                    const bonusExtra = objeto.efecto.bonusExtra || 1;
                    if (!bonusChips[tipoBonus]) bonusChips[tipoBonus] = 0;
                    bonusChips[tipoBonus] += bonusExtra;
                }
            }
        }
    }

    for (let tipo in bonusChips) {
        if (tipoCount[tipo] !== undefined) {
            tipoCount[tipo] += bonusChips[tipo];
        }
    }

    let activas = { types: {}, classes: {} };

    for (let tipo in tipoCount) {
        let count = tipoCount[tipo];
        let synergy = TYPE_SYNERGIES[tipo];
        if (synergy) {
            let niveles = Object.keys(synergy).map(Number).sort((a, b) => b - a);
            for (let nivel of niveles) {
                if (count >= nivel) {
                    activas.types[tipo] = { nivel, bonus: synergy[nivel] };
                    break;
                }
            }
        }
    }

    for (let clase in claseCount) {
        let count = claseCount[clase];
        let synergy = CLASS_SYNERGIES[clase];
        if (synergy) {
            let niveles = Object.keys(synergy).map(Number).sort((a, b) => b - a);
            for (let nivel of niveles) {
                if (count >= nivel) {
                    activas.classes[clase] = { nivel, bonus: synergy[nivel] };
                    break;
                }
            }
        }
    }

    return activas;
}

// ============================================================
// APLICAR SINERGIAS - ENEMIGO
// ============================================================
function aplicarSinergiasEnemigo() {
    let sinergias = getSinergiasActivasEnemigo();

    // 🆕 Nivel de Siniestro del rival y bonus por sus stacks de Aura de Miedo.
    // Antes el Aura del rival no hacía nada: no daba bonus a sus Pokémon
    // Siniestro ni penalizaba a los del jugador.
    const nivelSiniestroEnemigo = (sinergias.types && sinergias.types["Siniestro"])
        ? sinergias.types["Siniestro"].nivel : 0;
    const fearBonusEnemigo = (nivelSiniestroEnemigo >= 2 && typeof calcularFearAuraBonus === 'function')
        ? calcularFearAuraBonus(window.enemyFearAuraStacks || 0)
        : 0;
    // 🐉 Dragón enemigo: también afecta a TODOS sus aliados.
    const dragonBonusEnemigo = (sinergias.types && sinergias.types["Dragón"])
        ? sinergias.types["Dragón"].bonus : null;

    for (let unit of enemyBoard) {
        if (!unit) continue;
        unit._slowBase = undefined;
        unit._slowsActivos = 0;
    }

    // 🆕 FIX #40: Guardar delta de objetos ANTES de resetear (enemigo)
    const _bonusObjetosGuardadosEnemigo = new Map();
    for (let unit of enemyBoard) {
        if (!unit) continue;
        _bonusObjetosGuardadosEnemigo.set(unit, _guardarBonusObjetos(unit));
    }

    // ============================================================
    // Resetear flags de sinergia y neutralizar bonus
    // ============================================================
    for (let unit of enemyBoard) {
        if (unit) {
            let objetosGuardados = {
                lifesteal: unit.lifesteal || 0,
                extraMoveGauge: unit.extraMoveGauge || 0,
                regenPercent: unit.regenPercent || 0,
                escudoPorcentaje: unit.escudoPorcentaje,
                escudoIntervalo: unit.escudoIntervalo,
                escudoDuracion: unit.escudoDuracion,
                escudoTimer: unit.escudoTimer || 0,
                escudoActivo: unit.escudoActivo || false,
                cargaGolpes: unit.cargaGolpes,
                cargaDaño: unit.cargaDaño,
                golpesAcumulados: unit.golpesAcumulados || 0,
                cargaActiva: unit.cargaActiva || false,
                maldicionDaño: unit.maldicionDaño,
                maldicionCuracion: unit.maldicionCuracion,
                maldicionRadio: unit.maldicionRadio,
                reduccionDañoPorHP: unit.reduccionDañoPorHP || false,
                reduccionMaxima: unit.reduccionMaxima || 0.30,
                reduceDefense: unit.reduceDefense,
                reduceSpDefense: unit.reduceSpDefense,
                duracionReduccion: unit.duracionReduccion || 3,
                regenPorSegundo: unit.regenPorSegundo,
                regenIntervalo: unit.regenIntervalo || 3,
                regenTimer: unit.regenTimer || 0,
                expExtraDerrota: unit.expExtraDerrota,
                metronomoPorAtaque: unit.metronomoPorAtaque,
                metronomoMaximo: unit.metronomoMaximo || 20,
                metronomoStacks: unit.metronomoStacks || 0,
                dañoPorcentajeMaxHP: unit.dañoPorcentajeMaxHP,
                dañoMaxHPIntervalo: unit.dañoMaxHPIntervalo || 0.3,
                movimientoInicial: unit.movimientoInicial || false,
                iraDaño: unit.iraDaño,
                iraVelocidad: unit.iraVelocidad || 0.20,
                iraActiva: unit.iraActiva || false,
                iraAliadosCaidos: unit.iraAliadosCaidos || 0,
                comboAtaques: unit.comboAtaques,
                comboVelocidad: unit.comboVelocidad || 0.50,
                comboDuracion: unit.comboDuracion || 6,
                comboContador: unit.comboContador || 0,
                comboActivo: unit.comboActivo || false,
                comboTimer: unit.comboTimer || 0,
                velocidadVsEscudo: unit.velocidadVsEscudo,
                curacionEscudoBonus: unit.curacionEscudoBonus,
                dañoReflejo: unit.dañoReflejo,
                reflejoIntervalo: unit.reflejoIntervalo || 1,
                reflejoTimer: unit.reflejoTimer || 0,
                invulnerablePorcentaje: unit.invulnerablePorcentaje,
                invulnerableDuracion: unit.invulnerableDuracion || 2.5,
                invulnerableActivo: unit.invulnerableActivo || false,
                invulnerableUsado: unit.invulnerableUsado || false,
                debilidadStack: unit.debilidadStack,
                debilidadMaxStacks: unit.debilidadMaxStacks || 5,
                debilidadDuracion: unit.debilidadDuracion || 4,
                debilidadStacks: unit.debilidadStacks || 0,
                debilidadTimer: unit.debilidadTimer || 0,
                inmuneImpedimentos: unit.inmuneImpedimentos || false,
                monedaExtra: unit.monedaExtra,
                objetos: unit.objetos ? [...unit.objetos] : [],
                tieneChip: unit.tieneChip || false,
                bonusTipo: unit.bonusTipo,
                bonusTipoExtra: unit.bonusTipoExtra || 1,
                focusActivo: unit.focusActivo || false
            };

            _resetearBonusNeutro(unit);

            unit.meteorShower = false;
            unit.burnRate = 0;
            unit.critGuaranteed = false;
            unit.areaDamage = false;
            unit.hasLastStand = false;
            unit.regenPercent = 0;
            unit.revivePoints = 0;
            unit.maxHpDamage = 0;
            unit.moveMaxHpDamage = 0;
            unit.grassyField = false;
            unit.giantWave = false;
            unit.giantWaveBoosted = false;
            unit.cleanse = false;
            unit.poisonInfinite = false;
            unit.poisonStackable = false;
            unit.poisonDamageMultiplier = 1;
            unit.badlyPoison = false;
            unit.badlyPoisonDamage = 0;
            unit.fixedDamage = false;
            unit.frostDamageBonus = 0;
            unit.shockStacksBonus = 0;
            unit.shockParalysis = 0;
            unit.moveDamageStacks = 0;
            unit.moveDamageMaxStacks = 10;
            unit.psychicMoveDamageBonus = 1;
            unit.psiquicoMovimientoInicial = false;
            unit.energyPerSecond = 0;
            unit.ghostPermanent = false;
            unit.ghostBonuses = { attackSpeed: 0, attackPercent: 0, spAttackPercent: 0, damageReduction: 0 };
            unit.fearAura = false;
            unit.fearAuraAttackBonus = 0;
            unit.inmuneImpedimentos = false;

            unit.lifesteal = objetosGuardados.lifesteal || 0;
            unit.extraMoveGauge = objetosGuardados.extraMoveGauge || 0;
            unit.regenPercent = objetosGuardados.regenPercent || 0;
            unit.escudoPorcentaje = objetosGuardados.escudoPorcentaje;
            unit.escudoIntervalo = objetosGuardados.escudoIntervalo;
            unit.escudoDuracion = objetosGuardados.escudoDuracion;
            unit.escudoTimer = objetosGuardados.escudoTimer || 0;
            unit.escudoActivo = objetosGuardados.escudoActivo || false;
            unit.cargaGolpes = objetosGuardados.cargaGolpes;
            unit.cargaDaño = objetosGuardados.cargaDaño;
            unit.golpesAcumulados = objetosGuardados.golpesAcumulados || 0;
            unit.cargaActiva = objetosGuardados.cargaActiva || false;
            unit.maldicionDaño = objetosGuardados.maldicionDaño;
            unit.maldicionCuracion = objetosGuardados.maldicionCuracion;
            unit.maldicionRadio = objetosGuardados.maldicionRadio;
            unit.reduccionDañoPorHP = objetosGuardados.reduccionDañoPorHP || false;
            unit.reduccionMaxima = objetosGuardados.reduccionMaxima || 0.30;
            unit.reduceDefense = objetosGuardados.reduceDefense;
            unit.reduceSpDefense = objetosGuardados.reduceSpDefense;
            unit.duracionReduccion = objetosGuardados.duracionReduccion || 3;
            unit.regenPorSegundo = objetosGuardados.regenPorSegundo;
            unit.regenIntervalo = objetosGuardados.regenIntervalo || 3;
            unit.regenTimer = objetosGuardados.regenTimer || 0;
            unit.expExtraDerrota = objetosGuardados.expExtraDerrota;
            unit.metronomoPorAtaque = objetosGuardados.metronomoPorAtaque;
            unit.metronomoMaximo = objetosGuardados.metronomoMaximo || 20;
            unit.metronomoStacks = objetosGuardados.metronomoStacks || 0;
            unit.dañoPorcentajeMaxHP = objetosGuardados.dañoPorcentajeMaxHP;
            unit.dañoMaxHPIntervalo = objetosGuardados.dañoMaxHPIntervalo || 0.3;
            unit.movimientoInicial = objetosGuardados.movimientoInicial || false;
            unit.iraDaño = objetosGuardados.iraDaño;
            unit.iraVelocidad = objetosGuardados.iraVelocidad || 0.20;
            unit.iraActiva = objetosGuardados.iraActiva || false;
            unit.iraAliadosCaidos = objetosGuardados.iraAliadosCaidos || 0;
            unit.comboAtaques = objetosGuardados.comboAtaques;
            unit.comboVelocidad = objetosGuardados.comboVelocidad || 0.50;
            unit.comboDuracion = objetosGuardados.comboDuracion || 6;
            unit.comboContador = objetosGuardados.comboContador || 0;
            unit.comboActivo = objetosGuardados.comboActivo || false;
            unit.comboTimer = objetosGuardados.comboTimer || 0;
            unit.velocidadVsEscudo = objetosGuardados.velocidadVsEscudo;
            unit.curacionEscudoBonus = objetosGuardados.curacionEscudoBonus;
            unit.dañoReflejo = objetosGuardados.dañoReflejo;
            unit.reflejoIntervalo = objetosGuardados.reflejoIntervalo || 1;
            unit.reflejoTimer = objetosGuardados.reflejoTimer || 0;
            unit.invulnerablePorcentaje = objetosGuardados.invulnerablePorcentaje;
            unit.invulnerableDuracion = objetosGuardados.invulnerableDuracion || 2.5;
            unit.invulnerableActivo = objetosGuardados.invulnerableActivo || false;
            unit.invulnerableUsado = objetosGuardados.invulnerableUsado || false;
            unit.debilidadStack = objetosGuardados.debilidadStack;
            unit.debilidadMaxStacks = objetosGuardados.debilidadMaxStacks || 5;
            unit.debilidadDuracion = objetosGuardados.debilidadDuracion || 4;
            unit.debilidadStacks = objetosGuardados.debilidadStacks || 0;
            unit.debilidadTimer = objetosGuardados.debilidadTimer || 0;
            unit.inmuneImpedimentos = _inmunidadPorObjetos(unit);
            unit.monedaExtra = objetosGuardados.monedaExtra;
            if (objetosGuardados.objetos.length > 0) {
                unit.objetos = [...objetosGuardados.objetos];
            }
            unit.tieneChip = objetosGuardados.tieneChip || false;
            unit.bonusTipo = objetosGuardados.bonusTipo;
            unit.bonusTipoExtra = objetosGuardados.bonusTipoExtra || 1;
            unit.focusActivo = objetosGuardados.focusActivo || false;

            // 🆕 FIX #40: restaurar SOLO el delta de objetos
            _restaurarBonusObjetos(unit, _bonusObjetosGuardadosEnemigo.get(unit));
        }
    }

    // ============================================================
    // Aplicar sinergias SUMANDO sobre el delta de objetos
    // ============================================================
    for (let unit of enemyBoard) {
        if (unit) {
            for (let tipo of unit.pokemon.tipos) {
                if (sinergias.types[tipo]) {
                    let bonus = sinergias.types[tipo].bonus;
                    // ⚠️ Igual que en el jugador: Siniestro no da bonus propios.
                    if (tipo !== "Siniestro" && tipo !== "Dragón" && tipo !== "Roca") {
                        let bonusUnidad = bonus;
                        if (tipo === "Psíquico" && bonus.extraMoveGauge) {
                            // 🧠 Energía Psíquica por segundo a todos los aliados.
                            bonusUnidad = Object.assign({}, bonus);
                            delete bonusUnidad.extraMoveGauge;
                        }
                        unit.aplicarBonus(bonusUnidad);
                    }
                    if (tipo === "Psíquico" && bonus.moveAtStart) {
                        unit.psiquicoMovimientoInicial = true;
                    }

                    if (tipo === "Siniestro" && nivelSiniestroEnemigo >= 2) {
                        // 🆕 El rival también recibe su propio bonus de Aura de
                        // Miedo. Se guarda en fearAuraAttackBonus y lo aplica
                        // Unidad.actualizarStats() (no multiplicar bonusAttack).
                        unit.fearAura = true;
                        unit.fearAuraAttackBonus = fearBonusEnemigo;
                    }
                    if (tipo === "Eléctrico" && bonus.shockStacks) {
                        unit.shockStacksBonus = bonus.shockStacks;
                        unit.shockDamageMultiplier = bonus.shockDamageMultiplier || 1;
                    }
                    if (tipo === "Fantasma") {
                        unit.ghostPermanent = bonus.ghostPermanent || false;
                        unit.ghostBonuses = {
                            attackSpeed: bonus.ghostAttackSpeed || 0,
                            attackPercent: bonus.ghostAttackPercent || 0,
                            spAttackPercent: bonus.ghostSpAttackPercent || 0,
                            damageReduction: bonus.ghostDamageReduction || 0
                        };
                        unit.ghostActivationTime = bonus.ghostActivationTime || 2;
                        unit.ghostIntervalo = bonus.ghostIntervalo || 0;
                    }
                    if (tipo === "Hielo" && bonus.frostDamage) {
                        unit.frostDamageBonus = bonus.frostDamage;
                        unit.frostReduceStats = bonus.frostReduceStats || false;
                    }
                    if (tipo === "Acero" && bonus.inmuneImpedimentos) {
                        unit.inmuneImpedimentos = true;
                    }
                    if (tipo === "Veneno" && bonus.poisonInfinite) {
                        unit.poisonInfinite = true;
                        unit.poisonStackable = bonus.poisonStackable || false;
                        unit.poisonDamageMultiplier = bonus.poisonDamageMultiplier || 1;
                    }
                }
            }
            if (unit.pokemon.clase && sinergias.classes[unit.pokemon.clase]) {
                unit.aplicarBonus(sinergias.classes[unit.pokemon.clase].bonus);
            }
            // 🐉 Dragón: +Vel. de Ataque a TODOS los aliados, no solo a los Dragón.
            if (dragonBonusEnemigo && dragonBonusEnemigo.attackSpeedPercent) {
                unit.bonusAttackSpeed *= (1 + dragonBonusEnemigo.attackSpeedPercent);
            }
            // 👻 Si sigue en estado Fantasma, reaplicar sus bonus tras el reset
            if (unit.ghostState && unit.ghostBonuses) {
                const _gb = unit.ghostBonuses;
                unit.bonusAttackSpeed *= (1 + (_gb.attackSpeed || 0));
                unit.bonusAttack *= (1 + (_gb.attackPercent || 0));
                unit.bonusSpAttack *= (1 + (_gb.spAttackPercent || 0));
                unit.bonusDamageReduction *= (1 - Math.min(_gb.damageReduction || 0, 0.95));
            }
            unit.actualizarStats();
        }
    }

    // 🌿 Planta nivel 6 del rival: mismo Campo de Hierba (4% HP máx/s).
    try {
        const plantaEnemigo = sinergias.types["Planta"];
        const campoEnemigo = !!(plantaEnemigo && plantaEnemigo.bonus && plantaEnemigo.bonus.grassyField);
        for (let u of enemyBoard) {
            if (!u) continue;
            u.grassyFieldHeal = campoEnemigo ? 0.04 : 0;
        }
    } catch (e) { }

    // 🪨 Roca del rival: +320 Def. Esp. a TODOS sus aliados.
    try {
        const rocaEnemigo = sinergias.types["Roca"];
        if (rocaEnemigo && rocaEnemigo.bonus && rocaEnemigo.bonus.spDefense) {
            for (let u of enemyBoard) {
                if (!u) continue;
                u.bonusSpDefense += rocaEnemigo.bonus.spDefense;
                u.actualizarStats();
            }
        }
    } catch (e) { }

    // 🧠 Psíquico del rival: energía extra POR SEGUNDO para TODOS sus aliados
    const psiquicoEnemigo = sinergias.types["Psíquico"];
    const energiaPsiquicaEnemigo = (psiquicoEnemigo && psiquicoEnemigo.bonus && psiquicoEnemigo.bonus.extraMoveGauge)
        ? psiquicoEnemigo.bonus.extraMoveGauge : 0;
    for (let u of enemyBoard) {
        if (!u) continue;
        u.energyPerSecond = energiaPsiquicaEnemigo;
    }

    // ============================================================
    // 🆕 AURA DE MIEDO DEL RIVAL sobre las unidades del jugador
    // (espejo de la que el jugador aplica al rival en aplicarSinergias)
    // ============================================================
    if (nivelSiniestroEnemigo >= 2) {
        _aplicarAuraMiedoSobreUnidades(tablero, sinergias.types["Siniestro"].bonus);
        window.enemyFearAuraStacks = (typeof window.enemyFearAuraStacks === 'number')
            ? window.enemyFearAuraStacks : 0;
    } else {
        window.enemyFearAuraStacks = 0;
        // Limpiar penalizaciones que el Aura rival pudiera haber dejado puestas
        _aplicarAuraMiedoSobreUnidades(tablero, null);
    }

    // ============================================================
    // ZACIAN ENEMIGO (coste 5 visual + tipos Hada/Acero)
    // ============================================================
    const hadaSinergiaEnemigo = sinergias.types["Hada"];

    let zacianEnemigoExistente = null;
    let zacianEnemigoIndice = -1;
    for (let i = 0; i < enemyBoard.length; i++) {
        if (enemyBoard[i] && enemyBoard[i].esZacian) {
            if (enemyBoard[i].hp <= 0 || enemyBoard[i].muerto) {
                debugLog("💀 Zacian enemigo con hp<=0, eliminándolo de enemyBoard");
                enemyBoard[i] = null;
                continue;
            }
            zacianEnemigoExistente = enemyBoard[i];
            zacianEnemigoIndice = i;
            break;
        }
    }

    let debeTenerZacianEnemigo = false;
    let starLevel = 0;
    let bonusHadaEnemigo = {};

    if (hadaSinergiaEnemigo) {
        const bonus = hadaSinergiaEnemigo.bonus;
        starLevel = bonus.zacianStar || 0;
        if (starLevel > 0) {
            debeTenerZacianEnemigo = true;
            bonusHadaEnemigo = bonus;
        }
    }

    if (!debeTenerZacianEnemigo && zacianEnemigoExistente) {
        if (zacianEnemigoIndice !== -1) {
            enemyBoard[zacianEnemigoIndice] = null;
            window.zacianEnemigoUnidad = null;
        }
    }

    if (debeTenerZacianEnemigo) {
        const ZACIAN_STATS = {
            1: { hp: 800,  ataque: 80,  spAttack: 30, defense: 225, spDefense: 220, attackSpeed: 0.7 },
            2: { hp: 1400, ataque: 115, spAttack: 45, defense: 225, spDefense: 220, attackSpeed: 0.85 },
            3: { hp: 2800, ataque: 185, spAttack: 70, defense: 280, spDefense: 280, attackSpeed: 1.0 }
        };
        const stats = ZACIAN_STATS[starLevel];
        const hadaCount = contarHadasEnTableroEnemigo();

        let hpTotalAliadosEnemigo = 0;
        for (let u of enemyBoard) {
            if (!u || u.esZacian || u.esArticuno) continue;
            hpTotalAliadosEnemigo += u.maxHp || 0;
        }
        const hpBonusAliados = Math.floor(hpTotalAliadosEnemigo * 0.25);
        const hpBonusHadas = hadaCount * 100;
        const hpFinalZacian = stats.hp + hpBonusAliados + hpBonusHadas;

        if (zacianEnemigoExistente) {
            const nivelAnteriorEnemigo = zacianEnemigoExistente.nivel;

            zacianEnemigoExistente.pokemon.hp = hpFinalZacian;
            zacianEnemigoExistente.pokemon.ataque = stats.ataque;
            zacianEnemigoExistente.pokemon.spAttack = stats.spAttack;
            zacianEnemigoExistente.pokemon.defense = stats.defense;
            zacianEnemigoExistente.pokemon.spDefense = stats.spDefense;
            zacianEnemigoExistente.pokemon.attackSpeed = stats.attackSpeed;
            zacianEnemigoExistente.nivel = starLevel;

            zacianEnemigoExistente.pokemon.tipos = ["Hada", "Acero"];
            // 🆕 3★ usa el sprite de Zacian Coronado; 1★/2★ el normal.
            zacianEnemigoExistente.pokemon.spriteId = starLevel >= 3 ? 10188 : 888;

            zacianEnemigoExistente.metalClaw = bonusHadaEnemigo.metalClaw || false;
            zacianEnemigoExistente.crowned = bonusHadaEnemigo.crowned || false;
            zacianEnemigoExistente.drainCrown = bonusHadaEnemigo.drainCrown || false;
            zacianEnemigoExistente.behemothBlade = bonusHadaEnemigo.behemothBlade || false;

            if (starLevel >= 2) {
                zacianEnemigoExistente.zacianMovimiento = "garra-metal";
            } else {
                zacianEnemigoExistente.zacianMovimiento = "basico";
            }

            zacianEnemigoExistente.tieneDiscoUlti = bonusHadaEnemigo.behemothBlade ? true : false;

            const hadaBonus = 1 + (hadaCount * 0.05);
            zacianEnemigoExistente.bonusAttack = hadaBonus;
            zacianEnemigoExistente.bonusSpAttack = hadaBonus;
            zacianEnemigoExistente.bonusHp = 1;

            if (bonusHadaEnemigo.drainCrown) {
                // 🆕 Mismos valores que el objeto Corona Drenaje de la tienda.
                zacianEnemigoExistente.lifesteal = 0.25;
                zacianEnemigoExistente.bonusAttack *= 1.10;
                zacianEnemigoExistente.bonusSpAttack *= 1.10;
                zacianEnemigoExistente.bonusDefense = 100;
                zacianEnemigoExistente.bonusSpDefense = 100;

                if (!zacianEnemigoExistente.objetos) zacianEnemigoExistente.objetos = [];
                if (!zacianEnemigoExistente.objetos.includes("Corona Drenaje")) {
                    zacianEnemigoExistente.objetos.unshift("Corona Drenaje");
                }
            } else {
                zacianEnemigoExistente.lifesteal = 0;
                zacianEnemigoExistente.bonusDefense = 0;
                zacianEnemigoExistente.bonusSpDefense = 0;
                if (zacianEnemigoExistente.objetos && zacianEnemigoExistente.objetos.includes("Corona Drenaje")) {
                    zacianEnemigoExistente.objetos = zacianEnemigoExistente.objetos.filter(o => o !== "Corona Drenaje");
                }
            }

            if (bonusHadaEnemigo.behemothBlade) {
                if (!zacianEnemigoExistente.objetos) zacianEnemigoExistente.objetos = [];
                if (!zacianEnemigoExistente.objetos.includes("Disco Definitivo")) {
                    zacianEnemigoExistente.objetos.push("Disco Definitivo");
                }
            } else {
                if (zacianEnemigoExistente.objetos && zacianEnemigoExistente.objetos.includes("Disco Definitivo")) {
                    zacianEnemigoExistente.objetos = zacianEnemigoExistente.objetos.filter(o => o !== "Disco Definitivo");
                }
            }

            zacianEnemigoExistente.actualizarStats();
            // 🩹 Igual que el Zacian del jugador: al máximo entre rondas.
            zacianEnemigoExistente.hp = zacianEnemigoExistente.maxHp;

            window.zacianEnemigoUnidad = zacianEnemigoExistente;

            if (nivelAnteriorEnemigo !== starLevel) {
                addConsoleMessage(`🎀 ENEMIGO: Zacian actualizado a ${starLevel}★ — HP ${stats.hp} + ${hpBonusAliados} (aliados) + ${hpBonusHadas} (hadas) = ${hpFinalZacian}`, 'enemy');
            }

        } else {
            let casillaLibre = enemyBoard.findIndex(cell => cell === null);

            if (casillaLibre === -1) {
                // Sin casilla libre
            } else {
                const zacianPokemon = {
                    id: 999,
                    nombre: "Zacian",
                    // 🆕 3★ usa el sprite de Zacian Coronado (10188.gif)
                    spriteId: starLevel >= 3 ? 10188 : 888,
                    tipos: ["Hada", "Acero"],
                    clase: "Atacante",
                    rol: "frontline",
                    hp: hpFinalZacian,
                    ataque: stats.ataque,
                    spAttack: stats.spAttack,
                    defense: stats.defense,
                    spDefense: stats.spDefense,
                    attackSpeed: stats.attackSpeed,
                    critRate: 0,
                    critDamage: 2.0,
                    startingEnergy: 0,
                    energyGauge: 50,
                    coste: 5,
                    evolucion: null,
                    esEspecial: true,
                    noEquiparObjetos: true
                };

                let zacianEnemigo = new Unidad(zacianPokemon, starLevel, 999, 0);
                zacianEnemigo.esZacian = true;
                zacianEnemigo.noEquiparObjetos = true;
                zacianEnemigo.metalClaw = bonusHadaEnemigo.metalClaw || false;
                zacianEnemigo.crowned = bonusHadaEnemigo.crowned || false;
                zacianEnemigo.drainCrown = bonusHadaEnemigo.drainCrown || false;
                zacianEnemigo.behemothBlade = bonusHadaEnemigo.behemothBlade || false;

                if (starLevel >= 2) {
                    zacianEnemigo.zacianMovimiento = "garra-metal";
                } else {
                    zacianEnemigo.zacianMovimiento = "basico";
                }

                zacianEnemigo.tieneDiscoUlti = bonusHadaEnemigo.behemothBlade ? true : false;

                zacianEnemigo.energy = zacianEnemigo.pokemon.startingEnergy || 0;
                zacianEnemigo.equipo = 'enemy';

                const hadaBonus = 1 + (hadaCount * 0.05);
                zacianEnemigo.bonusAttack *= hadaBonus;
                zacianEnemigo.bonusSpAttack *= hadaBonus;
                zacianEnemigo.actualizarStats();
                zacianEnemigo.hp = zacianEnemigo.maxHp;

                if (bonusHadaEnemigo.drainCrown) {
                    // 🆕 Mismos valores que el objeto Corona Drenaje de la tienda.
                    zacianEnemigo.lifesteal = 0.25;
                    zacianEnemigo.bonusAttack = (zacianEnemigo.bonusAttack || 1) * 1.10;
                    zacianEnemigo.bonusSpAttack = (zacianEnemigo.bonusSpAttack || 1) * 1.10;
                    zacianEnemigo.bonusDefense = (zacianEnemigo.bonusDefense || 0) + 100;
                    zacianEnemigo.bonusSpDefense = (zacianEnemigo.bonusSpDefense || 0) + 100;
                    zacianEnemigo.actualizarStats();
                    zacianEnemigo.hp = zacianEnemigo.maxHp;

                    if (!zacianEnemigo.objetos) zacianEnemigo.objetos = [];
                    if (!zacianEnemigo.objetos.includes("Corona Drenaje")) {
                        zacianEnemigo.objetos.unshift("Corona Drenaje");
                    }
                }

                if (bonusHadaEnemigo.behemothBlade) {
                    if (!zacianEnemigo.objetos) zacianEnemigo.objetos = [];
                    if (!zacianEnemigo.objetos.includes("Disco Definitivo")) {
                        zacianEnemigo.objetos.push("Disco Definitivo");
                    }
                }

                enemyBoard[casillaLibre] = zacianEnemigo;

                window.zacianEnemigoUnidad = zacianEnemigo;
                addConsoleMessage(`🎀 ¡ENEMIGO invoca a Zacian ${starLevel}★ — HP ${stats.hp} + ${hpBonusAliados} (aliados) + ${hpBonusHadas} (hadas) = ${hpFinalZacian}`, 'enemy');

                if (typeof playPokemonCry === 'function') {
                    playPokemonCry(888);
                }
            }
        }
    }

    // ============================================================
    // Articuno enemigo - crear UNA SOLA VEZ por combate
    // ============================================================
    const hieloSinergiaEnemigo = sinergias.types["Hielo"];
    if (hieloSinergiaEnemigo && hieloSinergiaEnemigo.bonus && hieloSinergiaEnemigo.bonus.articunoBlizzard) {
        const yaExiste = (typeof window.articunoEnemigoUnidad !== 'undefined' && window.articunoEnemigoUnidad !== null);
        const yaActivado = !!window.articunoEnemigoActivado;

        if (!yaExiste && !yaActivado) {
            const articunoPokemon = {
                id: 144,
                nombre: "Articuno (Enemigo)",
                spriteId: 144,
                tipos: ["Hielo", "Volador"],
                clase: "At. Especial",
                hp: 1,
                ataque: 1,
                spAttack: 1,
                defense: 1,
                spDefense: 1,
                attackSpeed: 0.01,
                critRate: 0,
                critDamage: 1.0,
                startingEnergy: 0,
                energyGauge: 100,
                coste: 0,
                evolucion: null
            };
            let articunoEnemigo = new Unidad(articunoPokemon, 1, 144, 0);
            articunoEnemigo.esArticuno = true;
            articunoEnemigo.equipo = 'enemy';
            window.articunoEnemigoUnidad = articunoEnemigo;
            window.articunoEnemigoTimer = 0;
            // Si se crea al empezar el combate, el reloj de 10s arranca ya.
            window.articunoEnemigoInicio = (typeof combatiendo !== 'undefined' && combatiendo)
                ? performance.now() : null;
            window.articunoEnemigoActivado = false;
            addConsoleMessage(`❄️ ¡ENEMIGO invoca a Articuno!`, 'enemy');
            // La ventisca visual del rival se lanza a los 10s, al usar Blizzard.
        }
    } else {
        if (typeof window.articunoEnemigoUnidad !== 'undefined' && window.articunoEnemigoUnidad) {
            window.articunoEnemigoUnidad = null;
            window.articunoEnemigoTimer = 0;
            window.articunoEnemigoInicio = null;
            window.articunoEnemigoActivado = false;
        }
    }

    // 🆕 El Aura de Miedo del ENEMIGO ya se sincronizó arriba (con el panel
    // y con las penalizaciones sobre el jugador). Aquí solo se refresca el HUD.
    mostrarSinergiasConChips('enemySinergiasTitulo');
    return sinergias;
}

// ============================================================
// CONTAR HADAS EN TABLERO ENEMIGO
// ============================================================
function contarHadasEnTableroEnemigo() {
    let count = 0;
    for (let u of enemyBoard) {
        if (!u || u.esZacian || u.esArticuno) continue;

        if (u.pokemon.tipos && u.pokemon.tipos.includes("Hada")) {
            count++;
        }

        if (u.objetos && u.objetos.length > 0) {
            for (let objNombre of u.objetos) {
                const objeto = OBJETOS[objNombre];
                if (objeto && objeto.efecto && objeto.efecto.tipoBonus === "Hada") {
                    count += objeto.efecto.bonusExtra || 1;
                }
            }
        }
    }
    return count;
}

// ============================================================
// 🔥 BORDE DE LLAMAS - SINERGIA FUEGO NIVEL 5+
// ============================================================

// ============================================================
// 🔥 LLAMAS PROCEDURALES EN EL PERÍMETRO DEL TABLERO
// ============================================================
let _spriteLlamaCache = null;
function _spriteLlama() {
    if (_spriteLlamaCache) return _spriteLlamaCache;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    if (!g) return null;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,225,1)');
    grad.addColorStop(0.22, 'rgba(255,225,90,0.95)');
    grad.addColorStop(0.48, 'rgba(255,140,0,0.72)');
    grad.addColorStop(0.72, 'rgba(235,45,0,0.30)');
    grad.addColorStop(1, 'rgba(120,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    _spriteLlamaCache = c;
    return c;
}

function _destruirFuegoTablero(grid) {
    if (!grid) return;
    const canvas = grid.querySelector(':scope > canvas.fuego-canvas');
    if (!canvas) return;
    const state = canvas.__fuegoState;
    if (state) {
        if (state.raf) cancelAnimationFrame(state.raf);
        if (state.ro) { try { state.ro.disconnect(); } catch (e) { } }
        if (state.onResize) window.removeEventListener('resize', state.onResize);
    }
    canvas.remove();
}

function _crearFuegoTablero(grid, suppressSide) {
    if (!grid) return;
    const existente = grid.querySelector(':scope > canvas.fuego-canvas');
    if (existente) {
        if (existente.__fuegoState) existente.__fuegoState.suppressSide = suppressSide || null;
        return;
    }
    const sprite = _spriteLlama();
    if (!sprite) return;

    if (getComputedStyle(grid).position === 'static') grid.style.position = 'relative';
    const canvas = document.createElement('canvas');
    canvas.className = 'fuego-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;';
    grid.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const state = {
        canvas, ctx, grid, sprite, raf: 0, particles: [], last: performance.now(),
        w: 1, h: 1, spawnAcc: 0, ro: null, onResize: null,
        suppressSide: suppressSide || null   // 'left' | 'right' | null
    };
    canvas.__fuegoState = state;
    function resize() {
        const r = grid.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.w = Math.max(1, Math.round(r.width));
        state.h = Math.max(1, Math.round(r.height));
        canvas.width = Math.round(state.w * dpr);
        canvas.height = Math.round(state.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    state.onResize = resize;
    window.addEventListener('resize', resize);
    if (typeof ResizeObserver === 'function') {
        state.ro = new ResizeObserver(resize);
        try { state.ro.observe(grid); } catch (e) { }
    }

    function _paradasFuego(grad) {
        grad.addColorStop(0, 'rgba(255,255,225,0.98)');
        grad.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        grad.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        grad.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        grad.addColorStop(1, 'rgba(120,0,0,0)');
        return grad;
    }

    function frame(now) {
        const w = state.w, h = state.h;
        const t = now / 1000;
        const maxH = Math.max(28, Math.min(60, h * 0.17));
        const maxW = Math.max(22, Math.min(52, w * 0.09));

        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';

        // Banda base continua (efecto gasolina encendida)
        ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 9);
        ctx.fillStyle = 'rgba(255,110,0,1)';
        ctx.fillRect(0, h - maxH, w, maxH);
        ctx.fillRect(0, 0, w, maxH);
        if (state.suppressSide !== 'left') ctx.fillRect(0, 0, maxW, h);
        if (state.suppressSide !== 'right') ctx.fillRect(w - maxW, 0, maxW, h);

        ctx.globalAlpha = 1;

        // --- Borde inferior: lenguas continuas hacia arriba ---
        let g = _paradasFuego(ctx.createLinearGradient(0, h, 0, h - maxH));
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.92 + 0.08 * Math.sin(t * 11);
        for (let x = 0; x < w; x += 3) {
            const n = Math.sin(x * 0.043 + t * 5.2) * 0.55 + Math.sin(x * 0.097 - t * 7.7) * 0.30 + Math.sin(x * 0.019 + t * 3.3) * 0.15;
            const hh = Math.max(7, 10 + (n * 0.5 + 0.5) * (maxH - 10) + Math.sin(x * 0.31 + t * 14) * 2.6);
            ctx.fillRect(x, h - hh, 3.4, hh);
        }

        // --- Borde superior ---
        g = _paradasFuego(ctx.createLinearGradient(0, 0, 0, maxH));
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.86 + 0.12 * Math.sin(t * 10 + 1.7);
        for (let x = 0; x < w; x += 3) {
            const n = Math.sin(x * 0.049 - t * 4.8) * 0.5 + Math.sin(x * 0.103 + t * 8.1) * 0.32 + Math.sin(x * 0.023 - t * 3.1) * 0.18;
            const hh = Math.max(6, 9 + (n * 0.5 + 0.5) * (maxH - 9) + Math.sin(x * 0.28 - t * 12) * 2.2);
            ctx.fillRect(x, 0, 3.4, hh);
        }

        // --- Laterales exteriores ---
        if (state.suppressSide !== 'left') {
            g = _paradasFuego(ctx.createLinearGradient(0, 0, maxW, 0));
            ctx.fillStyle = g;
            ctx.globalAlpha = 0.88 + 0.10 * Math.sin(t * 9.5 + 3.1);
            for (let y = 0; y < h; y += 3) {
                const n = Math.sin(y * 0.051 + t * 5.6) * 0.55 + Math.sin(y * 0.111 - t * 7.2) * 0.30;
                const ww = Math.max(6, 8 + (n * 0.5 + 0.5) * (maxW - 8) + Math.sin(y * 0.27 + t * 13) * 2.0);
                ctx.fillRect(0, y, ww, 3.4);
            }
        }
        if (state.suppressSide !== 'right') {
            g = _paradasFuego(ctx.createLinearGradient(w, 0, w - maxW, 0));
            ctx.fillStyle = g;
            ctx.globalAlpha = 0.88 + 0.10 * Math.sin(t * 9.5 + 5.4);
            for (let y = 0; y < h; y += 3) {
                const n = Math.sin(y * 0.047 - t * 5.1) * 0.55 + Math.sin(y * 0.107 + t * 7.9) * 0.30;
                const ww = Math.max(6, 8 + (n * 0.5 + 0.5) * (maxW - 8) + Math.sin(y * 0.29 - t * 12) * 2.0);
                ctx.fillRect(w - ww, y, ww, 3.4);
            }
        }

        // Línea base muy brillante, como la gasolina encendida
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = 'rgba(255,246,190,0.95)';
        ctx.fillRect(0, h - 2.4, w, 2.4);
        ctx.fillRect(0, 0, w, 2.4);
        if (state.suppressSide !== 'left') ctx.fillRect(0, 0, 2.4, h);
        if (state.suppressSide !== 'right') ctx.fillRect(w - 2.4, 0, 2.4, h);

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        state.raf = requestAnimationFrame(frame);
    }
    state.raf = requestAnimationFrame(frame);
}

function _destruirFuegoGap(host) {
    if (!host) return;
    const c = host.querySelector(':scope > canvas.fuego-canvas-gap');
    if (!c) return;
    const st = c.__fuegoGapState;
    if (st) {
        if (st.raf) cancelAnimationFrame(st.raf);
        if (st.ro) { try { st.ro.disconnect(); } catch (e) { } }
        if (st.onResize) window.removeEventListener('resize', st.onResize);
    }
    c.remove();
}

function _crearFuegoGap(playerBoard, enemyBoard) {
    if (!playerBoard || !enemyBoard) return;
    const host = document.querySelector('.arena-row') || playerBoard.parentElement;
    if (!host) return;
    if (host.querySelector(':scope > canvas.fuego-canvas-gap')) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'fuego-canvas-gap';
    canvas.style.cssText = 'position:absolute;pointer-events:none;z-index:6;';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const state = { canvas, ctx, host, playerBoard, enemyBoard, raf: 0, w: 1, h: 1, ro: null, onResize: null };
    canvas.__fuegoGapState = state;

    function recalc() {
        const hr = host.getBoundingClientRect();
        const pr = playerBoard.getBoundingClientRect();
        const er = enemyBoard.getBoundingClientRect();
        const izq = (pr.left <= er.left) ? pr : er;
        const der = (pr.left <= er.left) ? er : pr;
        const left = izq.right - hr.left - 4;
        const right = der.left - hr.left + 4;
        const top = Math.min(pr.top, er.top) - hr.top;
        const bottom = Math.max(pr.bottom, er.bottom) - hr.top;
        state.w = Math.max(1, Math.round(right - left));
        state.h = Math.max(1, Math.round(bottom - top));
        canvas.style.left = Math.round(left) + 'px';
        canvas.style.top = Math.round(top) + 'px';
        canvas.style.width = state.w + 'px';
        canvas.style.height = state.h + 'px';
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(state.w * dpr);
        canvas.height = Math.round(state.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    recalc();
    state.onResize = recalc;
    window.addEventListener('resize', recalc);
    if (typeof ResizeObserver === 'function') {
        state.ro = new ResizeObserver(recalc);
        try { state.ro.observe(playerBoard); state.ro.observe(enemyBoard); } catch (e) { }
    }

    function frame(now) {
        const w = state.w, h = state.h, t = now / 1000;
        const maxH = Math.max(28, Math.min(60, h * 0.17));
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';

        ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 9);
        ctx.fillStyle = 'rgba(255,110,0,1)';
        ctx.fillRect(0, h - maxH, w, maxH);
        ctx.fillRect(0, 0, w, maxH);
        ctx.globalAlpha = 1;

        let g = ctx.createLinearGradient(0, h, 0, h - maxH);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.92 + 0.08 * Math.sin(t * 11);
        for (let x = 0; x < w; x += 3) {
            const n = Math.sin(x * 0.043 + t * 5.2) * 0.55 + Math.sin(x * 0.097 - t * 7.7) * 0.30;
            const hh = Math.max(7, 10 + (n * 0.5 + 0.5) * (maxH - 10) + Math.sin(x * 0.31 + t * 14) * 2.6);
            ctx.fillRect(x, h - hh, 3.4, hh);
        }

        g = ctx.createLinearGradient(0, 0, 0, maxH);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.86 + 0.12 * Math.sin(t * 10 + 1.7);
        for (let x = 0; x < w; x += 3) {
            const n = Math.sin(x * 0.049 - t * 4.8) * 0.5 + Math.sin(x * 0.103 + t * 8.1) * 0.32;
            const hh = Math.max(6, 9 + (n * 0.5 + 0.5) * (maxH - 9) + Math.sin(x * 0.28 - t * 12) * 2.2);
            ctx.fillRect(x, 0, 3.4, hh);
        }

        ctx.globalAlpha = 0.9;
        ctx.fillStyle = 'rgba(255,246,190,0.95)';
        ctx.fillRect(0, h - 2.4, w, 2.4);
        ctx.fillRect(0, 0, w, 2.4);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        state.raf = requestAnimationFrame(frame);
    }
    state.raf = requestAnimationFrame(frame);
}

function _destruirFuegoArena(host) {
    if (!host) return;
    const c = host.querySelector(':scope > canvas.fuego-canvas-arena');
    if (!c) return;
    const st = c.__fuegoArenaState;
    if (st) {
        if (st.raf) cancelAnimationFrame(st.raf);
        if (st.ro) { try { st.ro.disconnect(); } catch (e) { } }
        if (st.onResize) window.removeEventListener('resize', st.onResize);
    }
    c.remove();
}

function _crearFuegoArena(playerBoard, enemyBoard) {
    if (!playerBoard || !enemyBoard) return;
    const host = document.querySelector('.arena-row') || playerBoard.parentElement;
    if (!host) return;
    if (host.querySelector(':scope > canvas.fuego-canvas-arena')) return;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const MARGEN_FUEGO = 48; // más hacia fuera para que quepan llamas grandes

    const canvas = document.createElement('canvas');
    canvas.className = 'fuego-canvas-arena';
    canvas.style.cssText = 'position:absolute;pointer-events:none;z-index:6;filter:blur(1.5px) saturate(1.25);';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const state = { canvas, ctx, host, playerBoard, enemyBoard, raf: 0, w: 1, h: 1, ro: null, onResize: null };
    canvas.__fuegoArenaState = state;

    function recalc() {
        const hr = host.getBoundingClientRect();
        const pr = playerBoard.getBoundingClientRect();
        const er = enemyBoard.getBoundingClientRect();
        const left = Math.min(pr.left, er.left) - hr.left;
        const top = Math.min(pr.top, er.top) - hr.top;
        const right = Math.max(pr.right, er.right) - hr.left;
        const bottom = Math.max(pr.bottom, er.bottom) - hr.top;
        state.w = Math.max(1, Math.round(right - left + MARGEN_FUEGO * 2));
        state.h = Math.max(1, Math.round(bottom - top + MARGEN_FUEGO * 2));
        canvas.style.left = Math.round(left - MARGEN_FUEGO) + 'px';
        canvas.style.top = Math.round(top - MARGEN_FUEGO) + 'px';
        canvas.style.width = state.w + 'px';
        canvas.style.height = state.h + 'px';
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(state.w * dpr);
        canvas.height = Math.round(state.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    recalc();
    state.onResize = recalc;
    window.addEventListener('resize', recalc);
    if (typeof ResizeObserver === 'function') {
        state.ro = new ResizeObserver(recalc);
        try { state.ro.observe(playerBoard); state.ro.observe(enemyBoard); state.ro.observe(host); } catch (e) { }
    }

    function frame(now) {
        const w = state.w, h = state.h, t = now / 1000;
        const maxH = Math.max(30, Math.min(MARGEN_FUEGO - 6, h * 0.16));
        const maxW = Math.max(24, Math.min(MARGEN_FUEGO - 10, w * 0.055));
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';

        // Gasolina encendida: banda base continua
        ctx.globalAlpha = 0.18 + 0.05 * Math.sin(t * 9);
        ctx.fillStyle = 'rgba(255,110,0,1)';
        ctx.fillRect(0, h - maxH, w, maxH);
        ctx.fillRect(0, 0, w, maxH);
        ctx.fillRect(0, 0, maxW, h);
        ctx.fillRect(w - maxW, 0, maxW, h);
        ctx.globalAlpha = 1;

        // Borde inferior (continuo de lado a lado)
        let g = ctx.createLinearGradient(0, h, 0, h - maxH);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.92 + 0.08 * Math.sin(t * 11);
        for (let x = 0; x < w; x += 2) {
            const n = Math.sin(x * 0.043 + t * 5.2) * 0.55 + Math.sin(x * 0.097 - t * 7.7) * 0.30 + Math.sin(x * 0.019 + t * 3.3) * 0.15;
            const hh = Math.max(8, 11 + (n * 0.5 + 0.5) * (maxH - 11) + Math.sin(x * 0.31 + t * 14) * 2.6);
            ctx.fillRect(x, h - hh, 2.2, hh);
        }

        // Borde superior
        g = ctx.createLinearGradient(0, 0, 0, maxH);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.86 + 0.12 * Math.sin(t * 10 + 1.7);
        for (let x = 0; x < w; x += 2) {
            const n = Math.sin(x * 0.049 - t * 4.8) * 0.5 + Math.sin(x * 0.103 + t * 8.1) * 0.32 + Math.sin(x * 0.023 - t * 3.1) * 0.18;
            const hh = Math.max(7, 10 + (n * 0.5 + 0.5) * (maxH - 10) + Math.sin(x * 0.28 - t * 12) * 2.2);
            ctx.fillRect(x, 0, 2.2, hh);
        }

        // Laterales exteriores
        g = ctx.createLinearGradient(0, 0, maxW, 0);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.88 + 0.10 * Math.sin(t * 9.5 + 3.1);
        for (let y = 0; y < h; y += 2) {
            const n = Math.sin(y * 0.051 + t * 5.6) * 0.55 + Math.sin(y * 0.111 - t * 7.2) * 0.30;
            const ww = Math.max(7, 9 + (n * 0.5 + 0.5) * (maxW - 9) + Math.sin(y * 0.27 + t * 13) * 2.0);
            ctx.fillRect(0, y, ww, 2.2);
        }
        g = ctx.createLinearGradient(w, 0, w - maxW, 0);
        g.addColorStop(0, 'rgba(255,255,225,0.98)');
        g.addColorStop(0.16, 'rgba(255,240,110,0.96)');
        g.addColorStop(0.42, 'rgba(255,155,0,0.84)');
        g.addColorStop(0.70, 'rgba(235,55,0,0.46)');
        g.addColorStop(1, 'rgba(120,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.88 + 0.10 * Math.sin(t * 9.5 + 5.4);
        for (let y = 0; y < h; y += 2) {
            const n = Math.sin(y * 0.047 - t * 5.1) * 0.55 + Math.sin(y * 0.107 + t * 7.9) * 0.30;
            const ww = Math.max(7, 9 + (n * 0.5 + 0.5) * (maxW - 9) + Math.sin(y * 0.29 - t * 12) * 2.0);
            ctx.fillRect(w - ww, y, ww, 2.2);
        }

        // Línea base brillante continua
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = 'rgba(255,246,190,0.95)';
        ctx.fillRect(0, h - 2.4, w, 2.4);
        ctx.fillRect(0, 0, w, 2.4);
        ctx.fillRect(0, 0, 2.4, h);
        ctx.fillRect(w - 2.4, 0, 2.4, h);

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        state.raf = requestAnimationFrame(frame);
    }
    state.raf = requestAnimationFrame(frame);
}

// Añade/quita el aura de fuego en las casillas ya pintadas, al instante
function _aplicarAuraFuegoCeldas(boardId, unidades, activo) {
    const grid = document.getElementById(boardId);
    if (!grid || typeof renderAuraFuegoHtml !== 'function') return;
    for (let i = 0; i < (unidades || []).length; i++) {
        const u = unidades[i];
        if (!u || !u.pokemon) continue;
        const cell = grid.querySelector('.board-cell[data-indice="' + i + '"]');
        if (!cell) continue;
        const existe = !!cell.querySelector('.fuego-aura-ring');
        const debe = !!(activo && u.pokemon.tipos && u.pokemon.tipos.includes('Fuego'));
        if (debe && !existe) cell.insertAdjacentHTML('beforeend', renderAuraFuegoHtml());
        else if (!debe && existe) {
            const el = cell.querySelector('.fuego-aura-ring');
            if (el) el.remove();
        }
    }
}

function actualizarBordeLlamasCombate() {
    let fuegoNivel = 0;
    let fuegoNivelEnemigo = 0;
    try {
        const sinergiasPlayer = getSinergiasActivas();
        if (sinergiasPlayer && sinergiasPlayer.types && sinergiasPlayer.types["Fuego"]) {
            fuegoNivel = sinergiasPlayer.types["Fuego"].nivel || 0;
        }
    } catch (e) { }
    try {
        const sinergiasEnemigo = getSinergiasActivasEnemigo();
        if (sinergiasEnemigo && sinergiasEnemigo.types && sinergiasEnemigo.types["Fuego"]) {
            fuegoNivelEnemigo = sinergiasEnemigo.types["Fuego"].nivel || 0;
        }
    } catch (e) { }

    const playerBoard = document.getElementById("playerBoard");
    const enemyBoard = document.getElementById("enemigoBoard");
    const activo = (fuegoNivel >= 5 || fuegoNivelEnemigo >= 5);

    // Quitar el efecto de borde antiguo si quedara
    document.querySelectorAll(".arena-row.board-llamas-fuego, .board-wrapper.board-llamas-fuego, .board-container.board-llamas-fuego").forEach(function (el) {
        el.classList.remove("board-llamas-fuego");
        el.classList.remove("enemy-side");
    });

    const host = document.querySelector('.arena-row');
    if (activo && playerBoard && enemyBoard) {
        // Limpiar efectos antiguos de canvas por mitad/gap si quedaran.
        _destruirFuegoTablero(playerBoard);
        _destruirFuegoTablero(enemyBoard);
        _destruirFuegoGap(host);
        // Un único canvas para todo el tablero: rodea el conjunto sin hueco central.
        _crearFuegoArena(playerBoard, enemyBoard);
    } else {
        _destruirFuegoTablero(playerBoard);
        _destruirFuegoTablero(enemyBoard);
        _destruirFuegoGap(host);
        _destruirFuegoArena(host);
    }

    // El aura de las unidades de Fuego aparece en el mismo instante que el borde
    try {
        _aplicarAuraFuegoCeldas('playerBoard', (typeof tablero !== 'undefined' ? tablero : []), fuegoNivel >= 2);
        _aplicarAuraFuegoCeldas('enemigoBoard', (typeof enemyBoard !== 'undefined' ? enemyBoard : []), fuegoNivelEnemigo >= 2);
    } catch (e) { }
}

function limpiarBordeLlamasCombate() {
    document.querySelectorAll(".arena-row.board-llamas-fuego, .board-wrapper.board-llamas-fuego, .board-container.board-llamas-fuego").forEach(function (el) {
        el.classList.remove("board-llamas-fuego");
        el.classList.remove("enemy-side");
    });
    _destruirFuegoTablero(document.getElementById("playerBoard"));
    _destruirFuegoTablero(document.getElementById("enemigoBoard"));
    _destruirFuegoGap(document.querySelector('.arena-row'));
    _destruirFuegoArena(document.querySelector('.arena-row'));
    document.querySelectorAll('#playerBoard .fuego-aura-ring, #enemigoBoard .fuego-aura-ring').forEach(function (el) { el.remove(); });
}

window.actualizarBordeLlamasCombate = actualizarBordeLlamasCombate;
window.limpiarBordeLlamasCombate = limpiarBordeLlamasCombate;

// ============================================================
// 🆕 PANEL DE AURA DE MIEDO (Siniestro) - SOLO INFORMATIVO
// ============================================================

function construirPanelAuraMiedoHTML(lado = 'player') {
    const stacksActuales = (lado === 'enemy')
        ? (window.enemyFearAuraStacks || 0)
        : (window.fearAuraStacks || 0);

    const umbrales = [
        { stacks: 5,  bonus: "+10% Atk/AtkEsp" },
        { stacks: 15, bonus: "+20% Atk/AtkEsp" },
        { stacks: 25, bonus: "+30% Atk/AtkEsp" },
        { stacks: 40, bonus: "+40% Atk/AtkEsp" },
        { stacks: 60, bonus: "+60% Atk/AtkEsp" }
    ];

    let tramosHtml = '';
    let siguienteUmbral = null;

    for (let u of umbrales) {
        const alcanzado = stacksActuales >= u.stacks;
        const esSiguiente = !alcanzado && siguienteUmbral === null;
        if (esSiguiente) siguienteUmbral = u;

        let clase = '';
        if (alcanzado) clase = 'nv-tramo-alcanzado';
        else if (esSiguiente) clase = 'nv-tramo-sin-espacio';

        const iconoEstado = alcanzado ? '✅' : (esSiguiente ? '⏳' : '🔒');

        tramosHtml += `
            <div class="nv-tramo ${clase}">
                <span class="nv-tramo-icono">${iconoEstado}</span>
                <span class="nv-tramo-semillas">[${u.stacks}]</span>
                <span class="nv-tramo-texto">🔺 ${u.bonus}</span>
            </div>
        `;
    }

    let progresoHtml = '';
    if (siguienteUmbral) {
        const previo = umbrales.filter(u => u.stacks <= stacksActuales).pop();
        const base = previo ? previo.stacks : 0;
        const rango = siguienteUmbral.stacks - base;
        const avance = stacksActuales - base;
        const porcentaje = Math.min(100, Math.floor((avance / rango) * 100));

        progresoHtml = `
            <div class="nv-progreso-container">
                <div class="nv-progreso-barra">
                    <div class="nv-progreso-fill" style="width: ${porcentaje}%;"></div>
                </div>
                <span class="nv-progreso-texto">${avance}/${rango}</span>
            </div>
        `;
    } else {
        progresoHtml = `
            <div class="nv-progreso-container">
                <div class="nv-progreso-barra">
                    <div class="nv-progreso-fill" style="width: 100%; background: linear-gradient(90deg, #fbbf24, #fde68a);"></div>
                </div>
                <span class="nv-progreso-texto" style="color: #fbbf24;">¡MÁXIMO!</span>
            </div>
        `;
    }

    return `
        <div class="nv-panel" style="border-color: rgba(148, 163, 184, 0.4); background: linear-gradient(145deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.9));">
            <div class="nv-header" title="El Aura de Miedo reduce el Ataque/AtkEsp del enemigo y aumenta el Ataque/AtkEsp de tus Pokémon Siniestro según los stacks.">
                <div class="nv-titulo">
                    <span class="nv-icono">😨</span>
                    <span class="nv-nombre" style="color: #94a3b8;">AURA DE MIEDO</span>
                </div>
                <div class="nv-contador" style="border-color: rgba(148, 163, 184, 0.25);">
                    <span class="nv-contador-base" style="color: #e2e8f0;">${stacksActuales}</span>
                    <span class="nv-contador-sep">/</span>
                    <span class="nv-contador-max">60</span>
                </div>
            </div>

            <div class="nv-descripcion">
                A medida que acumulas bajas enemigas, tus Pokémon de Tipo Siniestro ganan un aumento pasivo en su estadística de Ataque.
            </div>

            ${progresoHtml}

            <div class="nv-tramos">
                ${tramosHtml}
            </div>
        </div>
    `;
}

// ============================================================
// 🆕 v14: FIX — función refrescarPanelAuraMiedo (se perdió)
// ============================================================
function refrescarPanelAuraMiedo(lado = 'player') {
    if (lado === 'enemy') {
        if (typeof window.enemyFearAuraStacks !== 'number') {
            window.enemyFearAuraStacks = 0;
        }
    } else {
        if (typeof window.fearAuraStacks !== 'number') {
            window.fearAuraStacks = 0;
        }
        try {
            if (typeof getSinergiasActivas === 'function') {
                const sinergias = getSinergiasActivas();
                const nivelSiniestro = (sinergias.types && sinergias.types["Siniestro"])
                    ? sinergias.types["Siniestro"].nivel : 0;
                if (nivelSiniestro < 2) {
                    window.fearAuraStacks = 0;
                }
            }
        } catch (e) {}
    }

    // Panel antiguo (carta clásica) si existiera
    const contenedor = document.getElementById('auraMiedoContainer');
    if (contenedor) contenedor.innerHTML = construirPanelAuraMiedoHTML(lado);

    // Panel auxiliar del panel de sinergias (Siniestro)
    const contSpl = document.getElementById('splAuraMiedo');
    if (contSpl && contSpl.style.display !== 'none' && contSpl.dataset.lado) {
        contSpl.innerHTML = construirPanelAuraMiedoHTML(contSpl.dataset.lado);
    }
}

window.construirPanelAuraMiedoHTML = construirPanelAuraMiedoHTML;
window.refrescarPanelAuraMiedo = refrescarPanelAuraMiedo;

// ============================================================
// LOGS DE CARGA
// ============================================================