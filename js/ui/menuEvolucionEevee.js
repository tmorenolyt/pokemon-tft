// ============================================================
// MENÚ DE EVOLUCIÓN DE EEVEE
// ============================================================
// Al fusionar 3 Eevee 1★ el jugador elige a qué eevolución
// quiere evolucionar: Flareon, Vaporeon o Jolteon.
// La lista se puede ampliar en window.EVOLUCIONES_EEVEE.
// ============================================================

window.EVOLUCIONES_EEVEE = ["Flareon", "Vaporeon", "Jolteon"];

function _inyectarEstilosMenuEevee() {
    if (document.getElementById('menuEvolucionEeveeStyles')) return;
    const style = document.createElement('style');
    style.id = 'menuEvolucionEeveeStyles';
    style.textContent = `
        .menu-eevee-overlay {
            position: fixed; inset: 0; z-index: 10000050;
            display: flex; align-items: center; justify-content: center;
            background: rgba(4, 10, 22, 0.72);
            backdrop-filter: blur(3px);
            padding: 16px; box-sizing: border-box;
            animation: menuEeveeFadeIn 0.18s ease-out;
        }
        @keyframes menuEeveeFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .menu-eevee-panel {
            width: min(720px, 96vw); max-height: 92vh; overflow-y: auto;
            background: linear-gradient(180deg, #16263e 0%, #0d1a2e 100%);
            border: 2px solid rgba(251, 191, 36, 0.55);
            border-radius: 18px;
            box-shadow: 0 18px 60px rgba(0, 0, 0, 0.65), 0 0 24px rgba(251, 191, 36, 0.18);
            padding: 18px 16px 20px; box-sizing: border-box;
            text-align: center; color: #fff; font-family: inherit;
        }
        .menu-eevee-titulo {
            font-size: 1.35rem; font-weight: 800; letter-spacing: 0.4px;
            color: #fde68a; text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
        }
        .menu-eevee-sub { margin-top: 4px; font-size: 0.9rem; color: #b7c8de; }
        .menu-eevee-opciones {
            display: flex; gap: 12px; justify-content: center;
            margin-top: 16px; flex-wrap: wrap;
        }
        .menu-eevee-card {
            flex: 1 1 170px; max-width: 210px; min-width: 140px;
            display: flex; flex-direction: column; align-items: center; gap: 6px;
            padding: 12px 10px 14px; border-radius: 14px;
            border: 2px solid rgba(120, 160, 210, 0.35);
            background: linear-gradient(180deg, rgba(40, 66, 104, 0.85), rgba(18, 32, 54, 0.95));
            cursor: pointer; color: #fff;
            transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
        }
        .menu-eevee-card:hover, .menu-eevee-card:focus-visible {
            transform: translateY(-4px) scale(1.03);
            border-color: #fbbf24;
            box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55), 0 0 18px rgba(251, 191, 36, 0.35);
            outline: none;
        }
        .menu-eevee-sprite {
            width: 110px; height: 110px; object-fit: contain;
            filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.55));
            pointer-events: none;
        }
        .menu-eevee-nombre { font-size: 1.05rem; font-weight: 800; }
        .menu-eevee-tipos { display: flex; gap: 5px; flex-wrap: wrap; justify-content: center; }
        .menu-eevee-tipo {
            font-size: 0.7rem; font-weight: 700; padding: 2px 7px; border-radius: 999px;
            display: inline-flex; align-items: center; gap: 3px;
        }
        .menu-eevee-clase { font-size: 0.72rem; color: #cbd5e1; }
        @media (max-width: 560px) {
            .menu-eevee-panel { padding: 14px 10px 16px; }
            .menu-eevee-titulo { font-size: 1.1rem; }
            .menu-eevee-opciones { gap: 8px; }
            .menu-eevee-card { flex: 1 1 30%; min-width: 0; padding: 8px 4px 10px; }
            .menu-eevee-sprite { width: 76px; height: 76px; }
            .menu-eevee-nombre { font-size: 0.85rem; }
            .menu-eevee-clase { display: none; }
        }
    `;
    document.head.appendChild(style);
}

function abrirMenuEvolucionEevee() {
    window._menuEeveeAbierto = true;
    _inyectarEstilosMenuEevee();

    const overlayViejo = document.getElementById('menuEvolucionEeveeOverlay');
    if (overlayViejo) overlayViejo.remove();

    const overlay = document.createElement('div');
    overlay.id = 'menuEvolucionEeveeOverlay';
    overlay.className = 'menu-eevee-overlay';

    const lista = (window.EVOLUCIONES_EEVEE || []);
    const opciones = lista.map(nombre => {
        const p = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombre) : null;
        if (!p) return '';
        const sid = p.spriteId || p.id;
        const spr = (typeof getSpriteUrlWebp === 'function')
            ? getSpriteUrlWebp(sid, p.nombre, false)
            : getSpriteUrl(sid, p.nombre, false);
        const sprFallback = (typeof getSpriteUrl === 'function')
            ? getSpriteUrl(sid, p.nombre, false)
            : spr;
        const tipos = (p.tipos || []).map(t => {
            const color = (typeof getColorTipo === 'function') ? getColorTipo(t) : '#334155';
            const oscuro = (t === 'Veneno' || t === 'Siniestro');
            const ico = (typeof getIconoTipo === 'function') ? getIconoTipo(t) : '';
            const txt = (typeof tTipo === 'function') ? tTipo(t) : t;
            return `<span class="menu-eevee-tipo" style="background:${color};color:${oscuro ? '#fff' : '#000'}">${ico} ${txt}</span>`;
        }).join('');
        const claseTxt = (typeof tClase === 'function') ? tClase(p.clase) : (p.clase || '');
        return `<button type="button" class="menu-eevee-card" data-evolucion="${p.nombre}" onclick="elegirEvolucionEevee('${p.nombre}')">
            <img class="menu-eevee-sprite" src="${spr}" alt="${p.nombre}" draggable="false" onerror="this.onerror=null;this.src='${sprFallback}'">
            <span class="menu-eevee-nombre">${p.nombre}</span>
            <span class="menu-eevee-tipos">${tipos}</span>
            <span class="menu-eevee-clase">${claseTxt}</span>
        </button>`;
    }).join('');

    overlay.innerHTML = `<div class="menu-eevee-panel" role="dialog" aria-modal="true" aria-label="Elegir evolución de Eevee">
        <div class="menu-eevee-titulo">✨ ¡Evoluciona tu Eevee!</div>
        <div class="menu-eevee-sub">Elige a qué evolución quieres convertir tus 3 Eevee</div>
        <div class="menu-eevee-opciones">${opciones}</div>
    </div>`;

    // Evitar que los clics atraviesen al tablero / tienda
    overlay.addEventListener('click', (e) => { e.stopPropagation(); });
    overlay.addEventListener('mousedown', (e) => { e.stopPropagation(); });
    overlay.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });

    document.body.appendChild(overlay);
}

function elegirEvolucionEevee(nombre) {
    if (!window._menuEeveeAbierto || !nombre) return;
    const permitidas = window.EVOLUCIONES_EEVEE || [];
    if (!permitidas.includes(nombre)) return;

    window._menuEeveeAbierto = false;
    const overlay = document.getElementById('menuEvolucionEeveeOverlay');
    if (overlay) overlay.remove();

    if (typeof playButtonSound === 'function') playButtonSound();

    window._evolucionEeveeElegida = nombre;

    const continuar = () => {
        try {
            if (typeof verificarTodasLasFusiones === 'function') verificarTodasLasFusiones();
        } catch (e) {
            console.error('❌ elegirEvolucionEevee:', e);
        }
        if (typeof renderizar === 'function') renderizar();
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
        if (typeof actualizarCartaSinergia === 'function') actualizarCartaSinergia();
    };

    // Si hay una animación de evolución en curso, esperar a que termine
    if (window._animacionEvolucionActiva && typeof window._animacionEvolucionActiva.then === 'function') {
        window._animacionEvolucionActiva.then(continuar).catch(continuar);
    } else {
        continuar();
    }
}

window.abrirMenuEvolucionEevee = abrirMenuEvolucionEevee;
window.elegirEvolucionEevee = elegirEvolucionEevee;
