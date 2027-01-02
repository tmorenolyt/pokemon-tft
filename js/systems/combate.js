// ============================================================
// SISTEMA DE COMBATE - v8.19
// ============================================================
// ⚠️ Dividido por responsabilidades en js/systems/combate/:
//   · navegacion.js → geometría, movimiento y selección de objetivo
//   · estado.js     → bloquear/liberar combate y restaurar unidades
//   · hud.js        → barras, stats, veneno/regeneración y pantalla final
//   · combatir.js   → la función combatir() (bucle principal)
// Aquí quedan el estado/config, renderizarCombate() y los exports.
// Los módulos se cargan ANTES que este archivo (ver index.html).
// ============================================================
// 🎯 MODELO HORIZONTAL 4×5 LINEAL
// 🆕 v8.19:
//   - Bloque de Roca del Rey / Cuchara Peculiar LIMPIO (sin
//     llaves huérfanas ni setTimeout duplicados).
//   - mostrarIconoEscudoRoto() solo marca estado; render.js
//     lo pinta dentro del cellHtml en cada render.
// ============================================================

window.jugadores = [];
window.rivales = [];
window.jugadoresIndices = [];
window.rivalesIndices = [];

window.statsCombateEnVivo = {
    activo: false,
    jugadores: [],
    rivales: []
};

const COMBAT_CONFIG = {
    TICK_INTERVAL: 0.1,
    ATTACK_SPEED_REDUCTION: 1.0,
    MAX_TICKS: 900,
    ANIMATION_DELAY: 150,
    DAMAGE_FLOAT_DURATION: 800,
    HP_BAR_TRANSITION: 400,
    MIN_ATTACK_SPEED: 0.35,
    ATTACK_DELAY: 0.05,
    // Antes 1500 ms: el deslizamiento dura 720 ms y los ~780 ms restantes el
    // Pokémon se quedaba parado antes de volver a moverse o atacar. Ahora la
    // espera cubre solo el deslizamiento + un pequeño asentamiento (~140 ms),
    // manteniendo el mismo estilo de movimiento. En prórroga se divide por 3.
    MOVEMENT_DELAY: 860,
    HP_BAR_STEP_DELAY: 200,
    UMBRAL_CURACION_VISIBLE: 0.003,
    STATS_REFRESH_TICKS: 3,
    DURACION_NORMAL: 29,
    DURACION_OVERTIME: 15,
    MULTIPLICADOR_OVERTIME: 3
};

// ============================================================
// ===== FUNCIONES DE UTILIDAD GEOMÉTRICA =====
// ============================================================


// ============================================================
// ===== MOVIMIENTO =====
// ============================================================


// ============================================================
// ===== POSICIÓN EN PANTALLA =====
// ============================================================


// ============================================================
// ===== RENDERIZAR COMBATE =====
// ============================================================

// PASOS_COMBATE_V1 — Interpolación exclusivamente visual.
// Las coordenadas, las esperas, los ataques y la orientación siguen en el motor.
window.PasosCombate = (() => {
    const CELDAS = '#playerBoard > .board-cell.has-unit[data-sprite-uid], #enemigoBoard > .board-cell.has-unit[data-sprite-uid]';
    const activos = new Set();
    let raf = 0;
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const flotantes = new Set([92,93,151,200,201,337,338,355,356,358,429,436,437,479,487,607,608,609,615,681,708,707,720,800,886,887,1008]);
    function habilitado() {
        return !window.SPRITES_ESTATICOS && window._spritesEnCombate === true &&
            !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    }
    function mapa() {
        return new Map(Array.from(document.querySelectorAll(CELDAS), c => [c.dataset.spriteUid.split(':')[0], c]));
    }
    function perfil(u) {
        const p = u.pokemon || {}, id = Number(p.id || p.spriteId);
        if ((p.tipos || []).includes('Volador') || flotantes.has(id)) return { fly:true, bob:0, frequency:0, sway:0 };
        if (id === 4) return { bob:2.2,frequency:.038,sway:.5 };
        if (id === 143) return { bob:1.6,frequency:.021,sway:.75 };
        if (id === 248) return { bob:2,frequency:.026,sway:.9 };
        const escala = (typeof SPRITE_SCALE !== 'undefined' && Number(SPRITE_SCALE[id])) || 1;
        return escala >= 1.2 ? {bob:1.7,frequency:.024,sway:.8} :
            escala <= .85 ? {bob:2.2,frequency:.038,sway:.5} : {bob:2,frequency:.032,sway:.65};
    }
    function cancelar(registro) {
        activos.delete(registro);
        for (const a of registro.animaciones) a.cancel();
    }
    function limpiar() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        for (const r of [...activos]) cancelar(r);
    }
    function vigilar() {
        raf = 0;
        for (const r of [...activos]) {
            if (!habilitado() || !r.celda.isConnected || r.unidad.muerto || r.unidad.hp <= 0 ||
                r.unidad._dragoniteEnVuelo || r.unidad._mewTeleportPending || r.unidad._knockbackUntil > performance.now()) {
                cancelar(r);
            } else if (r.animaciones.every(a => a.playState === 'finished' || a.playState === 'idle')) {
                cancelar(r);
            } else {
                const pausa = !!window._pausaJuego?.activa;
                if (pausa !== r.pausa) {
                    r.pausa = pausa;
                    for (const a of r.animaciones) {
                        if (pausa && a.playState === 'running') a.pause();
                        else if (!pausa && a.playState === 'paused') a.play();
                    }
                }
            }
        }
        if (activos.size) raf = requestAnimationFrame(vigilar);
    }
    function capturar(jugadores, rivales) {
        try {
            if (!habilitado()) return [];
            const celdas = mapa(), estado = [];
            for (const u of [...jugadores, ...rivales]) {
                if (!u || u.hp <= 0 || u.muerto || u._spriteUid == null) continue;
                const c = celdas.get(String(u._spriteUid));
                if (!c || !Number.isInteger(u._filaGlobal) || !Number.isInteger(u._colGlobal)) continue;
                estado.push({u, fila:u._filaGlobal,col:u._colGlobal, rect:c.getBoundingClientRect()});
            }
            return estado;
        } catch (_) { return []; }
    }
    function animar(estado, espera) {
        try {
            if (!habilitado() || !estado?.length || !Number.isFinite(espera) || espera <= 0) return;
            const celdas = mapa();
            const duracion = Math.min(720, espera * .85);
            const opciones = {duration:duracion,easing:'linear',fill:'none'};
            // Primero medir todas las celdas para evitar relayout durante la animación.
            const planes = [];
            for (const s of estado) {
                const u = s.u;
                if (u.muerto || u.hp <= 0 || u._dragoniteEnVuelo || u._mewTeleportPending) continue;
                // Solo pasos normales de exactamente una casilla, nunca teletransporte ni dash.
                if (Math.abs(u._filaGlobal-s.fila) + Math.abs(u._colGlobal-s.col) !== 1) continue;
                const c = celdas.get(String(u._spriteUid));
                const sprite = c?.querySelector(':scope > .unit-sprite');
                if (!sprite || typeof sprite.animate !== 'function') continue;
                const rect = c.getBoundingClientRect();
                const sx = rect.width / (c.offsetWidth || rect.width) || 1;
                const sy = rect.height / (c.offsetHeight || rect.height) || 1;
                const dx = (s.rect.left-rect.left)/sx, dy = (s.rect.top-rect.top)/sy;
                if (!Number.isFinite(dx+dy) || Math.hypot(dx,dy) < 1) continue;
                const p = perfil(u);
                const orientacion = dx === 0 ? (Number(getComputedStyle(sprite).getPropertyValue('--sprite-flip')) || 1) : -Math.sign(dx);
                const k = clamp(rect.width / 86 / sx,.6,1.8);
                planes.push({u,c,sprite,dx,dy,p,orientacion,k});
            }
            for (const {u,c,sprite,dx,dy,p,orientacion,k} of planes) {
                const r = {unidad:u,celda:c,animaciones:[],pausa:false};
                activos.add(r);
                try {
                    const pasos = Math.max(12, Math.ceil(duracion/12));
                    const frames = Array.from({length:pasos+1},(_,i) => {
                        const t = i/pasos, ms = t*duracion;
                        const envelope = Math.min(1,ms/75,(duracion-ms)/75);
                        const wave = Math.sin(ms*p.frequency);
                        const lift = (p.fly ? 9+Math.sin(ms*.006)*.9 : Math.abs(wave)*p.bob)*envelope*k;
                        const x = dx*(1-t), y = dy*(1-t)-lift;
                        const rot = p.fly ? 0 : envelope*wave*p.sway*orientacion;
                        return {offset:t,translate:`calc(var(--vfx-familia-x, 0px) + ${x}px) calc(var(--vfx-familia-y, 0px) + ${y}px)`,rotate:`calc(var(--vfx-familia-rot, 0deg) + ${rot}deg)`};
                    });
                    r.animaciones.push(sprite.animate(frames,opciones));
                    // Los indicadores se trasladan sin saltar. No mover la propia
                    // casilla: su borde, terreno y efectos de área quedan fijos.
                    for (const el of c.children) {
                        // El escudo ya sigue el rectángulo real del sprite fotograma a fotograma.
                        // No sumar por segunda vez el desplazamiento del paso.
                        if (el === sprite || el.classList?.contains('escudo-esfera') || el.classList?.contains('mov-area-indicador') || typeof el.animate !== 'function') continue;
                        // Composición aditiva conserva los estilos originales de las barras.
                        r.animaciones.push(el.animate([
                            {translate:`${dx}px ${dy}px`,composite:'add'},
                            {translate:'0px 0px',composite:'add'}
                        ],opciones));
                    }
                } catch (_) { cancelar(r); }
            }
            if (activos.size && !raf) raf = requestAnimationFrame(vigilar);
        } catch (_) { limpiar(); }
    }
    return {capturar,animar,limpiar};
})();


function renderizarCombate() {
    window.PasosCombate?.limpiar();
    if (document.body.classList.contains('celebrando')) {
        return;
    }
    // 🎉 Celebración de fin de combate en curso: NO se reconstruye el tablero.
    //    Las cartas que celebran (y sus capas de luz/confeti) viven en el DOM
    //    de combate actual; un repintado las eliminaría a mitad de animación.
    //    (P. ej. el temporizador rezagado de salida de Articuno llamaba aquí
    //    durante la celebración y dejaba las cartas sin salto, foco ni confeti.)
    if (window.CelebracionCombate && typeof window.CelebracionCombate.activa === 'function' && window.CelebracionCombate.activa()) {
        console.log('[CELEBRACIÓN] renderizarCombate omitido: celebración en curso');
        return;
    }
    const todos = [...(window.jugadores || []), ...(window.rivales || [])].filter(u => u && !u.muerto && u.hp > 0);
    if (typeof movAsegurarPosicionGlobal === 'function') todos.forEach(movAsegurarPosicionGlobal);
    const enPlayer = [], enEnemy = [];
    for (let u of todos) {
        const col = (typeof u._colGlobal === 'number') ? u._colGlobal : 0;
        if (col <= 3) enPlayer.push(u); else enEnemy.push(u);
    }
    if (typeof renderizarTablero === 'function') {
        renderizarTablero('player', enPlayer);
        renderizarTablero('enemy', enEnemy);
        window.CreativeMovLab?.refrescar();
    }
}

window.renderizarCombate = renderizarCombate;
window.repintarCombateCompleto = renderizarCombate;

// ============================================================
// ===== TIPO DE ATAQUE / FRONTLINE =====
// ============================================================


// ============================================================
// ===== TARGETING =====
// ============================================================


// ============================================================
// ===== PUEDE INTERACTUAR / COMBATIR =====
// ============================================================


// ============================================================
// ===== BLOQUEAR / LIBERAR ESTADO DE COMBATE =====
// ============================================================


// ============================================================
// ===== RESTAURAR POSICIONES ORIGINALES =====
// ============================================================


window.restaurarPosicionesOriginales = restaurarPosicionesOriginales;

// ============================================================
// ===== OCULTAR / RESTAURAR UNIDAD =====
// ============================================================


// ============================================================
// ===== ACTUALIZAR COPIA ESTADÍSTICAS =====
// ============================================================


// ============================================================
// ===== ACTUALIZAR BARRA DE VIDA =====
// ============================================================


// ============================================================
// ===== PROCESAR VENENO (v4 - FIX sincronización de ticks) =====
// ============================================================
// 🔧 v4: los stacks ya NO tienen tick individual. El tick es
//        GLOBAL (unidad._venenoTickGlobal). Cuando el tick global
//        llega a 1, TODOS los stacks disparan a la vez y se
//        resetea el contador global. Así el daño es consistente
//        y el log muestra el número real de stacks activos.
//
//        Antes cada stack tenía su propio tick, así que en un
//        mismo tick podían dispararse 1, 3 o 6 stacks sin ritmo,
//        y el log oscilaba: 300 → 120 → 260 → 100...
// ============================================================

const MAX_STACKS_VENENO_DANO = 20;


// ============================================================
// ===== PROCESAR REGENERACIÓN =====
// ============================================================


// ============================================================
// ===== STATS EN VIVO =====
// ============================================================


window.actualizarStatsEnVivo = actualizarStatsEnVivo;

// ============================================================
// ===== REGISTRAR ESTADÍSTICAS DEL COMBATE =====
// ============================================================


// ============================================================
// ===== CONFETI / SPARKLES / EFECTOS =====
// ============================================================


// ============================================================
// ===== MOSTRAR RESULTADO DE COMBATE =====
// ============================================================


// ============================================================
// FUNCIÓN PRINCIPAL DE COMBATE
// ============================================================


// ============================================================
// EXPONER GLOBALMENTE
// ============================================================

window.combatir = combatir;
window.seleccionarObjetivoPrioridad = seleccionarObjetivoPrioridad;
window.restaurarPosicionesOriginales = restaurarPosicionesOriginales;
window.actualizarBarraVidaPokemon = actualizarBarraVidaPokemon;
window.animarSaltoGanadoresJugador = animarSaltoGanadoresJugador;
window.procesarVeneno = procesarVeneno;
window.aplicarVenenoGrave = aplicarVenenoGrave;
window.procesarRegeneracion = procesarRegeneracion;
window.obtenerPosicionUnidadActual = obtenerPosicionUnidadActual;