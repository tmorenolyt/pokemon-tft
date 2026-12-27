// ============================================================
// 🖥️ HUD DE PARTIDA — barra superior + ranking lateral
// ------------------------------------------------------------
// Componente único para el HUD que se ve DURANTE la partida:
//
// 1) BARRA SUPERIOR (tres módulos independientes, sin franja oscura)
//    · Izquierda: tiempo total, ronda, fase y cuenta atrás con barra
//      de progreso. La cuenta atrás NO tiene temporizador propio: la
//      pintan los temporizadores reales de la partida (rondaAuto.js,
//      combatir.js y main.js) llamando a pintarCuentaAtras().
//    · Centro: progresión de rondas (la genera main.js); aquí solo se
//      posiciona el indicador dorado y se marca el destello de ronda.
//    · Derecha: botón de ajustes (mismo #btnAjustes de siempre).
//
// 2) RANKING LATERAL (una cápsula por jugador)
//    · Diff por fila con id permanente de jugador (nunca el índice).
//    · Resultados: ✓ verde / ✕ roja + -N integrado (sin recuadro).
//    · Salud: barra verde animada + tramo rojo temporal + número.
//    · Reordenación FLIP (550 ms) 650 ms después de aparecer los
//      resultados; los eliminados se aplican al terminar el FLIP.
//    · Evoluciones: cápsula con estrellas + sprite, en cola por rival.
//
// · La animación es solo visual: no aplica daño ni cambia reglas.
// · Respeta prefers-reduced-motion (sin FLIP ni animaciones).
// ============================================================
(function () {
    'use strict';

    // ── Utilidades ───────────────────────────────────────────
    const mqReduced = (typeof window.matchMedia === 'function')
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    function movimientoReducido() {
        return !!(mqReduced && mqReduced.matches);
    }

    function txt(es, en) {
        return (typeof window.tJuego === 'function') ? window.tJuego(es, en) : es;
    }

    function limitar(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function esperar(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    const AVATAR_FALLBACK = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%236b8aaa'><path d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/></svg>";

    // ========================================================
    // 1. BARRA SUPERIOR
    // ========================================================

    /**
     * Pinta la cuenta atrás de la fase actual con el estado REAL que le
     * pasan los temporizadores existentes (no crea ningún timer).
     * @param {'prep'|'combate'} fase
     * @param {number} restante  segundos restantes (puede ser decimal)
     * @param {number} total     duración total de la fase en segundos
     */
    function pintarCuentaAtras(fase, restante, total) {
        const header = document.getElementById('combateTimerHeader');
        if (!header) return;
        const hud = document.getElementById('hudReloj');
        const valor = document.getElementById('combateTimerValor');
        const label = document.getElementById('combateFaseLabel');
        const fill = document.getElementById('phaseProgressFill');

        header.style.display = 'inline-flex';
        if (hud) hud.classList.remove('sin-cuenta');

        const esCombate = (fase === 'combate' || fase === 'Combate');
        if (label) {
            const t = esCombate ? txt('Combate', 'Battle') : txt('Preparación', 'Preparation');
            if (label.textContent !== t) label.textContent = t;
        }

        const rest = Math.max(0, Number(restante) || 0);
        const segundos = Math.max(0, Math.ceil(rest));
        if (valor) {
            const texto = String(segundos);
            if (valor.textContent !== texto) valor.textContent = texto;
        }

        header.classList.remove('is-warning', 'is-urgent', 'is-critical');
        if (segundos <= 3) header.classList.add('is-critical');
        else if (segundos <= 5) header.classList.add('is-urgent');
        else if (segundos <= 10) header.classList.add('is-warning');

        if (fill) {
            const tot = Number(total);
            const pct = (Number.isFinite(tot) && tot > 0)
                ? limitar((rest / tot) * 100, 0, 100)
                : 0;
            const ancho = pct.toFixed(2) + '%';
            if (fill.style.width !== ancho) fill.style.width = ancho;
        }
    }

    /** Oculta los indicadores de cuenta atrás (tiempo y ronda se mantienen). */
    function ocultarCuentaAtras() {
        const header = document.getElementById('combateTimerHeader');
        const hud = document.getElementById('hudReloj');
        if (header) {
            header.style.display = 'none';
            header.classList.remove('is-warning', 'is-urgent', 'is-critical');
        }
        if (hud) hud.classList.add('sin-cuenta');
    }

    // ── Progresión de rondas ─────────────────────────────────
    // El HTML de los iconos lo sigue generando renderizarTrackerRondas()
    // (main.js) con las rondas, tipos y tooltips reales. Aquí solo se
    // conserva el indicador (mismo elemento entre repintados para que
    // se deslice) y se coloca bajo la ronda actual.

    function posicionarIndicadorRondas(inmediato) {
        const cont = document.getElementById('rondasTracker');
        if (!cont) return;
        const ind = document.getElementById('roundIndicator');
        const cur = cont.querySelector('.rt-item.is-current');
        if (!ind || !cur) return;
        const left = cur.offsetLeft + cur.offsetWidth / 2;
        if (inmediato) {
            ind.style.transition = 'none';
            ind.style.left = left + 'px';
            void ind.offsetWidth;
            ind.style.transition = '';
        } else {
            // Fuerza el estilo con la posición anterior antes de moverlo para
            // que la transición CSS (350 ms) se reproduzca aunque el nodo se
            // haya reinsertado tras repintar los iconos.
            void ind.offsetWidth;
            ind.style.left = left + 'px';
        }
    }

    /**
     * Sustituye el contenido de #rondasTracker conservando el indicador.
     * @param {HTMLElement} cont
     * @param {string} html     iconos (.rt-item) generados por main.js
     * @param {boolean} esCambioRonda  true si la ronda actual ha cambiado
     */
    function pintarTrackerRondas(cont, html, esCambioRonda) {
        if (!cont) return;
        let ind = document.getElementById('roundIndicator');
        const nuevoIndicador = !ind || !cont.contains(ind);
        if (!nuevoIndicador && ind.parentNode) ind.parentNode.removeChild(ind);
        cont.innerHTML = html;
        if (nuevoIndicador) {
            ind = document.createElement('div');
            ind.id = 'roundIndicator';
            ind.className = 'round-indicator';
            ind.setAttribute('aria-hidden', 'true');
        }
        cont.appendChild(ind);

        if (esCambioRonda) {
            const cur = cont.querySelector('.rt-item.is-current');
            if (cur) {
                cur.classList.remove('just-activated');
                void cur.offsetWidth;
                cur.classList.add('just-activated');
            }
        }
        // Primera colocación: sin transición. Cambio de ronda: se desliza.
        posicionarIndicadorRondas(nuevoIndicador || !esCambioRonda);
    }

    let _rafIndicador = 0;
    function _reposicionarIndicador() {
        if (_rafIndicador) return;
        _rafIndicador = requestAnimationFrame(function () {
            _rafIndicador = 0;
            posicionarIndicadorRondas(true);
        });
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', _reposicionarIndicador);
        window.addEventListener('orientationchange', _reposicionarIndicador);
    }

    // ========================================================
    // 2. RANKING LATERAL
    // ========================================================

    // Tiempos de la secuencia visual de fin de ronda (solo visuales).
    const BAJADA_VIDA_MS = 500;         // 0 → 500 ms: baja la barra verde
    const REORDENAR_RETARDO_MS = 650;   // 650 ms: comienza la reordenación
    const REORDENAR_MS = 550;           // 550 ms de desplazamiento → 1200 ms
    const ELIMINAR_RETARDO_MS = 1250;   // tras el desplazamiento: estado eliminado
    const EVOL_ENTRADA_MS = 250;
    const EVOL_ESPERA_MS = 2500;
    const EVOL_SALIDA_MS = 300;

    /** @type {null|{panel:HTMLElement, filas:Map<string,object>, orden:string[], timerOrden:number|null, ordenPendienteKey:string, version:number}} */
    let estado = null;

    const colasEvol = new Map();     // id → [{ spriteUrl, stars, nombre }]
    const activasEvol = new Map();   // id → token de la cola en curso

    function idJugador(r) {
        return r.id || (r.esJugador ? 'local' : ('rival:' + r.nombre));
    }

    // ── Creación y actualización de filas ────────────────────

    function crearFila(panel, d, vidaMax) {
        const el = document.createElement('div');
        el.className = 'ranking-item';
        el.dataset.playerId = d.id;
        el.dataset.rival = d.nombre;
        el.dataset.esJugador = d.esJugador ? 'true' : 'false';

        const avatarWrap = document.createElement('div');
        avatarWrap.className = 'ranking-avatar-wrap';
        const avatar = document.createElement('img');
        avatar.className = 'ranking-avatar';
        avatar.alt = '';
        avatar.draggable = false;
        avatar.onerror = function () { this.onerror = null; this.src = AVATAR_FALLBACK; };
        const nivel = document.createElement('span');
        nivel.className = 'ranking-nivel';
        avatarWrap.appendChild(avatar);
        avatarWrap.appendChild(nivel);

        const info = document.createElement('div');
        info.className = 'ranking-info';
        const nombre = document.createElement('div');
        nombre.className = 'ranking-nombre';
        const hpRow = document.createElement('div');
        hpRow.className = 'ranking-hp-row';
        const hpValor = document.createElement('span');
        hpValor.className = 'ranking-hp-valor';
        const hpBar = document.createElement('div');
        hpBar.className = 'ranking-hp-bar';
        const hpDamage = document.createElement('div');
        hpDamage.className = 'ranking-hp-damage';
        const hpFill = document.createElement('div');
        hpFill.className = 'ranking-hp-fill';
        hpBar.appendChild(hpDamage);
        hpBar.appendChild(hpFill);
        hpRow.appendChild(hpValor);
        hpRow.appendChild(hpBar);
        info.appendChild(nombre);
        info.appendChild(hpRow);

        const resultado = document.createElement('div');
        resultado.className = 'ranking-resultado';
        const estadoIcono = document.createElement('span');
        estadoIcono.className = 'ranking-estado';
        const dano = document.createElement('span');
        dano.className = 'ranking-dano';
        resultado.appendChild(estadoIcono);
        resultado.appendChild(dano);

        const evoSlot = document.createElement('div');
        evoSlot.className = 'evolution-slot';

        el.appendChild(avatarWrap);
        el.appendChild(info);
        el.appendChild(resultado);
        el.appendChild(evoSlot);

        el.onclick = function (e) {
            if (window._modoOnline) return; // Delegación online por PID.
            e.stopPropagation();
            const esJugador = this.dataset.esJugador === 'true';
            const nombreRival = this.dataset.rival;
            // 👤 Pulsar tu propia fila vuelve a tu equipo (sale del espía).
            if (esJugador) {
                if (document.body.classList.contains('modo-espia') && typeof window.cerrarEspia === 'function') {
                    window.cerrarEspia();
                }
                return;
            }
            if (typeof window.playSonidoRankingRival === 'function') window.playSonidoRankingRival();
            if (typeof window.abrirInspeccionRival === 'function') {
                window.abrirInspeccionRival(nombreRival);
            }
        };

        panel.appendChild(el);

        const fila = {
            id: d.id,
            el: el,
            avatar: avatar,
            avatarSrc: '',
            nivel: nivel,
            nombre: nombre,
            hpRow: hpRow,
            hpBar: hpBar,
            hpDamage: hpDamage,
            hpFill: hpFill,
            hpValor: hpValor,
            resultado: resultado,
            estadoIcono: estadoIcono,
            dano: dano,
            evoSlot: evoSlot,
            vida: null,
            vidaMax: vidaMax,
            resKey: null,
            eliminado: false,
            eliminadoProgramado: false,
            timerElim: null,
            timerRedInicio: null,
            timerRedFin: null,
            raf: 0,
            anim: null,
            nueva: true
        };
        return fila;
    }

    /** Cancela el desvanecido programado del tramo rojo. */
    function cancelarTramoRojo(fila) {
        if (fila.timerRedInicio) { clearTimeout(fila.timerRedInicio); fila.timerRedInicio = null; }
        if (fila.timerRedFin) { clearTimeout(fila.timerRedFin); fila.timerRedFin = null; }
    }

    /** Pinta la salud sin animación (primera pintura, subidas o reinicio). */
    function pintarSaludDirecta(fila, vida, vidaMax) {
        if (fila.raf) { cancelAnimationFrame(fila.raf); fila.raf = 0; }
        cancelarTramoRojo(fila);
        const v = Math.max(0, Number(vida) || 0);
        const pct = limitar((v / vidaMax) * 100, 0, 100);
        fila.hpBar.classList.remove('taking-damage');
        fila.hpBar.style.setProperty('--previous-hp', '0%');
        fila.hpBar.style.setProperty('--hp', pct + '%');
        fila.hpDamage.style.transition = 'none';
        fila.hpDamage.style.opacity = '0';
        fila.hpDamage.style.width = '0%';
        fila.hpFill.style.transition = 'none';
        fila.hpFill.style.width = pct + '%';
        void fila.hpFill.offsetWidth;
        fila.hpFill.style.transition = '';
        fila.hpFill.classList.toggle('low', v < 25 && v >= 10);
        fila.hpFill.classList.toggle('critical', v < 10);
        fila.hpValor.textContent = String(Math.round(v));
    }

    /** Baja la vida con animación: barra verde, tramo rojo y número. */
    function animarBajadaVida(fila, vidaVieja, vidaNueva, vidaMax) {
        if (fila.raf) { cancelAnimationFrame(fila.raf); fila.raf = 0; }
        cancelarTramoRojo(fila);
        const vieja = Math.max(0, Number(vidaVieja) || 0);
        const nueva = Math.max(0, Number(vidaNueva) || 0);
        const pctVieja = limitar((vieja / vidaMax) * 100, 0, 100);
        const pctNueva = limitar((nueva / vidaMax) * 100, 0, 100);

        fila.hpFill.classList.toggle('low', nueva < 25 && nueva >= 10);
        fila.hpFill.classList.toggle('critical', nueva < 10);

        // Movimiento reducido: valores definitivos, sin tramo rojo ni animación.
        if (movimientoReducido()) {
            fila.hpBar.classList.remove('taking-damage');
            fila.hpBar.style.setProperty('--previous-hp', '0%');
            fila.hpBar.style.setProperty('--hp', pctNueva + '%');
            fila.hpDamage.style.transition = 'none';
            fila.hpDamage.style.opacity = '0';
            fila.hpDamage.style.width = '0%';
            fila.hpFill.style.transition = 'none';
            fila.hpFill.style.width = pctNueva + '%';
            void fila.hpFill.offsetWidth;
            fila.hpFill.style.transition = '';
            fila.hpValor.textContent = String(Math.round(nueva));
            return;
        }

        // Tramo rojo: ocupa exactamente la vida perdida (de la nueva a la vieja).
        // El desvanecido se programa con timers (2000 → 2500 ms) en lugar de una
        // animación CSS: así no se reinicia cuando la fila se mueve en el FLIP.
        fila.hpBar.style.setProperty('--previous-hp', pctVieja + '%');
        fila.hpBar.style.setProperty('--hp', pctNueva + '%');
        fila.hpDamage.style.transition = 'none';
        fila.hpDamage.style.opacity = '1';
        fila.hpDamage.style.width = pctVieja + '%';
        fila.hpBar.classList.add('taking-damage');
        void fila.hpDamage.offsetWidth;
        fila.timerRedInicio = setTimeout(function () {
            fila.timerRedInicio = null;
            fila.hpDamage.style.transition = 'opacity 500ms ease';
            fila.hpDamage.style.opacity = '0';
        }, 2000);
        fila.timerRedFin = setTimeout(function () {
            fila.timerRedFin = null;
            fila.hpBar.classList.remove('taking-damage');
        }, 2550);

        // Barra verde: del valor viejo al nuevo en 500 ms.
        fila.hpFill.style.transition = 'none';
        fila.hpFill.style.width = pctVieja + '%';
        void fila.hpFill.offsetWidth;
        fila.hpFill.style.transition = '';
        fila.hpFill.style.width = pctNueva + '%';

        // Número de vida: del valor mostrado al nuevo.
        const mostrado = Number(fila.hpValor.textContent);
        const desde = Number.isFinite(mostrado) ? mostrado : vieja;
        const inicio = performance.now();
        const paso = function (ahora) {
            const p = limitar((ahora - inicio) / BAJADA_VIDA_MS, 0, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            fila.hpValor.textContent = String(Math.round(desde + (nueva - desde) * eased));
            if (p < 1) {
                fila.raf = requestAnimationFrame(paso);
            } else {
                fila.raf = 0;
                fila.hpValor.textContent = String(Math.round(nueva));
            }
        };
        fila.raf = requestAnimationFrame(paso);
    }

    /** Pinta el resultado de ronda (✓ verde · ✕ roja + -N · – descanso). */
    function pintarResultado(fila, d, animar) {
        const estadoRonda = (d && d.estadoRonda) || '';
        const dano = (d && d.danoRonda) ? Math.max(0, Number(d.danoRonda) || 0) : 0;
        const key = estadoRonda + '|' + dano;
        if (fila.resKey === key) return false;
        fila.resKey = key;

        fila.estadoIcono.className = 'ranking-estado';
        fila.estadoIcono.textContent = '';
        fila.estadoIcono.removeAttribute('title');
        fila.dano.textContent = '';

        if (estadoRonda === 'win') {
            fila.estadoIcono.classList.add('win');
            fila.estadoIcono.textContent = '✓';
            fila.estadoIcono.title = txt('Victoria', 'Win');
        } else if (estadoRonda === 'loss') {
            fila.estadoIcono.classList.add('loss');
            fila.estadoIcono.textContent = '✕';
            fila.estadoIcono.title = txt('Derrota', 'Defeat');
            if (dano > 0) fila.dano.textContent = '-' + dano;
        } else if (estadoRonda === 'bye') {
            fila.estadoIcono.classList.add('bye');
            fila.estadoIcono.textContent = '–';
            fila.estadoIcono.title = txt('Descansa esta ronda', 'Bye');
        }

        if (animar && estadoRonda) {
            fila.resultado.classList.remove('just-resolved');
            void fila.resultado.offsetWidth;
            fila.resultado.classList.add('just-resolved');
        } else if (!estadoRonda) {
            fila.resultado.classList.remove('just-resolved');
        }
        return true;
    }

    /** Aplica el estado visual de eliminado (tras el FLIP). */
    function aplicarEliminado(fila) {
        if (fila.timerElim) { clearTimeout(fila.timerElim); fila.timerElim = null; }
        fila.eliminadoProgramado = false;
        fila.el.classList.add('eliminado');
        fila.el.classList.remove('pareja-activa', 'espiando');
        // Sin notificaciones de evolución pendientes para un eliminado.
        colasEvol.delete(fila.id);
        activasEvol.delete(fila.id);
        fila.evoSlot.innerHTML = '';
    }

    /**
     * Actualiza una fila existente con los datos nuevos.
     * Devuelve un objeto con lo que ha cambiado (para la secuencia).
     */
    function actualizarFila(fila, d, ctx) {
        const vidaMax = ctx.vidaMax;
        const esNueva = fila.nueva;
        const cambios = { vida: false, resultado: false, eliminado: false };

        // Avatar, nombre, nivel y datos estáticos.
        const carpeta = (d.esJugador || d.tipo === 'humano') ? 'jugador' : 'rivales';
        const srcAvatar = 'assets/avatars/' + carpeta + '/' + d.avatar + '.webp';
        if (fila.avatarSrc !== srcAvatar) {
            fila.avatarSrc = srcAvatar;
            fila.avatar.src = srcAvatar;
        }
        if (fila.nombre.textContent !== String(d.nombre)) fila.nombre.textContent = String(d.nombre);
        const nivel = String(d.nivel || 1);
        if (fila.nivel.textContent !== nivel) {
            fila.nivel.textContent = nivel;
            fila.nivel.title = txt('Nivel', 'Level') + ' ' + nivel;
        }
        fila.el.dataset.rival = d.nombre;
        fila.el.dataset.esJugador = d.esJugador ? 'true' : 'false';
        if (d.onlinePid != null) fila.el.dataset.onlinePid = String(d.onlinePid);
        else delete fila.el.dataset.onlinePid;
        if (d.potencial) fila.el.title = 'Potencial de sinergia: ' + d.potencial;
        else fila.el.removeAttribute('title');

        fila.el.classList.toggle('jugador', !!d.esJugador);
        fila.el.classList.toggle('pareja-activa', !!(d.esRivalActivo && !d.esJugador && !fila.eliminado));
        fila.el.classList.toggle('racha-alta', (Number(d.racha) || 0) >= 3);
        fila.el.classList.toggle('espiando', !!d.esEspiado && !fila.eliminado);

        const vida = Math.max(0, Number(d.vida) || 0);

        // Primera vez que se pinta esta fila: estado directo, sin animación.
        if (esNueva) {
            fila.nueva = false;
            fila.vidaMax = vidaMax;
            pintarSaludDirecta(fila, vida, vidaMax);
            fila.vida = vida;
            pintarResultado(fila, ctx.resultadosListos ? d : null, false);
            if (d.eliminado) {
                fila.eliminado = true;
                fila.el.classList.add('eliminado');
                fila.el.classList.remove('pareja-activa', 'espiando');
            }
            return cambios;
        }

        // Mientras los resultados de la ronda no están completos no se
        // revela nada (ni vida ni resultado ni eliminado): todo aparece
        // de golpe cuando actualizarRankingTorneo() recibe resultadosListos.
        if (!ctx.resultadosListos) return cambios;

        // Resultado de ronda.
        if (pintarResultado(fila, d, true)) cambios.resultado = true;

        // Salud.
        if (vida < fila.vida) {
            animarBajadaVida(fila, fila.vida, vida, vidaMax);
            fila.vida = vida;
            fila.vidaMax = vidaMax;
            cambios.vida = true;
        } else if (vida > fila.vida) {
            // Subida (reinicio de partida, valor corregido): directo.
            pintarSaludDirecta(fila, vida, vidaMax);
            fila.vida = vida;
            fila.vidaMax = vidaMax;
        }

        // Eliminación: se aplica al terminar la reordenación (FLIP).
        if (d.eliminado && !fila.eliminado) {
            fila.eliminado = true;
            cambios.eliminado = true;
            if (!fila.eliminadoProgramado) {
                fila.eliminadoProgramado = true;
                if (movimientoReducido()) {
                    aplicarEliminado(fila);
                } else {
                    if (fila.timerElim) clearTimeout(fila.timerElim);
                    fila.timerElim = setTimeout(function () {
                        fila.timerElim = null;
                        if (estado && estado.filas.get(fila.id) === fila) aplicarEliminado(fila);
                    }, ELIMINAR_RETARDO_MS);
                }
            }
        } else if (!d.eliminado && fila.eliminado) {
            // Reinicio de partida: vuelve a estar vivo.
            fila.eliminado = false;
            fila.el.classList.remove('eliminado');
            if (fila.timerElim) { clearTimeout(fila.timerElim); fila.timerElim = null; }
            fila.eliminadoProgramado = false;
        }

        return cambios;
    }

    // ── Reordenación con FLIP ────────────────────────────────

    function ordenActualPanel(st) {
        const orden = [];
        const hijos = st.panel.children;
        for (let i = 0; i < hijos.length; i++) {
            const el = hijos[i];
            if (el && el.classList && el.classList.contains('ranking-item')) {
                orden.push(el.dataset.playerId);
            }
        }
        return orden;
    }

    function reordenarPanel(st, ids) {
        const panel = st.panel;
        const prev = new Map();
        ids.forEach(function (id) {
            const f = st.filas.get(id);
            if (f) prev.set(id, f.el.getBoundingClientRect().top);
        });

        // Cancelar animaciones anteriores antes de mover nodos.
        st.filas.forEach(function (f) {
            if (f.anim) { try { f.anim.cancel(); } catch (e) { } f.anim = null; }
        });

        ids.forEach(function (id) {
            const f = st.filas.get(id);
            if (f) panel.appendChild(f.el);
        });

        if (!movimientoReducido()) {
            ids.forEach(function (id) {
                const f = st.filas.get(id);
                if (!f) return;
                const antes = prev.get(id);
                if (antes === undefined) return;
                const ahora = f.el.getBoundingClientRect().top;
                const diff = antes - ahora;
                if (Math.abs(diff) < 1) return;
                try {
                    const anim = f.el.animate(
                        [
                            { transform: 'translateY(' + diff + 'px)' },
                            { transform: 'translateY(0)' }
                        ],
                        { duration: REORDENAR_MS, easing: 'cubic-bezier(.22,1,.36,1)' }
                    );
                    f.anim = anim;
                    anim.onfinish = function () { if (f.anim === anim) f.anim = null; };
                    anim.oncancel = function () { if (f.anim === anim) f.anim = null; };
                } catch (e) { }
            });
        }
        st.orden = ids.slice();
    }

    function programarReordenacion(st, ids, retraso) {
        const key = ids.join('|');
        // Si ya hay una reordenación pendiente para el mismo orden, se respeta.
        if (st.timerOrden && st.ordenPendienteKey === key) return;
        if (st.timerOrden) { clearTimeout(st.timerOrden); st.timerOrden = null; }
        st.ordenPendienteKey = key;
        if (retraso > 0 && !movimientoReducido()) {
            st.timerOrden = setTimeout(function () {
                st.timerOrden = null;
                st.ordenPendienteKey = '';
                if (estado === st) {
                    const vigentes = [];
                    ids.forEach(function (id) { if (st.filas.has(id)) vigentes.push(id); });
                    reordenarPanel(st, vigentes);
                }
            }, retraso);
        } else {
            st.ordenPendienteKey = '';
            reordenarPanel(st, ids);
        }
    }

    // ── Estado del panel ─────────────────────────────────────

    function cancelarEstado(st) {
        if (!st) return;
        st.version = (st.version || 0) + 1;
        if (st.timerOrden) { clearTimeout(st.timerOrden); st.timerOrden = null; }
        st.filas.forEach(function (f) {
            if (f.timerElim) { clearTimeout(f.timerElim); f.timerElim = null; }
            cancelarTramoRojo(f);
            if (f.raf) { cancelAnimationFrame(f.raf); f.raf = 0; }
            if (f.anim) { try { f.anim.cancel(); } catch (e) { } f.anim = null; }
        });
        st.filas.clear();
        st.orden = [];
        st.ordenPendienteKey = '';
    }

    function asegurarEstado(panel) {
        if (estado && estado.panel === panel) {
            // ¿El panel se repintó por otra vía (p. ej. ranking online)?
            if (estado.filas.size > 0) {
                let conectada = false;
                estado.filas.forEach(function (f) {
                    if (panel.contains(f.el)) conectada = true;
                });
                if (!conectada) {
                    cancelarEstado(estado);
                    estado = null;
                }
            }
        }
        if (!estado) {
            if (estado) cancelarEstado(estado);
            estado = {
                panel: panel,
                filas: new Map(),
                orden: [],
                timerOrden: null,
                ordenPendienteKey: '',
                version: 0
            };
        }
        // Si el panel tiene contenido ajeno (aviso de "sin rivales", etc.)
        // y aún no hay filas nuestras, se limpia antes de pintar.
        if (estado.filas.size === 0 && panel.children.length > 0) {
            panel.innerHTML = '';
        }
        return estado;
    }

    /**
     * Actualiza el ranking con los datos reales de la partida.
     * @param {HTMLElement} panel  #rankingTorneo
     * @param {Array} datos  jugadores ya ordenados por clasificación:
     *   { id, esJugador, nombre, vida, nivel, avatar, eliminado, racha,
     *     estadoRonda, danoRonda, potencial, esRivalActivo, esEspiado }
     * @param {{resultadosListos:boolean, vidaMax:number}} opciones
     */
    function actualizarRanking(panel, datos, opciones) {
        if (!panel || !Array.isArray(datos)) return;
        opciones = opciones || {};
        const vidaMax = Math.max(1, Number(opciones.vidaMax) || 50);
        const resultadosListos = opciones.resultadosListos !== false;
        const st = asegurarEstado(panel);

        const ids = datos.map(idJugador);
        const presentes = new Set(ids);

        // 1) Quitar filas que ya no existen (nuevo torneo / reinicio).
        Array.from(st.filas.keys()).forEach(function (id) {
            if (presentes.has(id)) return;
            const f = st.filas.get(id);
            if (f.timerElim) clearTimeout(f.timerElim);
            cancelarTramoRojo(f);
            if (f.raf) cancelAnimationFrame(f.raf);
            if (f.anim) { try { f.anim.cancel(); } catch (e) { } }
            if (f.el && f.el.parentNode) f.el.parentNode.removeChild(f.el);
            st.filas.delete(id);
            colasEvol.delete(id);
            activasEvol.delete(id);
        });

        // 2) Crear / actualizar filas.
        let hayCambioVida = false;
        datos.forEach(function (d) {
            let fila = st.filas.get(d.id);
            if (!fila || !panel.contains(fila.el)) {
                if (fila) st.filas.delete(d.id);
                fila = crearFila(panel, d, vidaMax);
                fila.id = d.id;
                st.filas.set(d.id, fila);
            }
            const cambios = actualizarFila(fila, d, {
                vidaMax: vidaMax,
                resultadosListos: resultadosListos
            });
            if (cambios.vida) hayCambioVida = true;
        });

        // 3) Orden: solo se reordena cuando los resultados están completos
        //    (durante el combate la lista conserva el orden de la ronda).
        if (resultadosListos) {
            const actual = ordenActualPanel(st);
            const mismoOrden = actual.length === ids.length && actual.every(function (id, i) { return id === ids[i]; });
            if (!mismoOrden) {
                // Con bajada de vida, la reordenación empieza a los 650 ms
                // (la barra verde termina a los 500 ms). Si no hay vida de
                // por medio, se mueve en el acto.
                programarReordenacion(st, ids, hayCambioVida ? REORDENAR_RETARDO_MS : 0);
            } else {
                if (st.timerOrden) { clearTimeout(st.timerOrden); st.timerOrden = null; st.ordenPendienteKey = ''; }
                st.orden = ids.slice();
            }
        }
    }

    /** Reinicia el componente (nueva partida / abandono de sala). */
    function reiniciarRanking() {
        cancelarEstado(estado);
        estado = null;
        colasEvol.clear();
        activasEvol.clear();
    }

    /** Cancela solo las secuencias pendientes (sin borrar las filas). */
    function cancelarSecuencias() {
        if (!estado) return;
        if (estado.timerOrden) { clearTimeout(estado.timerOrden); estado.timerOrden = null; }
        estado.ordenPendienteKey = '';
        estado.filas.forEach(function (f) {
            if (f.timerElim) { clearTimeout(f.timerElim); f.timerElim = null; f.eliminadoProgramado = false; }
            cancelarTramoRojo(f);
            if (f.raf) { cancelAnimationFrame(f.raf); f.raf = 0; }
            if (f.anim) { try { f.anim.cancel(); } catch (e) { } f.anim = null; }
        });
    }

    // ========================================================
    // 3. NOTIFICACIONES DE EVOLUCIÓN (cola por rival)
    // ========================================================

    function procesarColaEvolucion(id) {
        if (activasEvol.has(id)) return;
        const token = {};
        activasEvol.set(id, token);

        (async function () {
            try {
                // Si la fila aún no está pintada, esperar un poco (máx. 4 s).
                let esperas = 0;
                while (activasEvol.get(id) === token && esperas < 40) {
                    const f = estado && estado.filas.get(id);
                    if (f && f.el.isConnected) break;
                    await esperar(100);
                    esperas++;
                }

                while (colasEvol.get(id) && colasEvol.get(id).length) {
                    if (activasEvol.get(id) !== token) break;
                    const fila = estado && estado.filas.get(id);
                    if (!fila || !fila.el.isConnected || fila.el.classList.contains('eliminado') || fila.eliminado) {
                        colasEvol.delete(id);
                        break;
                    }
                    const ev = colasEvol.get(id).shift();

                    const popup = document.createElement('div');
                    popup.className = 'evolution-popup stars-' + ev.stars;
                    const starsEl = document.createElement('div');
                    starsEl.className = 'evolution-stars';
                    starsEl.textContent = '★'.repeat(ev.stars);
                    const creature = document.createElement('div');
                    creature.className = 'evolution-creature';
                    const img = document.createElement('img');
                    img.alt = ev.nombre || '';
                    img.draggable = false;
                    img.src = ev.spriteUrl;
                    img.onerror = function () { if (this.parentNode) this.parentNode.style.display = 'none'; };
                    creature.appendChild(img);
                    popup.appendChild(starsEl);
                    popup.appendChild(creature);
                    if (ev.nombre) popup.title = ev.nombre + ' ' + '★'.repeat(ev.stars);

                    fila.evoSlot.appendChild(popup);

                    await esperar(EVOL_ENTRADA_MS + EVOL_ESPERA_MS);
                    if (activasEvol.get(id) !== token) { popup.remove(); break; }
                    popup.classList.add('is-leaving');
                    await esperar(EVOL_SALIDA_MS);
                    popup.remove();
                }
            } finally {
                if (activasEvol.get(id) === token) {
                    activasEvol.delete(id);
                    colasEvol.delete(id);
                }
            }
        })();
    }

    /**
     * Encola una notificación de evolución / subida de estrellas de un rival.
     * @param {string} id       id permanente de la fila ('rival:Nombre')
     * @param {string} spriteUrl
     * @param {number} stars    2 o 3 (1 también se admite con estilo plateado)
     * @param {string} [nombre] solo para tooltip/alt (no se muestra)
     */
    function mostrarEvolucion(id, spriteUrl, stars, nombre) {
        if (!id || !spriteUrl) return;
        id = String(id);
        const n = Math.max(1, Math.min(3, Number(stars) || 1));
        if (!colasEvol.has(id)) colasEvol.set(id, []);
        colasEvol.get(id).push({ spriteUrl: spriteUrl, stars: n, nombre: nombre || '' });
        procesarColaEvolucion(id);
    }

    // ========================================================
    // API PÚBLICA
    // ========================================================
    window.HudPartida = {
        // Barra superior
        pintarCuentaAtras: pintarCuentaAtras,
        ocultarCuentaAtras: ocultarCuentaAtras,
        pintarTrackerRondas: pintarTrackerRondas,
        posicionarIndicadorRondas: posicionarIndicadorRondas,
        // Ranking
        actualizarRanking: actualizarRanking,
        mostrarEvolucion: mostrarEvolucion,
        cancelarSecuencias: cancelarSecuencias,
        reiniciarRanking: reiniciarRanking,
        idJugador: idJugador
    };
})();
