// ============================================================
// 🎬 PANELES DE ENFRENTAMIENTO (antes y después del combate)
// ------------------------------------------------------------
// Componente único (.matchup-overlay) con dos paneles horizontales
// enfrentados: jugador local (borde dorado) · VS dorado · rival
// (borde rojo suave). Avatar circular, nombre, nivel, corazón, vida
// y barra verde con tramo rojo para el daño recibido.
//
// · montarPrecombate(contenedor, datos): los paneles entran desde
//   los lados y se despiden antes de empezar el combate. Lo ritma el
//   título cinematográfico COMBATE (2,8 s; 1,6 s con movimiento
//   reducido).
// · montarResultado(contenedor, datos): barras de vida con tramo de
//   daño, número flotante, sacudida del derrotado y destello dorado
//   del ganador (1,1 s). Los valores son SIEMPRE los reales de la
//   partida: la animación es solo visual y no aplica daño.
// · desmontar(contenedor): cancela timers/rAF y quita el componente.
//
// Datos de cada lado:
//   { nombre, avatar, nivel, vidaAnterior, vidaNueva, vidaMax }
// y en el resultado:
//   ganador: 'jugador' | 'rival' | null  (null = empate, sin destello)
// ============================================================
(function () {
    'use strict';

    const RESULTADO_SALIDA_MS = 3000;   // 3 s (desde el montaje): empiezan a desaparecer los paneles
    const RESULTADO_FIN_MS = 3400;      // 3,4 s: paneles desmontados
    const DANIO_INICIO_MS = 300;        // 0,3 s (desde el montaje): empieza a bajar la barra verde
    const DANIO_DURACION_MS = 650;      // 0,65 s: valor definitivo
    const DANIO_ROJO_FADE_MS = 950;     // 0,95 s (desde el montaje): empieza a desaparecer el tramo rojo

    const controladores = new WeakMap();

    function _resolver(contenedor) {
        if (!contenedor) return null;
        if (typeof contenedor === 'string') return document.getElementById(contenedor);
        return contenedor;
    }

    function _prefiereReducido() {
        try {
            return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (e) { return false; }
    }

    function _esc(t) {
        return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }

    function _num(v, porDefecto) {
        const n = Number(v);
        return isFinite(n) ? n : porDefecto;
    }

    function _clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function _nv(nivel) {
        const n = Math.max(1, Math.floor(_num(nivel, 1)));
        const pref = (typeof tJuego === 'function') ? tJuego('Nv.', 'Lv.') : 'Nv.';
        return pref + ' ' + n;
    }

    function _panelHtml(lado, datos) {
        const esJugador = lado === 'jugador';
        const d = datos || {};
        const max = Math.max(1, _num(d.vidaMax, 50));
        const vida = _clamp(_num(d.vidaAnterior, _num(d.vida, max)), 0, max);
        const pct = (vida / max) * 100;
        const nombre = d.nombre || (esJugador ? 'Entrenador' : 'Rival');
        const avatar = d.avatar || '';
        return ''
            + '<div class="matchup-panel ' + (esJugador ? 'player-panel' : 'enemy-panel') + '" data-lado="' + lado + '">'
            + '  <div class="matchup-avatar">'
            + (avatar ? '<img src="' + _esc(avatar) + '" alt="" draggable="false" onerror="this.style.visibility=\'hidden\'">' : '')
            + '  </div>'
            + '  <div class="matchup-info">'
            + '    <div class="matchup-header">'
            + '      <span class="matchup-name">' + _esc(nombre) + '</span>'
            + '      <span class="matchup-level">' + _esc(_nv(d.nivel)) + '</span>'
            + '    </div>'
            + '    <div class="matchup-health">'
            + '      <span class="health-heart" aria-hidden="true">\u2665</span>'
            + '      <span class="health-value">' + Math.round(vida) + '</span>'
            + '      <div class="health-track">'
            + '        <div class="health-damage" style="width:' + pct + '%;opacity:0"></div>'
            + '        <div class="health-current" style="width:' + pct + '%"></div>'
            + '      </div>'
            + '    </div>'
            + '  </div>'
            + '  <span class="damage-number" aria-hidden="true"></span>'
            + '  <div class="victory-shine" aria-hidden="true"></div>'
            + '</div>';
    }

    function _html(datos) {
        const d = datos || {};
        // Cada panel va en un envoltorio (.matchup-slot) para animar su
        // entrada desde los lados sin tocar las animaciones propias del
        // panel (sacudida del derrotado, destello del ganador).
        return ''
            + '<div class="matchup-panels">'
            + '<div class="matchup-slot player-slot">' + _panelHtml('jugador', d.jugador) + '</div>'
            + '<div class="matchup-versus" aria-hidden="true">VS</div>'
            + '<div class="matchup-slot enemy-slot">' + _panelHtml('rival', d.rival) + '</div>'
            + '</div>';
    }

    function _crearRoot(datos, modo) {
        const root = document.createElement('div');
        root.id = 'matchup-overlay';
        root.className = 'matchup-overlay matchup-' + modo;
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML = _html(datos);
        return root;
    }

    function _refsPanel(panel) {
        if (!panel) return null;
        return {
            panel: panel,
            current: panel.querySelector('.health-current'),
            damage: panel.querySelector('.health-damage'),
            value: panel.querySelector('.health-value'),
            number: panel.querySelector('.damage-number')
        };
    }

    // Deja el panel con la vida ANTERIOR (sin transición) y sin restos de
    // animaciones previas (winner / defeated / número de daño).
    function _prepararPanel(refs, datos) {
        if (!refs || !refs.current || !refs.damage || !refs.value) return;
        const max = Math.max(1, _num(datos && datos.vidaMax, 50));
        const oldH = _clamp(_num(datos && datos.vidaAnterior, max), 0, max);
        const pct = (oldH / max) * 100;
        refs.panel.classList.remove('winner', 'defeated');
        if (refs.number) {
            refs.number.classList.remove('active');
            refs.number.textContent = '';
        }
        refs.current.style.transition = 'none';
        refs.current.style.width = pct + '%';
        refs.damage.style.transition = 'none';
        refs.damage.style.width = pct + '%';
        refs.damage.style.opacity = '0';
        refs.value.textContent = String(Math.round(oldH));
        void refs.panel.offsetWidth;
        refs.current.style.transition = '';
        refs.damage.style.transition = '';
    }

    function _ahora() {
        return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }

    // Cuenta atrás visual del número de vida (200 → 850 ms).
    function _animarNumero(refs, oldH, newH, ctrl) {
        const inicio = _ahora();
        const paso = function () {
            const progreso = Math.min((_ahora() - inicio) / DANIO_DURACION_MS, 1);
            const eased = 1 - Math.pow(1 - progreso, 3);
            refs.value.textContent = String(Math.round(oldH + (newH - oldH) * eased));
            if (progreso < 1) {
                ctrl.frame = requestAnimationFrame(paso);
            } else {
                refs.value.textContent = String(Math.round(newH));
                ctrl.frame = null;
            }
        };
        ctrl.frame = requestAnimationFrame(paso);
    }

    // Animación de daño recibido: el tramo rojo ocupa solo la parte perdida
    // (de la vida nueva a la anterior); el resto de la barra queda vacío.
    function _aplicarDanio(refs, datos, ctrl, reducido) {
        if (!refs || !refs.current || !refs.damage || !refs.value || !refs.number) return;
        const max = Math.max(1, _num(datos && datos.vidaMax, 50));
        const oldH = _clamp(_num(datos && datos.vidaAnterior, max), 0, max);
        const newH = _clamp(_num(datos && datos.vidaNueva, oldH), 0, oldH);
        const danio = oldH - newH;
        if (danio <= 0) return; // solo se muestra daño a quien lo ha recibido

        const oldPct = (oldH / max) * 100;
        const newPct = (newH / max) * 100;

        refs.damage.style.width = oldPct + '%';
        refs.damage.style.opacity = '1';

        refs.number.textContent = '\u2212' + Math.round(danio);
        refs.number.classList.remove('active');
        void refs.number.offsetWidth;
        refs.number.classList.add('active');

        refs.panel.classList.remove('defeated');
        void refs.panel.offsetWidth;
        refs.panel.classList.add('defeated');

        if (reducido) {
            // Movimiento reducido: sin cuenta atrás ni transición de barra.
            refs.value.textContent = String(Math.round(newH));
            refs.current.style.width = newPct + '%';
        } else {
            // La barra verde y el número bajan a la vez (650 ms).
            refs.current.style.width = newPct + '%';
            _animarNumero(refs, oldH, newH, ctrl);
        }

        // El tramo rojo (daño) se desvanece cuando la barra ya ha llegado
        // a su valor final (a los 650 ms de iniciarse el daño).
        const tRojo = setTimeout(function () {
            refs.damage.style.opacity = '0';
        }, Math.max(0, DANIO_ROJO_FADE_MS - DANIO_INICIO_MS));
        ctrl.timers.push(tRojo);
    }

    function _marcarGanador(refs) {
        if (!refs || !refs.panel) return;
        refs.panel.classList.remove('winner');
        void refs.panel.offsetWidth;
        refs.panel.classList.add('winner');
    }

    function desmontar(contenedor) {
        const host = _resolver(contenedor);
        if (!host) return;
        const ctrl = controladores.get(host);
        if (ctrl) {
            ctrl.timers.forEach(function (t) { try { clearTimeout(t); } catch (e) { } });
            ctrl.timers.length = 0;
            if (ctrl.frame && typeof cancelAnimationFrame === 'function') {
                try { cancelAnimationFrame(ctrl.frame); } catch (e) { }
            }
            ctrl.frame = null;
            if (ctrl.root && ctrl.root.parentNode) ctrl.root.parentNode.removeChild(ctrl.root);
            controladores.delete(host);
            return;
        }
        // Sin controlador (p. ej. el DOM se sustituyó por otra vía): quitar restos.
        try {
            const restos = host.querySelectorAll ? host.querySelectorAll('#matchup-overlay, .matchup-overlay') : [];
            for (let i = 0; i < restos.length; i++) {
                if (restos[i].parentNode) restos[i].parentNode.removeChild(restos[i]);
            }
        } catch (e) { }
    }

    function _montar(contenedor, datos, modo) {
        const host = _resolver(contenedor);
        if (!host) return null;
        desmontar(host); // cancela cualquier animación pendiente anterior
        const root = _crearRoot(datos || {}, modo);
        host.appendChild(root);
        const ctrl = { root: root, timers: [], frame: null };
        controladores.set(host, ctrl);
        return { host: host, root: root, ctrl: ctrl };
    }

    // Antes del combate: entrada desde los lados y salida suave. La
    // coreografía completa (2,6 s) vive en el CSS del componente.
    function montarPrecombate(contenedor, datos) {
        return _montar(contenedor, datos, 'pre');
    }

    // Después del combate: barras, daño, ganador y salida a los 3 s.
    function montarResultado(contenedor, datos) {
        const d = datos || {};
        const montado = _montar(contenedor, d, 'result');
        if (!montado) return null;
        const ctrl = montado.ctrl;
        const root = montado.root;
        const host = montado.host;
        const reducido = _prefiereReducido();

        const refsJ = _refsPanel(root.querySelector('.player-panel'));
        const refsR = _refsPanel(root.querySelector('.enemy-panel'));

        _prepararPanel(refsJ, d.jugador);
        _prepararPanel(refsR, d.rival);

        // 🩸 El daño (barra, número, sacudida y destello del ganador) arranca
        // DANIO_INICIO_MS después de montar los paneles, cuando ya han entrado.
        const iniciarDanio = function () {
            if (d.ganador === 'jugador') _marcarGanador(refsJ);
            else if (d.ganador === 'rival') _marcarGanador(refsR);
            // Empate (ganador null): sin destello dorado en ninguno.

            _aplicarDanio(refsJ, d.jugador, ctrl, reducido);
            _aplicarDanio(refsR, d.rival, ctrl, reducido);
        };
        if (reducido || DANIO_INICIO_MS <= 0) {
            iniciarDanio();
        } else {
            ctrl.timers.push(setTimeout(iniciarDanio, DANIO_INICIO_MS));
        }

        // 3 s: comienzan a desaparecer los paneles; 3,4 s: desmontados.
        ctrl.timers.push(setTimeout(function () {
            if (ctrl.root === root) root.classList.add('matchup-leaving');
        }, RESULTADO_SALIDA_MS));
        ctrl.timers.push(setTimeout(function () {
            if (ctrl.root === root) desmontar(host);
        }, RESULTADO_FIN_MS));

        return montado;
    }

    window.PanelEnfrentamiento = {
        montarPrecombate: montarPrecombate,
        montarResultado: montarResultado,
        desmontar: desmontar
    };
})();
