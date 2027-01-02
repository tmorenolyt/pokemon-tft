// ============================================================
// PANEL DE USUARIO
// ------------------------------------------------------------
// Perfil con estilo "panel mágico":
//   - Perfil: tarjeta con nivel, estadísticas e insignias
//   - Avatares, Arenas, Emotes, Marcos, Efectos, Título
//   - Insignias: logros desbloqueados (hasta 4 en la tarjeta)
//   - Detalles: nombre, título y frases personal/victoria/derrota
//   - Historial de partidas
//   - Sin pestaña de Personajes (solo avatares)
// Guarda todo en localStorage['pktft_perfil_v1'].
// ============================================================
(function () {
    'use strict';

    if (window.PerfilUsuario) return;

    const CLAVE = 'pktft_perfil_v1';
    const MAX_INSIGNIAS = 4;
    const LIMITES = { nombre: 16, frase: 30, victoria: 50, derrota: 50 };

    const DEFECTOS = {
        nombre: 'Entrenador',
        avatar: 'aventurero',
        sexo: 'hombre',
        titulo: 'Entrenador',
        frase: '¡Vamos a jugar!',
        victoria: '¡Victoria! ¡Eres un gran entrenador!',
        derrota: 'La próxima vez será mejor...',
        insignias: [],
        emote: '😀',
        efecto: 'ninguno',
        mapa: 'auto',
        colorBorde: '#4dd4f7',
        aspecto: null
    };

    const EMOTES = ['😀', '😎', '😉', '😤', '🤔', '😂', '😮', '🥳'];
    const EFECTOS = [
        { id: 'ninguno', nombre: 'Ninguno', icono: '🚫' },
        { id: 'dorado', nombre: 'Dorado', icono: '✨' },
        { id: 'cian', nombre: 'Cian', icono: '🔷' },
        { id: 'fuego', nombre: 'Fuego', icono: '🔥' }
    ];

    // Navegación lateral del panel (estilo TFT mágico).
    // Avatares tiene su propia sección; Detalles permanece en Perfil.
    const TABS = [
        { id: 'perfil', nombre: 'Perfil', icono: '👤' },
        { id: 'avatares', nombre: 'Avatares', icono: '🧥' },
        { id: 'arenas', nombre: 'Arenas', icono: '🏔️' },
        { id: 'emotes', nombre: 'Emotes', icono: '😀' },
        { id: 'marcos', nombre: 'Marcos', icono: '🔲' },
        { id: 'efectos', nombre: 'Efectos', icono: '✨' },
        { id: 'titulo', nombre: 'Título', icono: '👑' },
        { id: 'insignias', nombre: 'Insignias', icono: '🏅' },
        { id: 'historial', nombre: 'Historial', icono: '📜' }
    ];

    const GRUPOS = [
        {id:'avatares',nombre:'Mi avatar',tabs:['avatares']},
        {id:'perfil',nombre:'Perfil',tabs:['perfil','titulo','insignias']},
        {id:'arenas',nombre:'Colección',tabs:['arenas','emotes','marcos','efectos']},
        {id:'historial',nombre:'Historial',tabs:['historial']}
    ];
    const grupoActual = () => GRUPOS.find(g=>g.tabs.includes(tabActiva)) || GRUPOS[1];

    const SECCIONES = TABS.filter(t =>
        ['avatares', 'arenas', 'emotes', 'marcos', 'efectos', 'titulo'].includes(t.id)
    );

    let datos = cargar();
    let draft = null;
    let snapshotGuardado = '';   // copia del perfil guardado para saber si hay cambios
    let tabActiva = 'perfil';
    let seccionActiva = 'avatares';
    let badgeDetalle = null;
    let filtroAvatares = 'todos';
    let animacionAvatar = 'reposo';
    let categoriaAspecto = 'style', vistaAspecto = 'cuerpo', referenciaAspecto = null, subcategoriaAvatar=0;
    let sugerenciaCapasMostrada = false;
    let mapaPreview = null;   // arena bloqueada que se está previsualizando
    let histAbierto = null;   // fila del historial desplegada
    let overlay = null;
    let avisoTimer = null;
    let vistaPrevia = null;   // vista del menú a la que se vuelve ('menu' | 'seleccion')

    function $(id) { return document.getElementById(id); }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function cargar() {
        const base = Object.assign({}, DEFECTOS);
        try {
            const raw = localStorage.getItem(CLAVE);
            if (!raw) return base;
            const data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return base;
            for (const k in base) {
                if (data[k] !== undefined && data[k] !== null) base[k] = data[k];
            }
            if (!Array.isArray(base.insignias)) base.insignias = [];
            // DEFAULTS_AVATARES_V1: migrar solo el avatar; conservar el ID previo.
            if (typeof window.normalizarAvatarSeleccionable === 'function') {
                const nuevo = window.normalizarAvatarSeleccionable(base.avatar, base.sexo);
                if (nuevo !== base.avatar) {
                    const previo = base.avatar;
                    base.avatar = nuevo; base.sexo = nuevo === 'aventurera' ? 'mujer' : 'hombre';
                    if (!localStorage.getItem('pktft_avatar_perfil_reserva_v1')) localStorage.setItem('pktft_avatar_perfil_reserva_v1', previo);
                    // No perder propiedades de otras actualizaciones ni el progreso.
                    localStorage.setItem(CLAVE, JSON.stringify(Object.assign({}, data, {avatar:base.avatar,sexo:base.sexo})));
                    const seleccionado = localStorage.getItem('avatarJugador');
                    if (seleccionado && seleccionado !== nuevo && !localStorage.getItem('pktft_avatar_j1_reserva_v1')) localStorage.setItem('pktft_avatar_j1_reserva_v1', seleccionado);
                    localStorage.setItem('avatarJugador', nuevo);
                }
            }
            return base;
        } catch (e) { return base; }
    }

    function guardarDatos() {
        try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { }
    }

    function logros() {
        try { return (window.Logros && Array.isArray(Logros.LOGROS)) ? Logros.LOGROS : []; }
        catch (e) { return []; }
    }

    function logroPorId(id) {
        const l = logros().find(x => x.id === id);
        return l || null;
    }

    function desbloqueado(id) {
        try { return !!(window.Logros && Logros.desbloqueado(id)); }
        catch (e) { return false; }
    }

    function mapas() {
        try { return (window.Logros && Array.isArray(Logros.MAPAS)) ? Logros.MAPAS : []; }
        catch (e) { return []; }
    }

    function mapaPorId(id) {
        return mapas().find(m => m.id === id) || null;
    }

    function mapaDesbloqueado(id) {
        try { return !!(window.Logros && Logros.mapaDesbloqueado(id)); }
        catch (e) { return id === 'auto' || id === 'pradera'; }
    }

    function mapaValido(id) {
        const m = mapaPorId(id);
        return !!(m && mapaDesbloqueado(m.id));
    }

    function avatares() {
        try { return typeof window.avataresSeleccionables === 'function' ? window.avataresSeleccionables() : (Array.isArray(window.AVATARES_JUGADOR) ? window.AVATARES_JUGADOR : []); }
        catch (e) { return []; }
    }

    function avatarValido(id) {
        return avatares().some(a => a.id === id);
    }

    function colores() {
        try { return Array.isArray(window.COLORES_BORDE) ? window.COLORES_BORDE : []; }
        catch (e) { return []; }
    }

    function colorValido(v) {
        return /^#[0-9a-fA-F]{6}$/.test(String(v || ''));
    }

    function nivelInfo() {
        try { return Logros.xpInfo(); }
        catch (e) { return { nivel: 1, xp: 0, pct: 0 }; }
    }

    function opcionesTitulo() {
        const lista = ['Entrenador'];
        for (const l of logros()) {
            if (desbloqueado(l.id) && !lista.includes(l.nombre)) lista.push(l.nombre);
        }
        return lista;
    }

    function nombreActual() { return (draft && draft.nombre) || DEFECTOS.nombre; }
    function avatarActual() { return (draft && draft.avatar) || DEFECTOS.avatar; }
    function tituloActual() { return (draft && draft.titulo) || 'Entrenador'; }
    function fraseActual() { return (draft && draft.frase) || DEFECTOS.frase; }
    function colorActual() { return (draft && draft.colorBorde) || '#4dd4f7'; }
    function efectoActual() { return (draft && draft.efecto) || 'ninguno'; }
    function emoteActual() { return (draft && draft.emote) || '😀'; }

    function insigniasValidas() {
        if (!draft || !Array.isArray(draft.insignias)) return [];
        return draft.insignias.filter(id => desbloqueado(id)).slice(0, MAX_INSIGNIAS);
    }

    // Retrato (solo la cara) del avatar seleccionado.
    function spriteAvatar(id) {
        const av = avatares().find(a => a.id === id) || avatares().find(a => a.id === 'rojo') || avatares()[0];
        const base = av ? av.id : 'rojo';
        return window.AspectoAvatar?.rutaLocal(id,true) || `assets/avatars/jugador/${base}.webp`;
    }

    function fallbackAvatar(id) {
        const av = avatares().find(a => a.id === id) || avatares().find(a => a.id === 'rojo') || avatares()[0];
        return `assets/avatars/jugador/${av ? av.id : 'rojo'}.webp`;
    }

    function mostrarAviso(texto, ms) {
        const el = $('perfilAviso');
        if (el) el.textContent = texto || '';
        if (avisoTimer) clearTimeout(avisoTimer);
        if (texto) {
            avisoTimer = setTimeout(() => {
                const e = $('perfilAviso');
                if (e) e.textContent = '';
            }, ms || 2600);
        }
    }

    // ============================================================
    // ABRIR / CERRAR
    // ============================================================
    function abrir(tabInicial, seccionInicial) {
        datos = cargar();

        const nombre = String(window.nombreJugador || datos.nombre || DEFECTOS.nombre).trim().slice(0, LIMITES.nombre) || DEFECTOS.nombre;
        const avatar = avatarValido(datos.avatar) ? datos.avatar : (avatarValido(window.avatarJugador) ? window.avatarJugador : DEFECTOS.avatar);
        const color = colorValido(datos.colorBorde) ? datos.colorBorde
            : (colorValido(window.colorBordeJ1) ? window.colorBordeJ1 : DEFECTOS.colorBorde);
        let mapa = (window.Logros && typeof Logros.mapaSeleccionado === 'function') ? Logros.mapaSeleccionado() : datos.mapa;
        if (!mapaValido(mapa)) mapa = 'auto';

        let insignias = (Array.isArray(datos.insignias) ? datos.insignias : []).filter(id => desbloqueado(id)).slice(0, MAX_INSIGNIAS);
        if (insignias.length === 0) {
            insignias = logros().filter(l => desbloqueado(l.id)).slice(0, MAX_INSIGNIAS).map(l => l.id);
        }

        const opciones = opcionesTitulo();
        const titulo = opciones.includes(datos.titulo) ? datos.titulo : 'Entrenador';

        draft = {
            nombre: nombre,
            avatar: avatar,
            sexo: (datos.sexo === 'mujer') ? 'mujer' : 'hombre',
            titulo: titulo,
            frase: String(datos.frase || DEFECTOS.frase).slice(0, LIMITES.frase),
            victoria: String(datos.victoria || DEFECTOS.victoria).slice(0, LIMITES.victoria),
            derrota: String(datos.derrota || DEFECTOS.derrota).slice(0, LIMITES.derrota),
            insignias: insignias,
            emote: EMOTES.includes(datos.emote) ? datos.emote : '😀',
            efecto: EFECTOS.some(e => e.id === datos.efecto) ? datos.efecto : 'ninguno',
            mapa: mapa,
            colorBorde: color,
            aspecto: window.AspectoAvatar?.normalizar(datos.aspecto) || null
        };
        badgeDetalle = insignias[0] || (logros().find(l => desbloqueado(l.id)) || {}).id || null;
        snapshotGuardado = JSON.stringify(pickCampos(draft));

        // Compatibilidad: la antigua pestaña "apariencia" ahora se abre
        // directamente en su sección. "personajes" pasa a llamarse "avatares".
        if (tabInicial === 'apariencia') {
            const sec = (seccionInicial === 'personajes') ? 'avatares' : seccionInicial;
            tabActiva = (sec && TABS.some(t => t.id === sec)) ? sec : 'perfil';
        } else {
            tabActiva = TABS.some(t => t.id === tabInicial) ? tabInicial : 'perfil';
        }
        seccionActiva = 'avatares';
        filtroAvatares = 'todos';
        animacionAvatar = 'reposo';
        categoriaAspecto = 'style'; vistaAspecto = 'cuerpo'; referenciaAspecto = null; subcategoriaAvatar=0;

        sugerenciaCapasMostrada = false;
        mostrarNuevasCapas();
        crearOverlay();
        render();
    }

    // ------------------------------------------------------------
    // El panel se integra como una vista más del menú (igual que
    // 1 JUGADOR / 2 JUGADORES). Solo se usa como overlay si el menú
    // no está visible (partida en curso).
    // ------------------------------------------------------------
    function menuVisible() {
        const menu = document.getElementById('menuPrincipal');
        if (!menu) return false;
        if (getComputedStyle(menu).display === 'none') return false;
        const juego = document.getElementById('juegoContainer');
        if (juego && getComputedStyle(juego).display !== 'none') return false;
        return true;
    }

    // El Perfil puede abrirse desde cualquier vista del menú (portada,
    // JUGAR, Selección, Partida Rápida, Colección, Crear/Unir sala...).
    // Hay que guardar cuál estaba activa y dejar SIEMPRE una sola vista
    // activa: si quedan dos a la vez, #menuPrincipal (flex) las reparte
    // al 50% y la pantalla se divide en dos mitades.
    function activarVistaPerfil() {
        const vista = document.getElementById('vistaPerfil');
        if (!vista) return false;

        const yaActiva = vista.classList.contains('activa');
        if (!yaActiva) {
            const actual = Array.prototype.slice
                .call(document.querySelectorAll('#menuPrincipal .menu-vista.activa'))
                .find(function (v) { return v.id !== 'vistaPerfil'; });
            vistaPrevia = actual ? actual.id : 'vistaMenu';
        }

        // Si la Pokédex está abierta, se cierra: es otro overlay del menú.
        const pokedex = document.getElementById('pokedexOverlay');
        if (pokedex && pokedex.classList.contains('visible') && typeof window.cerrarPokedex === 'function') {
            try { window.cerrarPokedex(); } catch (e) { }
        }

        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            if (v !== vista) v.classList.remove('activa');
        });
        vista.classList.add('activa');
        return true;
    }

    function restaurarVistaPrevia() {
        const vista = document.getElementById('vistaPerfil');
        if (vista) vista.classList.remove('activa');

        // Ocultar cualquier otra vista antes de mostrar la de origen.
        document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) {
            if (v !== vista) v.classList.remove('activa');
        });
        const destino = (vistaPrevia && document.getElementById(vistaPrevia)) || document.getElementById('vistaMenu');
        if (destino) destino.classList.add('activa');
        vistaPrevia = null;
    }

    function cerrar() {
        if (!overlay) return;
        const eraEmbed = overlay.__embed === true;
        overlay.remove();
        overlay = null;
        draft = null;
        if (avisoTimer) { clearTimeout(avisoTimer); avisoTimer = null; }
        if (eraEmbed) restaurarVistaPrevia();
    }

    function crearOverlay() {
        if (overlay) {
            if (overlay.__embed) activarVistaPerfil();
            return;
        }
        overlay = document.createElement('div');
        overlay.className = 'perfil-overlay';
        overlay.id = 'perfilOverlay';
        overlay.innerHTML = `
            <div class="perfil-modal" role="dialog" aria-modal="true" aria-label="Panel de Usuario">
                <header class="perfil-header">
                    <div class="perfil-brand">
                        <div class="perfil-ball" aria-hidden="true"></div>
                        <div class="perfil-brand-text">
                            <h1>PANEL DE USUARIO</h1>
                            <p>Personaliza tu perfil y estilo</p>
                        </div>
                    </div>
                    <div class="perfil-chip" id="perfilChip"></div>
                </header>
                <nav class="perfil-tabs" id="perfilTabs"></nav>
                <div class="perfil-body" id="perfilBody">
                    <aside class="perfil-side" id="perfilSide"></aside>
                    <main class="perfil-main" id="perfilMain"></main>
                    <aside class="perfil-preview" id="perfilPreview"></aside>
                    <div class="perfil-aplicar-wrap" id="perfilAplicarWrap"></div>
                </div>
                <footer class="perfil-footer">
                    <button type="button" class="perfil-btn" data-perfil-volver>← VOLVER</button>
                    <span class="perfil-aviso" id="perfilAvisoFooter" aria-hidden="true"></span>
                    <button type="button" class="perfil-btn guardar" data-perfil-guardar>APLICAR</button>
                </footer>
            </div>
        `;

        const contenedor = menuVisible()
            ? (document.getElementById('perfilEmbed') || document.getElementById('vistaPerfil'))
            : null;
        if (contenedor) {
            overlay.classList.add('perfil-embed');
            overlay.__embed = true;
            contenedor.appendChild(overlay);
            activarVistaPerfil();
        } else {
            document.body.appendChild(overlay);
        }

        overlay.addEventListener('click', onClick);
        overlay.addEventListener('input', onInput);
        overlay.addEventListener('change', onChange);
    }

    // Vista inicial de la nueva personalización, nunca guarda hasta confirmar.
    function mostrarNuevasCapas(){
        const editor=window.AspectoAvatar;
        if(!editor||tabActiva!=='avatares'||!draft||sugerenciaCapasMostrada||draft.aspecto?.versionCapas===1)return;
        sugerenciaCapasMostrada=true;
        draft.aspecto=editor.normalizar(draft.aspecto);
        for(const id of ['aventurero','aventurera'])if(draft.aspecto[id].style===0)draft.aspecto[id].style=1;
        draft.aspecto.versionCapas=1;
    }

    function onClick(e) {
        if (e.target === overlay && !overlay.__embed) { cerrar(); return; }
        const btn = e.target.closest ? e.target.closest('button, [data-perfil-mapa], [data-perfil-avatar], [data-perfil-color], [data-perfil-titulo], [data-perfil-emote], [data-perfil-efecto], [data-perfil-badge], [data-perfil-badge-toggle]') : null;

        if (e.target.closest('[data-perfil-volver]')) { cerrar(); return; }

        if (e.target.closest('[data-perfil-guardar]')) { guardarCambios(); return; }
        if (e.target.closest('[data-perfil-cancelar-avatar]')) {
            if (draft) { const guardado = JSON.parse(snapshotGuardado); draft.avatar = guardado.avatar; draft.sexo = guardado.sexo; draft.aspecto = window.AspectoAvatar?.normalizar(guardado.aspecto) || null; referenciaAspecto = null; animacionAvatar = 'reposo'; render(); }
            return;
        }
        const editor = window.AspectoAvatar;
        const cat = e.target.closest('[data-aspecto-cat]');
        if (cat && draft && editor) {
            const id = cat.dataset.aspectoCat;
            if (!editor.cats.some(c => c[0] === id) || !editor.categoriaDisponible(id)) return;
            categoriaAspecto = id; referenciaAspecto = null; subcategoriaAvatar=0;
            const catalogo=$('perfilMain')?.querySelector('.avatar-catalog');if(catalogo)catalogo.scrollTop=0;
            vistaAspecto = 'cuerpo';
            render(); return;
        }
        const sub=e.target.closest('[data-avatar-subtab]');
        if(sub&&draft&&editor&&['clothes','accessories'].includes(categoriaAspecto)){
            const i=Number(sub.dataset.avatarSubtab),max=categoriaAspecto==='clothes'?3:8;
            if(Number.isInteger(i)&&i>=0&&i<max){subcategoriaAvatar=i;const c=$('perfilMain')?.querySelector('.avatar-catalog');if(c)c.scrollTop=0;render();}
            return;
        }
        const sw=e.target.closest('[data-avatar-color]');
        if(sw&&draft&&editor){
            // COLOR_INTERIOR_UI_V1
            const look=editor.normalizar(draft.aspecto)[draft.avatar];
            const k=categoriaAspecto==='style'?'hair':categoriaAspecto==='clothes'&&subcategoriaAvatar===0?(sw.dataset.avatarColorKey==='innerColor'?(editor.interiorDisponible?.(look.clothes)?'innerColor':null):sw.dataset.avatarColorKey==='secondaryColor'?(editor.secundarioDisponible?.(look.clothes)?'secondaryColor':null):'clothColor'):categoriaAspecto==='clothes'&&subcategoriaAvatar===1?'pantsColor':null,i=Number(sw.dataset.avatarColor);
            if(k&&editor.disponible(draft.avatar,k,i)){
                draft.aspecto=editor.normalizar(draft.aspecto);const l=draft.aspecto[draft.avatar];l[k]=i;if(!l.style)l.style=1;draft.aspecto.versionCapas=1;render();
            }return;
        }
        const opcion = e.target.closest('[data-aspecto-opcion]');
        if (opcion && draft && editor) {
            const i = Number(opcion.dataset.aspectoOpcion), k = avatarOpcionActiva();
            if(avatarCategoriaPendiente()||k==='base')return;
            if (!Number.isInteger(i) || i < 0 || !editor.opciones(draft.avatar,k)[i]) return;
            if (editor.disponible(draft.avatar,k,i)) {
                draft.aspecto = editor.normalizar(draft.aspecto);
                draft.aspecto[draft.avatar][k] = i;
                if(k!=='style'&&draft.aspecto[draft.avatar].style===0)draft.aspecto[draft.avatar].style=1;
                draft.aspecto.versionCapas=1;
                referenciaAspecto = null;
            } else return;
            render(); return;
        }
        const vista = e.target.closest('[data-aspecto-vista]');
        if (vista && editor) {
            vistaAspecto = vista.dataset.aspectoVista === 'rostro' ? 'rostro' : 'cuerpo';
            referenciaAspecto = null; refrescarPreview(); return;
        }
        if (e.target.closest('[data-aspecto-volver]')) { referenciaAspecto = null; render(); return; }
        if (e.target.closest('[data-aspecto-restablecer]') && draft && editor) {
            if(categoriaAspecto==='base'||avatarCategoriaPendiente())return;
            draft.aspecto=editor.normalizar(draft.aspecto);const l=draft.aspecto[draft.avatar],k=avatarOpcionActiva();
            if(k==='style'){l.style=1;l.hair=0;}else if(k==='clothes'){l.clothes=0;l.clothColor=0;l.innerColor=null;l.secondaryColor=null;}else if(k==='pants'){l.pants=0;l.pantsColor=0;}else if(k==='eyes'||k==='skin'){l[k]=0;}else return;
            if(!l.style)l.style=1;draft.aspecto.versionCapas=1;referenciaAspecto=null;render();return;
        }
        const filtro = e.target.closest('[data-perfil-filtro-avatar]');
        if (filtro) {
            const valor = filtro.getAttribute('data-perfil-filtro-avatar');
            if (['todos', 'hombre', 'mujer'].includes(valor)) {
                filtroAvatares = valor;
                const catalogo = $('perfilMain');
                if (catalogo) catalogo.scrollTop = 0;
                render();
            }
            return;
        }
        // AVATARES_FLECHAS_V2: rotación de la vista como en el creador de entrenador.
        const giro = e.target.closest('[data-perfil-girar-avatar]');
        if (giro) {
            const delta = Number(giro.getAttribute('data-perfil-girar-avatar'));
            if (delta !== 1 && delta !== -1) return;
            if (referenciaAspecto?.k === 'expression') return;
            const vistas = ['reposo','izquierda','posterior','derecha'];
            animacionAvatar = vistas[(Math.max(0, vistas.indexOf(animacionAvatar)) + delta + 4) % 4];
            refrescarPreview();
            const nuevoBoton = $('perfilPreview')?.querySelector('[data-perfil-girar-avatar="' + delta + '"]');
            if (nuevoBoton) nuevoBoton.focus({preventScroll:true});
            return;
        }
        if (e.target.closest('[data-perfil-repetir-avatar]')) {
            const img = $('perfilTrainerSprite');
            if (img) { const src = img.getAttribute('src'); img.removeAttribute('src'); requestAnimationFrame(() => { if (img.isConnected) img.setAttribute('src', src); }); }
            return;
        }

        const rdEntry = e.target.closest('[data-rd-hist-idx]');
        if (rdEntry) { rdHistIdx = Number(rdEntry.dataset.rdHistIdx); rdHistRonda = ''; rdRefrescarHistorial(); return; }
        const rdTab = e.target.closest('[data-rd-hist-tab]');
        if (rdTab) { rdHistTab = rdTab.dataset.rdHistTab; rdRefrescarHistorial(); return; }
        const rdOrden = e.target.closest('[data-rd-hist-orden]');
        if (rdOrden) {
            const campo = rdOrden.dataset.rdHistOrden;
            if (RD_HIST_CAMPOS.some(c => c[0] === campo)) {
                rdHistDesc = rdHistOrden === campo ? !rdHistDesc : true;
                rdHistOrden = campo;
                rdRefrescarHistorial();
            }
            return;
        }
        const histBtn = e.target.closest('[data-hist-detalle]');
        if (histBtn) {
            // 🔍 Abre la pantalla de resultados finales (victoria total) de esa
            // partida, con todos los equipos a los que te enfrentaste.
            const idx = parseInt(histBtn.getAttribute('data-hist-detalle'), 10);
            let entradas = [];
            try { entradas = (window.HistorialPartidas && window.HistorialPartidas.listar()) || []; } catch (err) { }
            const entrada = entradas[idx];
            if (entrada && typeof mostrarPantallaResultadosFinales === 'function') {
                mostrarPantallaResultadosFinales(entrada);
            }
            return;
        }

        const tabBtn = e.target.closest('[data-perfil-tab]');
        if (tabBtn) {
            tabActiva = tabBtn.getAttribute('data-perfil-tab');
            mostrarNuevasCapas();
            histAbierto = null;
            mapaPreview = null;
            render();
            return;
        }

        const secBtn = e.target.closest('[data-perfil-seccion]');
        if (secBtn) {
            const sec = secBtn.getAttribute('data-perfil-seccion');
            tabActiva = TABS.some(t => t.id === sec) ? sec : 'avatares';
            mostrarNuevasCapas();
            mapaPreview = null;
            render();
            return;
        }

        const mapCard = e.target.closest('[data-perfil-mapa]');
        if (mapCard) {
            const id = mapCard.getAttribute('data-perfil-mapa');
            if (!mapaDesbloqueado(id)) {
                // Las arenas bloqueadas también se pueden previsualizar
                // a la derecha (con candado), sin poder aplicarlas.
                mapaPreview = id;
                const m = mapaPorId(id);
                const l = (m && m.logro) ? logroPorId(m.logro) : null;
                mostrarAviso(l ? `🔒 Vista previa · se desbloquea con «${l.nombre}»` : '🔒 Vista previa de arena bloqueada');
                render();
                return;
            }
            mapaPreview = null;
            draft.mapa = id;
            render();
            return;
        }

        const sexoCard = e.target.closest('[data-perfil-sexo]');
        if (sexoCard) {
            const s = sexoCard.getAttribute('data-perfil-sexo');
            draft.sexo = (s === 'mujer') ? 'mujer' : 'hombre';
            render();
            return;
        }

        const avCard = e.target.closest('[data-perfil-avatar]');
        if (avCard) {
            const id = avCard.getAttribute('data-perfil-avatar');
            if (avatarValido(id)) {
                draft.avatar = id;
                if(tabActiva==='avatares'&&editor){draft.aspecto=editor.normalizar(draft.aspecto);if(draft.aspecto[id]&&!draft.aspecto[id].style)draft.aspecto[id].style=1;draft.aspecto.versionCapas=1;}
                referenciaAspecto = null; vistaAspecto = 'cuerpo';
                const elegido = avatares().find(a => a.id === id);
                if (elegido && elegido.sexo) draft.sexo = elegido.sexo;
                animacionAvatar = 'reposo';
                render();
            }
            return;
        }

        const colorCard = e.target.closest('[data-perfil-color]');
        if (colorCard) {
            const v = colorCard.getAttribute('data-perfil-color');
            if (colorValido(v)) {
                draft.colorBorde = v;
                render();
            }
            return;
        }

        const titleCard = e.target.closest('[data-perfil-titulo]');
        if (titleCard) {
            draft.titulo = titleCard.getAttribute('data-perfil-titulo');
            render();
            return;
        }

        const emoteCard = e.target.closest('[data-perfil-emote]');
        if (emoteCard) {
            draft.emote = emoteCard.getAttribute('data-perfil-emote');
            render();
            return;
        }

        const efectoCard = e.target.closest('[data-perfil-efecto]');
        if (efectoCard) {
            draft.efecto = efectoCard.getAttribute('data-perfil-efecto');
            render();
            return;
        }

        const badgeBtn = e.target.closest('[data-perfil-badge-toggle]');
        if (badgeBtn) {
            toggleBadge(badgeBtn.getAttribute('data-perfil-badge-toggle'));
            return;
        }

        const badgeCard = e.target.closest('[data-perfil-badge]');
        if (badgeCard) {
            const id = badgeCard.getAttribute('data-perfil-badge');
            if (!desbloqueado(id)) {
                mostrarAviso('🔒 Insignia bloqueada');
                return;
            }
            badgeDetalle = id;
            toggleBadge(id);
            return;
        }
    }

    function toggleBadge(id) {
        if (!id || !desbloqueado(id)) return;
        const idx = draft.insignias.indexOf(id);
        if (idx >= 0) {
            draft.insignias.splice(idx, 1);
        } else {
            if (draft.insignias.length >= MAX_INSIGNIAS) {
                mostrarAviso(`Máximo ${MAX_INSIGNIAS} insignias. Quita una para añadir otra.`);
                return;
            }
            draft.insignias.push(id);
        }
        badgeDetalle = id;
        render();
    }

    function onInput(e) {
        const t = e.target;
        if (!t || !t.id) return;
        if (t.id === 'perfilNombre') {
            draft.nombre = t.value.slice(0, LIMITES.nombre);
            actualizarContador('perfilContadorNombre', draft.nombre, LIMITES.nombre);
            refrescarPreview();
        } else if (t.id === 'perfilFrase') {
            draft.frase = t.value.slice(0, LIMITES.frase);
            actualizarContador('perfilContadorFrase', draft.frase, LIMITES.frase);
            refrescarPreview();
        } else if (t.id === 'perfilVictoria') {
            draft.victoria = t.value.slice(0, LIMITES.victoria);
            actualizarContador('perfilContadorVictoria', draft.victoria, LIMITES.victoria);
            actualizarBotonAplicar();
        } else if (t.id === 'perfilDerrota') {
            draft.derrota = t.value.slice(0, LIMITES.derrota);
            actualizarContador('perfilContadorDerrota', draft.derrota, LIMITES.derrota);
            actualizarBotonAplicar();
        }
    }

    function onChange(e) {
        if (e.target && e.target.id === 'perfilTrainerAnimacion') {
            const av = avatares().find(a => a.id === avatarActual());
            if (av && ['aventurero','aventurera'].includes(av.id)) return;
            const valor = e.target.value;
            animacionAvatar = ['reposo','pixel','izquierda','derecha','posterior'].includes(valor) || (av && (av.animaciones || []).includes(valor)) ? valor : 'reposo';
            refrescarPreview();
            return;
        }
        if (e.target && e.target.id === 'perfilTituloSelect') {
            draft.titulo = e.target.value;
            refrescarPreview();
            actualizarBotonAplicar();
        }
    }

    function actualizarContador(id, valor, max) {
        const el = $(id);
        if (el) el.textContent = `${String(valor || '').length}/${max}`;
    }

    const CLAVES_PERFIL = ['nombre', 'avatar', 'sexo', 'titulo', 'frase', 'victoria', 'derrota', 'insignias', 'emote', 'efecto', 'mapa', 'colorBorde', 'aspecto'];

    function pickCampos(d) {
        const o = {};
        CLAVES_PERFIL.forEach(function (k) { o[k] = d ? d[k] : null; });
        return o;
    }

    // ¿Hay cambios sin guardar respecto al perfil guardado?
    function cambiosPendientes() {
        if (!draft) return false;
        // Si aún no hay perfil guardado, permitir crearlo con APLICAR
        let hayPerfil = true;
        try { hayPerfil = !!localStorage.getItem('pktft_perfil_v1'); } catch (e) { hayPerfil = true; }
        if (!hayPerfil) return true;
        return JSON.stringify(pickCampos(draft)) !== snapshotGuardado;
    }

    // APLICAR en amarillo solo si hay algo que aplicar; si no, gris.
    function actualizarBotonAplicar() {
        const b = document.querySelector('.perfil-aplicar-card');
        if (!b) return;
        const hay = cambiosPendientes();
        b.classList.toggle('sin-cambios', !hay);
        b.disabled = !hay;
    }

    function refrescarPreview() {
        const p = $('perfilPreview');
        if (p) p.innerHTML = renderPreview();
        refrescarAspectoSprite();
        actualizarBotonAplicar();
        const chip = $('perfilChip');
        if (chip) chip.innerHTML = renderChip();
    }

    // ============================================================
    // RENDER
    // ============================================================
    function render() {
        if (!overlay || !draft) return;

        const chip = $('perfilChip');
        if (chip) chip.innerHTML = renderChip();

        const grupo = grupoActual(), editor = window.AspectoAvatar;
        const tabs = $('perfilTabs');
        if (tabs) tabs.innerHTML = GRUPOS.map(g => `<button type="button" class="perfil-grupo ${grupo===g?'activa':''}" data-perfil-tab="${g.id}" aria-pressed="${grupo===g}">${g.nombre}</button>`).join('');

        const side = $('perfilSide');
        if (side) {
            if (tabActiva==='avatares' && editor) {
                side.innerHTML = '<div class="perfil-side-title">Personalización</div>' + editor.cats.map(([id,n,ico]) =>
                  `<button type="button" class="perfil-side-btn ${categoriaAspecto===id?'activa':''}" data-aspecto-cat="${id}" aria-pressed="${categoriaAspecto===id}" ${editor.categoriaDisponible(id)?'':'disabled title="Próximamente"'}><span class="avatar-category-icon" aria-hidden="true">${esc(ico||'')}</span><span>${esc(nombreCategoriaAvatar(id,n))}</span></button>`).join('');
            } else {
                side.innerHTML = '<div class="perfil-side-title">'+grupo.nombre+'</div>' + TABS.filter(t=>grupo.tabs.includes(t.id)).map(t => `
                    <button type="button" class="perfil-side-btn ${tabActiva === t.id ? 'activa' : ''}" data-perfil-tab="${t.id}">
                        <span class="perfil-side-icon">${t.icono}</span><span>${t.nombre}</span>
                    </button>`).join('');
            }
        }

        const main = $('perfilMain');
        if (main) {
            const scroll = tabActiva==='avatares' ? (main.querySelector('.avatar-catalog')?.scrollTop||0) : 0;
            main.innerHTML = renderMain();
            if (tabActiva === 'historial') {
                rdConectarHistorial(main);
            }
            if(tabActiva==='avatares'){const catalogo=main.querySelector('.avatar-catalog');if(catalogo)catalogo.scrollTop=scroll;}
        }

        const prev = $('perfilPreview');
        const prevHtml = renderPreview();
        if (prev) prev.innerHTML = prevHtml;
        refrescarAspectoSprite();

        refrescarMiniaturas();

        // APLICAR va fuera de la ficha, justo debajo del panel derecho
        const wrap = $('perfilAplicarWrap');
        if (wrap) {
            wrap.innerHTML = `
                ${tabActiva === 'avatares' ? '<button type="button" class="perfil-btn perfil-cancelar-avatar" data-perfil-cancelar-avatar>Cancelar</button>' : ''}
                <button type="button" class="perfil-btn guardar perfil-aplicar-card" data-perfil-guardar>${tabActiva==='avatares'?'Guardar aspecto':'Aplicar'}</button>
                <span class="perfil-aviso perfil-aviso-card" id="perfilAviso"></span>`;
        }

        const body = $('perfilBody');
        if (body) {
            body.classList.remove('sin-side');
            body.classList.remove('sin-preview');
            body.classList.toggle('perfil-avatar-view', tabActiva === 'avatares');
            body.classList.toggle('rd-hist-view', tabActiva === 'historial');
            overlay.classList.toggle('rd-hist-overlay', tabActiva === 'historial');
            const titulo = document.querySelector('#vistaPerfil .perfil-vista-titulo h1');
            if (titulo) titulo.textContent = grupo.nombre;
        }

        // Contadores de los campos de Detalles
        actualizarContador('perfilContadorNombre', draft.nombre, LIMITES.nombre);
        actualizarContador('perfilContadorFrase', draft.frase, LIMITES.frase);
        actualizarContador('perfilContadorVictoria', draft.victoria, LIMITES.victoria);
        actualizarContador('perfilContadorDerrota', draft.derrota, LIMITES.derrota);

        actualizarBotonAplicar();
    }

    function renderChip() {
        const info = nivelInfo();
        return `
            <img src="${spriteAvatar(avatarActual())}" alt="" onerror="this.style.display='none'">
            <div>
                <div class="perfil-chip-name">${esc(nombreActual())}</div>
                <div class="perfil-chip-level">Nv. ${info.nivel || 1}</div>
            </div>
        `;
    }

    function renderMain() {
        switch (tabActiva) {
            case 'avatares': return renderAvatares();
            case 'arenas': return renderArenas();
            case 'emotes': return renderEmotes();
            case 'marcos': return renderMarcos();
            case 'efectos': return renderEfectos();
            case 'titulo': return renderTitulos();
            case 'insignias': return renderInsignias();
            case 'detalles': return renderDetalles();
            case 'historial': return renderHistorial();
            case 'perfil':
            default: return renderPerfilMain();
        }
    }

    function renderPerfilMain() {
        // 🧑‍🎓 Perfil = mezcla de Avatares + Detalles. La ficha grande sigue
        // siempre a la derecha.
        return `<div class="perfil-perfil-main">
            ${cabecera('Perfil', 'Personaliza tus datos de entrenador.')}
            <div class="perfil-field perfil-nombre-top">
                <label for="perfilNombre">Nombre de entrenador</label>
                <input id="perfilNombre" type="text" maxlength="${LIMITES.nombre}" value="${esc(draft.nombre)}" autocomplete="off" spellcheck="false">
                <span class="perfil-counter" id="perfilContadorNombre">${String(draft.nombre).length}/${LIMITES.nombre}</span>
            </div>
            <button type="button" class="perfil-cambiar-entrenador" data-perfil-tab="avatares"><img src="${esc(spriteAvatar(avatarActual()))}" alt=""><span>Cambiar entrenador</span><span aria-hidden="true">→</span></button>
            <div class="perfil-perfil-sep"></div>
            ${renderDetalles()}
        </div>`;
    }

    function cabecera(titulo, sub) {
        return `<div class="perfil-main-head"><h2>${titulo}</h2><p>${sub}</p></div>`;
    }

    // ---------------- Arenas ----------------
    function renderArenas() {
        const lista = mapas();
        const cards = lista.map(m => {
            const ok = mapaDesbloqueado(m.id);
            const sel = draft.mapa === m.id;
            const lock = !ok;
            let req = '';
            if (lock && m.logro) {
                const l = logroPorId(m.logro);
                if (l) req = ` · 🔒 ${l.nombre}`;
            }
            return `
                <div class="perfil-map-card ${sel ? 'seleccionada' : ''} ${lock ? 'bloqueada' : ''}" data-perfil-mapa="${m.id}" title="${esc(m.nombre + req)}">
                    <div class="perfil-map-thumb"><img src="${esc(window.rutaTerrenoVersionada(m.archivo))}" alt="" loading="lazy" decoding="async" draggable="false"></div>
                    ${lock ? '<div class="perfil-map-lock">🔒</div>' : ''}
                    ${sel ? '<div class="perfil-map-check">✓</div>' : ''}
                    <div class="perfil-map-name"><span>${m.icono || '🗺️'}</span><span>${esc(m.nombre)}</span></div>
                </div>
            `;
        }).join('');
        return cabecera('Arenas', 'Elige el escenario donde jugarás tus partidas.') + `<div class="perfil-map-grid">${cards}</div>`;
    }

    // ---------------- Avatares ----------------
    // Avatar organización V5 — catálogo y paleta fija.
    const avatarRopaTabs = ['Parte superior','Parte inferior','Calzado'];
    const avatarAccesorioTabs = ['Cabeza','Cara','Orejas','Guantes','Brazaletes','Relojes','Collares','Mochilas'];
    function nombreCategoriaAvatar(k,n) {
        return k==='base' && draft.avatar==='aventurera' ? 'Entrenadora' : n;
    }
    // PANTALONES_UI_V1
    function avatarOpcionActiva(){return categoriaAspecto==='clothes'&&subcategoriaAvatar===1?'pants':categoriaAspecto;}
    function avatarCategoriaPendiente() {
        return ['brows','ears','mouth','facialHair','accessories'].includes(categoriaAspecto) || (categoriaAspecto==='clothes' && subcategoriaAvatar===2);
    }
    function renderAvatares() {
        const editor=window.AspectoAvatar;
        if(!editor)return renderEntrenadoresBase();
        const id=draft.avatar, k=categoriaAspecto, optionKey=avatarOpcionActiva(), look=editor.normalizar(draft.aspecto)[id]||{style:0};
        const titulo=nombreCategoriaAvatar(k,editor.cats.find(c=>c[0]===k)?.[1]||'Personalización');
        const base=k==='base', pending=avatarCategoriaPendiente();
        const head='<div class="perfil-trainer-head"><h2>'+esc(titulo)+'</h2><button class="aspecto-reset" type="button" data-aspecto-restablecer '+(base||pending?'disabled':'')+'>Restablecer</button></div>';
        const tabs=k==='clothes'?avatarRopaTabs:k==='accessories'?avatarAccesorioTabs:null;
        const subtabs=tabs?'<div class="avatar-subtabs '+(k==='accessories'?'avatar-accessory-tabs':'')+'" role="group">'+tabs.map((n,i)=>'<button type="button" data-avatar-subtab="'+i+'" aria-pressed="'+(subcategoriaAvatar===i)+'">'+esc(n)+'</button>').join('')+'</div>':'';
        let cards='',palette='';
        if(base){
            cards=['aventurero','aventurera'].filter(avatarValido).map((modelo)=>'<button type="button" class="aspecto-card avatar-model-card '+(id===modelo?'seleccionada':'')+'" data-perfil-avatar="'+modelo+'" aria-pressed="'+(id===modelo)+'"><span class="aspecto-thumb aspecto-capa-thumb"><img data-aspecto-base-mini="'+modelo+'" alt="" draggable="false"></span><span class="aspecto-label">'+(modelo==='aventurera'?'Chica':'Chico')+'</span></button>').join('');
        }else if(pending){
            cards='<p class="avatar-pending">Próximamente</p>';
        }else{
            const lista=editor.opciones(id,optionKey),sel=look[optionKey]||0;
            const indices=k==='style'?[6,1,2,3,4,5]:lista.map((_,i)=>i);
            cards=indices.filter(i=>editor.disponible(id,optionKey,i)).map(i=>'<button type="button" class="aspecto-card '+(sel===i?'seleccionada':'')+'" aria-pressed="'+(sel===i)+'" data-aspecto-opcion="'+i+'"><span class="aspecto-thumb aspecto-capa-thumb"><img data-aspecto-mini="'+i+'" alt="" draggable="false"></span>'+(sel===i?'<span class="perfil-trainer-check">✓</span>':'')+'<span class="aspecto-label">'+esc(lista[i])+'</span></button>').join('');
            const colorKey=k==='style'?'hair':k==='clothes'?(optionKey==='pants'?'pantsColor':'clothColor'):null;
            if(colorKey){
                const swatches=(key,title,selected)=>'<div class="avatar-palette"><h3>'+esc(title)+'</h3><div class="avatar-swatches">'+editor.opciones(id,key).map((n,i)=>'<button type="button" class="avatar-swatch" data-avatar-color="'+i+'" data-avatar-color-key="'+key+'" aria-pressed="'+(selected===i)+'" aria-label="'+esc(title+': '+n)+'" title="'+esc(n)+'" style="--swatch:'+esc(editor.palette[key][i])+'"></button>').join('')+'</div></div>';
                palette=swatches(colorKey,'Color',look[colorKey]||0);
                // ROPA_AVENTURA_UI_V1
                if(optionKey==='clothes'&&editor.secundarioDisponible?.(look.clothes))palette+=swatches('secondaryColor','Color secundario',editor.colorSecundario(look));
                if(optionKey==='clothes'&&editor.interiorDisponible?.(look.clothes))palette+=swatches('innerColor','Color interior',editor.colorInterior(look));

            }
        }
        return '<div class="avatar-editor-layout">'+head+subtabs+'<div class="avatar-catalog" tabindex="0"><div class="aspecto-grid '+(base?'avatar-model-grid':'')+'">'+cards+'</div></div>'+palette+'</div>';
    }

    function refrescarMiniaturas(){
        const editor=window.AspectoAvatar;
        if(!editor||tabActiva!=='avatares')return;
        const id=draft.avatar,main=$('perfilMain');
        if(!main)return;
        for(const img of main.querySelectorAll('[data-aspecto-mini]')){
            const look=editor.normalizar(draft.aspecto)[id],k=avatarOpcionActiva(),i=Number(img.dataset.aspectoMini);
            const next={...look,style:look.style||1,[k]:i};
            editor.thumbnail(id,next,k).then(url=>{if(img.isConnected)img.src=url}).catch(()=>{});
        }
        for(const img of main.querySelectorAll('[data-aspecto-base-mini]')){
            const modelo=img.dataset.aspectoBaseMini,look=editor.normalizar(draft.aspecto)[modelo];
            editor.renderImage(modelo,{...look,style:look.style||1},'frontal',false).then(url=>{if(img.isConnected)img.src=url}).catch(()=>{});
        }
    }

    function renderEntrenadoresBase() {
        const lista = avatares().filter(a => filtroAvatares === 'todos' || a.sexo === filtroAvatares);
        const cards = lista.map(a => {
            const sel = draft.avatar === a.id;
            const url = a.nuevo ? 'assets/avatars/personajes/' + a.id + 'full.webp?v=1'
                : 'assets/avatars/personajes/' + a.id + 'full.webp';
            return `<button type="button" class="perfil-trainer-card ${sel ? 'seleccionada' : ''}" data-perfil-avatar="${esc(a.id)}" aria-pressed="${sel}" title="${esc(a.nombre)}">
                <img src="${esc(url)}" ${window.AspectoAvatar && ['aventurero','aventurera'].includes(a.id)?'data-aspecto-base-mini="'+esc(a.id)+'"':''} alt="" loading="lazy" decoding="async" draggable="false">
                ${sel ? '<span class="perfil-trainer-check" aria-hidden="true">✓</span>' : ''}
                <span class="perfil-trainer-name">${esc(a.nombre)}</span>
            </button>`;
        }).join('');
        const filtros = [['todos','Todos'], ['hombre','Hombre'], ['mujer','Mujer']].map(([id,n]) =>
            `<button type="button" data-perfil-filtro-avatar="${id}" aria-pressed="${filtroAvatares === id}" class="${filtroAvatares === id ? 'activo' : ''}">${n}</button>`).join('');
        return `<div class="perfil-trainer-head"><h2>Entrenadores</h2><div class="perfil-trainer-filtros" role="group" aria-label="Filtrar entrenadores">${filtros}</div></div>
            <div class="perfil-trainer-grid ${avatares().length <= 2 ? 'perfil-trainer-grid-base' : ''}">${cards || '<p>No hay entrenadores disponibles.</p>'}</div>`;
    }

    function renderTrainerPreview() {
        const av = avatares().find(a => a.id === avatarActual());
        if (!av) return '';
        if (!['aventurero','aventurera'].includes(av.id)) return renderTrainerPreviewAnterior();
        const vistas = [['reposo','frontal','Vista frontal'],['izquierda','izquierda','Perfil izquierdo'],['posterior','posterior','Vista posterior'],['derecha','derecha','Perfil derecho']];
        const vista = vistas.find(v => v[0] === animacionAvatar) || vistas[0];
        const url = 'assets/avatars/defaults-nuevos/' + av.id + '-' + vista[1] + '.webp';
        const editor = window.AspectoAvatar;
        const rostro = false;
        const enUso = (snapshotGuardado ? JSON.parse(snapshotGuardado).avatar : datos.avatar) === av.id;
        return `<div class="perfil-trainer-preview perfil-trainer-rotacion">

            <div class="perfil-trainer-stage perfil-trainer-ilustracion ${rostro?'aspecto-rostro':''} ${referenciaAspecto?'aspecto-referencia':''}">
                ${!rostro&&!referenciaAspecto?'<span class="perfil-trainer-platform" aria-hidden="true"></span>':''}
                <img id="perfilTrainerSprite" src="${esc(url)}" alt="${esc(av.nombre)} · ${vista[2]}" draggable="false" ${editor?'style="visibility:hidden"':''}>
            </div>
            ${referenciaAspecto?'<button type="button" class="aspecto-reset" data-aspecto-volver>Volver a mi avatar</button><small class="aspecto-nota">Referencia · no equipada</small>':''}

            <div class="perfil-trainer-giro" role="group" aria-label="Girar entrenador" ${referenciaAspecto?.k==='expression'?'hidden':''}>
                <button type="button" data-perfil-girar-avatar="-1" aria-label="Girar a la izquierda">‹</button>
                <span class="aspecto-dots" aria-live="polite" aria-label="${vista[2]}" title="${vista[2]}">${vistas.map(v=>'<i class="'+(v===vista?'activa':'')+'"></i>').join('')}</span>
                <button type="button" data-perfil-girar-avatar="1" aria-label="Girar a la derecha">›</button>
            </div>
        </div>`;
    }

    function refrescarAspectoSprite() {
        const img = $('perfilTrainerSprite'), editor = window.AspectoAvatar;
        if (!img || !editor || !draft || tabActiva !== 'avatares') return;
        const id = draft.avatar, dir = animacionAvatar === 'reposo' ? 'frontal' : animacionAvatar;
        const look = editor.normalizar(draft.aspecto)[id];
        const ref = referenciaAspecto;
        const promise = ref ? editor.referencia(id,ref.k,ref.i,dir) : editor.renderImage(id,look,dir,false);
        promise.then(url=>{if(img.isConnected){if(url)img.src=url;img.style.visibility='visible'}}).catch(()=>{if(img.isConnected)img.style.visibility='visible'});
    }
    function renderTrainerPreviewAnterior() {
        const av = avatares().find(a => a.id === avatarActual());
        if (!av) return '';
        const animaciones = av.animaciones || [];
        const esBase = ['aventurero','aventurera'].includes(av.id);
        const vistas = esBase ? [['reposo','Vista frontal'],['izquierda','Perfil izquierdo'],['derecha','Perfil derecho'],['posterior','Vista posterior'],['pixel','Sprite de partida']] : [['reposo','Reposo']];
        const esVista = vistas.some(([id]) => id === animacionAvatar);
        if (!esVista && !animaciones.includes(animacionAvatar)) animacionAvatar = 'reposo';
        const ilustracion = esBase && ['reposo','izquierda','derecha','posterior'].includes(animacionAvatar);
        const url = ilustracion ? 'assets/avatars/defaults-nuevos/' + av.id + '-' + (animacionAvatar === 'reposo' ? 'frontal' : animacionAvatar) + '.webp'
            : (typeof window.rutaSpriteEntrenador === 'function' && window.rutaSpriteEntrenador(av.id, animacionAvatar === 'pixel' ? 'reposo' : animacionAvatar)) || 'assets/avatars/personajes/' + av.id + 'full.webp';
        const opciones = [...vistas, ['victoria','Victoria'], ['derrota','Derrota']].map(([id,n]) => {
            const noDisponible = ['victoria','derrota'].includes(id) && !animaciones.includes(id);
            return `<option value="${id}" ${animacionAvatar === id ? 'selected' : ''} ${noDisponible ? 'disabled' : ''}>${n}${noDisponible ? ' (no disponible)' : ''}</option>`;
        }).join('');
        const enUso = (snapshotGuardado ? JSON.parse(snapshotGuardado).avatar : datos.avatar) === av.id;
        return `<div class="perfil-trainer-preview">
            <div class="perfil-trainer-stage ${ilustracion ? 'perfil-trainer-ilustracion' : ''}">
                <span class="perfil-trainer-platform" aria-hidden="true"></span>
                <img id="perfilTrainerSprite" src="${esc(url)}" alt="${esc(av.nombre)}" draggable="false">
            </div>
            <span class="perfil-trainer-status ${enUso ? 'en-uso' : ''}">${enUso ? 'En uso' : 'Seleccionado'}</span>
            <h3>${esc(av.nombre)}</h3>
            <div class="perfil-trainer-animation">
                <button type="button" data-perfil-repetir-avatar aria-label="Repetir animación" title="Repetir animación" ${ilustracion || (["reposo","pixel"].includes(animacionAvatar) && av.reposoAnimado === false) ? "disabled" : ""}>▶</button>
                <label for="perfilTrainerAnimacion" class="perfil-trainer-anim-label">Vista</label>
                <select id="perfilTrainerAnimacion">${opciones}</select>
            </div>
        </div>`;
    }

    // ---------------- Marcos ----------------
    function renderMarcos() {
        const cards = colores().map(c => `
            <div class="perfil-color-card ${draft.colorBorde === c.valor ? 'seleccionada' : ''}" data-perfil-color="${c.valor}" title="${esc(c.nombre)}">
                <div class="perfil-color-dot" style="background:${c.valor}"></div>
                <span>${esc(c.nombre)}</span>
            </div>
        `).join('');
        return cabecera('Marcos', 'Color del marco de tu tarjeta de perfil.') + `<div class="perfil-color-grid">${cards}</div>`;
    }

    // ---------------- Emotes ----------------
    function renderEmotes() {
        const cards = EMOTES.map(e => `
            <div class="perfil-emote-card ${draft.emote === e ? 'seleccionada' : ''}" data-perfil-emote="${e}">${e}</div>
        `).join('');
        return cabecera('Emotes', 'Emote que aparecerá en tu tarjeta de perfil.') + `<div class="perfil-emote-grid">${cards}</div>`;
    }

    // ---------------- Efectos ----------------
    function renderEfectos() {
        const cards = EFECTOS.map(e => `
            <div class="perfil-efecto-card ${draft.efecto === e.id ? 'seleccionada' : ''}" data-perfil-efecto="${e.id}">
                <span style="font-size:1.35rem;">${e.icono}</span>
                <span>${e.nombre}</span>
            </div>
        `).join('');
        return cabecera('Efectos', 'Aura alrededor de tu avatar en la tarjeta.') + `<div class="perfil-efecto-grid">${cards}</div>`;
    }

    // ---------------- Títulos ----------------
    function renderTitulos() {
        const opciones = opcionesTitulo();
        const cards = opciones.map(t => `
            <button type="button" class="perfil-title-option ${draft.titulo === t ? 'seleccionada' : ''}" data-perfil-titulo="${esc(t)}">
                <span>${t === 'Entrenador' ? '🎓' : '👑'}</span><span>${esc(t)}</span>
            </button>
        `).join('');
        return cabecera('Título', 'Se muestra debajo de tu nombre en el perfil.') + `<div class="perfil-title-grid">${cards}</div>`;
    }

    // ---------------- Historial de partidas ----------------
    // Historial: selección y pestañas independientes del editor de perfil.
    let rdHistIdx = 0, rdHistTab = 'resumen', rdHistModo = 'todos';
    let rdHistRonda = '', rdHistOrden = 'damageDealt', rdHistDesc = true;
    const RD_HIST_CAMPOS = [
        ['damageDealt','Daño infligido','damage'],
        ['damageTaken','Daño recibido','received'],
        ['healingDone','Curación','heal'],
        ['damageBlocked','Escudos','shield']
    ];
    const rdNumero = v => Math.round(v || 0).toLocaleString('es-ES');
    function rdConectarHistorial(main) {
        const select = main.querySelector('#rdHistModo');
        if (select) select.addEventListener('change',()=>{ rdHistModo=select.value; rdHistTab='resumen'; rdHistRonda=''; rdRefrescarHistorial(); });
        const ronda = main.querySelector('#rdHistRonda');
        if (ronda) ronda.addEventListener('change',()=>{ rdHistRonda=ronda.value; rdRefrescarHistorial(); });
    }

    function rdRenderRendimiento(e) {
        const todos = window.HistorialPartidas?.rendimiento(e);
        if (!todos) return '';
        if (rdHistRonda && !todos.rondas.includes(Number(rdHistRonda))) rdHistRonda = '';
        const r = window.HistorialPartidas.rendimiento(e, rdHistRonda) || todos;
        const max = Object.fromEntries(RD_HIST_CAMPOS.map(([c])=>[c,Math.max(1,...r.equipo.map(u=>u[c]))]));
        const equipo = r.equipo.slice().sort((a,b)=>(rdHistDesc?b[rdHistOrden]-a[rdHistOrden]:a[rdHistOrden]-b[rdHistOrden]) || a.nombre.localeCompare(b.nombre));
        const totales = RD_HIST_CAMPOS.map(([c,n,cl])=>`<div class="rd-perf-total rd-perf-${cl}"><small>${n}</small><b>${rdNumero(r.totales[c])}</b></div>`).join('');
        const columnas = RD_HIST_CAMPOS.map(([c,n,cl])=>`<th scope="col" aria-sort="${rdHistOrden===c?(rdHistDesc?'descending':'ascending'):'none'}" class="rd-perf-${cl}"><button type="button" data-rd-hist-orden="${c}" title="Ordenar por ${n.toLowerCase()}">${n}<span aria-hidden="true">${rdHistOrden===c?(rdHistDesc?'↓':'↑'):'↕'}</span></button></th>`).join('');
        const filas = equipo.map(u=>{
            const url = typeof getSpriteUrlWebp==='function'?getSpriteUrlWebp(u.spriteId,u.nombre,u.esShiny):typeof getSpriteUrl==='function'?getSpriteUrl(u.spriteId,u.nombre,u.esShiny):'';
            const fallback = typeof getSpriteUrl==='function'?getSpriteUrl(u.spriteId,u.nombre,u.esShiny):'';
            return `<tr><th scope="row"><div class="rd-perf-unit">${url?`<img src="${esc(url)}" data-fb="${esc(fallback)}" onerror="this.onerror=null;if(this.dataset.fb)this.src=this.dataset.fb;else this.hidden=true" alt="">`:''}<div><b>${esc(u.nombre)}${u.esShiny?' ✨':''}</b><small class="rd-perf-stars rd-perf-stars-${u.nivel}">${'★'.repeat(u.nivel)}</small></div></div></th>${RD_HIST_CAMPOS.map(([c,n,cl])=>`<td class="rd-perf-${cl}"><div class="rd-perf-value">${rdNumero(u[c])}</div><div class="rd-perf-track"><i style="width:${Math.min(100,u[c]/max[c]*100)}%"></i></div></td>`).join('')}</tr>`;
        }).join('');
        return `<div class="rd-perf-head"><h3>Rendimiento del equipo</h3><select id="rdHistRonda" aria-label="Ronda de combate"><option value="">Toda la partida</option>${todos.rondas.map(n=>`<option value="${n}" ${String(n)===rdHistRonda?'selected':''}>Ronda ${n}</option>`).join('')}</select></div>
        <div class="rd-perf-totals">${totales}</div>
        <div class="rd-perf-scroll"><table class="rd-perf-table"><thead><tr><th scope="col">Pokémon</th>${columnas}</tr></thead><tbody>${filas||'<tr><td colspan="5">Sin unidades registradas.</td></tr>'}</tbody></table></div>
        <p class="rd-perf-note">${todos.rondas.length} rondas registradas · Escudos: daño absorbido. Las unidades repetidas de una misma especie y variante se suman; estrellas: máximo registrado.</p>`;
    }
    function rdHistEquipo(equipo) {
        return (equipo || []).map(u => {
            const shiny = u.esShiny === true;
            const url = typeof getSpriteUrlWebp === 'function' ? getSpriteUrlWebp(u.spriteId,u.nombre,shiny) :
                (typeof getSpriteUrl === 'function' ? getSpriteUrl(u.spriteId,u.nombre,shiny) : '');
            const fallback = typeof getSpriteUrl === 'function' ? getSpriteUrl(u.spriteId,u.nombre,shiny) : '';
            return `<div class="rd-hist-unit" title="${esc(u.nombre || '')}">
                <span>${'★'.repeat(Math.max(1,Math.min(3,Number(u.nivel)||1)))}</span>
                ${url ? `<img src="${esc(url)}" data-fb="${esc(fallback)}" onerror="this.onerror=null;if(this.dataset.fb)this.src=this.dataset.fb;else this.hidden=true" alt="">` : ''}
                <b>${esc(u.nombre || '—')}</b>
                ${Array.isArray(u.objetos)&&u.objetos.length&&typeof getIconoObjeto==='function'?`<div class="rd-hist-items">${u.objetos.slice(0,3).map(o=>`<img alt="${esc(o)}" title="${esc(o)}" src="${esc(getIconoObjeto(o))}" onerror="this.hidden=true">`).join('')}</div>`:''}</div>`;
        }).join('') || '<p class="rd-muted">Equipo no registrado.</p>';
    }
    function renderHistorial() {
        const lista = window.HistorialPartidas?.listar() || [];
        const st = window.HistorialPartidas?.stats() || {};
        const filtradas = lista.map((e,i)=>({e,i})).filter(({e})=>rdHistModo==='todos'||e.modo===rdHistModo);
        if (!filtradas.some(x=>x.i===rdHistIdx)) rdHistIdx=filtradas[0]?.i ?? -1;
        const e = lista[rdHistIdx];
        const stat = (nombre,valor)=>`<div class="rd-hist-stat"><small>${nombre}</small><b>${valor}</b></div>`;
        const modo = e => e.modo==='online'?'Online':e.modo==='1 jugador'?'Un jugador':esc(e.modo||'Partida');
        const participantes = e && Array.isArray(e.jugadores) ? e.jugadores.filter(Boolean) : [];
        const propio = participantes.find(j=>j.esJugador);
        const ordenVerificado = !!propio && participantes.indexOf(propio)+1===Number(e?.puesto);
        const equipo = propio && Array.isArray(propio.equipo) && (propio.equipo.length || e?.modo==='online') ? propio.equipo : e?.equipo || [];
        const sinergias = (e?.sinergias || []).filter(s=>Number(s.nivel)>=2);
        const chips = sinergias.map(s=>`<span class="rd-hist-chip">${esc(s.nombre)} <b>${esc(s.nivel)}</b></span>`).join('');
        let contenido = '';
        if (e && rdHistTab==='resumen') {
            contenido = `<h3>Equipo final</h3><div class="rd-hist-team">${rdHistEquipo(equipo)}</div>
                <h3>Sinergias activas</h3><div class="rd-hist-chips">${chips || '<p class="rd-muted">No registradas.</p>'}</div>`;
        } else if (e && rdHistTab==='estadisticas') {
            const metricas = [
                ['Ronda alcanzada', e.ronda || '—', null],
                ['Nivel de entrenador',e.nivel || '—', null],
                ['Pokémon en tablero',equipo.length,null],
                ['Sinergias activas',sinergias.length,null],
                ['Vida al finalizar',propio?.vida==null?'—':propio.vida, propio?.vida==null?null:Math.max(0,Math.min(100,propio.vida*2))]
            ];
            contenido = rdRenderRendimiento(e) || ('<div class="rd-metricas">'+metricas.map(([n,v,pct])=>`<div class="rd-metrica"><span>${n}</span><b>${v}</b>${pct===null?'':`<div class="rd-progress"><i style="width:${pct}%"></i></div>`}</div>`).join('')+
                '</div><p class="rd-muted">Esta partida no tiene estadísticas de combate registradas. Estarán disponibles en las próximas partidas.</p>');
        } else if (e) {
            // El snapshot se almacena en orden de clasificación (local y online).
            contenido = participantes.length ? '<div class="rd-ranking">'+participantes.map((j,i)=>`<div class="rd-rank-row ${j.esJugador?'rd-rank-yo':''}">
                <span class="rd-rank-pos">${j.esJugador?esc(e.puesto)+'º':ordenVerificado?(i+1)+'º':'—'}</span><div class="rd-rank-player"><b>${esc(j.nombre||'Entrenador')}</b>${j.esJugador?'<small>Tú</small>':''}</div>
                <div class="rd-rank-team">${rdHistEquipo(j.equipo)}</div><strong>${j.vida==null?'—':esc(j.vida)} <small>PV</small></strong></div>`).join('')+'</div>' :
                '<p class="rd-muted">Esta partida no contiene la clasificación completa.</p>';
            if(participantes.length && !ordenVerificado) contenido += '<p class="rd-muted">No se puede confirmar el orden completo de esta partida antigua.</p>';
            if(participantes.length) contenido += `<button class="perfil-btn rd-resultados" type="button" data-hist-detalle="${rdHistIdx}">Ver resultados completos</button>`;
        }
        const rendimiento = e && window.HistorialPartidas?.rendimiento(e);
        let detalle = e ? `<div class="rd-hist-match-head"><div class="rd-hist-place ${e.puesto===1?'rd-win':''}">${esc(e.puesto)}º</div>
            <div><h2>${e.puesto===1?'Victoria':e.puesto<=4?'Top 4':'Partida finalizada'}</h2><p>${modo(e)} · ${esc(e.fecha||'')} · Ronda ${esc(e.ronda||'—')} · Nivel ${esc(e.nivel||'—')}${rendimiento?.segundos!=null?' · '+Math.floor(rendimiento.segundos/60)+' min '+rendimiento.segundos%60+' s':''}</p></div><div class="rd-hist-match-metrics">${stat('Posición',esc(e.puesto)+' / '+esc(e.total||8))}${stat('Vida final',propio?.vida==null?'—':esc(propio.vida))}${stat('Rondas ganadas',rendimiento?rendimiento.ganadas:'—')}</div></div>
            <nav class="rd-hist-tabs">${[['resumen','Resumen'],['estadisticas','Estadísticas'],['clasificacion','Clasificación']].map(([id,t])=>`<button type="button" data-rd-hist-tab="${id}" class="${rdHistTab===id?'activo':''}">${t}</button>`).join('')}</nav>
            <div class="rd-hist-content">${contenido}</div>` : '<div class="rd-hist-empty">No hay partidas en esta selección.</div>';
        const modos = [...new Set(lista.map(e=>e.modo).filter(Boolean))];
        return `<section class="rd-historial"><header class="rd-hist-header"><div><h2>Historial de partidas</h2><p>Tus últimas partidas guardadas</p></div>
            <div class="rd-hist-stats">${stat('Partidas',st.total||0)}${stat('Victorias',st.victorias||0)}${stat('Top 4',(st.pctTop4||0)+'%')}${stat('Puesto medio',lista.length?(lista.reduce((a,x)=>a+Number(x.puesto||0),0)/lista.length).toFixed(1):'—')}</div></header>
            <div class="rd-hist-layout"><aside class="rd-hist-list"><div class="rd-list-top"><h3>Partidas recientes</h3><select id="rdHistModo" aria-label="Modo de partida"><option value="todos">Todos</option>${modos.map(m=>`<option value="${esc(m)}" ${rdHistModo===m?'selected':''}>${modo({modo:m})}</option>`).join('')}</select></div>
            ${filtradas.map(({e,i})=>`<button type="button" class="rd-hist-entry ${i===rdHistIdx?'activo':''}" data-rd-hist-idx="${i}"><strong class="${e.puesto===1?'rd-win':''}">${esc(e.puesto)}º</strong><span><b>${modo(e)}</b><small>${esc(e.fecha||'')} · Ronda ${esc(e.ronda||'—')}</small></span><div class="rd-hist-mini">${rdHistEquipo((e.equipo||[]).slice(0,4).map(u=>({...u,objetos:[]})))}</div><i>›</i></button>`).join('') || '<p class="rd-muted">Todavía no hay partidas guardadas.</p>'}
            </aside><article class="rd-hist-detail">${detalle}</article></div></section>`;
    }

    function rdRefrescarHistorial() {
        const main = $('perfilMain');
        if (main) {
            const pos = main.querySelector('.rd-hist-list')?.scrollTop || 0;
            main.innerHTML=renderHistorial();
            const list=main.querySelector('.rd-hist-list');
            if(list) list.scrollTop=pos;
            rdConectarHistorial(main);
        }
    }

    // ---------------- Insignias ----------------
    function renderInsignias() {
        const todos = logros();
        const seleccionadas = insigniasValidas();

        const cards = todos.map(l => {
            const ok = desbloqueado(l.id);
            const sel = seleccionadas.includes(l.id);
            return `
                <div class="perfil-badge-card ${ok ? '' : 'bloqueada'} ${sel ? 'seleccionada' : ''}" data-perfil-badge="${l.id}" title="${esc(l.nombre)}">
                    <div class="perfil-medal">${ok ? l.icono : '🔒'}</div>
                    <div class="perfil-badge-name">${esc(l.nombre)}</div>
                    ${sel ? '<div class="perfil-badge-check">✓</div>' : ''}
                </div>
            `;
        }).join('');

        const detalle = (badgeDetalle && logroPorId(badgeDetalle)) || logros().find(l => desbloqueado(l.id)) || logros()[0];
        let detalleHtml = '';
        if (detalle) {
            const ok = desbloqueado(detalle.id);
            const objetivo = Math.max(1, Number(detalle.objetivo) || 1);
            let valor = 0;
            try { valor = Logros.valor(detalle); } catch (e) { valor = 0; }
            const progreso = ok ? 'Conseguido' : (detalle.tipo === 'evento' ? 'Pendiente' : `${Math.min(valor, objetivo)} / ${objetivo}`);
            const seleccionada = seleccionadas.includes(detalle.id);
            detalleHtml = `
                <div class="perfil-badge-detail">
                    <div class="perfil-medal">${ok ? detalle.icono : '🔒'}</div>
                    <div class="perfil-badge-detail-info">
                        <div class="perfil-badge-detail-name">${esc(detalle.nombre)}</div>
                        <div class="perfil-badge-detail-desc">${esc(detalle.desc)}</div>
                        <div class="perfil-badge-detail-progress">${progreso} · +${detalle.xp || 0} XP</div>
                    </div>
                    ${ok ? `<button type="button" class="perfil-btn" data-perfil-badge-toggle="${detalle.id}">${seleccionada ? 'Quitar' : 'Seleccionar'}</button>` : ''}
                </div>
            `;
        }

        return cabecera('Insignias', `Muestra tus logros. Hasta ${MAX_INSIGNIAS} insignias en la tarjeta.`)
            + `<div class="perfil-badge-grid">${cards || '<div class="perfil-preview-empty">Aún no hay insignias.</div>'}</div>`
            + detalleHtml;
    }

    // ---------------- Detalles ----------------
    function renderDetalles() {
        return `<div class="perfil-form">
                <div class="perfil-field">
                    <label for="perfilFrase">Frase personal</label>
                    <input id="perfilFrase" type="text" maxlength="${LIMITES.frase}" value="${esc(draft.frase)}" autocomplete="off" spellcheck="false">
                    <span class="perfil-counter" id="perfilContadorFrase">${String(draft.frase).length}/${LIMITES.frase}</span>
                </div>
                <div class="perfil-field">
                    <label for="perfilVictoria">🏆 Frase de victoria</label>
                    <input id="perfilVictoria" type="text" maxlength="${LIMITES.victoria}" value="${esc(draft.victoria)}" autocomplete="off" spellcheck="false">
                    <span class="perfil-counter" id="perfilContadorVictoria">${String(draft.victoria).length}/${LIMITES.victoria}</span>
                </div>
                <div class="perfil-field">
                    <label for="perfilDerrota">❌ Frase de derrota</label>
                    <input id="perfilDerrota" type="text" maxlength="${LIMITES.derrota}" value="${esc(draft.derrota)}" autocomplete="off" spellcheck="false">
                    <span class="perfil-counter" id="perfilContadorDerrota">${String(draft.derrota).length}/${LIMITES.derrota}</span>
                </div>
            </div>`;
    }

    // ============================================================
    // VISTA PREVIA
    // ============================================================
    function renderPreview() {
        // La ficha del entrenador se muestra a la derecha en todas las
        // secciones… excepto en Arenas, donde se previsualiza el fondo
        // seleccionado. APLICAR va siempre debajo.
        const contenido = tabActiva === 'arenas' ? renderMapPreview() : (tabActiva === 'avatares' ? renderTrainerPreview() : renderProfileCard());
        return `<div class="perfil-preview-contenido">
            ${contenido}
        </div>`;
    }

    function renderProfileCard() {
        const info = nivelInfo();
        let st = { total: 0, victorias: 0, pctVictorias: 0 };
        try {
            if (window.HistorialPartidas && typeof window.HistorialPartidas.stats === 'function') {
                st = window.HistorialPartidas.stats() || st;
            }
        } catch (e) { }
        const insignias = insigniasValidas();
        const medallas = [];
        for (let i = 0; i < MAX_INSIGNIAS; i++) {
            const l = insignias[i] ? logroPorId(insignias[i]) : null;
            medallas.push(l
                ? `<div class="perfil-medal" title="${esc(l.nombre)}">${l.icono}</div>`
                : `<div class="perfil-medal" style="opacity:.22;" title="Insignia vacía">·</div>`);
        }

        const efecto = efectoActual();
        const claseEfecto = efecto !== 'ninguno' ? `efecto-${efecto}` : '';

        return `
            <div class="perfil-profile-card" style="--perfil-marco:${colorActual()}">
                <div class="perfil-preview-level">Lv. ${info.nivel || 1}</div>
                <div class="perfil-preview-emote">${emoteActual()}</div>
                <div class="perfil-portrait ${claseEfecto}">
                    <img src="${spriteAvatar(avatarActual())}" alt="${esc(nombreActual())}" onerror="this.onerror=null;this.src='${fallbackAvatar(avatarActual())}'">
                </div>
                <div class="perfil-preview-name">${esc(nombreActual())}</div>
                <div class="perfil-preview-xp" title="Experiencia"><span style="width:${Math.max(0, Math.min(100, Number(info.pct) || 0))}%"></span></div>
                <div class="perfil-preview-exp-text">${info.enNivel || 0} / ${info.necesario || 100} EXP</div>
                <div class="perfil-preview-title">👑 ${esc(tituloActual())}</div>
                <div class="perfil-preview-stats">
                    <div><b>${st.victorias || 0}</b><span>Victorias</span></div>
                    <div><b>${st.total || 0}</b><span>Partidas</span></div>
                    <div><b>${st.pctVictorias || 0}%</b><span>Ratio</span></div>
                </div>
                <div class="perfil-preview-badges">${medallas.join('')}</div>
                <div class="perfil-preview-phrase">${esc(fraseActual())}</div>
            </div>
        `;
    }

    function renderMapPreview() {
        const idSel = mapaPreview || draft.mapa;
        const m = mapaPorId(idSel) || mapaPorId('auto') || mapas()[0];
        if (!m) return `<div class="perfil-preview-empty">Sin arenas disponibles.</div>`;
        const l = m.logro ? logroPorId(m.logro) : null;
        const disponible = mapaDesbloqueado(m.id) && !mapaPreview;
        const bloqueo = disponible
            ? ''
            : `<span class="perfil-map-estado lock">🔒 Se desbloquea con «${esc(l ? l.nombre : 'un logro')}»</span>`;
        const candado = disponible ? '' : '<span class="perfil-map-preview-lock">🔒</span>';
        return `
            <div class="perfil-map-preview${disponible ? '' : ' bloqueada'}">
                <div class="perfil-map-preview-img">
                    <img src="${esc(window.rutaTerrenoVersionada(m.archivo))}" alt="${esc(m.nombre)}">
                    ${candado}
                </div>
                <h3>${m.icono || '🗺️'} ${esc(m.nombre)}</h3>
                <p class="perfil-map-desc">${esc(m.desc || 'Un escenario para tus partidas.')}</p>
                ${bloqueo}
            </div>
        `;
    }

    function renderBadgePreview() {
        const l = (badgeDetalle && logroPorId(badgeDetalle)) || logros().find(x => desbloqueado(x.id)) || logros()[0];
        if (!l) return `<div class="perfil-preview-empty">Aún no hay insignias.</div>`;
        const ok = desbloqueado(l.id);
        const objetivo = Math.max(1, Number(l.objetivo) || 1);
        let valor = 0;
        try { valor = Logros.valor(l); } catch (e) { valor = 0; }
        const progreso = ok ? 'Conseguido' : (l.tipo === 'evento' ? 'Pendiente' : `${Math.min(valor, objetivo)} / ${objetivo}`);
        const enTarjeta = insigniasValidas().includes(l.id);
        return `
            <div class="perfil-badge-preview">
                <div class="perfil-medal">${ok ? l.icono : '🔒'}</div>
                <h3>${esc(l.nombre)}</h3>
                <p>${esc(l.desc)}</p>
                <p style="margin-top:8px;color:#fbbf24;font-weight:800;">${progreso} · +${l.xp || 0} XP</p>
                <p style="margin-top:4px;">${enTarjeta ? '✓ En tu tarjeta' : (ok ? 'Pulsa la insignia para mostrarla' : 'Todavía bloqueada')}</p>
            </div>
        `;
    }

    // ============================================================
    // GUARDAR
    // ============================================================
    function guardarCambios() {
        if (!draft) return;

        draft.nombre = String(draft.nombre || '').trim().slice(0, LIMITES.nombre) || DEFECTOS.nombre;
        draft.frase = String(draft.frase || '').trim().slice(0, LIMITES.frase) || DEFECTOS.frase;
        draft.victoria = String(draft.victoria || '').trim().slice(0, LIMITES.victoria) || DEFECTOS.victoria;
        draft.derrota = String(draft.derrota || '').trim().slice(0, LIMITES.derrota) || DEFECTOS.derrota;

        if (!avatarValido(draft.avatar)) draft.avatar = DEFECTOS.avatar;
        if (draft.sexo !== 'hombre' && draft.sexo !== 'mujer') draft.sexo = DEFECTOS.sexo;
        if (!colorValido(draft.colorBorde)) draft.colorBorde = DEFECTOS.colorBorde;
        if (!opcionesTitulo().includes(draft.titulo)) draft.titulo = 'Entrenador';
        draft.insignias = insigniasValidas();
        if (!EMOTES.includes(draft.emote)) draft.emote = '😀';
        if (!EFECTOS.some(e => e.id === draft.efecto)) draft.efecto = 'ninguno';
        if (!mapaValido(draft.mapa)) draft.mapa = 'auto';

        if (window.AspectoAvatar) draft.aspecto = window.AspectoAvatar.normalizar(draft.aspecto);
        datos = JSON.parse(JSON.stringify(draft));
        guardarDatos();
        snapshotGuardado = JSON.stringify(pickCampos(draft));

        // Aplicar al menú/J1
        try {
            if (typeof window.aplicarPerfilJugador === 'function') {
                window.aplicarPerfilJugador({
                    nombre: draft.nombre,
                    avatar: draft.avatar,
                    sexo: draft.sexo,
                    colorBorde: draft.colorBorde
                });
            }
        } catch (e) { }

        // Aplicar arena
        try {
            if (window.Logros && typeof Logros.seleccionarMapa === 'function') {
                Logros.seleccionarMapa(draft.mapa);
            }
            if (window.LogrosUI && typeof LogrosUI.actualizarMapSelector === 'function') {
                LogrosUI.actualizarMapSelector();
            }
        } catch (e) { }

        render();
        if(tabActiva!=='avatares') mostrarAviso('✅ Cambios guardados');

        // Ya tiene perfil guardado: quitar el aviso de "crea tu avatar"
        try {
            const btnAv = document.getElementById('miBtnMiAvatar');
            if (btnAv) btnAv.classList.remove('perfil-nuevo');
        } catch (e) { }
    }

    // ============================================================
    // VÍNCULOS
    // ============================================================
    function bindBoton(id, tab, seccion) {
        const el = $(id);
        if (!el || el.__perfilBound) return;
        el.__perfilBound = true;
        el.addEventListener('click', (e) => {
            e.preventDefault();
            abrir(tab || 'perfil', seccion || null);
        });
    }

    function bindPerfil() {
        // Flecha superior del Panel de Usuario: vuelve al menú.
        const backPerfil = document.getElementById('perfilVistaBack');
        if (backPerfil && !backPerfil.__perfilBackBound) {
            backPerfil.__perfilBackBound = true;
            backPerfil.addEventListener('click', function (e) {
                e.preventDefault();
                cerrar();
            });
        }

        bindBoton('btnPerfilMenu', 'perfil', null);
        bindBoton('btnPerfilSeleccion', 'perfil', null);
        bindBoton('profileCapsuleBtn', 'perfil', null);
        bindBoton('selCapsuleBtn', 'perfil', null);
        bindBoton('perfilCapsuleBtn2', 'perfil', null);

        const perfilPokedex = document.querySelector('#pokedexOverlay button[title="Perfil"]');
        if (perfilPokedex && !perfilPokedex.__perfilBound) {
            perfilPokedex.__perfilBound = true;
            perfilPokedex.addEventListener('click', (e) => {
                e.preventDefault();
                abrir('perfil', null);
            });
        }

        ['profileCapsuleBtn', 'selCapsuleBtn', 'perfilCapsuleBtn2'].forEach((id) => {
            const cap = $(id);
            if (!cap || cap.__perfilKey) return;
            cap.__perfilKey = true;
            cap.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrir('perfil', null);
                }
            });
        });
    }

    // CREADOR_ENTRENADOR_V1
    function crearInicial(opciones, companero) {
        if (localStorage.getItem(CLAVE)) return false;
        const avatar = opciones.avatar;
        const nombre = String(opciones.nombre || '').trim().slice(0, LIMITES.nombre);
        if (!nombre || !['aventurero', 'aventurera'].includes(avatar) || !avatarValido(avatar)) return false;
        if (![1, 4, 7, 25, 133].includes(Number(companero))) return false;
        const nuevo = Object.assign({}, DEFECTOS, {
            nombre, avatar, sexo: avatar === 'aventurera' ? 'mujer' : 'hombre',
            colorBorde: colorValido(opciones.colorBorde) ? opciones.colorBorde : DEFECTOS.colorBorde,
            frase: String(opciones.frase || '').trim().slice(0, LIMITES.frase) || DEFECTOS.frase
        });
        const clavePet = 'menuIslasAcompanante';
        const anterior = localStorage.getItem(clavePet);
        try {
            localStorage.setItem(clavePet, String(companero));
            localStorage.setItem(CLAVE, JSON.stringify(nuevo));
        } catch (e) {
            try { if (anterior === null) localStorage.removeItem(clavePet); else localStorage.setItem(clavePet, anterior); } catch (_) {}
            throw e;
        }
        datos = nuevo;
        // La ficha ya está guardada: aplicar al menú y al juego en esta misma sesión.
        try { window.aplicarPerfilJugador(nuevo); } catch (e) { console.warn('Perfil guardado; actualización de portada pendiente:', e); }
        try { window.actualizarAvisoAvatarPerfil(); } catch (_) {}
        return true;
    }

    window.PerfilUsuario = {
        crearInicial: crearInicial,
        abrir: abrir,
        cerrar: cerrar,
        datos: function () { return datos; },
        getFrase: function (tipo) {
            if (tipo === 'victoria') return datos.victoria || '';
            if (tipo === 'derrota') return datos.derrota || '';
            return datos.frase || '';
        },
        render: function () { if (overlay) render(); }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindPerfil);
    } else {
        bindPerfil();
    }
    setTimeout(bindPerfil, 800);
})();
