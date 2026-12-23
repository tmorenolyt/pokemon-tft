// ============================================================
// UI DE LOGROS + SELECTOR DE MAPAS
// ------------------------------------------------------------
// Panel de logros (🏆), selector de mapas (🗺️), toasts de
// desbloqueo y barra de XP del perfil.
// ============================================================
(function () {
    'use strict';

    if (!window.Logros) return;

    const $ = id => document.getElementById(id);
    let categoriaActiva = 'todos';
    let estadoFiltro = 'todos';
    let ordenLogros = 'recientes';
    let logroSeleccionadoId = null;
    let overlayLogros = null;
    let overlayMapas = null;

    // ------------------------------------------------------------
    // PERFIL / XP
    // ------------------------------------------------------------
    function actualizarPerfilUI() {
        const info = Logros.xpInfo();
        document.querySelectorAll('#menuPrincipal .profile-level').forEach(el => {
            el.textContent = 'Nv. ' + info.nivel;
        });
        document.querySelectorAll('#menuPrincipal .profile-capsule .xp-bar-fill').forEach(el => {
            el.style.width = info.pct.toFixed(1) + '%';
        });
        document.querySelectorAll('#menuPrincipal .profile-capsule .xp-text').forEach(el => {
            el.textContent = Math.round(info.enNivel) + ' / ' + Math.round(info.necesario) + ' XP';
        });
    }

    // ------------------------------------------------------------
    // MAPA SELECCIONADO
    // ------------------------------------------------------------
    function aplicarFondoMapa() {
        // El MENÚ PRINCIPAL conserva siempre su fondo original (Pradera).
        // El mapa elegido se aplica solo dentro de la partida, desde
        // aplicarTerrenoActual(); así un desbloqueo a mitad de combate
        // tampoco cambia el terreno de la arena.
        const juego = document.getElementById('juegoContainer');
        if (juego && getComputedStyle(juego).display !== 'none') return;

        // OJO: la variable se usa dentro de css/base.css, así que la URL
        // relativa debe ser ../assets (igual que el valor por defecto).
        // Con 'assets/...' el navegador la resolvía como /css/assets/... (404).
        document.body.style.setProperty('--terreno-actual', "url('../assets/backgrounds/terreno.webp')");
    }

    function actualizarMapSelector() {
        const id = Logros.mapaSeleccionado();
        const m = Logros.getMapa(id) || Logros.getMapa('auto');
        const thumb = $('mapSelectorThumb');
        if (thumb) thumb.style.backgroundImage = "url('assets/backgrounds/" + m.archivo + "')";
        const nombre = $('mapSelectorName');
        if (nombre) {
            const alt = Logros.mapaAlternando() && id !== 'auto';
            nombre.textContent = m.nombre + (alt ? ' 🔁' : '');
        }
        aplicarFondoMapa();
    }

    function refrescar() {
        actualizarPerfilUI();
        actualizarMapSelector();
        if (overlayLogros) renderLogrosPanel();
        if (overlayMapas) renderMapasPanel();
    }

    // ------------------------------------------------------------
    // HELPERS DE OVERLAY
    // ------------------------------------------------------------
    function crearOverlay(id) {
        let ov = document.getElementById(id);
        if (!ov) {
            ov = document.createElement('div');
            ov.id = id;
            ov.className = 'logros-overlay';
            document.body.appendChild(ov);
        }
        return ov;
    }

    function cerrar(ov) {
        if (!ov) return;
        ov.remove();
        if (ov === overlayLogros) overlayLogros = null;
        if (ov === overlayMapas) overlayMapas = null;
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    // ------------------------------------------------------------
    // LOGROS · HELPERS DE ESTADO / PRESENTACIÓN
    // ------------------------------------------------------------
    function estadoLogro(l) {
        if (Logros.desbloqueado(l.id)) return 'completado';
        const objetivo = Math.max(1, Number(l.objetivo) || 1);
        const valor = Math.min(objetivo, Logros.valor(l));
        return valor > 0 ? 'curso' : 'bloqueado';
    }

    function formatearFechaLogro(ts) {
        if (!ts) return '—';
        try {
            const d = new Date(Number(ts));
            if (isNaN(d.getTime())) return '—';
            return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');
        } catch (e) {
            return '—';
        }
    }

    function categoriaLogro(id) {
        return Logros.CATEGORIAS.find(c => c.id === id) || { id: id, nombre: id || 'Logro', icono: '🏆' };
    }

    function ordenarListaLogros(lista) {
        const copia = lista.slice();
        const estado = Logros.estado();
        const fechaDe = l => Number((estado.desbloqueados || {})[l.id]) || 0;
        const pctDe = l => {
            if (Logros.desbloqueado(l.id)) return 1;
            const objetivo = Math.max(1, Number(l.objetivo) || 1);
            return Math.min(1, Logros.valor(l) / objetivo);
        };
        if (ordenLogros === 'nombre') {
            copia.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es', { sensitivity: 'base' }));
        } else if (ordenLogros === 'progreso') {
            copia.sort((a, b) => pctDe(b) - pctDe(a));
        } else {
            const rango = l => {
                const e = estadoLogro(l);
                return e === 'completado' ? 0 : (e === 'curso' ? 1 : 2);
            };
            copia.sort((a, b) => {
                const ra = rango(a), rb = rango(b);
                if (ra !== rb) return ra - rb;
                if (ra === 0) return fechaDe(b) - fechaDe(a);
                if (ra === 1) return pctDe(b) - pctDe(a);
                return 0;
            });
        }
        return copia;
    }

    function listaLogrosFiltrada() {
        const filtroEstado = estadoFiltro === 'completados' ? 'completado'
            : estadoFiltro === 'bloqueados' ? 'bloqueado'
            : estadoFiltro;
        const filtrada = Logros.LOGROS.filter(l => {
            if (categoriaActiva !== 'todos' && l.cat !== categoriaActiva) return false;
            if (filtroEstado !== 'todos' && estadoLogro(l) !== filtroEstado) return false;
            return true;
        });
        return ordenarListaLogros(filtrada);
    }

    function htmlFilaLogro(l) {
        const est = estadoLogro(l);
        const objetivo = Math.max(1, Number(l.objetivo) || 1);
        const valor = est === 'completado' ? objetivo : Math.min(objetivo, Logros.valor(l));
        const pct = Math.min(100, (valor / objetivo) * 100);
        const mapa = l.mapa ? Logros.getMapa(l.mapa) : null;
        const fecha = est === 'completado'
            ? formatearFechaLogro((Logros.estado().desbloqueados || {})[l.id])
            : '';
        const activo = l.id === logroSeleccionadoId ? ' seleccionado' : '';
        const estadoHtml = est === 'completado'
            ? '<span class="lg-row-state ok">✓ Completado</span><span class="lg-row-sub">' + esc(fecha) + '</span>'
            : est === 'curso'
                ? '<span class="lg-row-state curso">En curso</span><span class="lg-row-sub">' + valor + ' / ' + objetivo + '</span>'
                : '<span class="lg-row-state lock">🔒 Bloqueado</span><span class="lg-row-sub">' + valor + ' / ' + objetivo + '</span>';
        return '' +
            '<button type="button" class="lg-row ' + est + activo + '" data-logro="' + l.id + '">' +
                '<span class="lg-row-icon">' + l.icono + '</span>' +
                '<span class="lg-row-main">' +
                    '<span class="lg-row-top">' +
                        '<span class="lg-row-name">' + esc(l.nombre) + '</span>' +
                        (mapa ? '<span class="lg-row-tag">🗺️ ' + esc(mapa.nombre) + '</span>' : '') +
                    '</span>' +
                    '<span class="lg-row-desc">' + esc(l.desc) + '</span>' +
                    '<span class="lg-row-progress"><span class="lg-row-progress-fill" style="width:' + pct.toFixed(1) + '%"></span></span>' +
                    '<span class="lg-row-rewards">' +
                        '<span class="lg-chip lg-chip-xp">💎 ' + l.xp + ' XP</span>' +
                        (mapa ? '<span class="lg-chip lg-chip-map' + (Logros.mapaDesbloqueado(mapa.id) ? ' ok' : '') + '">🗺️ ' + esc(mapa.nombre) + '</span>' : '') +
                    '</span>' +
                '</span>' +
                '<span class="lg-row-side">' + estadoHtml + '</span>' +
            '</button>';
    }

    function htmlDetalleLogro(l) {
        if (!l) {
            return '<div class="lg-detail-empty">' +
                '<span class="lg-detail-empty-icon">🏆</span>' +
                '<b>Sin logros que mostrar</b>' +
                '<span>Prueba con otros filtros para ver tus logros.</span>' +
            '</div>';
        }
        const est = estadoLogro(l);
        const cat = categoriaLogro(l.cat);
        const objetivo = Math.max(1, Number(l.objetivo) || 1);
        const valor = est === 'completado' ? objetivo : Math.min(objetivo, Logros.valor(l));
        const pct = Math.min(100, (valor / objetivo) * 100);
        const fecha = est === 'completado'
            ? formatearFechaLogro((Logros.estado().desbloqueados || {})[l.id])
            : '—';
        const mapa = l.mapa ? Logros.getMapa(l.mapa) : null;
        const estadoTxt = est === 'completado' ? 'Completado' : (est === 'curso' ? 'En curso' : 'Bloqueado');
        const estadoLinea = est === 'completado'
            ? '✓ ' + estadoTxt + (fecha !== '—' ? ' · ' + fecha : '')
            : estadoTxt;
        const mapaReward = mapa
            ? '<div class="lg-reward">' +
                '<span class="lg-reward-icon">🗺️</span>' +
                '<span class="lg-reward-txt"><b>' + esc(mapa.nombre) + '</b><small>' +
                    (Logros.mapaDesbloqueado(mapa.id) ? 'Escenario desbloqueado' : 'Escenario al completar') +
                '</small></span>' +
              '</div>'
            : '';
        const accion = est === 'completado'
            ? '<div class="lg-action ok">✓ Recompensa aplicada</div>' +
              '<div class="lg-action-hint">' + (mapa ? 'XP añadida y escenario desbloqueado automáticamente' : 'XP añadida a tu perfil automáticamente') + '</div>'
            : est === 'curso'
                ? '<div class="lg-action curso">En curso · ' + valor + ' / ' + objetivo + '</div>' +
                  '<div class="lg-action-hint">Sigue jugando para completar este logro</div>'
                : '<div class="lg-action lock">🔒 Bloqueado</div>' +
                  '<div class="lg-action-hint">Completa el objetivo para desbloquear la recompensa</div>';
        return '' +
            '<div class="lg-detail-top">' +
                '<span class="lg-detail-icon">' + l.icono + '</span>' +
                '<div class="lg-detail-head">' +
                    '<div class="lg-detail-cat">' + cat.icono + ' ' + esc(String(cat.nombre).toUpperCase()) + '</div>' +
                    '<div class="lg-detail-name">' + esc(l.nombre) + '</div>' +
                    '<div class="lg-detail-state ' + est + '">' + esc(estadoLinea) + '</div>' +
                '</div>' +
            '</div>' +
            '<p class="lg-detail-desc">' + esc(l.desc) + '</p>' +
            '<div class="lg-detail-block">' +
                '<div class="lg-detail-label">Progreso</div>' +
                '<div class="lg-detail-progress-row">' +
                    '<div class="lg-detail-bar"><div class="lg-detail-bar-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
                    '<span class="lg-detail-count">' + valor + '/' + objetivo + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="lg-detail-block">' +
                '<div class="lg-detail-label">Recompensa</div>' +
                '<div class="lg-rewards-grid">' +
                    '<div class="lg-reward"><span class="lg-reward-icon">💎</span>' +
                        '<span class="lg-reward-txt"><b>' + l.xp + ' XP</b><small>Experiencia</small></span>' +
                    '</div>' +
                    mapaReward +
                '</div>' +
            '</div>' +
            '<div class="lg-detail-block">' +
                '<div class="lg-detail-label">Detalles</div>' +
                '<div class="lg-detail-rows">' +
                    '<div class="lg-detail-row"><span>Categoría</span><b>' + cat.icono + ' ' + esc(cat.nombre) + '</b></div>' +
                    '<div class="lg-detail-row"><span>Fecha de finalización</span><b>' + esc(fecha) + '</b></div>' +
                    '<div class="lg-detail-row"><span>Estado</span><b class="lg-state-txt ' + est + '">' + esc(estadoTxt) + '</b></div>' +
                '</div>' +
            '</div>' +
            '<div class="lg-detail-foot">' + accion + '</div>';
    }

    // ------------------------------------------------------------
    // PANEL DE LOGROS
    // ------------------------------------------------------------
    function abrirLogrosPanel() {
        if (overlayLogros) return;
        overlayLogros = crearOverlay('logrosOverlay');
        renderLogrosPanel();
        overlayLogros.addEventListener('click', e => {
            if (e.target === overlayLogros || e.target.closest('[data-cerrar-logros]')) {
                cerrar(overlayLogros);
                return;
            }
            const tab = e.target.closest('[data-estado]');
            if (tab) {
                estadoFiltro = tab.getAttribute('data-estado');
                renderLogrosPanel();
                return;
            }
            const fila = e.target.closest('[data-logro]');
            if (fila) {
                const id = fila.getAttribute('data-logro');
                if (id && id !== logroSeleccionadoId) {
                    logroSeleccionadoId = id;
                    overlayLogros.querySelectorAll('[data-logro]').forEach(el => {
                        el.classList.toggle('seleccionado', el.getAttribute('data-logro') === id);
                    });
                    const detalle = document.getElementById('lgDetalle');
                    if (detalle) detalle.innerHTML = htmlDetalleLogro(Logros.getLogro(id));
                }
            }
        });
        overlayLogros.addEventListener('change', e => {
            const t = e.target;
            if (!t) return;
            if (t.id === 'lgCatSelect') {
                categoriaActiva = t.value;
                renderLogrosPanel();
            } else if (t.id === 'lgOrdenSelect') {
                ordenLogros = t.value;
                renderLogrosPanel();
            }
        });
    }

    function renderLogrosPanel() {
        if (!overlayLogros) return;
        const total = Logros.LOGROS.length;
        const hechos = Logros.totalDesbloqueados();
        const pct = total > 0 ? (hechos / total) * 100 : 0;
        const info = Logros.xpInfo();

        const baseCategoria = Logros.LOGROS.filter(l => categoriaActiva === 'todos' || l.cat === categoriaActiva);
        const cuenta = {
            todos: baseCategoria.length,
            completados: baseCategoria.filter(l => estadoLogro(l) === 'completado').length,
            curso: baseCategoria.filter(l => estadoLogro(l) === 'curso').length,
            bloqueados: baseCategoria.filter(l => estadoLogro(l) === 'bloqueado').length
        };
        const tabsDef = [
            { id: 'todos', nombre: 'Todos' },
            { id: 'completados', nombre: 'Completados' },
            { id: 'curso', nombre: 'En curso' },
            { id: 'bloqueados', nombre: 'Bloqueados' }
        ];
        const tabs = tabsDef.map(t => {
            const activa = estadoFiltro === t.id ? ' activa' : '';
            return '<button type="button" class="lg-tab' + activa + '" data-estado="' + t.id + '">' +
                t.nombre + '<span class="lg-tab-count">' + cuenta[t.id] + '</span></button>';
        }).join('');

        const catOptions = Logros.CATEGORIAS.map(c =>
            '<option value="' + c.id + '"' + (c.id === categoriaActiva ? ' selected' : '') + '>' +
            c.icono + ' ' + esc(c.nombre) + '</option>'
        ).join('');

        const lista = listaLogrosFiltrada();
        if (!lista.some(l => l.id === logroSeleccionadoId)) {
            logroSeleccionadoId = lista.length ? lista[0].id : null;
        }
        const seleccionado = lista.find(l => l.id === logroSeleccionadoId) || null;
        const filas = lista.map(htmlFilaLogro).join('');

        overlayLogros.innerHTML = '' +
            '<div class="logros-modal logros-modal-panel">' +
                '<div class="lg-head">' +
                    '<div class="lg-head-left">' +
                        '<button type="button" class="lg-back" data-cerrar-logros aria-label="Volver">‹</button>' +
                        '<div class="lg-title-wrap">' +
                            '<div class="lg-title">LOGROS</div>' +
                            '<div class="lg-sub">Nv. ' + info.nivel + ' · ' + Math.round(info.xp).toLocaleString('es-ES') + ' XP</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="lg-head-right">' +
                        '<div class="lg-resumen">' +
                            '<span class="lg-resumen-icon">🏆</span>' +
                            '<div class="lg-resumen-info">' +
                                '<div class="lg-resumen-top">' +
                                    '<b>' + hechos + ' de ' + total + ' logros</b>' +
                                    '<span class="lg-resumen-pct">' + Math.round(pct) + '%</span>' +
                                '</div>' +
                                '<div class="lg-resumen-bar"><div class="lg-resumen-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
                            '</div>' +
                        '</div>' +
                        '<button type="button" class="logros-cerrar" data-cerrar-logros aria-label="Cerrar">✕</button>' +
                    '</div>' +
                '</div>' +
                '<div class="lg-toolbar">' +
                    '<div class="lg-tabs">' + tabs + '</div>' +
                    '<div class="lg-controls">' +
                        '<label class="lg-control"><span>Categoría</span>' +
                            '<select id="lgCatSelect" class="lg-select">' + catOptions + '</select>' +
                        '</label>' +
                        '<label class="lg-control"><span>Ordenar por</span>' +
                            '<select id="lgOrdenSelect" class="lg-select">' +
                                '<option value="recientes"' + (ordenLogros === 'recientes' ? ' selected' : '') + '>Recientes</option>' +
                                '<option value="progreso"' + (ordenLogros === 'progreso' ? ' selected' : '') + '>Progreso</option>' +
                                '<option value="nombre"' + (ordenLogros === 'nombre' ? ' selected' : '') + '>Nombre A-Z</option>' +
                            '</select>' +
                        '</label>' +
                    '</div>' +
                '</div>' +
                '<div class="lg-body">' +
                    '<div class="lg-list" id="lgLista">' +
                        (filas || '<div class="lg-list-empty">No hay logros que coincidan con estos filtros.</div>') +
                    '</div>' +
                    '<aside class="lg-detail" id="lgDetalle">' + htmlDetalleLogro(seleccionado) + '</aside>' +
                '</div>' +
            '</div>';
    }

    // ------------------------------------------------------------
    // SELECTOR DE MAPAS
    // ------------------------------------------------------------
    function abrirMapasPanel() {
        if (overlayMapas) return;
        overlayMapas = crearOverlay('mapasOverlay');
        renderMapasPanel();
        overlayMapas.addEventListener('click', e => {
            if (e.target === overlayMapas || e.target.closest('[data-cerrar-mapas]')) {
                cerrar(overlayMapas);
                return;
            }
            const card = e.target.closest('[data-mapa]');
            if (!card) return;
            const id = card.getAttribute('data-mapa');
            if (card.classList.contains('bloqueado')) return;
            if (Logros.seleccionarMapa(id)) {
                actualizarMapSelector();
                // Si estamos dentro de una partida, aplicar el cambio al instante.
                const juego = document.getElementById('juegoContainer');
                if (juego && getComputedStyle(juego).display !== 'none' && typeof aplicarTerrenoActual === 'function') {
                    aplicarTerrenoActual(window.rivalActual);
                }
                cerrar(overlayMapas);
            }
        });
    }

    function renderMapasPanel() {
        if (!overlayMapas) return;
        const sel = Logros.mapaSeleccionado();
        const cards = Logros.MAPAS.map(m => {
            const ok = Logros.mapaDesbloqueado(m.id);
            const activo = sel === m.id;
            const logro = m.logro ? Logros.getLogro(m.logro) : null;
            const objetivo = logro ? Math.max(1, Number(logro.objetivo) || 1) : 0;
            const valor = logro ? Math.min(objetivo, Logros.valor(logro)) : 0;
            const req = logro
                ? (ok ? '✓ Desbloqueado' : '🔒 ' + esc(logro.nombre) + ' · ' + valor + '/' + objetivo)
                : ((m.desc ? esc(m.desc) + ' · ' : '') + (m.siempreDesbloqueado ? '✓ Siempre disponible' : '✓ Disponible'));
            return '' +
                '<div class="mapa-card ' + (ok ? 'disponible' : 'bloqueado') + (activo ? ' seleccionado' : '') + '" data-mapa="' + m.id + '">' +
                    '<div class="mapa-thumb" style="background-image:url(\'assets/backgrounds/' + m.archivo + '\')">' +
                        (m.auto ? '<span class="mapa-emoji">🎲</span>' : '') +
                        (ok ? '' : '<span class="mapa-candado">🔒</span>') +
                        (activo ? '<span class="mapa-actual">✓</span>' : '') +
                    '</div>' +
                    '<div class="mapa-nombre">' + m.icono + ' ' + esc(m.nombre) + '</div>' +
                    '<div class="mapa-req">' + req + '</div>' +
                '</div>';
        }).join('');

        const desbloqueados = Logros.MAPAS.filter(m => Logros.mapaDesbloqueado(m.id)).length;
        const esAuto = sel === 'auto';
        const alternar = Logros.mapaAlternando() && !esAuto;

        overlayMapas.innerHTML = '' +
            '<div class="logros-modal mapas-modal">' +
                '<div class="logros-header">' +
                    '<div>' +
                        '<div class="logros-titulo">🗺️ MAPAS</div>' +
                        '<div class="logros-subtitulo">' + desbloqueados + ' / ' + Logros.MAPAS.length + ' disponibles · Elige el escenario de tus partidas</div>' +
                    '</div>' +
                    '<button type="button" class="logros-cerrar" data-cerrar-mapas aria-label="Cerrar">✕</button>' +
                '</div>' +
                '<label class="mapa-alternar' + (esAuto ? ' deshabilitado' : '') + '" title="Tu mapa en las rondas impares; el del rival en las pares">' +
                    '<input type="checkbox" id="mapaAlternarToggle"' + (alternar ? ' checked' : '') + (esAuto ? ' disabled' : '') + '>' +
                    '<span class="mapa-alternar-txt">🔁 Alternar con el mapa del rival</span>' +
                    '<span class="mapa-alternar-hint">' + (esAuto ? 'Automático ya usa el del rival' : 'Tu mapa en rondas impares · rival en pares') + '</span>' +
                '</label>' +
                '<div class="mapas-grid">' + cards + '</div>' +
            '</div>';

        const toggle = document.getElementById('mapaAlternarToggle');
        if (toggle) {
            toggle.addEventListener('change', () => {
                Logros.setAlternarMapa(toggle.checked);
                const juego = document.getElementById('juegoContainer');
                if (juego && getComputedStyle(juego).display !== 'none' && typeof aplicarTerrenoActual === 'function') {
                    aplicarTerrenoActual(window.rivalActual);
                }
            });
        }
    }

    // ------------------------------------------------------------
    // TOASTS
    // ------------------------------------------------------------
    const colaToasts = [];
    let toastActivo = false;

    function encolarToast(logro) {
        colaToasts.push(logro);
        procesarToasts();
    }

    function procesarToasts() {
        if (toastActivo || colaToasts.length === 0) return;
        const logro = colaToasts.shift();
        toastActivo = true;

        const mapa = logro.mapa ? Logros.getMapa(logro.mapa) : null;
        const el = document.createElement('div');
        el.className = 'logro-toast';
        el.innerHTML = '' +
            '<div class="logro-toast-icono">' + logro.icono + '</div>' +
            '<div class="logro-toast-texto">' +
                '<div class="logro-toast-eyebrow">¡LOGRO DESBLOQUEADO!</div>' +
                '<div class="logro-toast-nombre">' + esc(logro.nombre) + '</div>' +
                '<div class="logro-toast-xp">+' + logro.xp + ' XP</div>' +
                (mapa ? '<div class="logro-toast-mapa">🗺️ Nuevo mapa: ' + esc(mapa.nombre) + '</div>' : '') +
            '</div>';
        document.body.appendChild(el);

        try { if (typeof playUISound === 'function') playUISound('levelup.mp3', 0.35); } catch (e) { }

        setTimeout(() => {
            if (el && el.parentNode) el.remove();
            toastActivo = false;
            setTimeout(procesarToasts, 250);
        }, 3400);
    }

    function onDesbloqueo(nuevos) {
        actualizarPerfilUI();
        actualizarMapSelector();
        if (overlayLogros) renderLogrosPanel();
        if (overlayMapas) renderMapasPanel();
        for (const l of nuevos) encolarToast(l);
    }

    // ------------------------------------------------------------
    // BOTONES / INIT
    // ------------------------------------------------------------
    function bind(id, fn) {
        const el = $(id);
        if (el && !el.__logrosBound) {
            el.__logrosBound = true;
            el.addEventListener('click', e => { e.preventDefault(); fn(); });
        }
    }

    function init() {
        if (!window.Logros) return;
        Logros.init();
        // Recupera logros ya cumplidos (p. ej. progreso de Pokédex de
        // partidas anteriores) sin llenar la pantalla de toasts.
        Logros.comprobar(true);
        actualizarPerfilUI();
        actualizarMapSelector();

        // 👤 El perfil y la cápsula los abre el Panel de Usuario (perfilPanel.js).
        // La arena se elige en el Panel de Usuario (pestaña Apariencia → Arenas),
        // así que ya no hay selector de mapa en las pantallas de 1J / 2J.
        bind('btnLogros', abrirLogrosPanel);
        bind('btnLogrosSeleccion', abrirLogrosPanel);
        bind('btnLogrosPerfil', abrirLogrosPanel);

        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape') return;
            if (overlayMapas) cerrar(overlayMapas);
            else if (overlayLogros) cerrar(overlayLogros);
        });
    }

    window.LogrosUI = {
        init,
        refrescar,
        onDesbloqueo,
        abrirLogrosPanel,
        abrirMapasPanel,
        actualizarPerfilUI,
        actualizarMapSelector,
        aplicarFondoMapa
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
