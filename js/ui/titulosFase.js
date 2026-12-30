// ============================================================
// 🎬 TÍTULOS DE TRANSICIÓN DE FASE
// ------------------------------------------------------------
// Un único componente (#phase-banner) reutilizable para todos los
// títulos cinematográficos de la partida:
//   preparation · combat · victory · defeat · draw
//   finalRound · finalVictory · gameOver · tournamentSeal
//
// · La posición se calcula sobre el TABLERO DE COMBATE (unión de
//   #playerBoard y #enemigoBoard), ligeramente por encima de su
//   centro; nunca respecto a los paneles laterales.
// · Nunca hay dos títulos visibles a la vez: un título nuevo
//   reemplaza al anterior (o espera a que termine si se pide con
//   `encolar: true`, usado por los títulos de fin de partida).
// · Respeta prefers-reduced-motion (solo fundido, sin escala).
// · Los títulos de fase no bloquean interacciones. El sello de fin de torneo
//   es el único que espera el botón Continuar.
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
            es: 'FASE FINAL', en: 'FINAL STAGE',
            subEs: 'TOP 4 · EL ÚLTIMO DESAFÍO', subEn: 'TOP 4 · THE FINAL CHALLENGE',
            color: '#FFE8AD', accent: '#D7BB80'
        },
        tournamentSeal: {
            es: 'FIN DEL TORNEO', en: 'TOURNAMENT COMPLETE',
            subEs: '', subEn: '',
            color: '#FFE8AD', accent: '#D7BB80'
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
    let sello = null;
    let veloSello = null;
    let botonSello = null;
    let equipoSello = null;
    const ACENTOS_SELLO = ['#e8ca85', '#c5d9ec', '#dca27d', '#80cfdb', '#9db0ca', '#9db0ca', '#9db0ca', '#9db0ca'];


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

    // Sello geométrico del torneo: solo se crea cuando se necesita.
    // La alineación final es una capa visual; el tablero lógico no cambia.
    function _crearSello() {
        if (sello && sello.parentNode === banner) return;
        sello = document.createElement('div');
        sello.className = 'tournament-seal';
        sello.innerHTML = ''
            + '<div class="seal-card">'
            + '<span class="seal-wing seal-wing-left" aria-hidden="true"></span>'
            + '<span class="seal-wing seal-wing-right" aria-hidden="true"></span>'
            + '<span class="seal-crystal" aria-hidden="true"></span>'
            + '<div class="seal-sparks" aria-hidden="true"></div>'
            + '<div class="seal-content">'
            + '<div class="seal-kicker"></div>'
            + '<div class="seal-place"><span class="seal-digit"></span><sup class="seal-ordinal">º</sup></div>'
            + '<div class="seal-rule" aria-hidden="true"><i></i></div>'
            + '<div class="seal-result"></div>'
            + '<div class="seal-name"></div>'
            + '</div></div>'
            + '<button type="button" class="seal-continue"></button>';
        banner.appendChild(sello);
        botonSello = sello.querySelector('.seal-continue');
        botonSello.addEventListener('click', function () {
            if (activo && activo.tipo === 'tournamentSeal') _terminar();
        });
        // Solo hay una acción de este diálogo. Mantener el foco en ella.
        sello.addEventListener('keydown', function (e) {
            if (activo && activo.tipo === 'tournamentSeal' && e.key === 'Tab') {
                e.preventDefault();
                botonSello.focus();
            }
        });
        veloSello = document.createElement('div');
        veloSello.className = 'tournament-seal-veil';
        veloSello.hidden = true;
        veloSello.setAttribute('aria-hidden', 'true');
        banner.parentNode.insertBefore(veloSello, banner);
    }

    // La última fila puede ocupar las dos mitades de la arena. La capa
    // se coloca usando sus coordenadas reales, no una resolución fija.
    function _casillasFinales() {
        const rects = [];
        for (const id of ['playerBoard', 'enemigoBoard']) {
            const grid = document.getElementById(id);
            if (!grid || !grid.querySelectorAll) continue;
            const celdas = Array.from(grid.querySelectorAll(':scope > .board-cell[data-indice]'));
            const filas = celdas.map(c => c.getBoundingClientRect())
                .filter(r => r.width > 1 && r.height > 1);
            if (!filas.length) continue;
            const fondo = Math.max(...filas.map(r => r.bottom));
            rects.push(...filas.filter(r => Math.abs(r.bottom - fondo) < r.height * .25));
        }
        return rects.sort((a, b) => a.left - b.left);
    }

    function _limpiarEquipoSello() {
        if (equipoSello && equipoSello.parentNode) equipoSello.parentNode.removeChild(equipoSello);
        equipoSello = null;
        if (document.body && document.body.classList) document.body.classList.remove('equipo-fin-torneo-visible');
    }

    function _colocarEquipoSello() {
        if (!equipoSello) return;
        const slots = _casillasFinales();
        const unidades = Array.from(equipoSello.children);
        if (!slots.length || !unidades.length) {
            equipoSello.hidden = true;
            document.body.classList.remove('equipo-fin-torneo-visible');
            return;
        }
        const inicio = Math.max(0, Math.floor((slots.length - unidades.length) / 2));
        const izquierda = slots[0].left;
        const derecha = slots[slots.length - 1].right;
        const anchoAlternativo = (derecha - izquierda) / unidades.length;
        const fondo = Math.min(...slots.map(r => r.bottom));
        const altoFila = Math.min(...slots.map(r => r.height));
        // En una pantalla pequeña no dejar que la alineación tape Continuar.
        const panel = rectActual();
        const techo = panel && panel.bottom < fondo ? panel.bottom + 5 : fondo - altoFila;
        const altoDisponible = Math.max(24, Math.min(altoFila, fondo - techo));
        unidades.forEach((n, i) => {
            const slot = unidades.length <= slots.length ? slots[inicio + i] : null;
            const ancho = slot ? slot.width : anchoAlternativo;
            const x = slot ? (slot.left + slot.right) / 2 : izquierda + ancho * (i + .5);
            n.style.left = x + 'px';
            n.style.top = (fondo - altoDisponible) + 'px';
            n.style.width = ancho + 'px';
            n.style.height = altoDisponible + 'px';
        });
        equipoSello.hidden = false;
        document.body.classList.add('equipo-fin-torneo-visible');
    }

    function _mostrarEquipoSello(puesto) {
        _limpiarEquipoSello();
        if (typeof tablero === 'undefined' || !Array.isArray(tablero) ||
            typeof renderSpriteHtml !== 'function' || !_casillasFinales().length) return;
        // La misma formación del resumen: solo el equipo desplegado,
        // incluyendo los derrotados. No se toca el array ni sus unidades.
        const unidades = tablero.filter(u => u && u.pokemon);
        if (!unidades.length) return;
        const capa = document.createElement('div');
        capa.className = 'tournament-team-lineup';
        capa.dataset.celebra = puesto <= 4 && !_movimientoReducido() ? '1' : '0';
        capa.setAttribute('aria-hidden', 'true');
        capa.hidden = true;
        unidades.forEach((u, i) => {
            const n = document.createElement('div');
            n.className = 'tournament-team-unit';
            n.style.setProperty('--team-delay', (i % 6 * .11) + 's');
            const sprite = document.createElement('div');
            sprite.className = 'tournament-team-sprite';
            sprite.innerHTML = renderSpriteHtml(u, 'tournament-team-img', 'player', false);
            const nombre = document.createElement('span');
            nombre.className = 'tournament-team-name';
            nombre.textContent = u.pokemon.nombre || '';
            n.appendChild(sprite);
            n.appendChild(nombre);
            capa.appendChild(n);
        });
        document.body.appendChild(capa);
        equipoSello = capa;
        _colocarEquipoSello();
    }

    function _limpiarSello() {
        _limpiarEquipoSello();
        if (veloSello) veloSello.hidden = true;
        if (sello) sello.hidden = true;
        if (banner && banner.dataset && banner.dataset.tipo === 'tournamentSeal') {
            banner.setAttribute('role', 'status');
            banner.removeAttribute('aria-modal');
            banner.removeAttribute('aria-label');
            banner.setAttribute('aria-live', 'polite');
        }
    }

    function _pintarSello(opciones) {
        _crearSello();
        const puesto = Number(opciones && opciones.puesto);
        if (!Number.isInteger(puesto) || puesto < 1 || puesto > 8) throw new Error('Puesto de torneo inválido');
        const color = ACENTOS_SELLO[puesto - 1];
        const es = ['CAMPEÓN DEL TORNEO', 'SUBCAMPEÓN', 'TERCER PUESTO', 'CUARTO PUESTO'];
        const en = ['TOURNAMENT CHAMPION', 'RUNNER-UP', 'THIRD PLACE', 'FOURTH PLACE'];
        const titulo = puesto <= 4 ? _t(es[puesto - 1], en[puesto - 1])
            : _t('TORNEO FINALIZADO', 'TOURNAMENT COMPLETE');
        sello.dataset.puesto = String(puesto);
        sello.style.setProperty('--seal-accent', color);
        sello.querySelector('.seal-kicker').textContent = _t('FIN DEL TORNEO', 'TOURNAMENT COMPLETE');
        sello.querySelector('.seal-digit').textContent = String(puesto);
        // Ordinal castellano / inglés, según la preferencia del juego.
        const sufijoEn = puesto === 1 ? 'st' : puesto === 2 ? 'nd' : puesto === 3 ? 'rd' : 'th';
        sello.querySelector('.seal-ordinal').textContent = _t('º', sufijoEn);
        sello.querySelector('.seal-result').textContent = titulo;
        sello.querySelector('.seal-name').textContent = String(opciones.nombre || '');
        botonSello.textContent = _t('Continuar', 'Continue');

        // Una sola ráfaga de estrellas de cuatro puntas. Sin confeti si
        // no hay podio, y sin partículas en la preferencia de movimiento reducido.
        const estrellas = sello.querySelector('.seal-sparks');
        estrellas.textContent = '';
        const cantidad = _movimientoReducido() ? 0 : (puesto === 1 ? 24 : puesto === 2 ? 11 : puesto === 3 ? 7 : 0);
        // Pequeñas facetas suben hacia el cristal al principio, como en
        // la previa aprobada. No se repiten ni recorren el tablero.
        if (cantidad) {
            for (let i = 0; i < 6; i++) {
                const faceta = document.createElement('span');
                faceta.className = 'seal-shard';
                const a = i * 2.399963;
                const r = 72 + (i * 21) % 70;
                faceta.style.setProperty('--dx', (Math.cos(a) * r).toFixed(1) + 'px');
                faceta.style.setProperty('--dy', (Math.sin(a) * r * .55 + 35).toFixed(1) + 'px');
                faceta.style.setProperty('--shard-delay', (0.08 + i * .025).toFixed(3) + 's');
                estrellas.appendChild(faceta);
            }
        }
        for (let i = 0; i < cantidad; i++) {
            const estrella = document.createElement('span');
            estrella.className = 'seal-spark';
            const angulo = i * 2.399963;
            const radio = (puesto === 1 ? 158 : 125) + ((i * 37) % 70);
            estrella.style.setProperty('--dx', (Math.cos(angulo) * radio).toFixed(1) + 'px');
            estrella.style.setProperty('--dy', (Math.sin(angulo) * radio * .76).toFixed(1) + 'px');
            estrella.style.setProperty('--spark-delay', (0.66 + (i % 9) * .022).toFixed(3) + 's');
            estrella.style.setProperty('--spark-size', (5 + i % 4) + 'px');
            estrellas.appendChild(estrella);
        }
        // El terreno se elige con el puesto congelado al terminar, incluso
        // si el resto de eliminaciones ya dejan cuatro rivales o menos.
        try {
            if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(null, { puestoFinal: puesto });
        } catch (e) { }
        banner.dataset.tipo = 'tournamentSeal';
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-modal', 'true');
        banner.setAttribute('aria-label', puesto + _t('º puesto. ', sufijoEn + ' place. ') + titulo);
        banner.removeAttribute('aria-live');
        sello.hidden = false;
        veloSello.hidden = false;
        // No hay expiración automática. Continúa por clic/teclado.
        return { dur: 0, retraso: 0, manual: true };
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
        // El sello es más alto que el cartel de fase: proteger el botón y
        // el cristal frente a recortes al redimensionar o girar la pantalla.
        if (banner.dataset && banner.dataset.tipo === 'tournamentSeal') {
            const vw = window.innerWidth || 1920, vh = window.innerHeight || 1080;
            const mx = (banner.offsetWidth || 300) / 2 + 38;
            const my = (banner.offsetHeight || 200) / 2 + 26;
            c.cx = mx * 2 < vw ? Math.max(mx, Math.min(vw - mx, c.cx)) : vw / 2;
            c.cy = my * 2 < vh ? Math.max(my, Math.min(vh - my, c.cy)) : vh / 2;
        }
        banner.style.left = Math.round(c.cx) + 'px';
        banner.style.top = Math.round(c.cy) + 'px';
    }

    function _pintar(tipo, opciones) {
        const cfg = ESTILOS[tipo] || ESTILOS.combat;
        if (!banner) return { dur: DURACION_MS, retraso: 0 };
        _limpiarSello();
        if (tipo === 'tournamentSeal') return _pintarSello(opciones);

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
        let tiempo;
        try { tiempo = _pintar(tipo, opciones); }
        catch (e) {
            _limpiarSello();
            if (banner && banner.classList) banner.classList.remove('active');
            resolve({ tipo: tipo, ignorado: true });
            return;
        }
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
        if (tiempo.manual) {
            // Presentación aislada: si falla nunca impide continuar el torneo.
            try { _mostrarEquipoSello(Number(opciones.puesto)); } catch (e) { _limpiarEquipoSello(); }
            // El foco del botón permite continuar con Enter/Espacio.
            try { botonSello.focus({ preventScroll: true }); } catch (e) { }
        } else {
            temporizador = setTimeout(_terminar, dur + retraso + 30);
        }
    }

    function _terminar() {
        if (temporizador) { clearTimeout(temporizador); temporizador = null; }
        if (banner && banner.classList) banner.classList.remove('active');
        _limpiarSello();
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
        _limpiarSello();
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
        if (activo) { _colocar(); _colocarEquipoSello(); }
    }

    let _rafRepos = 0;
    function _reposicionarDiferido() {
        if (_rafRepos) return;
        const raf = (typeof requestAnimationFrame === 'function')
            ? requestAnimationFrame
            : function (fn) { return setTimeout(fn, 50); };
        _rafRepos = raf(function () {
            _rafRepos = 0;
            reposicionar();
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
