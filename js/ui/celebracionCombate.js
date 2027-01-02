// ============================================================
// 🎉 CELEBRACIÓN DE FIN DE COMBATE (solo visual)
// Archivo: js/ui/celebracionCombate.js
// ------------------------------------------------------------
// Recupera la celebración que hacía saltar a los Pokémon ganadores
// al acabar un combate y la integra con el sistema actual de
// resultado (VICTORIA / DERROTA), al mismo tiempo que el panel:
//
//   · Solo celebran las unidades supervivientes del ganador real
//     (las que el motor de combate entrega como vivas al terminar).
//     Nunca banquillo, derrotados ni el equipo perdedor.
//   · Los efectos se montan en capas externas ancladas a la posición
//     real de cada carta: haz de luz/aura/halo/anillo DETRÁS y
//     borde dorado/confeti DELANTE. En duelos las cartas se desplazan
//     visualmente hacia el entrenador derrotado, sin cambiar de casilla real.
//   · El sprite saltita (tres saltos o más) y su sombra se encoge/atenúa.
//   · La celebración dura lo mismo que la música de resultado (victoria /
//     derrota: 7,5 s + 1,2 s de fade = 8,7 s, constante de audio.js): el
//     foco, el anillo, el borde, los saltos y el confeti se reparten por
//     toda la duración y se apagan con el fade de la música. Si la fase da
//     menos tiempo, se comprime; con prefers-reduced-motion se omite.
//     Cancelable con cancelar() al abandonar la partida, reiniciar,
//     empezar otro combate o cambiar el tablero observado.
//   · Un combate = un `batallaId` único: un resultado duplicado no
//     repite la celebración (Set de combates ya celebrados).
//   · Si algo pide un renderizar() mientras se celebra, NO se cancela
//     ni se destruye el tablero: el repintado se aplaza y se ejecuta
//     una sola vez al terminar la celebración.
//   · Respeta prefers-reduced-motion (se omite) y el ajuste
//     "sin partículas" (se omite el confeti).
//   · No toca estado, vida, posiciones, hitboxes, economía ni
//     reglas de combate; no crea temporizadores de juego.
//
// API:
//   CelebracionCombate.reproducir(unidades, resolverCelda, opciones)
//       → Promise<{ estado: 'completed'|'skipped'|'cancelled'|'duplicate', duracion }>
//       opciones: { batallaId: 'r5-c12', ronda: 5, duracionMaxima: ms, ganador: 'jugador'|'rival' }
//       duracionMaxima: tope de tiempo disponible (por defecto, la duración
//       de la música de resultado). La duración nunca supera ese tope.
//   CelebracionCombate.cancelar(motivo)      → corta la celebración activa
//   CelebracionCombate.activa()              → boolean
//   CelebracionCombate.diferirRender(fn)     → aplaza un renderizar() al final
//   CelebracionCombate.reiniciar(motivo)     → cancela y olvida los combates celebrados
//   CelebracionCombate.duracionMaxima        → duración de la música (8700)
// ============================================================
(function () {
    'use strict';

    // Duración base de los tiempos originales de la celebración. Si la fase
    // da menos tiempo que esto, `compresion` (< 1) los acorta.
    const DURACION_BASE_MS = 2000;
    const DURACION_MIN_MS = 500;
    // Respaldo si no estuviera disponible la constante de audio.js
    // (7,5 s sonando + 1,2 s de fade = 8,7 s).
    const DURACION_MUSICA_FALLBACK_MS = 8700;
    const MAX_PARTICULAS_GLOBAL = 96;
    const PARTICULAS_POR_CARTA = 11;
    const PASO_RETRASO_MS = 55;
    const RETRASO_MAX_MS = 220;

    // 🎵 La celebración dura lo mismo que la música de resultado.
    function duracionMaximaMs() {
        try {
            if (typeof MUSICA_RESULTADO_DURACION_MS === 'number' && MUSICA_RESULTADO_DURACION_MS > 0) {
                return Math.round(MUSICA_RESULTADO_DURACION_MS);
            }
        } catch (e) { }
        return DURACION_MUSICA_FALLBACK_MS;
    }

    // Dorado predominante (3 de 7) + pasteles menta, celeste, rosa y crema.
    const COLORES_CONFETI = [
        '#F5D477', '#F5D477', '#F5D477',
        '#A3E5C4', '#B8DAFA', '#EAB0C9', '#FFF0C7'
    ];

    let sesionActiva = null;
    // 🆔 Combates que ya celebraron (evita repetir por un resultado duplicado).
    const combatesCompletados = new Set();

    function reducirMovimiento() {
        try {
            return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (e) { return false; }
    }

    function sinParticulas() {
        try {
            return !!(document.body && document.body.classList.contains('sin-particulas'));
        } catch (e) { return false; }
    }

    // Math.random solo para efectos visuales locales (nunca para resultados).
    function aleatorio(min, max) {
        return Math.random() * (max - min) + min;
    }

    function medirRect(el) {
        try {
            return el.getBoundingClientRect();
        } catch (e) {
            return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
        }
    }

    // Destinos visuales, sin tocar índices, ocupación ni formación de combate.
    // Medimos antes de mover las cartas y repetimos el cálculo al redimensionar.
    function centro(r) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function distancia2(a, b) {
        return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    }

    function cabeEnCasilla(p, ancho, alto, reservas) {
        const w = ancho / 2, h = alto / 2;
        if (p.x < w || p.y < h || p.x + w > window.innerWidth || p.y + h > window.innerHeight) return false;
        return !reservas.some(r => p.x + w > r.left - 10 && p.x - w < r.right + 10 &&
            p.y + h > r.top - 10 && p.y - h < r.bottom + 10);
    }

    function retirarDesplazamiento(s) {
        for (const anim of s.vuelos) anim.cancel();
        s.vuelos.length = 0;
        for (const c of s.celdas) {
            c.classList.remove('celebracion-destino');
            c.style.removeProperty('--destino-x');
            c.style.removeProperty('--destino-y');
        }
        s.destinos.clear();
    }

    function prepararDestinos(s) {
        if (!s.duelo) return;
        retirarDesplazamiento(s);
        const haciaDerecha = s.ganador === 'jugador';
        const entrenador = document.getElementById(haciaDerecha ? 'entrenadorSpriteEnemy' : 'entrenadorSpritePlayer');
        const avatar = entrenador && medirRect(entrenador);
        const elementos = Array.from(document.querySelectorAll('#playerBoard > .board-cell, #enemigoBoard > .board-cell'));
        const casillas = elementos.map(medirRect).filter(r => r.width > 1 && r.height > 1);
        if (!casillas.length) return;
        const objetivo = avatar && avatar.width > 1 && avatar.height > 1 ? centro(avatar) : {
            x: haciaDerecha ? Math.max(...casillas.map(r => r.right)) : Math.min(...casillas.map(r => r.left)),
            y: Math.max(...casillas.map(r => r.bottom))
        };
        const panel = document.getElementById('matchup-overlay');
        const titulo = window.TitulosFase && typeof window.TitulosFase.rectActual === 'function'
            ? window.TitulosFase.rectActual() : null;
        const reservas = [titulo, panel && medirRect(panel), avatar].filter(r => r && r.width && r.height);
        const origenes = s.celdas.map(celda => ({ celda, rect: medirRect(celda) }));
        const ancho = Math.max(...origenes.map(o => o.rect.width));
        const alto = Math.max(...origenes.map(o => o.rect.height));
        const opciones = casillas.map(centro).filter(p => cabeEnCasilla(p, ancho, alto, reservas))
            .sort((a, b) => distancia2(a, objetivo) - distancia2(b, objetivo));
        const destinos = [];
        for (const p of opciones) {
            if (destinos.some(q => Math.abs(q.x - p.x) < ancho - 1 && Math.abs(q.y - p.y) < alto - 1)) continue;
            destinos.push(p);
            if (destinos.length === origenes.length) break;
        }
        // Si en una pantalla muy pequeña no cabe el grupo, se conserva el
        // resultado despejado. No apilar cartas ni dejarlas debajo del panel.
        if (destinos.length !== origenes.length) return;
        // Intercambiar pares de destinos cuando reduce los cruces del recorrido.
        const puntos = origenes.map(o => centro(o.rect));
        for (let k = 0; k < destinos.length; k++) {
            let cambio = false;
            for (let i = 0; i < destinos.length; i++) {
                for (let j = i + 1; j < destinos.length; j++) {
                    const a = destinos[i], b = destinos[j];
                    if (distancia2(puntos[i], b) + distancia2(puntos[j], a) + 1 <
                        distancia2(puntos[i], a) + distancia2(puntos[j], b)) {
                        destinos[i] = b; destinos[j] = a; cambio = true;
                    }
                }
            }
            if (!cambio) break;
        }
        origenes.forEach(({celda, rect}, i) => {
            const dx = (destinos[i].x - puntos[i].x) * (celda.offsetWidth || rect.width) / rect.width;
            const dy = (destinos[i].y - puntos[i].y) * (celda.offsetHeight || rect.height) / rect.height;
            if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
            celda.style.setProperty('--destino-x', dx + 'px');
            celda.style.setProperty('--destino-y', dy + 'px');
            celda.classList.add('celebracion-destino');
            s.destinos.set(celda, {dx, dy});
        });
    }

    // Los efectos externos ya están anclados al punto de llegada. Cada
    // grupo viaja con su carta usando el mismo reloj y la misma curva.
    function animarDestinos(s) {
        if (!s.duelo) return;
        const opciones = {duration: 440, easing: 'cubic-bezier(.22,.72,.24,1)'};
        for (const g of s.grupos) {
            const d = s.destinos.get(g.celda);
            if (!d || typeof g.celda.animate !== 'function') continue;
            const {dx, dy} = d;
            const animar = (nodo, desde, hasta) => {
                if (nodo && nodo.animate) s.vuelos.push(nodo.animate([{translate: desde}, {translate: hasta}], opciones));
            };
            animar(g.celda, '0px 0px', dx + 'px ' + dy + 'px');
            for (const el of [g.foco, g.borde, g.confeti]) animar(el, -dx + 'px ' + -dy + 'px', '0px 0px');
        }
    }

    function describirUnidad(u) {
        return {
            pokemon: (u && u.pokemon && (u.pokemon.nombre || u.pokemon.id)) || '?',
            spriteUid: (u && u._spriteUid !== undefined && u._spriteUid !== null) ? u._spriteUid : null
        };
    }

    function describirCelda(celda) {
        if (!celda) return null;
        let tablero = '?';
        try { tablero = celda.closest('#playerBoard, #enemigoBoard') ? celda.closest('#playerBoard, #enemigoBoard').id : '?'; } catch (e) { }
        const nombre = celda.querySelector ? celda.querySelector('.unit-name') : null;
        return {
            tablero: tablero,
            indice: celda.dataset ? celda.dataset.indice : undefined,
            origTipo: celda.dataset ? celda.dataset.origTipo : undefined,
            origIndice: celda.dataset ? celda.dataset.origIndice : undefined,
            pokemon: nombre ? nombre.textContent : ''
        };
    }

    // Temporizador cancelable (se resuelve false si la señal se aborta).
    function esperar(ms, signal) {
        return new Promise(function (resolve) {
            if (signal && signal.aborted) { resolve(false); return; }
            let timer = 0;
            function limpiar() {
                clearTimeout(timer);
                if (signal) signal.removeEventListener('abort', alAbortar);
            }
            function alAbortar() {
                limpiar();
                resolve(false);
            }
            timer = setTimeout(function () {
                limpiar();
                resolve(true);
            }, Math.max(0, ms));
            if (signal) signal.addEventListener('abort', alAbortar, { once: true });
        });
    }

    // ========================================================
    // Capas externas (una pareja por tablero)
    // ========================================================
    function actualizarOrigenCapa(capa) {
        if (capa && capa.wrapper) {
            const r = medirRect(capa.wrapper);
            capa.x = r.left;
            capa.y = r.top;
        } else if (capa) {
            capa.x = 0;
            capa.y = 0;
        }
    }

    function obtenerCapa(sesion, celda) {
        let wrapper = null;
        try { wrapper = (celda.closest) ? celda.closest('.board-wrapper') : null; } catch (e) { wrapper = null; }
        for (let i = 0; i < sesion.capas.length; i++) {
            if (sesion.capas[i].wrapper === wrapper) return sesion.capas[i];
        }
        let trasera, delantera;
        if (wrapper) {
            trasera = document.createElement('div');
            trasera.className = 'celebracion-capa-trasera';
            trasera.setAttribute('aria-hidden', 'true');
            wrapper.insertBefore(trasera, wrapper.firstChild);

            delantera = document.createElement('div');
            delantera.className = 'celebracion-capa-delantera';
            delantera.setAttribute('aria-hidden', 'true');
            wrapper.appendChild(delantera);
        } else {
            // Respaldo: si la carta no vive en un .board-wrapper, se usa una
            // capa fija sobre el viewport (mismas coordenadas que el rect).
            trasera = document.createElement('div');
            trasera.className = 'celebracion-capa-trasera celebracion-capa-fija';
            trasera.setAttribute('aria-hidden', 'true');
            document.body.appendChild(trasera);

            delantera = document.createElement('div');
            delantera.className = 'celebracion-capa-delantera celebracion-capa-fija';
            delantera.setAttribute('aria-hidden', 'true');
            document.body.appendChild(delantera);
        }
        const capa = { wrapper: wrapper, trasera: trasera, delantera: delantera, x: 0, y: 0 };
        actualizarOrigenCapa(capa);
        sesion.capas.push(capa);
        return capa;
    }

    // ========================================================
    // Posicionar un grupo (foco, borde, confeti y sombra) sobre su carta
    // ========================================================
    // FOCO_RONDA1_V1: un único apoyo visual para foco y sombra.
    // Medir la silueta de los pies una vez, sin modificar ni sustituir el sprite.
    function apoyoVisibleRonda1(g) {
        const img=g.img, celda=g.celda;
        if(!img||img.offsetParent!==celda||!img.offsetWidth||!img.offsetHeight)return null;
        const iw=img.offsetWidth, ih=img.offsetHeight;
        const cs=window.getComputedStyle(img);
        const flip=Number(cs.getPropertyValue('--sprite-flip'))<0?-1:1;
        const rawOffset=cs.getPropertyValue('--sprite-offset-x').trim();
        const n=parseFloat(rawOffset)||0;
        const ox=(rawOffset.endsWith('%')?iw*n/100:n)*flip;
        const nw=img.naturalWidth||iw, nh=img.naturalHeight||ih;
        const fit=Math.min(iw/nw,ih/nh), sw=nw*fit, sh=nh*fit;
        // Leer alfa del fotograma visible; si la imagen no es legible por
        // CORS, usar su caja visual ajustada (no se bloquea la celebración).
        if(!g.apoyoAlfa){
            let ax=.5, ay=1, span=.5;
            try {
                const cv=document.createElement('canvas');
                const f=Math.min(1,256/Math.max(nw,nh));
                cv.width=Math.max(1,Math.round(nw*f));cv.height=Math.max(1,Math.round(nh*f));
                const cx=cv.getContext('2d',{willReadFrequently:true});
                cx.drawImage(img,0,0,cv.width,cv.height);
                const w=cv.width,h=cv.height,a=cx.getImageData(0,0,w,h).data;
                let top=h,bottom=-1;
                for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>100){top=Math.min(top,y);bottom=Math.max(bottom,y);}
                if(bottom>=top){
                    const start=Math.max(top,bottom-Math.max(2,Math.round((bottom-top)*.12)));
                    let sum=0,count=0,l=w,r=-1;
                    for(let y=start;y<=bottom;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>100){
                        const weight=1+(y-start)/Math.max(1,bottom-start);
                        sum+=(x+.5)*weight;count+=weight;l=Math.min(l,x);r=Math.max(r,x);
                    }
                    if(count){ax=sum/count/w;ay=(bottom+1)/h;span=(r-l+1)/w;}
                }
            }catch(e){}
            g.apoyoAlfa={ax,ay,span};
        }
        const {ax,ay,span}=g.apoyoAlfa;
        const posX=flip<0?1-ax:ax;
        // offsetTop/Left no incluyen translate de salto o ataque: el suelo
        // permanece fijo, también al cambiar tamaño de ventana en pleno salto.
        return {
            x:img.offsetLeft+ox+(iw-sw)/2+sw*posX,
            y:img.offsetTop+ih-sh+sh*ay,
            sw:Math.max(4,Math.min(iw*.8,Math.max(iw*.45,sw*span*1.65))),
            sh:Math.max(4,ih*.15)
        };
    }

    function colocarGrupo(g) {
        if (!g || !g.celda) return;
        const capa = g.capa;
        actualizarOrigenCapa(capa);
        const rect = medirRect(g.celda);
        const x = rect.left - capa.x;
        const y = rect.top - capa.y;
        const w = rect.width;
        const h = rect.height;
        g.ancho = w;
        g.alto = h;
        const apoyo=g.ronda1?apoyoVisibleRonda1(g):null;
        const escalaX=w/Math.max(1,g.celda.offsetWidth||w);
        const escalaY=h/Math.max(1,g.celda.offsetHeight||h);
        const focoX=apoyo?x+(apoyo.x+g.celda.clientLeft)*escalaX-w/2:x;

        if (g.foco) {
            g.foco.style.left = focoX + 'px';
            g.foco.style.top = y + 'px';
            g.foco.style.width = w + 'px';
            g.foco.style.height = h + 'px';
            // Pie real en vez de la antigua base de carta.
            // La animación de saltos no debe desplazar el foco: guardar el anclaje.
            if(apoyo)g.pieRatio=Math.max(.45,Math.min(1,(apoyo.y+g.celda.clientTop)*escalaY/Math.max(1,h)));
            else if (g.img && !Number.isFinite(g.pieRatio)) {
                const ir = medirRect(g.img);
                g.pieRatio = Math.max(.45, Math.min(.95, (ir.top + ir.height - rect.top) / Math.max(1,h)));
            }
            g.foco.style.setProperty('--celebration-pie', ((1 - (g.pieRatio || .91))*100).toFixed(2)+'%');
        }
        if (g.borde) {
            g.borde.style.left = x + 'px';
            g.borde.style.top = y + 'px';
            g.borde.style.width = w + 'px';
            g.borde.style.height = h + 'px';
        }
        if (g.confeti) {
            g.confeti.style.left = focoX + 'px';
            g.confeti.style.top = y + 'px';
            g.confeti.style.width = w + 'px';
            g.confeti.style.height = h + 'px';
        }
        // SOMBRA_RONDA1_V2: foco y sombra comparten el mismo contenedor.
        // Evita que la rejilla aplique un origen de coordenadas distinto
        // a una sombra absoluta insertada como hija de la casilla.
        if (g.sombra && g.ronda1 && g.foco) {
            const ir=medirRect(g.img);
            const sw=apoyo?apoyo.sw*escalaX:Math.max(4,ir.width*.8);
            const sh=apoyo?apoyo.sh*escalaY:Math.max(4,ir.height*.15);
            const sombra=g.sombra;
            if(sombra.parentNode!==g.foco)g.foco.appendChild(sombra);
            sombra.style.left='50%';
            sombra.style.top='calc(100% - var(--celebration-pie,9%))';
            sombra.style.marginLeft=(-sw/2)+'px';
            sombra.style.marginTop=(-sh/2)+'px';
            sombra.style.width=sw+'px';
            sombra.style.height=sh+'px';
            // La capa de foco no hereda los tiempos de la celda.
            for(const prop of ['--celebration-salto-ciclo','--celebration-salto-inicio','--celebration-saltos']){
                sombra.style.setProperty(prop,g.celda.style.getPropertyValue(prop));
            }
        } else if (g.sombra && g.img) {
            // La sombra original es el background del sprite:
            // radial-gradient(ellipse 40% 7% at 50% 95%) → ancho 80%, alto 14%,
            // centrada en (50%, 95%) del rectángulo real del <img>.
            const ir = medirRect(g.img);
            const sw = Math.max(4, ir.width * 0.80);
            const sh = Math.max(4, ir.height * 0.15);
            let bordeL = 0, bordeT = 0;
            try {
                const cs = window.getComputedStyle ? window.getComputedStyle(g.celda) : null;
                if (cs) {
                    bordeL = parseFloat(cs.borderLeftWidth) || 0;
                    bordeT = parseFloat(cs.borderTopWidth) || 0;
                }
            } catch (e) { }
            const cx = (ir.left - rect.left - bordeL) + ir.width * 0.5;
            const cy = (ir.top - rect.top - bordeT) + ir.height * 0.95;
            g.sombra.style.left = (cx - sw / 2) + 'px';
            g.sombra.style.top = (cy - sh / 2) + 'px';
            g.sombra.style.width = sw + 'px';
            g.sombra.style.height = sh + 'px';
        }
    }

    // ========================================================
    // Confeti individual de una carta
    // ========================================================
    // `compresion` (≤ 1) solo baja de 1 si la fase da menos tiempo que la
    // duración base. `finActivo` es el instante (ms) en que la luz empieza a
    // apagarse (85 % de la celebración): ahí deja de caer confeti.
    function crearParticulas(contenedor, cantidad, grupo, compresion, finActivo) {
        if (!contenedor || cantidad <= 0) return;
        const alto = Math.max(1, grupo.alto || 1);
        const frag = document.createDocumentFragment();
        for (let i = 0; i < cantidad; i++) {
            const p = document.createElement('span');
            p.className = 'celebracion-particula' + (i % 5 === 0 ? ' celebracion-particula-estrella' : '');
            p.setAttribute('aria-hidden', 'true');
            p.style.setProperty('--particle-color', COLORES_CONFETI[Math.floor(Math.random() * COLORES_CONFETI.length)]);
            p.style.setProperty('--particle-x', (i % 2 ? aleatorio(65, 98) : aleatorio(1, 34)).toFixed(2) + '%');
            p.style.setProperty('--particle-width', aleatorio(2, 4).toFixed(2) + 'px');
            p.style.setProperty('--particle-height', aleatorio(3, 6).toFixed(2) + 'px');
            p.style.setProperty('--particle-drift', aleatorio(-16, 16).toFixed(1) + 'px');
            p.style.setProperty('--particle-fall', (alto * 1.7).toFixed(1) + 'px');
            p.style.setProperty('--particle-rotation', Math.round(aleatorio(0, 360)) + 'deg');
            // Caída natural (~0,9–1,4 s). Si la celebración dura más (música
            // de 8,7 s), cada partícula repite su caída (vuelve a empezar
            // arriba con opacidad 0) hasta el apagado de la luz: así hay
            // confeti durante toda la celebración sin superar el límite de
            // partículas. Con 2 s de celebración se mantiene 1 sola caída.
            const duracionCiclo = Math.max(150, Math.round(aleatorio(900, 1400) * compresion));
            const retrasoParticula = Math.round((grupo.retraso * 0.6 + aleatorio(100, 330)) * compresion);
            const repeticiones = Math.max(1, Math.floor((finActivo - retrasoParticula) / duracionCiclo));
            p.style.setProperty('--particle-duration', duracionCiclo + 'ms');
            p.style.setProperty('--particle-delay', retrasoParticula + 'ms');
            p.style.setProperty('--particle-count', String(repeticiones));
            frag.appendChild(p);
        }
        contenedor.appendChild(frag);
    }

    // ========================================================
    // Montaje visual de la celebración
    // ========================================================
    function montar(sesion, compresion) {
        const celdas = sesion.celdas;
        const duracion = sesion.duracion;
        // La luz empieza a apagarse en el 85 % de la celebración, a la vez que
        // el fade-out de la música: saltos, anillo y confeti se detienen ahí.
        const finActivo = Math.round(duracion * 0.85);
        // Saltos: cada salto dura 450 ms (se acorta si la fase da menos
        // tiempo) y se repiten hasta el apagado de la luz. Con la duración
        // base (2 s) salen 3 saltos por carta, como antes; con la música
        // completa (~8,7 s) los Pokémon siguen saltando toda la celebración.
        const cicloSalto = Math.max(120, Math.round((duracion >= 3000 ? 650 : 450) * compresion));
        // Anillo: pulso de 850 ms repetido durante toda la celebración.
        const cicloAnillo = Math.max(160, Math.round(850 * compresion));
        const porCarta = Math.max(1, Math.min(PARTICULAS_POR_CARTA, Math.floor(MAX_PARTICULAS_GLOBAL / celdas.length)));
        const pintarConfeti = !sinParticulas();

        for (let i = 0; i < celdas.length; i++) {
            const celda = celdas[i];
            const retraso = Math.round(Math.min(i * PASO_RETRASO_MS, RETRASO_MAX_MS) * compresion);
            const img = celda.querySelector('.unit-sprite');
            const capa = obtenerCapa(sesion, celda);

            // --- Foco de luz celeste (capa trasera: detrás de la carta) ---
            // --celebration-duracion: el foco (y el borde) se encienden y se
            // apagan a lo largo de TODA la celebración (keyframes 0 %–100 %).
            const foco = document.createElement('div');
            foco.className = 'celebracion-foco';
            foco.setAttribute('aria-hidden', 'true');
            foco.style.setProperty('--celebration-delay', retraso + 'ms');
            foco.style.setProperty('--celebration-duracion', duracion + 'ms');
            const retrasoAnillo = retraso + Math.round(160 * compresion);
            const pulsosAnillo = Math.max(2, Math.floor((finActivo - retrasoAnillo) / cicloAnillo));
            foco.style.setProperty('--celebration-anillo-ciclo', cicloAnillo + 'ms');
            foco.style.setProperty('--celebration-anillo-retraso', retrasoAnillo + 'ms');
            foco.style.setProperty('--celebration-anillo-pulsos', String(pulsosAnillo));
            const partes = ['celebracion-haz', 'celebracion-aura', 'celebracion-halo', 'celebracion-anillo'];
            for (let l = 0; l < partes.length; l++) {
                const parte = document.createElement('div');
                parte.className = partes[l];
                parte.setAttribute('aria-hidden', 'true');
                foco.appendChild(parte);
            }
            capa.trasera.appendChild(foco);

            // No dibujar marcos rectangulares: sólo foco, anillo, confeti y salto.
            const borde = null;

            // --- Confeti individual (capa delantera) ---
            const confeti = document.createElement('div');
            confeti.className = 'celebracion-confeti';
            confeti.setAttribute('aria-hidden', 'true');
            capa.delantera.appendChild(confeti);

            // --- Sombra propia de la celebración (dentro de la carta) ---
            let sombra = null;
            if (img) {
                sombra = document.createElement('div');
                sombra.className = 'celebracion-sombra';
                sombra.setAttribute('aria-hidden', 'true');
                if(Number(sesion.ronda)===1 && sesion.ganador==='jugador' && !sesion.duelo){
                    foco.appendChild(sombra);
                }else{
                    celda.insertBefore(sombra, celda.firstChild);
                }
            }
            // Variables de salto/sombra en la celda (las heredan el sprite y
            // la sombra): inicio = 200 ms + retraso de la carta; repeticiones
            // hasta el apagado de la luz (mínimo 3 saltos).
            const inicioSalto = retraso + Math.round(200 * compresion);
            const saltos = Math.max(3, Math.floor((finActivo - inicioSalto) / cicloSalto));
            celda.style.setProperty('--celebration-delay', retraso + 'ms');
            celda.style.setProperty('--celebration-salto-ciclo', cicloSalto + 'ms');
            celda.style.setProperty('--celebration-salto-inicio', inicioSalto + 'ms');
            celda.style.setProperty('--celebration-saltos', String(saltos));

            const grupo = {
                celda: celda,
                ronda1: Number(sesion.ronda)===1 && sesion.ganador==='jugador' && !sesion.duelo,
                img: img,
                foco: foco,
                borde: borde,
                confeti: confeti,
                sombra: sombra,
                capa: capa,
                retraso: retraso,
                ancho: 0,
                alto: 0
            };
            colocarGrupo(grupo);
            if (pintarConfeti) crearParticulas(confeti, porCarta, grupo, compresion, finActivo);
            sesion.grupos.push(grupo);
        }
    }

    // ========================================================
    // Limpieza completa (sin dejar nodos, clases, variables ni listeners)
    // ========================================================
    function limpiarSesion(sesion) {
        if (!sesion) return;
        if (sesion.duelo) retirarDesplazamiento(sesion);
        try {
            if (sesion.alRedimensionar) {
                window.removeEventListener('resize', sesion.alRedimensionar);
                window.removeEventListener('orientationchange', sesion.alRedimensionar);
                sesion.alRedimensionar = null;
            }
        } catch (e) {
            console.error('[CELEBRACIÓN] Error al quitar listeners de tamaño', e);
        }

        for (let i = 0; i < sesion.celdas.length; i++) {
            const celda = sesion.celdas[i];
            try {
                celda.classList.remove('is-celebrating');
                celda.style.removeProperty('--celebration-delay');
                celda.style.removeProperty('--celebration-salto-ciclo');
                celda.style.removeProperty('--celebration-salto-inicio');
                celda.style.removeProperty('--celebration-saltos');
                const sombras = celda.querySelectorAll(':scope > .celebracion-sombra');
                for (let s = 0; s < sombras.length; s++) sombras[s].remove();
            } catch (e) {
                console.error('[CELEBRACIÓN] Error al limpiar una carta', e);
            }
        }
        for (let i = 0; i < sesion.capas.length; i++) {
            try { sesion.capas[i].trasera.remove(); } catch (e) { console.error('[CELEBRACIÓN] Error al quitar capa trasera', e); }
            try { sesion.capas[i].delantera.remove(); } catch (e) { console.error('[CELEBRACIÓN] Error al quitar capa delantera', e); }
        }
        sesion.grupos.length = 0;
        sesion.capas.length = 0;
    }

    // Cancela la celebración activa. `motivo` queda en consola para saber
    // qué función o evento la cortó.
    function cancelar(motivo) {
        const s = sesionActiva;
        if (!s) return false;
        sesionActiva = null;
        const nDiferidos = s.renderDiferido.length;
        s.renderDiferido.length = 0;
        console.warn('[CELEBRACIÓN] CANCELADA', {
            batalla: s.batallaId || null,
            ronda: s.ronda,
            motivo: motivo || 'sin motivo especificado',
            rendersDiferidosDescartados: nDiferidos
        });
        try { s.controlador.abort(); } catch (e) { console.error('[CELEBRACIÓN] Error al abortar la espera', e); }
        try { limpiarSesion(s); } catch (e) { console.error('[CELEBRACIÓN] Error al limpiar la celebración', e); }
        return true;
    }

    // Aplaza un renderizar() completo hasta que acabe la celebración (si no
    // hay celebración activa, se ejecuta en el acto).
    function diferirRender(fn) {
        if (typeof fn !== 'function') return;
        const s = sesionActiva;
        if (!s) {
            try { fn(); } catch (e) { console.error('[CELEBRACIÓN] Error en render inmediato', e); }
            return;
        }
        if (s.renderDiferido.indexOf(fn) === -1) s.renderDiferido.push(fn);
    }

    // Cancela y olvida los combates ya celebrados (partida nueva / reinicio).
    function reiniciar(motivo) {
        cancelar(motivo || 'reinicio de partida');
        combatesCompletados.clear();
    }

    // ========================================================
    // API principal
    // ========================================================
    async function reproducir(unidades, resolverCelda, opciones) {
        const op = opciones || {};
        const batallaId = (op.batallaId !== undefined && op.batallaId !== null && op.batallaId !== '') ? String(op.batallaId) : '';
        const ronda = op.ronda;

        // 🆔 Sin identificador de combate no se puede deduplicar: no se celebra.
        if (!batallaId) {
            console.warn('[CELEBRACIÓN] Omitida: falta el ID del combate (batallaId)');
            return { estado: 'skipped', duracion: 0 };
        }
        // Un resultado duplicado del mismo combate no repite la celebración.
        if (combatesCompletados.has(batallaId)) {
            console.warn('[CELEBRACIÓN] Omitida: este combate ya celebró', { batalla: batallaId, ronda: ronda });
            return { estado: 'duplicate', duracion: 0 };
        }
        if (sesionActiva && sesionActiva.batallaId === batallaId) {
            console.warn('[CELEBRACIÓN] Omitida: ya está en ejecución', { batalla: batallaId, ronda: ronda });
            return { estado: 'duplicate', duracion: 0 };
        }
        if (!Array.isArray(unidades) || !unidades.length) {
            console.warn('[CELEBRACIÓN] Omitida: sin supervivientes', { batalla: batallaId, ronda: ronda });
            return { estado: 'skipped', duracion: 0 };
        }
        if (typeof resolverCelda !== 'function') {
            console.warn('[CELEBRACIÓN] Omitida: no se recibió resolvedor de cartas', { batalla: batallaId });
            return { estado: 'skipped', duracion: 0 };
        }

        console.log('[CELEBRACIÓN] Supervivientes encontrados', {
            batalla: batallaId,
            ronda: ronda,
            ganador: op.ganador || null,
            total: unidades.length,
            unidades: unidades.map(describirUnidad)
        });

        if (reducirMovimiento()) {
            console.log('[CELEBRACIÓN] Omitida: prefers-reduced-motion activo', { batalla: batallaId });
            return { estado: 'skipped', duracion: 0 };
        }

        // Nunca dos celebraciones simultáneas (de un combate anterior).
        if (sesionActiva) cancelar('inicio de nueva celebración');

        // Cartas reales de las unidades ganadoras (nunca se crean cartas nuevas).
        const celdas = [];
        const sinCarta = [];
        for (let i = 0; i < unidades.length; i++) {
            const u = unidades[i];
            let celda = null;
            try {
                celda = resolverCelda(u);
            } catch (e) {
                console.error('[CELEBRACIÓN] Error resolviendo la carta de una unidad', e, describirUnidad(u));
                celda = null;
            }
            const valida = !!(celda && celda.isConnected && celda.classList && celda.classList.contains('has-unit'));
            if (!valida) {
                sinCarta.push(describirUnidad(u));
                continue;
            }
            if (celdas.indexOf(celda) === -1) celdas.push(celda);
        }

        console.log('[CELEBRACIÓN] Cartas encontradas', {
            batalla: batallaId,
            ronda: ronda,
            encontradas: celdas.length,
            de: unidades.length,
            celdas: celdas.map(describirCelda)
        });
        if (sinCarta.length) {
            console.warn('[CELEBRACIÓN] Supervivientes sin carta visible en el tablero', { batalla: batallaId, unidades: sinCarta });
        }
        if (!celdas.length) {
            console.warn('[CELEBRACIÓN] Omitida: ninguna carta encontrada en el tablero', { batalla: batallaId, ronda: ronda });
            return { estado: 'skipped', duracion: 0 };
        }

        // 🎵 Duración = la de la música de resultado (victoria/derrota), sin
        //    superar el tope de tiempo que pase quien llama. Si la fase da
        //    menos tiempo que la duración base (2000 ms), se comprime.
        const maxMs = duracionMaximaMs();
        const pedida = Number(op.duracionMaxima);
        const disponible = (Number.isFinite(pedida) && pedida > 0) ? pedida : maxMs;
        const duracion = Math.round(Math.min(maxMs, disponible));
        console.log('[CELEBRACIÓN] Tiempo disponible', {
            batalla: batallaId,
            ronda: ronda,
            duracionMaxima: disponible,
            duracionMusica: maxMs,
            duracion: duracion,
            cartas: celdas.length
        });
        if (disponible < DURACION_MIN_MS) {
            console.warn('[CELEBRACIÓN] Omitida: tiempo insuficiente', { batalla: batallaId, disponible: disponible, minimo: DURACION_MIN_MS });
            return { estado: 'skipped', duracion: 0 };
        }
        const compresion = Math.min(1, duracion / DURACION_BASE_MS);

        const controlador = new AbortController();
        const sesion = {
            batallaId: batallaId,
            ronda: ronda,
            controlador: controlador,
            celdas: celdas,
            duelo: document.body.classList.contains('is-showing-result'),
            ganador: op.ganador,
            destinos: new Map(),
            vuelos: [],
            capas: [],
            grupos: [],
            renderDiferido: [],
            duracion: duracion,
            alRedimensionar: null
        };
        sesionActiva = sesion;

        let completada = false;
        console.log('[CELEBRACIÓN] INICIO', {
            batalla: batallaId,
            ronda: ronda,
            cartas: celdas.length,
            duracion: duracion,
            escala: Number(compresion.toFixed(3))
        });

        try {
            prepararDestinos(sesion);
            if (sesion.duelo && sesion.destinos.size !== celdas.length) {
                console.warn('[CELEBRACIÓN] Sin espacio libre para todo el equipo');
                return { estado: 'skipped', duracion: 0 };
            }
            montar(sesion, compresion);
            animarDestinos(sesion);

            // Arrancar las animaciones de las cartas desde su fotograma inicial.
            void document.body.offsetWidth;
            for (let i = 0; i < celdas.length; i++) {
                celdas[i].classList.add('is-celebrating');
                console.log('[CELEBRACIÓN] Carta activada', {
                    batalla: batallaId,
                    indice: i,
                    retraso: Math.round(Math.min(i * PASO_RETRASO_MS, RETRASO_MAX_MS) * compresion),
                    celda: describirCelda(celdas[i])
                });
            }

            // Recolocar si cambia el tamaño de la ventana durante la celebración.
            let raf = 0;
            sesion.alRedimensionar = function () {
                if (raf) return;
                const pedir = (typeof requestAnimationFrame === 'function')
                    ? requestAnimationFrame
                    : function (fn) { return setTimeout(fn, 33); };
                raf = pedir(function () {
                    raf = 0;
                    if (sesionActiva !== sesion) return;
                    prepararDestinos(sesion);
                    if (sesion.duelo && sesion.destinos.size !== celdas.length) {
                        cancelar('sin sitio tras cambiar el tamaño de pantalla');
                        return;
                    }
                    for (let i = 0; i < sesion.grupos.length; i++) colocarGrupo(sesion.grupos[i]);
                });
            };
            try {
                window.addEventListener('resize', sesion.alRedimensionar);
                window.addEventListener('orientationchange', sesion.alRedimensionar);
            } catch (e) { console.error('[CELEBRACIÓN] No se pudo escuchar el tamaño de ventana', e); }

            const ok = await esperar(duracion, controlador.signal);
            if (!ok) {
                // cancelar() ya registró el motivo y limpió la sesión.
                return { estado: 'cancelled', duracion: 0 };
            }
            completada = true;
            combatesCompletados.add(batallaId);
            console.log('[CELEBRACIÓN] FINALIZADA', { batalla: batallaId, ronda: ronda, duracion: duracion });
            return { estado: 'completed', duracion: duracion };
        } catch (e) {
            console.error('[CELEBRACIÓN] ERROR REAL', e);
            return { estado: 'error', duracion: 0 };
        } finally {
            // Evitar que una celebración anterior limpie una más reciente.
            if (sesionActiva === sesion) {
                sesionActiva = null;
                limpiarSesion(sesion);
                // Repintados que llegaron durante la celebración: se ejecutan
                // ahora (una sola vez) para no perder la actualización ni
                // destruir las cartas mientras celebraban.
                if (completada && sesion.renderDiferido.length) {
                    const pendientes = sesion.renderDiferido.splice(0);
                    console.log('[CELEBRACIÓN] Ejecutando renders diferidos', { batalla: batallaId, cantidad: pendientes.length });
                    for (let i = 0; i < pendientes.length; i++) {
                        try { pendientes[i](); } catch (e) { console.error('[CELEBRACIÓN] Error en render diferido', e); }
                    }
                }
            }
        }
    }

    function activa() {
        return !!sesionActiva;
    }

    // Limpieza al abandonar / cambiar de partida sin pasar por cancelar().
    try {
        window.addEventListener('pagehide', function () { cancelar('pagehide'); });
    } catch (e) { console.error('[CELEBRACIÓN] No se pudo escuchar pagehide', e); }

    window.CelebracionCombate = {
        reproducir: reproducir,
        cancelar: cancelar,
        activa: activa,
        diferirRender: diferirRender,
        reiniciar: reiniciar,
        duracionMaxima: duracionMaximaMs()
    };
})();
