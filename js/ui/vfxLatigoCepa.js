// ============================================================
// VFX · LÁTIGO CEPA (BULBASAUR) — animación por frames
// ------------------------------------------------------------
// Reproduce la animación de Bulbasaur usando una hoja de frames
// (assets/sprites/efectos/bulbasaur-latigo-sheet.webp) mediante
// canvas, con velocidad, rango de frames e impacto controlables.
//
// Uso desde un movimiento:
//   reproducirVfxLatigoCepa(atacanteUnidad, objetivoUnidad, {
//       onImpact: () => movAplicarDaño(...)
//   });
//
// Devuelve true si arrancó el VFX (y por tanto el movimiento NO debe
// aplicar el daño por su cuenta: se aplica en `onImpact`).
// Devuelve false si no puede (imagen sin cargar, sin celda, etc.) para
// que el movimiento haga su comportamiento normal.
// ============================================================
(function () {
    'use strict';

    var NS = 'http://www.w3.org/2000/svg';
    var SHEET_SRC = 'assets/sprites/efectos/bulbasaur-latigo-sheet.webp';
    var COLS = 8, FW = 192, FH = 192;

    // Centro del cuerpo dentro del frame 192x192 (el resto es aire para las lianas)
    var BODY_X = 0.505, BODY_Y = 0.716;

    // Ajustes por defecto (se pueden sobrescribir desde opts).
    // El GIF original tiene 51 frames de 30 ms. Se reproduce desde el inicio
    // (wind-up incluido) hasta que las lianas terminan de recogerse y vuelven
    // a la pose de reposo (frame 37). Los frames 38-50 son una repetición
    // estática del reposo y solo alargaban el efecto sin aportar animación.
    var F_INI = 0, F_FIN = 37, F_IMPACTO = 23, FPS = 1000 / 30;

    var LEAF_D = 'M0 0 C 7 -9 19 -11 28 -4 C 20 5 8 9 0 3 Z';

    var img = new Image();
    var listo = false;
    img.onload = function () { listo = true; };
    img.onerror = function () { listo = false; };
    img.src = SHEET_SRC;

    var estiloInyectado = false;
    function inyectarEstilo() {
        if (estiloInyectado || document.getElementById('vfxLatigoCepaStyle')) { estiloInyectado = true; return; }
        var s = document.createElement('style');
        s.id = 'vfxLatigoCepaStyle';
        s.textContent =
            '.vfx-latigo-canvas{position:fixed;pointer-events:none;z-index:99990;image-rendering:pixelated;filter:drop-shadow(0 0 2px rgba(0,0,0,.8)) drop-shadow(0 3px 6px rgba(0,0,0,.45));}' +
            '.vfx-latigo-svg{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:99991;overflow:visible;}' +
            // Solo se oculta el sprite (el GIF lo sustituye); el nombre debe seguir visible.
            '.board-cell.vfx-latigo-casting .unit-sprite{opacity:0 !important;transition:opacity .08s linear;}';
        document.head.appendChild(s);
        estiloInyectado = true;
    }

    function celdaDe(unidad) {
        if (typeof obtenerPosicionUnidadActual !== 'function') return null;
        var p = obtenerPosicionUnidadActual(unidad);
        return p && p.elemento ? p.elemento : null;
    }
    function spriteRect(cell) {
        var sp = cell ? cell.querySelector('.unit-sprite') : null;
        return (sp || cell).getBoundingClientRect();
    }

    function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

    function reproducirVfxLatigoCepa(atacante, objetivo, opts) {
        opts = opts || {};
        const impactoMsNuevo = Math.max(0, ((opts.impactoFrame ?? F_IMPACTO) - (opts.frameInicio ?? F_INI)) / (opts.fps || FPS) * 1000);
        // Preferir el látigo natural. El VFX anterior se conserva como respaldo.
        if (window.vfxCombateNuevo?.movimiento('latigo', atacante, objetivo, opts.objetivos, { onImpact: opts.onImpact, impactMs: impactoMsNuevo })) return true;
        if (!listo || !img.naturalWidth) return false;
        var cell = celdaDe(atacante);
        if (!cell || !cell.getBoundingClientRect) return false;

        inyectarEstilo();

        var dpr = Math.max(0.5, (window.devicePixelRatio || 1) * (window._resolucionRenderFactor || 1));
        var fIni = opts.frameInicio != null ? opts.frameInicio : F_INI;
        var fFin = opts.frameFin != null ? opts.frameFin : F_FIN;
        var fImpacto = opts.impactoFrame != null ? opts.impactoFrame : F_IMPACTO;
        var fps = opts.fps || FPS;
        var impactoMs = Math.max(0, (fImpacto - fIni) / fps * 1000);

        // ---- canvas sobre el atacante ----
        var canvas = document.createElement('canvas');
        canvas.className = 'vfx-latigo-canvas';
        var ctx = canvas.getContext('2d');
        document.body.appendChild(canvas);

        // ---- svg para partículas (coords de viewport) ----
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'vfx-latigo-svg');
        document.body.appendChild(svg);

        var particulas = [], extras = [];
        var impactoHecho = false;
        var terminado = false;
        var animacionTerminada = false;
        var mirror = false; // el GIF mira a la izquierda: se voltea si ataca a la derecha

        var ra = spriteRect(cell);
        // El cuerpo del GIF ocupa ~25% del frame 192x192: escalamos para que
        // el Bulbasaur del frame quede ~1x el tamaño del sprite de la carta.
        var W = Math.min(380, Math.max(120, ra.width * 4.2));
        canvas.style.width = W + 'px';
        canvas.style.height = W + 'px';
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(W * dpr);
        canvas.style.left = (ra.left + ra.width / 2 - BODY_X * W) + 'px';
        canvas.style.top = (ra.top + ra.height / 2 - BODY_Y * W) + 'px';

        cell.classList.add('vfx-latigo-casting');
        var celdaActual = cell;

        function posicionar() {
            var c = celdaDe(atacante);
            if (c && c !== celdaActual) {
                if (celdaActual) celdaActual.classList.remove('vfx-latigo-casting');
                celdaActual = c;
                c.classList.add('vfx-latigo-casting');
            }
            var r = spriteRect(celdaActual || cell);
            var w = Math.min(380, Math.max(120, r.width * 4.2));
            if (Math.abs(w - W) > 0.5) {
                W = w;
                canvas.style.width = W + 'px';
                canvas.style.height = W + 'px';
                canvas.width = Math.round(W * dpr);
                canvas.height = Math.round(W * dpr);
            }
            // Orientación: el GIF de Bulbasaur mira a la IZQUIERDA de forma nativa.
            // El tablero del jugador ocupa la mitad izquierda y el del rival la
            // derecha, así que se decide por la mitad de pantalla del atacante:
            //   · Jugador (mitad izquierda) → se voltea y mira a la DERECHA.
            //   · Rival   (mitad derecha)   → se deja tal cual, mira a la IZQUIERDA.
            // No se usa la posición del objetivo para que el resultado no dependa
            // de que su celda se resuelva correctamente en cada frame.
            mirror = (r.left + r.width / 2) < (window.innerWidth / 2);

            canvas.style.left = (r.left + r.width / 2 - BODY_X * W) + 'px';
            canvas.style.top = (r.top + r.height / 2 - BODY_Y * W) + 'px';
        }

        function crearEstallido(pt) {
            var c = document.createElementNS(NS, 'circle');
            c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', '4');
            c.setAttribute('fill', 'none'); c.setAttribute('stroke', '#bbf7d0'); c.setAttribute('stroke-width', '3');
            svg.appendChild(c);
            extras.push({ el: c, t: 0, max: 0.28 });
        }
        function crearHoja(pt) {
            var el = document.createElementNS(NS, 'path');
            el.setAttribute('d', LEAF_D);
            el.setAttribute('fill', Math.random() < 0.5 ? '#4ade80' : '#22c55e');
            el.setAttribute('stroke', 'rgba(0,0,0,.22)'); el.setAttribute('stroke-width', '.8');
            svg.appendChild(el);
            var ang = Math.random() * Math.PI * 2, spd = 40 + Math.random() * 110;
            particulas.push({
                el: el,
                x: pt.x + (Math.random() - 0.5) * 8,
                y: pt.y + (Math.random() - 0.5) * 8,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 70,
                rot: Math.random() * 360,
                vrot: (Math.random() - 0.5) * 720,
                life: 0.8 + Math.random() * 0.4,
                scale: 0.35 + Math.random() * 0.4
            });
        }

        function impactar() {
            if (impactoHecho || terminado) return;
            impactoHecho = true;
            if (safety) { clearTimeout(safety); safety = null; }

            var p = (typeof obtenerPosicionUnidadActual === 'function') ? obtenerPosicionUnidadActual(objetivo) : null;
            var pt = p && typeof p.x === 'number'
                ? { x: p.x, y: p.y }
                : { x: window.innerWidth / 2, y: window.innerHeight / 2 };

            crearEstallido(pt);
            for (var i = 0; i < 5; i++) crearHoja(pt);

            if (typeof opts.onImpact === 'function') {
                try { opts.onImpact(); } catch (e) { console.error('[VFX Látigo Cepa] onImpact:', e); }
            }
        }

        // Red de seguridad: si algo falla, el daño se aplica igualmente.
        var safety = setTimeout(function () { if (!impactoHecho) impactar(); }, impactoMs + 700);

        var inicio = performance.now();
        var ultimo = 0;

        function limpiar() {
            // ⚠️ El impacto debe resolverse ANTES de marcar `terminado`:
            // `impactar()` sale de inmediato si `terminado` ya es true, así que
            // el orden anterior podía terminar la animación sin aplicar el daño
            // (p. ej. si `impactoFrame` cae más allá de `frameFin`).
            if (!impactoHecho) impactar();
            terminado = true;
            if (celdaActual) celdaActual.classList.remove('vfx-latigo-casting');
            canvas.remove();
            svg.remove();
        }

        function frame(now) {
            var t = now - inicio;
            var idx = fIni + Math.floor(t / 1000 * fps);

            if (!impactoHecho && idx >= fImpacto) impactar();

            if (!animacionTerminada) {
                if (idx <= fFin) {
                    posicionar();
                    if (img.complete && img.naturalWidth) {
                        var dib = idx;
                        var sx = (dib % COLS) * FW;
                        var sy = Math.floor(dib / COLS) * FH;
                        ctx.setTransform(1, 0, 0, 1, 0, 0);
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        ctx.imageSmoothingEnabled = false;
                        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                        if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
                        ctx.drawImage(img, sx, sy, FW, FH, 0, 0, W, W);
                    }
                } else {
                    // Último frame reproducido (pose de reposo): el canvas se retira
                    // ya y el sprite real de la celda recupera el protagonismo, así
                    // no se queda un Bulbasaur congelado mientras caen las hojas.
                    animacionTerminada = true;
                    if (celdaActual) celdaActual.classList.remove('vfx-latigo-casting');
                    canvas.remove();
                }
            }

            var dt = Math.min(0.05, (now - (ultimo || now)) / 1000);
            ultimo = now;

            for (var i = particulas.length - 1; i >= 0; i--) {
                var pa = particulas[i];
                pa.vy += 900 * dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.rot += pa.vrot * dt; pa.life -= dt;
                pa.el.setAttribute('transform', 'translate(' + pa.x.toFixed(2) + ' ' + pa.y.toFixed(2) + ') rotate(' + pa.rot.toFixed(1) + ') scale(' + pa.scale + ')');
                pa.el.style.opacity = String(Math.max(0, Math.min(1, pa.life / 0.35)));
                if (pa.life <= 0) { pa.el.remove(); particulas.splice(i, 1); }
            }
            for (var j = extras.length - 1; j >= 0; j--) {
                var e = extras[j]; e.t += dt; var k = Math.min(1, e.t / e.max);
                e.el.setAttribute('r', (4 + 40 * easeOutCubic(k)).toFixed(1));
                e.el.style.opacity = String(1 - k);
                if (k >= 1) { e.el.remove(); extras.splice(j, 1); }
            }

            if (!animacionTerminada || particulas.length || extras.length) {
                requestAnimationFrame(frame);
            } else {
                limpiar();
            }
        }

        requestAnimationFrame(frame);
        return true;
    }

    window.reproducirVfxLatigoCepa = reproducirVfxLatigoCepa;
    window.vfxLatigoCepaListo = function () { return listo; };
})();
