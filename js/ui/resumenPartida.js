// ============================================================
// 🏁 RESUMEN DE PARTIDA (pantalla previa a los resultados)
// ------------------------------------------------------------
// Al terminar la partida (victoria o derrota) se muestra este resumen
// con el puesto final, tu equipo (con estrellas y objetos) y las
// sinergias activas. El botón "SIGUIENTE" lleva a la pantalla de
// resultados / victoria total de siempre.
// ============================================================
(function () {
    'use strict';

    let _resultado = 'victoria';

    function _vivosRivales() {
        return (window.torneoRivales || []).filter(r => r && !r.eliminado).length;
    }

    function _posicion(resultado) {
        if (resultado === 'victoria') return 1;
        return Math.max(2, Math.min(8, _vivosRivales() + 1));
    }

    // 🆕 Puesto REAL por orden de eliminación: cuenta los rivales que
    //    siguen vivos o que cayeron DESPUÉS que el jugador. Así el resumen
    //    y el historial guardan el puesto de verdad aunque el resultado se
    //    haya marcado antes de tiempo.
    function _posicionReal(resultado) {
        // Modo online: el servidor ya sabe el puesto final
        try {
            const d = window._resumenDatos;
            if (d && typeof d.puesto === 'number' && d.puesto > 0) return d.puesto;
        } catch (e) { }

        try {
            const ordenJugador = Number(window._ordenEliminacionJugador) || 0;
            const rivales = Array.isArray(window.torneoRivales) ? window.torneoRivales : [];
            if (ordenJugador > 0 && rivales.length > 0) {
                let porDelante = 0;
                for (const r of rivales) {
                    if (!r) continue;
                    if (!r.eliminado) { porDelante++; continue; }
                    const ordenRival = Number(r._ordenEliminacion || r.ordenEliminacion) || 0;
                    if (ordenRival > ordenJugador) porDelante++;
                }
                return Math.max(1, Math.min(8, porDelante + 1));
            }
        } catch (e) { }
        return _posicion(resultado || _resultado);
    }

    function _avatarJugador() {
        const nombre = (window.avatarJugador && String(window.avatarJugador).trim())
            ? String(window.avatarJugador).trim()
            : 'rojo';
        // 🎨 Retrato con el aspecto personalizado del perfil (si lo hay), igual
        //    que el menú y el perfil. Si aún no está dibujado, el .webp de siempre.
        if (!window._onlineJugadorObservado) {
            try {
                const personalizado = window.AspectoAvatar?.rutaLocal(nombre, true);
                if (personalizado) return personalizado;
            } catch (e) { }
        }
        return 'assets/avatars/jugador/' + nombre + '.webp';
    }

    function _unidadesEquipo(soloTablero) {
        const lista = [];
        const tab = (typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero : [];
        const ban = (typeof banquillo !== 'undefined' && Array.isArray(banquillo)) ? banquillo : [];
        for (let i = 0; i < tab.length; i++) {
            if (tab[i]) lista.push(tab[i]);
        }
        // En la victoria del torneo solo se muestran los Pokémon del tablero.
        if (!soloTablero) {
            for (let i = 0; i < ban.length && lista.length < 10; i++) {
                if (ban[i]) lista.push(ban[i]);
            }
        }
        return lista;
    }

    function _htmlEstrellas(nivel) {
        const n = Math.max(1, Math.min(3, nivel || 1));
        let s = '';
        for (let i = 0; i < n; i++) s += '\u2605';
        return s;
    }

    function _htmlObjetos(u) {
        if (!u || !u.objetos || u.objetos.length === 0) return '';
        return u.objetos.map(function (nombre) {
            const o = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombre] : null;
            if (!o) return '';
            const src = (o.emoji && String(o.emoji).includes('.webp')) ? o.emoji : '';
            if (!src) return '';
            return '<img class="rp-objeto" src="' + src + '" alt="' + nombre + '" title="' + nombre + '">';
        }).join('');
    }

    function _datosSinergias() {
        // Modo online: las sinergias vienen dadas (el tablero es remoto)
        try {
            const ext = window._resumenDatos && window._resumenDatos.sinergias;
            if (Array.isArray(ext)) {
                return ext.map(function (s) { return { nombre: s.nombre, nivel: s.nivel || 1, esClase: !!s.esClase }; })
                    .filter(function (s) { return (Number(s.nivel) || 0) >= 2; })
                    .sort(function (a, b) { return b.nivel - a.nivel; });
            }
        } catch (e) { }

        if (typeof getSinergiasActivas !== 'function') return [];
        const act = getSinergiasActivas() || { types: {}, classes: {} };
        const chips = [];

        Object.keys(act.types || {}).forEach(function (k) {
            chips.push({ nombre: k, nivel: act.types[k].nivel, esClase: false });
        });
        Object.keys(act.classes || {}).forEach(function (k) {
            chips.push({ nombre: k, nivel: act.classes[k].nivel, esClase: true });
        });

        const activas = chips.filter(function (c) { return (Number(c.nivel) || 0) >= 2; });
        activas.sort(function (a, b) { return b.nivel - a.nivel; });
        return activas;
    }

    function _htmlSinergias() {
        const chips = _datosSinergias();

        if (chips.length === 0) {
            return '<span class="rp-vacio">' + ((typeof tJuego === 'function') ? tJuego('Sin sinergias activas', 'No active synergies') : 'Sin sinergias activas') + '</span>';
        }

        return chips.map(function (c) {
            let icono = '';
            if (c.esClase) {
                if (typeof getIconoClase === 'function') icono = getIconoClase(c.nombre);
            } else if (typeof getIconoTipo === 'function') {
                icono = getIconoTipo(c.nombre);
            }
            return '<div class="rp-chip" title="' + c.nombre + ' · nivel ' + c.nivel + '">'
                + '<span class="rp-chip-ico">' + icono + '</span>'
                + '<b class="rp-chip-nivel">' + c.nivel + '</b>'
                + '</div>';
        }).join('');
    }

    function _crearOverlay() {
        let ov = document.getElementById('resumenPartidaOverlay');
        if (ov) return ov;

        ov = document.createElement('div');
        ov.id = 'resumenPartidaOverlay';
        ov.className = 'rp-overlay';
        ov.innerHTML = ''
            + '<div class="rp-modal">'
            + '  <div class="rp-cabecera">'
            + '    <div class="rp-puesto-wrap">'
            + '      <div class="rp-puesto-label">PUESTO FINAL</div>'
            + '      <div class="rp-puesto" id="rpPuesto">1º</div>'
            + '      <div class="rp-nombre" id="rpNombre">Entrenador</div>'
            + '      <div class="rp-sub" id="rpSub"></div>'
            + '    </div>'
            + '    <div class="rp-avatar-wrap">'
            + '      <img class="rp-avatar" id="rpAvatar" src="" alt="">'
            + '    </div>'
            + '  </div>'
            + '  <div class="rp-seccion">'
            + '    <div class="rp-seccion-titulo">TU EQUIPO</div>'
            + '    <div class="rp-equipo" id="rpEquipo"></div>'
            + '  </div>'
            + '  <div class="rp-seccion">'
            + '    <div class="rp-seccion-titulo">COMBINACIÓN</div>'
            + '    <div class="rp-sinergias" id="rpSinergias"></div>'
            + '  </div>'
            + '  <div class="rp-footer">'
            + '    <button type="button" class="rp-btn" id="rpSiguiente">SIGUIENTE \u25B6</button>'
            + '  </div>'
            + '</div>';

        document.body.appendChild(ov);
        ov.querySelector('#rpSiguiente').addEventListener('click', _siguiente);
        return ov;
    }

    function _siguiente() {
        const ov = document.getElementById('resumenPartidaOverlay');
        if (ov) {
            ov.classList.remove('visible');
            ov.style.display = 'none';
        }
        // Modo online: el siguiente paso es el ranking final del torneo
        try {
            if (typeof window._resumenSiguiente === 'function') {
                const fn = window._resumenSiguiente;
                window._resumenSiguiente = null;
                fn();
                return;
            }
        } catch (e) { }
        if (typeof mostrarPantallaResultadosFinales === 'function') {
            mostrarPantallaResultadosFinales();
        }
    }

    function mostrarResumenPartida(resultado, puestoFinal) {
        _resultado = (resultado === 'derrota') ? 'derrota' : 'victoria';

        try {
            if (typeof cerrarComicBubble === 'function') cerrarComicBubble(true);
        } catch (e) { }

        const ov = _crearOverlay();
        const puesto = Number.isInteger(puestoFinal) && puestoFinal >= 1 && puestoFinal <= 8
            ? puestoFinal : _posicionReal(resultado);
        const nombre = (window.nombreJugador && String(window.nombreJugador).trim())
            ? String(window.nombreJugador).trim()
            : 'Entrenador';

        const puestoEl = ov.querySelector('#rpPuesto');
        puestoEl.textContent = puesto + '\u00BA';
        puestoEl.classList.toggle('campeon', puesto === 1);
        // 🏅 También en palabras ("SEGUNDA POSICIÓN"), igual que el ranking.
        try {
            const _nombresPuesto = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
            const _nombrePuesto = _nombresPuesto[puesto - 1];
            const _labelPuesto = ov.querySelector('.rp-puesto-label');
            if (_labelPuesto) _labelPuesto.textContent = _nombrePuesto ? (_nombrePuesto + ' Posición') : 'Puesto Final';
        } catch (e) { }

        ov.querySelector('#rpNombre').textContent = nombre;

        const ronda = (typeof fase !== 'undefined') ? fase : '-';
        const _subExt = (window._resumenDatos && window._resumenDatos.sub) ? window._resumenDatos.sub : null;
        ov.querySelector('#rpSub').textContent = _subExt ? _subExt : ((_resultado === 'victoria')
            ? '\u00A1Has ganado el torneo!'
            : ('Ronda ' + ronda + ' \u00B7 ' + (puesto) + '\u00BA de 8'));

        const av = ov.querySelector('#rpAvatar');
        av.style.display = '';
        av.onerror = function () { this.style.display = 'none'; };
        // 🎨 El rediseño del panel usa este id para resolver el sprite grande
        //    del entrenador (con su aspecto personalizado si existe).
        if (av.dataset) av.dataset.avatarId = (window.avatarJugador && String(window.avatarJugador).trim()) || 'rojo';
        av.src = _avatarJugador();

        const cont = ov.querySelector('#rpEquipo');
        // 🏆 En el puesto final se listan SOLO los Pokémon del tablero
        // (también al perder): el banquillo no debe aparecer.
        const _extEq = (window._resumenDatos && Array.isArray(window._resumenDatos.equipo)) ? window._resumenDatos.equipo : null;
        const unidades = _extEq || _unidadesEquipo(true);
        if (unidades.length === 0) {
            cont.innerHTML = '<span class="rp-vacio">Sin equipo</span>';
        } else {
            cont.innerHTML = unidades.map(function (u) {
                // ✨ Shiny: sprite brillante también en el resumen
                const _sid = u.pokemon.spriteId || u.pokemon.id;
                const _shiny = (u.esShiny === true || u.pokemon.shiny === true)
                    && (typeof tieneSpriteShiny !== 'function' || tieneSpriteShiny(_sid, u.pokemon.nombre));
                // 🖼️ Sprite WebP estático (sin GIF animado) para el resumen final
                const sprite = (typeof getSpriteUrlWebp === 'function')
                    ? getSpriteUrlWebp(_sid, u.pokemon.nombre, _shiny)
                    : ((typeof getSpriteUrl === 'function') ? getSpriteUrl(_sid, u.pokemon.nombre, _shiny) : '');
                const spriteFallback = (typeof getSpriteUrl === 'function')
                    ? getSpriteUrl(_sid, u.pokemon.nombre, _shiny)
                    : sprite;
                const onErrorSpr = "this.onerror=null;this.src='" + spriteFallback + "';this.onerror=function(){this.style.display='none'};";
                return '<div class="rp-unidad" title="' + u.pokemon.nombre + '">'
                    + (sprite ? '<img class="rp-sprite" src="' + sprite + '" alt="' + u.pokemon.nombre + '" onerror="' + onErrorSpr + '">' : '')
                    + '<div class="rp-estrellas">' + _htmlEstrellas(u.nivel) + '</div>'
                    + '<div class="rp-objetos">' + _htmlObjetos(u) + '</div>'
                    + '</div>';
            }).join('');
        }

        ov.querySelector('#rpSinergias').innerHTML = _htmlSinergias();

        // 📜 Guardar la partida en el historial del Panel de Usuario
        try {
            if (!window._modoOnline && !(window._resumenDatos && window._resumenDatos.historialGestionadoOnline)
                && window.HistorialPartidas && typeof window.HistorialPartidas.registrar === 'function') {
                // 🧑‍🤝‍🧑 Snapshot de TODOS los participantes (tú + rivales) con sus
                // equipos, para poder abrir la "victoria total" desde el historial.
                let jugadoresSnapshot = null;
                try {
                    if (typeof construirJugadoresFinales === 'function') {
                        // 🏅 Ordenar igual que la pantalla de resultados para que
                        // los puestos guardados en el historial sean correctos.
                        const listaFinal = construirJugadoresFinales();
                        listaFinal.sort(function (a, b) {
                            if (!!a.eliminado !== !!b.eliminado) return a.eliminado ? 1 : -1;
                            const oa = a.ordenEliminacion || 0;
                            const ob = b.ordenEliminacion || 0;
                            if (oa !== ob) return ob - oa;      // más reciente = mejor puesto
                            return (b.vida || 0) - (a.vida || 0);
                        });
                        jugadoresSnapshot = listaFinal.map(function (j) {
                            return {
                                esJugador: !!j.esJugador,
                                nombre: j.nombre,
                                avatar: j.avatar,
                                carpeta: j.carpeta,
                                vida: j.vida,
                                sinergias: j.sinergias || {},
                                equipo: (j.equipo || []).map(function (u) {
                                    const poke = u.pokemon || {};
                                    return {
                                        nombre: poke.nombre,
                                        spriteId: poke.spriteId || poke.id,
                                        nivel: u.nivel,
                                        esShiny: u.esShiny === true || poke.shiny === true,
                                        objetos: (u.objetos || []).slice()
                                    };
                                })
                            };
                        });
                    }
                } catch (e2) { }

                window.HistorialPartidas.registrar({
                    puesto: puesto,
                    total: 8,
                    ronda: (typeof fase !== 'undefined') ? fase : 0,
                    modo: '1 jugador',
                    victoria: (_resultado === 'victoria'),
                    nivel: (typeof nivelJugador !== 'undefined') ? nivelJugador : 0,
                    // 📜 En el historial se guardan SIEMPRE solo los Pokémon
                    //    del tablero (nunca los del banquillo).
                    equipo: _unidadesEquipo(true).map(function (u) {
                        return {
                            nombre: u.pokemon.nombre,
                            spriteId: u.pokemon.spriteId || u.pokemon.id,
                            nivel: u.nivel,
                            esShiny: u.esShiny === true || u.pokemon.shiny === true,
                            objetos: (u.objetos || []).slice()
                        };
                    }),
                    sinergias: _datosSinergias(),
                    jugadores: jugadoresSnapshot
                });
            }
        } catch (e) { }

        ov.style.display = 'flex';
        requestAnimationFrame(function () { ov.classList.add('visible'); });
    }

    window.obtenerPuestoFinalPartida = _posicionReal;
    window.mostrarResumenPartida = mostrarResumenPartida;
})();
