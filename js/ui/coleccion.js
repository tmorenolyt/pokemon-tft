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
    let sinSel = null;   // sinergia seleccionada (pestaña Sinergias)
    // 🔎 Filtros del álbum (solo pestaña Cartas)
    let filtros = { texto: '', tipo: 'todos', coste: 'todos', estado: 'todos' };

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

    // Sprite pixel art ESTÁTICO para listados de la colección.
    // Se centraliza en config.js (static/[shiny/]<id>.webp).
    function spriteEstatico(p) {
        const sid = p.spriteId || p.id;
        if (typeof window.getSpriteUrlEstatico === 'function') {
            return window.getSpriteUrlEstatico(sid, p.nombre, false);
        }
        let idFinal = sid;
        if (p.nombre === 'Vulpix') idFinal = 10103;
        else if (p.nombre === 'Ninetales') idFinal = 10104;
        const base = (typeof CONFIG !== 'undefined' && CONFIG.SPRITE_BASE_URL)
            ? CONFIG.SPRITE_BASE_URL
            : 'assets/sprites/pokemon/';
        return base + 'static/' + idFinal + '.webp';
    }

    // ✨ Shiny estático pixel art para la colección
    function spriteShinyEstatico(p) {
        const sid = p.spriteId || p.id;
        if (typeof window.getSpriteUrlEstatico === 'function') {
            return window.getSpriteUrlEstatico(sid, p.nombre, true);
        }
        let idFinal = sid;
        if (p.nombre === 'Vulpix') idFinal = 10103;
        else if (p.nombre === 'Ninetales') idFinal = 10104;
        const base = (typeof CONFIG !== 'undefined' && CONFIG.SPRITE_BASE_URL)
            ? CONFIG.SPRITE_BASE_URL
            : 'assets/sprites/pokemon/';
        return base + 'static/shiny/' + idFinal + '.webp';
    }

    // Sprite pixel art ANIMADO (GIF) para la vista detallada.
    // Si el Pokémon no tiene GIF, cae automáticamente a su estático.
    function spriteAnimado(p, shiny) {
        const sid = p.spriteId || p.id;
        if (typeof window.getSpriteUrlAnimado === 'function') {
            return window.getSpriteUrlAnimado(sid, p.nombre, !!shiny);
        }
        return sprite(p, shiny);
    }

    function esShinyColeccion(p) {
        try {
            return !!(window.Pokedex && typeof window.Pokedex.tieneShiny === 'function' && window.Pokedex.tieneShiny(p.nombre));
        } catch (e) { return false; }
    }

    function sprite(p, shiny) {
        return shiny ? spriteShinyEstatico(p) : spriteEstatico(p);
    }

    // Respaldo por si algún Pokémon no tuviera PNG
    function spriteRespaldo(p, shiny) {
        return sprite(p, !!shiny);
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
        const minCol = window.innerWidth > 900 ? 144 : 122;
        const cols = Math.max(1, Math.floor((w + gap) / (minCol + gap)));
        const rows = Math.max(1, Math.floor((h + rowGap) / (rowH + rowGap)));
        return Math.max(1, cols * rows);
    }

    // ---------- construcción de la vista ----------
    function construir() {
        const vista = document.getElementById('vistaColeccion');
        if (!vista || vista.__col) return;
        vista.__col = true;

        vista.innerHTML = '' +
            '<div class="col-wrap">' +
            '<header class="col-header">' +
            '<div class="col-logo"><div class="col-logo-icon">⚡</div><h1>POKÉDEX</h1></div>' +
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
            '<h1>Mi colección</h1>' +
            '<div id="colAlbumProgreso" class="rd-album-progreso"></div>' +
            '</div>' +
            '<div class="col-cuerpo">' +
            '<aside class="col-side">' +
            '<div class="col-side-title">Menú</div>' +
            '<button class="col-tab activo" type="button" data-col-tab="cartas"><span>📚</span><span>Pokédex</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="objetos"><span>🎁</span><span>Objetos</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="sinergias"><span>🔗</span><span>Sinergias</span></button>' +
            '<button class="col-tab" type="button" data-col-tab="aspectos"><span>✨</span><span>Aspectos</span></button>' +
            '</aside>' +
            '<main class="col-main">' +
            '<div class="col-main-head">' +
            '<h2 id="colMainTitulo">Cartas</h2>' +
            '<p id="colMainSub">Todas las cartas de tu colección.</p>' +
            '</div>' +
            '<div class="col-filtros" id="colFiltros">' +
            '<input class="col-filtro-input" id="colFiltroTexto" type="search" placeholder="🔍 Buscar Pokémon..." autocomplete="off" spellcheck="false">' +
            '<select class="col-filtro-select" id="colFiltroTipo"><option value="todos">⚔️ Tipo / clase</option></select>' +
            '<select class="col-filtro-select" id="colFiltroCoste">' +
            '<option value="todos">💰 Todos los costes</option>' +
            '<option value="1">⭐ Coste 1</option><option value="2">⭐ Coste 2</option><option value="3">⭐ Coste 3</option>' +
            '<option value="4">⭐ Coste 4</option><option value="5">⭐ Coste 5</option>' +
            '</select>' +
            '<select class="col-filtro-select" id="colFiltroEstado">' +
            '<option value="todos">📖 Todos</option>' +
            '<option value="comprados">✅ Registrados</option>' +
            '<option value="vistos">👁 Vistos</option>' +
            '<option value="solo-vistos">👁 Solo vistos (sin registrar)</option>' +
            '<option value="no-vistos">❓ No vistos</option>' +
            '</select>' +
            '<span class="col-filtros-count" id="colFiltrosCount"></span>' +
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

        // Rellenar tipos/clases disponibles en el filtro
        try {
            const selTipo = document.getElementById('colFiltroTipo');
            if (selTipo) {
                const lista = listaPokemon();
                const tipos = [...new Set(lista.flatMap(function (p) { return p.tipos || []; }))].sort(function (a, b) { return a.localeCompare(b); });
                const clases = [...new Set(lista.map(function (p) { return p.clase; }).filter(Boolean))].sort(function (a, b) { return a.localeCompare(b); });
                selTipo.innerHTML = '<option value="todos">⚔️ Tipo / clase</option>' +
                    (tipos.length ? '<optgroup label="Tipos">' + tipos.map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('') + '</optgroup>' : '') +
                    (clases.length ? '<optgroup label="Clases">' + clases.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</optgroup>' : '');
            }
        } catch (e) { }

        // Filtros del álbum
        const ft = document.getElementById('colFiltroTexto');
        if (ft) ft.addEventListener('input', function () { filtros.texto = this.value.trim().toLowerCase(); pagina = 1; renderGrid(); });
        const fTipo = document.getElementById('colFiltroTipo');
        if (fTipo) fTipo.addEventListener('change', function () { filtros.tipo = this.value; pagina = 1; renderGrid(); });
        const fCoste = document.getElementById('colFiltroCoste');
        if (fCoste) fCoste.addEventListener('change', function () { filtros.coste = this.value; pagina = 1; renderGrid(); });
        const fEstado = document.getElementById('colFiltroEstado');
        if (fEstado) fEstado.addEventListener('change', function () { filtros.estado = this.value; pagina = 1; renderGrid(); });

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
            if (tab === 'sinergias') sinSel = null;
            render();
            return;
        }
        const sinCard = e.target.closest('[data-col-sin]');
        if (sinCard) {
            const nombre = sinCard.dataset.colSin;
            const esClase = sinCard.dataset.colSinClase === '1';
            sinSel = listaSinergias().find(function (s) {
                return s.nombre === nombre && s.esClase === esClase;
            }) || null;
            marcarSeleccion();
            renderDetalle();
            return;
        }
        const card = e.target.closest('[data-col-id]');
        if (card) {
            const id = card.dataset.colId;
            seleccion = listaPokemon().find(function (p) { return String(p.id) === String(id); }) || null;
            // Grito del Pokémon al pulsar su carta.
            // 🔇 Si aún no se ha visto, no se reproduce (no debe delatarlo).
            if (seleccion && typeof window.playPokemonCry === 'function' && estadoAlbum(seleccion) !== 'no-visto') {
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
            // La Pokédex vive en la propia Colección (pestaña Cartas / álbum)
            if (tab !== 'cartas') {
                tab = 'cartas';
                pagina = 1;
                render();
            }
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
        grid.querySelectorAll('.card-poke, .col-sin-card').forEach(function (c, i) {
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
        grid.querySelectorAll('.col-sin-card').forEach(function (b) {
            const esSin = sinSel && b.dataset.colSin === sinSel.nombre &&
                (b.dataset.colSinClase === '1') === !!sinSel.esClase;
            b.classList.toggle('activa', !!esSin);
        });
    }

    // Actualiza solo el panel de detalle de la derecha
    function renderDetalle() {
        const det = document.getElementById('colDetalle');
        if (!det) return;
        if (tab === 'sinergias') {
            det.innerHTML = detalleSinergiaHtml(sinSel);
        } else if (seleccion && seleccion.__objeto) {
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
    }

    // 🗂️ Estado del Pokémon en la Pokédex/álbum: comprado · visto · no-visto
    function estadoAlbum(p) {
        try {
            if (window.Pokedex && typeof window.Pokedex.estadoDe === 'function') {
                return window.Pokedex.estadoDe(p.nombre) || 'comprado';
            }
        } catch (e) { }
        return 'comprado';
    }

    function tarjetaHtml(p) {
        const r = rarezaDe(p);
        const estrellas = '★'.repeat(p.coste) + '☆'.repeat(5 - p.coste);
        const activa = seleccion && String(seleccion.id) === String(p.id) ? ' activa' : '';
        const estado = estadoAlbum(p);

        // Hueco del álbum: carta que aún no se ha visto → silueta
        if (estado === 'no-visto') {
            return '' +
                '<button class="card-poke ' + r.clase + ' album-hueco' + activa + '" type="button" data-col-id="' + p.id + '" title="Carta sin descubrir">' +
                '<span class="card-sprite album-hueco-sprite">' +
                '<img class="album-silueta" src="' + sprite(p) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' +
                '</span>' +
                '<span class="card-pie">' +
                '<span class="card-nombre">???</span>' +
                '<span class="card-estrellas">' + estrellas + '</span>' +
                '</span>' +
                '</button>';
        }

        const visto = estado === 'visto';
        const shiny = !visto && esShinyColeccion(p);
        const tipos = (p.tipos || []).map(function (t) {
            return '<span class="card-tipo" title="' + esc(t) + '">' + iconoTipo(t) + '</span>';
        }).join('');
        const claseHtml = p.clase
            ? '<span class="card-clase" title="' + esc(p.clase) + '">' + iconoClase(p.clase) + '</span>'
            : '';
        const nombre = (visto ? '👁 ' : (shiny ? '✨ ' : '')) + p.nombre;
        return '' +
            '<button class="card-poke ' + r.clase + (visto ? ' album-visto' : '') + (shiny ? ' card-shiny' : '') + activa + '" type="button" data-col-id="' + p.id + '" title="' +
            (visto ? 'Visto en combate · aún sin registrar' : (esc(p.nombre) + (shiny ? ' · ✨ Shiny' : ''))) + '">' +
            '<span class="card-tipos">' + tipos + '</span>' +
            claseHtml +
            '<span class="card-sprite"><img src="' + sprite(p, shiny) + '" alt="' + esc(p.nombre) + '" loading="lazy" ' +
            'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p)) + '"></span>' +
            '<span class="card-pie">' +
            '<span class="card-nombre">' + esc(nombre) + '</span>' +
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

    // Ficha de una carta aún no registrada (vista o no vista)
    function detalleAlbumBloqueadoHtml(p, estado) {
        const r = rarezaDe(p);
        const visto = estado === 'visto';
        const nombre = visto ? p.nombre : '???';
        const chips = visto
            ? ((p.tipos || []).map(function (t) {
                return '<span class="col-chip">' + iconoTipo(t) + ' ' + esc(t) + '</span>';
            }).join('') + (p.clase ? '<span class="col-chip col-chip-clase">' + iconoClase(p.clase) + ' ' + esc(p.clase) + '</span>' : ''))
            : '';
        const spriteHtml = visto
            ? '<div class="det-sprite"><img src="' + spriteAnimado(p, false) + '" alt="' + esc(p.nombre) + '" ' +
              'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p, false)) + '"></div>'
            : '<div class="det-sprite album-hueco-detalle"><span>?</span></div>';

        return '' +
            (visto ? '<div class="det-rareza ' + r.clase + '">★ ' + r.nombre + '</div>' : '') +
            spriteHtml +
            '<div class="det-nombre">' + esc(nombre) + '</div>' +
            (chips ? '<div class="det-chips">' + chips + '</div>' : '') +
            // 👁 Visto: solo imagen, tipos/clases y aviso. Sin movimiento ni stats.
            '<div class="det-bloque album-bloqueado">' +
            '<p>' + (visto
                ? '👁 Visto en combate · aún sin registrar. Cómpralo para ver sus estadísticas.'
                : '🔒 Todavía no lo has visto. Aparecerá aquí cuando luches contra él o lo compres en la tienda.') + '</p>' +
            '</div>';
    }

    function familiaHtml(p) {
        const todos = listaPokemon();
        const familia = new Set([p.nombre]);
        let cambio = true;
        while (cambio) {
            cambio = false;
            todos.forEach(q => {
                if (q.evolucion && (familia.has(q.nombre) || familia.has(q.evolucion))) {
                    [q.nombre,q.evolucion].forEach(n => { if (!familia.has(n)) { familia.add(n); cambio=true; } });
                }
            });
        }
        const miembros = todos.filter(q=>familia.has(q.nombre));
        if (miembros.length < 2) return '';
        return '<div class="det-bloque"><div class="det-sub">Familia evolutiva</div><div class="rd-familia">' +
            miembros.map(q=>{
                const oculto=estadoAlbum(q)==='no-visto';
                return '<div class="rd-familia-poke'+(q.nombre===p.nombre?' rd-familia-activo':'')+'">'+
                    '<img class="'+(oculto?'album-silueta':'')+'" src="'+esc(sprite(q))+'" alt="" onerror="this.hidden=true">'+
                    '<small>'+esc(oculto?'???':q.nombre)+'</small></div>';
            }).join('')+'</div></div>';
    }

    function detallePokemonHtml(p) {
        const estado = estadoAlbum(p);
        if (estado !== 'comprado') return detalleAlbumBloqueadoHtml(p, estado);

        const shiny = esShinyColeccion(p);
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
            '<div class="det-rareza ' + r.clase + '">★ ' + r.nombre +
            (shiny ? ' <span class="det-shiny-tag">✨ Shiny</span>' : '') + '</div>' +
            '<div class="det-sprite"><img src="' + spriteAnimado(p, shiny) + '" alt="' + esc(p.nombre) + '" ' +
            'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p, shiny)) + '"></div>' +
            '<div class="det-nombre">' + (shiny ? '✨ ' : '') + esc(p.nombre) + '</div>' +
            '<div class="det-chips">' + chips + '</div>' +
            '<details class="rd-poke-desc"><summary>Descripción</summary><p>' + esc(descripcionDe(p) || 'Descripción no registrada.') + '</p></details>' +
            familiaHtml(p) +
            '<div class="det-bloque"><div class="det-sub">Movimientos</div>' +
            movimientosHtml(p) + ultiHtml(p) + '</div>' +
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
            '<button class="col-btn det-btn" type="button" id="colVerDetalles">Ver descripción y estadísticas</button>';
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

        return lista.map(function (m) {
            const d = info[m.iconoKey] || info[m.nombre] || {};
            return '<details class="rd-move"><summary><span class="det-hab-icon">' + iconoMovimiento(m.nombre, m.iconoKey) +
                '</span><span class="det-hab-txt"><b>' + esc(m.nombre) + '</b><small>' +
                esc(m.tipo || '') + (d.alcance ? ' · ' + esc(d.alcance) : '') +
                '</small></span></summary><p>' + esc(d.descripcion || m.descripcion || 'Descripción no registrada.') +
                '</p></details>';
        }).join('');
    }

    function ultiHtml(p) {
        const u = window.ULTIS_POKEMON && window.ULTIS_POKEMON[p.nombre];
        if (!u) return '';
        return '<details class="rd-move rd-ulti"><summary><span class="det-hab-icon det-hab-icon-ulti">' +
            iconoMovimiento(u.nombre, u.iconoKey || u.id) + '</span><span class="det-hab-txt"><b>' +
            esc(u.nombre) + '</b><small>Definitiva' + (u.carga ? ' · ' + esc(u.carga) + ' ataques' : '') +
            '</small></span></summary><p>' + esc(u.descripcion || 'Descripción no registrada.') + '</p></details>';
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

    // ---------- Sinergias (tipos y clases) ----------
    function listaSinergias() {
        const tipos = [];
        const clases = [];
        try {
            const desc = function (nombre) {
                try {
                    return (typeof DESCRIPCIONES_SINERGIA !== 'undefined' && DESCRIPCIONES_SINERGIA[nombre]) || '';
                } catch (e) { return ''; }
            };
            if (typeof TYPE_SYNERGIES !== 'undefined') {
                Object.keys(TYPE_SYNERGIES).forEach(function (nombre) {
                    tipos.push({ nombre: nombre, esClase: false, niveles: TYPE_SYNERGIES[nombre], descripcion: desc(nombre) });
                });
            }
            if (typeof CLASS_SYNERGIES !== 'undefined') {
                Object.keys(CLASS_SYNERGIES).forEach(function (nombre) {
                    clases.push({ nombre: nombre, esClase: true, niveles: CLASS_SYNERGIES[nombre], descripcion: desc(nombre) });
                });
            }
        } catch (e) { }
        // Alfabético dentro de cada grupo: primero todos los tipos y luego las clases
        const orden = function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); };
        tipos.sort(orden);
        clases.sort(orden);
        return tipos.concat(clases);
    }

    function nivelesDe(s) {
        return Object.keys(s && s.niveles ? s.niveles : {})
            .map(Number).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return a - b; });
    }

    // ---------- Sinergias: utilidades de presentación ----------
    function hexRgba(hex, a) {
        const h = String(hex || '').replace('#', '');
        if (h.length !== 6) return 'rgba(96,165,250,' + a + ')';
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
    }

    function colorSinergia(s) {
        if (s && s.esClase) return '#c084fc';
        try {
            if (typeof COLORES_TIPO !== 'undefined' && COLORES_TIPO[s.nombre]) return COLORES_TIPO[s.nombre];
        } catch (e) { }
        return '#60a5fa';
    }

    function sinStyle(s) {
        const c = colorSinergia(s);
        return '--sin-color:' + c + ';--sin-soft:' + hexRgba(c, 0.24) + ';--sin-glow:' + hexRgba(c, 0.28) + ';';
    }

    function descLimpia(txt) {
        return String(txt == null ? '' : txt).replace(/\*\*(.+?)\*\*/g, '$1').trim();
    }

    function descHtml(txt) {
        return esc(String(txt == null ? '' : txt))
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n+/g, '<br>');
    }

    function resumenSinergia(s) {
        let raw = descLimpia(s && s.descripcion ? s.descripcion : '');
        if (!raw) {
            const niv = nivelesDe(s);
            if (niv.length) {
                const info = (s.niveles && s.niveles[niv[0]]) || {};
                raw = descLimpia(info.desc || '');
            }
        }
        const first = raw.split(/\n\s*\n/)[0] || raw;
        return first.replace(/\s+/g, ' ').trim();
    }

    function pokemonDeSinergia(s) {
        const out = [];
        try {
            if (typeof TODOS_POKEMONS !== 'undefined') {
                TODOS_POKEMONS.forEach(function (p) {
                    // Las evoluciones cuentan igual que su forma principal: no se listan aparte
                    // (salvo las evoluciones de Eevee, que sí queremos mostrar)
                    const esEevee = (p.tipos || []).indexOf('Eevee') !== -1;
                    if (p.base === false && !esEevee) return;
                    const ok = s.esClase ? p.clase === s.nombre : (p.tipos || []).indexOf(s.nombre) !== -1;
                    if (ok) out.push(p);
                });
            }
        } catch (e) { }
        out.sort(function (a, b) {
            if ((a.coste || 0) !== (b.coste || 0)) return (a.coste || 0) - (b.coste || 0);
            return String(a.nombre).localeCompare(String(b.nombre), 'es');
        });
        return out;
    }

    function tarjetaSinergiaHtml(s) {
        const niveles = nivelesDe(s);
        const activa = sinSel && sinSel.nombre === s.nombre && sinSel.esClase === s.esClase ? ' activa' : '';
        const icono = s.esClase ? iconoClase(s.nombre) : iconoTipo(s.nombre);
        return '<button class="col-sin-card' + (s.esClase ? ' es-clase' : '') + activa + '" type="button" ' +
            'data-col-sin="' + esc(s.nombre) + '" data-col-sin-clase="' + (s.esClase ? '1' : '0') + '" ' +
            'title="' + esc(s.nombre) + ' · ' + (s.esClase ? 'Clase' : 'Tipo') + '">' +
            '<span class="col-sin-icon">' + icono + '</span>' +
            '<span class="col-sin-nombre">' + esc(s.nombre) + '</span>' +
            '<span class="col-sin-tipo">' + (s.esClase ? 'CLASE' : 'TIPO') + '</span>' +
            '<span class="col-sin-niveles">' + niveles.map(function (n) { return '<b>' + n + '</b>'; }).join('') + '</span>' +
            '</button>';
    }

    function detalleSinergiaHtml(s) {
        if (!s) return '<div class="det-vacio">Elige un tipo o una clase para ver sus niveles y efectos.</div>';
        const niv = nivelesDe(s);
        const maxN = niv.length ? niv[niv.length - 1] : 2;
        const icono = s.esClase ? iconoClase(s.nombre) : iconoTipo(s.nombre);
        const lista = pokemonDeSinergia(s);
        const resumen = resumenSinergia(s);

        const umbrales = niv.map(function (n) {
            const info = (s.niveles && s.niveles[n]) || {};
            const esMax = n === maxN;
            return '<div class="sin-umbral' + (esMax ? ' es-max' : '') + '">' +
                '<span class="sin-umbral-num">' + n + '</span>' +
                '<span class="sin-umbral-desc">' + esc(descLimpia(info.desc || 'Sin descripción.')) + '</span>' +
                (esMax ? '<span class="sin-umbral-max">UMBRAL MÁXIMO</span>' : '') +
                '</div>';
        }).join('');

        const maxInfo = (s.niveles && s.niveles[maxN]) || {};

        // Resto de párrafos de la descripción general (mecánicas como
        // Semillas Revivir en Planta o el Aura de Miedo en Siniestro)
        let extra = '';
        if (s.descripcion) {
            const parrafos = String(s.descripcion).split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
            if (parrafos.length > 1) {
                extra = '<div class="sin-det-sec"><span>Información</span><small>Mecánicas de la sinergia</small></div>' +
                    '<div class="sin-det-info">' +
                    parrafos.slice(1).map(function (p) { return '<p>' + descHtml(p) + '</p>'; }).join('') +
                    '</div>';
            }
        }

        const pokes = lista.map(function (p) {
            return '<div class="sin-poke" title="' + esc(p.nombre) + '">' +
                '<span class="sin-poke-spr"><img src="' + sprite(p) + '" alt="' + esc(p.nombre) + '" loading="lazy" ' +
                'onerror="this.onerror=null;this.src=this.dataset.fb" data-fb="' + esc(spriteRespaldo(p)) + '"></span>' +
                '<span class="sin-poke-nom">' + esc(p.nombre) + '</span>' +
                '</div>';
        }).join('');

        return '<div class="sin-det" style="' + sinStyle(s) + '">' +
            '<div class="sin-det-head">' +
                '<span class="sin-det-ico">' + icono + '</span>' +
                '<div class="sin-det-tit">' +
                    '<div class="sin-det-nombre">' + esc(s.nombre) + '</div>' +
                    '<div class="sin-det-badge">' + (s.esClase ? 'CLASE' : 'TIPO') + ' · SINERGIA</div>' +
                '</div>' +
                '<div class="sin-det-total"><i></i>' + lista.length + ' Pokémon</div>' +
            '</div>' +
            (resumen ? '<p class="sin-det-intro">' + esc(resumen) + '</p>' : '') +
            extra +
            '<div class="sin-det-sec"><span>Umbrales</span><small>' + niv.length + (niv.length === 1 ? ' nivel' : ' niveles') + '</small></div>' +
            '<div class="sin-det-umbrales">' + umbrales + '</div>' +
            '<div class="sin-det-maxbox">' +
                '<div class="sin-max-head">' +
                    '<span class="sin-max-ico">' + icono + '</span>' +
                    '<span class="sin-max-tit"><small>AL ALCANZAR EL UMBRAL MÁXIMO (' + maxN + ')</small><b>Efecto máximo de la sinergia</b></span>' +
                '</div>' +
                '<p>' + esc(descLimpia(maxInfo.desc || '')) + '</p>' +
            '</div>' +
            '<div class="sin-det-sec"><span>Pokémon que la activan</span><small>' + lista.length + ' en total</small></div>' +
            (lista.length
                ? '<div class="sin-det-pokes">' + pokes + '</div>'
                : '<div class="det-vacio">No hay Pokémon de esta sinergia.</div>') +
            '</div>';
    }

    function renderGrid() {
        const grid = document.getElementById('colGrid');
        const det = document.getElementById('colDetalle');
        if (!grid || !det) return;
        grid.classList.toggle('col-grid-sin', tab === 'sinergias');
        det.classList.toggle('col-detalle-sin', tab === 'sinergias');
        try {
            const cuerpoCol = grid.closest ? grid.closest('.col-cuerpo') : null;
            if (cuerpoCol) cuerpoCol.classList.toggle('col-sin-modo', tab === 'sinergias');
        } catch (e) { }

        // La barra de filtros solo aplica al álbum de cartas
        const filtrosEl = document.getElementById('colFiltros');
        if (filtrosEl) filtrosEl.style.display = (tab === 'cartas') ? '' : 'none';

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

        if (tab === 'sinergias') {
            det.classList.add('col-detalle-sin');
            const todas = listaSinergias();
            if (!todas.length) {
                grid.innerHTML = '<div class="col-vacio">No hay sinergias disponibles.</div>';
                det.innerHTML = '<div class="det-vacio">Sin información.</div>';
                return;
            }
            if (!sinSel || !todas.some(function (s) { return s.nombre === sinSel.nombre && s.esClase === sinSel.esClase; })) {
                sinSel = todas[0];
            }
            grid.innerHTML = todas.map(tarjetaSinergiaHtml).join('');
            animarPagina(grid);
            det.innerHTML = detalleSinergiaHtml(sinSel);
            const pag = document.getElementById('colPag');
            if (pag) pag.textContent = '1 / 1';
            return;
        }

        if (tab === 'aspectos') {
            grid.innerHTML = '<div class="col-vacio">Próximamente: aspectos desbloqueables.</div>';
            det.innerHTML = '<div class="det-vacio">Aún no hay contenido en esta pestaña.</div>';
            const pag = document.getElementById('colPag');
            if (pag) pag.textContent = '1 / 1';
            return;
        }

        // CARTAS / ÁLBUM
        let lista = listaPokemon();
        const totalCatalogo = lista.length;
        lista = lista.filter(function (p) {
            const est = estadoAlbum(p);
            if (filtros.estado === 'comprados' && est !== 'comprado') return false;
            // "Vistos" incluye también los registrados
            if (filtros.estado === 'vistos' && est === 'no-visto') return false;
            if (filtros.estado === 'solo-vistos' && est !== 'visto') return false;
            if (filtros.estado === 'no-vistos' && est !== 'no-visto') return false;
            if (filtros.texto && p.nombre.toLowerCase().indexOf(filtros.texto) === -1) return false;
            if (filtros.tipo !== 'todos' && !(p.tipos || []).includes(filtros.tipo) && p.clase !== filtros.tipo) return false;
            if (filtros.coste !== 'todos' && String(p.coste) !== filtros.coste) return false;
            return true;
        });

        const countEl = document.getElementById('colFiltrosCount');
        if (countEl) countEl.textContent = lista.length + ' / ' + totalCatalogo;

        if (!lista.length) {
            grid.innerHTML = '<div class="col-vacio">No hay cartas con esos filtros.</div>';
            det.innerHTML = '<div class="det-vacio">Sin cartas.</div>';
            const pag0 = document.getElementById('colPag');
            if (pag0) pag0.textContent = '0 / 0';
            return;
        }

        // Si la carta seleccionada ya no pasa los filtros, se deselecciona
        if (seleccion && lista.indexOf(seleccion) === -1) seleccion = null;

        const porPagina = cartasPorPagina();
        const totalPag = Math.max(1, Math.ceil(lista.length / porPagina));
        if (pagina > totalPag) pagina = totalPag;
        const trozo = lista.slice((pagina - 1) * porPagina, pagina * porPagina);

        grid.innerHTML = trozo.map(tarjetaHtml).join('');
        animarPagina(grid);
        const pag = document.getElementById('colPag');
        if (pag) pag.textContent = pagina + ' / ' + totalPag;

        const p = trozo.includes(seleccion) ? seleccion : (trozo[0] || null);
        if (p) seleccion = p;
        marcarSeleccion();
        det.innerHTML = p ? detallePokemonHtml(p) : '<div class="det-vacio">Sin cartas.</div>';
    }

    const SECCIONES = {
        cartas: ['Pokémon', 'Todas las cartas de tu colección.'],
        objetos: ['Objetos', 'Objetos equipables y sus efectos.'],
        sinergias: ['Sinergias', 'Tipos y clases: niveles, activación y efectos.'],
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
        // 🗂️ Álbum: progreso de la Pokédex en el subtítulo
        if (tab === 'cartas' && s) {
            try {
                if (window.Pokedex && typeof window.Pokedex.contar === 'function') {
                    const c = window.Pokedex.contar();
                    // 👁 Vistos incluye los registrados (si lo compraste, lo has visto)
                    const vistosTotal = (typeof c.vistosTotal === 'number') ? c.vistosTotal : (c.vistos || 0);
                    s.textContent = '✅ ' + (c.comprados || 0) + ' registrados · 👁 ' + vistosTotal +
                        ' vistos / ' + (c.total || 0) + (c.shinies > 0 ? ' · ✨ ' + c.shinies + ' shiny' : '');
                }
            } catch (e) { }
        }
        const progreso = document.getElementById('colAlbumProgreso');
        if (progreso) {
            const todos = listaPokemon();
            const registrados = todos.filter(p => estadoAlbum(p) === 'comprado').length;
            const vistos = todos.filter(p => estadoAlbum(p) !== 'no-visto').length;
            const pct = todos.length ? Math.round(registrados * 100 / todos.length) : 0;
            progreso.innerHTML = '<div><b>' + registrados + '/' + todos.length + '</b> registrados <span>· ' +
                vistos + ' vistos · ' + pct + '%</span></div><div class="rd-progress"><i style="width:' + pct + '%"></i></div>';
        }
        renderCabecera();
        renderGrid();
    }

    // ---------- abrir / cerrar ----------
    function abrirColeccion() {
        construir();
        const vista = document.getElementById('vistaColeccion');
        if (!vista) return;
        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            if (v !== vista) v.classList.remove('activa');
        });
        vista.classList.add('activa');
        tab = 'cartas';
        pagina = 1;
        seleccion = null;
        // Filtros del álbum a su estado inicial
        filtros = { texto: '', tipo: 'todos', coste: 'todos', estado: 'todos' };
        const ft = document.getElementById('colFiltroTexto');
        if (ft) ft.value = '';
        ['colFiltroTipo', 'colFiltroCoste', 'colFiltroEstado'].forEach(function (id) {
            const el = document.getElementById(id);
            if (el) el.value = 'todos';
        });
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
