// ============================================================
// REGISTRO DE ULTIS - PARTE 1
// ============================================================
// La clave del objeto es el `id` de la ulti.
//
// ⚠️ TODAS las descripciones y comentarios en español.
//
// Estructura de cada ulti:
//   "id": {
//       nombre: "Nombre visible",
//       ejecutar: function(atacante, objetivo, contexto) { ... }
//   }
//
// El contexto incluye:
//   - enemigos: array de enemigos vivos
//   - aliados: array de aliados vivos
//   - esJugador: true/false
// ============================================================

const ULTIS_REGISTRO = {

    // ============================================================
    // ===== COSTE 1 =====
    // ============================================================

    // ===== BULBASAUR / IVYSAUR / VENUSAUR =====
    "rayo-solar": {
        nombre: "Rayo Solar",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`☀️ ${atacante.pokemon.nombre} desata RAYO SOLAR!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) {
                log(`   ⚠️ No hay enemigos vivos para apuntar`);
                return false;
            }

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 8);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            if (typeof movObtenerPosicionGlobal !== 'function') return false;

            const posAtacante = movObtenerPosicionGlobal(atacante);
            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posAtacante || !posObjetivo) return false;

            const df = posObjetivo.fila - posAtacante.fila;
            const dc = posObjetivo.col - posAtacante.col;

            let direccion = null;
            if (Math.abs(df) >= Math.abs(dc)) {
                direccion = df < 0 ? 'arriba' : 'abajo';
            } else {
                direccion = dc < 0 ? 'izquierda' : 'derecha';
            }

            const casillasTrayectoria = movCasillasEnLinea(posAtacante, direccion, 8);
            const enemigosGolpeados = [];

            for (let casilla of casillasTrayectoria) {
                const enemigoEnCasilla = movUnidadEnPosicion(casilla, enemigosVivos);
                if (enemigoEnCasilla && !enemigosGolpeados.includes(enemigoEnCasilla)) {
                    enemigosGolpeados.push(enemigoEnCasilla);
                }
            }

            if (enemigosGolpeados.length === 0) {
                enemigosGolpeados.push(objetivoFinal);
            }

            const dañoBase = (atacante.ataqueEspecial || 0) * 4.60;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Rayo Solar', 0.2);
            }

            const ultimoEnemigo = enemigosGolpeados[enemigosGolpeados.length - 1];
            const solarAnimado = window.vfxCombateNuevo?.movimiento('solar', atacante, ultimoEnemigo, enemigosGolpeados);
            if (!solarAnimado && typeof movMostrarEfectoVisual === 'function') {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.GREEN,
                        icono: 'mov:Rayo Solar',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }, 100);
            }

            if (!solarAnimado && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, ultimoEnemigo, 'rgba(74, 222, 128, 0.95)', 500);
            }

            enemigosGolpeados.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (!solarAnimado && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GREEN,
                            icono: 'mov:Rayo Solar',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, idx * 120);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== EEVEE =====
    "refuerzo": {
        nombre: "Refuerzo",
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };
            log(`💪 ${atacante.pokemon.nombre} usa REFUERZO!`);
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Refuerzo', 0.4);

            const aliados = (contexto.aliados || []).filter(u => u && u.hp > 0 && !u.muerto);
            const otros = aliados.filter(u => u !== atacante);
            const candidatos = otros.length ? otros : aliados;
            const poder = (u) => (u.ataque || 0) + (u.ataqueEspecial || 0);
            const objetivoAliado = candidatos.slice().sort((a, b) => poder(b) - poder(a))[0] || atacante;

            function restaurar(u) {
                const p = u._refuerzoPrev;
                if (!p) return;
                u.bonusAttack = p.atk;
                u.bonusSpAttack = p.spa;
                u.bonusAttackSpeed = p.spd;
                delete u._refuerzoPrev;
                if (typeof u.actualizarStats === 'function') u.actualizarStats();
            }

            function quitarIcono(u) {
                if (typeof obtenerPosicionUnidadActual !== 'function') return;
                const pos = obtenerPosicionUnidadActual(u);
                if (!pos || !pos.elemento) return;
                pos.elemento.querySelectorAll('.mov-effect-icon.refuerzo-buff').forEach(el => {
                    if (typeof el._movEffectCleanup === 'function') el._movEffectCleanup();
                    else el.remove();
                });
            }

            if (atacante._refuerzoObjetivo && atacante._refuerzoObjetivo !== objetivoAliado) {
                restaurar(atacante._refuerzoObjetivo);
                quitarIcono(atacante._refuerzoObjetivo);
            }

            if (objetivoAliado._refuerzoPrev) restaurar(objetivoAliado);
            objetivoAliado._refuerzoPrev = {
                atk: (typeof objetivoAliado.bonusAttack === 'number') ? objetivoAliado.bonusAttack : 1,
                spa: (typeof objetivoAliado.bonusSpAttack === 'number') ? objetivoAliado.bonusSpAttack : 1,
                spd: (typeof objetivoAliado.bonusAttackSpeed === 'number') ? objetivoAliado.bonusAttackSpeed : 1
            };
            objetivoAliado.bonusAttack = objetivoAliado._refuerzoPrev.atk * 1.25;
            objetivoAliado.bonusSpAttack = objetivoAliado._refuerzoPrev.spa * 1.25;
            objetivoAliado.bonusAttackSpeed = objetivoAliado._refuerzoPrev.spd * 1.10;
            if (typeof objetivoAliado.actualizarStats === 'function') objetivoAliado.actualizarStats();

            if (typeof movMostrarEfectoVisual === 'function') {
                try {
                    quitarIcono(objetivoAliado);
                    movMostrarEfectoVisual(objetivoAliado, {
                        color: 'color-yellow',
                        icono: 'mov:Refuerzo',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: 8000,
                        persistente: true,
                        pulso: true,
                        conservarIconos: true,
                        claseExtra: 'refuerzo-buff'
                    });
                } catch (e) { }
            }

            atacante._refuerzoObjetivo = objetivoAliado;
            objetivoAliado._refuerzoToken = (objetivoAliado._refuerzoToken || 0) + 1;
            const token = objetivoAliado._refuerzoToken;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(function () {
                if (objetivoAliado._refuerzoToken !== token) return;
                restaurar(objetivoAliado);
                quitarIcono(objetivoAliado);
                if (atacante._refuerzoObjetivo === objetivoAliado) atacante._refuerzoObjetivo = null;
            }, 8000);

            let golpeados = 0;
            const enemigos = (contexto.enemigos || []).filter(e => e && e.hp > 0 && !e.muerto);
            enemigos.forEach(e => {
                try {
                    if (typeof movDistanciaChebyshev === 'function' && movDistanciaChebyshev(atacante, e) > 1) return;
                    const dmg = Math.max(1, Math.floor((atacante.ataque || 0) * 1.20));
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, e, dmg, false);
                        golpeados++;
                    }
                } catch (err) { }
            });

            log(`   ✨ Aliado reforzado: ${objetivoAliado.pokemon.nombre} | Enemigos golpeados: ${golpeados}`);
            return true;
        }
    },

    // ===== CHARMANDER / CHARMELEON / CHARIZARD =====
    "llamarada-charmander": {
        nombre: "Llamarada",

                ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔥 ${atacante.pokemon.nombre} desata LLAMARADA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posObjetivo) return false;

            // ============================================================
            // 🆕 ÁREA 3x3 ALREDEDOR DEL OBJETIVO
            // ============================================================
            const enemigosEnArea = [objetivoFinal];

            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillasArea = movCasillasEnArea(posObjetivo, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) {
                        enemigosEnArea.push(u);
                    }
                }
            }

            // Daño: 200% del Ataque del atacante
            const dañoBase = (atacante.ataque || 0) * 2.00;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Llamarada', 0.5);
            }

            // VFX de la familia: lanzamiento desde la boca y explosión
            // sobre las mismas casillas que marca el motor. No altera los
            // temporizadores, el daño, el escudo roto ni la reducción de defensa.
            const areaVisual = [posObjetivo];
            if (typeof movCasillasEnArea === 'function') areaVisual.push(...movCasillasEnArea(posObjetivo, 1));
            const llamaradaAnimada = window.vfxCombateNuevo?.movimiento('llamarada', atacante, objetivoFinal, enemigosEnArea, { area: areaVisual });

            // Efecto visual anterior si el nuevo no está disponible
            if (!llamaradaAnimada && typeof movMostrarEfectoVisual === 'function') {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.ORANGE,
                        icono: 'mov:Llamarada',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }, 100);
            }

            // Línea de proyectil hacia el objetivo principal
            if (!llamaradaAnimada && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(251, 146, 60, 0.95)', 500);
            }

            // ============================================================
            // 🆕 MARCAR TODAS LAS CASILLAS DEL ÁREA CON FUEGO (4s)
            // ============================================================
            if (typeof movMarcarCasillaConTipo === 'function') {
                movMarcarCasillaConTipo(posObjetivo.fila, posObjetivo.col, 'Fuego', 4000);
                const casillasArea = movCasillasEnArea(posObjetivo, 1);
                for (let c of casillasArea) {
                    movMarcarCasillaConTipo(c.fila, c.col, 'Fuego', 4000);
                }
            }

            // ============================================================
            // 🎯 DAÑO 200% EN EL ÁREA + -120 Defensa y Def. Esp.
            // (la descripción original no da duración: dura el resto de la ronda)
            // ============================================================
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    // Icono visual de Llamarada sobre el afectado (4s)
                    enemigo._iconoLlamaradaFin = llamaradaAnimada ? 0 : performance.now() + 4000;

                    // Efecto visual de impacto inmediato (900ms)
                    if (!llamaradaAnimada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Llamarada',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    // Daño: 200% del Ataque
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    // 🔻 -120 Defensa y Def. Esp. (hasta el final de la ronda)
                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        enemigo.bonusDefense = (enemigo.bonusDefense || 0) - 120;
                        enemigo.bonusSpDefense = (enemigo.bonusSpDefense || 0) - 120;
                        if (typeof enemigo.actualizarStats === 'function') enemigo.actualizarStats();
                        if (typeof addConsoleMessage === 'function') {
                            addConsoleMessage(`🔻 ${enemigo.pokemon.nombre} -120 Def y Def.Esp (hasta el final de la ronda)`, 'battle');
                        }
                        if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(enemigo, 600, 'ambos');
                    }
                }, idx * 100);
            });

                        // 🆕 Repintar para que se vean los iconos de escudo roto + Llamarada
            if (typeof renderizarCombate === 'function') {
                renderizarCombate();
            }

            // 🆕 Limpiar el icono de Llamarada a los 4s y repintar
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                enemigosEnArea.forEach(enemigo => {
                    if (!enemigo) return;
                    enemigo._iconoLlamaradaFin = 0;
                });
                if (typeof renderizarCombate === 'function') {
                    renderizarCombate();
                }
            }, 4000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== CRAMORANT =====
        "tragamisil": {
        nombre: "Tragamisil",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🐦 ${atacante.pokemon.nombre} desata TRAGAMISIL!`);
            log(`   🍽️ Durante 4s: básicos 175% Atq. Esp, rebote, +30% Vel. Ataque, rango 8`);

            const animada = window.vfxFamilias?.start('tragamisil', atacante, null);
            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Tragamisil',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Tragamisil', 0.5);
            }

            // ============================================================
            // 🎯 ÚNICA FASE: BUFF DE 4 SEGUNDOS
            // ============================================================
            // NO hay disparos automáticos. El buff hace que los ataques
            // básicos de Cramorant, durante 4 segundos:
            //   - Inflijan 175% de daño de Ataque Especial.
            //   - Reboten una vez a otro enemigo cercano.
            //   - Tengan +30% de Velocidad de Ataque.
            //   - Tengan alcance 8.
            // ============================================================
            const DURACION_MS = 4000;
            const FACTOR_VEL_ATAQUE = 1.30;

            atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) * FACTOR_VEL_ATAQUE;
            atacante.ultiTragamisilActiva = true;
            atacante.ultiTragamisilFin = performance.now() + DURACION_MS;
            atacante.ultiTragamisilDaño = 1.75;
            atacante.ultiTragamisilRango = 8;
            atacante.ultiTragamisilRebote = true;

            atacante.actualizarStats();

            // Restaurar el buff después de 4 segundos
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante) return;
                log(`🐦 Tragamisil de ${atacante.pokemon.nombre} termina`);
                // Dividir en vez de restaurar el valor inicial para no perder
                // cambios de Vel. de Ataque ocurridos durante el buff (p. ej. Lucha).
                atacante.bonusAttackSpeed /= FACTOR_VEL_ATAQUE;
                atacante.ultiTragamisilActiva = false;
                atacante.ultiTragamisilFin = 0;
                atacante.ultiTragamisilDaño = 1;
                atacante.ultiTragamisilRango = 0;
                atacante.ultiTragamisilRebote = false;
                atacante.actualizarStats();

                if (typeof movMostrarEfectoVisual === 'function') {
                    !animada && movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.GRAY,
                        icono: 'mov:Tragamisil',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: 800
                    });
                }
            }, DURACION_MS);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== DWEBLE / CRUSTLE =====
    "remolino-petreo": {
        nombre: "Remolino Pétreo",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🪨 ${atacante.pokemon.nombre} desata REMOLINO PÉTREO!`);

            // El original no da duración: +1500 Def/Def. Esp. permanentes (acumulan en cada activación)
            atacante.bonusDefense = (atacante.bonusDefense || 0) + 1500;
            atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) + 1500;
            atacante.actualizarStats();

            const animada = window.vfxFamilias?.area('remolino-petreo', atacante, atacante, 1, contexto);
            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Remolino Pétreo',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Remolino Pétreo', 0.5);
            }

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];

            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillasArea = movCasillasEnArea(posAtacante, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) {
                        enemigosEnArea.push(u);
                    }
                }
            }

            const dañoBase = (atacante.ataque || 0) * 0.36;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (typeof movMostrarEfectoVisual === 'function') {
                        !animada && movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GRAY,
                            icono: 'mov:Remolino Pétreo',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== MACHOP / MACHOKE / MACHAMP =====
    "somanta-epica": {
        nombre: "Somanta Épica",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`👊 ${atacante.pokemon.nombre} desata SOMANTA ÉPICA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            const dañoBase = (atacante.ataque || 0) * 2.60;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            const animada = window.vfxFamilias?.start('somanta-epica', atacante, objetivoFinal);
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Somanta Épica', 0.5);
            }

            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.RED,
                    icono: 'mov:Somanta Épica',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (typeof movMostrarLineaProyectil === 'function') {
                !animada && movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(239, 68, 68, 0.95)', 400);
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoFinal.hp <= 0 || objetivoFinal.muerto) return;

                if (typeof movMostrarEfectoVisual === 'function') {
                    !animada && movMostrarEfectoVisual(objetivoFinal, {
                        color: MOV_COLOR.RED,
                        icono: 'mov:Somanta Épica',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }

                if (typeof movAplicarDaño === 'function') {
                    movAplicarDaño(atacante, objetivoFinal, dañoFinal, false);
                }

                if (objetivoFinal.hp > 0 && !objetivoFinal.muerto) {
                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(objetivoFinal, 1.00, 2, '(Inmovilizado por Somanta Épica)');
                    }
                }
            }, 100);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== MARILL / AZUMARILL =====
    "acua-cola": {
        nombre: "Acua Cola",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`💧 ${atacante.pokemon.nombre} usa ACUA COLA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            const dañoGolpe = Math.max(1, Math.floor((atacante.ataque || 0) * 1.20));
            const curacionGolpe = Math.max(1, Math.floor((atacante.ataque || 0) * 0.75));

            const animada = window.vfxFamilias?.area('acua-cola', atacante, objetivoFinal, 1, contexto);
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Acua Cola', 0.5);
            }

            if (typeof movMostrarLineaProyectil === 'function') {
                !animada && movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(59, 130, 246, 0.95)', 400);
            }

            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:Acua Cola',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const NUM_GOLPES = 3;
            let curacionTotal = 0;

            // 🎯 Objetivos: el objetivo actual + enemigos adyacentes a 1 casilla a su alrededor
            // ("Cuantos más objetivos golpee, más HP restaura")
            const posObjetivoAcua = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : null;
            const objetivosGolpe = [objetivoFinal];
            if (posObjetivoAcua && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                for (let c of movCasillasEnArea(posObjetivoAcua, 1)) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !objetivosGolpe.includes(u)) objetivosGolpe.push(u);
                }
            }

            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoFinal.hp <= 0 || objetivoFinal.muerto) return;

                    if (typeof movMostrarEfectoVisual === 'function') {
                        !animada && movMostrarEfectoVisual(objetivoFinal, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:Acua Cola',
                            intensidad: i === 0 ? 'strong' : 'soft',
                            sizeIcono: i === 0 ? 'large' : 'small',
                            duracionMs: 600
                        });
                    }

                    // Golpear al objetivo y a los enemigos adyacentes a él
                    let golpeados = 0;
                    for (const enemigo of objetivosGolpe) {
                        if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) continue;
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoGolpe, false);
                        }
                        golpeados++;
                    }
                    if (golpeados <= 0) return;

                    // Restaura 75% del Ataque por CADA objetivo golpeado
                    const curacionGolpeActual = curacionGolpe * golpeados;
                    if (atacante.hp > 0 && !atacante.muerto) {
                        atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacionGolpeActual);
                        atacante.healingDone = (atacante.healingDone || 0) + curacionGolpeActual;
                        curacionTotal += curacionGolpeActual;
                        if (typeof actualizarCopiaEstadisticas === 'function') {
                            actualizarCopiaEstadisticas(atacante, 'healingDone', curacionGolpeActual);
                        }
                        const posAtk = obtenerPosicionUnidadActual(atacante);
                        if (posAtk && posAtk.elemento && typeof actualizarBarraVidaPokemon === 'function') {
                            actualizarBarraVidaPokemon(posAtk.elemento, atacante.hp, atacante.maxHp);
                        }
                    }
                }, i * 200);
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                log(`   💚 Curación total: ${curacionTotal} HP`);
            }, NUM_GOLPES * 200 + 50);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== PHANTUMP / TREVENANT =====
    "bosquridad-espectral": {
        nombre: "Bosquridad Espectral",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`👻 ${atacante.pokemon.nombre} desata BOSQURIDAD ESPECTRAL!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posObjetivo) return false;

            const enemigosEnArea = [objetivoFinal];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posObjetivo, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            const animada = window.vfxFamilias?.area('bosquridad-espectral', atacante, objetivoFinal, 1, contexto);
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Bosquridad Espectral', 0.5);
            }

            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Bosquridad Espectral',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const enemigosGolpeados = enemigosEnArea.length;
const escudo = Math.floor((atacante.ataque || 0) * 1.80 * Math.max(1, enemigosGolpeados));
if (escudo > 0) {
    aplicarEscudoConFade(atacante, escudo);
}

            const posAtk = obtenerPosicionUnidadActual(atacante);
            if (posAtk && posAtk.elemento && typeof actualizarBarraVidaPokemon === 'function') {
                actualizarBarraVidaPokemon(posAtk.elemento, atacante.hp, atacante.maxHp);
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 0.80));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (typeof movMostrarEfectoVisual === 'function') {
                        !animada && movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Bosquridad Espectral',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoBase, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        enemigo.bonusDefense = (enemigo.bonusDefense || 0) - 100;
                        enemigo.bonusSpDefense = (enemigo.bonusSpDefense || 0) - 100;
                        enemigo.actualizarStats();
                        if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(enemigo, 4, 'ambos');
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            enemigo.bonusDefense = (enemigo.bonusDefense || 0) + 100;
                            enemigo.bonusSpDefense = (enemigo.bonusSpDefense || 0) + 100;
                            enemigo.actualizarStats();
                        }, 4000);
                    }
                }, idx * 100);
            });

            // 🤝 "All allied Pokémon ... deal extra damage equal to 2% of their Max HP"
            // → todos los aliados ganan +2% de su HP máximo como daño extra en sus
            //   ataques básicos (propiedad maxHpDamage) durante 4 segundos.
            const DURACION_BUFF_ALIADOS = 4000;
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            for (const aliado of aliadosVivos) {
                aliado.maxHpDamage = (aliado.maxHpDamage || 0) + 0.02;
                if (typeof movMostrarEfectoVisual === 'function') {
                    !animada && movMostrarEfectoVisual(aliado, {
                        color: MOV_COLOR.PURPLE,
                        icono: 'mov:Bosquridad Espectral',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: DURACION_BUFF_ALIADOS,
                        persistente: true,
                        pulso: true,
                        claseExtra: 'icon-ghost'
                    });
                }
            }
            if (aliadosVivos.length > 0) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    for (const aliado of aliadosVivos) {
                        if (!aliado) continue;
                        aliado.maxHpDamage = Math.max(0, (aliado.maxHpDamage || 0) - 0.02);
                    }
                }, DURACION_BUFF_ALIADOS);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== PIKACHU =====
    "trueno": {
        nombre: "Trueno",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚡ ${atacante.pokemon.nombre} desata TRUENO!`);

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

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posObjetivo = movObtenerPosicionGlobal(objetivoFinal);
            if (!posObjetivo) return false;

            const enemigosEnArea = [objetivoFinal];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posObjetivo, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            const animada = window.vfxFamilias?.area('trueno', atacante, objetivoFinal, 1, contexto);
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Trueno', 0.5);
            }

            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.YELLOW,
                    icono: 'mov:Trueno',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (typeof movMostrarLineaProyectil === 'function') {
                !animada && movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(250, 204, 21, 0.95)', 500);
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.10));
            const NUM_GOLPES = 4;

            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    enemigosEnArea.forEach((enemigo, idx) => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;

                            if (typeof movMostrarEfectoVisual === 'function') {
                                !animada && movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.YELLOW,
                                    icono: 'mov:Trueno',
                                    intensidad: i === 0 ? 'strong' : 'soft',
                                    sizeIcono: i === 0 ? 'large' : 'small',
                                    duracionMs: 600
                                });
                            }

                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, enemigo, dañoBase, false);
                            }
                        }, idx * 80);
                    });
                }, i * 200);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== RALTS / KIRLIA / GARDEVOIR =====
    "psicocarga": {
        nombre: "Psicocarga",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔮 ${atacante.pokemon.nombre} usa PSICOCARGA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Psicocarga', 0.5);
            }

            const animada = window.vfxFamilias?.start('psicocarga-carga', atacante, null);
            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Psicocarga',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.35));
            const NUM_BOMBAS = 3;

            for (let i = 0; i < NUM_BOMBAS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const enemigosActuales = enemigosVivos.filter(e => e.hp > 0 && !e.muerto);
                    if (enemigosActuales.length === 0) return;

                    const objetivoBomba = enemigosActuales[Math.floor(Math.random() * enemigosActuales.length)];

                    const animadaBomba = window.vfxFamilias?.area('psicocarga-bomba', atacante, objetivoBomba, 1, { enemigos: enemigosActuales });
                    if (typeof movMostrarLineaProyectil === 'function') {
                        !animadaBomba && movMostrarLineaProyectil(atacante, objetivoBomba, 'rgba(168, 85, 247, 0.95)', 400);
                    }

                    const posBomba = movObtenerPosicionGlobal(objetivoBomba);
                    const enemigosEnArea = [objetivoBomba];
                    if (posBomba && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                        const casillas = movCasillasEnArea(posBomba, 1);
                        for (let c of casillas) {
                            const u = movUnidadEnPosicion(c, enemigosActuales);
                            if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                        }
                    }

                    enemigosEnArea.forEach((enemigo, idx) => {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;

                            if (typeof movMostrarEfectoVisual === 'function') {
                                !animadaBomba && movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.PURPLE,
                                    icono: 'mov:Psicocarga',
                                    intensidad: 'strong',
                                    sizeIcono: 'large',
                                    duracionMs: 700
                                });
                            }

                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, enemigo, dañoBase, false);
                            }

                            if (enemigo.hp > 0 && !enemigo.muerto) {
                                const energiaAntes = enemigo.energy || 0;
                                enemigo.energy = Math.max(0, energiaAntes - 4);
                                window.EstadosNombreCombate?.energia(enemigo,energiaAntes-enemigo.energy);
                            }
                        }, idx * 80);
                    });
                }, i * 300);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== SWINUB / PILOSWINE / MAMOSWINE =====
        "planca-corpulenta": {
        nombre: "Planca Corpulenta",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`❄️ ${atacante.pokemon.nombre} usa PLACA CORPULENTA!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtacante = movObtenerPosicionGlobal(atacante);
            if (!posAtacante) return false;

            const escudo = Math.floor((atacante.maxHp || 0) * 0.36);
if (escudo > 0) {
    aplicarEscudoConFade(atacante, escudo);
}

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Planca Corpulenta', 0.5);
            }

            const animada = window.vfxFamilias?.area('planca-corpulenta', atacante, atacante, 2, contexto);
            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Planca Corpulenta',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            // 🆕 "golpea el suelo ... oponentes en un radio de 2 casillas"
            // → área de 2 casillas alrededor del PROPIO atacante (no del enemigo más cercano)
            const enemigosEnArea = [];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtacante, 2);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            // 📖 La descripción dice 48% de daño de Ataque (antes usaba 8% de HP máx)
            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 0.48));

            log(`   🎯 Enemigos afectados: ${enemigosEnArea.length} | Daño: ${dañoBase}`);

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (typeof movMostrarEfectoVisual === 'function') {
                        !animada && movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GRAY,
                            icono: 'mov:Planca Corpulenta',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoBase, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        if (!enemigo.inmuneImpedimentos && typeof movKnockup === 'function') {
                            movKnockup(enemigo, 1.5);
                        }
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== ZORUA / ZOROARK =====
    "pulso-medianoche": {
        nombre: "Pulso Medianoche",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌙 ${atacante.pokemon.nombre} usa PULSO MEDIANOCHE!`);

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

            if (enemigosEnArea.length === 0) {
                let objetivoFinal = objetivo;
                if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                    if (typeof movEncontrarObjetivo === 'function') {
                        objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                    }
                    if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
                }
                if (objetivoFinal) enemigosEnArea.push(objetivoFinal);
            }

            const animada = window.vfxFamilias?.start('pulso-medianoche', atacante, enemigosEnArea[0], enemigosEnArea, { area: typeof movCasillasEnArea === 'function' ? movCasillasEnArea(posAtacante, 1) : [] });
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Pulso Medianoche', 0.5);
            }

            if (typeof movMostrarEfectoVisual === 'function') {
                !animada && movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Pulso Medianoche',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 1.45));
            const NUM_GOLPES = 3;

            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    enemigosEnArea.forEach((enemigo, idx) => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;

                            if (typeof movMostrarEfectoVisual === 'function') {
                                !animada && movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.GRAY,
                                    icono: 'mov:Pulso Medianoche',
                                    intensidad: i === 0 ? 'strong' : 'soft',
                                    sizeIcono: i === 0 ? 'large' : 'small',
                                    duracionMs: 600
                                });
                            }

                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, enemigo, dañoBase, false);
                            }
                        }, idx * 80);
                    });
                }, i * 200);
            }

            const curacion = Math.floor((atacante.ataque || 0) * 6.50);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp > 0 && !atacante.muerto) {
                    atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                    atacante.healingDone = (atacante.healingDone || 0) + curacion;
                    if (typeof actualizarCopiaEstadisticas === 'function') {
                        actualizarCopiaEstadisticas(atacante, 'healingDone', curacion);
                    }
                    const posAtk2 = obtenerPosicionUnidadActual(atacante);
                    if (posAtk2 && posAtk2.elemento && typeof actualizarBarraVidaPokemon === 'function') {
                        actualizarBarraVidaPokemon(posAtk2.elemento, atacante.hp, atacante.maxHp);
                    }
                }
            }, NUM_GOLPES * 200 + 100);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== COSTE 2 =====
    // ============================================================

    // ===== ARBOK - DESLUMBRAR =====
    "deslumbrar": {
        nombre: "Deslumbrar",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🐍 ${atacante.pokemon.nombre} desata DESLUMBRAR!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const drOriginal = atacante.bonusDamageReduction || 1;
            atacante.bonusDamageReduction = drOriginal * 0.50;
            atacante.actualizarStats();
            log(`   🛡️ Reducción de daño +50% durante el uso`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            if (!posAtk) return false;

            // Cono frontal: hacia el lado rival, hasta 3 casillas de avance y abriéndose en diagonal (|df| <= avance)
            const dirFrontal = (atacante.equipo === 'player') ? 1 : -1;
            const objetivos = [];
            for (let enemigo of enemigosVivos) {
                const posE = movObtenerPosicionGlobal(enemigo);
                if (!posE) continue;
                const dFila = posE.fila - posAtk.fila;
                const avance = (posE.col - posAtk.col) * dirFrontal;
                if (avance < 1 || avance > 3) continue;
                if (Math.abs(dFila) > avance) continue;
                objetivos.push(enemigo);
            }

            if (objetivos.length === 0) {
                log(`   ⚠️ No hay enemigos en el cono frontal`);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp > 0 && !atacante.muerto) {
                        atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) / 0.50;
                        atacante.actualizarStats();
                    }
                }, 1000);
                atacante.ultiCarga = 0;
                atacante.ultiLista = false;
                return true;
            }

            log(`   🎯 Enemigos afectados: ${objetivos.length}`);
            // Dibujar exactamente las casillas del cono que usa la selección del motor.
            const conoVisual = [];
            for (let avance = 1; avance <= 3; avance++) {
                for (let df = -avance; df <= avance; df++) {
                    const fila = posAtk.fila + df, col = posAtk.col + avance * dirFrontal;
                    if (fila >= 0 && fila < 5 && col >= 0 && col < 8) conoVisual.push({ fila, col });
                }
            }
            const animada = window.vfxFamilias?.start('deslumbrar', atacante, objetivos[0], objetivos, { area: conoVisual, dir: dirFrontal });


            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Deslumbrar', 0.5);
            }

            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Deslumbrar',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            objetivos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Deslumbrar',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(enemigo, 1.00, 1, '(Inmovilizado por Deslumbrar)');
                    }

                    // -40% Atk/Atq. Esp. 5s (multiplicar/dividir para no pisar otros cambios)
                    enemigo.bonusAttack = (enemigo.bonusAttack || 1) * 0.60;
                    enemigo.bonusSpAttack = (enemigo.bonusSpAttack || 1) * 0.60;
                    enemigo.actualizarStats();
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!enemigo) return;
                        enemigo.bonusAttack = (enemigo.bonusAttack || 1) / 0.60;
                        enemigo.bonusSpAttack = (enemigo.bonusSpAttack || 1) / 0.60;
                        enemigo.actualizarStats();
                    }, 5000);

                    log(`   🔻 ${enemigo.pokemon.nombre} inmovilizado y -40% Atk/AtkEsp durante 5s`);
                }, idx * 100);
            });

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp > 0 && !atacante.muerto) {
                    atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) / 0.50;
                    atacante.actualizarStats();
                }
            }, 1000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== CERULEDGE - ESPADAZO ESPECTRAL =====
    "espadazo-espectral": {
        nombre: "Espadazo Espectral",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚔️ ${atacante.pokemon.nombre} desata ESPADAZO ESPECTRAL!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            // 🎯 Objetivo: el actual si está en rango 3; si no, el más cercano en rango 3
            const candidatosEspadazo = enemigosVivos.filter(e => typeof movDistanciaChebyshev !== 'function' || movDistanciaChebyshev(atacante, e) <= 3);
            let objetivoFinal = null;
            if (objetivo && candidatosEspadazo.includes(objetivo)) objetivoFinal = objetivo;
            else if (candidatosEspadazo.length > 0) {
                if (typeof movDistanciaChebyshev === 'function') candidatosEspadazo.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b));
                objetivoFinal = candidatosEspadazo[0];
            }
            if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            if (!objetivoFinal) return false;

            
            const animada = window.vfxFamilias?.start('espadazo-espectral', atacante, objetivoFinal);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 3.00));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Espadazo Espectral', 0.5);
            }

            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Espadazo Espectral',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (!animada && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(168, 85, 247, 0.95)', 450);
            }

            // 🏃 Embestida: se desplaza hasta una casilla adyacente al objetivo y
            // golpea a TODOS los enemigos de la trayectoria (incluido el objetivo).
            const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posAtacante = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            const posObjetivo = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : null;

            const enemigosGolpeados = [objetivoFinal];

            if (posAtacante && posObjetivo) {
                const ocupadaPorUnidad = (fila, col) => {
                    const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                    for (const u of todas) {
                        if (!u || u === atacante || u === objetivoFinal || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === fila && pu.col === col) return true;
                    }
                    return false;
                };

                // Casilla destino: adyacente al objetivo, dentro del tablero, libre y la más cercana a Ceruledge
                const adyacentes = [
                    { fila: posObjetivo.fila - 1, col: posObjetivo.col },
                    { fila: posObjetivo.fila + 1, col: posObjetivo.col },
                    { fila: posObjetivo.fila, col: posObjetivo.col - 1 },
                    { fila: posObjetivo.fila, col: posObjetivo.col + 1 }
                ].filter(c => c.fila >= 0 && c.fila < filasMax && c.col >= 0 && c.col < colsMax);

                const yaAdyacente = Math.max(Math.abs(posAtacante.fila - posObjetivo.fila), Math.abs(posAtacante.col - posObjetivo.col)) <= 1;

                let destino = null;
                if (yaAdyacente) {
                    destino = { fila: posAtacante.fila, col: posAtacante.col };
                } else {
                    const libres = adyacentes
                        .filter(c => !ocupadaPorUnidad(c.fila, c.col))
                        .sort((a, b) => (Math.abs(a.fila - posAtacante.fila) + Math.abs(a.col - posAtacante.col)) - (Math.abs(b.fila - posAtacante.fila) + Math.abs(b.col - posAtacante.col)));
                    if (libres.length > 0) destino = libres[0];
                }

                if (destino) {
                    // Celdas de la trayectoria desde Ceruledge hasta el destino (sin incluir la celda inicial)
                    const ruta = [];
                    let f = posAtacante.fila, c = posAtacante.col;
                    let guard = 0;
                    while ((f !== destino.fila || c !== destino.col) && guard++ < 12) {
                        const df = destino.fila - f;
                        const dc = destino.col - c;
                        if (Math.abs(df) >= Math.abs(dc) && df !== 0) f += Math.sign(df);
                        else if (dc !== 0) c += Math.sign(dc);
                        else if (df !== 0) f += Math.sign(df);
                        ruta.push({ fila: f, col: c });
                    }

                    // Enemigos en las casillas de la trayectoria
                    if (typeof movUnidadEnPosicion === 'function') {
                        for (const celda of ruta) {
                            const u = movUnidadEnPosicion(celda, enemigosVivos);
                            if (u && !enemigosGolpeados.includes(u)) enemigosGolpeados.push(u);
                        }
                    }

                    // Colocar a Ceruledge en el destino
                    if ((destino.fila !== posAtacante.fila || destino.col !== posAtacante.col) && typeof movSetPosicionGlobal === 'function') {
                        movSetPosicionGlobal(atacante, destino.fila, destino.col, objetivoFinal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }
                }
            }

            if (animada) window.vfxFamilias.retarget('espadazo-espectral',atacante,enemigosGolpeados);
            enemigosGolpeados.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;

                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Espadazo Espectral',
                            intensidad: idx === 0 ? 'strong' : 'soft',
                            sizeIcono: idx === 0 ? 'large' : 'small',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                        if (typeof movAplicarSlow === 'function') {
                            movAplicarSlow(enemigo, 1.00, 1, '(Inmovilizado por Espadazo Espectral)');
                        }
                    }
                }, 300 + idx * 60);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA CUBCHOO - PAISAJE NEVADO =====
    "paisaje-nevado": {
        nombre: "Paisaje Nevado",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`❄️ ${atacante.pokemon.nombre} activa PAISAJE NEVADO!`);

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);

            
            const animada = window.vfxFamilias?.start('paisaje-nevado', atacante, null, [], {friends:aliadosVivos});
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Paisaje Nevado', 0.5);
            }

            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Paisaje Nevado',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            const escudoBase = Math.floor((atacante.maxHp || 0) * 0.05);
            // El efecto dura hasta que el lanzador sea derrotado
            atacante._paisajeNevadoFuenteActivo = true;

            aliadosVivos.forEach((aliado, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;

                    aliado.bonusDefense = (aliado.bonusDefense || 0) + 100;
                    aliado.bonusSpDefense = (aliado.bonusSpDefense || 0) + 100;
                    if (escudoBase > 0) {
                        // Escudo persistente mientras el lanzador siga con vida (sin fade)
                        window.EscudosEsfera?.fuente(aliado, "ice");
                        aliado.escudoActual = (aliado.escudoActual || 0) + escudoBase;
                        if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(aliado);
                        if (typeof obtenerPosicionUnidadActual === 'function' && typeof actualizarBarraVidaPokemon === 'function') {
                            const posEscudo = obtenerPosicionUnidadActual(aliado);
                            if (posEscudo && posEscudo.elemento) actualizarBarraVidaPokemon(posEscudo.elemento, aliado.hp, aliado.maxHp);
                        }
                    }
                    aliado._paisajeNevadoActivo = true;
                    aliado._paisajeNevadoEscudoExtra = Math.floor((atacante.maxHp || 0) * 0.009);
                    aliado._paisajeNevadoFuente = atacante;
                    aliado.actualizarStats();

                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.CYAN,
                            icono: 'mov:Paisaje Nevado',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 900
                        });
                    }
                }, idx * 100);
            });

            log(`   🛡️ +100 Def/DefEsp y escudo a ${aliadosVivos.length} aliados`);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA FENNEKIN - LLAMARADA FENNEKIN =====
    "llamarada-fennekin": {
        nombre: "Llamarada",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔥 ${atacante.pokemon.nombre} desata LLAMARADA!`);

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

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            const posObj = movObtenerPosicionGlobal(objetivoFinal);
            if (!posAtk || !posObj) return false;

            const dFila = posObj.fila - posAtk.fila;
            const dCol = posObj.col - posAtk.col;
            let dir = null;
            if (Math.abs(dFila) >= Math.abs(dCol)) {
                dir = dFila < 0 ? 'arriba' : 'abajo';
            } else {
                dir = dCol < 0 ? 'izquierda' : 'derecha';
            }

            const casillasTrayectoria = movCasillasEnLinea(posAtk, dir, 4);
            const enemigosGolpeados = [];

            for (let c of casillasTrayectoria) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosGolpeados.includes(u)) enemigosGolpeados.push(u);
            }

            if (enemigosGolpeados.length === 0) {
                enemigosGolpeados.push(objetivoFinal);
            }

            
            const animada = window.vfxFamilias?.start('llamarada-fennekin', atacante, objetivoFinal, enemigosGolpeados, {area:casillasTrayectoria});
            const dañoBase = (atacante.ataqueEspecial || 0) * 2.46;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Llamarada', 0.5);
            }

            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.ORANGE,
                    icono: 'mov:Llamarada',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (!animada && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(251, 146, 60, 0.95)', 500);
            }

            enemigosGolpeados.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Llamarada',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, idx * 100);
            });

            // El camino explota y golpea de nuevo a los alcanzados por la ráfaga
            const enemigosExplosion = [...enemigosGolpeados];
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const posExplosion = movObtenerPosicionGlobal(objetivoFinal);
                if (!animada && posExplosion && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(objetivoFinal, {
                        color: MOV_COLOR.ORANGE,
                        icono: 'mov:Llamarada',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }

                enemigosExplosion.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;

                        if (!animada && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.ORANGE,
                                icono: 'mov:Llamarada',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }

                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                    }, idx * 100);
                });
            }, enemigosGolpeados.length * 100 + 400);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== LEAFEON - CUCHILLA SOLAR =====
    "cuchilla-solar": {
        nombre: "Cuchilla Solar",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🍃 ${atacante.pokemon.nombre} desata CUCHILLA SOLAR!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            
            const dañoBase = (atacante.ataque || 0) * 3.56;
            const dañoFinal = Math.max(1, Math.floor(dañoBase));

            // ⚔️ Golpea en línea recta desde Leafeon pasando por el objetivo actual
            const enemigosGolpeados = [];
            const posAtkL = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            const posObjL = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : null;

            if (posAtkL && posObjL && typeof movCasillasEnLinea === 'function') {
                const dFila = posObjL.fila - posAtkL.fila;
                const dCol = posObjL.col - posAtkL.col;
                let dir = null;
                if (Math.abs(dFila) >= Math.abs(dCol)) dir = dFila < 0 ? 'arriba' : 'abajo';
                else dir = dCol < 0 ? 'izquierda' : 'derecha';

                // Buscar enemigos en la línea sin marcar las casillas vacías.
                const casillasTrayectoria = movCasillasEnLinea(posAtkL, dir, 8, false);
                for (let c of casillasTrayectoria) {
                    const u = (typeof movUnidadEnPosicion === 'function') ? movUnidadEnPosicion(c, enemigosVivos) : null;
                    if (u && u.hp > 0 && !u.muerto && !enemigosGolpeados.includes(u)) enemigosGolpeados.push(u);
                }
            }
            if (enemigosGolpeados.length === 0) enemigosGolpeados.push(objetivoFinal);

            // El marcador y la animación comparten exclusivamente los objetivos reales.
            for (const enemigo of enemigosGolpeados) window.movAreas?.unidad(enemigo);
            const animada = window.vfxFamilias?.start('cuchilla-solar', atacante, enemigosGolpeados[0], enemigosGolpeados);
            const impactoMs = animada ? 1575 : 250;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Cuchilla Solar', 0.5);
            }

            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GREEN,
                    icono: 'mov:Cuchilla Solar',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            if (!animada && typeof movMostrarLineaProyectil === 'function') {
                const ultimoGolpeado = enemigosGolpeados[enemigosGolpeados.length - 1];
                movMostrarLineaProyectil(atacante, ultimoGolpeado, 'rgba(74, 222, 128, 0.95)', 450);
            }

            enemigosGolpeados.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (animada && (atacante.hp <= 0 || atacante.muerto || (typeof combatiendo !== 'undefined' && !combatiendo))) return;

                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GREEN,
                            icono: 'mov:Cuchilla Solar',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    const hpAntes = enemigo.hp;
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    const murio = (hpAntes > 0 && (enemigo.hp <= 0 || enemigo.muerto));
                    if (murio && atacante.hp > 0 && !atacante.muerto) {
                        const curacion = Math.floor((atacante.maxHp || 0) * 0.552);
                        if (typeof movCurar === 'function') {
                            movCurar(atacante, curacion);
                        } else {
                            atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                        }
                    }
                }, impactoMs + idx * 120);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== LUCARIO - ATAQUE ÓSEO =====
    "ataque-oseo": {
        nombre: "Ataque Óseo",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🦴 ${atacante.pokemon.nombre} desata ATAQUE ÓSEO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            let objetivoFinal = objetivo;
            if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                if (typeof movEncontrarObjetivo === 'function') {
                    objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                }
                if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
            }
            if (!objetivoFinal) return false;

            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 1.15));
            // Posición a la que se lanza el hueso (se guarda por si el objetivo muere durante los golpes)
            const posObjAtaqueOseo = movObtenerPosicionGlobal(objetivoFinal);

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Ataque Óseo', 0.5);
            }

            const NUM_GOLPES = 4;
            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoFinal.hp <= 0 || objetivoFinal.muerto) return;

                    const animada = window.vfxFamilias?.start('ataque-oseo-golpe', atacante, objetivoFinal, [], {dir:i%2?1:-1});
                    if (!animada && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(objetivoFinal, {
                            color: MOV_COLOR.WHITE,
                            icono: 'mov:Ataque Óseo',
                            intensidad: i === 0 ? 'strong' : 'soft',
                            sizeIcono: i === 0 ? 'large' : 'small',
                            duracionMs: 500
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, objetivoFinal, dañoBase, false);
                    }
                }, i * 200);
            }

            let lanzamientoAnimado = false;
            const secuenciaOsea = window._combateSeq;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (window._combateSeq !== secuenciaOsea || (typeof combatiendo !== 'undefined' && !combatiendo)) return;
                lanzamientoAnimado = !!window.vfxFamilias?.start('ataque-oseo-lanzamiento', atacante, objetivoFinal);
            }, NUM_GOLPES * 200 - 60);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                // 🦴 Golpe final: lanza el hueso a la posición del objetivo
                if (!lanzamientoAnimado && typeof movMostrarLineaProyectil === 'function' && objetivoFinal) {
                    movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(255, 255, 255, 0.95)', 400);
                }

                const posObj = posObjAtaqueOseo || movObtenerPosicionGlobal(objetivoFinal);
                if (posObj) {
                    const candidatas = [
                        { fila: posObj.fila - 1, col: posObj.col },
                        { fila: posObj.fila + 1, col: posObj.col },
                        { fila: posObj.fila, col: posObj.col - 1 },
                        { fila: posObj.fila, col: posObj.col + 1 }
                    ];

                    // 🆕 Comprobar que la casilla esté LIBRE antes de teletransportar
                    function casillaLibreAtaqueOseo(f, c) {
                        // Fuera del tablero global (0..7 cols, 0..4 filas)
                        if (f < 0 || f > 4 || c < 0 || c > 7) return false;

                        // Comprobar contra aliados
                        const aliados = contexto.aliados || [];
                        for (let a of aliados) {
                            if (!a || a === atacante || a.hp <= 0 || a.muerto) continue;
                            const pa = movObtenerPosicionGlobal(a);
                            if (pa && pa.fila === f && pa.col === c) return false;
                        }

                        // Comprobar contra enemigos
                        const enemigos = contexto.enemigos || [];
                        for (let e of enemigos) {
                            if (!e || e === objetivoFinal || e.hp <= 0 || e.muerto) continue;
                            const pe = movObtenerPosicionGlobal(e);
                            if (pe && pe.fila === f && pe.col === c) return false;
                        }

                        return true;
                    }

                    let destinoAtaqueOseo = null;
                    for (let c of candidatas) {
                        if (casillaLibreAtaqueOseo(c.fila, c.col)) {
                            destinoAtaqueOseo = c;
                            break;
                        }
                    }

                    // Fallback: buscar en radio 2 si no hay adyacente libre
                    if (!destinoAtaqueOseo) {
                        for (let r = 2; r <= 3 && !destinoAtaqueOseo; r++) {
                            for (let df = -r; df <= r && !destinoAtaqueOseo; df++) {
                                for (let dc = -r; dc <= r && !destinoAtaqueOseo; dc++) {
                                    if (Math.max(Math.abs(df), Math.abs(dc)) !== r) continue;
                                    const f = posObj.fila + df;
                                    const c = posObj.col + dc;
                                    if (casillaLibreAtaqueOseo(f, c)) {
                                        destinoAtaqueOseo = { fila: f, col: c };
                                    }
                                }
                            }
                        }
                    }

                    if (destinoAtaqueOseo && typeof movSetPosicionGlobal === 'function') {
                        const origenSalto = window.vfxFamilias?.capturarPosicion?.(atacante);
                        movSetPosicionGlobal(atacante, destinoAtaqueOseo.fila, destinoAtaqueOseo.col, objetivoFinal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        if (origenSalto) window.vfxFamilias?.start('ataque-oseo-salto', atacante, objetivoFinal, [], {anchor:origenSalto});
                    }
                    // Si no encuentra casilla, Lucario ataca desde donde está (no se mueve)

                    const enemigosCerca = [];
                    if (objetivoFinal && objetivoFinal.hp > 0 && !objetivoFinal.muerto) enemigosCerca.push(objetivoFinal);
                    if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                        const casillas = movCasillasEnArea(posObj, 1);
                        for (let c of casillas) {
                            const u = movUnidadEnPosicion(c, enemigosVivos);
                            if (u && u.hp > 0 && !u.muerto && !enemigosCerca.includes(u)) enemigosCerca.push(u);
                        }
                    }

                    enemigosCerca.forEach((enemigo, idx) => {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;

                            const animada = window.vfxFamilias?.start('ataque-oseo-final', atacante, enemigo);
                            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                                movMostrarEfectoVisual(enemigo, {
                                    color: MOV_COLOR.WHITE,
                                    icono: 'mov:Ataque Óseo',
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
                }
            }, NUM_GOLPES * 200 + 200);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== MR. MIME - PASEN Y VEAN =====
    "pasen-y-vean": {
        nombre: "Pasen y Vean",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🎭 ${atacante.pokemon.nombre} usa PASEN Y VEAN!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            if (!posAtk) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];

            const casillas = typeof movCasillasEnArea === 'function' ? movCasillasEnArea(posAtk, 1) : [];
            if (typeof movUnidadEnPosicion === 'function') {
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && u.hp > 0 && !u.muerto && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            if (enemigosEnArea.length === 0) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Pasen y Vean', 0.5);
            }

            const animada = window.vfxFamilias?.start('pasen-y-vean', atacante, enemigosEnArea[0], enemigosEnArea, {area:casillas});
            if (!animada && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Pasen y Vean',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 3.45));

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const impactoAnimado = window.vfxFamilias?.start('pasen-y-vean-impacto', atacante, enemigo);
                    if (!impactoAnimado && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Pasen y Vean',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoBase, false);
                    }

                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        if (typeof movAplicarSlow === 'function') {
                            movAplicarSlow(enemigo, 0.30, 3, '(Pasen y Vean)');
                        }
                        enemigo.taunt = { atacante: atacante, duracion: 3, timer: 0 };
                        window.vfxFamilias?.start('pasen-y-vean-provocado', atacante, enemigo);
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA ROWLET - HOJA AFILADA (MODO METRALLETA) =====
    "hoja-afilada-rowlet": {
        nombre: "Hoja Afilada",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🍃 ${atacante.pokemon.nombre} desata HOJA AFILADA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            // ⚡ +20% Vel. Ataque durante 8s (temporal) + +20% Vel. Ataque adicional hasta el final de la ronda
            const DURACION_MS = 8000;

            // 1) Temporal (se divide al terminar los 8s) — multiplicar/dividir para no pisar otros bonus
            atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) * 1.20;
            // 2) Adicional permanente hasta el final de la ronda
            atacante.bonusAttackSpeed = atacante.bonusAttackSpeed * 1.20;
            atacante.actualizarStats();

            log(`   ⚡ +20% Vel Ataque durante 8s (+ proyectil adicional en básicos) y +20% adicional hasta el final de la ronda`);

            atacante._hojaAfiladaActiva = true;
            atacante._hojaAfiladaFin = performance.now() + DURACION_MS;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Hoja Afilada', 0.5);
            }

            const vfxHAR = window.vfxFamilias?.start('hoja-afilada-rowlet', atacante, null);
            if (!vfxHAR && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GREEN,
                    icono: 'mov:Hoja Afilada 2',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.GREEN,
                        icono: 'mov:Hoja Afilada 2',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: DURACION_MS,
                        persistente: true,
                        pulso: true,
                        claseExtra: 'icon-haste'
                    });
                }, 400);
            }

            // El proyectil adicional en los ataques básicos se dispara desde combatir.js
            // mientras `_hojaAfiladaActiva` sea true (8s).
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante) return;
                // Quitar solo el +20% temporal (dividiendo); el +20% adicional se queda hasta el final de la ronda
                atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) / 1.20;
                atacante.actualizarStats();
                atacante._hojaAfiladaActiva = false;
                atacante._hojaAfiladaFin = 0;
                log(`🍃 Hoja Afilada: termina el bonus temporal (mantiene +20% Vel Ataque hasta el final de la ronda)`);
            }, DURACION_MS);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA SCORBUNNY - AMAGO =====
    "amago": {
        nombre: "Amago",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔥 ${atacante.pokemon.nombre} usa AMAGO!`);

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

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Amago', 0.5);
            }

            const vfxAmago = window.vfxFamilias?.start('amago-guardia', atacante, null);
            if (!vfxAmago && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.ORANGE,
                    icono: 'mov:Amago',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            // ⚡ +30% Vel. Ataque durante 4s (multiplicar/dividir para no pisar otros bonus)
            atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) * 1.30;
            atacante.actualizarStats();
            window.EstadosNombreCombate?.registrar(atacante, 'acelerado', 4000);
            if (!vfxAmago) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Amago', intensidad: 'soft', sizeIcono: 'small', duracionMs: 4000, persistente: true, pulso: true, claseExtra: 'icon-haste' }); }, 400);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante) return;
                atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) / 1.30;
                atacante.actualizarStats();
            }, 4000);

            // 🛡️ Estado de guardia breve: 50% de reducción de daño durante 1.5s
            if (atacante.hp > 0 && !atacante.muerto) {
                atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) * 0.50;
                atacante.actualizarStats();
                log(`   🛡️ Estado de guardia: -50% daño recibido durante 1.5s`);
                window.EstadosNombreCombate?.registrar(atacante, 'guardia', 1500);
                if (!vfxAmago) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Amago', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1500, persistente: true, pulso: true, claseExtra: 'icon-shield' }); }, 400);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante) return;
                    atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) / 0.50;
                    atacante.actualizarStats();
                }, 1500);
            }

            const posObj = movObtenerPosicionGlobal(objetivoFinal);
            if (posObj) {
                const enemigosEnArea = [objetivoFinal];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posObj, 1);
                    for (let c of casillas) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                    }
                }

                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;

                        const hpPercent = enemigo.hp / enemigo.maxHp;
                        let multiplicador = 1.80;
                        if (hpPercent < 0.5) multiplicador += 0.5;
                        if (hpPercent < 0.25) multiplicador += 0.5;

                        const daño = Math.max(1, Math.floor((atacante.ataque || 0) * multiplicador));

                        const vfxBola = window.vfxFamilias?.start(idx === 0 ? 'amago-bola' : 'amago-bola-secundaria', atacante, enemigo);
                        if (!vfxBola && typeof movMostrarLineaProyectil === 'function') {
                            movMostrarLineaProyectil(atacante, enemigo, 'rgba(251, 146, 60, 0.95)', 400);
                        }
                        if (!vfxBola && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.ORANGE,
                                icono: 'mov:Amago',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }

                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, daño, false);
                        }
                    }, idx * 100);
                });
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA SQUIRTLE - SALPICAR =====
    "salpicar": {
        nombre: "Salpicar",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`💧 ${atacante.pokemon.nombre} usa SALPICAR!`);

            if (typeof movObtenerPosicionGlobal !== 'function') return false;
            const posAtk = movObtenerPosicionGlobal(atacante);
            if (!posAtk) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Salpicar', 0.5);
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnArea = [];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtk, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            const dañoTotal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.44));
            const dañoPorEnemigo = enemigosEnArea.length > 0
                ? Math.max(1, Math.floor(dañoTotal / enemigosEnArea.length))
                : dañoTotal;

            const curacionPorcentaje = 0.42;

            if (atacante.hp > 0 && !atacante.muerto) {
                const curacion = Math.floor((atacante.maxHp || 0) * curacionPorcentaje);
                if (typeof movCurar === 'function') {
                    movCurar(atacante, curacion);
                } else {
                    atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                }
            }

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto && a !== atacante);
            const aliadosEnArea = [];
            if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtk, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, aliadosVivos);
                    if (u && !aliadosEnArea.includes(u)) aliadosEnArea.push(u);
                }
            }

            const vfxSalp = window.vfxFamilias?.start('salpicar-squirtle', atacante, null, enemigosEnArea, {friends:aliadosEnArea});
            if (!vfxSalp && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:Salpicar',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            aliadosEnArea.forEach((aliado, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;
                    const curacion = Math.floor((aliado.maxHp || 0) * curacionPorcentaje);
                    if (typeof movCurar === 'function') {
                        movCurar(aliado, curacion);
                    } else {
                        aliado.hp = Math.min(aliado.maxHp, aliado.hp + curacion);
                    }
                }, idx * 80);
            });

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    if (!vfxSalp && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:Salpicar',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoPorEnemigo, false);
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA TINKATUFF - BESITO Y A MIMIR =====
    "besito-y-a-mimir": {
        nombre: "Besito y a Mimir",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`💕 ${atacante.pokemon.nombre} usa BESITO Y A MIMIR!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const objetivoFinal = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];
            if (!objetivoFinal) return false;

            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 3.20));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Besito y a Mimir', 0.5);
            }

            const anclaSalto = window.vfxFamilias?.capturarPosicion?.(atacante);

            // 🆕 Saltar SIEMPRE a una casilla cercana a algún enemigo.
            // 1º intenta adyacente (distancia Chebyshev 1)
            // 2º si no, distancia 2
            // 3º si no, distancia 3
            // NUNCA swap con aliados. NUNCA se queda quieto si hay hueco.
            {
                const aliados = contexto.aliados || [];
                const enemigos = contexto.enemigos || [];

                if (typeof movAsegurarPosicionGlobal === 'function') {
                    if (atacante) movAsegurarPosicionGlobal(atacante);
                    aliados.forEach(movAsegurarPosicionGlobal);
                    enemigos.forEach(movAsegurarPosicionGlobal);
                }

                const posAtk = movObtenerPosicionGlobal(atacante);

                // Helper: ¿la casilla está libre? (excluye a la propia Tinkaton)
                // 🆕 Si es la casilla donde YA está Tinkaton, NO cuenta como libre,
                //    así se ve obligada a moverse a otra adyacente al enemigo.
                function casillaLibre(fila, col) {
                    // Excluir la casilla actual de Tinkaton
                    if (posAtk && posAtk.fila === fila && posAtk.col === col) return false;

                    for (let u of aliados) {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === fila && pu.col === col) return false;
                    }
                    for (let u of enemigos) {
                        if (!u || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === fila && pu.col === col) return false;
                    }
                    return true;
                }

                // Devuelve casillas a distancia Chebyshev EXACTA = radio
                function casillasEnRadio(fila, col, radio) {
                    const lista = [];
                    const filasMaxBes = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                    const colsMaxBes = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                    for (let df = -radio; df <= radio; df++) {
                        for (let dc = -radio; dc <= radio; dc++) {
                            if (Math.max(Math.abs(df), Math.abs(dc)) !== radio) continue;
                            const f = fila + df;
                            const c = col + dc;
                            if (f < 0 || f >= filasMaxBes || c < 0 || c >= colsMaxBes) continue;
                            lista.push({ fila: f, col: c });
                        }
                    }
                    return lista;
                }

                // Lista de enemigos ordenada: primero el objetivo aleatorio, luego el resto
                const enemigosOrdenados = [];
                if (objetivoFinal && objetivoFinal.hp > 0 && !objetivoFinal.muerto) {
                    enemigosOrdenados.push(objetivoFinal);
                }
                for (let e of enemigos) {
                    if (!e || e === objetivoFinal || e.hp <= 0 || e.muerto) continue;
                    enemigosOrdenados.push(e);
                }

                // Buscar la primera casilla LIBRE: radio 1 → radio 2 → radio 3
                let destinoElegido = null;
                let enemigoCerca = null;

                for (let radio = 1; radio <= 3 && !destinoElegido; radio++) {
                    for (let enemigo of enemigosOrdenados) {
                        const posE = movObtenerPosicionGlobal(enemigo);
                        if (!posE) continue;

                        const candidatas = casillasEnRadio(posE.fila, posE.col, radio);

                        // Ordenar por cercanía a la posición actual de Tinkaton
                        if (posAtk) {
                            candidatas.sort((a, b) => {
                                const dA = Math.abs(a.fila - posAtk.fila) + Math.abs(a.col - posAtk.col);
                                const dB = Math.abs(b.fila - posAtk.fila) + Math.abs(b.col - posAtk.col);
                                return dA - dB;
                            });
                        }

                        for (let c of candidatas) {
                            if (casillaLibre(c.fila, c.col)) {
                                destinoElegido = c;
                                enemigoCerca = enemigo;
                                break;
                            }
                        }
                        if (destinoElegido) break;
                    }
                }

                // Aplicar el salto (SIEMPRE sin swap)
                if (destinoElegido && typeof movSetPosicionGlobal === 'function') {
                    const posAntes = movObtenerPosicionGlobal(atacante);
                    movSetPosicionGlobal(atacante, destinoElegido.fila, destinoElegido.col, enemigoCerca);
                    const posDespues = movObtenerPosicionGlobal(atacante);

                    console.log(`🔍 ANTES: fila=${posAntes.fila}, col=${posAntes.col}, indiceActual=${atacante._indiceActual}, indiceTablero=${atacante._indiceTablero}`);
                    console.log(`🔍 DESPUÉS: fila=${posDespues.fila}, col=${posDespues.col}, indiceActual=${atacante._indiceActual}, indiceTablero=${atacante._indiceTablero}`);

                    if (typeof window.repintarCombateCompleto === 'function') {
                        window.repintarCombateCompleto();
                    } else if (typeof renderizarCombate === 'function') {
                        renderizarCombate();
                    }

                    console.log(`🔍 DOM después del repintado:`);
                    const gridPlayer = document.getElementById('playerBoard');
                    const gridEnemy = document.getElementById('enemigoBoard');
                    if (gridPlayer) {
                        for (let i = 0; i < gridPlayer.children.length; i++) {
                            const nombreEl = gridPlayer.children[i].querySelector('.unit-name');
                            if (nombreEl && nombreEl.textContent === 'Tinkaton') {
                                console.log(`   Encontrado en playerBoard índice ${i} (coord="${gridPlayer.children[i].dataset.coord}")`);
                                break;
                            }
                        }
                    }
                    if (gridEnemy) {
                        for (let i = 0; i < gridEnemy.children.length; i++) {
                            const nombreEl = gridEnemy.children[i].querySelector('.unit-name');
                            if (nombreEl && nombreEl.textContent === 'Tinkaton') {
                                console.log(`   Encontrado en enemigoBoard índice ${i} (coord="${gridEnemy.children[i].dataset.coord}")`);
                                break;
                            }
                        }
                    }

                    if (typeof addConsoleMessage === 'function') {
                        addConsoleMessage(
                            `💕 Tinkaton salta a (${destinoElegido.fila},${destinoElegido.col}) junto a ${enemigoCerca.pokemon.nombre}`,
                            'battle'
                        );
                    }
                } else {
                    if (typeof addConsoleMessage === 'function') {
                        addConsoleMessage(`💕 Tinkaton no encuentra ninguna casilla libre cerca de un enemigo, ataca desde su posición`, 'battle');
                    }
                }
            }

            const vfxSalto = window.vfxFamilias?.start('besito-mimir-salto', atacante, null, [], {anchor:anclaSalto});
            if (!vfxSalto && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PINK,
                    icono: 'mov:Besito y a Mimir',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoFinal.hp <= 0 || objetivoFinal.muerto) return;

                const vfxImpacto = window.vfxFamilias?.start('besito-mimir-impacto', atacante, objetivoFinal);
                if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(objetivoFinal, {
                        color: MOV_COLOR.PINK,
                        icono: 'mov:Besito y a Mimir',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }

                if (typeof movAplicarDaño === 'function') {
                    movAplicarDaño(atacante, objetivoFinal, dañoBase, false);
                }

                if (objetivoFinal.hp > 0 && !objetivoFinal.muerto && !objetivoFinal.inmuneImpedimentos) {
                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(objetivoFinal, 1.00, 2, '(Inmovilizado por Besito y a Mimir)');
                        window.vfxFamilias?.start('besito-mimir-inmovilizado', atacante, objetivoFinal);
                    }
                }
            }, 300);

            atacante._besitoMimirActivo = true;
            atacante._besitoMimirHasta = performance.now() + 8000;
            window.vfxFamilias?.start('besito-mimir-potenciado', atacante, null);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante) return;
                if (atacante._besitoMimirHasta && performance.now() < atacante._besitoMimirHasta) return;
                atacante._besitoMimirActivo = false;
            }, 8000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== UMBREON - PIRUETA DEL ECLIPSE =====
    "pirueta-del-eclipse": {
        nombre: "Pirueta del Eclipse",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌑 ${atacante.pokemon.nombre} usa PIRUETA DEL ECLIPSE!`);

            const escudo = Math.floor((atacante.ataque || 0) * 6.00);
if (escudo > 0) {
    aplicarEscudoConFade(atacante, escudo);
}

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Pirueta del Eclipse', 0.5);
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const posAtkPE = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;

            // 🌑 "Área amplia" alrededor de Umbreon (radio 2)
            const RADIO_PIRUETA = 2;
            const enemigosEnAreaPE = [];
            let areaVisualPE = [];
            if (posAtkPE && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillasPE = movCasillasEnArea(posAtkPE, RADIO_PIRUETA);
                areaVisualPE = casillasPE;
                for (const c of casillasPE) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && u.hp > 0 && !u.muerto && !enemigosEnAreaPE.includes(u)) enemigosEnAreaPE.push(u);
                }
            }

            const vfxPirueta = window.vfxFamilias?.start('pirueta-eclipse', atacante, null, [], {area:areaVisualPE});
            if (!vfxPirueta && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Pirueta del Eclipse',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            let escudosRobados = 0;
            for (let enemigo of enemigosEnAreaPE) {
                if (enemigo.escudoActual && enemigo.escudoActual > 0) {
                    escudosRobados += enemigo.escudoActual;
                    enemigo.escudoActual = 0;
                    if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(enemigo);
                    const vfxRobo = window.vfxFamilias?.start('pirueta-eclipse-robo', atacante, enemigo);
                    window.EstadosNombreCombate?.registrar(enemigo,'escudo-robado',900);
                    if (!vfxRobo && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GRAY,
                            icono: 'mov:Pirueta del Eclipse',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 700
                        });
                    }
                }
            }

            if (escudosRobados > 0) {
                window.EscudosEsfera?.fuente(atacante, "ghost");
                atacante.escudoActual += escudosRobados;
                if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
            }

            if (atacante.escudoActual > 0) {
                window.vfxFamilias?.start('umbreon-escudo', atacante, null);
                window.EstadosNombreCombate?.registrar(atacante,'escudo-umbreon',3000);
            }
            // 💥 80% de daño de Ataque a los enemigos dentro del área
            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 0.80));
            enemigosEnAreaPE.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxImpacto = window.vfxFamilias?.start('pirueta-eclipse-impacto', atacante, enemigo);
                    if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Pirueta del Eclipse', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoBase, false);
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== FAMILIA VULPIX - VELO AURORA =====
    "velo-aurora": {
        nombre: "Velo Aurora",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`❄️ ${atacante.pokemon.nombre} activa VELO AURORA!`);

            // ❄️ Solo los aliados dentro del alcance (8 casillas) — incluye a la propia Vulpix/Ninetales
            const ALCANCE_VELO_AURORA = 8;
            const aliadosVivos = (contexto.aliados || []).filter(a => {
                if (!a || a.hp <= 0 || a.muerto) return false;
                if (a === atacante) return true;
                if (typeof movDistanciaChebyshev === 'function') return movDistanciaChebyshev(atacante, a) <= ALCANCE_VELO_AURORA;
                return true;
            });

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Velo Aurora', 0.5);
            }

            const vfxVelo = window.vfxFamilias?.start('velo-aurora-inicio', atacante, null);
            if (!vfxVelo && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Velo Aurora',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            aliadosVivos.forEach((aliado, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;

                    aliado.bonusDamageReduction = (aliado.bonusDamageReduction || 1) * 0.75;
                    aliado.bonusAttackSpeed = (aliado.bonusAttackSpeed || 1) * 1.25;
                    aliado.actualizarStats();

                    window.EstadosNombreCombate?.registrar(aliado, 'velo-aurora', Infinity);
                    const vfxAliado = window.vfxFamilias?.start('velo-aurora-aliado', atacante, aliado, [], {origen:aliado});
                    if (!vfxAliado && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.CYAN,
                            icono: 'mov:Velo Aurora',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 900
                        });
                    }
                }, idx * 100);
            });

            log(`   ❄️ Velo Aurora aplicado a ${aliadosVivos.length} aliados`);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ===== ZERAORA - CHISPAZO =====
    "chispazo": {
        nombre: "Chispazo",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚡ ${atacante.pokemon.nombre} desata CHISPAZO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Chispazo', 0.5);
            }

            const origenChispazo = movObtenerPosicionGlobal(atacante);
            const areaChispazo = origenChispazo && typeof movCasillasEnArea === 'function' ? movCasillasEnArea(origenChispazo, 1) : [];
            const vfxChispazo = window.vfxFamilias?.start('chispazo-zeraora', atacante, null, [], {area:areaChispazo});
            if (!vfxChispazo && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.YELLOW,
                    icono: 'mov:Chispazo',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoBase = Math.max(1, Math.floor((atacante.ataque || 0) * 0.95));

            const posAtk = movObtenerPosicionGlobal(atacante);
            const enemigosEnArea = [];
            if (posAtk && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillas = movCasillasEnArea(posAtk, 1);
                for (let c of casillas) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            if (enemigosEnArea.length === 0) {
                let objetivoFinal = objetivo;
                if (!objetivoFinal || objetivoFinal.hp <= 0 || objetivoFinal.muerto) {
                    if (typeof movEncontrarObjetivo === 'function') {
                        objetivoFinal = movEncontrarObjetivo(atacante, enemigosVivos, 'masCercano', 1);
                    }
                    if (!objetivoFinal) objetivoFinal = enemigosVivos[0];
                }
                if (objetivoFinal) enemigosEnArea.push(objetivoFinal);
            }

            let dañoTotal = 0;

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const vfxImpactoChispazo = window.vfxFamilias?.start('chispazo-impacto', atacante, enemigo);
                    if (!vfxImpactoChispazo && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.YELLOW,
                            icono: 'mov:Chispazo',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }

                    const hpAntes = enemigo.hp;
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoBase, false);
                    }
                    dañoTotal += (hpAntes - enemigo.hp);
                }, idx * 100);
            });

            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp > 0 && !atacante.muerto && dañoTotal > 0) {
                    const curacion = Math.floor(dañoTotal * 0.50);
                    const hpAntesCurar = atacante.hp;
                    if (typeof movCurar === 'function') {
                        movCurar(atacante, curacion);
                    } else {
                        atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                    }
                    if (atacante.hp > hpAntesCurar) window.vfxFamilias?.start('chispazo-curacion', atacante);
                }
            }, enemigosEnArea.length * 100 + 100);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

};

// ============================================================
// EXPONER GLOBALMENTE
// ============================================================

window.ULTIS_REGISTRO = ULTIS_REGISTRO;
