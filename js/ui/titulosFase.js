// ============================================================
// 🎬 TÍTULOS DE TRANSICIÓN DE FASE
// ------------------------------------------------------------
// Un único componente (#phase-banner) reutilizable para todos los
// títulos cinematográficos de la partida:
//   preparation · combat · victory · defeat · draw
//   finalRound · finalVictory · gameOver
//
// · La posición se calcula sobre el TABLERO DE COMBATE (unión de
//   #playerBoard y #enemigoBoard), ligeramente por encima de su
//   centro; nunca respecto a los paneles laterales.
// · Nunca hay dos títulos visibles a la vez: un título nuevo
//   reemplaza al anterior (o espera a que termine si se pide con
//   `encolar: true`, usado por los títulos de fin de partida).
// · Respeta prefers-reduced-motion (solo fundido, sin escala).
// · No bloquea interacciones: pointer-events: none en el CSS.
// ============================================================
(function () {
    'use strict';

    const DURACION_MS = 2800;
    const DURACION_REDUCIDA_MS = 1600;

    // Paleta y textos de cada fase (ES / EN).
    const ESTILOS = {
        preparation: {
            es: 'PREPARACIÓN', en: 'PREPARATION',
            subEs: 'RONDA', subEn: 'ROUND', subRonda: true,
            color: '#FFF2D6', accent: '#D7BB80'
        },
        combat: {
            es: 'COMBATE', en: 'COMBAT',
            subEs: 'RONDA', subEn: 'ROUND', subRonda: true,
            // 🎨 Mismo dorado suave que VICTORIA / DERROTA (antes naranja).
            color: '#F3D9A1', accent: '#D9B66D'
        },
        victory: {
            es: 'VICTORIA', en: 'VICTORY',
            subEs: 'COMBATE FINALIZADO', subEn: 'COMBAT OVER',
            color: '#F6CA65', accent: '#F6CA65'
        },
        defeat: {
            es: 'DERROTA', en: 'DEFEAT',
            subEs: 'COMBATE FINALIZADO', subEn: 'COMBAT OVER',
            color: '#F2B1B5', accent: '#F2B1B5'
        },
        draw: {
            es: 'EMPATE', en: 'DRAW',
            subEs: 'COMBATE FINALIZADO', subEn: 'COMBAT OVER',
            color: '#D8E6ED', accent: '#9CBBC9'
        },
        finalRound: {
            es: 'RONDA FINAL', en: 'FINAL ROUND',
            subEs: 'EL ÚLTIMO DESAFÍO', subEn: 'THE FINAL CHALLENGE',
            color: '#E5D3FF', accent: '#B59ADD'
        },
        finalVictory: {
            es: 'VICTORIA FINAL', en: 'FINAL VICTORY',
            subEs: 'CAMPEÓN DE LA PARTIDA', subEn: 'CHAMPION OF THE RUN',
            color: '#FFE8AD', accent: '#F1CB70'
        },
        gameOver: {
            es: 'FIN DE LA PARTIDA', en: 'GAME OVER',
            subEs: 'AVENTURA FINALIZADA', subEn: 'ADVENTURE COMPLETE',
            color: '#E2E7ED', accent: '#A6B5C8'
        }
    };

    let banner = null;
    let elSubtitulo = null;
    let elTitulo = null;
    let elNota = null;
    let temporizador = null;
    let activo = null;     // { tipo, resolve, duracion }
    let pendiente = null;  // { tipo, opciones, resolve }

    function _t(es, en) {
        try {
            return (typeof tJuego === 'function') ? tJuego(es, en) : es;
        } catch (e) { return es; }
    }

    function _movimientoReducido() {
        try {
            return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (e) { return false; }
    }

    function _crearBanner() {
        if (banner && banner.parentNode) return banner;
        banner = document.getElementById('phase-banner');
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'phase-banner';
            banner.className = 'phase-banner';
            banner.setAttribute('role', 'status');
            banner.setAttribute('aria-live', 'polite');
            banner.innerHTML = ''
                + '<div id="phase-subtitle" class="phase-subtitle"></div>'
                + '<div id="phase-title" class="phase-title"></div>'
                + '<div class="phase-decoration" aria-hidden="true">'
                + '<span class="phase-line"></span>'
                + '<span class="phase-diamond"></span>'
                + '<span class="phase-line"></span>'
                + '</div>'
                + '<div id="phase-note" class="phase-note"></div>';
            if (document.body && document.body.appendChild) document.body.appendChild(banner);
        }
        elSubtitulo = banner.querySelector ? banner.querySelector('.phase-subtitle') : null;
        elTitulo = banner.querySelector ? banner.querySelector('.phase-title') : null;
        elNota = banner.querySelector ? banner.querySelector('.phase-note') : null;
        return banner;
    }

    // Subida del conjunto (título + paneles) respecto al diseño inicial:
    // 90 px de referencia a 1920×1080, escalada proporcionalmente con la altura.
    const SUBIDA_REF_PX = 90;
    const ALTO_REF_PX = 1080;

    // Centro horizontal del tablero de combate y punto ligeramente por
    // encima de su centro vertical (42 % de la altura del tablero, menos la
    // subida proporcional del conjunto).
    function _centroTablero() {
        const vw = window.innerWidth || 1920;
        const vh = window.innerHeight || 1080;
        const subida = vh * (SUBIDA_REF_PX / ALTO_REF_PX);
        let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
        const ids = ['playerBoard', 'enemigoBoard'];
        for (let i = 0; i < ids.length; i++) {
            const el = document.getElementById(ids[i]);
            if (!el || typeof el.getBoundingClientRect !== 'function') continue;
            const rect = el.getBoundingClientRect();
            if (rect && rect.width > 1 && rect.height > 1) {
                if (rect.left < l) l = rect.left;
                if (rect.right > r) r = rect.right;
                if (rect.top < t) t = rect.top;
                if (rect.bottom > b) b = rect.bottom;
            }
        }
        if (!isFinite(l) || r <= l || b <= t) {
            // Sin tablero visible: centro de la pantalla un poco arriba.
            return { cx: vw * 0.5, cy: vh * 0.42 - subida };
        }
        return { cx: (l + r) * 0.5, cy: t + (b - t) * 0.42 - subida };
    }

    function _colocar() {
        if (!banner) return;
        const c = _centroTablero();
        banner.style.left = Math.round(c.cx) + 'px';
        banner.style.top = Math.round(c.cy) + 'px';
    }

    function _pintar(tipo, opciones) {
        const cfg = ESTILOS[tipo] || ESTILOS.combat;
        if (!banner) return DURACION_MS;

        const ronda = (opciones && Number(opciones.ronda) > 0) ? Math.floor(Number(opciones.ronda)) : null;
        const titulo = (opciones && opciones.titulo != null && String(opciones.titulo) !== '')
            ? String(opciones.titulo)
            : _t(cfg.es, cfg.en);

        let subtitulo;
        if (opciones && typeof opciones.subtitulo === 'string' && opciones.subtitulo !== '') {
            subtitulo = opciones.subtitulo;
        } else if (cfg.subRonda) {
            subtitulo = ronda ? _t('RONDA ' + ronda, 'ROUND ' + ronda) : _t('RONDA', 'ROUND');
        } else {
            subtitulo = _t(cfg.subEs, cfg.subEn);
        }

        if (elTitulo) elTitulo.textContent = titulo;
        if (elSubtitulo) elSubtitulo.textContent = subtitulo;
        if (elNota) elNota.textContent = (opciones && opciones.nota != null) ? String(opciones.nota) : '';

        banner.style.setProperty('--title-color', cfg.color);
        banner.style.setProperty('--accent-color', cfg.accent);
        if (banner.dataset) banner.dataset.tipo = tipo;

        let dur = DURACION_MS;
        if (opciones && typeof opciones.duracion === 'number' && opciones.duracion > 0) {
            dur = opciones.duracion;
        }
        if (_movimientoReducido()) {
            // Permite mantener el resultado legible más tiempo sin
            // recuperar los movimientos de escala. Los otros títulos
            // conservan el límite reducido de siempre.
            const limite = opciones && Number.isFinite(opciones.duracionReducida) && opciones.duracionReducida > 0
                ? opciones.duracionReducida : DURACION_REDUCIDA_MS;
            dur = Math.min(dur, limite);
        }
        // `retraso` (ms): la animación empieza más tarde, pero el título ya
        // está reservado (así el fin de partida puede encolarse detrás sin
        // pisar el cartel de resultado). Con movimiento reducido no se espera.
        let retraso = 0;
        if (opciones && typeof opciones.retraso === 'number' && opciones.retraso > 0) {
            retraso = opciones.retraso;
        }
        if (_movimientoReducido()) retraso = 0;
        banner.style.setProperty('--phase-dur', (dur / 1000) + 's');
        banner.style.setProperty('--phase-delay', (retraso / 1000) + 's');
        return { dur: dur, retraso: retraso };
    }

    function _iniciar(tipo, opciones, resolve) {
        _crearBanner();
        const tiempo = _pintar(tipo, opciones);
        const dur = tiempo.dur;
        const retraso = tiempo.retraso;
        _colocar();
        activo = { tipo: tipo, resolve: resolve, duracion: dur + retraso };
        if (temporizador) { clearTimeout(temporizador); temporizador = null; }
        if (!banner || !banner.classList) {
            _terminar();
            return;
        }
        // Reinicia la animación CSS desde el principio.
        banner.classList.remove('active');
        void banner.offsetWidth;
        banner.classList.add('active');
        temporizador = setTimeout(_terminar, dur + retraso + 30);
    }

    function _terminar() {
        if (temporizador) { clearTimeout(temporizador); temporizador = null; }
        if (banner && banner.classList) banner.classList.remove('active');
        const a = activo;
        activo = null;
        if (a && typeof a.resolve === 'function') {
            try { a.resolve({ tipo: a.tipo, fin: true }); } catch (e) { }
        }
        // Si había un título esperando turno (fin de partida), empieza ahora.
        if (pendiente && !activo) {
            const p = pendiente;
            pendiente = null;
            _iniciar(p.tipo, p.opciones, p.resolve);
        }
    }

    function _resolverCancelado(obj, motivo) {
        if (obj && typeof obj.resolve === 'function') {
            try { obj.resolve({ tipo: obj.tipo, cancelado: true, motivo: motivo }); } catch (e) { }
        }
    }

    // Muestra un título de fase.
    // opciones:
    //   ronda      → número de ronda (para subtítulos «RONDA N»)
    //   subtitulo  → texto de subtítulo personalizado
    //   nota       → línea extra opcional bajo la decoración
    //   duracion   → duración en ms (por defecto 2800)
    //   duracionReducida → límite en ms con movimiento reducido (por defecto 1600)
    //   retraso    → ms de espera antes de que empiece la animación (0 por defecto)
    //   encolar    → true: espera a que termine el título actual en vez
    //                de reemplazarlo (lo usan los títulos de fin de partida)
    // Devuelve una Promise que se resuelve al terminar la animación.
    function mostrar(tipo, opciones) {
        opciones = opciones || {};
        if (!ESTILOS[tipo] || typeof document === 'undefined') {
            return Promise.resolve({ tipo: tipo, ignorado: true });
        }
        return new Promise(function (resolve) {
            const encolar = opciones.encolar === true;

            if (activo) {
                if (encolar) {
                    // Solo puede haber una petición pendiente: la más reciente manda.
                    if (pendiente) _resolverCancelado(pendiente, 'sustituido');
                    pendiente = { tipo: tipo, opciones: opciones, resolve: resolve };
                    return;
                }
                // Reemplazo inmediato: nunca dos títulos visibles a la vez.
                if (pendiente) {
                    _resolverCancelado(pendiente, 'reemplazado');
                    pendiente = null;
                }
                const previo = activo;
                activo = null;
                if (temporizador) { clearTimeout(temporizador); temporizador = null; }
                if (previo && typeof previo.resolve === 'function') {
                    try { previo.resolve({ tipo: previo.tipo, reemplazado: true }); } catch (e) { }
                }
            }

            _iniciar(tipo, opciones, resolve);
        });
    }

    // Oculta el título actual y cancela el que esté esperando turno.
    function ocultar() {
        if (temporizador) { clearTimeout(temporizador); temporizador = null; }
        if (banner && banner.classList) banner.classList.remove('active');
        const a = activo;
        activo = null;
        _resolverCancelado(a, 'ocultar');
        const p = pendiente;
        pendiente = null;
        _resolverCancelado(p, 'ocultar');
    }

    // Rectángulo lógico del banner (sin la escala de la animación), para
    // colocar la ficha del duelo justo debajo del título.
    function rectActual() {
        if (!banner) return null;
        let left = parseFloat(banner.style.left);
        let top = parseFloat(banner.style.top);
        if (!isFinite(left)) left = (window.innerWidth || 1920) / 2;
        if (!isFinite(top)) top = (window.innerHeight || 1080) * 0.42;
        const w = banner.offsetWidth || 0;
        const h = banner.offsetHeight || 0;
        return {
            cx: left, cy: top,
            left: left - w / 2, right: left + w / 2,
            top: top - h / 2, bottom: top + h / 2,
            width: w, height: h
        };
    }

    function reposicionar() {
        if (activo) _colocar();
    }

    let _rafRepos = 0;
    function _reposicionarDiferido() {
        if (_rafRepos) return;
        const raf = (typeof requestAnimationFrame === 'function')
            ? requestAnimationFrame
            : function (fn) { return setTimeout(fn, 50); };
        _rafRepos = raf(function () {
            _rafRepos = 0;
            if (activo) _colocar();
        });
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', _reposicionarDiferido);
        window.addEventListener('orientationchange', _reposicionarDiferido);
    }

    window.TitulosFase = {
        mostrar: mostrar,
        ocultar: ocultar,
        rectActual: rectActual,
        reposicionar: reposicionar,
        estilos: ESTILOS,
        duracion: DURACION_MS
    };
    window.mostrarTituloFase = mostrar;
})();
