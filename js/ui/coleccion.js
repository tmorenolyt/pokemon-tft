// ============================================================
// COLECCIÓN (cartas / objetos / emotes / aspectos)
// Archivo: js/ui/coleccion.js
// ------------------------------------------------------------
// Vista propia con el estilo de la portada: cabecera, pestañas,
// rejilla de cartas paginada y panel de detalle a la derecha.
// ============================================================

(function () {
    const POR_PAGINA = 10;

    let tab = 'cartas';
    let pagina = 1;
    let seleccion = null;

    const RAREZAS = {
        1: { nombre: 'Común', clase: 'r1' },
        2: { nombre: 'Poco común', clase: 'r2' },
        3: { nombre: 'Raro', clase: 'r3' },
        4: { nombre: 'Épico', clase: 'r4' },
        5: { nombre: 'Legendario', clase: 'r5' }
    };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) {
            return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
        });
    }

    // Sprite ESTÁTICO (PNG) para la colección: nunca GIF animado.
    function spriteEstatico(p) {
        let idFinal = p.spriteId || p.id;
        if (p.nombre === 'Vulpix') idFinal = 10103;
        else if (p.nombre === 'Ninetales') idFinal = 10104;
        const base = (typeof CONFIG !== 'undefined' && CONFIG.SPRITE_BASE_URL)
            ? CONFIG.SPRITE_BASE_URL
            : 'assets/sprites/pokemon/';
        return base + idFinal + '.webp';
    }

    function sprite(p) {
        return spriteEstatico(p);
    }

    // Respaldo por si algún Pokémon no tuviera PNG
    function spriteRespaldo(p) {
        if (typeof window.getSpriteUrl === 'function') {
            try { return window.getSpriteUrl(p.spriteId || p.id, p.nombre); } catch (e) { }
        }
        return spriteEstatico(p);
    }

    function iconoTipo(t) {
        if (typeof window.getIconoTipo === 'function') {
            try { return window.getIconoTipo(t); } catch (e) { }
        }
        return '•';
    }

    // Icono PNG de la clase (Atacante, Defensa, Ágil…) con respaldo.
    function iconoClase(clase) {
        if (!clase) return '🛡️';
        if (typeof window.getIconoClase === 'function') {
            try {
                const html = window.getIconoClase(clase);
                if (html) return html;
            } catch (e) { }
        }
        return '🛡️';
    }

    function rarezaDe(p) {
        return RAREZAS[p.coste] || RAREZAS[1];
    }

    // Descripción propia o, si faltara, una generada con sus datos.
    function descripcionDe(p) {
        const mapa = window.DESCRIPCIONES_POKEMON || {};
        const propia = mapa[p.nombre];
        if (propia) return propia;
        const tipos = (p.tipos || []).join(' y ');
        return 'Pokémon de tipo ' + (tipos || 'desconocido') + ', clase ' +
            (p.clase || '—') + '. Lucha en ' + (p.rol === 'backline' ? 'la retaguardia' : 'la primera línea') +
            ' con alcance ' + (p.rangoAtaque || 1) + '.';
    }

    function listaPokemon() {
        const todos = (typeof TODOS_POKEMONS !== 'undefined' && Array.isArray(TODOS_POKEMONS))
            ? TODOS_POKEMONS.slice()
            : [];
        todos.sort(function (a, b) {
            if (a.coste !== b.coste) return a.coste - b.coste;
            return String(a.nombre).localeCompare(String(b.nombre));
        });
        return todos;
    }

    // Cuántas cartas caben de verdad en la rejilla visible (se recalcula
    // según el tamaño real de la columna central) para no dejar media
    // página vacía ni obligar a pasar páginas de 10 en 10.
    function cartasPorPagina() {
        const grid = document.getElementById('colGrid');
        if (!grid) return POR_PAGINA;
        const w = grid.clientWidth || 0;
        const h = grid.clientHeight || 0;
        if (!w || !h) return POR_PAGINA;
        const cs = window.getComputedStyle(grid);
        const gap = parseFloat(cs.columnGap || cs.gap) || 10;
        const rowGap = parseFloat(cs.rowGap || cs.gap) || 10;
        const rowH = parseFloat(cs.gridAutoRows) || 178;
        const minCol = 122;
        const cols = Math.max(1, Math.floor((w + gap) / (minCol + gap)));
        const rows = Math.max(1, Math.floor((h + rowGap) / (rowH + rowGap)));
        return Math.max(POR_PAGINA, cols * rows);
    }

    // ---------- construcción de la vista ----------
    function construir() {
        const vista = document.getElementById('vistaColeccion');
        if (!vista || vista.__col) return;
        vista.__col = true;

        vista.innerHTML = '' +
            '<div class="col-wrap">' +
            '<header class="col-header">' +
            '<div class="col-logo"><div class="col-logo-icon">⚡</div><h1>COLECCIÓN</h1></div>' +
            /* Misma cabecera que en Jugar / Mi Avatar: cápsula de perfil +
               Logros + Pokédex + Ajustes. */
            '<div class="top-actions">' +
            '<div class="profile-capsule" id="colProfileCapsule" role="button" tabindex="0" title="Ver perfil">' +
            '<div class="profile-avatar" id="colProfileAvatar">🧢</div>' +
            '<div class="profile-details">' +
            '<div class="profile-name-row">' +
            '<span class="profile-name" id="colProfileName">Entrenador</span>' +
            '<span class="profile-level">Nv. 1</span>' +
            '</div>' +
            '<div class="xp-bar-bg"><div class="xp-bar-fill"></div></div>' +
            '<div class="xp-text">0 / 100 XP</div>' +
            '</div>' +
            '</div>' +
            '<button class="menu-icon-btn" type="button" id="colLogros" title="Logros">🏆</button>' +
            '<button class="menu-icon-btn" type="button" id="colCompendio" title="Pokédex">📖</button>' +
            '<button class="menu-icon-btn" type="button" id="colAjustes" title="Ajustes">⚙️</button>' +
            '</div>' +
            '</header>' +
            '<div class="col-titulo">' +
            '<button class="col-back" type="button" id="colBack" title="Volver">←</button>' +
            '<h1>COLECCIÓN</h1>' +
            '<p>Tu colección de cartas, objetos, emotes y aspectos.</p>' +
            '<div class="col-recursos">' +
            '<span title="Oro"><img src="assets/icons/moneda.webp" alt=""><b id="colOro">0</b></span>' +
            '<span title="Registrados en la Pokédex">📖 <b id="colReg">0</b></span>' +
            '</div>' +
            '</div>' +
            '<div class="col-cuerpo">' +
            '<aside class="col-side">' +
            '<div class="col-side-title">Menú</div>' +
            '<button class="col-tab activo" type="button" data-col-tab="cartas"><span>📚</span><span>Cartas</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="objetos"><span>🎁</span><span>Objetos</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="emotes"><span>😀</span><span>Emotes</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="aspectos"><span>✨</span><span>Aspectos</span></button>' +
            '</aside>' +
            '<main class="col-main">' +
            '<div class="col-main-head">' +
            '<h2 id="colMainTitulo">Cartas</h2>' +
            '<p id="colMainSub">Todas las cartas de tu colección.</p>' +
            '</div>' +
            '<div class="col-grid" id="colGrid"></div>' +
            '<div class="col-main-pie">' +
            '<div class="col-pag">' +
            '<button type="button" id="colPrev">‹</button>' +
            '<span id="colPag">1 / 1</span>' +
            '<button type="button" id="colNext">›</button>' +
            '</div>' +
            '<div class="col-leyenda">' +
            '<span><i class="punto r1"></i>Común</span>' +
            '<span><i class="punto r2"></i>Poco común</span>' +
            '<span><i class="punto r3"></i>Raro</span>' +
            '<span><i class="punto r4"></i>Épico</span>' +
            '<span><i class="punto r5"></i>Legendario</span>' +
            '</div>' +
            '</div>' +
            '</main>' +
            '<aside class="col-detalle" id="colDetalle"></aside>' +
            '</div>' +
            '</div>';

        vista.addEventListener('click', onClick);

        // Si cambia el tamaño de la ventana, se recalcula cuántas cartas
        // caben por página (sin pasar de página en balde).
        window.addEventListener('resize', function () {
            if (vista.classList.contains('activa')) render();
        });
    }

    function onClick(e) {
        const tabBtn = e.target.closest('[data-col-tab]');
        if (tabBtn) {
            tab = tabBtn.dataset.colTab;
            pagina = 1;
            seleccion = null;
            render();
            return;
        }
        const card = e.target.closest('[data-col-id]');
        if (card) {
            const id = card.dataset.colId;
            seleccion = listaPokemon().find(function (p) { return String(p.id) === String(id); }) || null;
            // Grito del Pokémon al pulsar su carta
            if (seleccion && typeof window.playPokemonCry === 'function') {
                try { window.playPokemonCry(seleccion.spriteId || seleccion.id); } catch (e) { }
            }
            // Solo refrescamos la marca y la ficha: el resto de cartas
            // (imágenes y scroll) se quedan como están.
            marcarSeleccion();
            renderDetalle();
            return;
        }
        const obj = e.target.closest('[data-col-obj]');
        if (obj) {
            seleccion = { __objeto: obj.dataset.colObj };
            marcarSeleccion();
            renderDetalle();
            return;
        }
        if (e.target.closest('#colVolver') || e.target.closest('#colBack')) {
            if (typeof window.cerrarColeccion === 'function') window.cerrarColeccion();
            return;
        }
        if (e.target.closest('#colPrev')) { if (pagina > 1) { pagina--; render(); } return; }
        if (e.target.closest('#colNext')) { pagina++; render(); return; }
        if (e.target.closest('#colAjustes')) {
            const b = document.getElementById('btnAjustesMenu');
            if (b) b.click();
            return;
        }
        if (e.target.closest('#colLogros')) {
            const b = document.getElementById('btnLogrosPerfil');
            if (b) b.click();
            return;
        }
        if (e.target.closest('#colCompendio')) {
            const b = document.getElementById('btnCompendioPerfil');
            if (b) b.click();
            return;
        }
        if (e.target.closest('#colProfileCapsule')) {
            const b = document.getElementById('miBtnMiAvatar');
            if (b) b.click();
            return;
        }
        if (e.target.closest('#colVerDetalles')) {
            if (seleccion && !seleccion.__objeto && typeof window.abrirPokedexDetalle === 'function') {
                window.abrirPokedexDetalle(seleccion);
            }
            return;
        }
    }

    // Animación de entrada de las cartas al cambiar de página:
    // aparecen desde arriba, de izquierda a derecha.
    function animarPagina(grid) {
        if (!grid) return;
        grid.querySelectorAll('.card-poke').forEach(function (c, i) {
            c.classList.add('pagina-in');
            c.style.animationDelay = (i * 90) + 'ms';
        });
    }

    // Marca la carta seleccionada sin repintar la rejilla entera
    function marcarSeleccion() {
        const grid = document.getElementById('colGrid');
        if (!grid) return;
        grid.querySelectorAll('.card-poke').forEach(function (b) {
            const esPoke = b.dataset.colId && seleccion && String(seleccion.id) === b.dataset.colId;
            const esObj = b.dataset.colObj && seleccion && seleccion.__objeto === b.dataset.colObj;
            b.classList.toggle('activa', !!(esPoke || esObj));
        });
    }

    // Actualiza solo el panel de detalle de la derecha
    function renderDetalle() {
        const det = document.getElementById('colDetalle');
        if (!det) return;
        if (seleccion && seleccion.__objeto) {
            det.innerHTML = detalleObjetoHtml(seleccion.__objeto);
        } else if (seleccion) {
            det.innerHTML = detallePokemonHtml(seleccion);
        } else {
            det.innerHTML = '<div class="det-vacio">Sin cartas.</div>';
        }
    }

    // ---------- pintado ----------
    function renderCabecera() {
        const set = function (id, v) { const el = document.getElementById(id); if (el) el.textContent = v; };
        set('colProfileName', (window.nombreJugador || 'Entrenador'));
        try { if (typeof window.actualizarCapsulasPerfil === 'function') window.actualizarCapsulasPerfil(); } catch (e) { }
        // Nivel / XP frescos en la cápsula (mismo formato que en el resto)
        try {
            const cap = document.querySelector('#vistaColeccion .profile-capsule');
            if (cap && window.Logros && typeof window.Logros.xpInfo === 'function') {
                const info = window.Logros.xpInfo();
                const lvl = cap.querySelector('.profile-level');
                const fill = cap.querySelector('.xp-bar-fill');
                const txt = cap.querySelector('.xp-text');
                if (lvl) lvl.textContent = 'Nv. ' + info.nivel;
                if (fill) fill.style.width = Number(info.pct || 0).toFixed(1) + '%';
                if (txt) txt.textContent = Math.round(info.enNivel || 0) + ' / ' + Math.round(info.necesario || 100) + ' XP';
            }
        } catch (e) { }
        set('colOro', (typeof oro !== 'undefined' ? oro : 0));
        const total = listaPokemon().length;
        const reg = (window.Pokedex && typeof window.Pokedex.totalRegistrados === 'function')
            ? window.Pokedex.totalRegistrados() : null;
        set('colReg', (typeof reg === 'number' ? reg : total) + ' / ' + total);
    }

    function tarjetaHtml(p) {
        const r = rarezaDe(p);
        const estrellas = '★'.repeat(p.coste) + '☆'.repeat(5 - p.coste);
        const tipos = (p.tipos || []).map(function (t) {
            return '<span class="card-tipo" title="' + esc(t) + '">' + iconoTipo(t) + '</span>';
        }).join('');
        const activa = seleccion && String(seleccion.id) === String(p.id) ? ' activa' : '';
        const claseHtml = p.clase
            ? '<span class="card-clase" title="' + esc(p.clase) + '">' + iconoClase(p.clase) + '</span>'
            : '';
        return '' +
            '<button class="card-poke ' + r.clase + activa + '" type="button" data-col-id="' + p.id + '">' +
            '<span class="card-tipos">' + tipos + '</span>' +
            claseHtml +
            '<span class="card-sprite"><img src="' + sprite(p) + '" alt="' + esc(p.nombre) + '" loading="lazy" ' +
            'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p)) + '"></span>' +
            '<span class="card-pie">' +
            '<span class="card-nombre">' + esc(p.nombre) + '</span>' +
            '<span class="card-estrellas">' + estrellas + '</span>' +
            '</span>' +
            '</button>';
    }

    // Algunas evoluciones guardan las estadísticas por nivel de estrellas:
    // hp: {2:1650, 3:2950}. Se toma el primer valor disponible.
    function valorStat(v) {
        if (v == null) return null;
        if (Array.isArray(v)) return v.length ? v[0] : null;
        if (typeof v === 'object') {
            const claves = Object.keys(v).map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
            return claves.length ? v[claves[0]] : null;
        }
        return v;
    }

    // Valor de la carta tal y como se ve en partida: una evolución hereda
    // el coste de su forma base y se multiplica por 3 por cada evolución
    // (2★ ×3, 3★ ×9). Así un Trevenant 2★ muestra 3, como en el juego.
    function costeMostrado(p) {
        let actual = p;
        let pasos = 0;
        while (!actual.base && pasos < 4) {
            const prev = listaPokemon().find(function (x) { return x.evolucion === actual.nombre; });
            if (!prev) break;
            actual = prev;
            pasos++;
        }
        if (!pasos) return p.coste;
        return (actual.base ? actual.coste : p.coste) * Math.pow(3, pasos);
    }

    function detallePokemonHtml(p) {
        const r = rarezaDe(p);
        const hp = valorStat(p.hp);
        const atk = valorStat(p.ataque);
        const def = valorStat(p.defense);
        const vel = Math.round((valorStat(p.attackSpeed) || 0) * 100);
        // Resto de estadísticas
        const spa = valorStat(p.spAttack) || 0;
        const spd = valorStat(p.spDefense) || 0;
        const crit = Math.round((valorStat(p.critRate) || 0) * 100);
        const critDmg = (valorStat(p.critDamage) || 0).toFixed(1);
        const eneIni = valorStat(p.startingEnergy) || 0;
        const eneMax = valorStat(p.energyGauge) || 0;
        // Tipos + clase (como en la referencia, con sus iconos)
        const chips = (p.tipos || []).map(function (t) {
            return '<span class="col-chip">' + iconoTipo(t) + ' ' + esc(t) + '</span>';
        }).join('') + (p.clase
            ? '<span class="col-chip col-chip-clase">' + iconoClase(p.clase) + ' ' + esc(p.clase) + '</span>'
            : '');

        return '' +
            '<div class="det-rareza ' + r.clase + '">★ ' + r.nombre + '</div>' +
            '<div class="det-sprite"><img src="' + sprite(p) + '" alt="' + esc(p.nombre) + '" ' +
            'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p)) + '"></div>' +
            '<div class="det-nombre">' + esc(p.nombre) + '</div>' +
            '<div class="det-chips">' + chips + '</div>' +
            '<div class="det-bloque"><div class="det-sub">Movimientos</div>' +
            movimientosHtml(p) + '</div>' +
            '<div class="det-stats">' +
            statHtml('❤️', 'HP', hp) +
            statHtml('⚔️', 'ATQ', atk) +
            statHtml('✨', 'ATQ ESP', spa) +
            statHtml('🛡️', 'DEF', def) +
            statHtml('🔮', 'DEF ESP', spd) +
            statHtml('🎯', 'CRÍT.', crit + '%') +
            statHtml('💥', 'CRÍT. DMG', 'x' + critDmg) +
            statHtml('💨', 'VEL', vel) +
            statHtml('⚡', 'ENERGÍA', eneIni + '/' + eneMax) +
            statHtml('💰', 'COSTE', costeMostrado(p)) +
            '</div>' +
            '<button class="col-btn det-btn" type="button" id="colVerDetalles">🔍 VER DETALLES</button>';
    }

    function statHtml(icono, nombre, valor) {
        return '<div class="det-stat"><span>' + icono + '</span><b>' + esc(valor == null ? '—' : valor) +
            '</b><small>' + nombre + '</small></div>';
    }

    // Icono real del movimiento (PNG del juego) o espada como respaldo.
    function iconoMovimiento(nombre, clave) {
        let url = null;
        if (typeof window.getIconoMovimiento === 'function') {
            try { url = window.getIconoMovimiento(clave || nombre); } catch (e) { }
            if (!url) { try { url = window.getIconoMovimiento(nombre); } catch (e) { } }
        }
        if (url) {
            return '<img src="' + esc(url) + '" alt="' + esc(nombre) + '" loading="lazy" ' +
                'onerror="this.style.display=\'none\';var p=this.parentElement;if(p){p.textContent=\'⚔️\';}">';
        }
        return '⚔️';
    }

    function movimientosHtml(p) {
        const lista = (window.MOVIMIENTOS_POKEMON && window.MOVIMIENTOS_POKEMON[p.nombre]) || [];
        if (!lista.length) {
            return '<div class="det-vacio">Sin movimientos registrados.</div>';
        }
        const info = (typeof movimientosInfo !== 'undefined') ? movimientosInfo : {};

        // Solo el movimiento principal, como en la referencia
        const m = lista[0];
        const d = info[m.nombre] || {};
        return '<div class="det-hab">' +
            '<span class="det-hab-icon">' + iconoMovimiento(m.nombre, m.iconoKey) + '</span>' +
            '<span class="det-hab-txt"><b>' + esc(m.nombre) + '</b>' +
            '<small>' + esc(m.tipo || '') + (d.alcance ? ' · ' + esc(d.alcance) : '') +
            (d.efecto ? ' · ' + esc(d.efecto) : '') + '</small>' +
            (d.descripcion ? '<em>' + esc(d.descripcion) + '</em>' : '') +
            '</span></div>';
    }

    function ultiHtml(p) {
        const u = window.ULTIS_POKEMON && window.ULTIS_POKEMON[p.nombre];
        if (!u) return '';
        return '<div class="det-hab">' +
            '<span class="det-hab-icon det-hab-icon-ulti">' + iconoMovimiento(u.nombre, u.iconoKey || u.id) + '</span>' +
            '<span class="det-hab-txt"><b>' + esc(u.nombre) + '</b>' +
            '<small>' + (u.carga ? u.carga + ' ataques' : '') +
            (u.alcance ? ' · alcance ' + esc(u.alcance) : '') + '</small>' +
            (u.descripcion ? '<em>' + esc(u.descripcion) + '</em>' : '') +
            '</span></div>';
    }

    function detalleObjetoHtml(nombre) {
        const o = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombre] : null;
        if (!o) return '<div class="det-vacio">Objeto no encontrado.</div>';
        const img = o.emoji ? '<img src="' + esc(o.emoji) + '" alt="">' : '🎁';
        return '' +
            '<div class="det-nombre">' + esc(nombre) + '</div>' +
            '<div class="det-rareza r4">★ Objeto</div>' +
            '<div class="det-sprite det-sprite-obj"><span>' + img + '</span></div>' +
            '<div class="det-bloque"><div class="det-sub">Descripción</div>' +
            '<p class="det-desc">' + esc(o.descripcion || '') + '</p></div>';
    }

    function renderGrid() {
        const grid = document.getElementById('colGrid');
        const det = document.getElementById('colDetalle');
        if (!grid || !det) return;

        if (tab === 'objetos') {
            const nombres = (typeof OBJETOS !== 'undefined') ? Object.keys(OBJETOS) : [];
            grid.innerHTML = nombres.map(function (n) {
                const o = OBJETOS[n];
                const img = o.emoji ? '<img src="' + esc(o.emoji) + '" alt="">' : '🎁';
                return '<button class="card-poke r4' + (seleccion && seleccion.__objeto === n ? ' activa' : '') +
                    '" type="button" data-col-obj="' + esc(n) + '">' +
                    '<span class="card-sprite">' + img + '</span>' +
                    '<span class="card-pie">' +
                    '<span class="card-nombre">' + esc(n) + '</span>' +
                    '<span class="card-estrellas">★ Objeto</span>' +
                    '</span>' +
                    '</button>';
            }).join('');
            animarPagina(grid);
            det.innerHTML = seleccion && seleccion.__objeto
                ? detalleObjetoHtml(seleccion.__objeto)
                : '<div class="det-vacio">Elige un objeto para ver su efecto.</div>';
            const pag = document.getElementById('colPag');
            if (pag) pag.textContent = '1 / 1';
            return;
        }

        if (tab === 'emotes' || tab === 'aspectos') {
            grid.innerHTML = '<div class="col-vacio">Próximamente: ' +
                (tab === 'emotes' ? 'emotes' : 'aspectos') + ' desbloqueables.</div>';
            det.innerHTML = '<div class="det-vacio">Aún no hay contenido en esta pestaña.</div>';
            const pag = document.getElementById('colPag');
            if (pag) pag.textContent = '1 / 1';
            return;
        }

        // CARTAS
        const lista = listaPokemon();
        const porPagina = cartasPorPagina();
        const totalPag = Math.max(1, Math.ceil(lista.length / porPagina));
        if (pagina > totalPag) pagina = totalPag;
        const trozo = lista.slice((pagina - 1) * porPagina, pagina * porPagina);

        grid.innerHTML = trozo.map(tarjetaHtml).join('');
        animarPagina(grid);
        const pag = document.getElementById('colPag');
        if (pag) pag.textContent = pagina + ' / ' + totalPag;

        const p = seleccion || trozo[0] || null;
        if (p) seleccion = p;
        det.innerHTML = p ? detallePokemonHtml(p) : '<div class="det-vacio">Sin cartas.</div>';
    }

    const SECCIONES = {
        cartas: ['Cartas', 'Todas las cartas de tu colección.'],
        objetos: ['Objetos', 'Objetos equipables y sus efectos.'],
        emotes: ['Emotes', 'Próximamente: emotes desbloqueables.'],
        aspectos: ['Aspectos', 'Próximamente: aspectos desbloqueables.']
    };

    function render() {
        construir();
        const vista = document.getElementById('vistaColeccion');
        if (!vista) return;
        vista.querySelectorAll('.col-tab').forEach(function (b) {
            b.classList.toggle('activo', b.dataset.colTab === tab);
        });
        const sec = SECCIONES[tab] || SECCIONES.cartas;
        const t = document.getElementById('colMainTitulo');
        if (t) t.textContent = sec[0];
        const s = document.getElementById('colMainSub');
        if (s) s.textContent = sec[1];
        renderCabecera();
        renderGrid();
    }

    // ---------- abrir / cerrar ----------
    function abrirColeccion() {
        construir();
        const vista = document.getElementById('vistaColeccion');
        if (!vista) return;
        ['vistaMenu', 'vistaSeleccion', 'vistaPerfil'].forEach(function (id) {
            const v = document.getElementById(id);
            if (v) v.classList.remove('activa');
        });
        vista.classList.add('activa');
        tab = 'cartas';
        pagina = 1;
        seleccion = null;
        // Reiniciar la animacion de entrada (como al abrir el index)
        vista.classList.remove('col-anim');
        render();
        void vista.offsetWidth;
        vista.classList.add('col-anim');
    }

    function cerrarColeccion() {
        const vista = document.getElementById('vistaColeccion');
        if (vista) vista.classList.remove('activa');
        const menu = document.getElementById('vistaMenu');
        if (menu) menu.classList.add('activa');
        document.body.classList.remove('mi-modos');
    }

    window.abrirColeccion = abrirColeccion;
    window.cerrarColeccion = cerrarColeccion;
})();
