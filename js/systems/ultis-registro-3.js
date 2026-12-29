// ============================================================
// REGISTRO DE ULTIS - PARTE 3 (COSTE 4 y 5)
// ============================================================
// La clave del objeto es el `id` de la ulti.
//
// ⚠️ TODAS las descripciones y comentarios en español.
//
// 🔧 v2 FIX: cada ulti llama a SU PROPIO sonido (slug propio).
// 🆕 v3: añadida ulti de Zacian (tajo-supremo-zacian) como
//        invocación especial.
// ============================================================

Object.assign(ULTIS_REGISTRO, {

    // ============================================================
    // ===== DRAGONITE - SALTO SIDERAL =====
    // ============================================================
    "salto-sideral": {
        nombre: "Salto Sideral",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🐉 ${atacante.pokemon.nombre} desata SALTO SIDERAL!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const nivel = atacante.nivel || 1;

            const escudoPct = nivel === 3 ? 16.50 : 5.50;
const escudo = Math.floor((atacante.ataque || 0) * escudoPct);
if (escudo > 0) {
    aplicarEscudoConFade(atacante, escudo);
    window.vfxFamilias?.start('dragon-escudo',atacante,atacante);
    window.EstadosNombreCombate?.registrar(atacante,'escudo-agua',3000);
    log(`   🛡️ Escudo de ${escudo} HP (fade 3s)`);
}

            const objetivoSaltar = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];
            if (!objetivoSaltar) return true;

            if (typeof movObtenerPosicionGlobal !== 'function' || typeof movSetPosicionGlobal !== 'function') return true;

            const posObjetivo = movObtenerPosicionGlobal(objetivoSaltar);
            if (!posObjetivo) return true;

            const filasMaxDS = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxDS = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const esJugadorDS = atacante.equipo === 'player';
            const candidatas = [
                { fila: posObjetivo.fila - 1, col: posObjetivo.col },
                { fila: posObjetivo.fila + 1, col: posObjetivo.col },
                { fila: posObjetivo.fila, col: posObjetivo.col - 1 },
                { fila: posObjetivo.fila, col: posObjetivo.col + 1 }
            ].filter(c =>
                c.fila >= 0 && c.fila < filasMaxDS &&
                (esJugadorDS ? (c.col >= 0 && c.col <= 3) : (c.col >= 4 && c.col < colsMaxDS))
            );

            let destino = null;
            for (let c of candidatas) {
                let ocupada = false;
                const todasDS = [...(contexto.aliados || []), ...(contexto.enemigos || [])];
                for (let u of todasDS) {
                    if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                    const pu = movObtenerPosicionGlobal(u);
                    if (pu && pu.fila === c.fila && pu.col === c.col) { ocupada = true; break; }
                }
                if (!ocupada) { destino = c; break; }
            }

            const anchor=window.vfxFamilias?.capturarPosicion(atacante);
            if (destino) {
                movSetPosicionGlobal(atacante, destino.fila, destino.col, objetivoSaltar);
                if (typeof renderizarCombate === 'function') renderizarCombate();
                log(`   ✈️ Salta junto a ${objetivoSaltar.pokemon.nombre}`);
            }

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Salto Sideral', 0.5);
            }

            const saltoVfx=window.vfxFamilias?.start('dragon-salto',atacante,null,[],{anchor});
            if (!saltoVfx && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Salto Sideral',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const dañoPct = nivel === 3 ? 10.00 : 2.80;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * dañoPct));

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                const posImpacto = movObtenerPosicionGlobal(objetivoSaltar);
                if (!posImpacto) return;

                const enemigosEnArea = [objetivoSaltar];
                const areaVisual=[posImpacto,...(typeof movCasillasEnArea==="function"?movCasillasEnArea(posImpacto,2):[])];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posImpacto, 2);
                    for (let c of casillas) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                    }
                }

                window.vfxFamilias?.start('dragon-area',atacante,objetivoSaltar,enemigosEnArea,{area:areaVisual});
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const impacto = window.vfxFamilias?.start('dragon-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.CYAN,
                                icono: 'mov:Salto Sideral',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                            if (typeof movKnockup === 'function') {
                                movKnockup(enemigo, 1.0);
                                const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:1.0*1000});
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Salto Sideral', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                            }
                        }
                    }, idx * 100);
                });

                if (nivel === 3) {
                    log(`   ☄️ ¡Meteoros continuos!`);
                    for (let i = 0; i < 5; i++) {
                        (window.CreativeMovLab?.timeout || setTimeout)(() => {
                            const enemigosActuales = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                            if (enemigosActuales.length === 0) return;
                            const objetivoMeteoro = enemigosActuales[Math.floor(Math.random() * enemigosActuales.length)];
                            const dañoMeteoro = Math.max(1, Math.floor((atacante.ataque || 0) * 1.50));
                            const meteoro=window.vfxFamilias?.start('dragon-meteoro',atacante,objetivoMeteoro);
                            if (!meteoro && typeof movMostrarLineaProyectil === 'function') {
                                movMostrarLineaProyectil(atacante, objetivoMeteoro, 'rgba(251, 146, 60, 0.95)', 400);
                            }
                            if (!meteoro && typeof movMostrarEfectoVisual === 'function') {
                                movMostrarEfectoVisual(objetivoMeteoro, {
                                    color: MOV_COLOR.ORANGE,
                                    icono: 'mov:Salto Sideral',
                                    intensidad: 'strong',
                                    sizeIcono: 'large',
                                    duracionMs: 700
                                });
                            }
                            if (typeof movAplicarDaño === 'function') {
                                movAplicarDaño(atacante, objetivoMeteoro, dañoMeteoro, false);
                            }
                        }, 200 + i * 200);
                    }
                }
            }, 400);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== GYARADOS - CHAPUZÓN DEL DRAGÓN =====
    // ============================================================
    "chapuzon-del-dragon": {
        nombre: "Chapuzón del Dragón",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌊 ${atacante.pokemon.nombre} desata CHAPUZÓN DEL DRAGÓN!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const nivel = atacante.nivel || 1;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Chapuzón del Dragón', 0.5);
            }

            // Rango 3: oponente aleatorio dentro del alcance
            const candidatosG = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatosG.length === 0) return false;
            const objetivoSaltar = candidatosG[Math.floor(Math.random() * candidatosG.length)];
            if (!objetivoSaltar) return true;
            const inmersion=window.vfxFamilias?.start('gyarados-inmersion',atacante,null);
            if (!inmersion && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:Chapuzón del Dragón',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }



            if (typeof movObtenerPosicionGlobal !== 'function' || typeof movSetPosicionGlobal !== 'function') return true;

            const filasMaxG = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxG = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const esJugadorG = atacante.equipo === 'player';

            const casillaOcupadaG = (f, c, excluir) => {
                const todas = [...(contexto.aliados || []), ...(contexto.enemigos || [])];
                for (const u of todas) {
                    if (!u || u === excluir || u.hp <= 0 || u.muerto) continue;
                    const pu = movObtenerPosicionGlobal(u);
                    if (pu && pu.fila === f && pu.col === c) return true;
                }
                return false;
            };

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                const posObjetivo = movObtenerPosicionGlobal(objetivoSaltar);
                if (!posObjetivo) return;

                const candidatas = [
                    { fila: posObjetivo.fila - 1, col: posObjetivo.col },
                    { fila: posObjetivo.fila + 1, col: posObjetivo.col },
                    { fila: posObjetivo.fila, col: posObjetivo.col - 1 },
                    { fila: posObjetivo.fila, col: posObjetivo.col + 1 }
                ].filter(c =>
                    c.fila >= 0 && c.fila < filasMaxG &&
                    (esJugadorG ? (c.col >= 0 && c.col <= 3) : (c.col >= 4 && c.col < colsMaxG))
                );

                let destino = null;
                for (let c of candidatas) {
                    if (!casillaOcupadaG(c.fila, c.col, atacante)) { destino = c; break; }
                }

                const anchor=window.vfxFamilias?.capturarPosicion(atacante);
                if (destino) {
                    movSetPosicionGlobal(atacante, destino.fila, destino.col, objetivoSaltar);
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                    if(anchor)window.vfxFamilias?.start('gyarados-nado',atacante,null,[],{anchor});
                }

                const dañoPct = nivel === 3 ? 48.00 : 4.80;
                const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * dañoPct));

                const enemigosEnArea = [objetivoSaltar];
                const areaVisual=[posObjetivo,...(typeof movCasillasEnArea==="function"?movCasillasEnArea(posObjetivo,1):[])];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posObjetivo, 1);
                    for (let c of casillas) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                    }
                }

                window.vfxFamilias?.start('gyarados-area',atacante,objetivoSaltar,enemigosEnArea,{area:areaVisual});
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const impacto = window.vfxFamilias?.start('gyarados-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.BLUE,
                                icono: 'mov:Chapuzón del Dragón',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        if (enemigo.hp > 0 && !enemigo.muerto) {
                            if (!enemigo.inmuneImpedimentos && typeof movKnockup === 'function') {
                                movKnockup(enemigo, 1.0);
                                const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:1.0*1000});
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Chapuzón del Dragón', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                            }
                            // "los oponentes son dispersados a posiciones aleatorias":
                            // casilla libre aleatoria en SU lado del tablero
                            if (typeof movSetPosicionGlobal === 'function' && !enemigo.inmuneImpedimentos) {
                                const esEnemigoJugador = (enemigo.equipo === 'player');
                                const colMinG = esEnemigoJugador ? 0 : 4;
                                const colMaxG = esEnemigoJugador ? 4 : colsMaxG;
                                const libresG = [];
                                for (let f = 0; f < filasMaxG; f++) {
                                    for (let c = colMinG; c < colMaxG; c++) {
                                        if (!casillaOcupadaG(f, c, enemigo)) libresG.push({ fila: f, col: c });
                                    }
                                }
                                if (libresG.length > 0) {
                                    const posRand = libresG[Math.floor(Math.random() * libresG.length)];
                                    const anchorE=window.vfxFamilias?.capturarPosicion(enemigo);
                                    movSetPosicionGlobal(enemigo, posRand.fila, posRand.col);
                                    if(typeof renderizarCombate==='function')renderizarCombate();
                                    if(anchorE)window.vfxFamilias?.start('gyarados-dispersion',atacante,enemigo,[],{anchor:anchorE});
                                }
                            }
                        }
                    }, idx * 100);
                });

                if (typeof renderizarCombate === 'function') renderizarCombate();
            }, 400);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== HOOPA - PORTAL DESATADO =====
    // ============================================================
    "portal-desatado": {
        nombre: "Portal Desatado",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌀 ${atacante.pokemon.nombre} desata PORTAL DESATADO!`);

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            if (aliadosVivos.length === 0) return false;

            const nivel = atacante.nivel || 1;
            const curacionPct = nivel === 3 ? 1.00 : 0.15;
            const energia = nivel === 3 ? 100 : 15;
            const buffPct = nivel === 3 ? 2.50 : 0.25;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Portal Desatado', 0.5);
            }

            const inicio=window.vfxFamilias?.start('hoopa-portal',atacante,atacante);
            if (!inicio && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Portal Desatado',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            aliadosVivos.forEach((aliado, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;

                    const tipoEfecto = Math.floor(Math.random() * 3);
                    const visual=window.vfxFamilias?.start('hoopa-portal',atacante,aliado,[],{origen:aliado,phase:tipoEfecto});
                    const hpAntes=aliado.hp,energiaAntes=aliado.energy||0;

                    if (tipoEfecto === 0) {
                        const curacion = Math.floor((aliado.maxHp || 0) * curacionPct);
                        if (typeof movCurar === 'function') movCurar(aliado, curacion);
                        else aliado.hp = Math.min(aliado.maxHp, aliado.hp + curacion);
                        if(aliado.hp>hpAntes)window.vfxFamilias?.start('seis-curacion',atacante,aliado,[],{origen:aliado});
                        log(`   💚 ${aliado.pokemon.nombre}: +${curacion} HP`);
                    } else if (tipoEfecto === 1) {
                        const gaugePortal = aliado.energyGauge || 50;
                        aliado.energy = Math.min(gaugePortal, (aliado.energy || 0) + energia);
                        try {
                            const posPortal = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(aliado) : null;
                            if (posPortal && posPortal.elemento && typeof actualizarBarraEnergia === 'function') {
                                actualizarBarraEnergia(posPortal.elemento, aliado.energy, gaugePortal);
                            }
                        } catch (e) { }
                        if(aliado.energy>energiaAntes)window.vfxFamilias?.start('seis-energia',atacante,aliado,[],{origen:aliado});
                        log(`   ⚡ ${aliado.pokemon.nombre}: +${energia} energía`);
                    } else {
                        aliado.bonusAttack = (aliado.bonusAttack || 1) * (1 + buffPct);
                        aliado.bonusSpAttack = (aliado.bonusSpAttack || 1) * (1 + buffPct);
                        aliado.actualizarStats();
                        window.vfxFamilias?.start('hoopa-potenciado',atacante,aliado,[],{origen:aliado});
                        window.EstadosNombreCombate?.registrar(aliado,'potenciado',4000);
                        log(`   ⬆️ ${aliado.pokemon.nombre}: +${Math.round(buffPct * 100)}% Atk/AtkEsp`);
                        (window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (aliado.hp <= 0 || aliado.muerto) return;
                            aliado.bonusAttack = (aliado.bonusAttack || 1) / (1 + buffPct);
                            aliado.bonusSpAttack = (aliado.bonusSpAttack || 1) / (1 + buffPct);
                            aliado.actualizarStats();
                        }, 4000);
                    }

                    if (!visual && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Portal Desatado',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 800
                        });
                    }
                }, idx * 100);
            });

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== SNORLAX - REMOLÓN SIN PARANGÓN =====
    // ============================================================
    "remolon-sin-parangon": {
        nombre: "Remolón sin Parangón",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`💤 ${atacante.pokemon.nombre} usa REMOLÓN SIN PARANGÓN!`);

            const nivel = atacante.nivel || 1;

            const hpExtra = Math.floor((atacante.maxHp || 0) * 0.10);
            atacante.maxHp += hpExtra;
            atacante.hp += hpExtra;
            log(`   💪 +${hpExtra} HP máximos (total: ${atacante.maxHp})`);

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Remolón sin Parangón', 0.5);
            }

            const regenVfx=window.vfxFamilias?.start('snorlax-regenera',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'regenerando-clefable',5000);
            if (!regenVfx && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Remolón sin Parangón',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const posAtk = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;

            if (posAtk && enemigosVivos.length > 0) {
                const dañoPct = nivel === 3 ? 25.00 : 5.00;
                const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * dañoPct));

                const enemigosEnArea = [];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posAtk, 2);
                    for (let c of casillas) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                    }
                }

                window.vfxFamilias?.start('snorlax-golpe',atacante,null,[],{area:typeof movCasillasEnArea==='function'?movCasillasEnArea(posAtk,2):[]});
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const impacto = window.vfxFamilias?.start('snorlax-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.PURPLE,
                                icono: 'mov:Remolón sin Parangón',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                            if (typeof movKnockup === 'function') {
                                movKnockup(enemigo, 1.0);
                                const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:1.0*1000});
                                (window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PURPLE, icono: 'mov:Remolón sin Parangón', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                            }
                        }
                    }, idx * 100);
                });
            }

            const regenPct = nivel === 3 ? 0.30 : 0.05;
            let ticksRestantes = 10;
            const regenInterval = (window.CreativeMovLab?.interval || setInterval)(() => {
                if (atacante.hp <= 0 || atacante.muerto || ticksRestantes <= 0) {
                    clearInterval(regenInterval);
                    return;
                }
                const curacion = Math.floor((atacante.maxHp || 0) * regenPct);
                const hpAntes=atacante.hp;
                if (typeof movCurar === 'function') movCurar(atacante, curacion);
                else atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                if(atacante.hp>hpAntes)window.vfxFamilias?.start('seis-curacion',atacante,atacante);
                ticksRestantes--;
            }, 500);

            if (nivel === 3) {
                // 3★: "también realiza 2 rodadas consecutivas mientras duerme,
                // infligiendo gran daño en área y lanzando por los aires"
                const dañoRodada = Math.max(1, Math.floor((atacante.ataque || 0) * 8.00));
                for (let r = 0; r < 2; r++) {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (atacante.hp <= 0 || atacante.muerto) return;
                        log(`   🌀 ¡Rodada ${r + 1}/2!`);
                        const posAtk2 = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
                        if (!posAtk2) return;
                        const enemigosActuales = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                        const enemigosEnArea = [];
                        if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                            const casillas = movCasillasEnArea(posAtk2, 2);
                            for (let c of casillas) {
                                const u = movUnidadEnPosicion(c, enemigosActuales);
                                if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                            }
                        }
                        window.vfxFamilias?.start('snorlax-rodada',atacante,null,[],{area:typeof movCasillasEnArea==='function'?movCasillasEnArea(posAtk2,2):[]});
                        enemigosEnArea.forEach((enemigo, idx) => {
                            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                                if (enemigo.hp <= 0 || enemigo.muerto) return;
                                const impacto = window.vfxFamilias?.start('snorlax-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                                    movMostrarEfectoVisual(enemigo, {
                                        color: MOV_COLOR.PURPLE,
                                        icono: 'mov:Remolón sin Parangón',
                                        intensidad: 'strong',
                                        sizeIcono: 'large',
                                        duracionMs: 900
                                    });
                                }
                                if (typeof movAplicarDaño === 'function') {
                                    movAplicarDaño(atacante, enemigo, dañoRodada, false);
                                }
                                if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos && typeof movKnockup === 'function') {
                                    movKnockup(enemigo, 1.0);
                                    const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:1.0*1000});
                                    (window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PURPLE, icono: 'mov:Remolón sin Parangón', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                                }
                            }, idx * 100);
                        });
                    }, 600 + r * 700);
                }
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== SYLVEON - DONAIRE FEÉRICO =====
    // ============================================================
    "donaire-feerico": {
        nombre: "Donaire Feérico",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌸 ${atacante.pokemon.nombre} usa DONAIRE FEÉRICO!`);

            const nivel = atacante.nivel || 1;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Donaire Feérico', 0.5);
            }

            const salto=window.vfxFamilias?.start('sylveon-salto',atacante,null);
            if (!salto && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PINK,
                    icono: 'mov:Donaire Feérico',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                const radio = (nivel === 3) ? 4 : 2;

                if (enemigosVivos.length === 0) return;

                const objetivoSaltar = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];
                if (!objetivoSaltar) return;

                const posObjetivo = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoSaltar) : null;
                if (!posObjetivo) return;

                const enemigosEnArea = [objetivoSaltar];
                if (typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const casillas = movCasillasEnArea(posObjetivo, radio);
                    for (let c of casillas) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                    }
                }

                const dañoPct = nivel === 3 ? 16.50 : 1.65;
                const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * dañoPct));

                window.vfxFamilias?.start('sylveon-area',atacante,objetivoSaltar,enemigosEnArea,{area:[posObjetivo,...(typeof movCasillasEnArea==='function'?movCasillasEnArea(posObjetivo,radio):[])]});
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const impacto = window.vfxFamilias?.start('sylveon-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.PINK,
                                icono: 'mov:Donaire Feérico',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 900
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        // 3★: "el movimiento se puede usar inmediatamente después
                        // de eliminar a un oponente"
                        if (nivel === 3 && (enemigo.hp <= 0 || enemigo.muerto) && atacante.hp > 0 && !atacante.muerto) {
                            const ultiDataSyl = window.ULTIS_POKEMON && window.ULTIS_POKEMON[atacante.pokemon.nombre];
                            const cargaSyl = (ultiDataSyl && ultiDataSyl.carga) ? ultiDataSyl.carga : 8;
                            atacante.ultiCarga = cargaSyl;
                            atacante.ultiLista = true;
                            atacante._ultiAvisada = true;
                            log(`   ⚡ ¡Definitiva recargada al eliminar a un oponente!`);
                        }
                    }, idx * 100);
                });

                const curacionPct = nivel === 3 ? 1.00 : 0.25;
                const curacion = Math.floor((atacante.maxHp || 0) * curacionPct);
                const hpAntes=atacante.hp;
                if (typeof movCurar === 'function') movCurar(atacante, curacion);
                else atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                if(atacante.hp>hpAntes)window.vfxFamilias?.start("seis-curacion",atacante,atacante);
                log(`   💚 +${curacion} HP`);

                // "Sylveon refresca su barra de movimiento": la deja llena
                const gaugeSylveon = atacante.energyGauge || 50;
                const energiaAntes=atacante.energy||0;
                atacante.energy = gaugeSylveon;
                if(atacante.energy>energiaAntes)window.vfxFamilias?.start('seis-energia',atacante,atacante);
                try {
                    const posSylv = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(atacante) : null;
                    if (posSylv && posSylv.elemento && typeof actualizarBarraEnergia === 'function') {
                        actualizarBarraEnergia(posSylv.elemento, atacante.energy, gaugeSylveon);
                    }
                } catch (e) { }
                log(`   ⚡ Barra de movimiento refrescada`);
            }, 400);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== TYRANITAR - CÓLERA TITÁNICA =====
    // ============================================================
    "colera-titanica": {
        nombre: "Cólera Titánica",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            if (atacante._tyranitarBerserkActivo) {
                log(`   ⚠️ ${atacante.pokemon.nombre}: Berserk ya activo, ignorando`);
                atacante.ultiCarga = 0;
                atacante.ultiLista = false;
                return false;
            }

            log(`🪨 ${atacante.pokemon.nombre} desata CÓLERA TITÁNICA!`);

            const nivel = atacante.nivel || 1;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Cólera Titánica', 0.5);
            }

            const velOriginal = atacante.bonusAttackSpeed || 1;
            const areaOriginal = atacante.areaDamage;
            const critOriginal = atacante.critGuaranteed;
            const inmuneOriginal = atacante.inmuneImpedimentos;

            const velocidadPct = nivel === 3 ? 2.50 : 0.80;
            atacante.bonusAttackSpeed = velOriginal * (1 + velocidadPct);
            atacante.areaDamage = true;
            atacante.critGuaranteed = true;
            atacante.inmuneImpedimentos = true;
            // "sus ataques básicos se reducen a 1 casilla de alcance";
            // a 3★ "el alcance aumenta" (2 casillas)
            const rangoOriginalBerserk = atacante._rangoAtaqueForzado || 0;
            const hastaOriginalBerserk = atacante._rangoAtaqueForzadoHasta || 0;
            atacante._rangoAtaqueForzado = (nivel === 3) ? 2 : 1;
            atacante._rangoAtaqueForzadoHasta = performance.now() + 6000;
            atacante.actualizarStats();

            atacante._tyranitarBerserkActivo = true;
            const aura=window.vfxFamilias?.start('tyranitar-colera',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'enfurecido',6000);
            if (!aura && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.GRAY,
                    icono: 'mov:Cólera Titánica',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }



            log(`   🔥 ¡Estado BERSERK!`);
            log(`   ⚡ +${Math.round(velocidadPct * 100)}% Vel. Ataque`);
            log(`   🎯 Ataques básicos en área + crítico garantizado`);
            log(`   🛡️ Inmune a inmovilización`);

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!aura && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.RED,
                        icono: 'mov:Cólera Titánica',
                        intensidad: 'soft',
                        sizeIcono: 'small',
                        duracionMs: 6000,
                        persistente: true,
                        pulso: true,
                        claseExtra: 'icon-rage'
                    });
                }
            }, 400);

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante) return;

                atacante._tyranitarBerserkActivo = false;

                if (atacante.hp <= 0 || atacante.muerto) return;

                atacante.bonusAttackSpeed = velOriginal;
                atacante.areaDamage = areaOriginal;
                atacante.critGuaranteed = critOriginal;
                atacante.inmuneImpedimentos = inmuneOriginal;
                atacante._rangoAtaqueForzado = rangoOriginalBerserk;
                atacante._rangoAtaqueForzadoHasta = hastaOriginalBerserk;
                atacante.actualizarStats();
                log(`   💤 Berserk terminado`);
            }, 6000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== HO-OH - VIENTO AFÍN =====
    // ============================================================
    "viento-afin": {
        nombre: "Viento Afín",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌬️ ${atacante.pokemon.nombre} desata VIENTO AFÍN!`);

            const nivel = atacante.nivel || 1;
            const buffAliado = nivel === 3 ? 1.00 : 0.30;
            const debuffEnemigo = nivel === 3 ? 0.80 : 0.30;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Viento Afín', 0.5);
            }

            if (!(window.vfxFamilias?.start('hooh-viento', atacante, null, [], {dir:atacante.equipo==='player'?1:-1})) && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Viento Afín',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const enemigosVivos = (contexto.enemigos || []).filter(e => e && e.hp > 0 && !e.muerto);

            aliadosVivos.forEach((aliado, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;
                    aliado.bonusAttackSpeed = (aliado.bonusAttackSpeed || 1) * (1 + buffAliado);
                    aliado.actualizarStats();
                    const fx = window.vfxFamilias?.start('hooh-afin', atacante, aliado, [], {origen:aliado,phase:0});
                    window.EstadosNombreCombate?.registrar(aliado,'acelerado',Infinity);
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.CYAN,
                            icono: 'mov:Viento Afín',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 800
                        });
                    }
                }, idx * 80);
            });

            enemigosVivos.forEach((enemigo, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    enemigo.bonusAttackSpeed = (enemigo.bonusAttackSpeed || 1) * (1 - debuffEnemigo);
                    enemigo.actualizarStats();
                    const fx = window.vfxFamilias?.start('hooh-afin', atacante, enemigo, [], {origen:enemigo,phase:1});
                    window.EstadosNombreCombate?.registrar(enemigo,'viento-lento',Infinity);
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.GRAY,
                            icono: 'mov:Viento Afín',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 800
                        });
                    }
                }, idx * 80);
            });

            log(`   🌬️ +${Math.round(buffAliado * 100)}% Vel. Ataque a ${aliadosVivos.length} aliados`);
            log(`   🐌 -${Math.round(debuffEnemigo * 100)}% Vel. Ataque a ${enemigosVivos.length} enemigos`);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== MEWTWO - ESPACIO RARO =====
    // ============================================================
    "espacio-raro": {
        nombre: "Espacio Raro",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌌 ${atacante.pokemon.nombre} desata ESPACIO RARO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Espacio Raro', 0.5);
            }

            // Un solo mosaico para todo el campo, al lanzar la definitiva.
            const fx = window.vfxFamilias?.start('mew-espacio', atacante);
            if (!fx && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.PURPLE,
                    icono: 'mov:Espacio Raro',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }

            enemigosVivos.forEach((enemigo, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    enemigo.energyGauge = (enemigo.energyGauge || 70) + 50;
                    const duracion = Math.max(1,5000-idx*80);
                    window.EstadosNombreCombate?.registrar(enemigo,'energia-maxima',duracion);
                    try {
                        const posER = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(enemigo) : null;
                        if (posER && posER.elemento && typeof actualizarBarraEnergia === 'function') {
                            actualizarBarraEnergia(posER.elemento, enemigo.energy || 0, enemigo.energyGauge);
                        }
                    } catch (e) { }
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Espacio Raro',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 800
                        });
                    }
                }, idx * 80);
            });

            log(`   🌌 +50 energía máx a ${enemigosVivos.length} enemigos durante 5s`);

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                enemigosVivos.forEach(enemigo => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    enemigo.energyGauge = Math.max(1, (enemigo.energyGauge || 70) - 50);
                    try {
                        const posER = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(enemigo) : null;
                        if (posER && posER.elemento && typeof actualizarBarraEnergia === 'function') {
                            actualizarBarraEnergia(posER.elemento, enemigo.energy || 0, enemigo.energyGauge);
                        }
                    } catch (e) { }
                });
                log(`   💤 Espacio Raro terminado`);
            }, 5000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== MIRAIDON - MOTOR HADRÓNICO =====
    // ============================================================
    "motor-hadronico": {
        nombre: "Motor Hadrónico",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚡ ${atacante.pokemon.nombre} desata MOTOR HADRÓNICO!`);

            const nivel = atacante.nivel || 1;
            const buffPct = nivel === 3 ? 1.50 : 0.15;

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Motor Hadrónico', 0.5);
            }

            if (!(window.vfxFamilias) && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.YELLOW,
                    icono: 'mov:Motor Hadrónico',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const enemigosVivos = (contexto.enemigos || []).filter(e => e && e.hp > 0 && !e.muerto);

            aliadosVivos.forEach((aliado, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliado.hp <= 0 || aliado.muerto) return;
                    aliado.bonusMoveDamage = (aliado.bonusMoveDamage || 1) * (1 + buffPct);
                    aliado.actualizarStats();
                    const duracion = Math.max(1,5000-idx*80);
                    const fx = window.vfxFamilias?.start('mira-motor', atacante, aliado, [], {origen:aliado,duration:duracion});
                    window.EstadosNombreCombate?.registrar(aliado,'potenciado',duracion);
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliado, {
                            color: MOV_COLOR.YELLOW,
                            icono: 'mov:Motor Hadrónico',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 800
                        });
                    }
                }, idx * 80);
            });

            enemigosVivos.forEach((enemigo, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto || enemigo.inmuneImpedimentos) return;
                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(enemigo, 1.00, 1, '(Aturdido por Motor Hadrónico)');
                    }
                    if (typeof movAnimarEnAire === 'function') movAnimarEnAire(enemigo, 1);
                    const fx = window.vfxFamilias?.start('mira-aturdido', atacante, enemigo, [], {origen:enemigo});
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.YELLOW,
                            icono: 'mov:Motor Hadrónico',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 700
                        });
                    }
                }, idx * 80);
            });

            log(`   ⚡ +${Math.round(buffPct * 100)}% daño movimiento a aliados`);
            log(`   🌩️ Enemigos aturdidos periódicamente`);

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                aliadosVivos.forEach(aliado => {
                    // Revertir siempre (aunque la unidad haya muerto) para no dejar
                    // el bonus pegado si luego revive.
                    aliado.bonusMoveDamage = (aliado.bonusMoveDamage || 1) / (1 + buffPct);
                    aliado.actualizarStats();
                });
            }, 5000);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== ZACIAN - TAJO SUPREMO =====
    // ============================================================
    // 🆕 v3: Zacian es una invocación especial. No equipa Disco
    //        Definitivo; usa `behemothBlade` (Hada nivel 6) como
    //        "disco virtual" para desbloquear esta ulti.
    //
    //        - Movimientos 1 y 2: Garra Metál (repetido)
    //        - Ulti: Tajo Supremo (esta entrada)
    //
    //        Tajo Supremo golpea a TODOS los enemigos vivos del
    //        tablero con 550% del Ataque. Daño extra +50%
    //        contra enemigos con escudo.
    // ============================================================
    "tajo-supremo-zacian": {
        nombre: "Tajo Supremo",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚔️ ${atacante.pokemon.nombre} desata TAJO SUPREMO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);

            if (enemigosVivos.length === 0) {
                log(`   ⚠️ No hay enemigos vivos`);
                return false;
            }

            log(`   🎯 ¡Golpeando a TODOS los ${enemigosVivos.length} enemigos!`);

            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 5.50));

            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Tajo Supremo', 0.5);
            }

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!window.vfxFamilias && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.WHITE,
                        icono: 'mov:Tajo Supremo',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 1200
                    });
                }
            }, 100);

            enemigosVivos.forEach((enemigo, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;

                    const fx = window.vfxFamilias?.start('zac-tajo', atacante, enemigo, [], {});
                    if (!fx && typeof movMostrarLineaProyectil === 'function') {
                        movMostrarLineaProyectil(atacante, enemigo, 'rgba(255, 255, 255, 0.95)', 400);
                    }
                    if (!fx && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.WHITE,
                            icono: 'mov:Tajo Supremo',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }

                    // Daño extra contra escudos
                    if (enemigo.escudoActual > 0) {
                        window.vfxFamilias?.start('zac-escudo', atacante, enemigo, [], {});
                        const dañoExtra = Math.floor(dañoFinal * 0.5);
                        movAplicarDaño(atacante, enemigo, dañoExtra, false);
                        log(`   🛡️ ¡Daño extra contra escudo de ${enemigo.pokemon.nombre}! (+${dañoExtra})`);
                    }
                }, idx * 100);
            });

            return true;
        }
    },

    // ============================================================
    // ===== FLAREON - IGNICIÓN GRANATE (Pokémon Unite) =====
    // ============================================================
    // Salta sobre el oponente actual, daña y ralentiza en área de 1
    // casilla; después libera 2 oleadas de calor en la misma área.
    // ============================================================
    "ignicion-granate": {
        nombre: "Ignición Granate",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🔥 ${atacante.pokemon.nombre} desata IGNICIÓN GRANATE!`);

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

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Llamarada', 0.5);

            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.ORANGE,
                    icono: 'mov:Giro Fuego',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const posObjetivo = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : null;

            // 🏃 Salta hacia una casilla libre adyacente al objetivo
            const filasMaxIG = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxIG = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posOrigIG = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            if (posOrigIG && posObjetivo) {
                const yaAdyacenteIG = Math.max(Math.abs(posOrigIG.fila - posObjetivo.fila), Math.abs(posOrigIG.col - posObjetivo.col)) <= 1;
                if (!yaAdyacenteIG) {
                    const ocupadaIG = (f, c) => {
                        const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === f && pu.col === c) return true;
                        }
                        return false;
                    };
                    const candidatasIG = [];
                    for (let df = -1; df <= 1; df++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (df === 0 && dc === 0) continue;
                            const f = posObjetivo.fila + df;
                            const c = posObjetivo.col + dc;
                            if (f < 0 || f >= filasMaxIG || c < 0 || c >= colsMaxIG) continue;
                            if (f === posOrigIG.fila && c === posOrigIG.col) continue;
                            if (!ocupadaIG(f, c)) candidatasIG.push({ fila: f, col: c });
                        }
                    }
                    candidatasIG.sort((a, b) => (Math.abs(a.fila - posOrigIG.fila) + Math.abs(a.col - posOrigIG.col)) - (Math.abs(b.fila - posOrigIG.fila) + Math.abs(b.col - posOrigIG.col)));
                    if (candidatasIG.length > 0) {
                        movSetPosicionGlobal(atacante, candidatasIG[0].fila, candidatasIG[0].col, objetivoFinal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }
                }
            }

            const enemigosEnArea = [objetivoFinal];
            if (posObjetivo && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                for (let c of movCasillasEnArea(posObjetivo, 1)) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            // ⚖️ Balance: 180% de Ataque (el 540% de 3★ lo aplica el factor
            // de estrellas). Antes 300% → 900% a 3★; con las 2 oleadas el
            // total era 1620% en área y, con Eevee (+45% daño de movimiento),
            // borraba equipos de 2★ de un solo golpe.
            const dañoImpacto = Math.max(1, Math.floor((atacante.ataque || 0) * 1.80));
            // Oleadas de calor: 60% de Ataque cada una (180% a 3★)
            // → total de la definitiva a 3★: 540% + 2×180% = 900%.
            const dañoOleada = Math.max(1, Math.floor((atacante.ataque || 0) * 0.60));
            const numOleadas = 2;

            // 💥 Impacto inicial + ralentización fuerte
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Giro Fuego',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 900
                        });
                    }
                    if (typeof movAplicarDaño === 'function') {
                        movAplicarDaño(atacante, enemigo, dañoImpacto, false);
                    }
                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos && typeof movAplicarSlow === 'function') {
                        movAplicarSlow(enemigo, 0.60, 2, '(Ralentizado por Ignición Granate)');
                    }
                }, idx * 90);
            });

            // 🌊 Oleadas de calor consecutivas en el área
            for (let ola = 0; ola < numOleadas; ola++) {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Giro Fuego',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 600
                        });
                    }
                    // Rivales que siguen dentro del área en esta oleada
                    // (incluida la casilla central: movCasillasEnArea no la devuelve)
                    const enemigosOleada = [];
                    if (posObjetivo && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                        const vivosAhora = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                        const casillasOleada = [{ fila: posObjetivo.fila, col: posObjetivo.col }, ...movCasillasEnArea(posObjetivo, 1)];
                        for (let c of casillasOleada) {
                            const u = movUnidadEnPosicion(c, vivosAhora);
                            if (u && !enemigosOleada.includes(u)) enemigosOleada.push(u);
                        }
                    } else {
                        for (const e of enemigosEnArea) {
                            if (e && e.hp > 0 && !e.muerto) enemigosOleada.push(e);
                        }
                    }
                    enemigosOleada.forEach((enemigo) => {
                        if (typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.ORANGE,
                                icono: 'mov:Giro Fuego',
                                intensidad: 'soft',
                                sizeIcono: 'small',
                                duracionMs: 500
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoOleada, false);
                        }
                    });
                }, 550 + ola * 500);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== VAPOREON - CHAPUZÓN AGUAMARINA (Pokémon Unite) =====
    // ============================================================
    // Salta y se zambulle, creando una corriente que atrae a los
    // rivales cercanos. Después emerge de un salto, infligiendo
    // 200% Atq. Esp. (600% a 3★) en área y lanzándolos por los
    // aires durante 1 s. Obtiene un escudo del 40% de sus HP
    // máximos durante 6 s.
    // ============================================================
    "chapuzon-aguamarina": {
        nombre: "Chapuzón Aguamarina",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`🌊 ${atacante.pokemon.nombre} desata CHAPUZÓN AGUAMARINA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const origen = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            if (!origen) return false;

            const RADIO_CA = 2;

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Salpicar', 0.5);

            // 🏊 Salta y se zambulle
            if (typeof movAnimarEnAire === 'function') movAnimarEnAire(atacante, 0.6);
            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Hidropulso',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 800
                });
            }

            // Marcar el agua alrededor
            if (typeof movMarcarCasillaConTipo === 'function') {
                movMarcarCasillaConTipo(origen.fila, origen.col, 'Agua', 700);
                if (typeof movCasillasEnArea === 'function') {
                    for (const c of movCasillasEnArea(origen, 1)) movMarcarCasillaConTipo(c.fila, c.col, 'Agua', 700);
                }
            }

            // 🛡️ Escudo: 40% de los HP máximos durante 6 s
            const escudo = Math.floor((atacante.maxHp || 0) * 0.40);
            if (escudo > 0) {
                atacante.escudoActual = (atacante.escudoActual || 0) + escudo;
                if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const eliminado = Math.min(atacante.escudoActual || 0, escudo);
                    atacante.escudoActual = Math.max(0, (atacante.escudoActual || 0) - eliminado);
                    if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
                }, 6000);
            }

            // 🌪️ Corriente que atrae a los rivales a 2 casillas (1 paso hacia Vaporeon)
            const filasMaxCA = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxCA = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            if (typeof movSetPosicionGlobal === 'function') {
                const todosVivos = [...(contexto.enemigos || []), ...(contexto.aliados || [])].filter(u => u && u.hp > 0 && !u.muerto);
                for (const enemigo of enemigosVivos) {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto || enemigo.inmuneImpedimentos) continue;
                    const pe = movObtenerPosicionGlobal(enemigo);
                    if (!pe) continue;
                    const dist = Math.max(Math.abs(pe.fila - origen.fila), Math.abs(pe.col - origen.col));
                    if (dist !== 2) continue;
                    const dr = Math.sign(origen.fila - pe.fila);
                    const dc = Math.sign(origen.col - pe.col);
                    // Candidatos: diagonal primero, luego un eje y luego el otro
                    const pasos = [];
                    if (dr !== 0 && dc !== 0) pasos.push({ f: pe.fila + dr, c: pe.col + dc });
                    if (dr !== 0) pasos.push({ f: pe.fila + dr, c: pe.col });
                    if (dc !== 0) pasos.push({ f: pe.fila, c: pe.col + dc });
                    let destino = null;
                    for (const paso of pasos) {
                        if (paso.f < 0 || paso.f >= filasMaxCA || paso.c < 0 || paso.c >= colsMaxCA) continue;
                        const nuevaDist = Math.max(Math.abs(paso.f - origen.fila), Math.abs(paso.c - origen.col));
                        if (nuevaDist >= dist) continue;
                        const ocupada = todosVivos.some(u2 => {
                            if (!u2 || u2 === enemigo) return false;
                            const pu2 = movObtenerPosicionGlobal(u2);
                            return pu2 && pu2.fila === paso.f && pu2.col === paso.c;
                        });
                        if (!ocupada) { destino = paso; break; }
                    }
                    if (!destino) continue;
                    movSetPosicionGlobal(enemigo, destino.f, destino.c);
                    enemigo._knockbackUntil = performance.now() + 1500;
                    if (typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(enemigo);
                }
                if (typeof renderizarCombate === 'function') renderizarCombate();
            }

            // 💥 Emerge de un salto: daño en área y lanzamiento por los aires
            // 200% Atq. Esp. (el 600% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.00));

            (window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidrobomba', 0.5);
                if (typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.CYAN,
                        icono: 'mov:Chapuzón Aguamarina',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }

                const posActual = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : origen;
                if (!posActual) return;

                if (typeof movMarcarCasillaConTipo === 'function') {
                    movMarcarCasillaConTipo(posActual.fila, posActual.col, 'Agua', 900);
                    if (typeof movCasillasEnArea === 'function') {
                        for (const c of movCasillasEnArea(posActual, 1)) movMarcarCasillaConTipo(c.fila, c.col, 'Agua', 900);
                    }
                }

                const vivosAhora = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                const enemigosEnArea = [];
                for (const enemigo of vivosAhora) {
                    if (!enemigo) continue;
                    const pe = movObtenerPosicionGlobal(enemigo);
                    if (!pe) continue;
                    const dist = Math.max(Math.abs(pe.fila - posActual.fila), Math.abs(pe.col - posActual.col));
                    if (dist <= RADIO_CA && !enemigosEnArea.includes(enemigo)) enemigosEnArea.push(enemigo);
                }

                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                        if (typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.CYAN,
                                icono: 'mov:Chapuzón Aguamarina',
                                intensidad: 'strong',
                                sizeIcono: 'large',
                                duracionMs: 800
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }
                        if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                            if (typeof movKnockup === 'function') {
                                movKnockup(enemigo, 1.0);
                            } else {
                                if (typeof movAplicarSlow === 'function') movAplicarSlow(enemigo, 1.00, 1.0, '(Lanzado por los aires)');
                                if (typeof movAnimarEnAire === 'function') movAnimarEnAire(enemigo, 1.0);
                            }
                        }
                    }, idx * 70);
                });
            }, 700);

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

    // ============================================================
    // ===== JOLTEON - PLASMA QUINTUPULSO (Pokémon Unite) =====
    // ============================================================
    // Se envuelve en electricidad y realiza 5 descargas sobre el
    // oponente actual y los rivales en un área de 1 casilla a su
    // alrededor. Las 4 primeras infligen 60% Atq. Esp. cada una;
    // la 5ª inflige 200% Atq. Esp. e inmoviliza durante 1.5 s.
    // ============================================================
    "plasma-quintupulso": {
        nombre: "Plasma Quintupulso",

        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };

            log(`⚡ ${atacante.pokemon.nombre} desata PLASMA QUINTUPULSO!`);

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

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Rayo', 0.5);

            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.YELLOW,
                    icono: 'mov:Rayo',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const posObjetivo = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : null;

            // 🏃 Primer avance: se lanza a una casilla libre adyacente al objetivo
            const filasMaxPQ = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxPQ = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posOrigPQ = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            let seMovioPQ = false;
            if (posOrigPQ && posObjetivo) {
                const yaAdyacentePQ = Math.max(Math.abs(posOrigPQ.fila - posObjetivo.fila), Math.abs(posOrigPQ.col - posObjetivo.col)) <= 1;
                if (!yaAdyacentePQ) {
                    const ocupadaPQ = (f, c) => {
                        const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === f && pu.col === c) return true;
                        }
                        return false;
                    };
                    const candidatasPQ = [];
                    for (let df = -1; df <= 1; df++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (df === 0 && dc === 0) continue;
                            const f = posObjetivo.fila + df;
                            const c = posObjetivo.col + dc;
                            if (f < 0 || f >= filasMaxPQ || c < 0 || c >= colsMaxPQ) continue;
                            if (f === posOrigPQ.fila && c === posOrigPQ.col) continue;
                            if (!ocupadaPQ(f, c)) candidatasPQ.push({ fila: f, col: c });
                        }
                    }
                    candidatasPQ.sort((a, b) => (Math.abs(a.fila - posOrigPQ.fila) + Math.abs(a.col - posOrigPQ.col)) - (Math.abs(b.fila - posOrigPQ.fila) + Math.abs(b.col - posOrigPQ.col)));
                    if (candidatasPQ.length > 0) {
                        movSetPosicionGlobal(atacante, candidatasPQ[0].fila, candidatasPQ[0].col, objetivoFinal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        seMovioPQ = true;
                    }
                }
            }

            const posImpacto = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(objetivoFinal) : posObjetivo;

            // Casillas del área de 1 alrededor del objetivo (incluida la central)
            const casillasAreaPQ = [];
            if (posImpacto) {
                casillasAreaPQ.push({ fila: posImpacto.fila, col: posImpacto.col });
                if (typeof movCasillasEnArea === 'function') {
                    for (const c of movCasillasEnArea(posImpacto, 1)) casillasAreaPQ.push(c);
                }
            }

            const enemigosEnArea = [objetivoFinal];
            if (posImpacto && typeof movUnidadEnPosicion === 'function') {
                for (const c of casillasAreaPQ) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            // 4 descargas de 60% Atq. Esp. + 5ª descarga de 200% Atq. Esp.
            // (el factor de estrellas de la descripción convierte 60%→180% y 200%→600% a 3★)
            const dañoDescarga = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.60));
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.00));

            const lanzarDescarga = (numero, daño, esFinal) => {
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                if (posImpacto && typeof movMarcarCasillaConTipo === 'function') {
                    movMarcarCasillaConTipo(posImpacto.fila, posImpacto.col, 'Eléctrico', esFinal ? 900 : 450);
                }
                if (typeof movMostrarLineaProyectil === 'function') {
                    movMostrarLineaProyectil(atacante, objetivoFinal, 'rgba(250, 204, 21, 0.95)', esFinal ? 450 : 300);
                }
                if (typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, {
                        color: MOV_COLOR.YELLOW,
                        icono: 'mov:Rayo',
                        intensidad: 'strong',
                        sizeIcono: esFinal ? 'large' : 'small',
                        duracionMs: esFinal ? 800 : 400
                    });
                }

                // Rivales que siguen vivos dentro del área en esta descarga
                const enemigosAhora = [];
                if (posImpacto && typeof movUnidadEnPosicion === 'function' && casillasAreaPQ.length > 0) {
                    const vivosAhora = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                    for (const c of casillasAreaPQ) {
                        const u = movUnidadEnPosicion(c, vivosAhora);
                        if (u && !enemigosAhora.includes(u)) enemigosAhora.push(u);
                    }
                } else {
                    for (const e of enemigosEnArea) {
                        if (e && e.hp > 0 && !e.muerto) enemigosAhora.push(e);
                    }
                }

                enemigosAhora.forEach((enemigo, idx) => {
                    (window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                        if (typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, {
                                color: MOV_COLOR.YELLOW,
                                icono: 'mov:Rayo',
                                intensidad: esFinal ? 'strong' : 'soft',
                                sizeIcono: esFinal ? 'large' : 'small',
                                duracionMs: esFinal ? 800 : 400
                            });
                        }
                        if (typeof movAplicarDaño === 'function') {
                            movAplicarDaño(atacante, enemigo, daño, false);
                        }
                        if (esFinal && enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                            if (typeof movAplicarSlow === 'function') {
                                movAplicarSlow(enemigo, 1.00, 1.5, '(Inmovilizado por Plasma Quintupulso)');
                            }
                            if (typeof movAnimarEnAire === 'function') movAnimarEnAire(enemigo, 1.5);
                        }
                    }, idx * 70);
                });
            };

            // 1ª a 4ª descarga
            for (let i = 0; i < 4; i++) {
                (window.CreativeMovLab?.timeout || setTimeout)(() => lanzarDescarga(i + 1, dañoDescarga, false), i * 150);
            }
            // 5ª descarga: golpe final + inmovilización
            (window.CreativeMovLab?.timeout || setTimeout)(() => lanzarDescarga(5, dañoFinal, true), 4 * 150 + 100);

            // ↩️ Regresa a su casilla original al terminar
            if (seMovioPQ && posOrigPQ) {
                (window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const ocupadaVueltaPQ = [...(contexto.enemigos || []), ...(contexto.aliados || [])].some(u => {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                        const pu = movObtenerPosicionGlobal(u);
                        return pu && pu.fila === posOrigPQ.fila && pu.col === posOrigPQ.col;
                    });
                    if (!ocupadaVueltaPQ) {
                        movSetPosicionGlobal(atacante, posOrigPQ.fila, posOrigPQ.col, objetivoFinal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }
                }, 1000);
            }

            atacante.ultiCarga = 0;
            atacante.ultiLista = false;
            return true;
        }
    },

});
