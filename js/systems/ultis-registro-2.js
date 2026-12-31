// ============================================================
// REGISTRO DE ULTIS - PARTE 2 (COSTE 3)
// ============================================================
// La clave del objeto es el `id` de la ulti.
// Si la ulti no tiene `id`, se usa el nombre convertido a slug.
//
// ⚠️ TODAS las descripciones y comentarios en español.
//
// 🔧 v3 FIX:
//   - aguijon-letal: dispara desde su posición, luego cambia
//     de columna (zigzag entre columnas con enemigos).
//   - danza-pelusa: NO se mueve, daña y cura en su propia casilla.
//   - sonidos: cada ulti llama a SU PROPIO sonido (slug propio).
//   - rayozapdos usa rayo.mp3 existente.
// ============================================================

Object.assign(ULTIS_REGISTRO, {

    // ============================================================
    // ===== ABSOL - CERCENADOR UMBRÍO =====
    // ============================================================
    "cercenador-umbrio": {
        nombre: "Cercenador Umbrío",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌑 ${atacante.pokemon.nombre} desata CERCENADOR UMBRÍO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) {
                log(`   ⚠️ No hay enemigos vivos`);
                return false;
            }

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            if (!posAtk) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posObjetivo) return false;

            const enemigosEnArea = [objetivoFinal];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posObjetivo, 2);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) * 0.01;
            atacante.actualizarStats();
            log(`   🛡️ ${atacante.pokemon.nombre} es inmune al daño durante el ataque`);

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Cercenador Umbrío', 0.5);
            }

            const duracionProteccion = 900 + enemigosEnArea.length * 100 + 200;
            window.EstadosNombreCombate?.registrar(atacante, 'proteccion-absol', duracionProteccion);
            const vfxProteccion = window.vfxFamilias?.start('cercenador-proteccion', atacante, null, [], {duration:duracionProteccion});
            if (!vfxProteccion && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Tajo Umbrío',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoGolpe = Math.max(1, Math.floor((atacante.ataque || 0) * 0.58));
            for (let i = 0; i < 5; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const areaCercenador = [posObjetivo,...(typeof movCasillasEnArea === 'function'?movCasillasEnArea(posObjetivo,2):[])];
                    window.vfxFamilias?.start('cercenador-oleada', atacante, null, [], {area:areaCercenador,phase:i});
                    enemigosEnArea.forEach((enemigo, idx) => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            const vfxImpacto = window.vfxFamilias?.start('cercenador-impacto', atacante, enemigo, [], {phase:i});
                            if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') {
                                movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.GRAY,
                                    icono: 'mov:Tajo Umbrío',
                                    intensidad: i === 0 ? 'strong' : 'soft',
                                    sizeIcono: i === 0 ? 'large' : 'small',
                                    duracionMs: 500
                                });
                            }
                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, enemigo, dañoGolpe, false);
                            }
                        }, idx * 60);
                    });
                }, i * 120);
            }

            const tiempoCuchillas = 5 * 120 + 300;
            const dañoCuchilla = Math.max(1, Math.floor((atacante.ataque || 0) * ((atacante.nivel || 1) === 3 ? 3.60 : 1.20)));

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                enemigosEnArea.forEach((enemigo, idx) => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const vfxCuchilla = window.vfxFamilias?.start('cercenador-cuchilla', atacante, enemigo);
                        if (!vfxCuchilla && typeof movMostrarLineaProyectil === 'function') {
                            movMostrarLineaProyectil(atacante, enemigo, 'rgba(75, 85, 99, 0.95)', 400);
                        }
                        if (!vfxCuchilla && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.GRAY,
                                icono: 'mov:Tajo Umbrío',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 800
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoCuchilla, false);
                        }
                    }, idx * 100);
                });
            }, tiempoCuchillas);

            const tiempoEjecucion = tiempoCuchillas + enemigosEnArea.length * 100 + 200;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const estabaVivo = atacante.hp > 0 && !atacante.muerto;
                atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) / 0.01;
                atacante.actualizarStats();
                let ejecutados = 0;
                for (let enemigo of enemigosEnArea) {
                    if (enemigo.hp <= 0 || enemigo.muerto) continue;
                    const porcentajeHP = enemigo.hp / enemigo.maxHp;
                    if (porcentajeHP < 0.30) {
                        const vfxEjecucion = window.vfxFamilias?.start('absol-ejecucion', atacante, enemigo);
                        if (!vfxEjecucion && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.GRAY,
                                icono: 'mov:Tajo Umbrío',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 1200
                            });
                        }
                        const dañoMortal = enemigo.hp;
                        enemigo.hp = 0;
                        enemigo.muerto = true;
                        enemigo.damageTaken = (enemigo.damageTaken || 0) + dañoMortal;
                        atacante.damageDealt = (atacante.damageDealt || 0) + dañoMortal;
                        if (typeof actualizarCopiaEstadisticas === 'function') {
                            actualizarCopiaEstadisticas(atacante, 'damageDealt', dañoMortal);
                            actualizarCopiaEstadisticas(enemigo, 'damageTaken', dañoMortal);
                        }
                        if (typeof obtenerPosicionUnidadActual === 'function') {
                            const pos = obtenerPosicionUnidadActual(enemigo);
                            if (pos && pos.elemento && typeof ocultarUnidadMuerta === 'function') {
                                ocultarUnidadMuerta(pos.elemento);
                            }
                        }
                        ejecutados++;
                        log(`   💀 ¡${enemigo.pokemon.nombre} EJECUTADO!`);
                    }
                }
                if (ejecutados > 0) {
                    log(`   💀 ${ejecutados} enemigo(s) eliminado(s) por ejecución`);
                }

                if (estabaVivo) {
                    const costeHP = Math.floor(atacante.maxHp * 0.10);
                    const hpAntesCoste = atacante.hp;
                    atacante.hp = Math.max(1, atacante.hp - costeHP);
                    if (atacante.hp < hpAntesCoste) window.vfxFamilias?.start('cercenador-coste', atacante);
                    if (typeof actualizarCopiaEstadisticas === 'function') {
                        actualizarCopiaEstadisticas(atacante, 'damageTaken', costeHP);
                    }
                    log(`   💔 ${atacante.pokemon.nombre} pierde ${costeHP} HP al terminar (10%)`);

                    if (typeof obtenerPosicionUnidadActual === 'function') {
                        const pos = obtenerPosicionUnidadActual(atacante);
                        if (pos && pos.elemento && typeof actualizarBarraVidaPokemon === 'function') {
                            actualizarBarraVidaPokemon(pos.elemento, atacante.hp, atacante.maxHp, costeHP, atacante);
                        }
                    }
                }
            }, tiempoEjecucion);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== CLEFABLE - BESO DRENAJE =====
    // ============================================================
    "beso-drenaje": {
        nombre: "Beso Drenaje",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`💋 ${atacante.pokemon.nombre} usa BESO DRENAJE!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];
            const areaBeso = typeof movCasillasEnArea === 'function'?movCasillasEnArea(posAtacante,2):[];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = areaBeso;
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Beso Drenaje', 0.5);
            }

            const anclaBeso = window.vfxFamilias?.capturarPosicion?.(atacante);
            const vfxBeso = window.vfxFamilias?.start('beso-drenaje-clefable', atacante, null, [], {area:areaBeso});
            if (!vfxBeso && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PINK,
                    icono: 'mov:Beso Drenaje',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            // 80% Ataque Esp. (el 240% de 3★ lo aplica el factor de estrellas de la descripción en movAplicarDaño)
            const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.80));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxImpactoBeso = window.vfxFamilias?.start('beso-drenaje-impacto', atacante, enemigo);
                    if (!vfxImpactoBeso && typeof movMostrarLineaProyectil === 'function') {
                        movMostrarLineaProyectil(atacante, enemigo, 'rgba(244, 114, 182, 0.95)', 400);
                    }
                    if (!vfxImpactoBeso && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PINK,
                            icono: 'mov:Beso Drenaje',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 800
                        });
                    }
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoBase, false);
                    }
                }, idx * 100);
            });

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
                if (aliadosVivos.length === 0) return;

                // 🎯 "el aliado Pokémon con menos HP" → el de menor HP actual (no porcentaje)
                aliadosVivos.sort((a, b) => (a.hp || 0) - (b.hp || 0));
                let objetivoCura = aliadosVivos[0];

                const curacion = Math.floor((atacante.ataqueEspecial || 0) * ((atacante.nivel || 1) === 3 ? 10.50 : 3.50));

                const vfxCorazon = window.vfxFamilias?.start('beso-drenaje-corazon', atacante, objetivoCura, [], {anchor:window.vfxFamilias?.capturarPosicion?.(atacante)||anclaBeso,friends:contexto.aliados||[]});
                if (!vfxCorazon && typeof movMostrarLineaProyectil === 'function') {
                    movMostrarLineaProyectil(atacante, objetivoCura, 'rgba(244, 114, 182, 0.95)', 600);
                }

                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!objetivoCura || objetivoCura.hp <= 0 || objetivoCura.muerto) {
                        const vivosAhora = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto).sort((a, b) => (a.hp || 0) - (b.hp || 0));
                        if (vivosAhora.length === 0) return;
                        objetivoCura = vivosAhora[0];
                    }
                    const hpAntesBeso = objetivoCura.hp;
                    if (typeof movCurar === 'function') {
                        movCurar(objetivoCura, curacion);
                    } else {
                        const curado = Math.min(curacion, objetivoCura.maxHp - objetivoCura.hp);
                        objetivoCura.hp += curado;
                        objetivoCura.healingDone = (objetivoCura.healingDone || 0) + curado;
                    }
                    const vfxCuracionBeso = objetivoCura.hp > hpAntesBeso && window.vfxFamilias?.start('beso-drenaje-curacion', atacante, objetivoCura, [], {origen:objetivoCura});
                    if (!vfxCuracionBeso && objetivoCura.hp > hpAntesBeso && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(objetivoCura, {
                            color: MOV_COLOR.GREEN,
                            icono: '💚',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 1200
                        });
                    }
                    log(`   💚 Corazón curativo → ${objetivoCura.pokemon.nombre} (+${curacion} HP)`);
                }, 300);
            }, enemigosEnArea.length * 100 + 200);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== ESPEON - PODER RESERVA =====
    // ============================================================
    "poder-reserva": {
        nombre: "Poder Reserva",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔮 ${atacante.pokemon.nombre} usa PODER RESERVA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) {
                log(`   ⚠️ No hay enemigos vivos`);
                return false;
            }
            // 🎯 Rango 4 casillas: solo rivales dentro del alcance
            const candidatos = enemigosVivos.filter(e => typeof movDistanciaChebyshev !== 'function' || movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) {
                log(`   ⚠️ No hay enemigos a rango 4`);
                return false;
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Poder Reserva', 0.5);
            }

            const vfxReserva = window.vfxFamilias?.start('poder-reserva-espeon', atacante);
            if (!vfxReserva && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Poder Reserva',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            // 45% Ataque Esp. por golpe (el 135% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoPorGolpe = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.45));
            const NUM_GOLPES = 15;

            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const enemigosActuales = candidatos.filter(e => e.hp > 0 && !e.muerto);
                    if (enemigosActuales.length === 0) return;

                    const objetivoAleatorio = enemigosActuales[Math.floor(Math.random() * enemigosActuales.length)];

                    const vfxReservaGolpe = window.vfxFamilias?.start('poder-reserva-proyectil', atacante, objetivoAleatorio, [], {phase:i});
                    if (!vfxReservaGolpe && typeof movMostrarLineaProyectil === 'function') {
                        movMostrarLineaProyectil(atacante, objetivoAleatorio, 'rgba(168, 85, 247, 0.95)', 300);
                    }
                    if (!vfxReservaGolpe && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(objetivoAleatorio, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Poder Reserva',
                            intensidad: i === 0 ? 'strong' : 'soft',
                            sizeIcono: i === 0 ? 'large' : 'small',
                            duracionMs: 400
                        });
                    }
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, objetivoAleatorio, dañoPorGolpe, false);
                    }
                }, i * 100);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== GLACEON - CAMPO GLACIAL =====
    // ============================================================
    "campo-glacial": {
        nombre: "Campo Glacial",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`❄️ ${atacante.pokemon.nombre} usa CAMPO GLACIAL!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 4);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posObjetivo) return false;

            const enemigosEnRombo = [objetivoFinal];
            const areaRombo = [];
            if (typeof movUnidadEnPosicion === 'function') {
                const filasMaxCG = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                const colsMaxCG = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                for (let df = -2; df <= 2; df++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        if (Math.abs(df) + Math.abs(dc) > 2) continue;
                        const f = posObjetivo.fila + df;
                        const c = posObjetivo.col + dc;
                        if (f < 0 || f >= filasMaxCG || c < 0 || c >= colsMaxCG) continue;
                        areaRombo.push({fila:f,col:c});
                        const u = movUnidadEnPosicion({ fila: f, col: c }, enemigosVivos);
                        if (u && !enemigosEnRombo.includes(u)) enemigosEnRombo.push(u);
                    }
                }
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Campo Glacial', 0.5);
            }

            const campoVfx = window.vfxFamilias?.start('campo-glacial-area',atacante,objetivoFinal,enemigosEnRombo,{area:areaRombo});
            if (!campoVfx && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Campo Glacial',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            // 220% Ataque Esp. (el 660% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.20));

            enemigosEnRombo.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const impacto = window.vfxFamilias?.start('glaceon-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.CYAN,
                            icono: 'mov:Campo Glacial',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        // ❄️ Congela 1.5 s
                        if (!enemigo.inmuneImpedimentos) {
                            enemigo.frozen = true;
                            enemigo.frozenRealInicio = performance.now();
                            enemigo.frozenDuracion = 1.5;
                            enemigo.frozenTimer = 1.5;

                            const congelado = window.vfxFamilias?.start('campo-glacial-congelado',atacante,enemigo,[],{origen:enemigo});
                            if (!congelado && typeof movMostrarEfectoVisual === 'function') {
                                movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.CYAN,
                                    icono: 'mov:Campo Glacial',
                                    intensidad: 'soft',
                                    sizeIcono: 'small',
                                    duracionMs: 1500,
                                    persistente: true,
                                    pulso: true,
                                    claseExtra: 'icon-frozen'
                                });
                            }
                        }

                        // 📈 Aumenta el daño que recibe un 10% (30% a 3★) durante 1.5 s
                        const ahoraCG = performance.now();
                        const amplHastaPrev = enemigo._dañoAmplificadoHasta || 0;
                        const amplFactorPrev = enemigo._dañoAmplificadoFactor;
                        const tokenCG = {};
                        enemigo._dañoAmplificadoToken = tokenCG;
                        enemigo._dañoAmplificadoFactor = ((atacante.nivel || 1) >= 3) ? 1.30 : 1.10;
                        enemigo._dañoAmplificadoHasta = Math.max(amplHastaPrev, ahoraCG + 1500);
                        window.EstadosNombreCombate?.registrar(enemigo,'vulnerable-glaceon',1500);
                        window.vfxFamilias?.start('campo-glacial-vulnerable',atacante,enemigo,[],{origen:enemigo});
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            // Si otro efecto lo reemplazó, no tocarlo
                            if (enemigo._dañoAmplificadoToken !== tokenCG) return;
                            delete enemigo._dañoAmplificadoToken;
                            enemigo._dañoAmplificadoHasta = (amplHastaPrev > performance.now()) ? amplHastaPrev : 0;
                            if (amplFactorPrev === undefined) delete enemigo._dañoAmplificadoFactor;
                            else enemigo._dañoAmplificadoFactor = amplFactorPrev;
                        }, 1500);
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== GOSSIFLEUR / ELDEGOSS - DANZA PELUSA =====
    // ============================================================
    // 🔧 v2 FIX: NO se mueve. Daña y cura en su propia casilla.
    // ============================================================
    "danza-pelusa": {
        nombre: "Danza Pelusa",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌿 ${atacante.pokemon.nombre} usa DANZA PELUSA!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Danza Pelusa', 0.5);
            }

            const areaDanza = typeof movCasillasEnArea==='function' ? movCasillasEnArea(posAtacante,1) : [];
            const salto = window.vfxFamilias?.start('danza-pelusa-salto',atacante,null,[],{area:areaDanza});
            if (!salto && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GREEN,
                    icono: 'mov:Danza Pelusa',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];

            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtacante, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            log(`   📍 Daño en área alrededor de (${posAtacante.fila},${posAtacante.col}): ${enemigosEnArea.length} enemigo(s)`);

            // 100% Ataque Esp. (el 300% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const impacto = window.vfxFamilias?.start('danza-pelusa-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GREEN,
                            icono: 'mov:Danza Pelusa',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                    // Retroceder: empujar 1 casilla alejándolo del atacante
                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                        const posE = movObtenerPosicionGlobal(enemigo);
                        if (posE) {
                            const dFila = Math.sign(posE.fila - posAtacante.fila);
                            const dCol = Math.sign(posE.col - posAtacante.col);
                            let nf = posE.fila;
                            let nc = posE.col;
                            if (Math.abs(posE.fila - posAtacante.fila) >= Math.abs(posE.col - posAtacante.col)) nf = posE.fila + dFila;
                            else nc = posE.col + dCol;
                            const filasMaxDP = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                            const colsMaxDP = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                            if (nf >= 0 && nf < filasMaxDP && nc >= 0 && nc < colsMaxDP) {
                                const todasDP = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                                const ocupadaDP = todasDP.some(u2 => {
                                    if (!u2 || u2 === enemigo || u2.hp <= 0 || u2.muerto) return false;
                                    const pu2 = movObtenerPosicionGlobal(u2);
                                    return pu2 && pu2.fila === nf && pu2.col === nc;
                                });
                                if (!ocupadaDP && typeof movSetPosicionGlobal === 'function') {
                                    const anchor = window.vfxFamilias?.capturarPosicion(enemigo);
                                    movSetPosicionGlobal(enemigo, nf, nc);
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                    if(anchor) window.vfxFamilias?.start('danza-pelusa-empuje',atacante,enemigo,[],{anchor});
                                    window.EstadosNombreCombate?.registrar(enemigo,'empujado',230);
                                }
                            }
                        }
                    }
                }, idx * 100);
            });

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const aliadosEnArea = [atacante];

            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtacante, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, aliadosVivos);
                    if (u && !aliadosEnArea.includes(u)) aliadosEnArea.push(u);
                }
            }

            const curacion = Math.floor((atacante.ataqueEspecial || 0) * ((atacante.nivel || 1) === 3 ? 18.00 : 6.00));

            aliadosEnArea.forEach((aliado, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;
                    const hpAntes = aliado.hp;
                    if (typeof movCurar === 'function') {
                        movCurar(aliado, curacion);
                    } else {
                        const curado = Math.min(curacion, aliado.maxHp - aliado.hp);
                        aliado.hp += curado;
                        aliado.healingDone = (aliado.healingDone || 0) + curado;
                    }
                    const curadoVfx = aliado.hp>hpAntes && window.vfxFamilias?.start('danza-pelusa-curacion',atacante,aliado,[],{origen:aliado});
                    if (aliado.hp>hpAntes && !curadoVfx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.GREEN,
                            icono: '💚',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }
                }, idx * 100);
            });

            log(`   💚 Curación de ${curacion} a ${aliadosEnArea.length} aliado(s) (incluido él mismo)`);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== HAUNTER / GENGAR - SOBRESALTO =====
    // ============================================================
    "sobresalto": {
        nombre: "Sobresalto",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`👻 ${atacante.pokemon.nombre} usa SOBRESALTO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            if (!posAtk) return false;

            let objetivoLejano = null;
            let maxDist = -1;
            for (let e of enemigosVivos) {
                const pe = movObtenerPosicionGlobal(e);
                if (!pe) continue;
                const d = Math.max(Math.abs(pe.fila - posAtk.fila), Math.abs(pe.col - posAtk.col));
                if (d > maxDist) {
                    maxDist = d;
                    objetivoLejano = e;
                }
            }
            if (!objetivoLejano) objetivoLejano = enemigosVivos[0];

            const posObj = movObtenerPosicionGlobal(objetivoLejano);
            if (!posObj) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Sobresalto', 0.5);
            }

            const filasMaxSB = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxSB = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const candidatas = [
                { fila: posObj.fila - 1, col: posObj.col },
                { fila: posObj.fila + 1, col: posObj.col },
                { fila: posObj.fila, col: posObj.col - 1 },
                { fila: posObj.fila, col: posObj.col + 1 },
                { fila: posObj.fila - 1, col: posObj.col - 1 },
                { fila: posObj.fila - 1, col: posObj.col + 1 },
                { fila: posObj.fila + 1, col: posObj.col - 1 },
                { fila: posObj.fila + 1, col: posObj.col + 1 }
            ].filter(c => c.fila >= 0 && c.fila < filasMaxSB && c.col >= 0 && c.col < colsMaxSB);

            let destinoElegido = null;
            for (let c of candidatas) {
                let ocupada = false;
                for (let e of enemigosVivos) {
                    const pe = movObtenerPosicionGlobal(e);
                    if (pe && pe.fila === c.fila && pe.col === c.col) { ocupada = true; break; }
                }
                if (!ocupada) {
                    for (let a of (contexto.aliados || [])) {
                        if (a === atacante) continue;
                        const pa = movObtenerPosicionGlobal(a);
                        if (pa && pa.fila === c.fila && pa.col === c.col) { ocupada = true; break; }
                    }
                }
                if (!ocupada) { destinoElegido = c; break; }
            }

            let portal = false;
            if (destinoElegido && typeof movSetPosicionGlobal === 'function') {
                const anchor = window.vfxFamilias?.capturarPosicion(atacante);
                movSetPosicionGlobal(atacante, destinoElegido.fila, destinoElegido.col, objetivoLejano);
                if (typeof renderizarCombate === 'function') renderizarCombate();
                portal = anchor && window.vfxFamilias?.start('fantasma-teletransporte',atacante,objetivoLejano,[],{anchor});
            }

                        if (!portal && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Sobresalto',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 600
                });
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const enemigosCerca = [objetivoLejano];
                const areaSB = [posObj];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posObj, 1);
                    for (let c of casillas) {
                        areaSB.push(c);
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosCerca.includes(u)) enemigosCerca.push(u);
                    }
                }

                // 250% Atq. Esp. (el 750% de 3★ lo aplica el factor de estrellas de la descripción)
                const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.50));

                window.vfxFamilias?.start('sobresalto-area',atacante,objetivoLejano,enemigosCerca,{area:areaSB});
                enemigosCerca.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const impacto = window.vfxFamilias?.start('sobresalto-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.PURPLE,
                                icono: 'mov:Sobresalto',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        if (enemigo.hp > 0 && !enemigo.muerto) {
                            if (!enemigo.inmuneImpedimentos) {
                                if (typeof movAplicarVeneno === 'function') {
                                    movAplicarVeneno(enemigo, ((atacante.nivel || 1) === 3 ? 120 : 40), 5, atacante);
                                }
                                const venenoVfx = window.vfxFamilias?.start('fantasma-veneno',atacante,enemigo,[],{origen:enemigo});
                                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                                    if (!venenoVfx && typeof movMostrarEfectoVisual === 'function') {
                                        movMostrarEfectoVisual(enemigo, {
                                            color: MOV_COLOR.VENOM,
                                            icono: 'mov:Sobresalto',
                                            intensidad: 'soft',
                                            sizeIcono: 'small',
                                            duracionMs: 5000,
                                            persistente: true,
                                            pulso: true,
                                            claseExtra: 'icon-poison'
                                        });
                                    }
                                }, 300);
                            }
                        }
                    }, idx * 100);
                });
            }, 300);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== KUBFU / URSHIFU - TORRENTE FURIOSO =====
    // ============================================================
    "torrente-furioso": {
        nombre: "Torrente Furioso",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌊 ${atacante.pokemon.nombre} desata TORRENTE FURIOSO!`);

            atacante._torrenteFuriosoActivo = true;
            atacante._torrenteFuriosoContador = 0;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Torrente Furioso', 0.5);
            }

            const aura = window.vfxFamilias?.start('kubfu-torrente',atacante,null);
            if (!aura && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:Torrente Furioso',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!aura && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.BLUE,
                        icono: 'mov:Torrente Furioso',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: 8000,
                        persistente: true,
                        pulso: true,
                        claseExtra: 'icon-torrent'
                    });
                }
            }, 400);

            const dañoBase = atacante.ataque || 1;
            const esTresTF = ((atacante.nivel || 1) >= 3);
            // Golpe Torrencial = Azote Torrencial: 3 golpes de 130% (330% a 3★)
            const pctAzoteTF = esTresTF ? 3.30 : 1.30;

            const elegirObjetivoTF = () => {
                const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                if (enemigosVivos.length === 0) return null;
                let objetivoFinal = objetivo;
                if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                    if (typeof movEncontrarObjetivo === 'function') {
                        objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                    }
                    if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
                }
                return objetivoFinal || null;
            };

            // 1) Ataque básico potenciado
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp <= 0 || atacante.muerto) return;
                const objetivoFinal = elegirObjetivoTF();
                if (!objetivoFinal) return;

                const dañoPotenciado = Math.max(1, Math.floor(dañoBase * 1.50));
                const golpe = window.vfxFamilias?.start('kubfu-remate',atacante,objetivoFinal);
                if (!golpe && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(59, 130, 246, 0.95)', 400);
                if (!golpe && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(objetivoFinal, {
                        color: MOV_COLOR.BLUE,
                        icono: 'mov:Torrente Furioso',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }
                if (typeof movAplicarDaño === 'function') {
                    movAplicarDaño(atacante, objetivoFinal, dañoPotenciado, false);
                }
            }, 700);

            // 2) Golpe Torrencial: 3 golpes. El 3.º es crítico garantizado (×1.5), empuja y hace daño en área
            const NUM_GOLPES_TF = 3;
            const dañoGolpeTF = Math.max(1, Math.floor(dañoBase * pctAzoteTF));
            for (let i = 0; i < NUM_GOLPES_TF; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const objetivoFinal = elegirObjetivoTF();
                    if (!objetivoFinal) return;
                    const esTerceroTF = (i === NUM_GOLPES_TF - 1);
                    const dañoFinalTF = esTerceroTF ? Math.max(1, Math.floor(dañoGolpeTF * 1.5)) : dañoGolpeTF;

                    const objetivosTF = [objetivoFinal];
                    if (esTerceroTF) {
                        const enemigosVivosTF = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                        const posObjTF = movObtenerPosicionGlobal(objetivoFinal);
                        if (posObjTF && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                            for (let c of movCasillasEnArea(posObjTF, 1)) {
                                const u = movUnidadEnPosicion(c, enemigosVivosTF);
                                if (u && !objetivosTF.includes(u)) objetivosTF.push(u);
                            }
                        }
                    }

                    objetivosTF.forEach((enemigo, idx) => {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            const golpe = window.vfxFamilias?.start(enemigo===objetivoFinal?(esTerceroTF?'kubfu-remate':'kubfu-golpe'):'agua-impacto',atacante,enemigo);
                            if (!golpe && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(59, 130, 246, 0.95)', 350);
                            if (!golpe && typeof movMostrarEfectoVisual === 'function') {
                                movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.BLUE,
                                    icono: 'mov:Torrente Furioso',
                                    intensidad: esTerceroTF ? 'strong' : 'soft',
                                    sizeIcono: esTerceroTF ? 'large' : 'small',
                                    duracionMs: 700
                                });
                            }
                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, enemigo, dañoFinalTF, esTerceroTF);
                            }
                        }, idx * 80);
                    });

                    // 🔄 El 3.er golpe empuja al objetivo 1 casilla
                    if (esTerceroTF && objetivoFinal.hp > 0 && !objetivoFinal.muerto && !objetivoFinal.inmuneImpedimentos) {
                        const origenObjTF = movObtenerPosicionGlobal(objetivoFinal);
                        const origenAtkTF = movObtenerPosicionGlobal(atacante);
                        if (origenObjTF && origenAtkTF) {
                            const dFilaTF = Math.sign(origenObjTF.fila - origenAtkTF.fila);
                            const dColTF = Math.sign(origenObjTF.col - origenAtkTF.col);
                            let nuevaFilaTF = origenObjTF.fila;
                            let nuevaColTF = origenObjTF.col;
                            if (Math.abs(origenObjTF.fila - origenAtkTF.fila) >= Math.abs(origenObjTF.col - origenAtkTF.col)) nuevaFilaTF = origenObjTF.fila + dFilaTF;
                            else nuevaColTF = origenObjTF.col + dColTF;
                            const filasMaxTF = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                            const colsMaxTF = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                            if (nuevaFilaTF >= 0 && nuevaFilaTF < filasMaxTF && nuevaColTF >= 0 && nuevaColTF < colsMaxTF) {
                                const todasTF = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                                const ocupadaTF = todasTF.some(u2 => {
                                    if (!u2 || u2 === objetivoFinal || u2.hp <= 0 || u2.muerto) return false;
                                    const pu2 = movObtenerPosicionGlobal(u2);
                                    return pu2 && pu2.fila === nuevaFilaTF && pu2.col === nuevaColTF;
                                });
                                if (!ocupadaTF && typeof movSetPosicionGlobal === 'function') {
                                    const anchor = window.vfxFamilias?.capturarPosicion(objetivoFinal);
                                    movSetPosicionGlobal(objetivoFinal, nuevaFilaTF, nuevaColTF);
                                    objetivoFinal._knockbackUntil = performance.now() + 1500;
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                    const empuje = anchor && window.vfxFamilias?.start('agua-empuje',atacante,objetivoFinal,[],{anchor});
                                    if (!empuje && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(objetivoFinal);
                                }
                            }
                        }
                    }
                }, 1200 + i * 250);
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { atacante._torrenteFuriosoActivo = false; }, 1200 + NUM_GOLPES_TF * 250 + 200);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== LAPRAS - A TODO LAPRAS =====
    // ============================================================
    "a-todo-lapras": {
        nombre: "A Todo Lapras",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌊 ${atacante.pokemon.nombre} usa A TODO LAPRAS!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtacante, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('A Todo Lapras', 0.5);
            }

            const areaOla = typeof movCasillasEnArea==='function'?movCasillasEnArea(posAtacante,1):[];
            const ola = window.vfxFamilias?.start('lapras-ola',atacante,null,[],{area:areaOla});
            if (!ola && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:A Todo Lapras',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            // 90% Ataque Esp. (el 270% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.90));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const impacto = window.vfxFamilias?.start('agua-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:A Todo Lapras',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                        const origenObj = movObtenerPosicionGlobal(enemigo);
                        if (origenObj && posAtacante) {
                            const dFila = Math.sign(origenObj.fila - posAtacante.fila);
                            const dCol = Math.sign(origenObj.col - posAtacante.col);
                            let nf = origenObj.fila, nc = origenObj.col;
                            if (Math.abs(origenObj.fila - posAtacante.fila) >= Math.abs(origenObj.col - posAtacante.col)) nf = origenObj.fila + dFila;
                            else nc = origenObj.col + dCol;
                            const filasMaxAL = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                            const colsMaxAL = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                            if (nf >= 0 && nf < filasMaxAL && nc >= 0 && nc < colsMaxAL) {
                                const todasAL = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                                const ocupadaAL = todasAL.some(u2 => {
                                    if (!u2 || u2 === enemigo || u2.hp <= 0 || u2.muerto) return false;
                                    const pu2 = movObtenerPosicionGlobal(u2);
                                    return pu2 && pu2.fila === nf && pu2.col === nc;
                                });
                                if (!ocupadaAL && typeof movSetPosicionGlobal === 'function') {
                                    const anchor = window.vfxFamilias?.capturarPosicion(enemigo);
                                    movSetPosicionGlobal(enemigo, nf, nc);
                                    enemigo._knockbackUntil = performance.now() + 1500;
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                    const empuje = anchor && window.vfxFamilias?.start('agua-empuje',atacante,enemigo,[],{anchor});
                                    if (!empuje && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(enemigo);
                                }
                            }
                        }
                    }
                }, idx * 100);
            });

            const escudo = Math.floor((atacante.maxHp || 0) * ((atacante.nivel || 1) >= 3 ? 1.08 : 0.36));
            if (escudo > 0) {
                window.EscudosEsfera?.fuente(atacante, "water");
                atacante.escudoActual = (atacante.escudoActual || 0) + escudo;
                const escudoVfx = window.vfxFamilias?.start('lapras-escudo',atacante,atacante);
                window.EstadosNombreCombate?.registrar(atacante,'escudo-agua',5000);
                if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
                // ⏳ El escudo dura 5 segundos: se retira lo que quede de este escudo al expirar
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const eliminadoAL = Math.min(atacante.escudoActual || 0, escudo);
                    atacante.escudoActual = Math.max(0, (atacante.escudoActual || 0) - eliminadoAL);
                    if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
                }, 5000);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!escudoVfx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:A Todo Lapras',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 5000,
                            persistente: true,
                            pulso: true,
                            claseExtra: 'icon-shield'
                        });
                    }
                }, 300);
                log(`   🛡️ Escudo de ${escudo} HP a ${atacante.pokemon.nombre} durante 5s`);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== SOBBLE / DRIZZILE / INTELEON - AGUIJÓN LETAL =====
    // ============================================================
    // 🔧 v5 FIX:
    //   1. Elige la columna con MÁS enemigos.
    //   2. Si ya está en esa columna, elige la SIGUIENTE con más
    //      enemigos para forzar el cambio de posición.
    //   3. NUNCA usa la ulti dos veces seguidas desde la misma columna.
    // ============================================================
    "aguijon-letal": {
    nombre: "Aguijón Letal",

    ejecutar: function(atacante, objetivo, contexto) {
        const log = (msg) => {
            if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
            else console.log(msg);
        };

        log(`💧 ${atacante.pokemon.nombre} usa AGUIJÓN LETAL!`);

        if (typeof playSonidoMovimiento === 'function') {
            playSonidoMovimiento('Aguijón Letal', 0.5);
        }

        let dash = false;

        // ============================================================
        // 1) Se reposiciona rápidamente a la esquina de su lado
        //    (jugador → esquina izquierda, enemigo → esquina derecha)
        // ============================================================
        if (typeof movObtenerPosicionGlobal === 'function' && typeof movSetPosicionGlobal === 'function') {
            const posActual = movObtenerPosicionGlobal(atacante);
            if (posActual) {
                const esJugador = atacante.equipo === 'player';
                const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                const colEsquina = esJugador ? 0 : colsMax - 1;
                const colInterior = esJugador ? 1 : colsMax - 2;
                const filaCercana = (posActual.fila < filasMax / 2) ? 0 : filasMax - 1;
                const filaLejana = filaCercana === 0 ? filasMax - 1 : 0;

                const candidatas = [
                    { fila: filaCercana, col: colEsquina },
                    { fila: filaLejana, col: colEsquina },
                    { fila: filaCercana, col: colInterior },
                    { fila: filaLejana, col: colInterior }
                ];

                const ocupadaAL = (c) => {
                    const unidades = [...(contexto.aliados || []), ...(contexto.enemigos || [])];
                    for (const u of unidades) {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === c.fila && pu.col === c.col) return true;
                    }
                    return false;
                };

                const destinoEsquina = candidatas.find(c =>
                    c.fila >= 0 && c.fila < filasMax && c.col >= 0 && c.col < colsMax && !ocupadaAL(c)
                );

                if (destinoEsquina) {
                    const anchor = window.vfxFamilias?.capturarPosicion(atacante);
                    movSetPosicionGlobal(atacante, destinoEsquina.fila, destinoEsquina.col);
                    log(`   ✨ Se reposiciona a la esquina (${destinoEsquina.fila},${destinoEsquina.col})`);
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                    if(anchor&&(posActual.fila!==destinoEsquina.fila||posActual.col!==destinoEsquina.col))dash=window.vfxFamilias?.start('sobble-dash',atacante,null,[],{anchor});
                } else {
                    log(`   ⚠️ No hay esquina libre, permanece en (${posActual.fila},${posActual.col})`);
                }
            }
        }

        // ============================================================
        // 2) +50 de energía de movimiento
        //    (se aplica tras el tick actual para que el bucle de ataque
        //     no la sobrescriba al cerrar el turno)
        // ============================================================
        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
            if (atacante.hp <= 0 || atacante.muerto) return;
            const gauge = atacante.energyGauge || 50;
            atacante.energy = Math.min(gauge, (atacante.energy || 0) + 50);
            const pos = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(atacante) : null;
            if (pos && pos.elemento && typeof actualizarBarraEnergia === 'function') {
                actualizarBarraEnergia(pos.elemento, atacante.energy, gauge);
            }
            log(`   ⚡ +50 energía de movimiento (${atacante.energy}/${gauge})`);
        }, 0);

        // ============================================================
        // 3) El siguiente movimiento será un impacto crítico garantizado
        // ============================================================
        atacante._siguienteMovCritico = true;
        const crit = window.vfxFamilias?.start('sobble-critico',atacante,atacante);
        window.EstadosNombreCombate?.registrar(atacante,'critico-sobble',Infinity);
        if (!dash && !crit && typeof movMostrarEfectoVisual === 'function') {
            movMostrarEfectoVisual(atacante, {
                color: MOV_COLOR.BLUE,
                icono: 'mov:Aguijón Letal',
                intensidad: 'strong',
                sizeIcono: 'large',
                duracionMs: 900
            });
        }


        log(`   🎯 El siguiente movimiento será un impacto crítico garantizado`);

        atacante.ultiCarga = 0;
        atacante.ultiLista = false;
        return true;
    }
},

    // ============================================================
    // ===== ZAPDOS - RAYO =====
    // ============================================================
    "rayo-zapdos": {
        nombre: "Rayo",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚡ ${atacante.pokemon.nombre} usa IMPACTRUENO (Rayo)!`);

            // Rango 8: en el tablero 5x8 alcanza a todos los rivales
            const enemigosVivos = contexto.enemigos.filter(e => {
                if (!e || e.hp <= 0 || e.muerto) return false;
                if (typeof movDistanciaChebyshev === 'function') {
                    return movDistanciaChebyshev(atacante, e) <= 8;
                }
                return true;
            });
            if (enemigosVivos.length === 0) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Rayo', 0.5);
            }

            // 65% de Atq. Esp. — el 195% de 3★ lo aplica el factor de estrellas
            // de la descripción de la ulti (evita doble escalado)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.65));

            enemigosVivos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const origen = idx === 0 ? atacante : enemigosVivos[idx - 1];
                    const vfx = window.vfxFamilias?.start('zapdos-rayo',atacante,enemigo,[],{origen:window.vfxFamilias?.capturarPosicion(origen)?origen:atacante});
                    if(!vfx && idx===0 && typeof movMostrarEfectoVisual==='function') movMostrarEfectoVisual(atacante,{color:MOV_COLOR.YELLOW,icono:'mov:Rayo',intensidad:'strong',sizeIcono:'large',duracionMs:900});
                    if (!vfx && origen && typeof movMostrarLineaProyectil === 'function') {
                        movMostrarLineaProyectil(origen, enemigo, 'rgba(250, 204, 21, 0.95)', 300);
                    }

                    if (!vfx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.YELLOW,
                            icono: 'mov:Rayo',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 800
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, idx * 80);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

});