// ============================================================
// MOVIMIENTOS - REGISTRO PARTE 2
// ============================================================

Object.assign(MOVIMIENTOS_REGISTRO, {
        "hoja-afilada": {
        nombre: "Hoja Afilada",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Hoja Afilada",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GREEN, shape: null, icono: 'mov:Hoja Afilada@leafeon', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Afilada@leafeon', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🍃 ${atacante.pokemon.nombre} usa HOJA AFILADA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            
            const animada = window.vfxFamilias?.start('hoja-afilada', atacante, objetivoPrincipal);
            const escudo = Math.floor((atacante.ataque || 0) * 3.50);
            if (escudo > 0) {
                aplicarEscudoConFade(atacante, escudo);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Afilada', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000 }); }, 150);
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hoja Afilada', 0.4);
            if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(74, 222, 128, 0.95)', 450);
            const NUM_HOJAS = 5;
            const DAÑO_HOJA = 0.30;
            let dañoTotalIda = 0;
            for (let i = 0; i < NUM_HOJAS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    const dañoHoja = Math.max(1, Math.floor((atacante.ataque || 0) * DAÑO_HOJA));
                    dañoTotalIda += dañoHoja;
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Afilada', intensidad: 'soft', sizeIcono: 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoPrincipal, dañoHoja, false);
                }, i * 100);
            }
            const tiempoVuelta = NUM_HOJAS * 100 + 300;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(objetivoPrincipal, atacante, 'rgba(134, 239, 172, 0.95)', 400);
                for (let i = 0; i < NUM_HOJAS; i++) {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                        const dañoHojaVuelta = Math.max(1, Math.floor((atacante.ataque || 0) * DAÑO_HOJA));
                        if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Afilada', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        movAplicarDaño(atacante, objetivoPrincipal, dañoHojaVuelta, false);
                    }, i * 100);
                }
            }, tiempoVuelta);
            return true;
        }
    },

    "velocidad-extrema": {
        nombre: "Velocidad Extrema",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 99,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Velocidad Extrema",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.WHITE, shape: null, icono: 'mov:Velocidad Extrema', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:Velocidad Extrema', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💨 ${atacante.pokemon.nombre} usa VELOCIDAD EXTREMA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Velocidad Extrema', 0.4);
            enemigosVivos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const animada = window.vfxFamilias?.start('velocidad-extrema', atacante, enemigo);
                    if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(255, 255, 255, 0.95)', 350);
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.WHITE, icono: 'mov:Velocidad Extrema', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600 });
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoFinal, false);

                    // 🥊 Cada golpe también cuenta como ataque básico:
                    // - Velocidad de Ataque por básico (sinergia Lucha)
                    // - Carga de la definitiva (Ataque Óseo)
                    if (atacante.hp > 0 && !atacante.muerto) {
                        if (atacante.attackSpeedPerBasic > 0) {
                            atacante.bonusAttackSpeed += atacante.attackSpeedPerBasic;
                            atacante.actualizarStats();
                        }
                        const ultiDataVE = window.ULTIS_POKEMON && window.ULTIS_POKEMON[atacante.pokemon.nombre];
                        if (atacante.tieneDiscoUlti && ultiDataVE && ultiDataVE.carga && !ultiDataVE.esDeInicio) {
                            atacante.ultiCarga = Math.min((atacante.ultiCarga || 0) + 1, ultiDataVE.carga);
                            if (atacante.ultiCarga >= ultiDataVE.carga) atacante.ultiLista = true;
                        }
                    }
                }, idx * 150);
            });
            const tiempoTotal = enemigosVivos.length * 150 + 200;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp > 0 && !atacante.muerto) {
                    const curacion = Math.floor((atacante.ataque || 0) * 0.40);
                    if (curacion > 0) {
                        if (typeof movCurar === 'function') movCurar(atacante, curacion);
                        else atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                        if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000 });
                    }
                }
            }, tiempoTotal);
            return true;
        }
    },

    "cambiafuerza": {
        nombre: "Cambiafuerza",
        tipo: MOV_TIPO.LINEAL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Cambiafuerza",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Cambiafuerza', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Cambiafuerza', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa CAMBIAFUERZA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // 🔗 Se enlaza al oponente actual si está a rango 1; si no, el más cercano a rango 1
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            const animada = window.vfxFamilias?.start('cambiafuerza', atacante, objetivoPrincipal);
            const dañoPorGolpe = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.12));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Cambiafuerza', 0.4);
            if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(168, 85, 247, 0.95)', 500);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Cambiafuerza', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            const NUM_GOLPES = 6;
            const REDUCCION_ENERGIA = 2;
            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Cambiafuerza', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoPrincipal, dañoPorGolpe, false);
                    if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                        const energiaAntes = objetivoPrincipal.energy || 0;
                        objetivoPrincipal.energy = Math.max(0, energiaAntes - REDUCCION_ENERGIA);
                        window.EstadosNombreCombate?.energia(objetivoPrincipal,energiaAntes-objetivoPrincipal.energy);
                    }
                }, i * 200);
            }
            const tiempoTotal = NUM_GOLPES * 200 + 200;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (atacante.hp > 0 && !atacante.muerto) {
                    const curacion = Math.floor((atacante.ataqueEspecial || 0) * 1.00);
                    if (curacion > 0) {
                        const vidaAntes = atacante.hp;
                        if (typeof movCurar === 'function') movCurar(atacante, curacion);
                        else atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                        if (!(atacante.hp > vidaAntes && window.vfxFamilias?.start('cambiafuerza-curacion', atacante, null)) && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000 });
                    }
                }
            }, tiempoTotal);
            return true;
        }
    },

    "sombra-vil": {
        nombre: "Sombra Vil",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Sombra Vil",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Sombra Vil', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Sombra Vil', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`👻 ${atacante.pokemon.nombre} usa SOMBRA VIL!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            // 🎯 Al oponente MÁS CERCANO a rango 4 (en empate, el objetivo actual)
            let objetivoPrincipal = null;
            let mejorDistSV = Infinity;
            for (const e of candidatos) {
                const d = movDistanciaChebyshev(atacante, e);
                if (d < mejorDistSV || (d === mejorDistSV && e === objetivo)) { mejorDistSV = d; objetivoPrincipal = e; }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Sombra Vil', 0.4);
            const vfxSV = window.vfxFamilias?.start('sombra-vil', atacante, objetivoPrincipal);
            if (!vfxSV && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(147, 51, 234, 0.95)', 500);
            if (!vfxSV) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Sombra Vil', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 250);
            movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);

            if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                // 🔻 -20% Defensa y Def. Esp. durante 8 segundos (con escudo roto)
                if (typeof movAplicarReduccionDefensas === 'function') {
                    movAplicarReduccionDefensas(objetivoPrincipal, 0.20, 8);
                }
                // Icono persistente de Sombra Vil mientras dura el debuff
                if (!vfxSV) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(objetivoPrincipal, {
                            color: MOV_COLOR.PURPLE,
                            icono: 'mov:Sombra Vil',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 8000,
                            persistente: true,
                            pulso: true,
                            claseExtra: 'icon-shadow'
                        });
                    }
                }, 400);
            }
            return true;
        }
    },

    "ascuas": {
        nombre: "Ascuas",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Ascuas",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Ascuas', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:Ascuas', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa ASCUAS!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Ascuas', 0.4);
            const vfxAsc = window.vfxFamilias?.start('ascuas-scorbunny', atacante, objetivoPrincipal);
            if (!vfxAsc && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(251, 146, 60, 0.95)', 300);
            if (!vfxAsc && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.ORANGE, icono: 'mov:Ascuas', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600 });
            movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            return true;
        }
    },

    "hidrobomba": {
        nombre: "Hidrobomba",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO_EN_LINEA,
        sonido: "Hidrobomba",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Hidrobomba', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Hidrobomba', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💧 ${atacante.pokemon.nombre} usa HIDROBOMBA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            let objetivoPrincipal = null;
            // 🎯 "El oponente de enfrente": casilla de delante según el lado (derecha jugador / izquierda enemigo)
            const deltaColHB = (atacante.equipo === 'player') ? +1 : -1;
            const colsMaxHB = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const colDelanteHB = origen.col + deltaColHB;
            if (colDelanteHB >= 0 && colDelanteHB < colsMaxHB) {
                const uDelante = movUnidadEnPosicion({ fila: origen.fila, col: colDelanteHB }, enemigosVivos);
                if (uDelante && uDelante.hp > 0 && !uDelante.muerto) objetivoPrincipal = uDelante;
            }
            if (!objetivoPrincipal) {
                const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
                if (candidatos.length === 0) return false;
                let prioridadHB = null;
                if (objetivo && candidatos.includes(objetivo)) prioridadHB = objetivo;
                else {
                    candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                    prioridadHB = candidatos[0];
                }
                objetivoPrincipal = prioridadHB;
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.68));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidrobomba', 0.4);
            const vfxHB = window.vfxFamilias?.start('hidrobomba-squirtle', atacante, objetivoPrincipal);
            if (!vfxHB && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(59, 130, 246, 0.95)', 450);
            if (!vfxHB) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.BLUE, icono: 'mov:Hidrobomba', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 250);
            movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                if (!objetivoPrincipal.inmuneImpedimentos) {
                    movAplicarSlow(objetivoPrincipal, 1.00, 1.5, '(Inmovilizado por Hidrobomba)');
                    const vfxInmov = window.vfxFamilias?.start('hidrobomba-inmovilizado', atacante, objetivoPrincipal);
                    if (!vfxInmov && !vfxHB) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.BLUE, icono: 'mov:Hidrobomba', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1500, persistente: true, pulso: true, claseExtra: 'icon-water' }); }, 400);
                }
            }
            return true;
        }
    },

    "martillo-hielo": {
        nombre: "Martillo Hielo",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Martillo Hielo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Martillo Hielo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Martillo Hielo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔨 ${atacante.pokemon.nombre} usa MARTILLO HIELO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // 🎯 Objetivo actual si está a rango 1; si no, el más cercano a rango 1
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            const origenObjetivo = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnArea = [objetivoPrincipal];
            if (origenObjetivo) {
                const casillasArea = movCasillasEnArea(origenObjetivo, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Martillo Hielo', 0.4);
            const vfxMartillo = window.vfxFamilias?.start('martillo-hielo', atacante, objetivoPrincipal);
            if (!vfxMartillo && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(34, 211, 238, 0.95)', 450);
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxImpacto = window.vfxFamilias?.start('martillo-hielo-impacto', atacante, enemigo);
                    if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Martillo Hielo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    if (enemigo.hp > 0 && !enemigo.muerto) {
                        if (!enemigo.inmuneImpedimentos) {
                            movAplicarSlow(enemigo, 0.20, 3, '(Martillo Hielo)');
                            // ❄️ Evita la recuperación de la barra de movimientos (energía) durante 3s
                            enemigo._sinRecuperacionEnergiaHasta = performance.now() + 3000;
                            const vfxEstado = window.vfxFamilias?.start('martillo-hielo-estado', atacante, enemigo);
                            if (!vfxEstado && !vfxImpacto) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Martillo Hielo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 3000, persistente: true, pulso: true, claseExtra: 'icon-frost' }); }, 300);
                        }
                    }
                }, idx * 100);
            });
            if (!vfxMartillo) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.CYAN, icono: 'mov:Martillo Hielo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 900 }); }, 100);
            return true;
        }
    },

    "alarido": {
        nombre: "Alarido",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Alarido",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Alarido', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Alarido', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌙 ${atacante.pokemon.nombre} usa ALARIDO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;

            const escudo = Math.floor((atacante.ataque || 0) * 9.00);
            if (escudo > 0) {
                aplicarEscudoConFade(atacante, escudo);
                const vfxEscudo = window.vfxFamilias?.start('umbreon-escudo', atacante, null);
                window.EstadosNombreCombate?.registrar(atacante,'escudo-umbreon',3000);
                if (!vfxEscudo) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, {
                            color: MOV_COLOR.GRAY,
                            icono: 'mov:Alarido',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 1000
                        });
                    }
                }, 150);
            }

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Alarido', 0.4);
            const enemigosEnArea = [];
            const casillasArea = movCasillasEnArea(origen, 1);
            for (let c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
            }
            window.vfxFamilias?.start('alarido-umbreon', atacante, null, [], {area:casillasArea});
            if (enemigosEnArea.length === 0) return true;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 0.138));
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxAlarido = window.vfxFamilias?.start('alarido-impacto', atacante, enemigo);
                    if (!vfxAlarido && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(107, 114, 128, 0.95)', 400);
                    if (!vfxAlarido && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Alarido', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, idx * 100);
            });
            return true;
        }
    },

    "ventisca": {
        nombre: "Ventisca",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Ventisca",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Ventisca', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Ventisca', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`❄️ ${atacante.pokemon.nombre} usa VENTISCA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal1 = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));
            const dañoFinal2 = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.40));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Ventisca', 0.4);
            const vfxVentisca = window.vfxFamilias?.start('ventisca-vulpix', atacante, objetivoPrincipal);
            if (!vfxVentisca && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(34, 211, 238, 0.95)', 500);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                const vfxImpacto = window.vfxFamilias?.start('ventisca-vulpix-impacto', atacante, objetivoPrincipal);
                if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.CYAN, icono: 'mov:Ventisca', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoFinal1, false);
                if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                    const origenObj = movObtenerPosicionGlobal(objetivoPrincipal);
                    if (origenObj) {
                        const origenAtk = movObtenerPosicionGlobal(atacante);
                        if (origenAtk) {
                            const dFila = Math.sign(origenObj.fila - origenAtk.fila);
                            const dCol = Math.sign(origenObj.col - origenAtk.col);
                            let nuevaFila = origenObj.fila;
                            let nuevaCol = origenObj.col;
                            if (Math.abs(origenObj.fila - origenAtk.fila) >= Math.abs(origenObj.col - origenAtk.col)) nuevaFila = origenObj.fila + dFila;
                            else nuevaCol = origenObj.col + dCol;
                            if (nuevaFila >= 0 && nuevaFila < FILAS_ARENA && nuevaCol >= 0 && nuevaCol < COLUMNAS_GLOBALES) {
                                const ocupada = contexto.enemigos.some(e => { if (e === objetivoPrincipal || !e || e.hp <= 0 || e.muerto) return false; const pe = movObtenerPosicionGlobal(e); return pe && pe.fila === nuevaFila && pe.col === nuevaCol; });
                                const ocupadaAliado = (contexto.aliados || []).some(a => { if (!a || a.hp <= 0 || a.muerto) return false; const pa = movObtenerPosicionGlobal(a); return pa && pa.fila === nuevaFila && pa.col === nuevaCol; });
                                if (!ocupada && !ocupadaAliado) {
                                    const anclaEmpuje = window.vfxFamilias?.capturarPosicion?.(objetivoPrincipal);
                                    movSetPosicionGlobal(objetivoPrincipal, nuevaFila, nuevaCol);
                                    objetivoPrincipal._knockbackUntil = performance.now() + 1500;
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                    const vfxEmpuje = anclaEmpuje && window.vfxFamilias?.start('ventisca-vulpix-empuje', atacante, objetivoPrincipal, [], {anchor:anclaEmpuje});
                                    if (!vfxEmpuje && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(objetivoPrincipal);
                                }
                            }
                        }
                    }
                }
            }, 250);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                const posDestino = movObtenerPosicionGlobal(objetivoPrincipal);
                if (!posDestino) return;
                const casillasTormenta = movCasillasEnArea(posDestino, 1);
                const vfxTormenta = window.vfxFamilias?.start('ventisca-vulpix-tormenta', atacante, objetivoPrincipal, [], {area:[posDestino,...casillasTormenta]});
                if (!vfxTormenta && typeof movMarcarCasillaGlobal === 'function') movMarcarCasillaGlobal(posDestino.fila, posDestino.col, { duracionMs: 2400 });
                if (!vfxTormenta && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.CYAN, icono: 'mov:Ventisca', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1200 });
                const enemigosEnTormenta = [objetivoPrincipal];
                for (let c of casillasTormenta) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnTormenta.includes(u)) enemigosEnTormenta.push(u);
                }
                enemigosEnTormenta.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const vfxNieve = window.vfxFamilias?.start('ventisca-vulpix-impacto', atacante, enemigo);
                        if (!vfxNieve && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Ventisca', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        movAplicarDaño(atacante, enemigo, dañoFinal2, false);
                    }, idx * 100);
                });
            }, 600);
            return true;
        }
    },

    "voltiocambio": {
        nombre: "Voltiocambio",
        tipo: MOV_TIPO.GLOBAL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_LEJANO,
        sonido: "Voltiocambio",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Voltiocambio', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa VOLTIOCAMBIO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            candidatos.sort((a, b) => movDistanciaChebyshev(atacante, b) - movDistanciaChebyshev(atacante, a));
            const objetivoPrincipal = candidatos[0];
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.00));

            // 🧭 Enemigos en el camino (línea) desde Zeraora hasta el oponente más lejano
            const posAtkVC = movObtenerPosicionGlobal(atacante);
            const posObjVC = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnCamino = [];
            if (posAtkVC && posObjVC) {
                const rutaVC = [];
                let f = posAtkVC.fila, c = posAtkVC.col;
                let guardVC = 0;
                while ((f !== posObjVC.fila || c !== posObjVC.col) && guardVC++ < 16) {
                    const df = posObjVC.fila - f;
                    const dc = posObjVC.col - c;
                    if (Math.abs(df) >= Math.abs(dc) && df !== 0) f += Math.sign(df);
                    else if (dc !== 0) c += Math.sign(dc);
                    else if (df !== 0) f += Math.sign(df);
                    rutaVC.push({ fila: f, col: c });
                }
                for (const celda of rutaVC) {
                    const u = movUnidadEnPosicion(celda, enemigosVivos);
                    if (u && u.hp > 0 && !u.muerto && !enemigosEnCamino.includes(u)) enemigosEnCamino.push(u);
                }
            }
            if (!enemigosEnCamino.includes(objetivoPrincipal) && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) enemigosEnCamino.push(objetivoPrincipal);

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Voltiocambio', 0.4);
            const anclaVC = window.vfxFamilias?.capturarPosicion?.(atacante);

            // 🏃 Se coloca detrás del oponente más lejano y luego regresa
            const filasMaxVC = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxVC = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            let seMovioVC = false;
            if (posAtkVC && posObjVC) {
                const ocupadaVC = (fila, col) => {
                    if (fila < 0 || fila >= filasMaxVC || col < 0 || col >= colsMaxVC) return true;
                    const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                    for (const u of todas) {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === fila && pu.col === col) return true;
                    }
                    return false;
                };
                const dfVC = Math.sign(posObjVC.fila - posAtkVC.fila);
                const dcVC = Math.sign(posObjVC.col - posAtkVC.col);
                const opcionesVC = [];
                if (dfVC !== 0 || dcVC !== 0) {
                    opcionesVC.push({ fila: posObjVC.fila + dfVC, col: posObjVC.col + dcVC });
                    if (Math.abs(posObjVC.fila - posAtkVC.fila) >= Math.abs(posObjVC.col - posAtkVC.col)) {
                        if (dfVC !== 0) opcionesVC.push({ fila: posObjVC.fila + dfVC, col: posObjVC.col });
                        if (dcVC !== 0) opcionesVC.push({ fila: posObjVC.fila, col: posObjVC.col + dcVC });
                    } else {
                        if (dcVC !== 0) opcionesVC.push({ fila: posObjVC.fila, col: posObjVC.col + dcVC });
                        if (dfVC !== 0) opcionesVC.push({ fila: posObjVC.fila + dfVC, col: posObjVC.col });
                    }
                }
                for (let d1 = -1; d1 <= 1; d1++) {
                    for (let d2 = -1; d2 <= 1; d2++) {
                        if (d1 === 0 && d2 === 0) continue;
                        opcionesVC.push({ fila: posObjVC.fila + d1, col: posObjVC.col + d2 });
                    }
                }
                let destinoVC = null;
                for (const c of opcionesVC) {
                    if (c.fila === posAtkVC.fila && c.col === posAtkVC.col) continue;
                    if (!ocupadaVC(c.fila, c.col)) { destinoVC = c; break; }
                }
                if (destinoVC) {
                    movSetPosicionGlobal(atacante, destinoVC.fila, destinoVC.col, objetivoPrincipal);
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                    seMovioVC = true;
                }
            }

            const vfxVC = window.vfxFamilias?.start('voltiocambio-ida', atacante, objetivoPrincipal, [], {anchor:anclaVC,moved:seMovioVC&&!!anclaVC});
            if (!vfxVC && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(250, 204, 21, 0.95)', 450);
            if (!vfxVC) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);

            let golpesConectados = 0;
            enemigosEnCamino.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxImpactoVC = window.vfxFamilias?.start('voltiocambio-impacto', atacante, enemigo);
                    if (!vfxImpactoVC && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(250, 204, 21, 0.85)', 300);
                    if (!vfxImpactoVC && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600 });
                    const dañoRealVC = movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    if (dañoRealVC > 0) golpesConectados++;
                    if (!vfxImpactoVC && enemigo.hp > 0 && !enemigo.muerto) {
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000, persistente: true, pulso: true, claseExtra: 'icon-spark' }); }, 250);
                    }
                }, idx * 100);
            });
            const tiempoTotal = enemigosEnCamino.length * 100 + 200;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                // ↩️ Regresa a su posición original
                if (seMovioVC && posAtkVC && atacante && atacante.hp > 0 && !atacante.muerto) {
                    const ocupadaVueltaVC = [...(contexto.enemigos || []), ...(contexto.aliados || [])].some(u => {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                        const pu = movObtenerPosicionGlobal(u);
                        return pu && pu.fila === posAtkVC.fila && pu.col === posAtkVC.col;
                    });
                    if (!ocupadaVueltaVC) {
                        const anclaVueltaVC = window.vfxFamilias?.capturarPosicion?.(atacante);
                        movSetPosicionGlobal(atacante, posAtkVC.fila, posAtkVC.col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        if (anclaVueltaVC) window.vfxFamilias?.start('voltiocambio-vuelta', atacante, null, [], {anchor:anclaVueltaVC,moved:true});
                    }
                }
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                if (golpesConectados === 0) return;
                const bonusTotal = golpesConectados * 0.10;
                atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) * (1 + bonusTotal);
                atacante.actualizarStats();
                window.EstadosNombreCombate?.registrar(atacante, 'acelerado', 5000);
                const vfxAceleradoVC = window.vfxFamilias?.start('voltiocambio-acelerado', atacante);
                if (!vfxAceleradoVC && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio', intensidad: 'soft', sizeIcono: 'small', duracionMs: 5000, persistente: true, pulso: true, claseExtra: 'icon-haste' });
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!atacante) return; atacante.bonusAttackSpeed = (atacante.bonusAttackSpeed || 1) / (1 + bonusTotal); atacante.actualizarStats(); }, 5000);
            }, tiempoTotal);
            return true;
        }
    },

    "tajo-umbrio": {
        nombre: "Tajo Umbrío",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Tajo Umbrío",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Tajo Umbrío', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Tajo Umbrío', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌑 ${atacante.pokemon.nombre} usa TAJO UMBRÍO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            candidatos.sort((a, b) => {
                const d = movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b);
                if (d !== 0) return d;
                if (a === objetivo) return -1;
                if (b === objetivo) return 1;
                return 0;
            });
            const objetivoPrincipal = candidatos[0];
            if (typeof orientarUnidadCombate === 'function') orientarUnidadCombate(atacante, objetivoPrincipal);
            const dañoFinal1 = Math.max(1, Math.floor((atacante.ataque || 0) * 2.00));
            const dañoFinal2 = Math.max(1, Math.floor((atacante.ataque || 0) * 2.20));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Tajo Umbrío', 0.4);


            // 1) Tajo en arco → golpea a los oponentes alrededor de Absol (radio 1)
            const posAtk = movObtenerPosicionGlobal(atacante);
            const enemigosArco = [];
            const areaArco = posAtk ? movCasillasEnArea(posAtk, 1) : [];
            if (posAtk) {
                const casillasArco = areaArco;
                for (let c of casillasArco) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosArco.includes(u)) enemigosArco.push(u);
                }
            }
            if (!enemigosArco.includes(objetivoPrincipal)) enemigosArco.push(objetivoPrincipal);
            const vfxArco = window.vfxFamilias?.start('tajo-umbrio-arco', atacante, objetivoPrincipal, enemigosArco, {area:areaArco});
            if (!vfxArco) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GRAY, icono: 'mov:Tajo Umbrío', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            enemigosArco.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const vfxImpacto = window.vfxFamilias?.start('tajo-umbrio-impacto', atacante, enemigo);
                    if (!vfxImpacto && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(75, 85, 99, 0.95)', 400);
                    if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Tajo Umbrío', intensidad: idx === 0 ? 'strong' : 'soft', sizeIcono: idx === 0 ? 'large' : 'small', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal1, false);
                }, 200 + idx * 80);
            });

            // 2) Se desplaza detrás del oponente más cercano y golpea a los rivales en su camino (incluido el objetivo)
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            let destino = null;
            if (posAtk && posObj) {
                const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
                const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
                const ocupada = (fila, col) => {
                    if (fila < 0 || fila >= filasMax || col < 0 || col >= colsMax) return true;
                    const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                    for (const u of todas) {
                        if (!u || u === atacante || u === objetivoPrincipal || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === fila && pu.col === col) return true;
                    }
                    return false;
                };
                const df = Math.sign(posObj.fila - posAtk.fila);
                const dc = Math.sign(posObj.col - posAtk.col);
                const opciones = [];
                if (df !== 0 || dc !== 0) {
                    opciones.push({ fila: posObj.fila + df, col: posObj.col + dc });
                    if (Math.abs(posObj.fila - posAtk.fila) >= Math.abs(posObj.col - posAtk.col)) {
                        if (df !== 0) opciones.push({ fila: posObj.fila + df, col: posObj.col });
                        if (dc !== 0) opciones.push({ fila: posObj.fila, col: posObj.col + dc });
                    } else {
                        if (dc !== 0) opciones.push({ fila: posObj.fila, col: posObj.col + dc });
                        if (df !== 0) opciones.push({ fila: posObj.fila + df, col: posObj.col });
                    }
                }
                for (let d1 = -1; d1 <= 1; d1++) {
                    for (let d2 = -1; d2 <= 1; d2++) {
                        if (d1 === 0 && d2 === 0) continue;
                        opciones.push({ fila: posObj.fila + d1, col: posObj.col + d2 });
                    }
                }
                for (const c of opciones) {
                    if (c.fila === posAtk.fila && c.col === posAtk.col) continue;
                    if (!ocupada(c.fila, c.col)) { destino = c; break; }
                }
            }
            const enemigosEnCamino = [];
            if (posAtk && destino) {
                let f = posAtk.fila, c = posAtk.col, guard = 0;
                while ((f !== destino.fila || c !== destino.col) && guard++ < 16) {
                    const df = destino.fila - f;
                    const dc = destino.col - c;
                    if (Math.abs(df) >= Math.abs(dc) && df !== 0) f += Math.sign(df);
                    else if (dc !== 0) c += Math.sign(dc);
                    else if (df !== 0) f += Math.sign(df);
                    const u = movUnidadEnPosicion({ fila: f, col: c }, enemigosVivos);
                    if (u && !enemigosEnCamino.includes(u)) enemigosEnCamino.push(u);
                }
            }
            if (!enemigosEnCamino.includes(objetivoPrincipal)) enemigosEnCamino.push(objetivoPrincipal);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                if (!destino) return;
                const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                const ocupadaAhora = todas.some(u => {
                    if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                    const pu = movObtenerPosicionGlobal(u);
                    return pu && pu.fila === destino.fila && pu.col === destino.col;
                });
                if (ocupadaAhora) return;
                const anclaTajo = window.vfxFamilias?.capturarPosicion?.(atacante);
                movSetPosicionGlobal(atacante, destino.fila, destino.col, objetivoPrincipal);
                if (typeof renderizarCombate === 'function') renderizarCombate();
                const vfxTajo = anclaTajo && window.vfxFamilias?.start('tajo-umbrio-desplazamiento', atacante, objetivoPrincipal, [], {anchor:anclaTajo,moved:true});
                if (!vfxTajo && typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(atacante);
            }, 450);
            enemigosEnCamino.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const vfxImpacto2 = window.vfxFamilias?.start('tajo-umbrio-impacto', atacante, enemigo);
                    if (!vfxImpacto2 && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(75, 85, 99, 0.85)', 350);
                    if (!vfxImpacto2 && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Tajo Umbrío', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    movAplicarDaño(atacante, enemigo, dañoFinal2, false);
                }, 450 + idx * 120);
            });

            // 3) Ejecución: elimina a los rivales golpeados con menos del 15% de HP
            const tiempoEjecucion = 450 + enemigosEnCamino.length * 120 + 300;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const golpeados = [...new Set([...enemigosArco, ...enemigosEnCamino])];
                for (let enemigo of golpeados) {
                    if (enemigo.hp <= 0 || enemigo.muerto) continue;
                    const porcentajeHP = enemigo.hp / enemigo.maxHp;
                    if (porcentajeHP < 0.15) {
                        const vfxEjecucion = window.vfxFamilias?.start('absol-ejecucion', atacante, enemigo);
                        if (!vfxEjecucion && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Tajo Umbrío', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1200 });
                        const dañoMortal = enemigo.hp;
                        enemigo.hp = 0;
                        enemigo.muerto = true;
                        enemigo.damageTaken += dañoMortal;
                        atacante.damageDealt += dañoMortal;
                        if (typeof actualizarCopiaEstadisticas === 'function') { actualizarCopiaEstadisticas(atacante, 'damageDealt', dañoMortal); actualizarCopiaEstadisticas(enemigo, 'damageTaken', dañoMortal); }
                        if (typeof obtenerPosicionUnidadActual === 'function') { const pos = obtenerPosicionUnidadActual(enemigo); if (pos && pos.elemento && typeof ocultarUnidadMuerta === 'function') ocultarUnidadMuerta(pos.elemento); }
                    }
                }
            }, tiempoEjecucion);
            return true;
        }
    },

    "senuelo": {
        nombre: "Señuelo",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Señuelo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.WHITE, shape: null, icono: 'mov:Señuelo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PINK, icono: 'mov:Señuelo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`✨ ${atacante.pokemon.nombre} usa SEÑUELO!`);
            // Escudo: 40% de sus HP (120% a 3★)
            const escudo = Math.floor(atacante.maxHp * ((atacante.nivel || 1) >= 3 ? 1.20 : 0.40));
            if (escudo > 0) {
                aplicarEscudoConFade(atacante, escudo);
                window.EstadosNombreCombate?.registrar(atacante, 'escudo-clefable', 3000);
                const vfxEscudo = window.vfxFamilias?.start('senuelo-escudo', atacante);
                if (!vfxEscudo) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.WHITE, icono: 'mov:Señuelo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 1000 }); }, 100);
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Señuelo', 0.4);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const enemigosCercanos = [];
            const origen = movObtenerPosicionGlobal(atacante);
            const areaSenuelo = origen?movCasillasEnArea(origen,1):[];
            const vfxSenuelo = window.vfxFamilias?.start('senuelo-clefable', atacante, null, [], {area:areaSenuelo});
            if (origen) {
                const casillasArea = areaSenuelo;
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                }
            }
            if (enemigosCercanos.length === 0) return true;
            const DURACION_TAUNT = 3;
            enemigosCercanos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    enemigo.taunt = { atacante: atacante, duracion: DURACION_TAUNT, timer: 0 };
                    const vfxProvocado = window.vfxFamilias?.start('senuelo-provocado', atacante, enemigo);
                    if (!vfxProvocado && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(255, 255, 255, 0.95)', 400);
                    if (!vfxProvocado && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PINK, icono: 'mov:Señuelo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    if (!vfxProvocado) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (enemigo.hp > 0 && !enemigo.muerto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PINK, icono: 'mov:Señuelo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 3000, persistente: true, pulso: true, claseExtra: 'icon-taunt' }); }, 300);
                }, idx * 100);
            });
            if (!vfxSenuelo) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PINK, icono: 'mov:Señuelo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 3000, persistente: true, pulso: true, claseExtra: 'icon-taunt' }); }, 400);
            return true;
        }
    },

    "psicocarga": {
        nombre: "Psicocarga",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 3,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Psicocarga",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Psicocarga', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Psicocarga', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa PSICOCARGA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 3);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Psicocarga', 0.4);
            const NUM_ORBES = 5;
            for (let i = 0; i < NUM_ORBES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    const vfxPsico = window.vfxFamilias?.start('psicocarga-espeon', atacante, objetivoPrincipal, [], {phase:i});
                    if (!vfxPsico && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(168, 85, 247, 0.95)', 350);
                    if (!vfxPsico && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Psicocarga', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
                }, i * 120);
            }
            return true;
        }
    },

    "viento-hielo": {
        nombre: "Viento Hielo",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Viento Hielo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Viento Hielo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Viento Hielo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`❄️ ${atacante.pokemon.nombre} usa VIENTO HIELO!`);
            if (typeof atacante.esquirlasHielo !== 'number') atacante.esquirlasHielo = 0;
            const esquirlasAntes = atacante.esquirlasHielo;
            atacante.esquirlasHielo = Math.min(atacante.esquirlasHielo + 2, 8);
            const esquirlasAhora = atacante.esquirlasHielo;
            let vfxViento = false;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfxViento && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.CYAN, icono: 'mov:Viento Hielo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.35));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Viento Hielo', 0.4);
            const NUM_ESQUIRLAS = esquirlasAhora;
            for (let i = 0; i < NUM_ESQUIRLAS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    const vfx = window.vfxFamilias?.start('viento-hielo-glaceon', atacante, objetivoPrincipal);
                    vfxViento = vfxViento || vfx;
                    if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(34, 211, 238, 0.95)', 350);
                    if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.CYAN, icono: 'mov:Viento Hielo', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
                }, i * 100);
            }
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { atacante.esquirlasHielo = 0; }, NUM_ESQUIRLAS * 100 + 200);
            return true;
        }
    },

    "rizo-algodon": {
        nombre: "Rizo Algodón",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Rizo Algodón",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GREEN, shape: null, icono: 'mov:Rizo Algodón', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: 'mov:Rizo Algodón', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌿 ${atacante.pokemon.nombre} usa RIZO ALGODÓN!`);
            
            if (typeof movAsegurarPosicionGlobal === 'function') {
                movAsegurarPosicionGlobal(atacante);
            }
            
            // Escudos: 850% Atq. Esp. a sí mismo (2550% a 3★) y 500% a aliados cercanos (1500% a 3★) durante 4 s
            const esTresEstrellaRA = ((atacante.nivel || 1) >= 3);
            const escudoPropio = Math.floor((atacante.ataqueEspecial || 0) * (esTresEstrellaRA ? 25.50 : 8.50));
            if (escudoPropio > 0) {
                window.EscudosEsfera?.fuente(atacante, "cotton");
                atacante.escudoActual = (atacante.escudoActual || 0) + escudoPropio;
                
                if (!atacante._escudosTemporales) atacante._escudosTemporales = [];
                const escudoEntryPropio = { cantidad: escudoPropio, expira: Date.now() + 4000 };
                atacante._escudosTemporales.push(escudoEntryPropio);
                
                const vfx = window.vfxFamilias?.start('rizo-algodon-escudo', atacante, atacante, [], {origen:atacante,token:escudoEntryPropio});
                window.EstadosNombreCombate?.registrar(atacante,'escudo-algodon',4000);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: 'mov:Rizo Algodón', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
                actualizarEscudoVisual(atacante);
                
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (atacante.hp <= 0 || atacante.muerto) return;
                    const idx = atacante._escudosTemporales.indexOf(escudoEntryPropio);
                    if (idx !== -1) {
                        atacante._escudosTemporales.splice(idx, 1);
                        const eliminado = Math.min(atacante.escudoActual, escudoEntryPropio.cantidad);
                        atacante.escudoActual = Math.max(0, atacante.escudoActual - eliminado);
                        actualizarEscudoVisual(atacante);
                    }
                }, 4000);
            }
            
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Rizo Algodón', 0.4);
            
            const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto && a !== atacante);
            
            if (typeof movAsegurarPosicionGlobal === 'function') {
                aliadosVivos.forEach(movAsegurarPosicionGlobal);
            }
            
            const aliadosCercanos = [];
            const origen = movObtenerPosicionGlobal(atacante);
            
            if (!origen) {
                log(`   ⚠️ No se pudo obtener la posición del atacante`);
                return true;
            }
            
            log(`   📍 Posición origen: fila ${origen.fila}, col ${origen.col}`);
            
            for (let aliado of aliadosVivos) {
                if (!aliado || aliado === atacante) continue;
                
                const pa = { fila: aliado._filaGlobal, col: aliado._colGlobal };
                if (typeof pa.fila !== 'number' || typeof pa.col !== 'number') continue;
                
                const df = Math.abs(pa.fila - origen.fila);
                const dc = Math.abs(pa.col - origen.col);
                
                const esAdyacente = Math.max(df, dc) === 1;
                
                log(`   📍 ${aliado.pokemon.nombre} en (${pa.fila},${pa.col}) → df=${df}, dc=${dc} ${esAdyacente ? '✅ adyacente' : '❌ fuera de rango'}`);
                
                if (esAdyacente) {
                    aliadosCercanos.push(aliado);
                }
            }
            
            if (aliadosCercanos.length === 0) {
                log(`   ⚠️ No hay aliados adyacentes para dar escudo`);
                return true;
            }
            
            const escudoAliado = Math.floor((atacante.ataqueEspecial || 0) * (esTresEstrellaRA ? 15.00 : 5.00));
            if (escudoAliado > 0) {
                aliadosCercanos.forEach((aliado, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (aliado.hp <= 0 || aliado.muerto) return;
                        
                        if (!aliado._escudosTemporales) aliado._escudosTemporales = [];
                        const escudoEntry = { cantidad: escudoAliado, expira: Date.now() + 4000 };
                        aliado._escudosTemporales.push(escudoEntry);
                        
                        window.EscudosEsfera?.fuente(aliado, "cotton");
                        aliado.escudoActual = (aliado.escudoActual || 0) + escudoAliado;
                        
                        const vfx = window.vfxFamilias?.start('rizo-algodon-escudo', atacante, aliado, [], {origen:aliado,token:escudoEntry});
                        window.EstadosNombreCombate?.registrar(aliado,'escudo-algodon',4000);
                        if (!vfx && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, aliado, 'rgba(74, 222, 128, 0.85)', 400);
                        if (!vfx && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(aliado, { color: MOV_COLOR.GREEN, icono: 'mov:Rizo Algodón', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        actualizarEscudoVisual(aliado);
                        
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (aliado.hp <= 0 || aliado.muerto) return;
                            const i = aliado._escudosTemporales.indexOf(escudoEntry);
                            if (i !== -1) {
                                aliado._escudosTemporales.splice(i, 1);
                                const eliminado = Math.min(aliado.escudoActual, escudoEntry.cantidad);
                                aliado.escudoActual = Math.max(0, aliado.escudoActual - eliminado);
                                actualizarEscudoVisual(aliado);
                            }
                        }, 4000);
                    }, idx * 100);
                });
                
                log(`   🛡️ Escudo otorgado a ${aliadosCercanos.length} aliado(s) adyacente(s) (+${escudoAliado} c/u)`);
            }
            
            return true;
        }
    },

    "bomba-lodo": {
        nombre: "Bomba Lodo",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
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
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.60));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Bomba Lodo', 0.4);
            const animacionNueva = window.vfxCombateNuevo?.movimiento('lodo', atacante, objetivoPrincipal);
            if (!animacionNueva && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(126, 34, 206, 0.95)', 500);
            // 🎯 Descripción original: la bomba golpea AL OPONENTE ACTUAL (sin daño en área)
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                if (!animacionNueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.VENOM, icono: 'mov:Bomba Lodo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            }, 0);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                if (!objetivoPrincipal.inmuneImpedimentos) {
                    if (typeof movAplicarVeneno === 'function') movAplicarVeneno(objetivoPrincipal, 20, 5, atacante);
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animacionNueva && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.VENOM, icono: 'mov:Bomba Lodo', intensidad: 'soft', sizeIcono: 'small', duracionMs: 5000, persistente: true, pulso: true, claseExtra: 'icon-poison' }); }, 300);
                }
                // 🔻 -120 Defensa y Def. Esp. (sin duración indicada: dura el resto de la ronda)
                objetivoPrincipal.bonusDefense = (objetivoPrincipal.bonusDefense || 0) - 120;
                objetivoPrincipal.bonusSpDefense = (objetivoPrincipal.bonusSpDefense || 0) - 120;
                if (typeof objetivoPrincipal.actualizarStats === 'function') objetivoPrincipal.actualizarStats();
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage(`🔻 ${objetivoPrincipal.pokemon.nombre} -120 Def y Def.Esp (hasta el final de la ronda)`, 'battle');
                }
                if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(objetivoPrincipal, 600, 'ambos');
            }, 150);
            return true;
        }
    },

    // ========================================================================
    // ===== MOVIMIENTOS SECUNDARIOS COSTE 2 =====
    // ========================================================================

    "giro-rapido": {
        nombre: "Giro Rápido",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Giro Rápido",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Giro Rápido', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Giro Rápido', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`💫 ${atacante.pokemon.nombre} usa GIRO RÁPIDO!`);
            if (atacante.pokemon.nombre === 'Squirtle') return false;
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            // 🛡️ +1500 Def y Def. Esp. durante 5s (sumar/restar para no pisar otros bonus)
            atacante.bonusDefense = (atacante.bonusDefense || 0) + 1500;
            atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) + 1500;
            atacante.actualizarStats();
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!atacante) return; atacante.bonusDefense = (atacante.bonusDefense || 0) - 1500; atacante.bonusSpDefense = (atacante.bonusSpDefense || 0) - 1500; atacante.actualizarStats(); }, 5000);
            const escudo = Math.floor(atacante.maxHp * 0.30);
            if (escudo > 0) {
                aplicarEscudoConFade(atacante, escudo);
            }
            const enemigosEnArea = [];
            const casillasArea = movCasillasEnArea(origen, 1);
            for (let c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
            }
            const vfxGiro = window.vfxFamilias?.start('giro-rapido', atacante, null, enemigosEnArea, {area:casillasArea});
            window.EstadosNombreCombate?.registrar(atacante, 'defensa-giro', 5000);
            window.EstadosNombreCombate?.registrar(atacante, 'giro', 5000);
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Giro Rápido', 0.4);
            if (!vfxGiro && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.CYAN, icono: 'mov:Giro Rápido', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 0.40));
            for (let u of enemigosEnArea) {
                if (!vfxGiro) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(u, { color: MOV_COLOR.CYAN, icono: 'mov:Giro Rápido', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 }); }, 150);
                movAplicarDaño(atacante, u, dañoFinal, false);
            }
            return true;
        }
    },

    "picotazo-veneno": {
        nombre: "Picotazo Veneno",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Picotazo Veneno",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.VENOM, shape: null, icono: 'mov:Picotazo Veneno', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.VENOM, icono: 'mov:Picotazo Veneno', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`☠️ ${atacante.pokemon.nombre} usa PICOTAZO VENENO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Picotazo Veneno', 0.4);
            const objetivos = [];
            const copiaEnemigos = [...enemigosVivos];
            for (let i = 0; i < 3 && copiaEnemigos.length > 0; i++) {
                const idx = Math.floor(Math.random() * copiaEnemigos.length);
                objetivos.push(copiaEnemigos[idx]);
                copiaEnemigos.splice(idx, 1);
            }
            objetivos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const animada = window.vfxFamilias?.start('picotazo-veneno', atacante, enemigo);
                    if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(168, 85, 247, 0.95)', 400);
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.VENOM, icono: 'mov:Picotazo Veneno', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    if (!enemigo.inmuneImpedimentos) {
                        if (typeof movAplicarVeneno === 'function') movAplicarVeneno(enemigo, 30, 5, atacante);
                        // -30% Atk/Atq. Esp. 5s (multiplicar/dividir para no pisar otros cambios)
                        enemigo.bonusAttack = (enemigo.bonusAttack || 1) * 0.70;
                        enemigo.bonusSpAttack = (enemigo.bonusSpAttack || 1) * 0.70;
                        enemigo.actualizarStats();
                        (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                            if (!enemigo) return;
                            enemigo.bonusAttack = (enemigo.bonusAttack || 1) / 0.70;
                            enemigo.bonusSpAttack = (enemigo.bonusSpAttack || 1) / 0.70;
                            enemigo.actualizarStats();
                        }, 5000);
                        if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.VENOM, icono: 'mov:Picotazo Veneno', intensidad: 'soft', sizeIcono: 'small', duracionMs: 5000, persistente: true, pulso: true, claseExtra: 'icon-poison' });
                    }
                }, idx * 250);
            });
            return true;
        }
    },

    "psicocorte": {
        nombre: "Psicocorte",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Psicocorte",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Psicocorte', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Psicocorte', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa PSICOCORTE!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 8);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            
            const animada = window.vfxFamilias?.start('psicocorte', atacante, objetivoPrincipal);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.20));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Psicocorte', 0.4);
            if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(168, 85, 247, 0.95)', 400);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.PURPLE, icono: 'mov:Psicocorte', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 200);
            movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
            if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                // 🔻 -120 Defensa y Def. Esp. (sin duración indicada: dura el resto de la ronda)
                objetivoPrincipal.bonusDefense = (objetivoPrincipal.bonusDefense || 0) - 120;
                objetivoPrincipal.bonusSpDefense = (objetivoPrincipal.bonusSpDefense || 0) - 120;
                objetivoPrincipal.actualizarStats();
                if (typeof mostrarIconoEscudoRoto === 'function') mostrarIconoEscudoRoto(objetivoPrincipal, 600, 'ambos');
            }
            atacante._golpeDoble = true;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Psicocorte', intensidad: 'soft', sizeIcono: 'small', duracionMs: 4000, persistente: true, pulso: true, claseExtra: 'icon-haste' }); }, 300);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (atacante.hp <= 0 || atacante.muerto) return; atacante._golpeDoble = false; }, 4000);
            return true;
        }
    },

    "chuzos": {
        nombre: "Chuzos",
        tipo: MOV_TIPO.AREA,
        alcance: 8,
        area: 1,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Chuzos",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Chuzos', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Chuzos', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`❄️ ${atacante.pokemon.nombre} usa CHUZOS!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const objetivoPrincipal = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];
            if (!objetivoPrincipal) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Chuzos', 0.4);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            if (posObj && typeof movMarcarCasillaGlobal === 'function') movMarcarCasillaGlobal(posObj.fila, posObj.col, { duracionMs: 2000 });
            const enemigosEnArea = [];
            if (posObj) {
                const casillasArea = movCasillasEnArea(posObj, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
                }
            }
            if (!enemigosEnArea.includes(objetivoPrincipal) && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) enemigosEnArea.unshift(objetivoPrincipal);
            
            const animada = window.vfxFamilias?.start('chuzos', atacante, objetivoPrincipal, enemigosEnArea, {area:posObj?movCasillasEnArea(posObj,1):[]});
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Chuzos', intensidad: 'strong', sizeIcono: 'large', duracionMs: 800 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, idx * 100);
            });
            return true;
        }
    },

    "nitrocarga": {
        nombre: "Nitrocarga",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.ALEATORIO,
        sonido: "Nitrocarga",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Nitrocarga', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.ORANGE, icono: 'mov:Nitrocarga', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa NITROCARGA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Nitrocarga', 0.4);
            const copiaEnemigos = [...enemigosVivos];
            const BOLAS = 3;
            for (let i = 0; i < BOLAS; i++) {
                const idx = Math.floor(Math.random() * copiaEnemigos.length);
                const enemigo = copiaEnemigos[idx];
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    
            const animada = window.vfxFamilias?.start('nitrocarga', atacante, enemigo);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.20));
                    if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(251, 146, 60, 0.95)', 350);
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.ORANGE, icono: 'mov:Nitrocarga', intensidad: 'soft', sizeIcono: 'small', duracionMs: 500 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, i * 300);
            }
            // Salto a una casilla adyacente libre (prefiere avanzar hacia el lado rival)
            const atacanteOrig = movObtenerPosicionGlobal(atacante);
            if (atacanteOrig) {
                const dColAdelante = (atacante.equipo === 'player') ? 1 : -1;
                const ocupadaEn = (f, c) => {
                    if (f < 0 || f >= FILAS_ARENA || c < 0 || c >= COLUMNAS_GLOBALES) return true;
                    const enemigoAhi = contexto.enemigos.some(e => { const pe = movObtenerPosicionGlobal(e); return pe && pe.fila === f && pe.col === c; });
                    const aliadoAhi = (contexto.aliados || []).some(a => { const pa = movObtenerPosicionGlobal(a); return pa && pa.fila === f && pa.col === c; });
                    return enemigoAhi || aliadoAhi;
                };
                const candidatos = [
                    { df: 0, dc: dColAdelante },
                    { df: -1, dc: dColAdelante },
                    { df: 1, dc: dColAdelante },
                    { df: -1, dc: 0 },
                    { df: 1, dc: 0 },
                    { df: 0, dc: -dColAdelante },
                    { df: -1, dc: -dColAdelante },
                    { df: 1, dc: -dColAdelante }
                ];
                for (const { df, dc } of candidatos) {
                    const f = atacanteOrig.fila + df;
                    const c = atacanteOrig.col + dc;
                    if (!ocupadaEn(f, c)) {
                        movSetPosicionGlobal(atacante, f, c);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        break;
                    }
                }
            }
            return true;
        }
    },

    "hoja-aguda": {
        nombre: "Hoja Aguda",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Hoja Aguda",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GREEN, shape: null, icono: 'mov:Hoja Aguda', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Aguda', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🍃 ${atacante.pokemon.nombre} usa HOJA AGUDA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // 🎯 Objetivo actual si está a rango 1; si no, el más cercano a rango 1
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            
            const animada = window.vfxFamilias?.start('hoja-aguda', atacante, objetivoPrincipal);
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.80));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hoja Aguda', 0.4);
            if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Aguda', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
            if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(74, 222, 128, 0.95)', 350);

            // 🏃 Salta a la casilla detrás del objetivo actual y gira
            const filasMax = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMax = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posAtk = movObtenerPosicionGlobal(atacante);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            if (posAtk && posObj) {
                const ocupadaEn = (f, c) => {
                    const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                    for (const u of todas) {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                        const pu = movObtenerPosicionGlobal(u);
                        if (pu && pu.fila === f && pu.col === c) return true;
                    }
                    return false;
                };
                const df = Math.sign(posObj.fila - posAtk.fila);
                const dc = Math.sign(posObj.col - posAtk.col);
                const opciones = [];
                if (df !== 0 || dc !== 0) {
                    opciones.push({ fila: posObj.fila + df, col: posObj.col + dc });
                    if (Math.abs(posObj.fila - posAtk.fila) >= Math.abs(posObj.col - posAtk.col)) {
                        if (df !== 0) opciones.push({ fila: posObj.fila + df, col: posObj.col });
                        if (dc !== 0) opciones.push({ fila: posObj.fila, col: posObj.col + dc });
                    } else {
                        if (dc !== 0) opciones.push({ fila: posObj.fila, col: posObj.col + dc });
                        if (df !== 0) opciones.push({ fila: posObj.fila + df, col: posObj.col });
                    }
                }
                let destino = null;
                for (const c of opciones) {
                    if (c.fila < 0 || c.fila >= filasMax || c.col < 0 || c.col >= colsMax) continue;
                    if (c.fila === posAtk.fila && c.col === posAtk.col) continue;
                    if (!ocupadaEn(c.fila, c.col)) { destino = c; break; }
                }
                if (destino) {
                    movSetPosicionGlobal(atacante, destino.fila, destino.col, objetivoPrincipal);
                    if (typeof renderizarCombate === 'function') renderizarCombate();
                }
            }

            // El salto y el giro lateral se dibujan en vfxFamilias; sin rotar el GIF.

            // Golpea a todos los enemigos alrededor de Leafeon tras el salto
            const posFinal = movObtenerPosicionGlobal(atacante);
            const enemigosEnArea = [objetivoPrincipal];
            if (posFinal && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                const casillasArea = movCasillasEnArea(posFinal, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
                }
            }
            if (animada) window.vfxFamilias.retarget('hoja-aguda',atacante,enemigosEnArea,posFinal?movCasillasEnArea(posFinal,1):[]);
            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GREEN, icono: 'mov:Hoja Aguda', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, 150 + idx * 80);
            });
            return true;
        }
    },

    "a-bocajarro": {
        nombre: "A Bocajarro",
        tipo: MOV_TIPO.LINEAL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO_EN_LINEA,
        sonido: "A Bocajarro",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.RED, shape: null, icono: 'mov:A Bocajarro', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.RED, icono: 'mov:A Bocajarro', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`👊 ${atacante.pokemon.nombre} usa A BOCAJARRO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const origenAB = movObtenerPosicionGlobal(atacante);
            if (!origenAB) return false;
            // 👊 Enemigos en frente: cono frontal de rango 1 (columna de delante: arriba-izquierda/recto/abajo-izquierda según lado)
            const esJugadorAB = atacante.equipo === 'player';
            const deltaColAB = esJugadorAB ? +1 : -1;
            const filasMaxAB = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxAB = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const casillasFrente = [
                { fila: origenAB.fila - 1, col: origenAB.col + deltaColAB },
                { fila: origenAB.fila,     col: origenAB.col + deltaColAB },
                { fila: origenAB.fila + 1, col: origenAB.col + deltaColAB }
            ].filter(c => c.fila >= 0 && c.fila < filasMaxAB && c.col >= 0 && c.col < colsMaxAB);
            const enemigosFrente = [];
            for (let c of casillasFrente) {
                if (typeof movUnidadEnPosicion !== 'function') break;
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosFrente.includes(u) && u.hp > 0 && !u.muerto) enemigosFrente.push(u);
            }
            if (enemigosFrente.length === 0) {
                const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
                if (candidatos.length === 0) return false;
                let prioridadAB = null;
                if (objetivo && candidatos.includes(objetivo)) prioridadAB = objetivo;
                else {
                    candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                    prioridadAB = candidatos[0];
                }
                enemigosFrente.push(prioridadAB);
            }
            const animada = window.vfxFamilias?.start('a-bocajarro', atacante, enemigosFrente[0], enemigosFrente, {area:casillasFrente});
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.00));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('A Bocajarro', 0.4);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.RED, icono: 'mov:A Bocajarro', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            enemigosFrente.forEach((enemigo, idx) => {
                if (!animada && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, enemigo, 'rgba(239, 68, 68, 0.95)', 400);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.RED, icono: 'mov:A Bocajarro', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, 200 + idx * 100);
            });
            const curacion = Math.floor((atacante.ataque || 0) * 2.00);
            if (curacion > 0 && atacante.hp > 0 && !atacante.muerto) {
                if (typeof movCurar === 'function') movCurar(atacante, curacion);
                else atacante.hp = Math.min(atacante.maxHp, atacante.hp + curacion);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000 }); }, 250);
            }
            return true;
        }
    },

    "psiquico": {
        nombre: "Psíquico",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Psíquico",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Psíquico', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Psíquico', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔮 ${atacante.pokemon.nombre} usa PSÍQUICO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Psíquico', 0.4);
            const enemigosEnArea = [];
            const casillasArea = movCasillasEnArea(origen, 1);
            for (let c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
            }
            if (enemigosEnArea.length === 0) return false;
            const animada = window.vfxFamilias?.start('psiquico', atacante, enemigosEnArea[0], enemigosEnArea, {area:casillasArea});
            if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: 'mov:Psíquico', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.60));
            for (let u of enemigosEnArea) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (!animada && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(u, { color: MOV_COLOR.PURPLE, icono: 'mov:Psíquico', intensidad: 'strong', sizeIcono: 'large', duracionMs: 800 }); }, 150);
                movAplicarDaño(atacante, u, dañoFinal, false);
                // 💥 Detona el área tras el daño: inmoviliza 1 segundo
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!u || u.hp <= 0 || u.muerto || u.inmuneImpedimentos) return;
                    const inmovilizadoAnimado = window.vfxFamilias?.start('psiquico-inmovilizado', atacante, u);
                    if (!inmovilizadoAnimado && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(u, { color: MOV_COLOR.PURPLE, icono: 'mov:Psíquico', intensidad: 'strong', sizeIcono: 'large', duracionMs: 800 });
                    if (typeof movAplicarSlow === 'function') movAplicarSlow(u, 1.00, 1, '(Inmovilizado por Psíquico)');
                }, 300);
            }
            return true;
        }
    },

    "lluevehojas": {
        nombre: "Lluevehojas",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 8,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_LEJANO,
        sonido: "Lluevehojas",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GREEN, shape: null, icono: 'mov:Lluevehojas', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: 'mov:Lluevehojas', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🍃 ${atacante.pokemon.nombre} usa LLUEVEHOJAS!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            let objetivoPrincipal = null;
            let maxDist = -1;
            for (let e of enemigosVivos) {
                const d = movDistanciaChebyshev(atacante, e);
                if (d > maxDist) { maxDist = d; objetivoPrincipal = e; }
            }
            if (!objetivoPrincipal) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.40));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Lluevehojas', 0.4);
            // 🍃 Enemigos a lo largo del camino (línea) desde el atacante hasta el más lejano
            const posAtkLH = movObtenerPosicionGlobal(atacante);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnCamino = [];
            const rutaLH = [];
            if (posAtkLH && posObj) {
                let f = posAtkLH.fila, c = posAtkLH.col;
                let guardLH = 0;
                while ((f !== posObj.fila || c !== posObj.col) && guardLH++ < 16) {
                    const df = posObj.fila - f;
                    const dc = posObj.col - c;
                    if (Math.abs(df) >= Math.abs(dc) && df !== 0) f += Math.sign(df);
                    else if (dc !== 0) c += Math.sign(dc);
                    else if (df !== 0) f += Math.sign(df);
                    rutaLH.push({ fila: f, col: c });
                }
                for (const celda of rutaLH) {
                    const u = movUnidadEnPosicion(celda, enemigosVivos);
                    if (u && u.hp > 0 && !u.muerto && !enemigosEnCamino.includes(u)) enemigosEnCamino.push(u);
                }
            }
            if (!enemigosEnCamino.includes(objetivoPrincipal) && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) enemigosEnCamino.push(objetivoPrincipal);
            const lista = enemigosEnCamino.length > 0 ? enemigosEnCamino : [objetivoPrincipal];
            const vfxLH = window.vfxFamilias?.start('lluevehojas', atacante, lista[0], lista, {area: rutaLH});
            if (!vfxLH && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(74, 222, 128, 0.95)', 450);
            lista.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    const impactoLH = vfxLH && window.vfxFamilias?.start('lluevehojas-impacto', atacante, enemigo);
                    if (!impactoLH && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GREEN, icono: 'mov:Lluevehojas', intensidad: 'strong', sizeIcono: 'large', duracionMs: 800 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, idx * 120);
            });
            return true;
        }
    },

    "patada-ignea": {
        nombre: "Patada Ígnea",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Patada Ígnea",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Patada Ígnea', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.ORANGE, icono: 'mov:Patada Ígnea', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa PATADA ÍGNEA!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else { candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b)); objetivoPrincipal = candidatos[0]; }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.50));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Patada Ígnea', 0.4);
            const origenVfxPI = window.vfxFamilias?.capturarPosicion?.(atacante);

            // 🏃 Se desplaza hasta una casilla libre adyacente al objetivo
            const filasMaxPI = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxPI = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posOrigPI = movObtenerPosicionGlobal(atacante);
            const posObjPI = movObtenerPosicionGlobal(objetivoPrincipal);
            let seMovioPI = false;
            if (posOrigPI && posObjPI) {
                const yaAdyacentePI = Math.max(Math.abs(posOrigPI.fila - posObjPI.fila), Math.abs(posOrigPI.col - posObjPI.col)) <= 1;
                if (!yaAdyacentePI) {
                    const ocupadaPI = (f, c) => {
                        const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === f && pu.col === c) return true;
                        }
                        return false;
                    };
                    const candidatasPI = [];
                    for (let df = -1; df <= 1; df++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (df === 0 && dc === 0) continue;
                            const f = posObjPI.fila + df;
                            const c = posObjPI.col + dc;
                            if (f < 0 || f >= filasMaxPI || c < 0 || c >= colsMaxPI) continue;
                            if (f === posOrigPI.fila && c === posOrigPI.col) continue;
                            if (!ocupadaPI(f, c)) candidatasPI.push({ fila: f, col: c });
                        }
                    }
                    candidatasPI.sort((a, b) => (Math.abs(a.fila - posOrigPI.fila) + Math.abs(a.col - posOrigPI.col)) - (Math.abs(b.fila - posOrigPI.fila) + Math.abs(b.col - posOrigPI.col)));
                    if (candidatasPI.length > 0) {
                        movSetPosicionGlobal(atacante, candidatasPI[0].fila, candidatasPI[0].col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        seMovioPI = true;
                    }
                }
            }

            const vfxPI = window.vfxFamilias?.start('patada-ignea-entrada', atacante, objetivoPrincipal, [], {anchor: origenVfxPI});
            if (!vfxPI && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(251, 146, 60, 0.95)', 400);

            // 👟 Patada tras el desplazamiento + regreso a la posición original
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (objetivoPrincipal && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                    const impactoPI = window.vfxFamilias?.start('patada-ignea-impacto', atacante, objetivoPrincipal);
                    if (!impactoPI && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.ORANGE, icono: 'mov:Patada Ígnea', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, objetivoPrincipal, dañoFinal, false);
                    if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                        if (typeof movAplicarReduccionDefensas === 'function') movAplicarReduccionDefensas(objetivoPrincipal, 0.25, 5);
                    }
                }
                if (seMovioPI && posOrigPI) {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                        // Volver a la posición original si sigue libre
                        const ocupadaVuelta = [...(contexto.enemigos || []), ...(contexto.aliados || [])].some(u => {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                            const pu = movObtenerPosicionGlobal(u);
                            return pu && pu.fila === posOrigPI.fila && pu.col === posOrigPI.col;
                        });
                        if (!ocupadaVuelta) {
                            const origenVueltaPI = window.vfxFamilias?.capturarPosicion?.(atacante);
                            movSetPosicionGlobal(atacante, posOrigPI.fila, posOrigPI.col, objetivoPrincipal);
                            if (typeof renderizarCombate === 'function') renderizarCombate();
                            if (origenVueltaPI) window.vfxFamilias?.start('patada-ignea-vuelta', atacante, null, [], {anchor: origenVueltaPI});
                        }
                    }, 350);
                }
            }, 250);
            return true;
        }
    },

    "martillo-colosal": {
        nombre: "Martillo Colosal",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Martillo Colosal",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.GRAY, shape: null, icono: 'mov:Martillo Colosal', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GRAY, icono: 'mov:Martillo Colosal', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔨 ${atacante.pokemon.nombre} usa MARTILLO COLOSAL!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // 🎯 Objetivo actual si está a rango 1; si no, el más cercano a rango 1
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            const origenObj = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnArea = [objetivoPrincipal];
            if (origenObj) {
                const casillasArea = movCasillasEnArea(origenObj, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.40));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Martillo Colosal', 0.4);
            const vfxColosal = window.vfxFamilias?.start('martillo-colosal', atacante, objetivoPrincipal);
            if (!vfxColosal && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(107, 114, 128, 0.95)', 450);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const vfxImpacto = window.vfxFamilias?.start('martillo-colosal-impacto', atacante, enemigo);
                        if (!vfxImpacto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.GRAY, icono: 'mov:Martillo Colosal', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    }, idx * 100);
                });
            }, 350);
            return true;
        }
    },

    "mal-de-ojo": {
        nombre: "Mal de Ojo",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Mal de Ojo",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.PURPLE, shape: null, icono: 'mov:Mal de Ojo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.PURPLE, icono: 'mov:Mal de Ojo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`😈 ${atacante.pokemon.nombre} usa MAL DE OJO!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const escudo = Math.floor((atacante.ataque || 0) * 6.50);
            if (escudo > 0) {
                aplicarEscudoConFade(atacante, escudo);
                const vfxEscudo = window.vfxFamilias?.start('umbreon-escudo', atacante, null);
                window.EstadosNombreCombate?.registrar(atacante,'escudo-umbreon',3000);
                if (!vfxEscudo && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.PURPLE, icono: '🛡️', intensidad: 'soft', sizeIcono: 'small', duracionMs: 1000 });
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Mal de Ojo', 0.4);
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosCercanos = [];
            if (origen) {
                const casillasArea = movCasillasEnArea(origen, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u) && u.hp > 0 && !u.muerto) enemigosCercanos.push(u);
                }
            }
            window.vfxFamilias?.start('mal-de-ojo-umbreon', atacante, null, [], {area:origen?movCasillasEnArea(origen,1):[]});
            const DURACION = 3;
            enemigosCercanos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    enemigo.taunt = { atacante: atacante, duracion: DURACION, timer: 0 };
                    if (!enemigo.inmuneImpedimentos) movAplicarSlow(enemigo, 1.00, DURACION, '(Inmovilizado por Mal de Ojo)');
                    const vfxOjo = window.vfxFamilias?.start('mal-de-ojo-impacto', atacante, enemigo);
                    const vfxEstado = window.vfxFamilias?.start('mal-de-ojo-provocado', atacante, enemigo);
                    if (!vfxOjo && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PURPLE, icono: 'mov:Mal de Ojo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                    if (!vfxEstado && !vfxOjo) (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (enemigo.hp > 0 && !enemigo.muerto && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.PURPLE, icono: 'mov:Mal de Ojo', intensidad: 'soft', sizeIcono: 'small', duracionMs: DURACION * 1000, persistente: true, pulso: true, claseExtra: 'icon-taunt' }); }, 300);
                }, idx * 100);
            });
            return true;
        }
    },

    "alud": {
        nombre: "Alud",
        tipo: MOV_TIPO.AREA,
        alcance: 8,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_FUERTE,
        sonido: "Alud",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Alud', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Alud', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`❄️ ${atacante.pokemon.nombre} usa ALUD!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            let objetivoPrincipal = enemigosVivos[0];
            let maxSpAtk = -1;
            for (let e of enemigosVivos) {
                const spAtk = e.ataqueEspecial || 0;
                if (spAtk > maxSpAtk) { maxSpAtk = spAtk; objetivoPrincipal = e; }
            }
            if (!objetivoPrincipal) return false;
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.60));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Alud', 0.4);
            const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
            const vfxAviso = window.vfxFamilias?.start('alud-vulpix-aviso', atacante, objetivoPrincipal);
            if (!vfxAviso && posObj && typeof movMarcarCasillaGlobal === 'function') movMarcarCasillaGlobal(posObj.fila, posObj.col, { duracionMs: 1500 });
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                const origenObj = movObtenerPosicionGlobal(objetivoPrincipal);
                const enemigosEnArea = [];
                if (origenObj) {
                    const casillasArea = movCasillasEnArea(origenObj, 1);
                    window.vfxFamilias?.start('alud-vulpix-caida', atacante, objetivoPrincipal, [], {area:[origenObj,...casillasArea]});
                    for (let c of casillasArea) {
                        const u = movUnidadEnPosicion(c, enemigosVivos);
                        if (u && !enemigosEnArea.includes(u) && u.hp > 0 && !u.muerto) enemigosEnArea.push(u);
                    }
                }
                if (!enemigosEnArea.includes(objetivoPrincipal) && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) enemigosEnArea.unshift(objetivoPrincipal);
                enemigosEnArea.forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (enemigo.hp <= 0 || enemigo.muerto) return;
                        const vfxAlud = window.vfxFamilias?.start('alud-vulpix-impacto', atacante, enemigo);
                        if (!vfxAlud && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.CYAN, icono: 'mov:Alud', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 });
                        movAplicarDaño(atacante, enemigo, dañoFinal, false);
                        if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos) {
                            movAplicarSlow(enemigo, 1.00, 1.5, '(Inmovilizado por Alud)');
                            window.vfxFamilias?.start('alud-vulpix-inmovilizado', atacante, enemigo);
                        }
                    }, idx * 100);
                });
            }, 600);
            return true;
        }
    },

    "voltio-cruel": {
        nombre: "Voltio Cruel",
        tipo: MOV_TIPO.LINEAL,
        alcance: 1,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Voltio Cruel",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Voltio Cruel', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Voltio Cruel', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa VOLTIO CRUEL!`);
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;
            // 🎯 Prioriza al oponente actual si está a rango 1; si no, el más cercano a rango 1
            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 1);
            if (candidatos.length === 0) return false;
            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) objetivoPrincipal = objetivo;
            else {
                candidatos.sort((a, b) => movDistanciaManhattan(atacante, a) - movDistanciaManhattan(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Voltio Cruel', 0.4);
            const NUM_GOLPES = 3;
            const TOTAL = 1.60;
            for (let i = 0; i < NUM_GOLPES; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    const dañoGolpe = Math.max(1, Math.floor((atacante.ataque || 0) * (TOTAL / NUM_GOLPES)));
                    const vfxGolpeVC = window.vfxFamilias?.start('voltio-cruel-golpe', atacante, objetivoPrincipal);
                    if (i===0 && !vfxGolpeVC && typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(250, 204, 21, 0.95)', 400);
                    if (!vfxGolpeVC && typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(objetivoPrincipal, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltio Cruel', intensidad: i === 0 ? 'strong' : 'soft', sizeIcono: i === 0 ? 'large' : 'small', duracionMs: 400 });
                    movAplicarDaño(atacante, objetivoPrincipal, dañoGolpe, false);
                    if (objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                        const energiaAntes = objetivoPrincipal.energy || 0;
                        objetivoPrincipal.energy = Math.max(0, energiaAntes - 4);
                        const energiaReducida = energiaAntes-objetivoPrincipal.energy;
                        window.EstadosNombreCombate?.energia(objetivoPrincipal,energiaReducida);
                        if (energiaReducida > 0) window.vfxFamilias?.start('voltio-cruel-energia', atacante, objetivoPrincipal);
                    }
                }, i * 250);
            }
            return true;
        }
    },

    "hidroariete": {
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
                aplicarEscudoConFade(atacante, escudo);
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(atacante, { color: MOV_COLOR.BLUE, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large', duracionMs: 900 }); }, 100);
            }
            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            const origen = movObtenerPosicionGlobal(atacante);
            const enemigosCercanos = [];
            if (origen) {
                const casillasArea = movCasillasEnArea(origen, 1);
                for (let c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosCercanos.includes(u)) enemigosCercanos.push(u);
                }
            }
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.10));
            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Hidroariete', 0.4);
            enemigosCercanos.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (enemigo.hp <= 0 || enemigo.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.BLUE, icono: 'mov:Hidroariete', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    movAplicarDaño(atacante, enemigo, dañoFinal, false);
                }, idx * 100);
            });
            return true;
        }
    },

    // ============================================================
    // ===== FLAREON (Pokémon Unite) - LLAMARADA (Fire Blast) =====
    // ============================================================
    // Lanza una intensa llamarada al oponente actual que estalla en
    // un área de 1 casilla: quema, ralentiza y reduce la curación.
    // Escala con Ataque (físico).
    // ============================================================
    "llamarada": {
        nombre: "Llamarada",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Llamarada",
        volumenSonido: 0.5,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Llamarada Flareon', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.ORANGE, icono: 'mov:Llamarada Flareon', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa LLAMARADA!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;

            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) {
                objetivoPrincipal = objetivo;
            } else {
                candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            if (!objetivoPrincipal) return false;

            const posObjetivo = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnArea = [objetivoPrincipal];
            if (posObjetivo) {
                const casillasArea = movCasillasEnArea(posObjetivo, 1);
                for (const c of casillasArea) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
                if (typeof movMarcarCasillaConTipo === 'function') {
                    movMarcarCasillaConTipo(posObjetivo.fila, posObjetivo.col, 'Fuego', 900);
                }
            }

            // 180% de Ataque base; el 540% de 3★ lo aplica el factor de estrellas.
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 1.80));
            const dañoQuemadura = Math.max(1, Math.floor((atacante.ataque || 0) * 0.20));

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Llamarada', 0.5);
            if (typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(251, 146, 60, 0.95)', 450);

            enemigosEnArea.forEach((u, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!u || u.hp <= 0 || u.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(u, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Llamarada Flareon',
                            intensidad: idx === 0 ? 'strong' : 'soft',
                            sizeIcono: idx === 0 ? 'large' : 'small',
                            duracionMs: 900
                        });
                    }
                    movAplicarDaño(atacante, u, dañoFinal, false);
                    if (u.hp <= 0 || u.muerto || u.inmuneImpedimentos) return;

                    if (typeof movAplicarQuemadura === 'function') {
                        movAplicarQuemadura(u, dañoQuemadura, 3, atacante);
                    }
                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(u, 0.30, 1.5, '(Ralentizado por Llamarada)');
                    }

                    // Reduce la curación recibida un 30% durante 3 s.
                    const hrPrevia = u.healingReduction || 0;
                    const hrAplicada = Math.max(hrPrevia, 0.30);
                    u.healingReduction = hrAplicada;
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (u && u.hp > 0 && !u.muerto && u.healingReduction === hrAplicada) {
                            u.healingReduction = hrPrevia;
                        }
                    }, 3000);

                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (u.hp <= 0 || u.muerto || typeof movMostrarEfectoVisual !== 'function') return;
                        movMostrarEfectoVisual(u, {
                            color: MOV_COLOR.ORANGE,
                            icono: 'mov:Llamarada Flareon',
                            intensidad: 'soft',
                            sizeIcono: 'small',
                            duracionMs: 3000,
                            persistente: true,
                            pulso: true,
                            claseExtra: 'icon-burn'
                        });
                    }, 400);
                }, idx * 120);
            });

            return true;
        }
    },

    // ============================================================
    // ===== FLAREON (Pokémon Unite) - ENVITE ÍGNEO (Flare Blitz) =====
    // ============================================================
    // Carga envuelto en llamas hacia el objetivo, empuja 1 casilla,
    // quema y daña en un área de 1 casilla a su alrededor. Luego
    // retrocede a su posición original.
    // ============================================================
    "envite-igneo": {
        nombre: "Envite Ígneo",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Envite Ígneo",
        volumenSonido: 0.5,
        efecto: { color: MOV_COLOR.ORANGE, shape: null, icono: 'mov:Envite Ígneo', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.ORANGE, icono: 'mov:Envite Ígneo', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🔥 ${atacante.pokemon.nombre} usa ENVITE ÍGNEO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;

            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) {
                objetivoPrincipal = objetivo;
            } else {
                candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            if (!objetivoPrincipal) return false;

            // 200% de Ataque (el 600% de 3★ lo aplica el factor de estrellas)
            const dañoFinal = Math.max(1, Math.floor((atacante.ataque || 0) * 2.00));
            const dañoQuemadura = Math.max(1, Math.floor((atacante.ataque || 0) * 0.20));

            // 🏃 Se lanza hacia una casilla libre adyacente al objetivo
            const filasMaxEI = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxEI = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posOrigEI = movObtenerPosicionGlobal(atacante);
            const posObjEI = movObtenerPosicionGlobal(objetivoPrincipal);
            let seMovioEI = false;
            if (posOrigEI && posObjEI) {
                const yaAdyacenteEI = Math.max(Math.abs(posOrigEI.fila - posObjEI.fila), Math.abs(posOrigEI.col - posObjEI.col)) <= 1;
                if (!yaAdyacenteEI) {
                    const ocupadaEI = (f, c) => {
                        const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === f && pu.col === c) return true;
                        }
                        return false;
                    };
                    const candidatasEI = [];
                    for (let df = -1; df <= 1; df++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (df === 0 && dc === 0) continue;
                            const f = posObjEI.fila + df;
                            const c = posObjEI.col + dc;
                            if (f < 0 || f >= filasMaxEI || c < 0 || c >= colsMaxEI) continue;
                            if (f === posOrigEI.fila && c === posOrigEI.col) continue;
                            if (!ocupadaEI(f, c)) candidatasEI.push({ fila: f, col: c });
                        }
                    }
                    candidatasEI.sort((a, b) => (Math.abs(a.fila - posOrigEI.fila) + Math.abs(a.col - posOrigEI.col)) - (Math.abs(b.fila - posOrigEI.fila) + Math.abs(b.col - posOrigEI.col)));
                    if (candidatasEI.length > 0) {
                        movSetPosicionGlobal(atacante, candidatasEI[0].fila, candidatasEI[0].col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        seMovioEI = true;
                    }
                }
            }

            if (typeof movMarcarCasillaConTipo === 'function' && posObjEI) {
                movMarcarCasillaConTipo(posObjEI.fila, posObjEI.col, 'Fuego', 900);
            }

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Envite Ígneo', 0.5);
            if (typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(251, 146, 60, 0.95)', 400);
            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, { color: MOV_COLOR.ORANGE, icono: 'mov:Envite Ígneo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
            }

            // 💥 Impacto: objetivo + rivales en área de 1 casilla a su alrededor
            const posImpacto = movObtenerPosicionGlobal(objetivoPrincipal);
            const enemigosEnArea = [objetivoPrincipal];
            if (posImpacto && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                for (let c of movCasillasEnArea(posImpacto, 1)) {
                    const u = movUnidadEnPosicion(c, enemigosVivos);
                    if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
                }
            }

            // Dirección del empuje (alejándose del atacante)
            let dFilaEmp = 0, dColEmp = 0;
            if (posOrigEI && posImpacto) {
                const dfEmp = posImpacto.fila - posOrigEI.fila;
                const dcEmp = posImpacto.col - posOrigEI.col;
                if (Math.abs(dfEmp) >= Math.abs(dcEmp) && dfEmp !== 0) dFilaEmp = dfEmp > 0 ? 1 : -1;
                else if (dcEmp !== 0) dColEmp = dcEmp > 0 ? 1 : -1;
                else if (dfEmp !== 0) dFilaEmp = dfEmp > 0 ? 1 : -1;
            }

            enemigosEnArea.forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.ORANGE, icono: 'mov:Envite Ígneo', intensidad: 'strong', sizeIcono: 'large', duracionMs: 800 });
                    }
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoFinal, false);
                    if (enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos && typeof movAplicarQuemadura === 'function') {
                        movAplicarQuemadura(enemigo, dañoQuemadura, 3, atacante);
                    }
                    // 🫸 Empuje de 1 casilla (solo al objetivo principal)
                    if (enemigo === objetivoPrincipal && enemigo.hp > 0 && !enemigo.muerto && !enemigo.inmuneImpedimentos && (dFilaEmp !== 0 || dColEmp !== 0)) {
                        const posE = movObtenerPosicionGlobal(enemigo);
                        if (posE) {
                            const nf = posE.fila + dFilaEmp;
                            const nc = posE.col + dColEmp;
                            if (nf >= 0 && nf < filasMaxEI && nc >= 0 && nc < colsMaxEI) {
                                const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                                const ocupada = todas.some(u2 => {
                                    if (!u2 || u2 === enemigo || u2.hp <= 0 || u2.muerto) return false;
                                    const pu2 = movObtenerPosicionGlobal(u2);
                                    return pu2 && pu2.fila === nf && pu2.col === nc;
                                });
                                if (!ocupada) {
                                    movSetPosicionGlobal(enemigo, nf, nc);
                                    enemigo._knockbackUntil = performance.now() + 1500;
                                    if (typeof animarTambaleoKnockback === 'function') animarTambaleoKnockback(enemigo);
                                    if (typeof renderizarCombate === 'function') renderizarCombate();
                                }
                            }
                        }
                    }
                }, idx * 100);
            });

            // ↩️ Retrocede a su posición original tras el impacto
            if (seMovioEI && posOrigEI) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const ocupadaVueltaEI = [...(contexto.enemigos || []), ...(contexto.aliados || [])].some(u => {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                        const pu = movObtenerPosicionGlobal(u);
                        return pu && pu.fila === posOrigEI.fila && pu.col === posOrigEI.col;
                    });
                    if (!ocupadaVueltaEI) {
                        movSetPosicionGlobal(atacante, posOrigEI.fila, posOrigEI.col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }
                }, 450);
            }

            return true;
        }
    },

    // ============================================================
    // ===== JOLTEON (Pokémon Unite) - PIN MISIL (Pin Missile) =====
    // ============================================================
    // Dispara 2 púas eléctricas al oponente actual. La última púa
    // paraliza y ralentiza al objetivo.
    // Escala con Ataque Esp.
    // ============================================================
    "pin-misil": {
        nombre: "Pin Misil",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 0,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Pin Misil",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Pin Misil', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Pin Misil', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa PIN MISIL!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;

            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) {
                objetivoPrincipal = objetivo;
            } else {
                candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            if (!objetivoPrincipal) return false;

            // 125% de Ataque Esp. por púa (2 púas = 250% base). El 375% por
            // púa de 3★ lo aplica el factor de estrellas de la descripción.
            const numPuas = 2;
            const dañoPorPua = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.25));

            if (typeof movMarcarCasillaConTipo === 'function') {
                const posObj = movObtenerPosicionGlobal(objetivoPrincipal);
                if (posObj) movMarcarCasillaConTipo(posObj.fila, posObj.col, 'Eléctrico', 900);
            }

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Pin Misil', 0.4);
            if (typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(250, 204, 21, 0.95)', 350);

            for (let i = 0; i < numPuas; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!objetivoPrincipal || objetivoPrincipal.hp <= 0 || objetivoPrincipal.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(objetivoPrincipal, {
                            color: MOV_COLOR.YELLOW,
                            icono: 'mov:Pin Misil',
                            intensidad: i === 0 ? 'strong' : 'soft',
                            sizeIcono: i === 0 ? 'large' : 'small',
                            duracionMs: 350
                        });
                    }
                    movAplicarDaño(atacante, objetivoPrincipal, dañoPorPua, false);
                    if (i === numPuas - 1 && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto && !objetivoPrincipal.inmuneImpedimentos) {
                        if (typeof movAplicarSlow === 'function') {
                            movAplicarSlow(objetivoPrincipal, 0.50, 1.2, '(Ralentizado por Pin Misil)');
                        }
                    }
                }, i * 180);
            }

            return true;
        }
    },

    // ============================================================
    // ===== JOLTEON (Pokémon Unite) - VOLTIOCAMBIO (Volt Switch) =====
    // ============================================================
    // Se lanza a una casilla libre junto al objetivo, daña a él y a
    // los rivales en 1 casilla a su alrededor, realiza un ataque de
    // seguimiento, hace que sus básicos golpeen dos veces 4 s y
    // regresa a su posición original.
    // ============================================================
    "voltiocambio-jolteon": {
        nombre: "Voltiocambio",
        tipo: MOV_TIPO.PROYECTIL,
        alcance: 4,
        area: 1,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Voltiocambio",
        volumenSonido: 0.5,
        efecto: { color: MOV_COLOR.YELLOW, shape: null, icono: 'mov:Voltiocambio 2', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`⚡ ${atacante.pokemon.nombre} usa VOLTIOCAMBIO!`);

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const candidatos = enemigosVivos.filter(e => movDistanciaChebyshev(atacante, e) <= 4);
            if (candidatos.length === 0) return false;

            let objetivoPrincipal = null;
            if (objetivo && candidatos.includes(objetivo)) {
                objetivoPrincipal = objetivo;
            } else {
                candidatos.sort((a, b) => movDistanciaChebyshev(atacante, a) - movDistanciaChebyshev(atacante, b));
                objetivoPrincipal = candidatos[0];
            }
            if (!objetivoPrincipal) return false;

            // 200% Atq. Esp. al impactar + 100% Atq. Esp. en el seguimiento
            // (el 600% / 300% de 3★ lo aplica el factor de estrellas de la descripción)
            const dañoImpacto = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 2.00));
            const dañoSeguimiento = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.00));

            const filasMaxVC = (typeof FILAS_ARENA === 'number') ? FILAS_ARENA : 5;
            const colsMaxVC = (typeof COLUMNAS_GLOBALES === 'number') ? COLUMNAS_GLOBALES : 8;
            const posOrigVC = movObtenerPosicionGlobal(atacante);
            const posObjVC = movObtenerPosicionGlobal(objetivoPrincipal);

            // 🏃 Primer avance: se lanza a una casilla libre adyacente al objetivo
            let seMovioVC = false;
            if (posOrigVC && posObjVC) {
                const yaAdyacenteVC = Math.max(Math.abs(posOrigVC.fila - posObjVC.fila), Math.abs(posOrigVC.col - posObjVC.col)) <= 1;
                if (!yaAdyacenteVC) {
                    const ocupadaVC = (f, c) => {
                        const todas = [...(contexto.enemigos || []), ...(contexto.aliados || [])];
                        for (const u of todas) {
                            if (!u || u === atacante || u.hp <= 0 || u.muerto) continue;
                            const pu = movObtenerPosicionGlobal(u);
                            if (pu && pu.fila === f && pu.col === c) return true;
                        }
                        return false;
                    };
                    const candidatasVC = [];
                    for (let df = -1; df <= 1; df++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (df === 0 && dc === 0) continue;
                            const f = posObjVC.fila + df;
                            const c = posObjVC.col + dc;
                            if (f < 0 || f >= filasMaxVC || c < 0 || c >= colsMaxVC) continue;
                            if (f === posOrigVC.fila && c === posOrigVC.col) continue;
                            if (!ocupadaVC(f, c)) candidatasVC.push({ fila: f, col: c });
                        }
                    }
                    candidatasVC.sort((a, b) => (Math.abs(a.fila - posOrigVC.fila) + Math.abs(a.col - posOrigVC.col)) - (Math.abs(b.fila - posOrigVC.fila) + Math.abs(b.col - posOrigVC.col)));
                    if (candidatasVC.length > 0) {
                        movSetPosicionGlobal(atacante, candidatasVC[0].fila, candidatasVC[0].col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                        seMovioVC = true;
                    }
                }
            }

            if (posObjVC && typeof movMarcarCasillaConTipo === 'function') {
                movMarcarCasillaConTipo(posObjVC.fila, posObjVC.col, 'Eléctrico', 900);
            }

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Voltiocambio', 0.5);
            if (typeof movMostrarLineaProyectil === 'function') movMostrarLineaProyectil(atacante, objetivoPrincipal, 'rgba(250, 204, 21, 0.95)', 350);
            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600 });
            }

            // 🎯 Rivales en el área de 1 casilla alrededor del objetivo (incluida su casilla)
            const enemigosEnAreaVC = () => {
                const pos = movObtenerPosicionGlobal(objetivoPrincipal);
                const lista = [];
                if (pos && typeof movCasillasEnArea === 'function' && typeof movUnidadEnPosicion === 'function') {
                    const vivosAhora = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
                    const casillas = [{ fila: pos.fila, col: pos.col }, ...movCasillasEnArea(pos, 1)];
                    for (const c of casillas) {
                        const u = movUnidadEnPosicion(c, vivosAhora);
                        if (u && !lista.includes(u)) lista.push(u);
                    }
                } else if (objetivoPrincipal && objetivoPrincipal.hp > 0 && !objetivoPrincipal.muerto) {
                    lista.push(objetivoPrincipal);
                }
                return lista;
            };

            // 💥 Impacto principal
            enemigosEnAreaVC().forEach((enemigo, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'strong', sizeIcono: 'large', duracionMs: 700 });
                    }
                    if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoImpacto, false);
                }, idx * 80);
            });

            // 🔁 Ataque de seguimiento (segundo avance / vuelta)
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                if (typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'strong', sizeIcono: 'large', duracionMs: 600 });
                }
                enemigosEnAreaVC().forEach((enemigo, idx) => {
                    (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                        if (!enemigo || enemigo.hp <= 0 || enemigo.muerto) return;
                        if (typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(enemigo, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'soft', sizeIcono: 'small', duracionMs: 500 });
                        }
                        if (typeof movAplicarDaño === 'function') movAplicarDaño(atacante, enemigo, dañoSeguimiento, false);
                    }, idx * 60);
                });
            }, 350);

            // ⚡ Sus ataques básicos golpean dos veces durante 4 segundos
            atacante._golpeDoble = true;
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                if (typeof movMostrarEfectoVisual === 'function') {
                    movMostrarEfectoVisual(atacante, { color: MOV_COLOR.YELLOW, icono: 'mov:Voltiocambio 2', intensidad: 'soft', sizeIcono: 'small', duracionMs: 4000, persistente: true, pulso: true, claseExtra: 'icon-haste' });
                }
            }, 300);
            (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => { if (atacante.hp <= 0 || atacante.muerto) return; atacante._golpeDoble = false; }, 4000);

            // ↩️ Regresa a su posición original tras el ataque de seguimiento
            if (seMovioVC && posOrigVC) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const ocupadaVueltaVC = [...(contexto.enemigos || []), ...(contexto.aliados || [])].some(u => {
                        if (!u || u === atacante || u.hp <= 0 || u.muerto) return false;
                        const pu = movObtenerPosicionGlobal(u);
                        return pu && pu.fila === posOrigVC.fila && pu.col === posOrigVC.col;
                    });
                    if (!ocupadaVueltaVC) {
                        movSetPosicionGlobal(atacante, posOrigVC.fila, posOrigVC.col, objetivoPrincipal);
                        if (typeof renderizarCombate === 'function') renderizarCombate();
                    }
                }, 600);
            }

            return true;
        }
    },

    // ============================================================
    // ===== VAPOREON (Pokémon Unite) - AGUA LODOSA (Muddy Water) =====
    // ============================================================
    // Salpica agua lodosa a su alrededor (radio 2): daña, ralentiza
    // y lanza por los aires a los rivales alcanzados.
    // Escala con Ataque Esp.
    // ============================================================
    "agua-lodosa": {
        nombre: "Agua Lodosa",
        tipo: MOV_TIPO.AREA,
        alcance: 2,
        area: 2,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Agua Lodosa",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.BLUE, shape: null, icono: 'mov:Agua Lodosa', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.CYAN, icono: 'mov:Agua Lodosa', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa AGUA LODOSA!`);

            const origen = movObtenerPosicionGlobal(atacante);
            if (!origen) return false;

            const enemigosVivos = contexto.enemigos.filter(e => e && e.hp > 0 && !e.muerto);
            if (enemigosVivos.length === 0) return false;

            const RADIO = 2;
            const enemigosEnArea = [];
            const casillasArea = movCasillasEnArea(origen, RADIO);
            for (const c of casillasArea) {
                const u = movUnidadEnPosicion(c, enemigosVivos);
                if (u && !enemigosEnArea.includes(u)) enemigosEnArea.push(u);
            }
            if (enemigosEnArea.length === 0) return false;

            // 160% de Ataque Esp. base; el 480% de 3★ lo aplica el factor de estrellas.
            const dañoFinal = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * 1.60));

            if (typeof movMarcarCasillaConTipo === 'function') {
                for (const c of casillasArea) {
                    movMarcarCasillaConTipo(c.fila, c.col, 'Agua', 900);
                }
            }

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Agua Lodosa', 0.4);
            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.BLUE,
                    icono: 'mov:Agua Lodosa',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            enemigosEnArea.forEach((u, idx) => {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!u || u.hp <= 0 || u.muerto) return;
                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(u, {
                            color: MOV_COLOR.BLUE,
                            icono: 'mov:Agua Lodosa',
                            intensidad: 'strong',
                            sizeIcono: 'large',
                            duracionMs: 700
                        });
                    }
                    movAplicarDaño(atacante, u, dañoFinal, false);
                    if (u.hp <= 0 || u.muerto || u.inmuneImpedimentos) return;

                    // Lanza por los aires (0.8 s) y aplica la ralentización (1.5 s).
                    if (typeof movKnockup === 'function') {
                        movKnockup(u, 0.8);
                    }
                    if (typeof movAplicarSlow === 'function') {
                        movAplicarSlow(u, 0.40, 1.5, '(Ralentizado por Agua Lodosa)');
                    }
                }, idx * 80);
            });

            return true;
        }
    },

    // ============================================================
    // ===== VAPOREON (Pokémon Unite) - ACUA ARO (Aqua Ring) =====
    // ============================================================
    // Crea una ola de agua centrada en sí mismo durante 2.5 s que
    // cura a Vaporeon y a los aliados cercanos cada 0.5 s.
    // ============================================================
    "acua-aro": {
        nombre: "Acua Aro",
        tipo: MOV_TIPO.AREA,
        alcance: 1,
        area: 2,
        prioridad: MOV_PRIORIDAD.MAS_CERCANO,
        sonido: "Acua Aro",
        volumenSonido: 0.4,
        efecto: { color: MOV_COLOR.CYAN, shape: null, icono: 'mov:Acua Aro', intensidad: 'strong', sizeIcono: 'large' },
        efectoSecundario: { color: MOV_COLOR.GREEN, icono: '💚', intensidad: 'soft', sizeIcono: 'small' },
        ejecutar: function(atacante, objetivo, contexto) {
            const log = (msg) => { if (typeof addConsoleMessage === 'function') addConsoleMessage(msg, 'battle'); else console.log(msg); };
            log(`🌊 ${atacante.pokemon.nombre} usa ACUA ARO!`);

            const origen = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : null;
            if (!origen) return false;

            if (typeof playSonidoMovimiento === 'function') playSonidoMovimiento('Acua Aro', 0.4);

            if (typeof movMostrarEfectoVisual === 'function') {
                movMostrarEfectoVisual(atacante, {
                    color: MOV_COLOR.CYAN,
                    icono: 'mov:Acua Aro',
                    intensidad: 'strong',
                    sizeIcono: 'large',
                    duracionMs: 900
                });
            }

            const RADIO_ARO = 2;
            // Curación por tick: 50% Atq. Esp. (150% a 3★), 5 ticks cada 0.5 s
            const esTresEstrellasAR = ((atacante.nivel || 1) >= 3);
            const curacionTick = Math.max(1, Math.floor((atacante.ataqueEspecial || 0) * (esTresEstrellasAR ? 1.50 : 0.50)));
            const NUM_TICKS = 5;
            const INTERVALO_MS = 500;

            for (let i = 0; i < NUM_TICKS; i++) {
                (window.movAreas?.timeout || window.CreativeMovLab?.timeout || setTimeout)(() => {
                    if (!atacante || atacante.hp <= 0 || atacante.muerto) return;
                    const posActual = (typeof movObtenerPosicionGlobal === 'function') ? movObtenerPosicionGlobal(atacante) : origen;
                    if (!posActual) return;

                    const aliadosVivos = (contexto.aliados || []).filter(a => a && a.hp > 0 && !a.muerto);
                    if (!aliadosVivos.includes(atacante) && atacante.hp > 0 && !atacante.muerto) aliadosVivos.push(atacante);

                    const objetivos = [];
                    for (const aliado of aliadosVivos) {
                        const pa = movObtenerPosicionGlobal(aliado);
                        if (!pa) continue;
                        const dist = Math.max(Math.abs(pa.fila - posActual.fila), Math.abs(pa.col - posActual.col));
                        if (dist <= RADIO_ARO && !objetivos.includes(aliado)) objetivos.push(aliado);
                    }

                    for (const aliado of objetivos) {
                        if (typeof movCurar === 'function') movCurar(aliado, curacionTick);
                        if (typeof movMostrarEfectoVisual === 'function') {
                            movMostrarEfectoVisual(aliado, {
                                color: MOV_COLOR.GREEN,
                                icono: '💚',
                                intensidad: 'soft',
                                sizeIcono: 'small',
                                duracionMs: 500
                            });
                        }
                    }

                    if (typeof movMostrarEfectoVisual === 'function') {
                        movMostrarEfectoVisual(atacante, {
                            color: MOV_COLOR.CYAN,
                            icono: 'mov:Acua Aro',
                            intensidad: i === 0 ? 'strong' : 'soft',
                            sizeIcono: i === 0 ? 'large' : 'small',
                            duracionMs: 500
                        });
                    }
                }, i * INTERVALO_MS);
            }

            return true;
        }
    },

});
