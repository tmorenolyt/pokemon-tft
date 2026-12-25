// ============================================================
// ENEMIGO · OBJETOS
// Extraído de js/systems/enemigo.js (sin cambios de lógica).
// ============================================================

// ============================================================
// 🦊 PIEDRAS EVOLUTIVAS EN LA IA
// La IA usa las piedras según su estrategia:
//   Fuego → Piedra Fuego (Flareon), Agua → Piedra Agua (Vaporeon),
//   Eléctrico → Piedra Trueno (Jolteon), estrategia Eevee → cualquiera.
// ============================================================
function _piedraAptaParaEstrategia(nombrePiedra, estrategia) {
    if (typeof esPiedraEvolutiva !== 'function' || !esPiedraEvolutiva(nombrePiedra)) return false;
    const obj = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombrePiedra] : null;
    const nombreEvo = obj && obj.efecto && obj.efecto.evolucionaA;
    if (!nombreEvo) return false;
    const evo = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombreEvo) : null;
    if (!evo) return false;

    const est = estrategia || (typeof enemyEstrategia !== 'undefined' ? enemyEstrategia : null);
    if (!est) return false;

    const tipos = est.tipos || [];
    // Estrategia Eevee puro: cualquiera de las 3 piedras sirve
    if (tipos.includes('Eevee')) return true;
    // Tipo de la evolución dentro de la estrategia
    if (evo.tipos && evo.tipos.some(t => tipos.includes(t))) return true;
    // Prioridad explícita de la estrategia (Blaine → Flareon, Misty → Vaporeon, Lectro → Jolteon)
    if (Array.isArray(est.prioridad) && est.prioridad.includes(evo.nombre)) return true;
    return false;
}

function _estrategiaQuiereEevee(estrategia) {
    const est = estrategia || (typeof enemyEstrategia !== 'undefined' ? enemyEstrategia : null);
    if (!est) return false;
    const tipos = est.tipos || [];
    if (tipos.includes('Eevee')) return true;
    return ['Piedra Fuego', 'Piedra Agua', 'Piedra Trueno']
        .some(p => _piedraAptaParaEstrategia(p, est));
}

function _unidadEeveeEvoluible(u) {
    // 🦊 Línea Eevee: un Eevee 2★/3★ siempre es evolucionable en principio;
    // la piedra que se elija debe llevar a la evolución que ya tenga el equipo
    // (si tiene una) para poder fusionar a 3★. Si hay dos evoluciones distintas
    // (no debería ocurrir), _usarPiedraEvolutiva bloqueará la evolución.
    return !!(u && u.pokemon && u.pokemon.nombre === 'Eevee' && (u.nivel || 1) >= 2 && !u.esZacian && !u.noEquiparObjetos);
}

function _enemigoTieneEeveeEvoluible(unidades) {
    const lista = unidades || [
        ...(typeof enemyBoard !== 'undefined' && Array.isArray(enemyBoard) ? enemyBoard : []),
        ...(typeof enemyBanquillo !== 'undefined' && Array.isArray(enemyBanquillo) ? enemyBanquillo : [])
    ];
    return lista.some(_unidadEeveeEvoluible);
}

function _enemigoQuierePiedraEvolutiva(nombrePiedra) {
    if (!_piedraAptaParaEstrategia(nombrePiedra)) return false;
    return _enemigoTieneEeveeEvoluible();
}

function _rivalTieneEeveeEvoluible(rival) {
    if (!rival || !rival._equipoGuardado) return false;
    return _enemigoTieneEeveeEvoluible([
        ...(rival._equipoGuardado.tablero || []),
        ...(rival._equipoGuardado.banquillo || [])
    ]);
}

function _rivalQuierePiedraEvolutiva(rival, nombrePiedra) {
    if (!_piedraAptaParaEstrategia(nombrePiedra, rival && rival.estrategia)) return false;
    return _rivalTieneEeveeEvoluible(rival);
}

// Devuelve el índice en `baul` de la mejor piedra para este Eevee (o -1).
// Prioriza las que encajan con la estrategia; si no hay, acepta cualquier
// piedra disponible (una evolución de Eevee siempre es buena para la IA).
function _elegirPiedraEvolutivaParaUnidad(baul, eevee, estrategia) {
    if (!Array.isArray(baul) || !_unidadEeveeEvoluible(eevee)) return -1;
    if (typeof esPiedraEvolutiva !== 'function') return -1;
    const est = estrategia || (typeof enemyEstrategia !== 'undefined' ? enemyEstrategia : null);
    // 🦊 Si el equipo ya tiene una evolución con piedra (p. ej. Jolteon), solo
    // sirven las piedras que lleven a esa misma especie (para fusionar a 3★).
    let evoPresente = null;
    try {
        if (typeof EEVEE_EVOLUCIONES_PIEDRA !== 'undefined' && typeof equipoEnemigoCompleto === 'function') {
            for (const x of equipoEnemigoCompleto()) {
                if (!x || x === eevee || !x.pokemon) continue;
                if (EEVEE_EVOLUCIONES_PIEDRA.indexOf(x.pokemon.nombre) !== -1) { evoPresente = x.pokemon.nombre; break; }
            }
        }
    } catch (e) { }
    let mejorIdx = -1;
    let mejorPunt = -1;
    for (let i = 0; i < baul.length; i++) {
        const nombre = baul[i];
        if (!esPiedraEvolutiva(nombre)) continue;
        const obj = OBJETOS[nombre];
        const nombreEvo = obj && obj.efecto && obj.efecto.evolucionaA;
        if (evoPresente && nombreEvo !== evoPresente) continue;
        const evo = (nombreEvo && typeof getPokemonPorNombre === 'function')
            ? getPokemonPorNombre(nombreEvo)
            : null;
        let pts = 0;
        if (_piedraAptaParaEstrategia(nombre, est)) pts += 100;
        if (est && evo) {
            if (evo.tipos && (est.tipos || []).some(t => t !== 'Eevee' && evo.tipos.includes(t))) pts += 20;
            if (evo.clase && (est.clases || []).includes(evo.clase)) pts += 5;
        }
        if (pts > mejorPunt) { mejorPunt = pts; mejorIdx = i; }
    }
    return mejorIdx;
}

// ============================================================
// 🧠 PERFIL DE DAÑO (FÍSICO / ESPECIAL)
// ------------------------------------------------------------
// Evita equipar objetos de At. Especial a Pokémon físicos (y
// viceversa). Ej.: la Cuchara Peculiar debe ir a Cramorant, no a
// Trevenant, que hace daño físico.
// ============================================================

function _perfilAtaqueUnidad(u) {
    if (!u || !u.pokemon) return 'fisico';

    let atk = Number(u.ataque);
    let spa = Number(u.ataqueEspecial);

    // Fallback: stats base del Pokémon en su nivel actual
    // (también si las stats quedaron degeneradas a 1/1, p. ej. una evolución
    //  consultada en un nivel que no existe en sus tablas de stats)
    if (!isFinite(atk) || !isFinite(spa) || atk <= 0 || spa <= 0 || (atk <= 1 && spa <= 1)) {
        const nv = Math.max(1, Math.min(3, u.nivel || 1));
        const base = (v) => {
            if (Array.isArray(v)) return Number(v[Math.min(nv - 1, v.length - 1)]) || 0;
            if (v && typeof v === 'object') return Number(v[nv]) || Number(Object.values(v)[0]) || 0;
            return Number(v) || 0;
        };
        atk = base(u.pokemon.ataque);
        spa = base(u.pokemon.spAttack);
    }

    return spa > atk * 1.2 ? 'especial' : 'fisico';
}

// ¿El objeto aporta algo al perfil de daño de la unidad?
// Los objetos que SOLO suben At. Especial no sirven a un físico (y viceversa).
// Los objetos genéricos (daño, velocidad, defensa, curación…) valen para todos.
function _objetoEncajaConPerfil(u, nombre) {
    const obj = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombre] : null;
    if (!obj || !obj.efecto) return true;

    const e = obj.efecto;
    const soloEspecial = !!e.spAttackPercent && !e.attackPercent;
    const soloFisico = !!e.attackPercent && !e.spAttackPercent;
    if (!soloEspecial && !soloFisico) return true;

    const perfil = _perfilAtaqueUnidad(u);
    return soloEspecial ? (perfil === 'especial') : (perfil === 'fisico');
}

// ¿Hay alguna unidad del equipo con ese perfil de daño?
function _equipoTienePerfil(unidades, perfil) {
    return (unidades || []).some(u =>
        u && !u.esZacian && !u.esArticuno && _perfilAtaqueUnidad(u) === perfil
    );
}

function _devolverObjetosAlBaulEnemigo(unidad, contexto = '') {
    if (!unidad || !unidad.objetos || unidad.objetos.length === 0) return 0;

    if (typeof enemyBaulObjetos === 'undefined' || !Array.isArray(enemyBaulObjetos)) {
        console.warn('⚠️ _devolverObjetosAlBaulEnemigo: enemyBaulObjetos no inicializado, ignorando');
        return 0;
    }

    let devueltos = 0;
    for (let obj of unidad.objetos) {
        if (enemyBaulObjetos.length < CONFIG.MAX_BAUL) {
            enemyBaulObjetos.push(obj);
            devueltos++;
            if (contexto) {
                addConsoleMessage(`📦 ${rivalNombre()}: ${obj} devuelto al baúl (de ${unidad.pokemon.nombre}) ${contexto}`, 'enemy');
            }
        } else {
            addConsoleMessage(`⚠️ ${rivalNombre()}: baúl lleno, ${obj} perdido`, 'enemy');
        }
    }
    unidad.objetos = [];

    if (typeof recalcularEfectosObjetos === 'function') {
        try { recalcularEfectosObjetos(unidad); } catch (e) {}
    }

    return devueltos;
}

function enemyEquiparObjetos() {
    if (enemyCombatiendo) return false;

    // 🆕 FIX: Asegurarse de que enemyBaulObjetos existe
    if (typeof enemyBaulObjetos === 'undefined') enemyBaulObjetos = [];

        // 🆕 FIX: Volcar rival.objetosAcumulados al baúl enemigo para que
    // se puedan equipar. Antes los objetos de recompensa PvE y los Discos
    // se quedaban en rival.objetosAcumulados y NUNCA se equipaban.
    //
    // 🔧 v2: ya NO hacemos shift() (borrar del rival). Solo COPIAMOS los
    // objetos que NO estén ya equipados. Así:
    //   - Los Discos no equipados (rival sin 2★) siguen en objetosAcumulados
    //     y se vuelven a copiar al baúl en cada restauración.
    //   - Los Discos YA equipados no se duplican en el baúl.
    if (window.rivalActual && window.torneoRivales) {
        const rivalEnTorneo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
        if (rivalEnTorneo && Array.isArray(rivalEnTorneo.objetosAcumulados) && rivalEnTorneo.objetosAcumulados.length > 0) {
            const MAX_BAUL = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8;

            // Recoger objetos ya equipados en el tablero/banquillo actual
            const objetosEquipadosActualmente = new Set();
            for (const u of [...enemyBoard, ...enemyBanquillo]) {
                if (!u || !u.objetos) continue;
                for (const o of u.objetos) objetosEquipadosActualmente.add(o);
            }

            // 💿 FIX: no volver a meter un Disco en el baúl si el equipo ya
            // tiene el máximo que le corresponde por nivel.
            const _maxDiscosEq = (typeof maxDiscosPorNivelEquipo === 'function') ? maxDiscosPorNivelEquipo(enemyLevel) : (enemyLevel >= 8 ? 2 : 1);
            const _discosEq = (typeof contarDiscosEnUnidades === 'function') ? contarDiscosEnUnidades([...enemyBoard, ...enemyBanquillo]) : 0;
            for (const obj of rivalEnTorneo.objetosAcumulados) {
                if (enemyBaulObjetos.length >= MAX_BAUL) break;
                if (objetosEquipadosActualmente.has(obj)) continue; // Ya equipado, no duplicar
                if (obj === "Disco Definitivo" && _discosEq >= _maxDiscosEq) continue;
                enemyBaulObjetos.push(obj);
            }
        }
    }

    // 🆕 FIX: deduplicar el baúl (no puede haber 2 objetos iguales).
    //    Antes, al volcar rival.objetosAcumulados se duplicaban los objetos
    //    (1 en el baúl + 1 en objetosAcumulados), así que el rival equipaba
    //    2 Roca del Rey, 2 Chip Planta, etc.
    enemyBaulObjetos = [...new Set(enemyBaulObjetos)];

    // 🔁 Aunque el baúl esté vacío, hay que seguir si algún rival ya
    // lleva un Disco equipado: puede que ahora haya una unidad mejor a
    // la que reasignárselo (Machoke 2★ → Urshifu 2★).
    const _hayDiscoEquipado = [...enemyBoard, ...enemyBanquillo].some(u => {
        if (!u || !Array.isArray(u.objetos)) return false;
        return u.objetos.some(o => {
            const od = OBJETOS[o];
            return !!(od && od.efecto && od.efecto.esDiscoUlti);
        });
    });
    if (enemyBaulObjetos.length === 0 && !_hayDiscoEquipado) return false;

    let ordenPokemon = [];
    for (let i = 0; i < enemyBoard.length; i++) {
        let u = enemyBoard[i];
        if (!u) continue;
        if (u.esZacian) continue;

        const objetosNormales = (u.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return !(od && od.efecto && od.efecto.esDiscoUlti);
        });
        const discosEquipados = (u.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return od && od.efecto && od.efecto.esDiscoUlti;
        });

        const tieneHuecoNormal = objetosNormales.length < 2;
        const tieneHuecoDisco = discosEquipados.length < 1 && u.nivel >= 2;

        if (!tieneHuecoNormal && !tieneHuecoDisco) continue;

        let prioridad = 0;
        if (enemyPokemonEncaja(u.pokemon)) prioridad += 10;
        if (_esPokemonClave(u)) prioridad += 50;
        // ⭐ Los MÁS PODEROSOS (3★ > 2★ > 1★) deben recibir objetos primero.
        if (u.nivel === 3) prioridad += 300;
        else if (u.nivel === 2) prioridad += 120;

        if (objetosNormales.length === 0) prioridad += 15;
        if (objetosNormales.length === 1) prioridad += 5;

        ordenPokemon.push({ unidad: u, indice: i, prioridad: prioridad });
    }
    ordenPokemon.sort((a, b) => b.prioridad - a.prioridad);

    // ============================================================
    // 🆕 FIX v20: REASIGNAR OBJETOS DE POKÉMON MALOS A BUENOS
    // ============================================================
    let reasignaciones = 0;

    function _reasignarObjetosEnemigo() {
        if (!enemyBaulObjetos) enemyBaulObjetos = [];

        let peores = [];
        for (let i = 0; i < enemyBoard.length; i++) {
            const u = enemyBoard[i];
            if (!u || u.esZacian || u.esArticuno) continue;
            if (!u.objetos || u.objetos.length === 0) continue;

            // ⭐ No quitar objetos a unidades fuertes (2★/3★): solo a 1★,
            // para que "los más poderosos" conserven sus objetos.
            if ((u.nivel || 1) >= 2) continue;
            const encaja = enemyPokemonEncaja(u.pokemon);
            if (!encaja) {
                const utilidad = evaluarPokemon(u.pokemon);
                peores.push({ unidad: u, indice: i, utilidad: utilidad });
            }
        }
        peores.sort((a, b) => a.utilidad - b.utilidad);

        if (peores.length === 0) return;

        let buenos = [];
        for (let i = 0; i < enemyBoard.length; i++) {
            const u = enemyBoard[i];
            if (!u || u.esZacian || u.esArticuno) continue;
            if (!enemyPokemonEncaja(u.pokemon)) continue;

            const objetosNormales = (u.objetos || []).filter(o => {
                const od = OBJETOS[o];
                return !(od && od.efecto && od.efecto.esDiscoUlti);
            });
            if (objetosNormales.length >= 2) continue;

            const utilidad = evaluarPokemon(u.pokemon);
            buenos.push({ unidad: u, indice: i, utilidad: utilidad });
        }
        buenos.sort((a, b) => b.utilidad - a.utilidad);

        if (buenos.length === 0) return;

        for (let peor of peores) {
            for (let b = 0; b < buenos.length; b++) {
                const bueno = buenos[b];
                if (!bueno.unidad.objetos) bueno.unidad.objetos = [];

                const objetosNormalesBueno = bueno.unidad.objetos.filter(o => {
                    const od = OBJETOS[o];
                    return !(od && od.efecto && od.efecto.esDiscoUlti);
                });
                if (objetosNormalesBueno.length >= 2) continue;

                // 🧠 Solo mover objetos que el destino pueda aprovechar
                // (no quitar la Cuchara a un especial para dársela a un físico).
                const idxObj = peor.unidad.objetos.findIndex(function (o) {
                    return _objetoEncajaConPerfil(bueno.unidad, o);
                });
                if (idxObj === -1) continue;

                const obj = peor.unidad.objetos.splice(idxObj, 1)[0];
                if (!obj) continue;

                if (typeof aplicarObjeto === 'function' && aplicarObjeto(bueno.unidad, obj)) {
                    reasignaciones++;
                    addConsoleMessage(
                        `🤖 ${rivalNombre()}: ${obj} reasignado de ${peor.unidad.pokemon.nombre} a ${bueno.unidad.pokemon.nombre}`,
                        'enemy'
                    );
                } else {
                    if (enemyBaulObjetos.length < CONFIG.MAX_BAUL) {
                        enemyBaulObjetos.push(obj);
                    }
                }

                if (peor.unidad.objetos.length === 0) break;
            }
        }
    }

    if (typeof aplicarObjeto === 'function') {
        _reasignarObjetosEnemigo();
    }

        // ============================================================
    // 🆕 FIX: PRIORIDAD MÁXIMA AL DISCO DEFINITIVO
    // ============================================================
    let equipado = reasignaciones > 0;

    // ============================================================
    // 🦊 PIEDRAS EVOLUTIVAS: usar sobre Eevee 2★/3★ según estrategia
    // ============================================================
    if (typeof esPiedraEvolutiva === 'function') {
        const candidatosEevee = [...enemyBoard, ...enemyBanquillo]
            .filter(u => typeof _unidadEeveeEvoluible === 'function' && _unidadEeveeEvoluible(u));
        for (const eevee of candidatosEevee) {
            const idxPiedra = _elegirPiedraEvolutivaParaUnidad(enemyBaulObjetos, eevee, enemyEstrategia);
            if (idxPiedra === -1) continue;
            const nombrePiedra = enemyBaulObjetos[idxPiedra];
            if (aplicarObjeto(eevee, nombrePiedra)) {
                enemyBaulObjetos.splice(idxPiedra, 1);
                addConsoleMessage(`🦊 ${rivalNombre()}: usó ${nombrePiedra} en Eevee (${eevee.nivel}★) → ${eevee.pokemon.nombre}`, 'enemy');
                if (typeof aplicarSinergiasEnemigo === 'function') aplicarSinergiasEnemigo();
                if (typeof renderizar === 'function') renderizar();
                equipado = true;
            }
        }
    }

    const idxDisco = enemyBaulObjetos.indexOf("Disco Definitivo");
    const _maxDiscosEquipo = (typeof maxDiscosPorNivelEquipo === 'function') ? maxDiscosPorNivelEquipo(enemyLevel) : (enemyLevel >= 8 ? 2 : 1);
    const _discosEquipadosEquipo = (typeof contarDiscosEnUnidades === 'function') ? contarDiscosEnUnidades([...enemyBoard, ...enemyBanquillo]) : 0;
    // 💿 Si ya tiene el máximo equipado, cualquier Disco sobrante del baúl
    // se elimina (evita ver 2-3 Discos en el baúl rival).
    if (idxDisco !== -1 && _discosEquipadosEquipo >= _maxDiscosEquipo) {
        for (let i = enemyBaulObjetos.length - 1; i >= 0; i--) {
            if (enemyBaulObjetos[i] === "Disco Definitivo") enemyBaulObjetos.splice(i, 1);
        }
    }
    if (idxDisco !== -1 && _discosEquipadosEquipo < _maxDiscosEquipo) {
        const candidatosDisco = [...enemyBoard, ...enemyBanquillo].filter(u => {
            if (!u || u.esZacian || u.esArticuno || u.nivel < 2) return false;
            const discos = (u.objetos || []).filter(o => {
                const od = OBJETOS[o];
                return od && od.efecto && od.efecto.esDiscoUlti;
            });
            return discos.length === 0;
        });
        if (candidatosDisco.length > 0) {
            // 🧠 Elegir al que más partido saca a la ULTI: primero nivel
            // (3★ > 2★), luego coste (Pokémon más fuertes) y, a igualdad,
            // el que tenga más daño. Antes solo miraba el nivel y, si había
            // varios 2★, se lo quedaba el primero del array (p. ej. Machoke
            // en vez de Urshifu).
            const _puntuacionDisco = (u) => {
                const nivel = u.nivel || 1;
                const coste = (u.pokemon && u.pokemon.coste) || 1;
                const dano = Math.max(u.ataque || 0, u.ataqueEspecial || 0);
                return nivel * 1000000 + coste * 100000 + dano;
            };
            candidatosDisco.sort((a, b) => _puntuacionDisco(b) - _puntuacionDisco(a));
            const targetDisco = candidatosDisco[0];
            if (aplicarObjeto(targetDisco, "Disco Definitivo")) {
                enemyBaulObjetos.splice(idxDisco, 1);
                addConsoleMessage(`💿 ${rivalNombre()} equipó Disco Definitivo a ${targetDisco.pokemon.nombre} (prioridad)`, 'enemy');
                equipado = true;
            }
        }
    }

    // ============================================================
    // 2) Para cada Pokémon, intentar equipar sus recomendados
    // ============================================================
    for (let item of ordenPokemon) {
        let u = item.unidad;

        const objetosNormales = (u.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return !(od && od.efecto && od.efecto.esDiscoUlti);
        });
        const discosEquipados = (u.objetos || []).filter(o => {
            const od = OBJETOS[o];
            return od && od.efecto && od.efecto.esDiscoUlti;
        });
        const tieneHuecoNormal = objetosNormales.length < 2;
        const tieneHuecoDisco = discosEquipados.length < 1 && u.nivel >= 2;

        if (!tieneHuecoNormal && !tieneHuecoDisco) continue;

        const recomendados = (typeof getObjetosRecomendados === 'function')
            ? getObjetosRecomendados(u.pokemon)
            : [];

        for (let nombreRec of recomendados) {
            // 🦊 Las piedras se gestionan en su bloque dedicado
            if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombreRec)) continue;
            const idxBaul = enemyBaulObjetos.indexOf(nombreRec);
            if (idxBaul === -1) continue;

            const objeto = OBJETOS[nombreRec];
            if (!objeto) continue;

            const esDisco = objeto.efecto && objeto.efecto.esDiscoUlti;
            if (esDisco && !tieneHuecoDisco) continue;
            if (!esDisco && !tieneHuecoNormal) continue;

            if (objeto.requerido) {
                let tieneTipo = false;
                if (u.pokemon.tipos) {
                    for (let tipo of u.pokemon.tipos) {
                        if (tipo === objeto.requerido) { tieneTipo = true; break; }
                    }
                }
                if (!tieneTipo) continue;
            }

                        // 🆕 FIX: no equipar el mismo objeto 2 veces al mismo Pokémon
            if (u.objetos && u.objetos.includes(nombreRec)) continue;

                        // 🆕 FIX: no equipar el mismo objeto 2 veces al mismo Pokémon
            if (u.objetos && u.objetos.includes(nombreRec)) continue;

            // 🧠 No dar objetos de At. Especial a un físico (ni al contrario)
            if (!_objetoEncajaConPerfil(u, nombreRec)) continue;

            if (aplicarObjeto(u, nombreRec)) {
                enemyBaulObjetos.splice(idxBaul, 1);
                addConsoleMessage(`🤖 ${rivalNombre()} equipó ${nombreRec} a ${u.pokemon.nombre} (recomendado)`, 'enemy');
                aplicarSinergiasEnemigo();
                renderizar();
                equipado = true;
                break;
            }
        }
    }

    // ============================================================
    // 3) Fallback
    // ============================================================
    if (enemyBaulObjetos.length > 0) {
        for (let item of ordenPokemon) {
            let u = item.unidad;

            const objetosNormales = (u.objetos || []).filter(o => {
                const od = OBJETOS[o];
                return !(od && od.efecto && od.efecto.esDiscoUlti);
            });
            const discosEquipados = (u.objetos || []).filter(o => {
                const od = OBJETOS[o];
                return od && od.efecto && od.efecto.esDiscoUlti;
            });
            const tieneHuecoNormal = objetosNormales.length < 2;
            const tieneHuecoDisco = discosEquipados.length < 1 && u.nivel >= 2;

            if (!tieneHuecoNormal && !tieneHuecoDisco) continue;

            for (let j = enemyBaulObjetos.length - 1; j >= 0; j--) {
                const nombre = enemyBaulObjetos[j];
                const objeto = OBJETOS[nombre];
                if (!objeto) continue;
                // 🦊 Las piedras se gestionan en su bloque dedicado
                if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombre)) continue;

                const esDisco = objeto.efecto && objeto.efecto.esDiscoUlti;
                if (esDisco && !tieneHuecoDisco) continue;
                if (!esDisco && !tieneHuecoNormal) continue;

                if (objeto.requerido) {
                    let tieneTipo = false;
                    if (u.pokemon.tipos) {
                        for (let tipo of u.pokemon.tipos) {
                            if (tipo === objeto.requerido) { tieneTipo = true; break; }
                        }
                    }
                    if (!tieneTipo) continue;
                }

                                // 🆕 FIX: no equipar el mismo objeto 2 veces al mismo Pokémon
                if (u.objetos && u.objetos.includes(nombre)) continue;

                // 🧠 Si nadie del tablero aprovecha el objeto (p. ej. Cuchara
                // Peculiar con solo físicos), se queda guardado en el baúl.
                if (!_objetoEncajaConPerfil(u, nombre)) continue;

                if (aplicarObjeto(u, nombre)) {
                    enemyBaulObjetos.splice(j, 1);
                    addConsoleMessage(`🤖 ${rivalNombre()} equipó ${nombre} a ${u.pokemon.nombre} (fallback)`, 'enemy');
                    aplicarSinergiasEnemigo();
                    renderizar();
                    equipado = true;
                    break;
                }
            }
        }
    }

    // ============================================================
    // 🔁 REASIGNAR EL DISCO SI APARECE UNA UNIDAD CLARAMENTE MEJOR
    // ============================================================
    // Ejemplo: Machoke 2★ tiene el Disco y más tarde aparece Urshifu 2★
    // (coste mayor). El rival debe pasárselo. Solo se mueve si la mejora
    // es de al menos un escalón de coste (100.000) o de nivel, para no
    // cambiarlo cada ronda por diferencias mínimas de daño.
    try {
        const _maxDiscosReasignar = (typeof maxDiscosPorNivelEquipo === 'function')
            ? maxDiscosPorNivelEquipo(enemyLevel)
            : (enemyLevel >= 8 ? 2 : 1);
        if (_maxDiscosReasignar > 0) {
            const _esDisco = (o) => {
                const od = OBJETOS[o];
                return !!(od && od.efecto && od.efecto.esDiscoUlti);
            };
            const _datosDisco = (u) => ({
                nivel: u.nivel || 1,
                coste: (u.pokemon && u.pokemon.coste) || 1,
                // Poder real aproximado: daño + una parte del HP.
                poder: (u.ataque || 0) + (u.ataqueEspecial || 0) + (u.maxHp || 0) / 30
            });
            const _puntosDisco = (u) => {
                const d = _datosDisco(u);
                return d.nivel * 1000000 + d.coste * 100000 + d.poder;
            };
            const _elegibles = [...enemyBoard, ...enemyBanquillo].filter(u =>
                u && !u.esZacian && !u.esArticuno && (u.nivel || 1) >= 2
            );
            const _conDisco = _elegibles.filter(u => (u.objetos || []).some(_esDisco));
            const _sinDisco = _elegibles.filter(u => !(u.objetos || []).some(_esDisco));

            if (_conDisco.length > 0 && _sinDisco.length > 0) {
                const _peorCon = _conDisco.reduce((a, b) => (_puntosDisco(a) <= _puntosDisco(b) ? a : b));
                const _mejorSin = _sinDisco.reduce((a, b) => (_puntosDisco(a) >= _puntosDisco(b) ? a : b));

                const _dMejor = _datosDisco(_mejorSin);
                const _dPeor = _datosDisco(_peorCon);
                const _mejoraNivel = _dMejor.nivel > _dPeor.nivel;
                const _mejoraCoste = _dMejor.coste > _dPeor.coste;
                // Mismo coste (o mayor) y bastante más poder real: cubre el
                // caso Machoke 2★ → Urshifu 2★ (mismo coste, mejores stats).
                const _mejoraPoder = _dMejor.coste >= _dPeor.coste && _dMejor.poder >= _dPeor.poder + 30;
                if (_mejoraNivel || _mejoraCoste || _mejoraPoder) {
                    const _idxDiscoPeor = _peorCon.objetos.indexOf("Disco Definitivo");
                    if (_idxDiscoPeor !== -1) {
                        _peorCon.objetos.splice(_idxDiscoPeor, 1);
                        if (typeof recalcularEfectosObjetos === 'function') recalcularEfectosObjetos(_peorCon);
                        _peorCon.tieneDiscoUlti = false;
                        _peorCon.ultiCarga = 0;
                        _peorCon.ultiLista = false;
                        _peorCon._ultiAvisada = false;

                        if (aplicarObjeto(_mejorSin, "Disco Definitivo")) {
                            addConsoleMessage(
                                `🔁 ${rivalNombre()}: Disco Definitivo reasignado de ${_peorCon.pokemon.nombre} a ${_mejorSin.pokemon.nombre}`,
                                'enemy'
                            );
                            equipado = true;
                        } else if (enemyBaulObjetos.length < CONFIG.MAX_BAUL) {
                            // Si no se pudo equipar, devolverlo al baúl.
                            enemyBaulObjetos.push("Disco Definitivo");
                        }
                    }
                }
            }
        }
    } catch (e) { }

    return equipado;
}

function enemyComprarObjetoExperto() {
    if (enemyCombatiendo) return false;
    if (enemyObjetoCompradoEstaRonda) return false;
    if (typeof enemyBaulObjetos === 'undefined' || enemyBaulObjetos.length >= CONFIG.MAX_BAUL) return false;
    if (!enemyObjetosEnTienda || enemyObjetosEnTienda.length === 0) return false;

    // 🆕 FIX v23 #32: solo considerar Chips de tipos de la ESTRATEGIA,
    // no de Pokémon sueltos. Chip Planta ya no se compra si Lorelei
    // no es Planta.
    function objetoEncajaConEstrategia(nombre) {
        const obj = OBJETOS[nombre];
        if (!obj) return false;

        const tipoObjeto = (obj.efecto && obj.efecto.tipoBonus)
            ? obj.efecto.tipoBonus
            : (obj.requerido || null);

        if (!tipoObjeto) return true;

        // 🆕 FIX v23 #32: solo considerar tipos de la ESTRATEGIA.
        if (!enemyEstrategia.tipos.includes(tipoObjeto)) {
            return false;
        }

        const tieneTipo = [...enemyBoard, ...enemyBanquillo].some(u =>
            u && u.pokemon && u.pokemon.tipos && u.pokemon.tipos.includes(tipoObjeto)
        );
        return tieneTipo;
    }

    function scoreObjeto(nombre) {
        const obj = OBJETOS[nombre];
        if (!obj) return -999;

        // 🦊 Piedras evolutivas: solo si encajan con la estrategia y hay Eevee 2★/3★
        if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombre)) {
            return _enemigoQuierePiedraEvolutiva(nombre) ? 600 : -999;
        }

        if (!objetoEncajaConEstrategia(nombre)) return -999;

        let score = 0;

        if (obj.efecto && obj.efecto.tipoBonus) {
            for (let u of [...enemyBoard, ...enemyBanquillo]) {
                if (u && u.pokemon.tipos && u.pokemon.tipos.includes(obj.efecto.tipoBonus)) {
                    score += 30;
                }
            }
        }

        if (obj.unico && enemyBaulObjetos.includes(nombre)) {
            score -= 50;
        }

        if (obj.efecto) {
            if (obj.efecto.damagePercent || obj.efecto.attackPercent || obj.efecto.spAttackPercent) {
                score += 10;
            }
            if (obj.efecto.hpBonus || obj.efecto.defense || obj.efecto.spDefense) {
                score += 8;
            }
            if (obj.efecto.regenPorSegundo || obj.efecto.escudoPorcentaje) {
                score += 12;
            }

            // 🧠 No comprar objetos de daño que nadie del equipo aprovecha
            const soloEspecial = !!obj.efecto.spAttackPercent && !obj.efecto.attackPercent;
            const soloFisico = !!obj.efecto.attackPercent && !obj.efecto.spAttackPercent;
            if (soloEspecial || soloFisico) {
                const perfil = soloEspecial ? 'especial' : 'fisico';
                if (!_equipoTienePerfil([...enemyBoard, ...enemyBanquillo], perfil)) score = -999;
            }
        }

        return score;
    }

        let objetosPriorizados = [...enemyObjetosEnTienda].sort((a, b) => {
        return scoreObjeto(b) - scoreObjeto(a);
    });

    // 🆕 FIX 4: separar en 2 grupos:
    //   1. Chips de tipos de la ESTRATEGIA (útiles)
    //   2. Objetos genéricos (siempre útiles si el Pokémon puede equiparlos)
    // Chips de tipos que NO son de la estrategia → descartar SIEMPRE.
        const chipsUtiles = [];
    const objetosGenericos = [];

    for (let nombre of objetosPriorizados) {
        const obj = OBJETOS[nombre];
        if (!obj) continue;

        // 🧠 Descartar objetos que nadie del equipo puede aprovechar
        // (scoreObjeto ya devuelve -999 en esos casos).
        if (scoreObjeto(nombre) <= -900) continue;

        const esChip = obj.efecto && obj.efecto.tipoBonus;
        if (esChip) {
            // 🆕 FIX: Si es un Chip y NO es de su estrategia, se descarta SIEMPRE.
            if (enemyEstrategia.tipos.includes(obj.efecto.tipoBonus)) {
                const tieneTipo = [...enemyBoard, ...enemyBanquillo].some(u =>
                    u && u.pokemon && u.pokemon.tipos && u.pokemon.tipos.includes(obj.efecto.tipoBonus)
                );
                if (tieneTipo) chipsUtiles.push(nombre);
            }
        } else {
            // Objetos normales
            if (obj.requerido) {
                const tieneTipo = [...enemyBoard, ...enemyBanquillo].some(u =>
                    u && u.pokemon && u.pokemon.tipos && u.pokemon.tipos.includes(obj.requerido)
                );
                if (!tieneTipo) continue;
            }
            objetosGenericos.push(nombre);
        }
    }

    const listaFinal = [...chipsUtiles, ...objetosGenericos];

    if (listaFinal.length === 0) {
        console.log(`   🚫 ${rivalNombre()} no encontró objetos útiles (solo chips inútiles)`);
        return false;
    }

        const objetoElegido = listaFinal[0];
    enemyBaulObjetos.push(objetoElegido);
    const index = enemyObjetosEnTienda.indexOf(objetoElegido);
    if (index !== -1) enemyObjetosEnTienda.splice(index, 1);
    enemyObjetoCompradoEstaRonda = true;

    // 🆕 FIX: también guardar el objeto en el rival del torneo para el snapshot
    if (window.torneoRivales && window.rivalActual) {
        const rivalEnTorneo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
        if (rivalEnTorneo) {
            if (!rivalEnTorneo.objetosAcumulados) rivalEnTorneo.objetosAcumulados = [];
            rivalEnTorneo.objetosAcumulados.push(objetoElegido);
        }
    }

    const esChipElegido = OBJETOS[objetoElegido].efecto && OBJETOS[objetoElegido].efecto.tipoBonus;
    if (esChipElegido) {
        addConsoleMessage(`🤖 ${rivalNombre()} compró ${objetoElegido} (CHIP de ${OBJETOS[objetoElegido].efecto.tipoBonus})`, 'enemy');
    } else {
        addConsoleMessage(`🤖 ${rivalNombre()} compró ${objetoElegido} (OBJETO)`, 'enemy');
    }

    // Equipar inmediatamente lo que acaba de comprar
    if (typeof enemyEquiparObjetos === 'function') {
        enemyEquiparObjetos();
    }

    return true;
}

// ============================================================
// 🆕 COMPRA DE OBJETO GARANTIZADA POR RONDA DE OBJETOS
// ============================================================
function enemyComprarObjetoGarantizado() {
    if (window.modoDosJugadores) return false;
    if (window.enRondaPvE === true) return false;
    if (enemyCombatiendo) return false;

    const esRondaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(ronda));
    if (!esRondaObjetos) return false;

    if (typeof enemyObjetoCompradoEstaRonda !== 'undefined' && enemyObjetoCompradoEstaRonda) {
        console.log(`   🚫 ${rivalNombre()} ya compró objeto esta ronda`);
        return false;
    }

    // 🆕 FIX: si el rival ya compró su objeto en avanzarRivalUnTurno
    // (torneo.js), no comprar OTRO aquí. Evita duplicados.
    if (window.rivalActual && window.torneoRivales) {
        const rivalEnTorneo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
        if (rivalEnTorneo && rivalEnTorneo._objetoCompradoEstaRonda) {
            console.log(`   🚫 ${rivalNombre()} ya compró objeto en su turno de avance (torneo.js)`);
            return false;
        }
    }

    if (typeof enemyBaulObjetos === 'undefined' || !Array.isArray(enemyBaulObjetos)) return false;
    if (enemyBaulObjetos.length >= CONFIG.MAX_BAUL) {
        console.log(`   🚫 ${rivalNombre()} baúl lleno`);
        return false;
    }

    if (!enemyObjetosEnTienda || enemyObjetosEnTienda.length === 0) {
        if (typeof generarObjetosTienda === 'function') {
            enemyObjetosEnTienda = generarObjetosTienda().filter(nombre =>
                typeof esPiedraEvolutiva !== 'function' || !esPiedraEvolutiva(nombre) || _enemigoQuierePiedraEvolutiva(nombre)
            );
            console.log(`   📦 ${rivalNombre()}: tienda de objetos generada (${enemyObjetosEnTienda.length} objetos)`);
        }
    }

    if (!enemyObjetosEnTienda || enemyObjetosEnTienda.length === 0) {
        console.log(`   ⚠️ ${rivalNombre()}: no hay objetos que comprar`);
        return false;
    }

    let mejorObjeto = null;
    let mejorScore = -Infinity;

    for (let nombre of enemyObjetosEnTienda) {
        const obj = OBJETOS[nombre];
        if (!obj) continue;

        let score = 0;

        // 🦊 Piedras evolutivas: solo si encajan con la estrategia y hay Eevee 2★/3★
        if (typeof esPiedraEvolutiva === 'function' && esPiedraEvolutiva(nombre)) {
            score = _enemigoQuierePiedraEvolutiva(nombre) ? 600 : -999;
        } else if (obj.efecto && obj.efecto.tipoBonus) {
            if (enemyEstrategia && enemyEstrategia.tipos && enemyEstrategia.tipos.includes(obj.efecto.tipoBonus)) {
                score += 100;
            } else {
                score = -999; // 🆕 descartar chips que no son de la estrategia
            }
        }

        if (obj.efecto) {
            if (obj.efecto.damagePercent || obj.efecto.attackPercent || obj.efecto.spAttackPercent) score += 10;
            if (obj.efecto.hpBonus || obj.efecto.defense || obj.efecto.spDefense) score += 8;
            if (obj.efecto.regenPorSegundo || obj.efecto.escudoPorcentaje) score += 12;

            // 🧠 No comprar objetos de daño que nadie del equipo aprovecha
            const soloEspecialG = !!obj.efecto.spAttackPercent && !obj.efecto.attackPercent;
            const soloFisicoG = !!obj.efecto.attackPercent && !obj.efecto.spAttackPercent;
            if (soloEspecialG || soloFisicoG) {
                const perfilG = soloEspecialG ? 'especial' : 'fisico';
                if (!_equipoTienePerfil([...enemyBoard, ...enemyBanquillo], perfilG)) score = -999;
            }
        }

        if (obj.requerido) {
            const tieneTipo = [...enemyBoard, ...enemyBanquillo].some(u =>
                u && u.pokemon && u.pokemon.tipos && u.pokemon.tipos.includes(obj.requerido)
            );
            if (!tieneTipo) score = -999;
        }

        if (score > mejorScore) {
            mejorScore = score;
            mejorObjeto = nombre;
        }
    }

    if (!mejorObjeto || mejorScore <= -900) {
        console.log(`   ⚠️ ${rivalNombre()}: ningún objeto útil en la tienda (solo chips de otra estrategia)`);
        return false;
    }

        enemyBaulObjetos.push(mejorObjeto);
    const idx = enemyObjetosEnTienda.indexOf(mejorObjeto);
    if (idx !== -1) enemyObjetosEnTienda.splice(idx, 1);
    if (typeof enemyObjetoCompradoEstaRonda !== 'undefined') enemyObjetoCompradoEstaRonda = true;

    // 🆕 FIX: guardar el objeto en el rival del torneo para el snapshot
    if (window.torneoRivales && window.rivalActual) {
        const rivalEnTorneo = window.torneoRivales.find(r => r.nombre === window.rivalActual.nombre);
        if (rivalEnTorneo) {
            if (!rivalEnTorneo.objetosAcumulados) rivalEnTorneo.objetosAcumulados = [];
            rivalEnTorneo.objetosAcumulados.push(mejorObjeto);
        }
    }

    if (typeof addConsoleMessage === 'function') {
        addConsoleMessage(`🤖 ${rivalNombre()} compró ${mejorObjeto} (ronda de objetos)`, 'enemy');
    }

    if (typeof enemyEquiparObjetos === 'function') {
        enemyEquiparObjetos();
    }

    return true;
}
