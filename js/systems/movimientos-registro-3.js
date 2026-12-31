// ============================================================
// MOVIMIENTOS - REGISTRO PARTE 3
// ============================================================

Object.assign(MOVIMIENTOS_REGISTRO, {
    "azote-torrencial": {
        nombre: "Azote Torrencial",
        tipo: MOV_TIPO.LINEAL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Azote Torrencial",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Azote Torrencial', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Azote Torrencial', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa AZOTE TORRENCIAL!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.30));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Azote Torrencial', 0.4);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                const vfx = window.vfxFamilias?.start('kubfu-golpe',atacante,objetivoPrincipal);
                if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(59, 130, 246, 0.95)', 350);
                if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.BLUE, icono: 'mov:Azote Torrencial', intensidad: 'strong', sizeIcono: 'large', duracionMs: 500 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            }, 0);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                const vfx = window.vfxFamilias?.start('kubfu-golpe',atacante,objetivoPrincipal);
                if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(59, 130, 246, 0.95)', 350);
                if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.BLUE, icono: 'mov:Azote Torrencial', intensidad: 'strong', sizeIcono: 'large', duracionMs: 500 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            }, 200);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                // El 3er golpe es crítico garantizado (×1.5 como los críticos de ataque básico)
                const dañoCritico = Math.max(1, Math.floor(dañoFinal * 1.5));
                const vfx = window.vfxFamilias?.start('kubfu-remate',atacante,objetivoPrincipal);
                if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(34, 211, 238, 0.95)', 400);
                if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.CYAN, icono: 'mov:Azote Torrencial', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoCritico, true);
                if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto && !objetivoPrincipal.inmuneImpedimentos) {
                    const origenObj = movObtenerPosicionGlobal(objetivoPrincipal);
                    const origenAtk = movObtenerPosicionGlobal(atacante);
                    if (origenObj && origenAtk) {
                        const dFila = Math.sign(origenObj.fila - origenAtk.fila);
                        const dCol = Math.sign(origenObj.col - origenAtk.col);
                        let nuevaFila = origenObj.fila;
                        let nuevaCol = origenObj.col;
                        if (Math.abs(origenObj.fila - origenAtk.fila) >= Math.abs(origenObj.col - origenAtk.col)) nuevaFila = origenObj.fila + dFila;
                        else nuevaCol = origenObj.col + dCol;
                        if (nuevaFila >= 0 && nuevaFila < FILAS_ARENA && nuevaCol >= 0 && nuevaCol < COLUMNAS_GLOBALES) {
                            const ocupadaPorEnemigo = contexto.enemigos.some(e => { if (e === objetivoPrincipal || !e || e.hp <= 0 || e.muerto) return false; const pe = movObtenerPosicionGlobal(e); return pe && pe.fila === nuevaFila && pe.col === nuevaCol; });
                            const ocupadaPorAliado = (contexto.aliados || []).some(a => { if (!a || a.hp <= 0 || a.muerto) return false; const pa = movObtenerPosicionGlobal(a); return pa && pa.fila === nuevaFila && pa.col === nuevaCol; });
                            if (!ocupadaPorEnemigo && !ocupadaPorAliado) {
                                const anchor = window.vfxFamilias?.capturarPosicion(objetivoPrincipal);
                                    movSetPosicionGlobal(objetivoPrincipal, nuevaFila, nuevaCol);
                                objetivoPrincipal._knockbackUntil = performance.now() + 1500;
                                if (typeof renderizarCombate === 'function') renderizarCombate();
                                    const empuje = anchor && window.vfxFamilias?.start('agua-empuje',atacante,objetivoPrincipal,[],{anchor});
                                    if (!empuje && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(objetivoPrincipal);
                            }
                        }
                    }
                }
            }, 400);
            return true;
        }
    },

    "hidropulso": {
        nombre: "Hidropulso",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Hidropulso",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Hidropulso', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Hidropulso', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa HIDROPULSO!`);
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosCercanos = [];
            const casillasArea = movCasillasEnArea(origen, 1);
            for (let c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
            }
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));
            // Curación por ola: 360% del Atq. Esp. (1080% a 3★)
            const curacionFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * (((atacante.nivel || 1) >= 3) ? 10.80 : 3.60)));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidropulso', 0.4);
            const NUM_OLAS = 3;
            for (let i = 0; i < NUM_OLAS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const ola = window.vfxFamilias?.start('lapras-hidropulso',atacante,null,[],{area:casillasArea});
                    for (let enemigo of enemigosCercanos) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        if (!ola && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(59, 130, 246, 0.95)', 300);
                        const impacto = window.vfxFamilias?.start('agua-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Hidropulso', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                    for (let aliado of aliadosVivos) {
                        if (aliado.hp <= 0 || aliado.muerto) continue;
                        const hpAntes = aliado.hp;
                        if (typeof movCurar === 'function') movCurar(aliado, curacionFinal);
                        else { const curado = Math.min(curacionFinal, aliado.maxHp - aliado.hp); aliado.hp += curado; }
                        if(aliado.hp>hpAntes) window.vfxFamilias?.start("lapras-cura",atacante,aliado,[],{origen:aliado});
                    }
                    if (!ola && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.BLUE, icono: 'mov:Hidropulso', intensidad: 'soft', sizeIcono: 'small', duracionMs: 500 });
                }, i * 300);
            }
            return true;
        }
    },

    "pistola-agua": {
        nombre: "Pistola Agua",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_LEJANO,
        sonido: "Pistola Agua",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Pistola Agua', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Pistola Agua', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💧 ${atacante.pokemon.nombre} usa PISTOLA AGUA!`);
            
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            
            // 1. Buscar el enemigo MÁS LEJANO dentro del alcance
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            candidatos.sort((a, b) => movDistanciaChebyshev(atacante, b) - movDistanciaChebyshev(atacante, a));
            const objetivoPrincipal = candidatos[0];
            
            // 2. Detectar la dirección desde Sobble hacia el objetivo
            const posAtacante = movObtenerPosicionGlobal(atacante);
            const posObjetivo = movObtenerPosicionGlobal(objetivoPrincipal);
            if (!posAtacante || !posObjetivo) return false;
            
            const df = posObjetivo.fila - posAtacante.fila;
            const dc = posObjetivo.col - posAtacante.col;
            
            // 3. Determinar la dirección principal (horizontal o vertical)
            let dir = null;
            if (Math.abs(df) >= Math.abs(dc)) {
                // Prioridad vertical
                if (df < 0) dir = 'arriba';
                else if (df > 0) dir = 'abajo';
                else dir = dc < 0 ? 'izquierda' : 'derecha';
            } else {
                // Prioridad horizontal
                if (dc < 0) dir = 'izquierda';
                else dir = 'derecha';
            }
            
            log(`   📍 Origen: (${posAtacante.fila},${posAtacante.col}) | Objetivo: (${posObjetivo.fila},${posObjetivo.col}) | Dirección: ${dir}`);
            
            // 4. Recorrer casillas en esa dirección desde Sobble
            const casillasTrayectoria = movCasillasEnLinea(posAtacante, dir, 8);
            log(`   📏 Trayectoria: ${casillasTrayectoria.length} casillas`);
            
            // 5. Recoger enemigos en trayectoria
            const enemigosEnTrayectoria = [];
            for (let c of casillasTrayectoria) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnTrayectoria.includes(u)) {
                    log(`   🎯 ${u.pokemon.nombre} en (${c.fila},${c.col}) - GOLPEADO`);
                    enemigosEnTrayectoria.push(u);
                }
            }
            
            // Si no hay enemigos en trayectoria (raro), al menos golpear al objetivo principal
            if (enemigosEnTrayectoria.length === 0) {
                enemigosEnTrayectoria.push(objetivoPrincipal);
            }
            
            // 6. Calcular daño: repartido entre los enemigos golpeados
            const dañoTotalFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 5.30));
            const dañoPorEnemigo = Math.max(1, Math.floor(dañoTotalFinal / enemigosEnTrayectoria.length));
            
            log(`   💥 Daño total: ${dañoTotalFinal} | Daño por enemigo: ${dañoPorEnemigo}`);
            
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Pistola Agua', 0.4);
            
            // 7. Proyectil visual desde Sobble hasta el último enemigo golpeado
            const ultimoEnemigo = enemigosEnTrayectoria[enemigosEnTrayectoria.length - 1];
            const vfx = window.vfxFamilias?.start('sobble-pistola',atacante,ultimoEnemigo,enemigosEnTrayectoria);
            if (!vfx && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, ultimoEnemigo, 'rgba(59, 130, 246, 0.95)', 450);
            }
            
            // 8. Aplicar daño secuencialmente
            enemigosEnTrayectoria.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const impacto = window.vfxFamilias?.start('agua-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:Pistola Agua',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 700
                        });
                    }
                    movAplicarDaño(atacante, enemigo, dañoPorEnemigo, false);
                }, idx * 100);
            });
            
            return true;
        }
    },

    "danza-dragon": {
        nombre: "Danza Dragón",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Danza Dragón",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Danza Dragón', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Danza Dragón', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🐉 ${atacante.pokemon.nombre} usa DANZA DRAGÓN!`);
            const DURACION = 5;
            const nivel = atacante.nivel || 1;
            const pctVel = nivel >= 3 ? 2.00 : 0.40;      // +40% / +40% / +200% Vel. Ataque
            const pctMaxHp = nivel >= 3 ? 0.50 : 0.05;    // 5% / 5% / 50% de los HP máx. del rival

            // ↔️ Reposición lateral: una casilla arriba o abajo (preferentemente libre)
            if (typeof movObtenerPosicionGlobal === 'function' && typeof movSetPosicionGlobal === 'function') {
                const pos = movObtenerPosicionGlobal(atacante);
                if (pos) {
                    const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                    const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                    const esJugador = atacante.equipo === 'player';
                    const colInterior = pos.col + (esJugador ? -1 : 1);
                    const candidatas = [
                        { fila: pos.fila - 1, col: pos.col },
                        { fila: pos.fila + 1, col: pos.col },
                        { fila: pos.fila - 1, col: colInterior },
                        { fila: pos.fila + 1, col: colInterior }
                    ].filter(c => c.fila >= 0 && c.fila < filasMax && c.col >= 0 && c.col < colsMax);

                    const ocupadaDG = (c) => {
                        const todas = [...(contexto.aliados || []), ...(contexto.enemigos || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === c.fila && pu.col === c.col) return true;
                        }
                        return false;
                    };

                    const destinoDG = candidatas.find(c => !ocupadaDG(c));
                    if (destinoDG) {
                        const anchor = window.vfxFamilias?.capturarPosicion(atacante);
                        movSetPosicionGlobal(atacante, destinoDG.fila, destinoDG.col);
                        log(`   ↔️ Se reposiciona a un lado (${destinoDG.fila},${destinoDG.col})`);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        if(anchor)window.vfxFamilias?.start('dragon-lateral',atacante,null,[],{anchor});
                    }
                }
            }

            // Valores base limpios (por si se vuelve a usar mientras dura)
            if (atacante._danzaDragBaseVel === undefined) atacante._danzaDragBaseVel = atacante.bonusAttackSpeed || 1;
            if (atacante._danzaDragBaseDaño === undefined) atacante._danzaDragBaseDaño = atacante.dañoPorcentajeMaxHPObjetivo || 0;

            atacante.bonusAttackSpeed = atacante._danzaDragBaseVel * (1 + pctVel);
            atacante.dañoPorcentajeMaxHPObjetivo = atacante._danzaDragBaseDaño + pctMaxHp;
            atacante.actualizarStats();

            const vfx = window.vfxFamilias?.start('dragon-danza',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'acelerado',5000);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Danza Dragón', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Danza Dragón', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true, claseExtra: 'icon-dragon' }); }, 400);

            if (atacante._danzaDragTimer) clearTimeout(atacante._danzaDragTimer);
            atacante._danzaDragTimer = (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                atacante._danzaDragTimer = null;
                const baseVel = atacante._danzaDragBaseVel;
                const baseDaño = atacante._danzaDragBaseDaño;
                delete atacante._danzaDragBaseVel;
                delete atacante._danzaDragBaseDaño;
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                atacante.bonusAttackSpeed = baseVel;
                atacante.dañoPorcentajeMaxHPObjetivo = baseDaño;
                atacante.actualizarStats();
            }, DURACION * 1000);

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Danza Dragón', 0.4);
            return true;
        }
    },

    "bote": {
        nombre: "Bote",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 3,
        area: 1,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Bote",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Bote', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Bote', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa BOTE!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatos.length === 0) return false;
            const objetivoPrincipal = candidatos[Math.floor(Math.random() * candidatos.length)];
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 3.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Bote', 0.4);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp <= 0 || atacante.muerto) return;

                // "Tras una breve carga, salta hacia un oponente al azar":
                // Gyarados salta a una casilla adyacente libre junto al objetivo
                let salto = false;
                const posObjBote = movObtenerPosicionGlobal(objetivoPrincipal);
                const posAtkBote = movObtenerPosicionGlobal(atacante);
                if (posObjBote && posAtkBote) {
                    const vecinosBote = [
                        { fila: posObjBote.fila - 1, col: posObjBote.col - 1 },
                        { fila: posObjBote.fila - 1, col: posObjBote.col     },
                        { fila: posObjBote.fila - 1, col: posObjBote.col + 1 },
                        { fila: posObjBote.fila,     col: posObjBote.col - 1 },
                        { fila: posObjBote.fila,     col: posObjBote.col + 1 },
                        { fila: posObjBote.fila + 1, col: posObjBote.col - 1 },
                        { fila: posObjBote.fila + 1, col: posObjBote.col     },
                        { fila: posObjBote.fila + 1, col: posObjBote.col + 1 }
                    ].filter(c => c.fila >= 0 && c.fila < FILAS_ARENA && c.col >= 0 && c.col < COLUMNAS_GLOBALES);
                    const libreBote = (f, c) => {
                        for (let e of contexto.enemigos) { if (!e || e === objetivoPrincipal || e.hp <= 0 || e.muerto) continue; const pe = movObtenerPosicionGlobal(e); if (pe && pe.fila === f && pe.col === c) return false; }
                        for (let a of (contexto.aliados || [])) { if (!a || a === atacante || a.hp <= 0 || a.muerto) continue; const pa = movObtenerPosicionGlobal(a); if (pa && pa.fila === f && pa.col === c) return false; }
                        return true;
                    };
                    vecinosBote.sort((a, b) => (Math.abs(a.fila - posAtkBote.fila) + Math.abs(a.col - posAtkBote.col)) - (Math.abs(b.fila - posAtkBote.fila) + Math.abs(b.col - posAtkBote.col)));
                    let destinoBote = null;
                    for (let c of vecinosBote) { if (libreBote(c.fila, c.col)) { destinoBote = c; break; } }
                    if (destinoBote) {
                        const anchor = window.vfxFamilias?.capturarPosicion(atacante);
                        movSetPosicionGlobal(atacante, destinoBote.fila, destinoBote.col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        if(anchor) salto=window.vfxFamilias?.start('gyarados-salto',atacante,null,[],{anchor});
                        if(!salto && typeof animarTambaleoKnockback==='function')animarTambaleoKnockback(atacante);
                    }
                }

                if(!salto)salto=window.vfxFamilias?.start('gyarados-salto',atacante,null);
                if (!salto && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(34, 211, 238, 0.95)', 500);
                if (!salto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.CYAN, icono: 'mov:Bote', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    const posObjetivo = movObtenerPosicionGlobal(objetivoPrincipal);
                    const enemigosEnArea = [objetivoPrincipal];
                    const areaVisual=posObjetivo?[posObjetivo,...movCasillasEnArea(posObjetivo,1)]:[];
                    if (posObjetivo) {
                        const casillasArea = movCasillasEnArea(posObjetivo, 1);
                        for (let c of casillasArea) {
                            const u = movUnidadEnPosicion(c, enemigosVivos);
                            if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                        }
                    }
                    window.vfxFamilias?.start('gyarados-area',atacante,objetivoPrincipal,enemigosEnArea,{area:areaVisual});
                    enemigosEnArea.forEach((enemigo, idx) => {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            const impacto = window.vfxFamilias?.start('gyarados-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Bote', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                            // "lanzando al rival por los aires": solo el oponente objetivo
                            if (enemigo === objetivoPrincipal && enemigo.hp > 0 && !enemigo.muerto) {
                                if (!enemigo.inmuneImpedimentos) {
                                    movKnockup(enemigo, 0.75);
                                const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:0.75*1000});
                                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Bote', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                                }
                            }
                        }, idx * 100);
                    });
                }, 400);
            }, 300);
            return true;
        }
    },

    "truco": {
        nombre: "Truco",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Truco",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Truco', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Truco', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa TRUCO!`);
            const DURACION = 5;
            const nivel = atacante.nivel || 1;
            const pctEscudo = nivel >= 3 ? 65.00 : 6.50;   // 650% / 650% / 6500% de su Atq. Esp.
            const energiaPorSeg = nivel >= 3 ? 40 : 4;    // 4 / 4 / 40 puntos de barra por segundo
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto && a !== atacante);
            const aliadoElegido = aliadosVivos.length > 0 ? aliadosVivos[Math.floor(Math.random() * aliadosVivos.length)] : null;
            const escudo = Math.floor((atacante.ataqueEspecial || 0) * pctEscudo);
            let vfx = false;
            if (aliadoElegido && escudo > 0) {
                vfx=window.vfxFamilias?.start('hoopa-truco',atacante,aliadoElegido);
                window.EscudosEsfera?.fuente(aliadoElegido, "hoopa", vfx ? 280 : 0);
                aliadoElegido.escudoActual = (aliadoElegido.escudoActual || 0) + escudo;
                window.vfxFamilias?.start('hoopa-escudo',atacante,aliadoElegido,[],{origen:aliadoElegido});
                window.EstadosNombreCombate?.registrar(aliadoElegido,'escudo-agua',Infinity);
                if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, aliadoElegido, 'rgba(168, 85, 247, 0.95)', 500);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(aliadoElegido, { color: MOV_COLOR.PURPLE, icono: 'mov:Truco', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 200);
                actualizarEscudoVisual(aliadoElegido);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(aliadoElegido, { color: MOV_COLOR.PURPLE, icono: 'mov:Truco', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true, claseExtra: 'icon-portal' }); }, 400);

                // +4/+40 puntos de barra de movimientos POR SEGUNDO durante 5s
                let ticksEnergia = 0;
                const intervaloEnergia = (window.movAreas?.interval || window.CreativeMovLab?.interval || setInterval)(() => {
                    if (!aliadoElegido || aliadoElegido.hp <= 0 || aliadoElegido.muerto) { clearInterval(intervaloEnergia); return; }
                    const gaugeTruco = aliadoElegido.energyGauge || 50;
                    if ((aliadoElegido.energy || 0) < gaugeTruco) {
                        aliadoElegido.energy = Math.min(gaugeTruco, (aliadoElegido.energy || 0) + energiaPorSeg);
                        window.vfxFamilias?.start('seis-energia',atacante,aliadoElegido,[],{origen:aliadoElegido});
                        try {
                            const posTruco = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(aliadoElegido) : null;
                            if (posTruco && posTruco.elemento && typeof actualizarBarraEnergia === 'function') {
                                actualizarBarraEnergia(posTruco.elemento, aliadoElegido.energy, gaugeTruco);
                            }
                        } catch (e) { }
                    }
                    ticksEnergia++;
                    if (ticksEnergia >= DURACION) clearInterval(intervaloEnergia);
                }, 1000);

                // El Anillo Interdimensional replica un ataque básico cada vez que Hoopa ataca (ver combatir.js)
                atacante._anilloTrucoAliado = aliadoElegido;
                atacante._anilloTrucoHasta = performance.now() + DURACION * 1000;
                window.vfxFamilias?.start('hoopa-enlace',atacante,aliadoElegido,[],{origen:aliadoElegido});
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante._anilloTrucoAliado === aliadoElegido) {
                        atacante._anilloTrucoAliado = null;
                        atacante._anilloTrucoHasta = 0;
                    }
                }, DURACION * 1000);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Truco', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Truco', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true, claseExtra: 'icon-portal' }); }, 400);
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Truco', 0.4);
            return true;
        }
    },

    "descanso": {
        nombre: "Descanso",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Descanso",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Descanso', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Descanso', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💤 ${atacante.pokemon.nombre} usa DESCANSO!`);
            const DURACION = 4;
            atacante._descansoHasta = performance.now() + DURACION * 1000;
            const nivel = atacante.nivel || 1;
            // 190% / 190% / 1900% de su Ataque como HP
            const curacionBase = Math.floor((atacante.ataque || 0) * (nivel >= 3 ? 19.00 : 1.90));
            const hpAntes=atacante.hp;
            if (curacionBase > 0 && atacante.hp > 0 && !atacante.muerto) {
                if (typeof movCurar === 'function') movCurar(atacante, curacionBase);
                else { const curado = Math.min(curacionBase, atacante.maxHp - atacante.hp); atacante.hp += curado; }
            }
            const cura=atacante.hp>hpAntes&&window.vfxFamilias?.start('seis-curacion',atacante,atacante);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!cura && atacante.hp>hpAntes && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            // +2200 / +2200 / +9999 Def y Def. Esp. mientras duerme
            const bonusDefDur = nivel >= 3 ? 9999 : 2200;
            atacante.bonusDefense = (atacante.bonusDefense || 0) + bonusDefDur;
            atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) + bonusDefDur;
            atacante.actualizarStats();
            const descansoVfx=window.vfxFamilias?.start('snorlax-descanso',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'descanso-defensa',4000);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!descansoVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Descanso', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true, claseExtra: 'icon-shield' }); }, 400);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!descansoVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Descanso', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1500 }); }, 200);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp <= 0 || atacante.muerto) return;
                atacante.bonusDefense = (atacante.bonusDefense || 0) - bonusDefDur;
                atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) - bonusDefDur;
                atacante.actualizarStats();
            }, DURACION * 1000);
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Descanso', 0.4);
            return true;
        }
    },

    "llama-embrujada": {
        nombre: "Llama Embrujada",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Llama Embrujada",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Llama Embrujada', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:Llama Embrujada', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa LLAMA EMBRUJADA!`);
            if (typeof atacante.bolasLlamaEmbrujada !== 'number') atacante.bolasLlamaEmbrujada = 0;
            const bolasAntes = atacante.bolasLlamaEmbrujada;
            if (bolasAntes === 0) atacante.bolasLlamaEmbrujada = 4;
            else atacante.bolasLlamaEmbrujada = Math.min(bolasAntes + 2, 8);
            const bolasAhora = atacante.bolasLlamaEmbrujada;
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatos.length === 0) return false;
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Llama Embrujada', 0.4);
            let nueva=false;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!nueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Llama Embrujada', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            const NUM_BOLAS = bolasAhora;
            for (let i = 0; i < NUM_BOLAS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    // Rango 3: solo rivales dentro del alcance del movimiento
                    const enemigosActuales = candidatos.filter(e => e.hp > 0 && !e.muerto);
                    if (enemigosActuales.length === 0) return;
                    const objetivoBola = enemigosActuales[i % enemigosActuales.length];
                    const dañoBase = Math.floor((atacante.ataqueEspecial || 0) * 0.45);
                    const dañoHP = Math.floor((objetivoBola.hp || 0) * 0.03);
                    const dañoBola = Math.max(1, dañoBase + dañoHP);
                    const vuelo=window.vfxFamilias?.start('sylveon-llama',atacante,objetivoBola);
                    nueva=nueva||vuelo;
                    if (!vuelo && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoBola, 'rgba(251, 146, 60, 0.95)', 350);
                    if (!vuelo && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoBola, { color: MOV_COLOR.ORANGE, icono: 'mov:Llama Embrujada', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoBola, dañoBola, false);
                }, i * 150);
            }
            return true;
        }
    },

    "roca-afilada": {
        nombre: "Roca Afilada",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Roca Afilada",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Roca Afilada', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Roca Afilada', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🪨 ${atacante.pokemon.nombre} usa ROCA AFILADA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            // "área frontal": cono hacia el enemigo (eje de columnas globales)
            // "El área de impacto alterna entre 3 alcances distintos": cicla 1 → 2 → 3 → 1...
            if (typeof atacante._rocaAfiladaCiclo !== 'number') atacante._rocaAfiladaCiclo = 0;
            const alcanceAleatorio = [1, 2, 3][atacante._rocaAfiladaCiclo % 3];
            atacante._rocaAfiladaCiclo++;
            const esJugador = atacante.equipo === 'player';
            const deltaCol = esJugador ? 1 : -1;
            const casillasCono = [];
            for (let distancia = 1; distancia <= alcanceAleatorio; distancia++) {
                const colDestino = origen.col + (deltaCol * distancia);
                casillasCono.push({ fila: origen.fila,     col: colDestino });
                casillasCono.push({ fila: origen.fila - 1, col: colDestino });
                casillasCono.push({ fila: origen.fila + 1, col: colDestino });
            }
            const casillasValidas = casillasCono.filter(c => c.fila >= 0 && c.fila < FILAS_ARENA && c.col >= 0 && c.col < COLUMNAS_GLOBALES);
            const enemigosEnCono = [];
            for (let c of casillasValidas) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnCono.includes(u)) enemigosEnCono.push(u);
            }
            if (enemigosEnCono.length === 0) {
                const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
                if (candidatos.length === 0) return false;
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                enemigosEnCono.push(candidatos[0]);
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.50));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Roca Afilada', 0.4);
            const tiles=[...casillasValidas];
            for(const e of enemigosEnCono){const p=movObtenerPosicionGlobal(e);if(p&&!tiles.some(x=>x.fila===p.fila&&x.col===p.col))tiles.push(p);}
            const rocas=window.vfxFamilias?.start('tyranitar-rocas',atacante,null,[],{area:tiles});
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!rocas && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GRAY, icono: 'mov:Roca Afilada', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            enemigosEnCono.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!rocas && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(107, 114, 128, 0.95)', 400);
                    const impacto = window.vfxFamilias?.start('tyranitar-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Roca Afilada', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        // "lanza por los aires a los oponentes que estén cerca" (adyacentes)
                        if (!enemigo.inmuneImpedimentos && movDistanciaChebyshev(atacante, enemigo) <= 1) {
                            movKnockup(enemigo, 0.60);
                                const aireVfx = window.vfxFamilias?.start('seis-aire',atacante,enemigo,[],{origen:enemigo,duration:0.60*1000});
                            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aireVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Roca Afilada', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-airborne' }); }, 300);
                        }
                    }
                }, idx * 100);
            });
            return true;
        }
    },

    "llama-reavivadora": {
        nombre: "Llama Reavivadora",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Llama Reavivadora",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Llama Reavivadora', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:Llama Reavivadora', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa LLAMA REAVIVADORA!`);
            const esJugador = atacante.equipo === 'player';
            const arrayAliados = esJugador ? window.jugadores : window.rivales;
            const nuevoVfx = !!window.vfxFamilias;

            // 🆕 FIX: un aliado puede morir cruzado en la mitad contraria del
            // tablero. Al revivir debe volver a SU mitad (si no, se pinta en el
            // tablero enemigo y parece que Ho-Oh revive a un rival).
            const _colocarEnMitadPropia = function (unidad) {
                if (!unidad) return;
                const filas = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 4;
                const colMin = esJugador ? 0 : 4;
                const colMax = esJugador ? 3 : 7;
                const colActual = unidad._colGlobal;
                if (typeof colActual === 'number' && colActual >= colMin && colActual <= colMax) return;
                const filaActual = (typeof unidad._filaGlobal === 'number') ? unidad._filaGlobal : 0;
                const ocupadas = new Set();
                const todas = [...(window.jugadores || []), ...(window.rivales || [])];
                for (const u of todas) {
                    if (!u || u === unidad || u.muerto || u.hp <= 0) continue;
                    if (typeof movAsegurarPosicionGlobal === 'function') movAsegurarPosicionGlobal(u);
                    if (typeof u._filaGlobal === 'number' && typeof u._colGlobal === 'number') {
                        ocupadas.add(u._filaGlobal + ',' + u._colGlobal);
                    }
                }
                const colFrente = esJugador ? 3 : 4;
                const candidatos = [];
                for (let f = 0; f < filas; f++) {
                    for (let c = colMin; c <= colMax; c++) {
                        if (ocupadas.has(f + ',' + c)) continue;
                        candidatos.push({
                            f, c,
                            d: Math.abs(f - filaActual) + Math.abs(c - colFrente)
                        });
                    }
                }
                candidatos.sort((a, b) => a.d - b.d);
                const dest = candidatos[0];
                if (!dest) return;
                if (typeof movSetPosicionGlobal === 'function') {
                    movSetPosicionGlobal(unidad, dest.f, dest.c);
                } else {
                    unidad._filaGlobal = dest.f;
                    unidad._colGlobal = dest.c;
                }
            };

            let porcentajeCuracion = 0.45;
            if (atacante.nivel >= 3) porcentajeCuracion = 1.00;
            const aliadosMuertos = (arrayAliados || []).filter(a => a && a !== atacante && (a.muerto === true || a.hp <= 0));
            if (aliadosMuertos.length > 0) {
                aliadosMuertos.sort((a, b) => (b.maxHp || 0) - (a.maxHp || 0));
                // "Regresa a 1/1/5 Pokémon aliados": 1 (1★/2★) o 5 (3★) resucitados
                const cantidadResucitar = (atacante.nivel >= 3) ? 5 : 1;
                const aRevivir = aliadosMuertos.slice(0, cantidadResucitar);
                for (let rI = 0; rI < aRevivir.length; rI++) {
                const aliadoRevivido = aRevivir[rI];
                aliadoRevivido.hp = aliadoRevivido.maxHp;
                aliadoRevivido.muerto = false;
                _colocarEnMitadPropia(aliadoRevivido);
                // 🔧 FIX v3.6: resetear flag de muerte + activar flag de reviviendo
                aliadoRevivido._deathLogged = false;
                aliadoRevivido._reviviendo = true;
                
                // 🔧 FIX v3.6: desactivar el flag _reviviendo tras 800ms
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (aliadoRevivido) aliadoRevivido._reviviendo = false;
                }, 800);
                
                log(`   💚 ¡${aliadoRevivido.pokemon.nombre} REVIVE!`);
                if (typeof actualizarCopiaEstadisticas === 'function') {
                    actualizarCopiaEstadisticas(aliadoRevivido, 'healingDone', aliadoRevivido.maxHp);
                }
                if (!nuevoVfx && typeof movMostrarLineaProyectil === 'function') {
                    movMostrarLineaProyectil(atacante, aliadoRevivido, 'rgba(251, 146, 60, 0.95)', 600);
                }
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    // 1) Repintar PRIMERO: el repintado crea celdas nuevas y
                    //    borraría cualquier borde/efecto aplicado antes.
                    if (typeof renderizarCombate === 'function') {
                        renderizarCombate();
                    }
                    // 2) Aplicar el efecto visual sobre la celda ya repintada.
                    if (typeof obtenerPosicionUnidadActual === 'function') {
                        const pos = obtenerPosicionUnidadActual(aliadoRevivido);
                        if (pos && pos.elemento) {
                            pos.elemento.classList.remove('muerto');
                            pos.elemento.style.opacity = '1';
                            pos.elemento.style.transform = 'scale(1)';
                            pos.elemento.style.filter = 'grayscale(0)';
                            pos.elemento.style.pointerEvents = '';
                            pos.elemento.style.transition = 'opacity 0.5s ease, transform 0.5s ease, filter 0.5s ease';
                            const hpBar = pos.elemento.querySelector('.unit-hp-bar');
                            if (hpBar) hpBar.style.opacity = '1';
                            const energyBar = pos.elemento.querySelector('.energy-bar');
                            if (energyBar) energyBar.style.opacity = '1';
                            const nameEl = pos.elemento.querySelector('.unit-name');
                            if (nameEl) nameEl.style.opacity = '1';
                            const traitsEl = pos.elemento.querySelector('.unit-traits-left');
                            if (traitsEl) traitsEl.style.opacity = '1';
                            const sprite = pos.elemento.querySelector('.unit-sprite');
                            if (sprite) {
                                sprite.style.filter = 'grayscale(0) brightness(1)';
                                sprite.style.opacity = '1';
                                // 🎯 FIX: quitar el fade de muerte para que el sprite
                                // no quede invisible tras revivir (faintfadeOut deja opacity 0 con fill:forwards).
                                if (sprite.classList) sprite.classList.remove('faint-fade-out', 'recall-suck');
                            }
                            if (typeof actualizarBarraVidaPokemon === 'function') {
                                actualizarBarraVidaPokemon(pos.elemento, aliadoRevivido.hp, aliadoRevivido.maxHp);
                            }
                        }
                    }
                }, 200 + rI * 100);
                }
                // Efectos DESPUÉS del último repintado: si se aplican antes,
                // el siguiente render borra el borde naranja de los revividos.
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    for (const rev of aRevivir) {
                        if (!window.vfxFamilias?.start('hooh-renacer', atacante, rev, [], {origen:rev}) && typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(rev, { color: MOV_COLOR.ORANGE, icono: 'mov:Llama Reavivadora', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1500, persistente: false });
                        }
                    }
                }, 240 + (aRevivir.length - 1) * 100);
            } else {
                // "restaura HP al Pokémon aliado con menos HP": HP actual más bajo
                // (se excluye a Ho-Oh; si está solo, se cura a sí mismo)
                let aliadosVivos = (arrayAliados || []).filter(a => a && a !== atacante && a.hp > 0 && !a.muerto);
                if (aliadosVivos.length === 0) {
                    aliadosVivos = (arrayAliados || []).filter(a => a && a.hp > 0 && !a.muerto);
                }
                if (aliadosVivos.length === 0) {
                    log(`   ⚠️ No hay aliados vivos para curar.`);
                    return false;
                }
                aliadosVivos.sort((a, b) => (a.hp || 0) - (b.hp || 0));
                const aliadoCurado = aliadosVivos[0];
                const hpAntes = aliadoCurado.hp;
                const curacionBase = Math.floor(aliadoCurado.maxHp * porcentajeCuracion);
                log(`   💚 No hay aliados muertos. Curando a ${aliadoCurado.pokemon.nombre} (el más debilitado) por ${curacionBase} HP (${porcentajeCuracion * 100}%)`);
                if (typeof movCurar === 'function') {
                    movCurar(aliadoCurado, curacionBase);
                } else {
                    const curado = Math.min(curacionBase, aliadoCurado.maxHp - aliadoCurado.hp);
                    aliadoCurado.hp += curado;
                }
                const fxCura = aliadoCurado.hp > hpAntes && window.vfxFamilias?.start('hooh-curar', atacante, aliadoCurado, [], {origen:aliadoCurado});
                if (!fxCura && typeof movMostrarLineaProyectil === 'function') {
                    movMostrarLineaProyectil(atacante, aliadoCurado, 'rgba(251, 146, 60, 0.95)', 500);
                }
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!fxCura && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(aliadoCurado, { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900, persistente: false });
                    }
                }, 200);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!fxCura && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Llama Reavivadora', intensidad: 'soft', sizeIcono: 'small', duracionMs: 900, persistente: false });
                    }
                }, 100);
            }
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Llama Reavivadora', 0.4);
            }
            return true;
        }
    },

    "teletransporte": {
        nombre: "Teletransporte",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_LEJANO,
        sonido: "Teletransporte",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Teletransporte', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PINK, icono: 'mov:Teletransporte', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => {
                if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle');
                else console.log(msg);
            };
            if (atacante._mewTeleportPending) return false;
            log(`🌌 ${atacante.pokemon.nombre} usa TELETRANSPORTE!`);
            const enemigosVivos = (contexto.enemigos || []).filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) {
                log(`   ⚠️ No hay enemigos vivos, no se puede teletransportar`);
                return false;
            }
            movAsegurarPosicionGlobal(atacante);
            enemigosVivos.forEach(movAsegurarPosicionGlobal);
            // Misma distancia que usa el combate; desempatar por distancia Manhattan.
            enemigosVivos.sort((a, b) =>
                movDistanciaChebyshev(atacante, b) - movDistanciaChebyshev(atacante, a) ||
                movDistanciaManhattan(atacante, b) - movDistanciaManhattan(atacante, a));
            const objetivoLejano = enemigosVivos[0];
            const anchor = window.vfxFamilias?.capturarPosicion(atacante);
            let fxPortal = false;
            let destinoRealizado = false;
            log(`   🎯 Enemigo más lejano: ${objetivoLejano.pokemon.nombre} (fila ${objetivoLejano._filaGlobal}, col ${objetivoLejano._colGlobal})`);
            if (!anchor && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Teletransporte', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600, persistente: false });
            }
            const posObjetivo = movObtenerPosicionGlobal(objetivoLejano);
            if (!posObjetivo) {
                log(`   ⚠️ No se pudo obtener posición del objetivo`);
            } else {
                const filasMaxMew = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                const colsMaxMew = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                // Durante el combate se puede invadir: buscar en las 8 columnas,
                // no solo en el tablero de origen del entrenador.
                const ocupadas = new Set();
                for (const u of [...(contexto.aliados || []), ...enemigosVivos, atacante]) {
                    if (!u || u.hp <= 0 || u.muerto) continue;
                    const pos = movObtenerPosicionGlobal(u);
                    if (pos) ocupadas.add(pos.fila + ',' + pos.col);
                }
                const candidatas = [];
                for (let fila = 0; fila < filasMaxMew; fila++) {
                    for (let col = 0; col < colsMaxMew; col++) {
                        if (ocupadas.has(fila + ',' + col)) continue;
                        const df = Math.abs(fila - posObjetivo.fila);
                        const dc = Math.abs(col - posObjetivo.col);
                        candidatas.push({ fila, col, distancia: Math.max(df, dc), manhattan: df + dc });
                    }
                }
                // Primero adyacentes, luego el anillo libre más cercano.
                // A igualdad de distancia, preferir una casilla ortogonal
                // en el mismo carril para que el sprite mire hacia el objetivo.
                candidatas.sort((a, b) =>
                    a.distancia - b.distancia || a.manhattan - b.manhattan ||
                    Math.abs(a.fila - posObjetivo.fila) - Math.abs(b.fila - posObjetivo.fila) ||
                    a.fila - b.fila || a.col - b.col);
                const destinoElegido = candidatas[0] || null;
                if (destinoElegido && movSetPosicionGlobal(atacante, destinoElegido.fila, destinoElegido.col, objetivoLejano) !== false) {
                    destinoRealizado = true;
                    log(`   ✨ Mewtwo se teletransporta a (fila ${destinoElegido.fila}, col ${destinoElegido.col})`);
                    if (typeof window.repintarCombateCompleto === 'function') {
                        window.repintarCombateCompleto();
                    } else if (typeof renderizarCombate === 'function') {
                        renderizarCombate();
                    }
                    fxPortal = window.vfxFamilias?.start('mew-portal', atacante, null, [], {anchor});
                    if (!fxPortal && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Teletransporte', intensidad: 'strong', sizeIcono: 'large', duracionMs: 650, persistente: false });
                    }
                } else {
                    log(`   ❌ No hay ninguna casilla libre cerca de ${objetivoLejano.pokemon.nombre}`);
                }
            }
            if (!fxPortal && (!posObjetivo || !destinoRealizado)) window.vfxFamilias?.start('mew-portal', atacante, null, [], {anchor});
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Teletransporte', 0.4);

            // Primero teletransporte y repintado con el sprite normal.
            // La megaevolución ocurre después de la llegada, dentro del portal.
            const combateId = window._combateSeq;
            const generacion = window._generacionTransicionPartida;
            const vigente = () => window._combateSeq === combateId &&
                window._generacionTransicionPartida === generacion &&
                (typeof combatiendo === 'undefined' || combatiendo);
            const esperar = window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout;
            atacante._mewTeleportPending = true;
            esperar(() => {
                atacante._mewTeleportPending = false;
                if (!vigente() || atacante.hp <= 0 || atacante.muerto) return;
                // Mega-Mewtwo X (hasta el final de la ronda):
                // +30% / +300% Ataque, +100% / +200% Vel. Ataque, +400 / +4000 Def y Def. Esp.
                const nivelMew = atacante.nivel || 1;
                const atkMega = nivelMew >= 3 ? 4.00 : 1.30;   // 100% + 30% / 100% + 300%
                const velMega = nivelMew >= 3 ? 3.00 : 2.00;   // 100% + 100% / 100% + 200%
                const defMega = nivelMew >= 3 ? 4000 : 400;
                atacante._teletransporteAtkBonus = atkMega;
                atacante._teletransporteSpAtkBonus = 1;        // el original solo aumenta el Ataque
                atacante._teletransporteVelBonus = velMega;
                atacante._teletransporteDefBonus = defMega;
                atacante._teletransporteSpDefBonus = defMega;
                atacante.spriteIdAlternativo = "mega-mewtwo-x";
                atacante.actualizarStats();
                log(`   🌟 ¡MEGA-EVOLUCIÓN a Mega-Mewtwo X!`);
                log(`      💪 x${atkMega} Ataque`);
                log(`      💨 x${velMega} Vel. Ataque`);
                log(`      🛡️ +${defMega} Def y Def.Esp`);

                if (typeof window.repintarCombateCompleto === 'function') {
                    window.repintarCombateCompleto();
                } else if (typeof renderizarCombate === 'function') {
                    renderizarCombate();
                }
                // Refrescar los 5 s al repetir el movimiento sin perder un crítico
                // garantizado previo (p. ej. por otra sinergia).
                if (!atacante._mewCritToken) atacante._mewCritOriginal = !!atacante.critGuaranteed;
                const token = {};
                atacante._mewCritToken = token;
                atacante.critGuaranteed = true;
                const fxCrit = window.vfxFamilias?.start('mew-critico', atacante, null, [], {});
                window.EstadosNombreCombate?.registrar(atacante,'critico-mew',5000);
                window.EstadosNombreCombate?.actualizar?.();
                log('   ⚡ Ataques CRÍTICOS GARANTIZADOS durante 5s');
                if (!fxCrit && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Teletransporte', intensidad: 'soft', sizeIcono: 'small', duracionMs: 5000, persistente: true, pulso: true, claseExtra: 'icon-mega' });
                }
                esperar(() => {
                    if (atacante._mewCritToken !== token) return;
                    atacante.critGuaranteed = atacante._mewCritOriginal;
                    atacante._mewCritToken = null;
                    atacante._mewCritOriginal = false;
                    if (vigente()) window.EstadosNombreCombate?.actualizar?.();
                }, 5000);
            }, 350);
            return true;
        }
    },

    "cometa-draco": {
        nombre: "Cometa Draco",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 1,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Cometa Draco",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Cometa Draco', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Cometa Draco', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`☄️ ${atacante.pokemon.nombre} usa COMETA DRACO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.70));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Cometa Draco', 0.4);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!(window.vfxFamilias && atacante.pokemon.nombre === 'Miraidon') && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Cometa Draco', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            const NUM_METEOROS = 5;
            for (let i = 0; i < NUM_METEOROS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (window.statsCombateEnVivo && window.statsCombateEnVivo.activo === false) return;
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const enemigosActuales = enemigosVivos.filter(e => e.hp > 0 && !e.muerto);
                    if (enemigosActuales.length === 0) return;
                    const objetivoMeteoro = enemigosActuales[Math.floor(Math.random() * enemigosActuales.length)];
                    const fx = window.vfxFamilias?.start('mira-cometa', atacante, objetivoMeteoro, [], {});
                    if (!fx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoMeteoro, 'rgba(168, 85, 247, 0.95)', 400);
                    if (!fx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoMeteoro, { color: MOV_COLOR.PURPLE, icono: 'mov:Cometa Draco', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 500 });
                    movAplicarDaño(atacante, objetivoMeteoro, dañoFinal, false);
                    if (objetivoMeteoro.hp > 0 && !objetivoMeteoro.muerto) {
                        if (!objetivoMeteoro.inmuneImpedimentos) {
                            movAplicarSlow(objetivoMeteoro, 1.00, 1, '(Inmovilizado por Cometa Draco)');
                            if (typeof movAnimarEnAire === 'function') movAnimarEnAire(objetivoMeteoro, 1);
                        }
                    }
                    const posObjetivo = movObtenerPosicionGlobal(objetivoMeteoro);
                    if (posObjetivo) {
                        const casillasArea = movCasillasEnArea(posObjetivo, 1);
                        const enemigosEnArea = [];
                        for (let c of casillasArea) {
                            const u = movUnidadEnPosicion(c, enemigosActuales);
                            if (u && u !== objetivoMeteoro && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                        }
                        for (let enemigoArea of enemigosEnArea) {
                            const fxArea = window.vfxFamilias?.start('mira-cometa-area', atacante, enemigoArea, [], {});
                            movAplicarDaño(atacante, enemigoArea, dañoFinal, false);
                            if (!fxArea && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigoArea, { color: MOV_COLOR.PURPLE, icono: 'mov:Cometa Draco', intensidad: 'soft', sizeIcono: 'small', duracionMs: 400 });
                            if (enemigoArea.hp > 0 && !enemigoArea.muerto) {
                                if (!enemigoArea.inmuneImpedimentos) {
                                    movAplicarSlow(enemigoArea, 1.00, 1, '(Inmovilizado por Cometa Draco)');
                                    if (typeof movAnimarEnAire === 'function') movAnimarEnAire(enemigoArea, 1);
                                }
                            }
                        }
                    }
                }, i * 250);
            }
            return true;
        }
    },

    "garra-metal": {
        nombre: "Garra Metal",
        tipo: MOV_TIPO.LINEAL,
        alcance: 2,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO_EN_LINEA,
        sonido: "Garra Metal",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.WHITE, shape: null, icono: 'mov:Garra Metal', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.WHITE, icono: 'mov:Garra Metal', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚔️ ${atacante.pokemon.nombre} usa GARRA METAL!`);
            
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 2);
            if (candidatos.length === 0) return false;
            candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
            const objetivoPrincipal = candidatos[0];
            
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 3.65));
            
            if (typeof playSonidoMovimiento === 'function') {
                playSonidoMovimiento('Garra Metal', 0.4);
            }
            
            const fx = window.vfxFamilias?.start('zac-garra', atacante, objetivoPrincipal, [], {});
            if (!fx && typeof movMostrarLineaProyectil === 'function') {
                movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(255, 255, 255, 0.95)', 450);
            }
            
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!fx && typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(objetivoPrincipal, {
                        color: MOV_COLOR.WHITE,
                        icono: 'mov:Garra Metal',
                        intensidad: 'strong',
                        sizeIcono: 'large',
                        duracionMs: 900
                    });
                }
            }, 250);
            
            movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            
            // Daño extra contra escudos
            if (objetivoPrincipal.escudoActual > 0) {
                window.vfxFamilias?.start('zac-escudo', atacante, objetivoPrincipal, [], {});
                const dañoExtra = Math.floor(dañoFinal * 0.5);
                movAplicarDaño(atacante, objetivoPrincipal, dañoExtra, false);
                log(`   🛡️ ¡Daño extra contra escudo! (+${dañoExtra})`);
            }
            
            return true;
        }
    },

"tajo-supremo": {
    nombre: "Tajo Supremo",
    tipo: MOV_TIPO.GLOBAL,
    alcance: 99,
    area: 0,
    prioridad: MOV_PRIORIDAD.MAS_CERCANO,
    sonido: "Tajo Supremo",
    volumenSonido: 0.4,
    efecto: { color: MOV_COLOR.WHITE, shape: null, icono: 'mov:Tajo Supremo', intensidad: 'strong', sizeIcono: 'large' },
    efectoSecundario: { color: MOV_COLOR.WHITE, icono: 'mov:Tajo Supremo', intensidad: 'soft', sizeIcono: 'small' },
    ejecutar: function(atacante, objetivo, contexto) {
        const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
        log(`⚔️ ${atacante.pokemon.nombre} desata TAJO SUPREMO!`);

        // ============================================================
        // Opción 3: golpea a TODOS los enemigos vivos (sin filtro de distancia)
        // ============================================================
        const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);

        if (enemigosVivos.length === 0) {
            log(`   ⚠️ No hay enemigos vivos`);
            return false;
        }

        log(`   🎯 ¡Golpeando a TODOS los ${enemigosVivos.length} enemigos!`);

        // ============================================================
        // Daño masivo: 550% del Ataque
        // ============================================================
        const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 5.50));

        if (typeof playSonidoMovimiento === 'function') {
            playSonidoMovimiento('Tajo Supremo', 0.4);
        }

        // Efecto visual en Zacian (el "charge" del tajo)
        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
            if (!(window.vfxFamilias && atacante.pokemon.nombre === 'Zacian') && typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.WHITE,
                    icono: 'mov:Tajo Supremo',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 1200
                });
            }
        }, 100);

        // ============================================================
        // Aplicar daño secuencialmente a cada enemigo vivo
        // ============================================================
        enemigosVivos.forEach((enemigo, idx) => {
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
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

                movAplicarDaño(atacante, enemigo, dañoFinal, false);

                // Daño extra contra escudos (según efecto original de Zacian)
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

});

// ============================================================
// MOVIMIENTOS COSTE 3 - VARIANTES Y SECUNDARIOS
// ============================================================

// --- Bomba Lodo (Haunter / Gengar): 400% esp área 3 + veneno 40/s ---
const MOV_BOMBA_LODO_COSTE3 = {
    nombre: "Bomba Lodo",
    tipo: MOV_TIPO.PROYECTIL,
    alcance: 8,
    area: 3,
    prioridad: MOV_PRIORIDAD.MAS_CERCANO,
    sonido: "Bomba Lodo",
    volumenSonido: 0.4,
    efecto: { color: MOV_COLOR.VENOM, shape: null, icono: 'mov:Bomba Lodo', intensidad: 'strong', sizeIcono: 'large' },
    efectoSecundario: { color: MOV_COLOR.VENOM, icono: 'mov:Bomba Lodo', intensidad: 'soft', sizeIcono: 'small' },
    ejecutar: function(atacante, objetivo, contexto) {
        const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
        log(`☠️ ${atacante.pokemon.nombre} usa BOMBA LODO!`);
        const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
        if (enemigosVivos.length === 0) return false;
        const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
        if (candidatos.length === 0) return false;
        let objetivoPrincipal = null;
        if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
        else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
        const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 4.00));
        if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Bomba Lodo', 0.4);
        const origenObjetivo = movObtenerPosicionGlobal(objetivoPrincipal);
        const enemigosEnArea = [objetivoPrincipal];
        if (origenObjetivo) {
            const casillasArea = movCasillasEnArea(origenObjetivo, 3);
            for (let c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
            }
        }
        const animacionNueva = window.vfxCombateNuevo?.movimiento('lodo', atacante, objetivoPrincipal, enemigosEnArea);
        if (!animacionNueva && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(126, 34, 206, 0.95)', 500);
        enemigosEnArea.forEach((enemigo, idx) => {
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (enemigo.hp <= 0 || enemigo.muerto) return;
                if (!animacionNueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.VENOM, icono: 'mov:Bomba Lodo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, enemigo, dañoFinal, false);
                if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                    // Veneno: 40 (120 a 3★) de daño por segundo durante 5 s
                    if (typeof movAplicarVeneno === 'function') movAplicarVeneno(enemigo, ((atacante.nivel || 1) >= 3 ? 120 : 40), 5, atacante);
                    const venenoVfx = window.vfxFamilias?.start('fantasma-veneno',atacante,enemigo,[],{origen:enemigo});
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!venenoVfx && !animacionNueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.VENOM, icono: 'mov:Bomba Lodo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 5000, persistente: true, pulso: true, claseExtra: 'icon-poison' }); }, 300);
                }
            }, idx * 100);
        });
        return true;
    }
};

// --- Hidroariete (Sobble / Drizzile / Inteleon): 8 proyectiles 40% + 2.5% HP máx ---
const MOV_HIDROARIETE_SOBBLE = {
    nombre: "Hidroariete",
    tipo: MOV_TIPO.PROYECTIL,
    alcance: 5,
    area: 0,
    prioridad: MOV_PRIORIDAD.MAS_FUERTE,
    sonido: "Hidroariete",
    volumenSonido: 0.4,
    efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large' },
    efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Hidroariete', intensidad: 'soft', sizeIcono: 'small' },
    ejecutar: function(atacante, objetivo, contexto) {
        const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
        log(`🌊 ${atacante.pokemon.nombre} usa HIDROARIETE!`);
        const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
        if (enemigosVivos.length === 0) return false;
        const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 5);
        if (candidatos.length === 0) return false;
        candidatos.sort((a, b) => (b.hp || 0) - (a.hp || 0));
        const objetivoPrincipal = candidatos[0];
        const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.40));
        const dañoMaxHP = Math.max(1, Math.floor((objetivoPrincipal.maxHp || 0) * 0.025));
        if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidroariete', 0.4);
        const NUM_PROYECTILES = 8;
        for (let i = 0; i < NUM_PROYECTILES; i++) {
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                const vfx = window.vfxFamilias?.start('sobble-hidroariete',atacante,objetivoPrincipal);
                if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(59, 130, 246, 0.95)', 300);
                if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.CYAN, icono: 'mov:Hidroariete', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                // 40% (120% a 3★) de Atq. Esp. — el factor de estrellas lo aplica movAplicarDaño
                movAplicarDaño(atacante, objetivoPrincipal, dañoBase, false);
                // +2.5% de los HP máximos del rival — NO escala con las estrellas
                if (dañoMaxHP > 0 && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                    const factorGuardadoH = atacante._factorEstrellas;
                    atacante._factorEstrellas = 1;
                    movAplicarDaño(atacante, objetivoPrincipal, dañoMaxHP, false);
                    atacante._factorEstrellas = factorGuardadoH;
                }
            }, i * 100);
        }
        return true;
    }
};

Object.assign(MOVIMIENTOS_REGISTRO, {
    "bomba-lodo-gengar": MOV_BOMBA_LODO_COSTE3,
    "bomba-lodo-haunter": MOV_BOMBA_LODO_COSTE3,
    "hidroariete-sobble": MOV_HIDROARIETE_SOBBLE,
    "hidroariete-drizzile": MOV_HIDROARIETE_SOBBLE,
    "hidroariete-inteleon": MOV_HIDROARIETE_SOBBLE,

    "ciclon-de-hojas": {
        nombre: "Ciclón de Hojas",
        tipo: MOV_TIPO.LINEAL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Ciclón de Hojas",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GREEN, shape: null, icono: 'mov:Ciclón de Hojas', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: 'mov:Ciclón de Hojas', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🍃 ${atacante.pokemon.nombre} usa CICLÓN DE HOJAS!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            // 🧭 Dirección: hacia el oponente actual (si no hay, hacia el lado enemigo)
            let dir = (atacante.equipo === 'player') ? 'derecha' : 'izquierda';
            const posObjetivoCT = objetivo ? movObtenerPosicionGlobal(objetivo) : null;
            if (posObjetivoCT) {
                const dfO = posObjetivoCT.fila - origen.fila;
                const dcO = posObjetivoCT.col - origen.col;
                if (Math.abs(dfO) >= Math.abs(dcO) && dfO !== 0) dir = dfO < 0 ? 'arriba' : 'abajo';
                else if (dcO !== 0) dir = dcO < 0 ? 'izquierda' : 'derecha';
            }
            const dFilaCT = dir === 'arriba' ? -1 : (dir === 'abajo' ? 1 : 0);
            const dColCT = dir === 'izquierda' ? -1 : (dir === 'derecha' ? 1 : 0);
            const casillasLinea = movCasillasEnLinea(origen, dir, 8);
            const enemigosEnLinea = [];
            for (let c of casillasLinea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnLinea.includes(u)) enemigosEnLinea.push(u);
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 3.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Ciclón de Hojas', 0.4);
            const vfxLinea = window.vfxFamilias?.start('ciclon-hojas',atacante,null,[],{area:casillasLinea});
            enemigosEnLinea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!vfxLinea && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(74, 222, 128, 0.95)', 350);
                    const impacto = window.vfxFamilias?.start('ciclon-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GREEN, icono: 'mov:Ciclón de Hojas', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    // Empujar 1 casilla en la dirección de la línea
                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                        const pos = movObtenerPosicionGlobal(enemigo);
                        if (pos) {
                            const nf = pos.fila + dFilaCT;
                            const nc = pos.col + dColCT;
                            const filasMaxCT = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                            const colsMaxCT = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                            if (nf >= 0 && nf < filasMaxCT && nc >= 0 && nc < colsMaxCT) {
                                const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                                const ocupada = todas.some(u2 => {
                                    if (!u2 || u2 === enemigo || u2.hp <= 0 || u2.muerto) return false;
                                    const pu2 = movObtenerPosicionGlobal(u2);
                                    return pu2 && pu2.fila === nf && pu2.col === nc;
                                });
                                if (!ocupada) {
                                    const anchor = window.vfxFamilias?.capturarPosicion(enemigo);
                                    movSetPosicionGlobal(enemigo, nf, nc);
                                    enemigo._knockbackUntil = performance.now() + 1500;
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                    const empuje = anchor && window.vfxFamilias?.start('ciclon-empuje',atacante,enemigo,[],{anchor});
                                    if (!empuje && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(enemigo);
                                }
                            }
                        }
                    }
                }, idx * 120);
            });
            // +30% Vel. Ataque a aliados en la trayectoria durante 3s
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const aliadosEnLinea = [];
            for (let c of casillasLinea) {
                const u = movUnidadEnPosicion(c, aliadosVivos);
                if (u && !aliadosEnLinea.includes(u)) aliadosEnLinea.push(u);
            }
            // +30% Vel. Ataque a aliados en la trayectoria durante 3 s (90% a 3★)
            const factorVelCT = ((atacante.nivel || 1) >= 3) ? 1.90 : 1.30;
            aliadosEnLinea.forEach((aliado) => {
                aliado.bonusAttackSpeed = (aliado.bonusAttackSpeed || 1) * factorVelCT;
                aliado.actualizarStats();
                window.EstadosNombreCombate?.registrar(aliado,'acelerado',3000);
                window.vfxFamilias?.start('ciclon-acelerado',atacante,aliado,[],{origen:aliado});
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!aliado) return;
                    aliado.bonusAttackSpeed = (aliado.bonusAttackSpeed || 1) / factorVelCT;
                    aliado.actualizarStats();
                }, 3000);
            });
            if (typeof renderizarCombate === 'function') renderizarCombate();
            return true;
        }
    },

    "golpe-bajo": {
        nombre: "Golpe Bajo",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_DEBIL,
        sonido: "Golpe Bajo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Golpe Bajo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Golpe Bajo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌑 ${atacante.pokemon.nombre} adopta postura defensiva con GOLPE BAJO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            candidatos.sort((a, b) => (a.hp || 0) - (b.hp || 0));
            const objetivoFijado = candidatos[0];
            if (typeof orientarUnidadCombate === 'function') orientarUnidadCombate(atacante, objetivoFijado);
            // 50% reducción de daño recibido durante la postura
            atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) * 0.50;
            atacante.actualizarStats();
            atacante._golpeBajo = { activo: true, golpeado: false, objetivo: objetivoFijado };
            window.EstadosNombreCombate?.registrar(atacante, 'guardia', 3000);
            const vfxGuardia = window.vfxFamilias?.start('golpe-bajo-guardia', atacante, objetivoFijado);
            if (!vfxGuardia && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GRAY, icono: 'mov:Golpe Bajo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 3000, persistente: true, pulso: true, claseExtra: 'icon-taunt' });
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const estabaVivo = atacante.hp > 0 && !atacante.muerto;
                const fueGolpeado = !!(atacante._golpeBajo && atacante._golpeBajo.golpeado);
                atacante._golpeBajo = null;
                atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) / 0.50;
                atacante.actualizarStats();
                if (!estabaVivo) return;
                const tgt = objetivoFijado;
                if (!tgt || tgt.hp <= 0 || tgt.muerto) return;
                if (typeof orientarUnidadCombate === 'function') orientarUnidadCombate(atacante, tgt);
                const mult = fueGolpeado ? 5.50 : 4.50;
                const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * mult));
                // "se desplaza hacia el objetivo fijado": salta a una casilla libre junto al objetivo
                let desplazado = false;
                if (fueGolpeado) {
                    const posAtk = movObtenerPosicionGlobal(atacante);
                    const posTgt = movObtenerPosicionGlobal(tgt);
                    if (posAtk && posTgt) {
                        const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                        const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                        const ocupada = (fila, col) => {
                            if (fila < 0 || fila >= filasMax || col < 0 || col >= colsMax) return true;
                            const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                            for (const u of todas) {
                                if (!u || u === atacante || u === tgt || u.hp <= 0 || u.muerto) continue;
                                const pu = movObtenerPosicionGlobal(u);
                                if (pu && pu.fila === fila && pu.col === col) return true;
                            }
                            return false;
                        };
                        const df = Math.sign(posTgt.fila - posAtk.fila);
                        const dc = Math.sign(posTgt.col - posAtk.col);
                        const opciones = [];
                        if (df !== 0 || dc !== 0) {
                            opciones.push({ fila: posTgt.fila + df, col: posTgt.col + dc });
                            if (Math.abs(posTgt.fila - posAtk.fila) >= Math.abs(posTgt.col - posAtk.col)) {
                                if (df !== 0) opciones.push({ fila: posTgt.fila + df, col: posTgt.col });
                                if (dc !== 0) opciones.push({ fila: posTgt.fila, col: posTgt.col + dc });
                            } else {
                                if (dc !== 0) opciones.push({ fila: posTgt.fila, col: posTgt.col + dc });
                                if (df !== 0) opciones.push({ fila: posTgt.fila + df, col: posTgt.col });
                            }
                        }
                        for (let d1 = -1; d1 <= 1; d1++) {
                            for (let d2 = -1; d2 <= 1; d2++) {
                                if (d1 === 0 && d2 === 0) continue;
                                opciones.push({ fila: posTgt.fila + d1, col: posTgt.col + d2 });
                            }
                        }
                        let destino = null;
                        for (const c of opciones) {
                            if (c.fila === posAtk.fila && c.col === posAtk.col) continue;
                            if (!ocupada(c.fila, c.col)) { destino = c; break; }
                        }
                        if (destino) {
                            const anclaGolpe = window.vfxFamilias?.capturarPosicion?.(atacante);
                            movSetPosicionGlobal(atacante, destino.fila, destino.col, tgt);
                            desplazado = true;
                            if (typeof renderizarCombate === 'function') renderizarCombate();
                            const vfxDesplazado = anclaGolpe && window.vfxFamilias?.start('golpe-bajo-desplazamiento', atacante, tgt, [], {anchor:anclaGolpe,moved:true});
                            if (!vfxDesplazado && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(atacante);
                        }
                    }
                }
                const vfxGolpe = window.vfxFamilias?.start('golpe-bajo-impacto', atacante, tgt, [], {moved:desplazado});
                if (!vfxGolpe && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, tgt, 'rgba(75, 85, 99, 0.95)', 400);
                if (!vfxGolpe && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(tgt, { color: MOV_COLOR.GRAY, icono: 'mov:Golpe Bajo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, tgt, dañoFinal, false);
                if (fueGolpeado && tgt.hp > 0 && !tgt.muerto) {
                    movAplicarSlow(tgt, 1.00, 1, '(Inmovilizado por Golpe Bajo)');
                    const vfxInmovilizado = window.vfxFamilias?.start('golpe-bajo-inmovilizado', atacante, tgt);
                    if (!vfxInmovilizado) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(tgt, { color: MOV_COLOR.GRAY, icono: 'mov:Golpe Bajo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1500, persistente: true, pulso: true }); }, 300);
                }
            }, 3000);
            return true;
        }
    },

    "premonicion-espeon": {
        nombre: "Premonición",
        tipo: MOV_TIPO.AREA,
        alcance: 3,
        area: 2,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Premonición",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Premonición', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Premonición', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa PREMONICIÓN!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.10));
            // Reducción de Vel. Ataque: 10% (30% a 3★)
            const pctSlowEspeon = ((atacante.nivel || 1) >= 3) ? 0.30 : 0.10;
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Premonición', 0.4);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            const vfxAviso = window.vfxFamilias?.start('premonicion-espeon-aviso', atacante, objetivoPrincipal);
            if (!vfxAviso && posObj && typeof movMarcarCasillaGlobal === 'function') movMarcarCasillaGlobal(posObj.fila, posObj.col, { duracionMs: 800 });
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const origenObj = movObtenerPosicionGlobal(objetivoPrincipal);
                const enemigosEnArea = (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) ? [objetivoPrincipal] : [];
                if (origenObj) {
                    const casillasArea = movCasillasEnArea(origenObj, 2);
                    window.vfxFamilias?.start('premonicion-espeon-area', atacante, null, [], {area:[origenObj,...casillasArea]});
                    for (let c of casillasArea) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
                    }
                }
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const vfxImpacto = window.vfxFamilias?.start('premonicion-espeon-impacto', atacante, enemigo);
                        if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PURPLE, icono: 'mov:Premonición', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        if (enemigo.hp > 0 && !enemigo.muerto) {
                            movAplicarSlow(enemigo, pctSlowEspeon, 1.5, '(Premonición de Espeon)');
                            if (enemigo._slowsActivos>0) window.vfxFamilias?.start('premonicion-espeon-slow', atacante, enemigo);
                        }
                    }, idx * 100);
                });
            }, 500);
            return true;
        }
    },

    "carambano": {
        nombre: "Carámbano",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Carámbano",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Carámbano', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Carámbano', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`❄️ ${atacante.pokemon.nombre} usa CARÁMBANO!`);
            if (typeof atacante.esquirlasHielo !== 'number') atacante.esquirlasHielo = 0;
            atacante.esquirlasHielo = Math.min(atacante.esquirlasHielo + 2, 8);
            const esquirlasAhora = atacante.esquirlasHielo;
            let vfxCarambano = false;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfxCarambano && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.CYAN, icono: 'mov:Carámbano', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Carámbano', 0.4);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.50));
            // Las esquirlas atraviesan a los rivales en dirección al oponente actual
            const posAtk = movObtenerPosicionGlobal(atacante);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            let dir = 'derecha';
            if (posAtk && posObj) {
                const df = posObj.fila - posAtk.fila;
                const dc = posObj.col - posAtk.col;
                if (Math.abs(df) >= Math.abs(dc)) dir = df < 0 ? 'arriba' : 'abajo';
                else dir = dc < 0 ? 'izquierda' : 'derecha';
            }
            const enemigosEnLinea = [];
            const casillasLinea = posAtk ? movCasillasEnLinea(posAtk, dir, 4) : [];
            if (posAtk) {
                // Rango 4 casillas en la dirección del oponente actual
                
                for (let c of casillasLinea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnLinea.includes(u)) enemigosEnLinea.push(u);
                }
            }
            const enLinea = enemigosEnLinea.length > 0;
            if (enemigosEnLinea.length === 0) enemigosEnLinea.push(objetivoPrincipal);
            for (let i = 0; i < esquirlasAhora; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const vivos = enemigosEnLinea.filter(e=>e.hp>0&&!e.muerto);
                    const vuelo = vivos.length && window.vfxFamilias?.start('carambano-glaceon',atacante,vivos[vivos.length-1],[],{area:enLinea?casillasLinea:[]});
                    vfxCarambano = vfxCarambano || vuelo;
                    enemigosEnLinea.forEach((enemigo, j) => {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (enemigo.hp <= 0 || enemigo.muerto) return;
                            if (!vuelo && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(34, 211, 238, 0.95)', 350);
                            const impacto = window.vfxFamilias?.start('glaceon-impacto',atacante,enemigo);
                            if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Carámbano', intensidad: (i === 0 && j === 0) ? 'strong' : 'soft', sizeIcono: (i === 0 && j === 0) ? 'large' : 'small', duracionMs: 400 });
                            movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        }, j * 80);
                    });
                }, i * 120);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { atacante.esquirlasHielo = 0; }, esquirlasAhora * 120 + 200);
            return true;
        }
    },

    "comesuenos": {
        nombre: "Comesueños",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Comesueños",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Comesueños', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Comesueños', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💤 ${atacante.pokemon.nombre} usa COMESUEÑOS!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            // 200% Atq. Esp. (el 600% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoBase = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Comesueños', 0.4);
            const carga = window.vfxFamilias?.start('comesuenos-carga',atacante,objetivoPrincipal);
            if (!carga && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(168, 85, 247, 0.95)', 450);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                // "Gengar aparece de inmediato cerca del rival": se teletransporta a una casilla adyacente libre
                const posObjCS = movObtenerPosicionGlobal(objetivoPrincipal);
                const posAtkCS = movObtenerPosicionGlobal(atacante);
                if (posObjCS && posAtkCS && atacante.hp > 0 && !atacante.muerto) {
                    const candidatas = [
                        { fila: posObjCS.fila - 1, col: posObjCS.col - 1 },
                        { fila: posObjCS.fila - 1, col: posObjCS.col     },
                        { fila: posObjCS.fila - 1, col: posObjCS.col + 1 },
                        { fila: posObjCS.fila,     col: posObjCS.col - 1 },
                        { fila: posObjCS.fila,     col: posObjCS.col + 1 },
                        { fila: posObjCS.fila + 1, col: posObjCS.col - 1 },
                        { fila: posObjCS.fila + 1, col: posObjCS.col     },
                        { fila: posObjCS.fila + 1, col: posObjCS.col + 1 }
                    ].filter(c => c.fila >= 0 && c.fila < FILAS_ARENA && c.col >= 0 && c.col < COLUMNAS_GLOBALES);
                    function casillaLibreCS(f, c) {
                        for (let e of contexto.enemigos) { if (!e || e === objetivoPrincipal || e.hp <= 0 || e.muerto) continue; const pe = movObtenerPosicionGlobal(e); if (pe && pe.fila === f && pe.col === c) return false; }
                        for (let a of (contexto.aliados || [])) { if (!a || a === atacante || a.hp <= 0 || a.muerto) continue; const pa = movObtenerPosicionGlobal(a); if (pa && pa.fila === f && pa.col === c) return false; }
                        return true;
                    }
                    candidatas.sort((a, b) => (Math.abs(a.fila - posAtkCS.fila) + Math.abs(a.col - posAtkCS.col)) - (Math.abs(b.fila - posAtkCS.fila) + Math.abs(b.col - posAtkCS.col)));
                    let destinoCS = null;
                    for (let c of candidatas) { if (casillaLibreCS(c.fila, c.col)) { destinoCS = c; break; } }
                    if (destinoCS) {
                        const anchor = window.vfxFamilias?.capturarPosicion(atacante);
                        movSetPosicionGlobal(atacante, destinoCS.fila, destinoCS.col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        const portal = anchor && window.vfxFamilias?.start('fantasma-teletransporte',atacante,objetivoPrincipal,[],{anchor});
                        if (!portal && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(atacante);
                    }
                }
                const impacto = window.vfxFamilias?.start('comesuenos-impacto',atacante,objetivoPrincipal);
                if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Comesueños', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                // 🩸 40% (80% a 3★) de los HP que le FALTAN al objetivo, calculado antes del golpe
                const pctFaltanteCS = ((atacante.nivel || 1) >= 3) ? 0.80 : 0.40;
                const hpFaltanteCS = Math.max(0, (objetivoPrincipal.maxHp || 0) - (objetivoPrincipal.hp || 0));
                const dañoFaltanteCS = Math.floor(hpFaltanteCS * pctFaltanteCS);
                movAplicarDaño(atacante, objetivoPrincipal, dañoBase, false);
                if (dañoFaltanteCS > 0 && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                    // Este extra NO debe volver a multiplicarse por el factor de estrellas (ya escala 40% → 80%)
                    const factorGuardadoCS = atacante._factorEstrellas;
                    atacante._factorEstrellas = 1;
                    movAplicarDaño(atacante, objetivoPrincipal, dañoFaltanteCS, false);
                    atacante._factorEstrellas = factorGuardadoCS;
                }
                if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto && !objetivoPrincipal.inmuneImpedimentos) {
                    movAplicarSlow(objetivoPrincipal, 1.00, 1, '(Dormido por Comesueños)');
                    const dormido = window.vfxFamilias?.start('comesuenos-dormido',atacante,objetivoPrincipal,[],{origen:objetivoPrincipal});
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!dormido && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Comesueños', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1500, persistente: true, pulso: true }); }, 300);
                }
            }, 250);
            return true;
        }
    },

        "hidroariete-kubfu": {
        nombre: "Hidroariete",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Hidroariete",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Hidroariete', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa HIDROARIETE!`);
            // Escudo: 450% de su Ataque (900% a 3★)
            const escudo = Math.floor((atacante.ataque || 0) * (((atacante.nivel || 1) >= 3) ? 9.00 : 4.50));
            if (escudo > 0) {
                window.EscudosEsfera?.fuente(atacante, "water");
                atacante.escudoActual = (atacante.escudoActual || 0) + escudo;
                const escudoVfx = window.vfxFamilias?.start('kubfu-escudo',atacante,atacante);
                window.EstadosNombreCombate?.registrar(atacante,'escudo-agua',Infinity);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!escudoVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.BLUE, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
                actualizarEscudoVisual(atacante);
            }
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosCercanos = [];
            const areaVisual = origen?movCasillasEnArea(origen,1):[];
            if (origen) {
                const casillasArea = movCasillasEnArea(origen, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.10));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidroariete', 0.4);
            window.vfxFamilias?.start('kubfu-hidroariete',atacante,null,[],{area:areaVisual});
            enemigosCercanos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const impacto = window.vfxFamilias?.start('agua-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, idx * 100);
            });
            return true;
        }
    },

    "luz-lunar": {
        nombre: "Luz Lunar",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Luz Lunar",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PINK, shape: null, icono: 'mov:Luz Lunar', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PINK, icono: 'mov:Luz Lunar', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌙 ${atacante.pokemon.nombre} usa LUZ LUNAR!`);
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            // Cura total: 80% de su Atq. Esp. (240% a 3★) repartido en 3 segundos
            const curacionTotal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * ((atacante.nivel || 1) >= 3 ? 2.40 : 0.80)));
            const aliadosCercanos = [];
            const areaLunar = origen?movCasillasEnArea(origen,1):[];
            if (origen) {
                const casillasArea = areaLunar;
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, aliadosVivos);
                    if (u && !aliadosCercanos.includes(u)) aliadosCercanos.push(u);
                }
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Luz Lunar', 0.4);
            const objetivos = [...aliadosCercanos];
            if (!objetivos.includes(atacante)) objetivos.push(atacante);
            const vfxLunar = window.vfxFamilias?.start('luz-lunar-clefable', atacante, null, [], {area:areaLunar});
            const NUM_TICKS = 3;
            const curaPorTick = Math.max(1, Math.floor(curacionTotal / NUM_TICKS));
            for (let i = 0; i < NUM_TICKS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    for (let u of objetivos) {
                        if (u.hp <= 0 || u.muerto) continue;
                        const hpAntesLunar = u.hp;
                        if (typeof movCurar === 'function') movCurar(u, curaPorTick);
                        else u.hp = Math.min(u.maxHp, u.hp + curaPorTick);
                        if (u.hp > hpAntesLunar) {
                            window.EstadosNombreCombate?.registrar(u, 'regenerando-clefable', 950);
                            window.vfxFamilias?.start('luz-lunar-curacion', atacante, u, [], {origen:u});
                        }
                    }
                    if (i === 0 && !vfxLunar && typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PINK, icono: 'mov:Luz Lunar', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1500 });
                    }
                }, i * 1000);
            }
            return true;
        }
    },

    "canto-mortal": {
        nombre: "Canto Mortal",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Canto Mortal",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Canto Mortal', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Canto Mortal', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🎵 ${atacante.pokemon.nombre} usa CANTO MORTAL!`);
            // Aumenta Defensa y Def. Esp. en 2200 (sin duración indicada: dura el resto de la ronda)
            atacante.bonusDefense = (atacante.bonusDefense || 0) + 2200;
            atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) + 2200;
            atacante.actualizarStats();
            window.EstadosNombreCombate?.registrar(atacante,'armadura-lapras',Infinity);
            window.vfxFamilias?.start('lapras-armadura',atacante,atacante);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosCercanos = [];
            const areaVisual = origen?movCasillasEnArea(origen,1):[];
            if (origen) {
                const casillasArea = movCasillasEnArea(origen, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.60));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Canto Mortal', 0.4);
            for (let i = 0; i < 3; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    const onda = window.vfxFamilias?.start('lapras-canto',atacante,null,[],{area:areaVisual});
                    for (let enemigo of enemigosCercanos) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        if (!onda && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Canto Mortal', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, i * 300);
            }
            // Los enemigos alcanzados no pueden usar movimientos durante 4s
            enemigosCercanos.forEach((enemigo) => {
                if (enemigo.hp <= 0 || enemigo.muerto) return;
                enemigo._silenciadoHasta = performance.now() + 4000;
                const silencio = window.vfxFamilias?.start('lapras-silencio',atacante,enemigo,[],{origen:enemigo});
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!silencio && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Canto Mortal', intensidad: 'soft', sizeIcono: 'small', duracionMs: 4000, persistente: true, pulso: true, claseExtra: 'icon-poison' }); }, 300);
            });
            return true;
        }
    },

    "rayo-carga-zapdos": {
        nombre: "Rayo Carga",
        tipo: MOV_TIPO.AREA,
        alcance: 3,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Rayo Carga",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Rayo Carga', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Rayo Carga', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa RAYO CARGA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // "Barre un área de 120° al frente": cono de ±60° respecto a la
            // dirección de avance (jugador → derecha, enemigo → izquierda)
            const esJugador = atacante.equipo === 'player';
            const posAtk = movObtenerPosicionGlobal(atacante);
            const TAN_60 = Math.tan(Math.PI / 3);
            const candidatos = enemigosVivos.filter(e => {
                if (movDistanciaChebyshev(atacante, e) > 3) return false;
                if (!posAtk) return true;
                const pe = movObtenerPosicionGlobal(e);
                if (!pe) return false;
                const dColFrente = esJugador ? (pe.col - posAtk.col) : (posAtk.col - pe.col);
                if (dColFrente < 0) return false;
                const dFila = Math.abs(pe.fila - posAtk.fila);
                return dFila <= dColFrente * TAN_60 + 1e-9;
            });
            if (candidatos.length === 0) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.20));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Rayo Carga', 0.4);
            const areaVisual = [];
            if(posAtk)for(let f=0;f<FILAS_ARENA;f++)for(let c=0;c<COLUMNAS_GLOBALES;c++){
                const dc=esJugador?c-posAtk.col:posAtk.col-c,df=Math.abs(f-posAtk.fila);
                if(dc>=0 && Math.max(dc,df)<=3 && df<=dc*TAN_60+1e-9 && (dc||df))areaVisual.push({fila:f,col:c});
            }
            const cono = window.vfxFamilias?.start('zapdos-cono',atacante,candidatos[0],candidatos,{area:areaVisual});
            candidatos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!cono && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(250, 204, 21, 0.95)', 350);
                    const impacto = window.vfxFamilias?.start('zapdos-impacto',atacante,enemigo);
                    if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Rayo Carga', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    // Reduce Def. Esp. un 20% por impacto, acumulándose hasta 4 veces
                    // (el original no da duración → persiste hasta fin de ronda)
                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        enemigo._rayoCargaStacks = Math.min(4, (enemigo._rayoCargaStacks || 0) + 1);
                        enemigo.reduccionSpDefPct = 0.20 * enemigo._rayoCargaStacks;
                        enemigo.actualizarStats();
                        window.EstadosNombreCombate?.registrar(enemigo,'defensa-zapdos',Infinity);
                        const debuff = window.vfxFamilias?.start('zapdos-debilidad',atacante,enemigo,[],{origen:enemigo});
                        if (!debuff && typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(enemigo, 5, 'especial');
                    }
                }, idx * 100);
            });
            return true;
        }
    },

    // ============================================================
    // MOVIMIENTOS COSTE 4 - SECUNDARIOS
    // ============================================================

    "enfado": {
        nombre: "Enfado",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Enfado",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Enfado', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:Enfado', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🐉 ${atacante.pokemon.nombre} usa ENFADO!`);
            const DURACION = 8;
            const nivel = atacante.nivel || 1;
            const pctVel = nivel >= 3 ? 3.00 : 0.40;          // +40% / +40% / +300% Vel. Ataque
            const multBasico = nivel >= 3 ? 25.00 : 1.80;     // 180% / 180% / 2500% daño de Ataque en área

            if (atacante._enfadoBaseVel === undefined) atacante._enfadoBaseVel = atacante.bonusAttackSpeed || 1;
            if (atacante._enfadoBaseMultBasico === undefined) atacante._enfadoBaseMultBasico = atacante.basicAttackDamageMultiplier || 1;
            if (atacante._enfadoBaseArea === undefined) atacante._enfadoBaseArea = atacante.areaDamage === true;

            atacante.bonusAttackSpeed = atacante._enfadoBaseVel * (1 + pctVel);
            atacante.basicAttackDamageMultiplier = atacante._enfadoBaseMultBasico * multBasico;
            atacante.areaDamage = true;
            // "El alcance de ataque pasa a ser 1"
            atacante._rangoAtaqueForzado = 1;
            atacante._rangoAtaqueForzadoHasta = performance.now() + DURACION * 1000;
            atacante.actualizarStats();

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Enfado', 0.4);
            const aura=window.vfxFamilias?.start('dragon-enfado',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'enfurecido',8000);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aura && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Enfado', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!aura && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.RED, icono: 'mov:Enfado', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true }); }, 400);

            if (atacante._enfadoTimer) clearTimeout(atacante._enfadoTimer);
            atacante._enfadoTimer = (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                atacante._enfadoTimer = null;
                const baseVel = atacante._enfadoBaseVel;
                const baseMult = atacante._enfadoBaseMultBasico;
                const baseArea = atacante._enfadoBaseArea;
                delete atacante._enfadoBaseVel;
                delete atacante._enfadoBaseMultBasico;
                delete atacante._enfadoBaseArea;
                atacante._rangoAtaqueForzado = 0;
                atacante._rangoAtaqueForzadoHasta = 0;
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                atacante.bonusAttackSpeed = baseVel;
                atacante.basicAttackDamageMultiplier = baseMult;
                atacante.areaDamage = baseArea;
                atacante.actualizarStats();
            }, DURACION * 1000);
            return true;
        }
    },

    "acua-cola": {
        nombre: "Acua Cola",
        tipo: MOV_TIPO.LINEAL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Acua Cola",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Acua Cola', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Acua Cola', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💧 ${atacante.pokemon.nombre} usa ACUA COLA!`);
            const esJugador = atacante.equipo === 'player';
            const dir = esJugador ? 'derecha' : 'izquierda';
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosEnCamino = [];
            const areaVisual = origen?movCasillasEnLinea(origen,dir,3):[];
            if (origen) {
                // Alcance 3: solo los enemigos en su camino dentro del rango
                const casillasLinea = movCasillasEnLinea(origen, dir, 3);
                for (const c of casillasLinea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnCamino.includes(u)) enemigosEnCamino.push(u);
                }
            }
            if (enemigosEnCamino.length === 0) {
                const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
                if (candidatos.length > 0) {
                    candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                    enemigosEnCamino.push(candidatos[0]);
                }
            }
            if (enemigosEnCamino.length === 0) return false;
            const dañoGolpe = Math.max(1, Math.floor((atacante.ataque || 0) * 1.60));
            const curacion = Math.max(1, Math.floor((atacante.ataque || 0) * 1.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Acua Cola', 0.4);
            for (let i = 0; i < 3; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const colaVfx=window.vfxFamilias?.start('gyarados-cola',atacante,enemigosEnCamino.find(e=>e.hp>0&&!e.muerto),enemigosEnCamino.filter(e=>e.hp>0&&!e.muerto),{area:areaVisual});
                    for (const enemigo of enemigosEnCamino) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        const impacto = window.vfxFamilias?.start('gyarados-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Acua Cola', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 500 });
                        movAplicarDaño(atacante, enemigo, dañoGolpe, false);
                    }
                    const hpAntes=atacante.hp;
                    if (typeof movCurar === 'function') movCurar(atacante, curacion);
                    if(atacante.hp>hpAntes)window.vfxFamilias?.start('seis-curacion',atacante,atacante);
                }, i * 250);
            }
            return true;
        }
    },

    "bola-sombra": {
        nombre: "Bola Sombra",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Bola Sombra",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Bola Sombra', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Bola Sombra', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌑 ${atacante.pokemon.nombre} usa BOLA SOMBRA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatos.length === 0) return false;
            let obj = null;
            if (objetivo && candidatos.includes(objetivo)) obj = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); obj = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Bola Sombra', 0.4);
            const vuelo=window.vfxFamilias?.start('hoopa-sombra',atacante,obj);
            if (!vuelo && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, obj, 'rgba(126, 34, 206, 0.95)', 400);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (obj.hp <= 0 || obj.muerto) return;
                if (!vuelo && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(obj, { color: MOV_COLOR.PURPLE, icono: 'mov:Bola Sombra', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, obj, dañoFinal, false);
                if (obj.hp > 0 && !obj.muerto) {
                    const now = performance.now();
                    obj._curacionBloqueadaHasta = now + 4000;
                    // "recibe 20%/20%/200% de daño adicional": x1.20 (x3.00 a 3★)
                    obj._dañoAmplificadoFactor = ((atacante.nivel || 1) >= 3) ? 3.00 : 1.20;
                    obj._dañoAmplificadoToken = {};
                    obj._dañoAmplificadoHasta = now + 4000;
                    const estado=window.vfxFamilias?.start('hoopa-vulnerable',atacante,obj,[],{origen:obj});
                    window.EstadosNombreCombate?.registrar(obj,'curacion-bloqueada',4000);
                    window.EstadosNombreCombate?.registrar(obj,'vulnerable-glaceon',4000);
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!estado && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(obj, { color: MOV_COLOR.PURPLE, icono: 'mov:Bola Sombra', intensidad: 'soft', sizeIcono: 'small', duracionMs: 4000, persistente: true, pulso: true }); }, 300);
                }
            }, 250);
            return true;
        }
    },

    "bostezo": {
        nombre: "Bostezo",
        tipo: MOV_TIPO.AREA,
        alcance: 2,
        area: 2,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Bostezo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PINK, shape: null, icono: 'mov:Bostezo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PINK, icono: 'mov:Bostezo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💤 ${atacante.pokemon.nombre} usa BOSTEZO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosCercanos = [];
            if (origen) {
                for (const c of movCasillasEnArea(origen, 2)) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                }
            }
            if (enemigosCercanos.length === 0) {
                const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 2);
                if (candidatos.length > 0) {
                    candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                    enemigosCercanos.push(candidatos[0]);
                } else return false;
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Bostezo', 0.4);
            window.vfxFamilias?.start('snorlax-bostezo',atacante,null,[],{area:origen?movCasillasEnArea(origen,2):[]});
            enemigosCercanos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto || enemigo.inmuneImpedimentos) return;
                    movAplicarSlow(enemigo, 1.00, 3.5, '(Dormido por Bostezo)');
                    const dormido=window.vfxFamilias?.start('snorlax-dormido',atacante,enemigo,[],{origen:enemigo});
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!dormido && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PINK, icono: 'mov:Bostezo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 3500, persistente: true, pulso: true }); }, 300);
                }, idx * 100);
            });
            return true;
        }
    },

    "vozarron": {
        nombre: "Vozarrón",
        tipo: MOV_TIPO.AREA,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Vozarrón",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PINK, shape: null, icono: 'mov:Vozarrón', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PINK, icono: 'mov:Vozarrón', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`📢 ${atacante.pokemon.nombre} usa VOZARRÓN!`);
            if (typeof atacante._vozarronUsos !== 'number') atacante._vozarronUsos = 0;
            atacante._vozarronUsos += 1;
            const duracion = Math.min(1.5 + (atacante._vozarronUsos - 1) * 0.5, 2.5);
            const esJugador = atacante.equipo === 'player';
            const deltaCol = esJugador ? 1 : -1;
            const origen = movObtenerPosicionGlobal(atacante);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.25));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Vozarrón', 0.4);
            function enemigosEnCono() {
                const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                const res = [];
                if (!origen) return res;
                for (let d = 1; d <= 3; d++) {
                    const col = origen.col + deltaCol * d;
                    for (const fila of [origen.fila - 1, origen.fila, origen.fila + 1]) {
                        const u = movUnidadEnPosicion({ fila, col }, enemigosVivos);
                        if (u && !res.includes(u)) res.push(u);
                    }
                }
                return res;
            }
            const areaVisual=[];
            if(origen)for(let d=1;d<=3;d++)for(const f of [origen.fila-1,origen.fila,origen.fila+1]){
                const c=origen.col+deltaCol*d;if(f>=0&&f<FILAS_ARENA&&c>=0&&c<COLUMNAS_GLOBALES)areaVisual.push({fila:f,col:c});
            }
            let nueva=false;
            const numTicks = Math.max(1, Math.round(duracion / 0.5));
            for (let i = 0; i < numTicks; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const afectados=enemigosEnCono();
                    const onda=window.vfxFamilias?.start('sylveon-voz',atacante,null,[],{area:areaVisual,dir:deltaCol});
                    nueva=nueva||onda;
                    for (const enemigo of afectados) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        const impacto = window.vfxFamilias?.start('sylveon-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PINK, icono: 'mov:Vozarrón', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }
                }, i * 500);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!nueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PINK, icono: 'mov:Vozarrón', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            return true;
        }
    },

    "tormenta-de-arena": {
        nombre: "Tormenta de Arena",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Tormenta de Arena",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Tormenta de Arena', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Tormenta de Arena', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🏜️ ${atacante.pokemon.nombre} usa TORMENTA DE ARENA!`);
            const DURACION = 3;
            atacante.lifesteal = (atacante.lifesteal || 0) + 0.50;
            const arenaVfx=window.vfxFamilias?.start('tyranitar-arena',atacante,null);
            window.EstadosNombreCombate?.registrar(atacante,'drenaje-arena',3000);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (atacante) atacante.lifesteal = Math.max(0, (atacante.lifesteal || 0) - 0.50); }, DURACION * 1000);
            const dañoTotal = Math.max(1, Math.floor((atacante.ataque || 0) * 0.65));
            const dañoPorTick = Math.max(1, Math.floor(dañoTotal / DURACION));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Tormenta de Arena', 0.4);
            for (let i = 0; i < DURACION; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                    const enemigosCercanos = [];
                    const or = movObtenerPosicionGlobal(atacante);
                    if (or) {
                        for (const c of movCasillasEnArea(or, 1)) {
                            const u = movUnidadEnPosicion(c, enemigosVivos);
                            if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                        }
                    }
                    for (const enemigo of enemigosCercanos) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        const impacto = window.vfxFamilias?.start('tyranitar-impacto',atacante,enemigo);
                        if (!impacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Tormenta de Arena', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                        movAplicarDaño(atacante, enemigo, dañoPorTick, false);
                    }
                }, i * 1000);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!arenaVfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GRAY, icono: 'mov:Tormenta de Arena', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            return true;
        }
    },

    // ============================================================
    // MOVIMIENTOS COSTE 5 - SECUNDARIOS
    // ============================================================

    "giro-fuego-hooh": {
        nombre: "Giro Fuego Ho-Oh",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Giro Fuego Ho-Oh",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Giro Fuego Ho-Oh', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.ORANGE, icono: 'mov:Giro Fuego Ho-Oh', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa GIRO FUEGO HO-OH!`);
            // "gran escudo" = 100% de HP máx
            const escudo = Math.floor(atacante.maxHp * 1.00);
            if (escudo > 0) {
                window.EscudosEsfera?.fuente(atacante, "goldfire");
                atacante.escudoActual = (atacante.escudoActual || 0) + escudo;
                if (typeof actualizarEscudoVisual === 'function') actualizarEscudoVisual(atacante);
            }
            // ❄️ Durante 3 s comparte el 70% del daño recibido por los aliados.
            atacante._giroFuegoHasta = performance.now() + 3000;
            const fxGiro = window.vfxFamilias?.start('hooh-giro', atacante, null, [], {});
            if (escudo > 0) window.EstadosNombreCombate?.registrar(atacante,'escudo-agua',Infinity);
            window.EstadosNombreCombate?.registrar(atacante,'proteccion-hooh',3000);
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Giro Fuego Ho-Oh', 0.4);
            // Daño base 225% de Ataque; el factor de estrellas de la descripción
            // lo eleva a 2250% a 3★ y lo reparte en 3 ticks (1/seg).
            const DURACION = 3;
            const dañoTotal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.25));
            const dañoPorTick = Math.max(1, Math.floor(dañoTotal / DURACION));
            for (let i = 0; i < DURACION; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                    const or = movObtenerPosicionGlobal(atacante);
                    const enemigosCercanos = [];
                    if (or) {
                        for (const c of movCasillasEnArea(or, 1)) {
                            const u = movUnidadEnPosicion(c, enemigosVivos);
                            if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                        }
                    }
                    for (const enemigo of enemigosCercanos) {
                        if (enemigo.hp <= 0 || enemigo.muerto) continue;
                        if (!window.vfxFamilias?.start('hooh-impacto', atacante, enemigo, [], {}) && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.ORANGE, icono: 'mov:Giro Fuego Ho-Oh', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                        movAplicarDaño(atacante, enemigo, dañoPorTick, false);
                    }
                }, i * 1000);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!fxGiro && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Giro Fuego Ho-Oh', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1200 }); }, 100);
            return true;
        }
    },

    "psicoonda": {
        nombre: "Psicoonda",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Psicoonda",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Psicoonda', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Psicoonda', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa PSICOONDA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const objetivoPrincipal = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.50));
            // reducir el daño del rival un 20% hasta el final de la ronda
            const dmgOrig = objetivoPrincipal.bonusDamage || 1;
            objetivoPrincipal.bonusDamage = dmgOrig * 0.80;
            objetivoPrincipal.actualizarStats();
            // 70% de reducción de daño para Mewtwo durante ese tiempo (hasta fin de ronda)
            atacante.bonusDamageReduction = (atacante.bonusDamageReduction || 1) * 0.30;
            // megaevolución a Mega-Mewtwo X (hasta el final de la ronda):
            // +30% / +300% Ataque, +100% / +200% Vel. Ataque, +400 / +4000 Def y Def. Esp.
            const nivelMewP = atacante.nivel || 1;
            const atkMegaP = nivelMewP >= 3 ? 4.00 : 1.30;
            const velMegaP = nivelMewP >= 3 ? 3.00 : 2.00;
            const defMegaP = nivelMewP >= 3 ? 4000 : 400;
            atacante.spriteIdAlternativo = "mega-mewtwo-x";
            atacante._teletransporteAtkBonus = atkMegaP;
            atacante._teletransporteSpAtkBonus = 1;        // el original solo aumenta el Ataque
            atacante._teletransporteVelBonus = velMegaP;
            atacante._teletransporteDefBonus = defMegaP;
            atacante._teletransporteSpDefBonus = defMegaP;
            atacante.actualizarStats();
            try {
                if (typeof window.repintarCombateCompleto === 'function') window.repintarCombateCompleto();
                else if (typeof renderizarCombate === 'function') renderizarCombate();
            } catch (e) { }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Psicoonda', 0.4);
            const fx = window.vfxFamilias?.start('mew-onda', atacante, objetivoPrincipal, [], {});
            window.vfxFamilias?.start('mew-defensa', atacante, atacante, [], {origen:atacante});
            window.EstadosNombreCombate?.registrar(objetivoPrincipal,'dano-reducido',Infinity);
            window.EstadosNombreCombate?.registrar(atacante,'proteccion-mew',Infinity);
            if (!fx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(168, 85, 247, 0.95)', 450);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                if (!fx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Psicoonda', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            }, 250);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!fx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Psicoonda', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1200, persistente: false }); }, 100);
            return true;
        }
    },

    "rayo-carga-miraidon": {
        nombre: "Rayo Carga",
        tipo: MOV_TIPO.LINEAL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Rayo Carga",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Rayo Carga', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Rayo Carga', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa RAYO CARGA!`);
            const esJugador = atacante.equipo === 'player';
            const dir = esJugador ? 'derecha' : 'izquierda';
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            let hayEnemigoEnLinea = false;
            if (origen) {
                for (const c of movCasillasEnLinea(origen, dir, 4)) {
                    if (movUnidadEnPosicion(c, enemigosVivos)) { hayEnemigoEnLinea = true; break; }
                }
            }
            if (!hayEnemigoEnLinea) return false;
            const dañoGolpe = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.35));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Rayo Carga', 0.4);
            // "Usa continuamente Rayo Carga en línea recta hacia adelante hasta que
            // el objetivo actual sea eliminado; entonces el movimiento se detiene."
            function disparar() {
                if (window.statsCombateEnVivo && window.statsCombateEnVivo.activo === false) return;
                if (atacante.hp <= 0 || atacante.muerto) return;
                const origenAhora = movObtenerPosicionGlobal(atacante);
                if (!origenAhora) return;
                const enemigosAhora = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                const enemigosEnLinea = [];
                for (const c of movCasillasEnLinea(origenAhora, dir, 4)) {
                    const u = movUnidadEnPosicion(c, enemigosAhora);
                    if (u && !enemigosEnLinea.includes(u)) enemigosEnLinea.push(u);
                }
                if (enemigosEnLinea.length === 0) return;
                enemigosEnLinea.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                const objetivoActual = enemigosEnLinea[0];
                if (!objetivoActual || objetivoActual.hp <= 0 || objetivoActual.muerto) return;
                // Un único haz por pulso, con impactos en todos los objetivos reales.
                const objetivoFinal = enemigosEnLinea[enemigosEnLinea.length - 1];
                const fx = window.vfxFamilias?.start('mira-rayo', atacante, objetivoFinal, enemigosEnLinea, {});
                for (const enemigo of enemigosEnLinea) {
                    if (enemigo.hp <= 0 || enemigo.muerto) continue;
                    if (!fx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(96, 166, 239, 0.95)', 300);
                    if (!fx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Rayo Carga', intensidad: 'soft', sizeIcono: 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, enemigo, dañoGolpe, false);
                }
                if (objetivoActual.hp <= 0 || objetivoActual.muerto) return;
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(disparar, 400);
            }
            disparar();
            return true;
        }
    }
});

