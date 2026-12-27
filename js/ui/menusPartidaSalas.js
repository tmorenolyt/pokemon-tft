/*
 * Presentación independiente: Partida rápida, Crear sala y Sala de espera.
 * Reutiliza los controles y renderizadores del juego. No modifica la selección,
 * la contraseña, las peticiones de red, el inicio ni las reglas del servidor.
 */
(function () {
    'use strict';
    if (window.MenusPartidaSalas) return;

    const estados = new WeakMap();
    const sprites = {
        rojo: 'rojo', azul: 'gary', gary: 'gary', plata: 'rival', rival: 'rival',
        verde: 'verde', cristal: 'cristal', amarillo: 'amarillo', oro: 'oro', rubi: 'rubi'
    };
    // La versión actual de servidor-online.js admite 2 personas + 6 rivales IA.
    // No simular un interruptor de rellenar con CPU que el servidor no ofrece.
    const HUMANOS = 4;
    const TOTAL = 8;
    // Cuatro plazas delante (las primeras dos cerca del centro) y cuatro
    // detrás, ligeramente escalonadas. Una alta nunca desplaza a otro jugador.
    const posiciones = [
        [.425, .725], [.575, .725], [.275, .725], [.725, .725],
        [.345, .55], [.655, .55], [.448, .55], [.552, .55]
    ];
    const tr = (es, en) => {
        try { if (typeof window.tJuego === 'function') return window.tJuego(es, en); } catch (e) { }
        return window.idiomaJuego === 'en' ? en : es;
    };
    function estado(vista) {
        if (!estados.has(vista)) estados.set(vista, {});
        return estados.get(vista);
    }
    function elemento(tag, clase, txt) {
        const el = document.createElement(tag);
        el.className = clase;
        if (txt !== undefined) el.textContent = txt;
        return el;
    }
    function texto(el, valor) {
        if (el && el.textContent !== valor) el.textContent = valor;
    }
    function traducible(el, es, en) {
        if (!el) return;
        el.setAttribute('data-es', es);
        el.setAttribute('data-en', en);
        texto(el, tr(es, en));
    }
    function observar(el, callback, options) {
        if (!el || typeof MutationObserver === 'undefined') return null;
        const obs = new MutationObserver(callback);
        obs.observe(el, options || { childList: true });
        return obs;
    }
    function visible(v) { return v && v.classList.contains('activa'); }
    function proteger(fn) {
        try { return fn(); }
        catch (e) { console.warn('Menús de partida: mejora visual', e); }
    }

    /* ----- Selector de escenario: conservar los botones reales ----- */
    function actualizarCarrusel(cards, selector, iniciar) {
        if (!cards) return;
        const botones = Array.from(cards.querySelectorAll(selector));
        botones.forEach(btn => btn.setAttribute('aria-pressed', String(btn.classList.contains('seleccionada'))));
        const activo = botones.find(btn => btn.classList.contains('seleccionada'));
        if (!activo || !iniciar || !cards.clientWidth) return;
        // La arena guardada puede estar fuera de los 4 primeros escenarios.
        // Desplazar solo el carrusel, nunca la pantalla o el menú.
        const area = cards.getBoundingClientRect();
        const r = activo.getBoundingClientRect();
        if (r.left < area.left || r.right > area.right) {
            cards.scrollLeft += r.left - area.left - (area.width - r.width) / 2;
        }
    }

    function prepararRapida(v) {
        const s = estado(v);
        const wrap = v.querySelector('.pr-wrap');
        const panel = v.querySelector('.pr-panel-izq');
        const detalle = v.querySelector('.pr-detalle');
        const carrusel = v.querySelector('.pr-carrusel');
        const cuerpo = v.querySelector('.pr-cuerpo');
        const pie = v.querySelector('.pr-pie');
        const cards = v.querySelector('#prCards');
        if (!wrap || !panel || !detalle || !carrusel || !cuerpo || !pie || !cards) return false;
        if (!s.preparado) {
            // El detalle ya tiene nombre, descripción, bloqueo y fondo dinámicos.
            // Solo cambia su posición y aspecto. No se duplica ningún selector.
            panel.insertBefore(detalle, carrusel);
            wrap.appendChild(pie);
            v.classList.add('mr-menu', 'mr-rapida');
            s.preparado = true;
            s.cards = cards;
            s.obsCards = observar(cards, () => proteger(() => actualizarCarrusel(cards, '.pr-card', false)));
        }
        actualizarCarrusel(cards, '.pr-card', visible(v));
        return true;
    }

    function pintarArenaCrear(v) {
        const cards = v.querySelector('#csArenaCards');
        const hero = v.querySelector('.mr-create-hero');
        if (!cards || !hero) return;
        actualizarCarrusel(cards, '.cs-arena-card', false);
        const elegido = cards.querySelector('.cs-arena-card.seleccionada');
        const thumb = elegido && elegido.querySelector('.cs-arena-thumb');
        const img = hero.querySelector('.mr-create-preview');
        if (img && thumb) {
            const fondo = thumb.style.backgroundImage;
            if (img.style.backgroundImage !== fondo) img.style.backgroundImage = fondo;
        }
        texto(hero.querySelector('.mr-create-name'), elegido ? (elegido.title || elegido.getAttribute('aria-label') || '') : '');
    }

    function prepararCrear(v) {
        const s = estado(v);
        const cuerpo = v.querySelector('.cs-cuerpo');
        const filas = v.querySelector('.cs-filas');
        const arena = v.querySelector('.cs-panel-arena');
        const ficha = v.querySelector('#csPanelDer');
        const cards = v.querySelector('#csArenaCards');
        const carrusel = arena && arena.querySelector('.cs-carrusel');
        if (!cuerpo || !filas || !arena || !ficha || !cards || !carrusel) return false;
        if (!s.preparado) {
            const titulo = arena.querySelector('.cs-ptxt b');
            traducible(titulo, 'Escenario', 'Stage');
            const cab = v.querySelector('.cs-titulos h1');
            traducible(cab, 'Crear sala', 'Create room');

            const hero = elemento('div', 'mr-create-hero');
            hero.appendChild(elemento('div', 'mr-create-preview'));
            hero.appendChild(elemento('b', 'mr-create-name'));
            arena.insertBefore(hero, carrusel);

            // Mover los elementos, nunca clonarlos: los eventos, valores de
            // entrada, ids, foco y referencias del juego siguen siendo válidos.
            cuerpo.insertBefore(arena, filas);
            const cabeza = elemento('h2', 'mr-config-title');
            traducible(cabeza, 'Configuración de sala', 'Room settings');
            filas.insertBefore(cabeza, filas.firstChild);
            filas.appendChild(ficha);
            v.classList.add('mr-menu', 'mr-crear');
            s.preparado = true;
            s.cards = cards;
            s.obsCards = observar(cards, () => proteger(() => pintarArenaCrear(v)));
        }
        pintarArenaCrear(v);
        actualizarCarrusel(cards, '.cs-arena-card', visible(v));
        return true;
    }

    /* ----- Unirse a sala: código principal + historial local ----- */
    const codigoAyuda = ['Introduce los 4 caracteres del código.', 'Enter the 4-character room code.'];
    function ajustarCampoCodigo(v) {
        const s = estado(v);
        if (!s.codigo || !s.input) return;
        const casillas = Array.from(s.codigo.querySelectorAll('.un-casilla'));
        // Por defecto el input es visible; superponerlo únicamente cuando
        // existen las cuatro casillas decorativas. No sustituir el input real.
        s.codigo.classList.toggle('mr-code-segments', casillas.length === 4);
        if (casillas.length === 4 && visible(v) && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
                if (!visible(v)) return;
                // Protección frente a estilos externos que colapsen las
                // casillas: volver a un campo de texto visible e interactivo.
                const visibles = casillas.every(c => {
                    const r = c.getBoundingClientRect();
                    return r.width >= 24 && r.height >= 34;
                });
                if (!visibles) s.codigo.classList.remove('mr-code-segments');
            });
        }
    }

    function pintarCasillasVisibles(s, animar) {
        const valor = s.input.value;
        const casillas = Array.from(s.codigo.querySelectorAll('.un-casilla'));
        const enfocado = document.activeElement === s.input;
        const cursor = Math.min(valor.length, 3);
        casillas.forEach((c, i) => {
            // No depender de que el renderizador del bundle consiga dibujar
            // los caracteres después de escribir, borrar, pegar o enfocar.
            texto(c, valor[i] || '');
            c.classList.toggle('llena', i < valor.length);
            c.classList.toggle('activa', enfocado && i === cursor);
            if (animar && valor[i] && valor[i] !== (s.ultimoCodigo || '')[i]) {
                c.classList.remove('mr-code-pop');
                void c.offsetWidth;
                c.classList.add('mr-code-pop');
            } else if (!valor[i]) c.classList.remove('mr-code-pop');
        });
        if (animar) s.ultimoCodigo = valor;
    }

    function estadoCodigo(v, error) {
        const s = estado(v);
        if (!s.input) return;
        // La entrada real permanece en el DOM con el mismo ID e interacción.
        const valor = String(s.input.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
        if (s.input.value !== valor) s.input.value = valor;
        const valido = /^[A-Z0-9]{4}$/.test(valor);
        s.unirse.classList.toggle('mr-code-complete', valido);
        if (error) {
            clearTimeout(s.errorTimer);
            s.codigo.classList.remove('error');
            // Reiniciar el efecto si vuelve a intentarlo sin completar el código.
            void s.codigo.offsetWidth;
            s.codigo.classList.add('error');
            s.input.setAttribute('aria-invalid', 'true');
            s.ayuda.classList.add('mr-code-error');
            texto(s.ayuda, tr(codigoAyuda[0], codigoAyuda[1]));
            s.input.focus();
            s.errorTimer = setTimeout(() => s.codigo.classList.remove('error'), 600);
        } else {
            s.codigo.classList.remove('error');
            s.input.removeAttribute('aria-invalid');
            s.ayuda.classList.remove('mr-code-error');
            texto(s.ayuda, tr(codigoAyuda[0], codigoAyuda[1]));
        }
        pintarCasillasVisibles(s, true);
        return valido;
    }

    function prepararRecientes(v) {
        const lista = v.querySelector('#unRecLista');
        if (!lista) return;
        Array.from(lista.querySelectorAll('.un-rec-fila')).forEach(fila => {
            if (fila.classList.contains('mr-recent-enhanced')) return;
            const cod = fila.querySelector('.un-rec-cod');
            const info = fila.querySelector('.un-rec-info');
            const meta = fila.querySelector('.un-rec-meta');
            const hace = fila.querySelector('.un-rec-hace');
            if (!cod || !info || !meta || !hace) return;
            const datos = meta.textContent.replace(/^Arena:\s*/i, '').trim();
            const arena = datos.split(' · ')[0];
            const mapas = window.Logros && Array.isArray(window.Logros.MAPAS) ? window.Logros.MAPAS : [];
            const mapa = mapas.find(m => m && (m.nombre === arena || m.id === arena));
            const thumb = elemento('span', 'mr-recent-thumb');
            thumb.setAttribute('aria-hidden', 'true');
            if (mapa && typeof mapa.archivo === 'string' && /^[a-z0-9_-]+\.webp$/i.test(mapa.archivo)) {
                thumb.style.backgroundImage = window.urlTerrenoActual(mapa.archivo);
            } else {
                // Sala histórica sin arena conocida: no inventar una miniatura.
                thumb.classList.add('mr-recent-unknown');
                texto(thumb, '◇');
            }
            fila.insertBefore(thumb, cod);
            info.insertBefore(cod, info.firstChild);
            info.appendChild(hace);
            texto(meta, datos);
            fila.classList.add('mr-recent-enhanced');
        });
    }

    function prepararUnirse(v) {
        const s = estado(v);
        const wrap = v.querySelector('.un-wrap'), cuerpo = v.querySelector('.un-cuerpo');
        const panel = v.querySelector('.un-card'), ficha = v.querySelector('#unPanelDer');
        const recientes = v.querySelector('#unRecientes'), lista = v.querySelector('#unRecLista');
        const input = v.querySelector('#usCodigo'), codigo = v.querySelector('#unCodigos');
        const unirse = v.querySelector('#usUnirse'), ayuda = v.querySelector('.un-ayuda');
        if (!wrap || !cuerpo || !panel || !ficha || !recientes || !lista || !input || !codigo || !unirse || !ayuda) return false;
        if (!s.preparado) {
            traducible(v.querySelector('.un-titulos h1'), 'Unirse a sala', 'Join room');
            traducible(v.querySelector('.un-titulos p'), 'Introduce el código de la sala de un amigo', 'Enter a friend’s room code');
            traducible(panel.querySelector('.un-card-top h2'), 'Código de sala', 'Room code');
            traducible(panel.querySelector('.un-card-top .un-sub'), '', '');
            traducible(recientes.querySelector('.un-rec-nota'), 'Guardadas en este dispositivo', 'Saved on this device');
            traducible(unirse, 'Unirse a sala →', 'Join room →');
            ayuda.setAttribute('aria-live', 'polite');
            input.setAttribute('aria-describedby', 'mrJoinHelp');
            ayuda.id = 'mrJoinHelp';
            // Los controles originales conservan IDs, estado e interacción.
            cuerpo.insertBefore(recientes, ficha);
            recientes.appendChild(ficha);
            const pegar = elemento('button', 'mr-paste-code', tr('▣  Pegar código', '▣  Paste code'));
            pegar.type = 'button';
            unirse.parentNode.insertBefore(pegar, unirse);
            pegar.addEventListener('click', async () => {
                try {
                    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') throw Error('clipboard');
                    const textoPortapapeles = await navigator.clipboard.readText();
                    // No extraer códigos arbitrarios de mensajes extensos: solo
                    // aceptar cuatro caracteres alfanuméricos, con espacios opcionales.
                    const valor = String(textoPortapapeles || '').toUpperCase().replace(/\s/g, '');
                    if (!/^[A-Z0-9]{4}$/.test(valor)) {
                        estadoCodigo(v, true);
                        texto(ayuda, tr('Copia un código de 4 caracteres.', 'Copy a 4-character room code.'));
                        return;
                    }
                    input.value = valor;
                    input.dispatchEvent(new Event('input', {bubbles:true}));
                    input.focus();
                    try { input.setSelectionRange(4,4); } catch(e) { }
                    estadoCodigo(v, false);
                } catch(e) {
                    input.focus();
                    texto(ayuda, tr('Pulsa Ctrl + V para pegar el código.', 'Press Ctrl + V to paste the code.'));
                }
            });
            s.input = input; s.codigo = codigo; s.unirse = unirse; s.ayuda = ayuda;
            input.placeholder = 'ABCD';
            input.setAttribute('autocomplete','off');
            input.setAttribute('aria-label',tr('Código de sala de cuatro caracteres','Four-character room code'));
            // Click en cualquier parte del campo: incluso cuando está vacío.
            codigo.addEventListener('click', () => input.focus());
            input.addEventListener('input', () => estadoCodigo(v, false));
            input.addEventListener('focus', () => pintarCasillasVisibles(s, false));
            input.addEventListener('blur', () => pintarCasillasVisibles(s, false));
            // Validación del formato antes del evento delegado original.
            // No cambiar cómo se consultan/crean realmente las salas en el servidor.
            v.addEventListener('click', e => {
                const objetivo = e.target && e.target.closest && e.target.closest('#usUnirse');
                if (objetivo && !estadoCodigo(v, !/^[A-Z0-9]{4}$/.test(input.value))) {
                    e.preventDefault(); e.stopImmediatePropagation();
                }
            }, true);
            input.addEventListener('keydown', e => {
                if (e.key === 'Enter' && !estadoCodigo(v, !/^[A-Z0-9]{4}$/.test(input.value))) {
                    e.preventDefault(); e.stopImmediatePropagation();
                }
            }, true);
            s.obsRecientes = observar(lista, () => proteger(() => prepararRecientes(v)));
            v.classList.add('mr-menu','mr-unirse');
            s.preparado = true;
        }
        prepararRecientes(v);
        estadoCodigo(v, false);
        ajustarCampoCodigo(v);
        return true;
    }

    /* ----- Sala de espera: escena persistente, sin nuevas peticiones HTTP ----- */
    function leerJugador(slot) {
        const name = slot.querySelector('.se-slot-datos b');
        const foto = slot.querySelector('.se-slot-img');
        const path = foto && foto.getAttribute('src') || '';
        const match = path.match(/\/jugador\/([a-z0-9_-]+)\.webp(?:\?|$)/i);
        const avatar = match ? match[1].toLowerCase() : '';
        return {
            pid: slot.getAttribute('data-se-pid') || '',
            nombre: name ? name.textContent.trim() : tr('Jugador', 'Player'),
            avatar,
            yo: slot.classList.contains('se-slot-yo'),
            host: !!slot.querySelector('.se-corona'),
            listo: !!slot.querySelector('.se-slot-datos .se-listo'),
            slot
        };
    }

    function colocarActores(v) {
        const s = estado(v);
        if (!s.actores || !visible(v) || !s.stage) return;
        const w = s.stage.clientWidth, h = s.stage.clientHeight;
        if (!w || !h) return;
        // El terreno es 1672 × 941. Mantener el anclaje de los pies al
        // background-size:cover. En ratios muy estrechos, comprimir solamente
        // las distancias horizontales para que las ocho etiquetas quepan.
        const compacto = v.clientWidth <= 700;
        const escala = Math.max(w / 1672, h / 941);
        const imgW = 1672 * escala, imgH = 941 * escala;
        const anchoFormacion = Math.min(imgW, w * (compacto ? 1.53 : 1.37));
        const alturaBase = compacto
            ? Math.max(32, Math.min(73, h * .21, w * .17))
            : Math.max(36, Math.min(145, h * .118, w * .105));
        s.actores.forEach((a) => {
            const p = posiciones[a.pos] || posiciones[0];
            const atras = a.pos >= 4;
            const altura = alturaBase * (atras ? .85 : 1);
            // En móvil el escenario tiene su propio recorte; separarlo del chat.
            const x = (w / 2) + (p[0] - .5) * anchoFormacion;
            const frente = Math.min((h-imgH)/2 + .725*imgH, h*.725);
            const fondo = Math.min((h-imgH)/2 + .55*imgH, frente-h*.175);
            const y = compacto ? h * (atras ? .50 : .81) : (atras ? fondo : frente);
            a.el.style.left = x.toFixed(2) + 'px';
            a.el.style.top = y.toFixed(2) + 'px';
            a.el.style.setProperty('--mr-actor-size', altura.toFixed(1)+'px');
            a.el.style.setProperty('--mr-name-width', Math.max(52,Math.min(w*(compacto ? .14 : .10),190))+'px');
            a.el.style.zIndex = String(Math.round(y));
        });
    }

    function cargarActor(a, p) {
        const clave = p.avatar && ((typeof window.claveSpriteEntrenador === 'function' && window.claveSpriteEntrenador(p.avatar)) || sprites[p.avatar]);
        // Un avatar aún no sincronizado no se suplanta por otro entrenador.
        const src = clave ? ((typeof window.rutaSpriteEntrenador === 'function' && window.rutaSpriteEntrenador(p.avatar)) || 'assets/avatars/entrenador-' + clave + '.webp') : '';
        const retrato = p.avatar ? 'assets/avatars/jugador/' + p.avatar + '.webp' : '';
        if (a.src === src && a.retrato === retrato) return;
        a.src = src;
        a.retrato = retrato;
        a.img.hidden = true;
        a.el.classList.remove('mr-actor-portrait');
        const inicial = (p.nombre || '?').slice(0, 1).toUpperCase();
        texto(a.fallback, inicial);
        a.fallback.hidden = false;
        if (src) {
            a.img.onerror = function () {
                if (a.retrato && a.img.getAttribute('src') !== a.retrato) {
                    a.el.classList.add('mr-actor-portrait');
                    a.img.src = a.retrato;
                } else {
                    a.img.hidden = true;
                    a.fallback.hidden = false;
                }
            };
            a.img.src = src;
        } else if (retrato) {
            a.el.classList.add('mr-actor-portrait');
            a.img.onerror = function () { a.img.hidden = true; a.fallback.hidden = false; };
            a.img.src = retrato;
        } else {
            a.img.removeAttribute('src');
        }
    }

    function nuevoActor(v, p, pos) {
        const s = estado(v);
        const el = elemento('div', 'mr-actor mr-arriving');
        const ring = elemento('span', 'mr-actor-ring');
        const beam = elemento('span', 'mr-actor-beam');
        const img = elemento('img', 'mr-actor-img');
        img.alt = '';
        img.draggable = false;
        img.hidden = true;
        const fallback = elemento('span', 'mr-actor-fallback', (p.nombre || '?').slice(0, 1).toUpperCase());
        const particles = elemento('span', 'mr-actor-particles');
        for (let i = 0; i < 10; i++) {
            const spark = elemento('i', 'mr-actor-spark');
            const ang = Math.PI * 2 * i / 10;
            spark.style.setProperty('--dx', (Math.cos(ang) * (34 + i%3*12)).toFixed(0)+'px');
            spark.style.setProperty('--dy', (-24-Math.abs(Math.sin(ang))*78-i%3*12).toFixed(0)+'px');
            spark.style.setProperty('--delay', ((i%5)*60)+'ms');
            particles.appendChild(spark);
        }
        // El avatar del jugador ES su ficha. Nombre sobre la cabeza,
        // estado bajo los pies. Solo el jugador local tiene un botón.
        const nombre = elemento('span','mr-actor-name');
        const marca = elemento('span','mr-actor-state');
        const boton = elemento('button','mr-actor-action');
        boton.type = 'button';
        boton.hidden = true;
        el.append(ring, beam, img, fallback, particles, nombre, marca, boton);
        img.addEventListener('load', function () {
            if (!img.naturalWidth) return;
            img.hidden = false;
            fallback.hidden = true;
        });
        const a = { el, img, fallback, nombre, marca, boton, pos, src: null, retrato: null };
        cargarActor(a, p);
        s.stage.appendChild(el);
        // Una única secuencia por alta real, no en cada sondeo de 2 segundos.
        a.timer = setTimeout(() => { el.classList.remove('mr-arriving'); }, 1350);
        return a;
    }

    function borrarActor(a) {
        clearTimeout(a.timer);
        a.el.remove();
    }
    function limpiarSala(v) {
        const s = estado(v);
        if (s.actores) {
            s.actores.forEach(borrarActor);
            s.actores.clear();
        }
        if (s.room && typeof detenerSonidoTeletransporteSala === 'function') detenerSonidoTeletransporteSala();
        s.room = '';
        s.ultimoMensaje = '';
        // El chat se mantiene abierto siempre. El registro y formulario
        // son los del juego, no un duplicado.
    }
    function pintarControlActor(a, p) {
        texto(a.nombre, (p.host ? '♛ ' : '') + p.nombre);
        a.nombre.title = p.nombre;
        a.el.classList.toggle('mr-actor-host', p.host);
        a.el.classList.toggle('mr-actor-ready', p.listo);
        a.el.classList.toggle('mr-actor-local', p.yo);
        a.marca.hidden = p.yo;
        a.boton.hidden = !p.yo;
        if (p.yo) {
            // Los mismos atributos que usa el delegado de salaEspera.js.
            // Un clic real ejecuta marcarListo/quitarListo, sin duplicar la red.
            a.boton.removeAttribute(p.listo ? 'data-se-listo' : 'data-se-no-listo');
            a.boton.setAttribute(p.listo ? 'data-se-no-listo' : 'data-se-listo','1');
            a.boton.setAttribute('aria-pressed',String(p.listo));
            a.boton.setAttribute('aria-label', p.listo ? tr('Cancelar estado listo','Cancel ready state') : tr('Marcar listo','Mark ready'));
            texto(a.boton,p.listo ? tr('✓ Listo','✓ Ready') : tr('Marcar listo','Mark ready'));
        } else {
            a.boton.removeAttribute('data-se-listo');
            a.boton.removeAttribute('data-se-no-listo');
            texto(a.marca,p.listo ? tr('✓ Listo','✓ Ready') : tr('Preparando…','Getting ready…'));
        }
    }

    function pintarInicioSala(v) {
        const b = v.querySelector('#seEmpezar');
        if (!b || b.disabled) return;
        if (b.textContent.trim() === '▶ Jugar' || b.textContent.trim() === 'Jugar') {
            texto(b, '▶ ' + tr('Iniciar partida','Start match'));
        }
    }

    function actualizarSala(v) {
        const s = estado(v);
        if (!s.preparado || !visible(v)) return;
        const code = v.querySelector('#seCodigo');
        const room = code ? code.textContent.trim() : '';
        if (s.room !== room) { limpiarSala(v); s.room = room; }
        // El renderizador original vuelve a pintar sus columnas cada 2 s.
        // Leer ambas de una vez; el escenario es independiente y persistente.
        const slots = Array.from(v.querySelectorAll('#seColIzq .se-slot, #seColDer .se-slot'));
        if (!slots.length) return;
        const jugadores = slots.filter(slot => !slot.classList.contains('se-slot-vacio')).map(leerJugador);
        const humanoMax = Number(window._salaMaxHumanos) || HUMANOS;
        const cpu = Math.max(0, TOTAL - jugadores.length);
        // Las ocho plazas del renderizador original se mantienen ocultas:
        // sirven solo como fuente de datos. No mostrar avatares de CPU
        // ni huecos libres como si fueran personas conectadas.
        texto(s.count, tr('Jugadores', 'Players') + ' ' + jugadores.length + '/' + humanoMax);
        texto(s.cpu, cpu ? '· ' + cpu + ' CPU' : '');
        // El anfitrión mantiene el mismo punto visual; el local sigue el suyo.
        // El DOM disponible no expone pid. Se reutiliza por rol/nombre;
        // si se repite un nombre, el ordinal de esa ocurrencia lo distingue.
        const vistos = new Set(), ocurrencias = new Map(), entrada = [];
        jugadores.forEach((p) => {
            const base = (p.yo ? 'yo' : 'otro') + ':' + p.nombre;
            const n = ocurrencias.get(base) || 0;
            ocurrencias.set(base, n+1);
            const key = p.yo ? 'yo' : (p.pid ? 'pid:' + p.pid : base + '#' + n);
            vistos.add(key);
            entrada.push({ p, key });
        });
        s.actores.forEach((a, k) => {
            if (!vistos.has(k)) { borrarActor(a); s.actores.delete(k); }
        });
        const ocupadas = new Set(Array.from(s.actores.values()).map(a => a.pos));
        let nuevasEntradas = 0;
        entrada.forEach(({p,key}) => {
            let a = s.actores.get(key);
            if (!a) {
                let pos = p.host ? 0 : (p.yo && !ocupadas.has(0) ? 0 : 1);
                if (ocupadas.has(pos)) pos = posiciones.findIndex((_, i) => !ocupadas.has(i));
                if (pos < 0) return;
                ocupadas.add(pos);
                a = nuevoActor(v, p, pos);
                s.actores.set(key, a);
                nuevasEntradas++;
            } else cargarActor(a, p);
            pintarControlActor(a,p);
        });
        // Un solo efecto por tanda de teletransportes simultáneos. Nunca al
        // cambiar de estado Listo, avatar, nombre ni al refrescar el chat.
        if (nuevasEntradas && typeof playSonidoTeletransporteSala === 'function') {
            playSonidoTeletransporteSala();
        }
        colocarActores(v);
        pintarInicioSala(v);
    }

    function prepararSala(v) {
        const s = estado(v);
        const wrap = v.querySelector('.se-wrap');
        const cuerpo = v.querySelector('.se-cuerpo');
        const izq = v.querySelector('#seColIzq');
        const der = v.querySelector('#seColDer');
        const pie = v.querySelector('.se-pie');
        const chatBtn = v.querySelector('#seChat');
        const chat = v.querySelector('#seChatPanel');
        if (!wrap || !cuerpo || !izq || !der || !pie || !chatBtn || !chat) return false;
        if (!s.preparado) {
            traducible(v.querySelector('.se-titulos h1'), 'Sala de espera', 'Waiting room');
            const stage = elemento('div', 'mr-stage');
            stage.setAttribute('role','group');
            stage.setAttribute('aria-label',tr('Entrenadores de la sala','Room trainers'));
            wrap.insertBefore(stage,cuerpo);
            // Mantener los nodos internos para las funciones originales.
            cuerpo.setAttribute('aria-hidden','true');
            chatBtn.setAttribute('aria-hidden','true');
            chatBtn.tabIndex = -1;
            const chatTitle = elemento('h2','mr-chat-title',tr('Chat','Chat'));
            chat.insertBefore(chatTitle,chat.firstChild);
            const contador = elemento('div', 'mr-lobby-count');
            const count = elemento('span', 'mr-lobby-human-count');
            const cpu = elemento('small', 'mr-lobby-cpu-count');
            contador.append(count,cpu);
            pie.parentNode.insertBefore(contador, pie);

            s.stage=stage; s.actores=new Map(); s.count=count; s.cpu=cpu;
            s.chatBtn=chatBtn; s.preparado=true; s.room='';
            v.classList.add('mr-menu', 'mr-lobby', 'mr-lobby-clean');
            const cambiaJugadores = () => {
                if (s.pendiente) return;
                s.pendiente=true;
                Promise.resolve().then(() => { s.pendiente=false; proteger(() => actualizarSala(v)); });
            };
            s.obsIzq=observar(izq, cambiaJugadores);
            s.obsDer=observar(der, cambiaJugadores);
            s.obsInicio=observar(v.querySelector('#seEmpezar'), () => proteger(() => pintarInicioSala(v)), {childList:true});
            if (typeof ResizeObserver !== 'undefined') {
                s.resize=new ResizeObserver(() => colocarActores(v));
                s.resize.observe(v);
                s.resize.observe(stage);
            } else window.addEventListener('resize', () => colocarActores(v));
        }
        // Usar la miniatura de arena a seleccionar (no cambiar el fondo de lobby).
        try {
            const cfg=window._salaConfig || {};
            const mapa=window.Logros && Array.isArray(window.Logros.MAPAS) && window.Logros.MAPAS.find(m => m.id === cfg.arena);
            const archivo=cfg.arenaArchivo || (mapa && mapa.archivo);
            const preview=v.querySelector('#seConfigImg');
            if (preview && typeof archivo==='string' && /^[a-z0-9_-]+\.webp$/i.test(archivo)) {
                preview.style.backgroundImage=window.urlTerrenoActual(archivo);
            }
        } catch(e) { }
        actualizarSala(v);
        return true;
    }

    const funciones = [
        ['vistaPartidaRapida', 'abrirPartidaRapida', prepararRapida],
        ['vistaCrearSala', 'abrirCrearSala', prepararCrear],
        ['vistaUnirseSala', 'abrirUnirseSala', prepararUnirse],
        ['vistaSalaEspera', 'abrirSalaEspera', prepararSala]
    ];
    function conectar(id, preparar) {
        const v=document.getElementById(id);
        if (!v) return;
        const s=estado(v);
        const ejecutar=() => proteger(() => {
            if (id==='vistaSalaEspera' && s.preparado && !visible(v)) limpiarSala(v);
            preparar(v);
        });
        if (!s.obsVista) s.obsVista=observar(v, ejecutar, {childList:true, attributes:true, attributeFilter:['class']});
        ejecutar();
    }
    function inicio() {
        funciones.forEach(([id, fn, preparar]) => {
            conectar(id, preparar);
            const original=window[fn];
            if (typeof original==='function' && !original.__mrVisual) {
                const wrapped=function () {
                    const ret=original.apply(this, arguments);
                    proteger(() => conectar(id, preparar));
                    return ret;
                };
                wrapped.__mrVisual=true;
                window[fn]=wrapped;
            }
        });
    }
    window.MenusPartidaSalas={ prepararRapida, prepararCrear, prepararUnirse, prepararSala, actualizarSala, limpiarSala, colocarActores };
    if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', inicio, {once:true});
    else inicio();
})();
