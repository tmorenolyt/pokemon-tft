// Rediseño visual de las dos pantallas finales.
// No recalcula puestos ni modifica equipos, historial, música o navegación.
// Los renderizadores offline/online conservan sus IDs y eventos.
(function () {
    'use strict';
    if (window.ResultadosRedisenio) return;

    const estados = new WeakMap();
    const sprites = {
        rojo: 'rojo', azul: 'gary', gary: 'gary', plata: 'rival', rival: 'rival',
        verde: 'verde', cristal: 'cristal', amarillo: 'amarillo', oro: 'oro', rubi: 'rubi'
    };
    const ingles = () => window.idiomaJuego === 'en' || document.documentElement.lang === 'en';
    const tr = (es, en) => ingles() ? en : es;
    const ordinal = n => {
        if (!ingles()) return n + '.º';
        const fin = n % 100;
        return n + ((fin >= 11 && fin <= 13) ? 'th' :
            ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
    };
    function estado(root) {
        if (!estados.has(root)) estados.set(root, {});
        return estados.get(root);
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
    function nodo(tag, clase) {
        const el = document.createElement(tag);
        el.className = clase;
        return el;
    }
    function puestoFila(fila) {
        if (!fila) return 0;
        const m = String(fila.className).match(/(?:^|\s)pos-(\d+)(?:\s|$)/);
        const n = m ? Number(m[1]) : 0;
        return n >= 1 && n <= 8 ? n : 0;
    }
    function puestoTexto(el) {
        const m = el && String(el.textContent).match(/\d+/);
        const n = m ? Number(m[0]) : 0;
        return n >= 1 && n <= 8 ? n : 0;
    }
    function visible(root) {
        // Los renderizadores del juego abren por style.display = 'flex'.
        return !!root && root.style.display !== 'none' && root.style.display !== '';
    }
    function prepararPersonal(ov) {
        const modal = ov.querySelector('.rp-modal');
        const cab = ov.querySelector('.rp-cabecera');
        const secciones = modal && Array.from(modal.querySelectorAll('.rp-seccion'));
        const pie = ov.querySelector('.rp-footer');
        const avatarWrap = ov.querySelector('.rp-avatar-wrap');
        if (!modal || !cab || !secciones || secciones.length < 2 || !pie || !avatarWrap) return false;
        if (ov.classList.contains('rf-personal')) return true;

        const title = nodo('h2', 'rf-personal-title');
        traducible(title, 'Resultado del torneo', 'Tournament result');
        modal.insertBefore(title, cab);
        const detalles = nodo('div', 'rf-personal-details');
        secciones.forEach(seccion => detalles.appendChild(seccion));
        detalles.appendChild(pie);
        modal.appendChild(detalles);
        const avatar = nodo('img', 'rf-trainer-sprite');
        avatar.alt = '';
        avatar.draggable = false;
        avatar.hidden = true;
        avatarWrap.appendChild(avatar);
        avatar.addEventListener('load', function () {
            avatar.hidden = false;
            avatarWrap.classList.add('rf-fullbody-ready');
        });
        avatar.addEventListener('error', function () {
            avatar.hidden = true;
            avatarWrap.classList.remove('rf-fullbody-ready');
        });
        const ring = nodo('span', 'rf-trainer-ring');
        ring.setAttribute('aria-hidden', 'true');
        avatarWrap.appendChild(ring);
        const fx = nodo('div', 'rf-result-fx');
        fx.setAttribute('aria-hidden', 'true');
        cab.appendChild(fx);
        ov.classList.add('rf-personal');
        return true;
    }
    function dibujarParticulas(ov, puesto) {
        const fx = ov.querySelector('.rf-result-fx');
        if (!fx) return;
        fx.replaceChildren();
        const cantidad = puesto === 1 ? 18 : (puesto <= 3 ? 9 : 0);
        for (let i = 0; i < cantidad; i++) {
            const p = nodo('i', 'rf-result-particle');
            // Distribución determinista: no altera Math.random del motor.
            p.style.setProperty('--x', (6 + ((i * 37) % 87)) + '%');
            p.style.setProperty('--y', (8 + ((i * 23) % 68)) + '%');
            p.style.setProperty('--delay', ((i % 7) * 55) + 'ms');
            p.style.setProperty('--shift', ((i % 2 ? 1 : -1) * (12 + (i % 4) * 8)) + 'px');
            p.style.setProperty('--rot', (i * 47) + 'deg');
            fx.appendChild(p);
        }
    }
    // ============================================================
    // 🎨 AVATAR ACTUAL DEL JUGADOR (aspecto personalizado del perfil)
    // ------------------------------------------------------------
    // Reutiliza el mismo sistema que el menú, el perfil y el tablero:
    // window.AspectoAvatar.rutaLocal(id[, cara]). Devuelve '' cuando el
    // jugador no tiene aspecto propio o mientras la imagen se está dibujando.
    // ============================================================
    function avatarPersonalizado(id, cara) {
        if (!id || window._onlineJugadorObservado) return '';
        try {
            if (typeof window.AspectoAvatar?.rutaLocal === 'function') {
                return window.AspectoAvatar.rutaLocal(id, cara) || '';
            }
        } catch (e) { }
        return '';
    }
    function idAvatarDe(src) {
        const m = src && String(src).match(/\/jugador\/([a-z0-9_-]+)\.webp(?:\?|$)/i);
        return m ? m[1].toLowerCase() : '';
    }
    function idAvatarPanel(ov) {
        const realAvatar = ov.querySelector('#rpAvatar');
        const attr = realAvatar && realAvatar.dataset ? realAvatar.dataset.avatarId : '';
        const path = realAvatar && realAvatar.getAttribute('src') || '';
        return String(attr || idAvatarDe(path) || '').trim().toLowerCase();
    }
    // Sprite grande del entrenador: aspecto personalizado si existe; si no,
    // el sprite de siempre (rutaSpriteEntrenador).
    function resolverSpriteEntrenador(id) {
        if (!id) return { src: '', pendiente: false, personalizado: false };
        const personalizado = avatarPersonalizado(id, false);
        if (personalizado) return { src: personalizado, pendiente: false, personalizado: true };
        const clave = (typeof window.claveSpriteEntrenador === 'function' && window.claveSpriteEntrenador(id)) || sprites[id];
        const src = clave ? ((typeof window.rutaSpriteEntrenador === 'function' && window.rutaSpriteEntrenador(id)) || 'assets/avatars/entrenador-' + clave + '.webp?v=2') : '';
        // Puede haber aspecto personalizado aún renderizándose: se reintenta.
        const pendiente = !!(window.AspectoAvatar && typeof window.AspectoAvatar.rutaLocal === 'function');
        return { src, pendiente, personalizado: false };
    }
    function aplicarSpriteEntrenador(ov) {
        const img = ov.querySelector('.rf-trainer-sprite');
        const avatarWrap = ov.querySelector('.rp-avatar-wrap');
        const info = resolverSpriteEntrenador(idAvatarPanel(ov));
        if (!img || !avatarWrap) return info;
        const src = info.src;
        if (!src) {
            if (img.getAttribute('src')) img.removeAttribute('src');
            img.hidden = true;
            avatarWrap.classList.remove('rf-fullbody-ready');
        } else if (img.getAttribute('src') !== src) {
            avatarWrap.classList.remove('rf-fullbody-ready');
            img.hidden = true;
            img.src = src;
        } else if (img.complete && img.naturalWidth) {
            img.hidden = false;
            avatarWrap.classList.add('rf-fullbody-ready');
        }
        return info;
    }
    function reintentarAvatar(ov, fn) {
        const st = estado(ov);
        if (st.retryAvatar) return;
        const intentos = Number(st.avatarIntentos) || 0;
        if (intentos >= 15) return;
        st.avatarIntentos = intentos + 1;
        st.retryAvatar = setTimeout(function () {
            st.retryAvatar = 0;
            try { fn(ov); } catch (e) { }
        }, 120);
    }
    function detenerReintentosAvatar(ov) {
        const st = estado(ov);
        if (st.retryAvatar) { clearTimeout(st.retryAvatar); st.retryAvatar = 0; }
        st.avatarIntentos = 0;
    }

    function actualizarPersonal(ov) {
        if (!visible(ov)) {
            estado(ov).activo = false;
            detenerReintentosAvatar(ov);
            return;
        }
        const puestoEl = ov.querySelector('#rpPuesto');
        const puesto = puestoTexto(puestoEl);
        if (!puesto || !prepararPersonal(ov)) return;
        const st = estado(ov);
        const equipo = ov.querySelector('#rpEquipo');
        const primera = equipo && equipo.firstElementChild;
        const realAvatar = ov.querySelector('#rpAvatar');
        const path = realAvatar && realAvatar.getAttribute('src') || '';
        // 🎨 El sprite del entrenador se resuelve siempre (también cuando el
        //    resto del panel ya está pintado): si el perfil tiene aspecto
        //    personalizado, aparece en cuanto AspectoAvatar termina de dibujarlo.
        const avatarInfo = aplicarSpriteEntrenador(ov);
        if (st.avatar !== path || avatarInfo.personalizado) st.avatarIntentos = 0;
        if (avatarInfo.pendiente) reintentarAvatar(ov, actualizarPersonal);
        if (st.activo && st.primera === primera && st.puesto === puesto && st.avatar === path) return;
        Object.assign(st, { activo: true, primera, puesto, avatar: path });

        ov.dataset.rfRank = String(puesto);
        puestoEl.dataset.rfMedal = String(Math.min(puesto, 4));
        texto(puestoEl, ordinal(puesto));
        const label = ov.querySelector('.rp-puesto-label');
        const es = ['Campeón', 'Subcampeón', 'Tercer puesto', 'Cuarto puesto',
            'Quinto puesto', 'Sexto puesto', 'Séptimo puesto', 'Octavo puesto'];
        const en = ['Champion', 'Runner-up', 'Third place', 'Fourth place',
            'Fifth place', 'Sixth place', 'Seventh place', 'Eighth place'];
        // El título no inventa una victoria: procede del puesto ya calculado.
        traducible(label, es[puesto - 1], en[puesto - 1]);
        const secciones = ov.querySelectorAll('.rp-seccion-titulo');
        traducible(secciones[0], 'Tu equipo', 'Your team');
        traducible(secciones[1], 'Sinergias activas', 'Active synergies');
        traducible(ov.querySelector('#rpSiguiente'), 'Ver clasificación  →', 'See standings  →');
        const n = equipo ? equipo.querySelectorAll('.rp-unidad').length : 0;
        ov.style.setProperty('--rf-team-cols', String(Math.min(5, Math.max(3, Math.ceil(n / 2)))));
        dibujarParticulas(ov, puesto);
    }

    // 🎨 Retrato de la fila del jugador local en la clasificación: usa su
    //    aspecto personalizado actual si existe (el resto de filas no cambian).
    function aplicarAvatarFilaRanking(fila) {
        if (!fila) return { pendiente: false };
        const img = fila.querySelector('.info-entrenador img');
        if (!img) return { pendiente: false };
        const base = img.dataset.avatarBase || img.getAttribute('src') || '';
        if (!img.dataset.avatarBase) img.dataset.avatarBase = base;
        const id = idAvatarDe(base);
        if (!id) return { pendiente: false };
        const personalizado = avatarPersonalizado(id, true);
        if (personalizado) {
            if (img.getAttribute('src') !== personalizado) img.src = personalizado;
            return { pendiente: false };
        }
        if (img.getAttribute('src') !== base) img.src = base;
        return { pendiente: !!(window.AspectoAvatar && typeof window.AspectoAvatar.rutaLocal === 'function') };
    }

    function actualizarRanking(ov) {
        if (!visible(ov)) {
            estado(ov).activo = false;
            detenerReintentosAvatar(ov);
            ov.classList.remove('rf-ranking-entry');
            return;
        }
        const lista = ov.querySelector('#resultadosLista');
        if (!lista) return;
        const filas = Array.from(lista.children).filter(el => el.classList.contains('fila-resultado'));
        if (!filas.length) return;
        const st = estado(ov);
        const miFila = filas.find(f => f.classList.contains('es-jugador'));
        // 🎨 Retrato actual del jugador local (aspecto personalizado del perfil).
        const infoAvatar = aplicarAvatarFilaRanking(miFila);
        if (st.avatarFila !== miFila) { st.avatarFila = miFila; st.avatarIntentos = 0; }
        if (infoAvatar.pendiente) reintentarAvatar(ov, actualizarRanking);
        if (st.activo && st.primera === filas[0] && st.total === filas.length) return;
        Object.assign(st, { activo: true, primera: filas[0], total: filas.length });
        // Las tablas empate del modo 1v1 tienen un guion, no un puesto ganado.
        const empate = filas.every(f => {
            const b = f.querySelector('.rango-badge');
            return b && /^[-—–]$/.test(b.textContent.trim());
        });
        const mi = empate ? 0 : puestoFila(miFila);
        ov.dataset.rfRank = String(mi);
        ov.classList.add('rf-ranking');
        const titulo = ov.querySelector('#resultadosTitulo');
        traducible(titulo, empate ? 'Empate' : 'Clasificación final', empate ? 'Draw' : 'Final standings');
        if (titulo) titulo.style.removeProperty('color');
        const cols = ov.querySelectorAll('.resultados-columnas span');
        traducible(cols[0], 'Puesto', 'Place');
        traducible(cols[1], 'Entrenador', 'Trainer');
        traducible(cols[2], 'Equipo final', 'Final team');
        traducible(cols[3], 'Sinergias', 'Synergies');
        const resumen = ov.querySelector('#resultadosPuesto');
        if (resumen) {
            resumen.replaceChildren();
            if (mi) {
                const mini = nodo('span', 'rf-header-medal');
                mini.dataset.rfMedal = String(Math.min(mi, 4));
                mini.setAttribute('aria-hidden', 'true');
                const tx = nodo('span', 'rf-header-place');
                texto(tx, tr('Tu puesto: ', 'Your place: ') + ordinal(mi));
                resumen.appendChild(mini);
                resumen.appendChild(tx);
                resumen.classList.add('visible');
                resumen.style.display = 'flex';
            } else {
                resumen.classList.remove('visible');
                resumen.style.display = 'none';
            }
        }
        filas.forEach((f, index) => {
            const rank = empate ? 0 : puestoFila(f);
            const badge = f.querySelector('.rango-badge');
            f.style.setProperty('--rf-delay', Math.min(7, index) * 55 + 'ms');
            if (badge && rank) {
                badge.dataset.rfMedal = rank <= 3 ? String(rank) : '0';
                if (rank <= 3) {
                    const numero = nodo('span', 'rf-medal-number');
                    texto(numero, String(rank));
                    badge.replaceChildren(numero);
                } else texto(badge, ordinal(rank));
                badge.setAttribute('aria-label', tr('Puesto ', 'Place ') + rank);
            }
            if (badge && empate) {
                badge.dataset.rfMedal = '0';
                texto(badge, '—');
            }
            if (f === miFila) {
                const nombre = f.querySelector('.info-entrenador .nombre');
                if (nombre && !nombre.parentNode.querySelector('.rf-own-label')) {
                    const yo = nodo('span', 'rf-own-label');
                    traducible(yo, 'Tú', 'You');
                    nombre.parentNode.appendChild(yo);
                }
            }
        });
        const btn = ov.querySelector('#btnResultadosVolverMenu');
        const hist = ov.classList.contains('desde-historial');
        traducible(btn, hist ? '← Volver al historial' : 'Volver al menú',
            hist ? '← Back to history' : 'Back to menu');

        // Reiniciar únicamente las animaciones de presentación, nunca el juego.
        ov.classList.remove('rf-ranking-entry');
        void ov.offsetWidth;
        ov.classList.add('rf-ranking-entry');
        lista.scrollTop = 0;
    }

    function conectar(ov, tipo) {
        if (!ov || estado(ov).observado) return;
        estado(ov).observado = true;
        const fn = tipo === 'personal' ? actualizarPersonal : actualizarRanking;
        const ejecutar = () => { try { fn(ov); } catch (e) { console.warn('Resultados: estilo visual', e); } };
        const obs = new MutationObserver(ejecutar);
        obs.observe(ov, { attributes: true, attributeFilter: ['style'] });
        const lista = ov.querySelector(tipo === 'personal' ? '#rpEquipo' : '#resultadosLista');
        if (lista) obs.observe(lista, { childList: true });
        ejecutar();
    }
    function inicio() {
        conectar(document.getElementById('pantallaResultadosFinales'), 'ranking');
        conectar(document.getElementById('resumenPartidaOverlay'), 'personal');
        if (!document.body) return;
        // El resumen es creado bajo demanda al terminar una partida.
        const watcher = new MutationObserver(muts => {
            for (const mut of muts) {
                for (const n of mut.addedNodes) {
                    if (n.nodeType === 1 && n.id === 'resumenPartidaOverlay') conectar(n, 'personal');
                    if (n.nodeType === 1 && n.id === 'pantallaResultadosFinales') conectar(n, 'ranking');
                }
            }
        });
        watcher.observe(document.body, { childList: true });
    }
    window.ResultadosRedisenio = { actualizarPersonal, actualizarRanking };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicio, { once: true });
    } else inicio();
})();
