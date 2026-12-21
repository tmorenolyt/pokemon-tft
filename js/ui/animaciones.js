// ============================================================
// UI - ANIMACIONES Y EFECTOS VISUALES (ESTILO POKÉMON)
// ============================================================
// v17.6: FIX números de daño FUERA de la carta
//        - mostrarNumeroDaño() y mostrarNumeroCuracion() SIEMPRE
//          se pintan en document.body con position:fixed.
//          Así no heredan el overflow:hidden de las celdas y
//          pueden salir libremente.
//        - z-index alto (99999) para que estén por encima de todo.
//        - Offset aleatorio más grande (±20px).
//        - playSonidoCritico() reemplazado por versión más grave.
// ============================================================

// ============================================================
// 🎨 COLORES DE DAÑO
// ============================================================

const COLOR_DANO_FISICO         = '#ff6600';
const COLOR_DANO_FISICO_CRIT    = '#ff6b00';
const COLOR_DANO_FISICO_TITULO  = '#ff3333';
const COLOR_DANO_ESPECIAL       = '#d657ff';
const COLOR_DANO_ESPECIAL_CLARO = '#e9b3ff';
const COLOR_DANO_ESCUDO         = '#ffffff';

// ============================================================
// 🎯 CONFIGURACIÓN DE PROYECTILES POR TIPO
// ============================================================

const CONFIGURACION_PROYECTILES = {
    'Fuego':     { color1: '#fff7d6', color2: '#fb923c', color3: '#dc2626', glow: 'rgba(251,146,60,0.9)' },
    'Agua':      { color1: '#e0f2fe', color2: '#38bdf8', color3: '#0369a1', glow: 'rgba(56,189,248,0.9)' },
    'Planta':    { color1: '#dcfce7', color2: '#4ade80', color3: '#15803d', glow: 'rgba(74,222,128,0.9)' },
    'Eléctrico': { color1: '#fefce8', color2: '#facc15', color3: '#a16207', glow: 'rgba(250,204,21,1.0)' },
    'Psíquico':  { color1: '#ffe4f3', color2: '#f472b6', color3: '#be185d', glow: 'rgba(244,114,182,0.9)' },
    'Siniestro': { color1: '#e2e8f0', color2: '#64748b', color3: '#1e293b', glow: 'rgba(100,116,139,0.9)' },
    'Hada':      { color1: '#fce7f3', color2: '#f472b6', color3: '#be185d', glow: 'rgba(244,114,182,0.9)' },
    'Fantasma':  { color1: '#ede9fe', color2: '#a78bfa', color3: '#5b21b6', glow: 'rgba(167,139,250,0.9)' },
    'Lucha':     { color1: '#fee2e2', color2: '#f87171', color3: '#991b1b', glow: 'rgba(248,113,113,0.9)' },
    'Veneno':    { color1: '#f3e8ff', color2: '#a855f7', color3: '#581c87', glow: 'rgba(168,85,247,0.9)' },
    'Hielo':     { color1: '#ecfeff', color2: '#67e8f9', color3: '#0e7490', glow: 'rgba(103,232,249,0.9)' },
    'Dragón':    { color1: '#e0e7ff', color2: '#818cf8', color3: '#3730a3', glow: 'rgba(129,140,248,0.9)' },
    'Roca':      { color1: '#fef3c7', color2: '#a16207', color3: '#422006', glow: 'rgba(161,98,7,0.9)' },
    'Normal':    { color1: '#f3f4f6', color2: '#9ca3af', color3: '#374151', glow: 'rgba(156,163,175,0.85)' },
    'Volador':   { color1: '#eff6ff', color2: '#93c5fd', color3: '#1e40af', glow: 'rgba(147,197,253,0.9)' },
    'Acero':     { color1: '#f1f5f9', color2: '#94a3b8', color3: '#334155', glow: 'rgba(148,163,184,0.9)' },
    'Eevee':     { color1: '#fff7ed', color2: '#fb923c', color3: '#9a3412', glow: 'rgba(251,146,60,0.9)' }
};

// ============================================================
// 🎯 SVGs DE PROYECTILES POR TIPO
// ============================================================

const SVG_PROYECTILES = {
    'Planta': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2 C 8 8, 8 16, 12 22 C 16 16, 16 8, 12 2 Z" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.8"/><line x1="12" y1="3" x2="12" y2="21" stroke="${c.color3}" stroke-width="0.6" opacity="0.75"/></svg>`,
    'Fuego': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2 C 6 8, 8 14, 12 20 C 16 14, 18 8, 12 2 Z" fill="${c.color2}" stroke="${c.color3}" stroke-width="0.5"/><path d="M12 7 C 10 11, 11 15, 12 18 C 13 15, 14 11, 12 7 Z" fill="${c.color1}" opacity="0.7"/></svg>`,
    'Agua': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2 C 12 2, 6 12, 6 16 A 6 6 0 0 0 18 16 C 18 12, 12 2, 12 2 Z" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.8"/><ellipse cx="10" cy="15" rx="1.5" ry="2.5" fill="${c.color1}" opacity="0.55"/></svg>`,
    'Eléctrico': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><polygon points="13,2 5,13 11,13 9,22 19,9 13,9 15,2" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.9" stroke-linejoin="round"/></svg>`,
    'Hielo': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><g stroke="${c.color2}" stroke-width="1.4" stroke-linecap="round" fill="none"><line x1="12" y1="2" x2="12" y2="22"/><line x1="3" y1="7" x2="21" y2="17"/><line x1="3" y1="17" x2="21" y2="7"/></g><circle cx="12" cy="12" r="1.8" fill="${c.color1}"/></svg>`,
    'Psíquico': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><ellipse cx="12" cy="12" rx="9" ry="4" fill="none" stroke="${c.color2}" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="${c.color1}" stroke-width="1.2" opacity="0.85"/><circle cx="12" cy="12" r="2.5" fill="${c.color2}"/></svg>`,
    'Hada': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><polygon points="12,1 14,9 22,12 14,15 12,23 10,15 2,12 10,9" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="${c.color1}" opacity="0.8"/></svg>`,
    'Fantasma': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2 C 5 2, 4 8, 4 14 L 4 22 L 7 19 L 10 22 L 12 19 L 14 22 L 17 19 L 20 22 L 20 14 C 20 8, 19 2, 12 2 Z" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.7" opacity="0.92"/><circle cx="10" cy="10" r="1" fill="${c.color1}"/><circle cx="14" cy="10" r="1" fill="${c.color1}"/></svg>`,
    'Siniestro': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M16 4 A 9 9 0 1 0 16 20 A 7 7 0 1 1 16 4 Z" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.7"/></svg>`,
    'Lucha': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="9" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.8"/><path d="M8 12 L 16 12 M 12 8 L 12 16" stroke="${c.color1}" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    'Veneno': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="11" r="7" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.7"/><path d="M12 18 L 12 22" stroke="${c.color2}" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="9" r="1.5" fill="${c.color1}" opacity="0.65"/></svg>`,
    'Dragón': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M4 4 L 12 12 L 20 4 L 12 12 L 20 20 L 12 12 L 4 20 L 12 12 Z" fill="none" stroke="${c.color2}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="${c.color1}"/></svg>`,
    'Volador': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M2 12 C 6 6, 12 4, 18 6 C 22 8, 22 16, 18 18 C 12 20, 6 18, 2 12 Z" fill="${c.color2}" stroke="${c.color1}" stroke-width="0.7"/><line x1="2" y1="12" x2="18" y2="12" stroke="${c.color1}" stroke-width="0.6" opacity="0.65"/></svg>`,
    'Acero': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="9" fill="${c.color2}" stroke="${c.color1}" stroke-width="1.2"/><circle cx="12" cy="12" r="3" fill="${c.color1}"/></svg>`,
    'Roca': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><polygon points="6,4 18,4 22,12 18,20 6,20 2,12" fill="${c.color2}" stroke="${c.color1}" stroke-width="1"/></svg>`,
    'Normal': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="9" fill="${c.color2}" stroke="${c.color1}" stroke-width="1.2"/><circle cx="9" cy="9" r="2.5" fill="${c.color1}" opacity="0.7"/></svg>`,
    'Eevee': (c) => `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="9" fill="${c.color2}" stroke="${c.color1}" stroke-width="1.2"/><polygon points="12,4 15,9 21,10 16,14 18,20 12,17 6,20 8,14 3,10 9,9" fill="${c.color1}" opacity="0.6"/></svg>`,
    // 🌪️ Tornado de Cramorant: embudo 3D de anillos apilados con tapa superior
    // y punta curva (silueta del icono), en blanco/azul hielo.
    'Tornado': (c) => `<svg viewBox="0 0 64 84" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
            <linearGradient id="tnTier" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#f8fcfd"/><stop offset="0.5" stop-color="#dceef4"/><stop offset="1" stop-color="#a9c9d9"/>
            </linearGradient>
            <linearGradient id="tnTapa" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#e2f1f6"/><stop offset="1" stop-color="#b3d2e0"/>
            </linearGradient>
            <linearGradient id="tnPunta" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#dfeff5"/><stop offset="1" stop-color="#8fb3c4"/>
            </linearGradient>
        </defs>
        <g fill="none" stroke="#cfe6f0" stroke-linecap="round" opacity="0.9">
            <path d="M4 19 C 2 23, 2.4 27, 5 29" stroke-width="1.1"/>
            <path d="M60 20 C 62 24, 61.6 28, 59 30" stroke-width="1.1"/>
            <path d="M10 38 C 7.5 40.5, 7.5 44.5, 10 47" stroke-width="0.95"/>
            <path d="M54 36 C 56.5 38.5, 56.5 42.5, 54 45" stroke-width="0.95"/>
            <path d="M17 58 C 15 60, 15 62.5, 17 64.5" stroke-width="0.85"/>
            <path d="M46.5 55 C 48.5 57, 48.5 59.5, 46.5 61.5" stroke-width="0.85"/>
        </g>
        <path d="M26.2 66 C 26.8 73, 26.3 78, 25.2 83.5 C 29 80.6, 33.6 76.6, 36.4 71 Z" fill="url(#tnPunta)"/>
        <ellipse cx="30.2" cy="73.1" rx="6.2" ry="2.11" fill="#9dbfd0"/>
        <ellipse cx="30.2" cy="72" rx="6.2" ry="2.11" fill="url(#tnTier)"/>
        <path d="M 25.12 71.62 Q 30.2 69.36 35.28 71.62" fill="none" stroke="#ffffff" stroke-width="0.70" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="30.8" cy="67.1" rx="8.0" ry="2.72" fill="#9dbfd0"/>
        <ellipse cx="30.8" cy="66" rx="8.0" ry="2.72" fill="url(#tnTier)"/>
        <path d="M 24.24 65.51 Q 30.8 62.60 37.36 65.51" fill="none" stroke="#ffffff" stroke-width="0.70" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="31.2" cy="61.1" rx="9.8" ry="3.33" fill="#9dbfd0"/>
        <ellipse cx="31.2" cy="60" rx="9.8" ry="3.33" fill="url(#tnTier)"/>
        <path d="M 23.16 59.40 Q 31.2 55.84 39.24 59.40" fill="none" stroke="#ffffff" stroke-width="0.73" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="31.5" cy="55.1" rx="11.6" ry="3.94" fill="#9dbfd0"/>
        <ellipse cx="31.5" cy="54" rx="11.6" ry="3.94" fill="url(#tnTier)"/>
        <path d="M 21.99 53.29 Q 31.5 49.08 41.01 53.29" fill="none" stroke="#ffffff" stroke-width="0.87" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="31.8" cy="49.1" rx="13.6" ry="4.62" fill="#9dbfd0"/>
        <ellipse cx="31.8" cy="48" rx="13.6" ry="4.62" fill="url(#tnTier)"/>
        <path d="M 20.65 47.17 Q 31.8 42.23 42.95 47.17" fill="none" stroke="#ffffff" stroke-width="1.02" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="32.0" cy="43.1" rx="15.8" ry="5.37" fill="#9dbfd0"/>
        <ellipse cx="32.0" cy="42" rx="15.8" ry="5.37" fill="url(#tnTier)"/>
        <path d="M 19.04 41.03 Q 32.0 35.29 44.96 41.03" fill="none" stroke="#ffffff" stroke-width="1.19" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="32.2" cy="37.1" rx="18.0" ry="6.12" fill="#9dbfd0"/>
        <ellipse cx="32.2" cy="36" rx="18.0" ry="6.12" fill="url(#tnTier)"/>
        <path d="M 17.44 34.90 Q 32.2 28.35 46.96 34.90" fill="none" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="32.2" cy="31.1" rx="20.2" ry="6.87" fill="#9dbfd0"/>
        <ellipse cx="32.2" cy="30" rx="20.2" ry="6.87" fill="url(#tnTier)"/>
        <path d="M 15.64 28.76 Q 32.2 21.41 48.76 28.76" fill="none" stroke="#ffffff" stroke-width="1.51" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="32.1" cy="25.1" rx="22.8" ry="7.75" fill="#9dbfd0"/>
        <ellipse cx="32.1" cy="24" rx="22.8" ry="7.75" fill="url(#tnTier)"/>
        <path d="M 13.40 22.61 Q 32.1 14.31 50.80 22.61" fill="none" stroke="#ffffff" stroke-width="1.71" stroke-linecap="round" opacity="0.55"/>
        <ellipse cx="32" cy="16.8" rx="27" ry="9.4" fill="#93b7c8"/>
        <ellipse cx="32" cy="13.6" rx="27" ry="9.6" fill="url(#tnTapa)"/>
        <ellipse cx="32" cy="13.4" rx="21" ry="6.8" fill="none" stroke="#b3d3e0" stroke-width="1.7" opacity="0.9"/>
        <ellipse cx="32" cy="13.1" rx="14.5" ry="4.4" fill="none" stroke="#9fc4d4" stroke-width="1.5" opacity="0.9"/>
        <ellipse cx="32" cy="12.8" rx="8" ry="2.4" fill="#cde3ec"/>
        <path d="M13 9.6 C 18 5.6, 27 4.6, 34 5.4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
    </svg>`,
    // 🪃 Boomerang verde claro de Bulbasaur (y su línea evolutiva)
    'Boomerang': (c) => `<svg viewBox="0 0 32 32" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
            <linearGradient id="boomGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#b6f28a"/><stop offset="0.5" stop-color="#74d957"/><stop offset="1" stop-color="#4cb93f"/>
            </linearGradient>
        </defs>
        <path d="M4.9 27.6 C2.9 20.4, 5.6 12.2, 11.8 7.6 C13.4 6.4, 15.2 6.4, 17.2 6.9 C21.4 8.0, 25.4 10.4, 28.4 13.4 C29.5 14.5, 29.7 16.0, 28.8 17.0 C27.9 17.9, 26.4 17.9, 25.2 17.2 C22.6 15.8, 20.2 14.4, 17.6 13.6 C15.8 13.1, 14.4 13.5, 13.4 14.9 C10.6 18.8, 9.4 22.6, 9.6 26.4 C9.7 28.2, 8.4 29.3, 6.9 29.2 C5.7 29.1, 5.1 28.6, 4.9 27.6 Z" fill="url(#boomGrad)" stroke="#2e8c2a" stroke-width="0.9" stroke-linejoin="round"/>
        <path d="M7.4 22.6 C8 17.4, 10.6 12.6, 14.4 9.6" fill="none" stroke="#eaffd9" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
        <path d="M17.6 9.2 C20.8 10.6, 23.8 12.6, 26.2 14.9" fill="none" stroke="#eaffd9" stroke-width="1" stroke-linecap="round" opacity="0.75"/>
    </svg>`,
    // 🍃 Hoja alargada verde de Rowlet (y su línea evolutiva)
    'Hoja': (c) => `<svg viewBox="0 0 32 32" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
            <linearGradient id="hojaGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#7ddc78"/><stop offset="0.5" stop-color="#2fa54b"/><stop offset="1" stop-color="#136b2e"/>
            </linearGradient>
        </defs>
        <path d="M16.8 2 C 12 7, 10.4 14, 11.8 20.4 C 12.9 24.8, 14.6 27.6, 16.4 29.8 C 18.1 27.4, 20.1 24.6, 21.1 20.2 C 22.3 14, 21.2 7.4, 16.8 2 Z" fill="url(#hojaGrad)" stroke="#8fe89a" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M16.5 4.2 C 13.5 8.8, 12.8 15.2, 13.9 20.6 C 14.6 24, 15.6 26.8, 16.3 28.4" fill="none" stroke="#c6f5ce" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>
        <path d="M16.8 6.4 C 19 10.8, 19.4 16.4, 18.5 21" fill="none" stroke="#0f5a26" stroke-width="0.7" stroke-linecap="round" opacity="0.65"/>
    </svg>`,
    // ⚡🔮 Hoja tipo proyectil para Eléctrico (amarillo) y Psíquico (rosa)
    'HojaTipo': (c) => `<svg viewBox="0 0 32 32" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
            <linearGradient id="hojaTipoGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="${c.color1}"/><stop offset="0.5" stop-color="${c.color2}"/><stop offset="1" stop-color="${c.color3}"/>
            </linearGradient>
        </defs>
        <path d="M16.8 2 C 12 7, 10.4 14, 11.8 20.4 C 12.9 24.8, 14.6 27.6, 16.4 29.8 C 18.1 27.4, 20.1 24.6, 21.1 20.2 C 22.3 14, 21.2 7.4, 16.8 2 Z" fill="url(#hojaTipoGrad)" stroke="${c.color1}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M16.5 4.2 C 13.5 8.8, 12.8 15.2, 13.9 20.6 C 14.6 24, 15.6 26.8, 16.3 28.4" fill="none" stroke="#ffffff" stroke-width="0.8" stroke-linecap="round" opacity="0.75"/>
        <path d="M16.8 6.4 C 19 10.8, 19.4 16.4, 18.5 21" fill="none" stroke="${c.color3}" stroke-width="0.7" stroke-linecap="round" opacity="0.65"/>
    </svg>`
};

function obtenerPosicionUnidad(lado, indice) {
    let el = null;
    if (lado === 'player') {
        let g = document.getElementById("playerBoard");
        if (g && g.children[indice]) el = g.children[indice];
    } else {
        let g = document.getElementById("enemigoBoard");
        if (g && g.children[indice]) el = g.children[indice];
    }
    if (el) {
        let r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, elemento: el };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2, elemento: null };
}

// ============================================================
// 🛡️ BARRAS
// ============================================================

function actualizarBarraVida(elemento, hp, maxHp) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    if (typeof hp !== 'number' || typeof maxHp !== 'number' || maxHp <= 0) return;
    try {
        let percent = (hp / maxHp) * 100;
        let barFill = elemento.querySelector('.hp-fill');
        if (barFill && barFill.style) {
            barFill.style.width = `${Math.min(100, percent)}%`;
            if (percent > 50) barFill.className = 'hp-fill';
            else if (percent > 25) barFill.className = 'hp-fill medium';
            else if (percent > 10) barFill.className = 'hp-fill low';
            else barFill.className = 'hp-fill critical';
        }
    } catch (e) {}
}

function actualizarBarraVidaConEfecto(elemento, hp, maxHp, efecto) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    if (typeof hp !== 'number' || typeof maxHp !== 'number' || maxHp <= 0) return;
    try {
        let percent = (hp / maxHp) * 100;
        let barFill = elemento.querySelector('.hp-fill');
        if (barFill && barFill.style) {
            barFill.style.width = `${Math.min(100, percent)}%`;
            if (percent > 50) barFill.className = 'hp-fill';
            else if (percent > 25) barFill.className = 'hp-fill medium';
            else if (percent > 10) barFill.className = 'hp-fill low';
            else barFill.className = 'hp-fill critical';
            if (efecto === 'curacion') {
                barFill.style.background = 'linear-gradient(90deg, #22c55e, #4ade80)';
                setTimeout(() => { if (barFill && barFill.style) barFill.style.background = ''; }, 500);
            } else if (efecto === 'daño') {
                barFill.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
                setTimeout(() => { if (barFill && barFill.style) barFill.style.background = ''; }, 500);
            }
        }
    } catch (e) {}
}

function actualizarBarraEnergia(elemento, energy, energyGauge) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    if (typeof energy !== 'number' || typeof energyGauge !== 'number' || energyGauge <= 0) return;
    try {
        let energyFill = elemento.querySelector('.energy-fill');
        if (energyFill && energyFill.style) {
            let percent = (energy / energyGauge) * 100;
            energyFill.style.width = `${Math.min(100, percent)}%`;
            if (percent >= 90) energyFill.classList.add('full');
            else energyFill.classList.remove('full');
        }
    } catch (e) {}
}

// ============================================================
// 🎨 NÚMEROS DE DAÑO CÓMIC - v2
// ============================================================
// 🆕 FIX: los números SIEMPRE se pintan en document.body con
// position:fixed, centrados en la celda del objetivo. Así NO
// heredan el overflow:hidden de .board-cell / .bank-cell y
// pueden salir libremente de la carta sin recortarse.
// ============================================================

function mostrarNumeroDaño(x, y, cantidad, crit = false, escudo = false, esEspecial = false, elemento = null, tipo = null) {
    if (typeof cantidad !== 'number' || isNaN(cantidad)) return;
    try {
        const abs = Math.abs(cantidad);
        let tamano = 'dmg-normal';
        if (abs >= 500) tamano = 'dmg-huge';
        else if (abs >= 200) tamano = 'dmg-large';
        let claseColor = 'dmg-physical';
        if (escudo) claseColor = 'dmg-shield';
        else if (esEspecial) claseColor = 'dmg-special';
        else if (crit) claseColor = 'dmg-critical';
        const rotClases = ['', 'dmg-rot-a', 'dmg-rot-b', 'dmg-rot-c'];
        const rot = rotClases[Math.floor(Math.random() * rotClases.length)];
        const d = document.createElement('div');
        d.className = `dmg-number ${tamano} ${claseColor} ${rot}`.trim();
        if (crit) d.classList.add('dmg-critical');
        if (escudo) d.classList.add('dmg-shield');
        if (esEspecial) d.classList.add('dmg-special');
        const labelHtml = crit ? `<span class="dmg-label">💥</span>` : '';
        d.innerHTML = `${labelHtml}<span class="dmg-value">${Math.floor(cantidad)}</span>`;

        // 🆕 SIEMPRE en document.body (position:fixed) para que no se recorte
        d.style.position = 'fixed';
        d.style.zIndex = '99999';
        d.style.pointerEvents = 'none';
        d.style.left = `${x}px`;
        d.style.top = `${y}px`;
        d.style.transform = 'translate(-50%, -50%)';
        const offsetX = (Math.random() - 0.5) * 20;
        d.style.marginLeft = offsetX + 'px';
        document.body.appendChild(d);

        crearFlashImpacto(x, y, crit, escudo);
        // 🆕 FIX: números más lentos para que se lean bien
        const duracion = crit ? 1800 : 1600;
        setTimeout(() => { if (d.parentNode) d.remove(); }, duracion);
    } catch (e) {}
}

function crearFlashImpacto(x, y, crit = false, escudo = false) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        const flash = document.createElement('div');
        flash.className = 'dmg-flash';
        if (crit) flash.classList.add('flash-critical');
        if (escudo) flash.classList.add('flash-shield');
        flash.style.left = `${x}px`;
        flash.style.top = `${y}px`;
        flash.style.zIndex = '99998';
        document.body.appendChild(flash);
        const duracion = crit ? 500 : 350;
        setTimeout(() => { if (flash.parentNode) flash.remove(); }, duracion);
    } catch (e) {}
}

function mostrarNumeroCuracion(x, y, cantidad) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    if (typeof cantidad !== 'number' || isNaN(cantidad)) return;
    try {
        const d = document.createElement('div');
        const abs = Math.abs(cantidad);
        let tamano = 'dmg-normal';
        if (abs >= 500) tamano = 'dmg-huge';
        else if (abs >= 200) tamano = 'dmg-large';
        d.className = `dmg-number ${tamano} dmg-heal`;
        d.innerHTML = `<span class="dmg-value">+${Math.floor(cantidad)}</span>`;

        // 🆕 SIEMPRE en document.body (position:fixed) para que no se recorte
        d.style.position = 'fixed';
        d.style.zIndex = '99999';
        d.style.pointerEvents = 'none';
        d.style.left = `${x}px`;
        d.style.top = `${y}px`;
        d.style.transform = 'translate(-50%, -50%)';
        document.body.appendChild(d);

        const flash = document.createElement('div');
        flash.className = 'dmg-flash flash-heal';
        flash.style.left = `${x}px`;
        flash.style.top = `${y}px`;
        flash.style.zIndex = '99998';
        document.body.appendChild(flash);
        setTimeout(() => {
            if (d.parentNode) d.remove();
            if (flash.parentNode) flash.remove();
        }, 1600); // 🆕 FIX: curación más lenta para leerla
    } catch (e) {}
}

function mostrarEfectoImpacto(x, y, crit = false, area = false) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        let d = document.createElement('div');
        if (crit) {
            d.style.cssText = `position:fixed;pointer-events:none;z-index:1999;border-radius:50%;${area ? `width:70px;height:70px;left:${x-35}px;top:${y-35}px;background:radial-gradient(circle,rgba(255,200,50,0.6) 0%,rgba(255,150,0,0.3) 50%,transparent 100%);` : `width:35px;height:35px;left:${x-17}px;top:${y-17}px;background:radial-gradient(circle,rgba(255,255,255,0.8) 0%,rgba(255,200,50,0.4) 50%,transparent 100%);`}animation:hitPulseCritico 0.4s ease-out forwards;`;
        } else {
            d.style.cssText = `position:fixed;pointer-events:none;z-index:1999;border-radius:50%;${area ? `width:50px;height:50px;left:${x-25}px;top:${y-25}px;background:radial-gradient(circle,rgba(255,200,0,0.5),rgba(255,100,0,0.2));` : `width:22px;height:22px;left:${x-11}px;top:${y-11}px;background:radial-gradient(circle,rgba(255,255,255,0.6),rgba(255,200,0,0.2));`}animation:hitPulse 0.25s ease-out forwards;`;
        }
        document.body.appendChild(d);
        const duracion = crit ? 400 : 300;
        setTimeout(() => { if (d.parentNode) d.remove(); }, duracion);

        // 🆕 Onda de choque expansiva para hits de área / definitivas
        if (area) {
            let aro = document.createElement('div');
            aro.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:80px;height:80px;border-radius:50%;border:3px solid rgba(255,220,120,0.8);box-shadow:0 0 14px rgba(255,180,60,0.6) inset, 0 0 14px rgba(255,180,60,0.6);pointer-events:none;z-index:1998;animation:shockwaveRing 0.42s ease-out forwards;`;
            document.body.appendChild(aro);
            setTimeout(() => { if (aro.parentNode) aro.remove(); }, 440);
        }
    } catch (e) {}
}

// ============================================================
// 🌊 OLA GIGANTE (sinergia Agua)
// ============================================================
function _asegurarEstilosOlaGigante() {
    if (document.getElementById('estilosOlaGigante')) return;
    const st = document.createElement('style');
    st.id = 'estilosOlaGigante';
    st.textContent = `
        /* 🆕 Ola en vertical que cruza en horizontal: sale del lado del
           tablero que la activa (jugador → derecha, rival → izquierda). */
        @keyframes olaGiganteDerecha { 0%{transform:translateX(-70vw) scaleY(1.02);opacity:0;} 12%{opacity:1;} 100%{transform:translateX(75vw) scaleY(1.16);opacity:0;} }
        @keyframes olaGiganteIzquierda { 0%{transform:translateX(70vw) scaleY(1.02);opacity:0;} 12%{opacity:1;} 100%{transform:translateX(-75vw) scaleY(1.16);opacity:0;} }
        @keyframes olaSalpicadura { 0%{transform:translate(-50%,-50%) scale(0.15);opacity:0.95;} 70%{opacity:0.7;} 100%{transform:translate(-50%,-50%) scale(2.1);opacity:0;} }
    `;
    document.head.appendChild(st);
}

// Ola grande en vertical que cruza la pantalla EN HORIZONTAL desde el
// lado del tablero que la activa (jugador: izquierda → derecha; rival:
// derecha → izquierda).
function mostrarOlaGigante(lado = 'player') {
    try {
        _asegurarEstilosOlaGigante();
        const d = document.createElement('div');
        d.className = 'ola-gigante';
        d.dataset.lado = (lado === 'enemy') ? 'enemy' : 'player';
        const anim = (lado === 'enemy') ? 'olaGiganteIzquierda' : 'olaGiganteDerecha';
        // Espuma blanca en el borde de avance: derecha para el jugador,
        // izquierda para el rival.
        const grad = (lado === 'enemy')
            ? 'linear-gradient(270deg,rgba(0,30,90,0) 0%,rgba(10,70,180,0.65) 18%,rgba(30,130,245,0.90) 45%,rgba(90,200,255,0.95) 68%,rgba(200,245,255,1) 84%,rgba(255,255,255,0.95) 92%,rgba(255,255,255,0) 100%)'
            : 'linear-gradient(90deg,rgba(0,30,90,0) 0%,rgba(10,70,180,0.65) 18%,rgba(30,130,245,0.90) 45%,rgba(90,200,255,0.95) 68%,rgba(200,245,255,1) 84%,rgba(255,255,255,0.95) 92%,rgba(255,255,255,0) 100%)';
        d.style.cssText = 'position:fixed;left:50%;top:-10%;width:32vw;height:125vh;margin-left:-16vw;pointer-events:none;z-index:1997;' +
            'border-radius:44% 66% 54% 62% / 40% 36% 64% 60%;' +
            'background:' + grad + ';' +
            'box-shadow:0 0 90px rgba(60,170,255,0.80), inset 0 0 50px rgba(255,255,255,0.40);filter:blur(1px);' +
            'animation:' + anim + ' 0.95s ease-out forwards;';
        // Cresta de espuma en el borde de avance (derecha jugador / izquierda rival)
        const foam = document.createElement('div');
        foam.style.cssText = 'position:absolute;top:0;bottom:0;width:24%;' +(lado === 'enemy' ? 'left:0;' : 'right:0;') +
            'background:linear-gradient(' + (lado === 'enemy' ? '270deg' : '90deg') + ',rgba(255,255,255,0.95) 0%,rgba(210,248,255,0.55) 45%,rgba(255,255,255,0) 100%);' +
            'border-radius:50%;filter:blur(2.5px);pointer-events:none;';
        d.appendChild(foam);
        document.body.appendChild(d);
        setTimeout(() => { if (d.parentNode) d.remove(); }, 1100);
    } catch (e) { }
}

// Salpicadura azul al impactar la ola en cada enemigo.
function mostrarImpactoAgua(x, y) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        _asegurarEstilosOlaGigante();
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:64px;height:64px;pointer-events:none;z-index:1999;border-radius:50%;' +
            'background:radial-gradient(circle,rgba(210,250,255,0.95) 0%,rgba(90,200,255,0.7) 35%,rgba(30,110,230,0.25) 60%,transparent 75%);' +
            'box-shadow:0 0 18px rgba(90,200,255,0.6);animation:olaSalpicadura 0.55s ease-out forwards;';
        document.body.appendChild(d);
        setTimeout(() => { if (d.parentNode) d.remove(); }, 650);
    } catch (e) { }
}

// ============================================================
// ☄️ LLUVIA DE METEOROS (sinergia Eevee nivel 6)
// ============================================================
function _asegurarEstilosMeteoros() {
    if (document.getElementById('estilosMeteoros')) return;
    const st = document.createElement('style');
    st.id = 'estilosMeteoros';
    st.textContent = `
        @keyframes estrellaCae {0%{transform:translate3d(0,-16vh,0) rotate(10deg) scale(.55);opacity:0;}10%{opacity:1;}82%{opacity:1;}100%{transform:translate3d(-6vw,115vh,0) rotate(10deg) scale(1);opacity:0;}}
        @keyframes estrellaDestello {0%{transform:scale(1) rotate(0deg);}100%{transform:scale(1.16) rotate(14deg);}}
        @keyframes estrellaImpacto {0%{transform:translate(-50%,-50%) scale(0.15) rotate(0deg);opacity:1;}100%{transform:translate(-50%,-50%) scale(2.4) rotate(45deg);opacity:0;}}
        .estrella-fugaz {position:fixed;pointer-events:none;z-index:1998;will-change:transform,opacity;}
        .estrella-fugaz svg {display:block;width:100%;height:100%;animation:estrellaDestello .4s ease-in-out infinite alternate;filter:drop-shadow(0 0 5px rgba(255,246,200,.95)) drop-shadow(0 0 12px rgba(255,214,102,.75));}
        .estrella-fugaz::before {content:'';position:absolute;left:50%;bottom:78%;width:2.5px;height:180%;transform:translateX(-50%);border-radius:999px;background:linear-gradient(to top,rgba(255,246,200,.9) 0%,rgba(255,224,130,.4) 55%,transparent 100%);}
    `;
    document.head.appendChild(st);
}

function mostrarLluviaMeteoros() {
    try {
        _asegurarEstilosMeteoros();
        const estrellaSVG = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 1.5 L14.9 8.2 L22.2 8.9 L16.6 13.6 L18.3 20.8 L12 17 L5.7 20.8 L7.4 13.6 L1.8 8.9 L9.1 8.2 Z" fill="#fff6cc" stroke="#ffd166" stroke-width="0.8" stroke-linejoin="round"/><path d="M12 4.6 L13.5 8.6 L17.8 8.9 L14.4 11.7 L15.5 15.9 L12 13.6 L8.5 15.9 L9.6 11.7 L6.2 8.9 L10.5 8.6 Z" fill="#ffffff" opacity="0.55"/></svg>';
        for (let i = 0; i < 16; i++) {
            const d = document.createElement('div');
            d.className = 'estrella-fugaz';
            const left = Math.random() * 105 - 2;
            const delay = Math.random() * 0.3;
            const dur = 0.9 + Math.random() * 0.4;
            const tam = 16 + Math.random() * 14;
            d.style.cssText = 'left:' + left.toFixed(1) + 'vw;top:-16vh;width:' + tam.toFixed(0) + 'px;height:' + tam.toFixed(0) + 'px;' +
                'animation:estrellaCae ' + dur.toFixed(2) + 's ease-in ' + delay.toFixed(2) + 's forwards;';
            d.innerHTML = estrellaSVG;
            document.body.appendChild(d);
            setTimeout(() => { if (d.parentNode) d.remove(); }, (delay + dur) * 1000 + 120);
        }
    } catch (e) { }
}

// Llama breve sobre un Pokémon quemado (cada 2 s)
function mostrarLlamaQuemaduraUnidad(x, y) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        const d = document.createElement('div');
        d.className = 'llama-quemadura-unidad';
        d.style.left = x + 'px';
        d.style.top = y + 'px';
        document.body.appendChild(d);
        setTimeout(() => { if (d.parentNode) d.remove(); }, 950);
    } catch (e) { }
}

function mostrarImpactoMeteoro(x, y) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        _asegurarEstilosMeteoros();
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:70px;height:70px;pointer-events:none;z-index:1999;border-radius:50%;' +
            'background:radial-gradient(circle,rgba(255,252,235,0.98) 0%,rgba(255,232,150,0.8) 30%,rgba(255,200,80,0.35) 58%,transparent 78%);' +
            'box-shadow:0 0 22px rgba(255,214,102,0.75);animation:estrellaImpacto 0.6s ease-out forwards;';
        d.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" style="position:absolute;inset:0;filter:drop-shadow(0 0 6px #fff3c4)"><path d="M12 0 C 13 8, 16 11, 24 12 C 16 13, 13 16, 12 24 C 11 16, 8 13, 0 12 C 8 11, 11 8, 12 0 Z" fill="#fffbe6"/></svg>';
        document.body.appendChild(d);
        setTimeout(() => { if (d.parentNode) d.remove(); }, 700);
    } catch (e) { }
}

// ============================================================
// 🎵 SONIDOS
// ============================================================

// ============================================================
// 🆕 SONIDO DE GOLPE MELEE - MP3 (reemplaza el sintetizado)
// ============================================================

let _meleeAudioCache = {};

function playSonidoGolpeMelee(tipo, esCritico = false) {
    // 🆕 Volumen según crítico
    let volumen = esCritico ? 0.55 : 0.4;

    // 🆕 Aplicar volumen global de efectos (ajustes)
    if (typeof window._volumenEfectosActual === 'number') {
        volumen = volumen * (window._volumenEfectosActual / 0.5);
        if (volumen < 0) volumen = 0;
        if (volumen > 1) volumen = 1;
    }

    // 🆕 Elegir archivo (normal vs crítico)
    const archivo = esCritico ? 'golpe-melee-critico.mp3' : 'golpe-melee.mp3';
    const url = CONFIG.SOUND_BASE_URL + 'movimientos/' + archivo;

    // 🆕 Reproducir (con cache)
    if (_meleeAudioCache[url]) {
        const audio = _meleeAudioCache[url];
        audio.currentTime = 0;
        audio.volume = volumen;
        audio.play().catch(() => {});
        return;
    }

    const audio = new Audio(url);
    audio.volume = volumen;
    audio.preload = 'auto';

    audio.addEventListener('canplaythrough', function() {
        _meleeAudioCache[url] = audio;
    }, { once: true });

    audio.addEventListener('error', function() {
        console.warn(`⚠️ No se encontró ${archivo}, usando fallback sintetizado`);
        _playSonidoGolpeMeleeSintetizado(tipo, esCritico);
    }, { once: true });

    audio.play().catch(() => {
        _playSonidoGolpeMeleeSintetizado(tipo, esCritico);
    });
}

// ============================================================
// 🆕 FALLBACK: si el MP3 no existe, usar el sintetizado original
// ============================================================
function _playSonidoGolpeMeleeSintetizado(tipo, esCritico = false) {
    const CONFIG = {
        'Eléctrico': { f1: 1400, f2: 400,  d: 0.10, t: 'square',   v: 0.08, r: true  },
        'Agua':      { f1: 600,  f2: 200,  d: 0.14, t: 'sine',     v: 0.07, r: false },
        'Fuego':     { f1: 500,  f2: 150,  d: 0.12, t: 'triangle', v: 0.08, r: false },
        'Planta':    { f1: 700,  f2: 250,  d: 0.12, t: 'triangle', v: 0.07, r: false },
        'Hielo':     { f1: 1800, f2: 600,  d: 0.10, t: 'sine',     v: 0.07, r: true  },
        'Psíquico':  { f1: 900,  f2: 300,  d: 0.14, t: 'sine',     v: 0.07, r: false },
        'Siniestro': { f1: 350,  f2: 100,  d: 0.16, t: 'sawtooth', v: 0.08, r: false },
        'Hada':      { f1: 1100, f2: 500,  d: 0.10, t: 'sine',     v: 0.07, r: false },
        'Fantasma':  { f1: 450,  f2: 120,  d: 0.18, t: 'sine',     v: 0.07, r: false },
        'Lucha':     { f1: 400,  f2: 120,  d: 0.10, t: 'square',   v: 0.09, r: true  },
        'Veneno':    { f1: 550,  f2: 180,  d: 0.14, t: 'sawtooth', v: 0.07, r: false },
        'Dragón':    { f1: 800,  f2: 200,  d: 0.16, t: 'sawtooth', v: 0.08, r: false },
        'Roca':      { f1: 250,  f2: 80,   d: 0.14, t: 'square',   v: 0.09, r: true  },
        'Normal':    { f1: 550,  f2: 200,  d: 0.10, t: 'square',   v: 0.07, r: true  },
        'Volador':   { f1: 1000, f2: 400,  d: 0.12, t: 'sine',     v: 0.07, r: false },
        'Acero':     { f1: 1600, f2: 600,  d: 0.10, t: 'square',   v: 0.08, r: true  },
        'Eevee':     { f1: 800,  f2: 300,  d: 0.12, t: 'triangle', v: 0.07, r: false }
    };
    const cfg = CONFIG[tipo] || CONFIG['Normal'];
    let vol = esCritico ? cfg.v * 1.4 : cfg.v;
    if (typeof window._volumenEfectosActual === 'number') {
        vol = vol * (window._volumenEfectosActual / 0.5);
        if (vol < 0) vol = 0;
        if (vol > 1) vol = 1;
    }
    const dur = esCritico ? cfg.d * 1.2 : cfg.d;
    if (!window._audioCtxProyectil) {
        try { window._audioCtxProyectil = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    }
    const ctx = window._audioCtxProyectil;
    if (!ctx || ctx.state === 'suspended') return;
    try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = cfg.t;
        osc.frequency.setValueAtTime(cfg.f1, now);
        osc.frequency.exponentialRampToValueAtTime(cfg.f2, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.00001, now + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now); osc.stop(now + dur + 0.02);
        if (cfg.r) {
            const bs = Math.floor(ctx.sampleRate * 0.03);
            const buf = ctx.createBuffer(1, bs, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bs; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bs);
            const noise = ctx.createBufferSource(); noise.buffer = buf;
            const ng = ctx.createGain();
            ng.gain.setValueAtTime(vol * 0.6, now);
            ng.gain.exponentialRampToValueAtTime(0.00001, now + 0.03);
            noise.connect(ng); ng.connect(ctx.destination);
            noise.start(now);
        }
    } catch (e) {}
}

function playSonidoProyectilBasico(tipo) {
    const CONFIG = {
        'Eléctrico': { f1: 1200, f2: 800,  d: 0.14, t: 'square',   v: 0.05 },
        'Agua':      { f1: 400,  f2: 600,  d: 0.18, t: 'sine',     v: 0.06 },
        'Fuego':     { f1: 300,  f2: 500,  d: 0.16, t: 'triangle', v: 0.06 },
        'Planta':    { f1: 500,  f2: 700,  d: 0.15, t: 'triangle', v: 0.05 },
        'Hielo':     { f1: 1400, f2: 1000, d: 0.16, t: 'sine',     v: 0.05 },
        'Psíquico':  { f1: 600,  f2: 1200, d: 0.18, t: 'sine',     v: 0.05 },
        'Siniestro': { f1: 200,  f2: 300,  d: 0.20, t: 'sawtooth', v: 0.05 },
        'Hada':      { f1: 900,  f2: 1400, d: 0.14, t: 'sine',     v: 0.05 },
        'Fantasma':  { f1: 350,  f2: 250,  d: 0.22, t: 'sine',     v: 0.05 },
        'Lucha':     { f1: 250,  f2: 180,  d: 0.14, t: 'square',   v: 0.06 },
        'Veneno':    { f1: 450,  f2: 300,  d: 0.18, t: 'sawtooth', v: 0.05 },
        'Dragón':    { f1: 700,  f2: 400,  d: 0.20, t: 'sawtooth', v: 0.05 },
        'Roca':      { f1: 150,  f2: 200,  d: 0.16, t: 'square',   v: 0.06 },
        'Normal':    { f1: 500,  f2: 350,  d: 0.14, t: 'square',   v: 0.05 },
        'Volador':   { f1: 800,  f2: 1100, d: 0.15, t: 'sine',     v: 0.05 },
        'Acero':     { f1: 1000, f2: 700,  d: 0.14, t: 'square',   v: 0.05 },
        'Eevee':     { f1: 700,  f2: 900,  d: 0.15, t: 'triangle', v: 0.05 }
    };
    const cfg = CONFIG[tipo] || CONFIG['Normal'];
    // 🆕 Aplicar volumen global de efectos
    let volFinal = cfg.v;
    if (typeof window._volumenEfectosActual === 'number') {
        volFinal = volFinal * (window._volumenEfectosActual / 0.5);
        if (volFinal < 0) volFinal = 0;
        if (volFinal > 1) volFinal = 1;
    }
    if (!window._audioCtxProyectil) {
        try { window._audioCtxProyectil = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    }
    const ctx = window._audioCtxProyectil;
    if (!ctx || ctx.state === 'suspended') return;
    try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = cfg.t;
        osc.frequency.setValueAtTime(cfg.f1, now);
        osc.frequency.exponentialRampToValueAtTime(cfg.f2, now + cfg.d);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volFinal, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.00001, now + cfg.d);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now); osc.stop(now + cfg.d + 0.02);
    } catch (e) {}
}

// ============================================================
// 🎯 SONIDO DE CRÍTICO - v2 (más grave y contundente)
// ============================================================
// Antes: ding agudo tipo "triángulo" a 1800-2400 Hz → muy agudo.
// Ahora: golpe grave con cuerpo (square 180 Hz) + "thump" seco
// (sine 90 Hz) + un toque metálico suave (sine 600 Hz) que da
// carácter sin resultar estridente.
// ============================================================

function playSonidoCritico() {
    if (!window._audioCtxProyectil) {
        try {
            window._audioCtxProyectil = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { return; }
    }
    const ctx = window._audioCtxProyectil;
    if (!ctx || ctx.state === 'suspended') return;

    // 🆕 Aplicar volumen global de efectos
    let multEfectos = 1;
    if (typeof window._volumenEfectosActual === 'number') {
        multEfectos = window._volumenEfectosActual / 0.5;
        if (multEfectos < 0) multEfectos = 0;
        if (multEfectos > 1) multEfectos = 1;
    }

    try {
        const now = ctx.currentTime;

        // ---- 1) Golpe principal: grave y contundente (square 180 → 90 Hz) ----
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'square';
        osc1.frequency.setValueAtTime(180, now);
        osc1.frequency.exponentialRampToValueAtTime(90, now + 0.12);
        gain1.gain.setValueAtTime(0.0001, now);
        gain1.gain.exponentialRampToValueAtTime(0.16 * multEfectos, now + 0.008);
        gain1.gain.exponentialRampToValueAtTime(0.00001, now + 0.18);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.2);

        // ---- 2) "Thump" seco: sine 90 → 45 Hz (el golpe de impacto) ----
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(90, now);
        osc2.frequency.exponentialRampToValueAtTime(45, now + 0.1);
        gain2.gain.setValueAtTime(0.0001, now);
        gain2.gain.exponentialRampToValueAtTime(0.22 * multEfectos, now + 0.005);
        gain2.gain.exponentialRampToValueAtTime(0.00001, now + 0.22);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now);
        osc2.stop(now + 0.25);

        // ---- 3) Toque metálico suave: sine 600 → 450 Hz (carácter de crítico) ----
        const osc3 = ctx.createOscillator();
        const gain3 = ctx.createGain();
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(600, now + 0.01);
        osc3.frequency.exponentialRampToValueAtTime(450, now + 0.2);
        gain3.gain.setValueAtTime(0.0001, now + 0.01);
        gain3.gain.exponentialRampToValueAtTime(0.07 * multEfectos, now + 0.02);
        gain3.gain.exponentialRampToValueAtTime(0.00001, now + 0.22);
        osc3.connect(gain3);
        gain3.connect(ctx.destination);
        osc3.start(now + 0.01);
        osc3.stop(now + 0.25);

        // ---- 4) Ruido corto de impacto (snare grave, sin agudos) ----
        const bs = Math.floor(ctx.sampleRate * 0.06);
        const buf = ctx.createBuffer(1, bs, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bs; i++) {
            const t = i / bs;
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2) * 0.6;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const biquad = ctx.createBiquadFilter();
        biquad.type = 'lowpass';
        biquad.frequency.setValueAtTime(800, now);
        biquad.frequency.exponentialRampToValueAtTime(200, now + 0.06);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.10 * multEfectos, now);
        ng.gain.exponentialRampToValueAtTime(0.00001, now + 0.06);
        noise.connect(biquad);
        biquad.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);

    } catch (e) {
        console.warn('⚠️ playSonidoCritico falló:', e);
    }
}

function mostrarProyectilBasico(atacante, objetivo, elementoOrigen, elementoDestino) {
    if (!atacante || !objetivo) return;
    if (!elementoOrigen || !elementoDestino) return;
    try {
        const rO = elementoOrigen.getBoundingClientRect();
        const rD = elementoDestino.getBoundingClientRect();
        const x1 = rO.left + rO.width / 2, y1 = rO.top + rO.height / 2;
        const x2 = rD.left + rD.width / 2, y2 = rD.top + rD.height / 2;
        let tipoP = 'Normal';
        if (atacante.pokemon && atacante.pokemon.tipos && atacante.pokemon.tipos.length > 0) tipoP = atacante.pokemon.tipos[0];
        const cfg = CONFIGURACION_PROYECTILES[tipoP] || CONFIGURACION_PROYECTILES['Normal'];
        const dx = x2 - x1, dy = y2 - y1;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const dur = Math.max(250, Math.min(540, dist * 0.78));
        const angulo = Math.atan2(dy, dx) * 180 / Math.PI;
        // 🌪️ Cramorant lanza un tornado (estilo Vendaval) en vez de la gota de Agua.
        // Se mantiene derecho y gira/oscila sobre sí mismo mientras vuela.
        const esTornado = !!((atacante.pokemon && atacante.pokemon.nombre === 'Cramorant') || atacante.ultiTragamisilActiva);
        // 🪃 Bulbasaur (y evoluciones) lanza un boomerang verde claro que gira
        // y vuela en línea recta hacia el objetivo, sin regresar.
        const esBoomerang = !!(atacante.pokemon && ['Bulbasaur', 'Ivysaur', 'Venusaur'].includes(atacante.pokemon.nombre));
        // 🍃 Rowlet (y evoluciones) lanza una hoja alargada que apunta al objetivo
        // y vuela en línea recta SIN girar (como un proyectil).
        const esHoja = !!(atacante.pokemon && ['Rowlet', 'Dartrix', 'Decidueye'].includes(atacante.pokemon.nombre));
        // Hoja tipo proyectil también para básicos de tipo Eléctrico y Psíquico
        const esHojaTipo = !esTornado && !esBoomerang && !esHoja && ['Eléctrico', 'Psíquico'].includes(tipoP);
        const usaHoja = esHoja || esHojaTipo;
        const gira = !esTornado && !esBoomerang && !usaHoja && ['Planta', 'Volador', 'Fuego', 'Hada', 'Fantasma', 'Dragón'].includes(tipoP);
        const tam = esTornado ? (dist > 430 ? 42 : 38)
            : esBoomerang ? (dist > 430 ? 30 : 27)
            : usaHoja ? (dist > 430 ? 30 : 28)
            : (dist > 430 ? 24 : 22);

        // 🎯 Proyectil visible: núcleo SVG + halo pulsante + estela trasera
        const proy = document.createElement('div');
        proy.className = 'proy-basico';
        proy.style.left = x1 + 'px';
        proy.style.top = y1 + 'px';
        proy.style.setProperty('--pb-size', tam + 'px');
        proy.style.setProperty('--pb-c1', cfg.color1);
        proy.style.setProperty('--pb-c2', cfg.color2);
        proy.style.setProperty('--pb-c3', cfg.color3);
        proy.style.setProperty('--pb-glow', cfg.glow);

        // El tornado de Cramorant, el boomerang y las hojas se muestran SOLOS (sin estela, halo ni brillo)
        if (!esTornado && !esBoomerang && !usaHoja) {
            const estela = document.createElement('div');
            estela.className = 'proy-basico-estela';
            estela.style.width = Math.min(120, Math.max(28, dist * 0.26)) + 'px';
            estela.style.transform = `rotate(${angulo}deg)`;
            proy.appendChild(estela);

            const halo = document.createElement('div');
            halo.className = 'proy-basico-halo';
            proy.appendChild(halo);
        }

        const nucleo = document.createElement('div');
        nucleo.className = 'proy-basico-nucleo';
        const svgFn = esTornado ? SVG_PROYECTILES['Tornado']
            : esBoomerang ? SVG_PROYECTILES['Boomerang']
            : esHoja ? SVG_PROYECTILES['Hoja']
            : esHojaTipo ? SVG_PROYECTILES['HojaTipo']
            : (SVG_PROYECTILES[tipoP] || SVG_PROYECTILES['Normal']);
        nucleo.innerHTML = svgFn(cfg);
        if (esTornado || esBoomerang || usaHoja) nucleo.style.filter = 'none';
        proy.appendChild(nucleo);

        document.body.appendChild(proy);
        playSonidoProyectilBasico(tipoP);

        // El SVG apunta en la dirección del disparo; los tipos 'gira' rotan
        // mientras vuelan (la estela NO rota con él, va en el wrapper).
        const rotBase = angulo + 90;
        if (esTornado) {
            // El embudo queda derecho: oscila y pulsa como un torbellino
            nucleo.animate([
                { transform: 'rotate(-7deg) scale(1)' },
                { transform: 'rotate(7deg) scale(1.1)' },
                { transform: 'rotate(-7deg) scale(1)' }
            ], { duration: 260, iterations: Math.max(1, Math.round(dur / 260)), easing: 'ease-in-out' });
        } else if (esBoomerang) {
            // Gira como un boomerang lanzado mientras avanza (no regresa)
            nucleo.animate([
                { transform: 'rotate(0deg) scale(0.95)' },
                { transform: 'rotate(360deg) scale(1.12)' },
                { transform: 'rotate(720deg) scale(0.95)' },
                { transform: 'rotate(1080deg) scale(1.12)' }
            ], { duration: dur, easing: 'linear', fill: 'forwards' });
        } else if (gira) {
            nucleo.animate(
                [{ transform: `rotate(${rotBase}deg)` }, { transform: `rotate(${rotBase + 720}deg)` }],
                { duration: dur, easing: 'linear', fill: 'forwards' }
            );
        } else {
            nucleo.style.transform = `rotate(${rotBase}deg)`;
        }

        const anim = proy.animate([
            { transform: 'translate(-50%,-50%) scale(0.35)', opacity: 0 },
            { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.14 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 1, offset: 1 }
        ], { duration: dur, easing: 'cubic-bezier(0.3, 0, 0.7, 1)', fill: 'forwards' });
        anim.onfinish = () => {
            if (proy.parentNode) proy.remove();
            // 🆕 Flash de impacto con el color del tipo (más grande y visible)
            try {
                const impact = document.createElement('div');
                impact.className = 'proy-basico-impacto';
                impact.style.left = x2 + 'px';
                impact.style.top = y2 + 'px';
                impact.style.setProperty('--pb-c1', cfg.color1);
                impact.style.setProperty('--pb-c2', cfg.color2);
                impact.style.setProperty('--pb-glow', cfg.glow);
                document.body.appendChild(impact);
                setTimeout(() => { if (impact.parentNode) impact.remove(); }, 420);
            } catch (e2) {}
        };
    } catch (e) {}
}

function mostrarRayoShock(x, y, elemento = null) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        if (elemento && elemento.style) {
            elemento.style.animation = 'shockFlash 0.45s ease';
            setTimeout(() => { if (elemento && elemento.style) elemento.style.animation = ''; }, 450);
        }
        const rayo = document.createElement('div');
        rayo.className = 'shock-rayo';
        rayo.style.left = `${x}px`; rayo.style.top = `${y}px`;
        rayo.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M13 2 L4.5 13.5 H11 L10 22 L19.5 9.5 H13 L13 2 Z" fill="#ffd54f" stroke="#fff7cc" stroke-width="1" stroke-linejoin="round"/></svg>';
        document.body.appendChild(rayo);
        setTimeout(() => { if (rayo.parentNode) rayo.remove(); }, 750);
    } catch (e) {}
}

function mostrarNevadaHielo(x, y, elemento = null) {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    try {
        if (elemento && elemento.style) {
            elemento.style.animation = 'frostFlash 0.5s ease';
            setTimeout(() => { if (elemento && elemento.style) elemento.style.animation = ''; }, 500);
        }
        const copo = document.createElement('div');
        copo.className = 'frost-copo';
        copo.style.left = `${x}px`; copo.style.top = `${y}px`;
        copo.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><g stroke="#cfefff" stroke-width="1.5" stroke-linecap="round" fill="none"><line x1="12" y1="1" x2="12" y2="23"/><line x1="2.5" y1="6.5" x2="21.5" y2="17.5"/><line x1="2.5" y1="17.5" x2="21.5" y2="6.5"/></g></svg>';
        document.body.appendChild(copo);
        setTimeout(() => { if (copo.parentNode) copo.remove(); }, 800);
    } catch (e) {}
}

// ============================================================
// ❄️ VENTISCA DE ARTICUNO (sinergia Hielo nivel 6)
// ============================================================
// Remolino de nieve a pantalla completa con ráfagas, niebla azul y
// un copo central. Se usa al aparecer Articuno y al lanzar Ventisca.
function _asegurarEstilosVentiscaHielo() {
    if (document.getElementById('estilosVentiscaHielo')) return;
    const st = document.createElement('style');
    st.id = 'estilosVentiscaHielo';
    st.textContent = `
        @keyframes ventiscaHieloFade { 0%{opacity:0;} 12%{opacity:var(--vh-max,1);} 72%{opacity:var(--vh-max,1);} 100%{opacity:0;} }
        @keyframes ventiscaHieloFadeIn { 0%{opacity:0;} 100%{opacity:var(--vh-max,1);} }
        @keyframes ventiscaHieloCopoLoop {
            0%{opacity:0;transform:translate(0,0) rotate(0deg);}
            10%{opacity:var(--o,0.8);}
            85%{opacity:var(--o,0.8);}
            100%{opacity:0;transform:translate(var(--dx,0),var(--dy,0)) rotate(var(--rot,360deg));}
        }
        @keyframes ventiscaHieloCentroLoop {
            0%,100%{opacity:0.45;transform:translate(-50%,-50%) scale(0.9) rotate(0deg);}
            50%{opacity:0.8;transform:translate(-50%,-50%) scale(1.08) rotate(180deg);}
        }
        @keyframes ventiscaHieloGiro { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        @keyframes ventiscaHieloGiroInv { from{transform:rotate(360deg);} to{transform:rotate(0deg);} }
        @keyframes ventiscaHieloCopo {
            0%{opacity:0;transform:translate(0,0) rotate(0deg) scale(0.7);}
            18%{opacity:var(--o,0.9);}
            100%{opacity:0;transform:translate(var(--dx,0),var(--dy,0)) rotate(var(--rot,360deg)) scale(1);}
        }
        @keyframes ventiscaHieloCentro {
            0%{opacity:0;transform:translate(-50%,-50%) scale(0.35) rotate(0deg);}
            22%{opacity:0.95;}
            100%{opacity:0;transform:translate(-50%,-50%) scale(1.65) rotate(220deg);}
        }
        .ventisca-hielo { position:fixed;inset:0;z-index:1996;pointer-events:none;overflow:hidden;opacity:0;animation:ventiscaHieloFade 2.6s ease-out forwards; }
        .ventisca-hielo .vh-haze { position:absolute;inset:0;background:
            radial-gradient(circle at 50% 46%,rgba(238,252,255,0.52) 0%,rgba(130,205,255,0.34) 28%,rgba(45,115,230,0.22) 52%,rgba(15,40,110,0.10) 74%,transparent 88%),
            linear-gradient(180deg,rgba(120,205,255,0.16) 0%,rgba(40,110,220,0.12) 100%); }
        .ventisca-hielo .vh-swirl { position:absolute;left:50%;top:48%;width:115vmax;height:115vmax;margin:-57.5vmax 0 0 -57.5vmax;border-radius:50%;
            background:repeating-conic-gradient(from 0deg,rgba(232,251,255,0.48) 0deg 13deg,rgba(135,210,255,0.14) 13deg 31deg,transparent 31deg 56deg);
            -webkit-mask-image:radial-gradient(circle,transparent 0 16%,#000 40%,transparent 78%);mask-image:radial-gradient(circle,transparent 0 16%,#000 40%,transparent 78%);
            filter:blur(3px);animation:ventiscaHieloGiro 4.5s linear infinite;opacity:0.92; }
        .ventisca-hielo .vh-swirl-2 { width:92vmax;height:92vmax;margin:-46vmax 0 0 -46vmax;opacity:0.62;animation:ventiscaHieloGiroInv 6.5s linear infinite; }
        .ventisca-hielo.vh-movil .vh-swirl { filter:blur(2px);opacity:0.78; }
        .ventisca-hielo .vh-copo { position:absolute;border-radius:50%;background:linear-gradient(180deg,#ffffff 0%,rgba(200,242,255,0.55) 60%,rgba(140,215,255,0.15) 100%);filter:blur(0.4px);box-shadow:0 0 6px rgba(205,242,255,0.75);animation:ventiscaHieloCopo var(--dur,1.6s) ease-in var(--delay,0s) forwards; }
        .ventisca-hielo .vh-copo-centro { position:absolute;left:50%;top:46%;width:16vmin;height:16vmin;transform:translate(-50%,-50%);
            filter:drop-shadow(0 0 22px #d9f5ff) drop-shadow(0 0 55px #6ac9ff);animation:ventiscaHieloCentro 2.6s ease-out forwards;z-index:2; }
        @keyframes ventiscaArticunoEntra {
            0%{opacity:0;transform:translate(-50%,-50%) scale(0.45);}
            20%{opacity:1;}
            100%{opacity:0;transform:translate(-50%,-50%) scale(1.15);}
        }
        .ventisca-hielo .vh-articuno { position:absolute;left:50%;top:44%;width:22vmin;height:22vmin;object-fit:contain;
            transform:translate(-50%,-50%);z-index:1;
            filter:drop-shadow(0 0 22px #bfe8ff) drop-shadow(0 0 60px #4fb8ff);animation:ventiscaArticunoEntra 2.6s ease-out forwards; }
    `;
    document.head.appendChild(st);
}

function mostrarVentiscaHielo(opciones = {}) {
    try {
        if (typeof document === 'undefined' || !document.body) return;
        const fuerte = opciones.intensidad === 'ataque';
        const esMovil = window.innerWidth < 900;
        _asegurarEstilosVentiscaHielo();

        const ov = document.createElement('div');
        ov.className = 'ventisca-hielo';
        ov.style.setProperty('--vh-max', fuerte ? '1' : '0.78');
        ov.style.animationDuration = (fuerte ? 3.0 : 2.5) + 's';

        const haze = document.createElement('div');
        haze.className = 'vh-haze';
        ov.appendChild(haze);

        const s1 = document.createElement('div');
        s1.className = 'vh-swirl';
        ov.appendChild(s1);
        // En móvil un solo remolino para no castigar la GPU
        if (!esMovil) {
            const s2 = document.createElement('div');
            s2.className = 'vh-swirl vh-swirl-2';
            ov.appendChild(s2);
        } else {
            ov.classList.add('vh-movil');
        }

        // El sprite de Articuno se coloca aparte, sobre su casilla del tablero.
        const centro = document.createElement('div');
        centro.className = 'vh-copo-centro';
        centro.style.animationDuration = (fuerte ? 3.0 : 2.5) + 's';
        centro.innerHTML = '<svg viewBox="0 0 64 64" width="100%" height="100%">' +
            '<g stroke="#eaf9ff" stroke-width="2.4" stroke-linecap="round" fill="none">' +
            '<line x1="32" y1="4" x2="32" y2="60"/><line x1="8" y1="18" x2="56" y2="46"/><line x1="8" y1="46" x2="56" y2="18"/>' +
            '<path d="M32 4 L27 12 M32 4 L37 12 M32 60 L27 52 M32 60 L37 52 M8 18 L17 17 M8 18 L13 26 M56 46 L47 47 M56 46 L51 38 M8 46 L17 47 M8 46 L13 38 M56 18 L47 17 M56 18 L51 26"/>' +
            '</g><circle cx="32" cy="32" r="4" fill="#eaf9ff"/></svg>';
        ov.appendChild(centro);

        const n = esMovil ? (fuerte ? 38 : 26) : (fuerte ? 62 : 42);
        for (let i = 0; i < n; i++) {
            const p = document.createElement('div');
            p.className = 'vh-copo';
            const w = 2 + Math.random() * 4.5;
            const h = 12 + Math.random() * 30;
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            const dx = (Math.random() * 2 - 1) * 52;
            const dy = (Math.random() * 2 - 1) * 42;
            const dur = 0.9 + Math.random() * (fuerte ? 1.7 : 1.3);
            const delay = Math.random() * 0.55;
            const op = (0.45 + Math.random() * 0.50) * (fuerte ? 1 : 0.9);
            const rot = (Math.random() * 2 - 1) * 900;
            p.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + 'px;height:' + h + 'px;' +
                '--dx:' + dx + 'vw;--dy:' + dy + 'vh;--rot:' + rot + 'deg;--dur:' + dur + 's;--delay:' + delay + 's;--o:' + op + ';';
            ov.appendChild(p);
        }

        document.body.appendChild(ov);
        setTimeout(() => { if (ov.parentNode) ov.remove(); }, (fuerte ? 3100 : 2600));
    } catch (e) { }
}

// Ventisca CONTINUA: se queda activa hasta que termina el combate.
function mostrarVentiscaHieloPersistente() {
    try {
        if (window._ventiscaHieloPersistente) return;
        if (typeof document === 'undefined' || !document.body) return;
        const esMovil = window.innerWidth < 900;
        _asegurarEstilosVentiscaHielo();

        const ov = document.createElement('div');
        ov.className = 'ventisca-hielo ventisca-persistente';
        ov.style.setProperty('--vh-max', '0.85');
        ov.style.animation = 'ventiscaHieloFadeIn 0.8s ease-out forwards';
        if (esMovil) ov.classList.add('vh-movil');

        const haze = document.createElement('div');
        haze.className = 'vh-haze';
        ov.appendChild(haze);

        const s1 = document.createElement('div');
        s1.className = 'vh-swirl';
        ov.appendChild(s1);
        if (!esMovil) {
            const s2 = document.createElement('div');
            s2.className = 'vh-swirl vh-swirl-2';
            ov.appendChild(s2);
        }

        const centro = document.createElement('div');
        centro.className = 'vh-copo-centro';
        centro.style.animation = 'ventiscaHieloCentroLoop 3s ease-in-out infinite';
        centro.innerHTML = '<svg viewBox="0 0 64 64" width="100%" height="100%">' +
            '<g stroke="#eaf9ff" stroke-width="2.4" stroke-linecap="round" fill="none">' +
            '<line x1="32" y1="4" x2="32" y2="60"/><line x1="8" y1="18" x2="56" y2="46"/><line x1="8" y1="46" x2="56" y2="18"/>' +
            '<path d="M32 4 L27 12 M32 4 L37 12 M32 60 L27 52 M32 60 L37 52 M8 18 L17 17 M8 18 L13 26 M56 46 L47 47 M56 46 L51 38 M8 46 L17 47 M8 46 L13 38 M56 18 L47 17 M56 18 L51 26"/>' +
            '</g><circle cx="32" cy="32" r="4" fill="#eaf9ff"/></svg>';
        ov.appendChild(centro);

        const n = esMovil ? 26 : 42;
        for (let i = 0; i < n; i++) {
            const p = document.createElement('div');
            p.className = 'vh-copo';
            const w = 1.5 + Math.random() * 4;
            const h = 10 + Math.random() * 28;
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            const dx = (Math.random() * 2 - 1) * 52;
            const dy = (Math.random() * 2 - 1) * 42;
            const dur = 3 + Math.random() * 3;
            const delay = -Math.random() * dur;
            const op = 0.35 + Math.random() * 0.5;
            const rot = (Math.random() * 2 - 1) * 720;
            p.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + 'px;height:' + h + 'px;' +
                '--dx:' + dx + 'vw;--dy:' + dy + 'vh;--rot:' + rot + 'deg;--o:' + op + ';' +
                'animation:ventiscaHieloCopoLoop ' + dur + 's ease-in ' + delay + 's infinite;';
            ov.appendChild(p);
        }

        document.body.appendChild(ov);
        window._ventiscaHieloPersistente = ov;
    } catch (e) { }
}

function ocultarVentiscaHieloPersistente() {
    if (window._ventiscaHieloPersistente) {
        if (window._ventiscaHieloPersistente.parentNode) window._ventiscaHieloPersistente.remove();
        window._ventiscaHieloPersistente = null;
    }
}

function animarUnidadDaño(el) {
    if (!el || !el.style) return;
    try {
        el.style.animation = 'damageShake 0.25s';
        setTimeout(() => { if (el && el.style) el.style.animation = ''; }, 250);
    } catch (e) {}
}

function animarSpriteCritico(elemento) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    try {
        const sprite = elemento.querySelector('.unit-sprite');
        if (sprite && sprite.style) {
            sprite.style.transition = 'filter 0.1s ease, transform 0.15s ease';
            sprite.style.filter = 'brightness(2) saturate(0)';
            sprite.style.transform = 'scale(1.05)';
            setTimeout(() => {
                if (sprite && sprite.style) {
                    sprite.style.filter = 'brightness(1) saturate(1)';
                    sprite.style.transform = 'scale(1)';
                    sprite.style.transition = 'filter 0.3s ease, transform 0.3s ease';
                }
            }, 150);
        }
    } catch (e) {}
}

function animarUnidadRecibeDaño(elemento, crit = false) {
    if (!elemento || !elemento.style) return;
    try {
        elemento.style.animation = crit ? 'damageShakeCritico 0.3s ease' : 'damageShake 0.25s ease';
        setTimeout(() => { if (elemento && elemento.style) elemento.style.animation = ''; }, crit ? 300 : 250);
        const sprite = elemento.querySelector('.unit-sprite');
        if (sprite && sprite.style) {
            if (crit) {
                sprite.style.transition = 'filter 0.08s ease';
                sprite.style.filter = 'brightness(2) saturate(0)';
                setTimeout(() => {
                    if (sprite && sprite.style) {
                        sprite.style.filter = 'brightness(1) saturate(1)';
                        sprite.style.transition = 'filter 0.3s ease';
                    }
                }, 120);
            } else {
                sprite.style.transition = 'filter 0.08s ease';
                sprite.style.filter = 'brightness(1.4)';
                setTimeout(() => {
                    if (sprite && sprite.style) {
                        sprite.style.filter = 'brightness(1)';
                        sprite.style.transition = 'filter 0.3s ease';
                    }
                }, 80);
            }
        }
    } catch (e) {}
}

// ============================================================
// 🎯 PESO DEL IMPACTO: knockback direccional + screen shake + faint
// ============================================================
function animarKnockbackGolpe(elemento, dirX, dirY, intensidad = 12, crit = false) {
    if (!elemento) return;
    try {
        const sprite = elemento.querySelector('.unit-sprite');
        if (!sprite || !sprite.animate) return;
        const len = Math.sqrt(dirX * dirX + dirY * dirY);
        if (len < 1) return;
        const ux = dirX / len, uy = dirY / len;
        const kb = crit ? intensidad * 1.6 : intensidad;
        sprite.animate([
            { transform: 'translate(0px,0px) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1))' },
            { transform: `translate(${ux * kb}px,${uy * kb}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 0.96))`, offset: 0.35 },
            { transform: `translate(${ux * kb * 0.3}px,${uy * kb * 0.3}px) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1))`, offset: 1 }
        ], { duration: crit ? 320 : 240, easing: 'cubic-bezier(0.22, 0.9, 0.36, 1)', fill: 'none' });
    } catch (e) {}
}

let _ultimoShake = 0;
function screenShake(intensidad = 3, duracion = 160) {
    // 🛑 DESACTIVADO: movía todo el .arena-row (paneles, bancos y tablero)
    // y mareaba. El impacto ya se transmite con el knockback del sprite.
    return;
}

function efectoFaintDesaparicion(elemento) {
    if (!elemento || typeof elemento.getBoundingClientRect !== 'function') return;
    try {
        const r = elemento.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const colores = ['#ffffff', '#cbd5e1', '#aab8cc', '#8b9bb0'];
        for (let i = 0; i < 10; i++) {
            const p = document.createElement('div');
            const size = 3 + Math.random() * 5;
            const ang = Math.random() * Math.PI * 2;
            const horizontal = Math.cos(ang) * (20 + Math.random() * 30);
            const vertical = -Math.abs(Math.sin(ang)) * (30 + Math.random() * 20) - (10 + Math.random() * 20);
            const color = colores[Math.floor(Math.random() * colores.length)];
            p.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${size}px;height:${size}px;margin-left:${-size / 2}px;margin-top:${-size / 2}px;background:${color};border-radius:50%;pointer-events:none;z-index:5000;--dx:${horizontal}px;--dy:${vertical}px;box-shadow:0 0 6px ${color};animation:sparkleBurst 0.7s ease-out forwards;`;
            document.body.appendChild(p);
            setTimeout(() => { if (p.parentNode) p.remove(); }, 700);
        }
    } catch (e) {}
}

// 🆕 Animación de "recogida a Pokéball" al eliminar a un Pokémon.
// El sprite se encoge hacia el centro mientras aparece una Pokéball
// dibujada con CSS con un pequeño "pop" y destello rojo.
function efectoRecogidaPokeball(elemento) {
    if (!elemento || typeof elemento.getBoundingClientRect !== 'function') return;
    try {
        // Añade la animación de "succión" al sprite (si existe)
        const sprite = elemento.querySelector ? elemento.querySelector('.unit-sprite') : null;
        if (sprite && sprite.classList) sprite.classList.add('recall-suck');

        // Centrar la Pokéball sobre el sprite (o la celda si no hay sprite)
        const ref = (sprite && typeof sprite.getBoundingClientRect === 'function') ? sprite.getBoundingClientRect() : elemento.getBoundingClientRect();
        const cx = ref.left + ref.width / 2;
        const cy = ref.top + ref.height / 2;

        // Pokéball como overlay fijo (independiente de la opacidad de la celda)
        const ball = document.createElement('div');
        ball.className = 'pokeball-recall';
        ball.style.left = `${cx}px`;
        ball.style.top = `${cy}px`;
        document.body.appendChild(ball);
        setTimeout(() => { if (ball.parentNode) ball.remove(); }, 600);
    } catch (e) {}
}

function animarBarraVidaPokemon(elemento, hp, maxHp) {
    if (!elemento || typeof elemento.querySelector !== 'function') return;
    if (typeof hp !== 'number' || typeof maxHp !== 'number' || maxHp <= 0) return;
    try {
        let percent = (hp / maxHp) * 100;
        let barFill = elemento.querySelector('.hp-fill');
        if (!barFill || !barFill.style) return;
        barFill.style.transition = 'width 0.4s ease-out';
        barFill.style.width = `${Math.min(100, percent)}%`;
        let color, sc;
        if (percent > 50) { color = '#22c55e'; sc = 'rgba(34, 197, 94, 0.3)'; }
        else if (percent > 25) { color = '#eab308'; sc = 'rgba(234, 179, 8, 0.3)'; }
        else if (percent > 10) { color = '#f97316'; sc = 'rgba(249, 115, 22, 0.3)'; }
        else { color = '#ef4444'; sc = 'rgba(239, 68, 68, 0.3)'; }
        barFill.style.background = color;
        barFill.style.boxShadow = `0 0 16px ${sc}`;
    } catch (e) {}
}

// ============================================================
// ===== KEYFRAMES =====
// ============================================================

(function agregarEstilosPokemon() {
    try {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes damageShake { 0%,100%{transform:scaleX(var(--sprite-flip,1)) translateX(0);} 25%{transform:scaleX(var(--sprite-flip,1)) translateX(-4px);} 75%{transform:scaleX(var(--sprite-flip,1)) translateX(4px);} }
            @keyframes damageShakeCritico { 0%,100%{transform:scaleX(var(--sprite-flip,1)) translateX(0);} 20%{transform:scaleX(var(--sprite-flip,1)) translateX(-6px);} 40%{transform:scaleX(var(--sprite-flip,1)) translateX(6px);} 60%{transform:scaleX(var(--sprite-flip,1)) translateX(-4px);} 80%{transform:scaleX(var(--sprite-flip,1)) translateX(4px);} }
            @keyframes attackSwing { 0%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 40%{transform:scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.08));} 100%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} }
            @keyframes attackSwingCritico { 0%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 30%{transform:scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.15));} 60%{transform:scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 0.95));} 100%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} }
            @keyframes knockbackStagger { 0%{transform:rotate(0deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 15%{transform:rotate(-10deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 35%{transform:rotate(8deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 55%{transform:rotate(-6deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 75%{transform:rotate(4deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 100%{transform:rotate(0deg) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} }
            @keyframes knockupAirborne { 0%{transform:translateY(0) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 30%{transform:translateY(-14px) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 60%{transform:translateY(-16px) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 85%{transform:translateY(-6px) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} 100%{transform:translateY(0) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1));} }
            @keyframes hojaAgudaGiro { 0%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1)) rotate(0deg);} 100%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1)) rotate(360deg);} }
            @keyframes giroRapidoSpin { 0%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1)) rotate(0deg);} 100%{transform:scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1)) rotate(360deg);} }
            @keyframes hitPulse { 0%{transform:scale(0);opacity:0.8;} 100%{transform:scale(1.5);opacity:0;} }
            @keyframes hitPulseCritico { 0%{transform:scale(0);opacity:0.9;} 40%{transform:scale(1.8);opacity:0.6;} 100%{transform:scale(2.2);opacity:0;} }
            @keyframes shockFlash { 0%{filter:brightness(2.3) saturate(0.2);} 100%{filter:brightness(1) saturate(1);} }
            @keyframes frostFlash { 0%{filter:brightness(2) saturate(0.3) hue-rotate(180deg);} 100%{filter:brightness(1) saturate(1) hue-rotate(0deg);} }
            @keyframes dmgPop { 0%{opacity:0;transform:scale(0.3) translateY(0);} 25%{opacity:1;transform:scale(1.35) translateY(-12px);} 45%{transform:scale(1) translateY(-25px);} 100%{opacity:0;transform:scale(0.95) translateY(-90px);} }
            @keyframes dmgPopCritical { 0%{opacity:0;transform:scale(0.2) translateY(0) rotate(-12deg);} 20%{opacity:1;transform:scale(1.7) translateY(-15px) rotate(6deg);} 40%{transform:scale(1.15) translateY(-35px) rotate(-3deg);} 55%{transform:scale(1.25) translateY(-50px) rotate(2deg);} 100%{opacity:0;transform:scale(0.9) translateY(-120px) rotate(0deg);} }
            @keyframes dmgHeal { 0%{opacity:0;transform:scale(0.3) translateY(0);} 30%{opacity:1;transform:scale(1.25) translateY(-15px);} 100%{opacity:0;transform:scale(0.95) translateY(-85px);} }
            @keyframes dmgFlash { 0%{opacity:1;transform:scale(0.3);} 40%{opacity:0.9;transform:scale(1);} 100%{opacity:0;transform:scale(1.6);} }
            @keyframes dmgFlashCritical { 0%{opacity:1;transform:scale(0.2) rotate(0deg);} 30%{opacity:1;transform:scale(1.15) rotate(15deg);} 60%{opacity:0.9;transform:scale(1.3) rotate(-8deg);} 100%{opacity:0;transform:scale(1.7) rotate(0deg);} }
            @keyframes critLabelPop { 0%{opacity:0;transform:scale(0.3) rotate(-25deg);} 30%{opacity:1;transform:scale(1.6) rotate(10deg);} 55%{transform:scale(0.95) rotate(-5deg);} 100%{opacity:1;transform:scale(1) rotate(0deg);} }
            @keyframes proyectilImpacto { 0%{opacity:1;transform:translate(-50%,-50%) scale(1);} 50%{opacity:0.6;transform:translate(-50%,-50%) scale(1.8);} 100%{opacity:0;transform:translate(-50%,-50%) scale(2.5);} }
            @keyframes sparkleBurst { 0%{opacity:1;transform:translate(0,0) scale(1);} 100%{opacity:0;transform:translate(var(--dx,0),var(--dy,0)) scale(0.2);} }
            @keyframes evolOverlayFadeIn { 0%{opacity:0;} 100%{opacity:1;} }
            @keyframes evolOverlayFadeOut { 0%{opacity:1;} 100%{opacity:0;} }
            @keyframes evolCardPop { 0%{transform:scale(0.3) rotate(-8deg);opacity:0;} 60%{transform:scale(1.08) rotate(2deg);opacity:1;} 80%{transform:scale(0.96) rotate(-1deg);} 100%{transform:scale(1) rotate(0deg);opacity:1;} }
            @keyframes evolSiluetaTemblor { 0%,100%{transform:translate(0,0) scale(1);} 25%{transform:translate(-3px,2px) scale(1.01);} 50%{transform:translate(3px,-2px) scale(1.01);} 75%{transform:translate(-2px,-1px) scale(1.01);} }
            @keyframes evolGlowPulse { 0%,100%{opacity:0.6;} 50%{opacity:1;} }
            @keyframes evolRevealPop { 0%{transform:scale(0.6) rotate(-10deg);opacity:0;} 50%{transform:scale(1.15) rotate(3deg);opacity:1;} 100%{transform:scale(1) rotate(0deg);opacity:1;} }
            @keyframes evolStarPop { 0%{transform:scale(0) rotate(-180deg);opacity:0;} 60%{transform:scale(1.3) rotate(10deg);opacity:1;} 100%{transform:scale(1) rotate(0deg);opacity:1;} }
            @keyframes evolQuestion { 0%{opacity:0;transform:scale(0.3) rotate(-15deg);} 20%{opacity:1;transform:scale(1.3) rotate(5deg);} 40%{transform:scale(1) rotate(0deg);} 70%{opacity:1;transform:scale(1.05) rotate(-3deg);} 100%{opacity:0;transform:scale(1.4) rotate(0deg);} }
            @keyframes evolFlashRadial { 0%{opacity:0;transform:scale(0.2);} 20%{opacity:1;transform:scale(0.8);} 50%{opacity:1;transform:scale(1.15);} 100%{opacity:0;transform:scale(1.6);} }
        @keyframes evolHalo { 0%{opacity:0;transform:scale(0.35);} 25%{opacity:1;transform:scale(0.9);} 60%{opacity:0.85;transform:scale(1.12);} 100%{opacity:0;transform:scale(1.5);} }
            @keyframes shockwaveRing { 0%{opacity:0.85;transform:translate(-50%,-50%) scale(0.1);} 100%{opacity:0;transform:translate(-50%,-50%) scale(1);} }
            @keyframes typeImpactFlash { 0%{opacity:0.9;transform:translate(-50%,-50%) scale(0.2);} 60%{opacity:0.5;transform:translate(-50%,-50%) scale(1.4);} 100%{opacity:0;transform:translate(-50%,-50%) scale(2.2);} }
        `;
        document.head.appendChild(style);
    } catch (e) {}
})();

// ============================================================
// ===== ACTUALIZAR COPIA DE ESTADÍSTICAS =====
// ============================================================
// 🆕 FIX: implementación única en js/systems/combate.js. Esta copia
// (cargada después) pisaba la buena y perdía:
//   - el guard de NaN / valores > 5000 (DoT desbordando el panel)
//   - la sincronización de `copia.muerto`
// Se eliminó.



// ============================================================
// ===== ANIMAR ATAQUE =====
// ============================================================

function mostrarAnimacionAtaquePokemon(origen, destino, daño, crit = false, area = false, esEspecial = false, esMeleeForzado = null) {
    let esMeleeVisual = false, distX = 0, distY = 0;
    if (origen && origen.elemento && destino && destino.elemento) {
        try {
            const rO = origen.elemento.getBoundingClientRect();
            const rD = destino.elemento.getBoundingClientRect();
            distX = (rD.left + rD.width / 2) - (rO.left + rO.width / 2);
            distY = (rD.top + rD.height / 2) - (rO.top + rO.height / 2);
            const distancia = Math.sqrt(distX * distX + distY * distY);
            if (typeof esMeleeForzado === 'boolean') esMeleeVisual = esMeleeForzado;
            else esMeleeVisual = distancia < 150;
        } catch (e) {
            if (typeof esMeleeForzado === 'boolean') esMeleeVisual = esMeleeForzado;
        }
    } else if (typeof esMeleeForzado === 'boolean') esMeleeVisual = esMeleeForzado;

    if (origen && origen.elemento && origen.elemento.style) {
        try {
            if (esMeleeVisual) {
                const sprite = origen.elemento.querySelector('.unit-sprite');
                if (sprite && sprite.style) {
                    const transformOriginal = sprite.style.transform || '';
                    const offsetX = Math.max(-60, Math.min(60, distX * 0.4));
                    const offsetY = Math.max(-60, Math.min(60, distY * 0.4));
                    // 🆕 wind-up: el sprite retrocede un poco antes de embestir
                    const lenGolpe = Math.max(1, Math.sqrt(distX * distX + distY * distY));
                    const nx = distX / lenGolpe, ny = distY / lenGolpe;
                    const windup = 10;
                    const anim = sprite.animate([
                        { transform: `translate(0,0) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1))`, offset: 0 },
                        { transform: `translate(${-nx * windup}px,${-ny * windup}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 0.97))`, offset: 0.14 },
                        { transform: `translate(${offsetX * 0.6}px,${offsetY * 0.6}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.08))`, offset: 0.3 },
                        { transform: `translate(${offsetX}px,${offsetY}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.12))`, offset: 0.45 },
                        { transform: `translate(${offsetX}px,${offsetY}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.05))`, offset: 0.6 },
                        { transform: `translate(${offsetX * 0.5}px,${offsetY * 0.5}px) scaleX(var(--sprite-flip,1)) scale(calc(var(--sprite-scale,1) * 1.04))`, offset: 0.8 },
                        { transform: `translate(0,0) scaleX(var(--sprite-flip,1)) scale(var(--sprite-scale,1))`, offset: 1 }
                    ], { duration: crit ? 380 : 320, easing: 'cubic-bezier(0.34, 1.2, 0.64, 1)', fill: 'none' });
                    anim.onfinish = () => { if (sprite && sprite.style) sprite.style.transform = transformOriginal; };
                }
            } else {
                const sprite = origen.elemento.querySelector('.unit-sprite');
                if (sprite && sprite.style) {
                    sprite.style.animation = crit ? 'attackSwingCritico 0.2s ease' : 'attackSwing 0.12s ease';
                    setTimeout(() => { if (sprite && sprite.style) sprite.style.animation = ''; }, crit ? 200 : 120);
                }
            }
        } catch (e) {}
    }

    if (!destino) return;
    if (typeof destino.x !== 'number' || typeof destino.y !== 'number') return;

    if (esMeleeVisual) {
        let tipoSonido = 'Normal';
        const uo = origen && (origen.unidad || origen);
        if (uo && uo.pokemon && uo.pokemon.tipos) tipoSonido = uo.pokemon.tipos[0] || 'Normal';
        playSonidoGolpeMelee(tipoSonido, crit);

        // 🎯 Sonido extra de crítico (solo en melee)
        if (crit && typeof playSonidoCritico === 'function') {
            playSonidoCritico();
        }
    }

    mostrarEfectoImpacto(destino.x, destino.y, crit, area);

    // 🆕 PESO DEL IMPACTO: knockback direccional + screen shake en críticos
    if (destino.elemento && (esMeleeVisual || crit)) {
        animarKnockbackGolpe(destino.elemento, distX, distY, esMeleeVisual ? 12 : 8, crit);
    }

    const tieneEscudo = !!(destino.unidad && destino.unidad.escudoActual > 0);
    mostrarNumeroDaño(destino.x, destino.y - 10, daño, crit, tieneEscudo, esEspecial, destino.elemento || null);

    if (destino.elemento && destino.elemento.style) {
        try {
            animarUnidadRecibeDaño(destino.elemento, crit);
            if (destino.unidad && typeof destino.unidad.hp === 'number') {
                animarBarraVidaPokemon(destino.elemento, destino.unidad.hp, destino.unidad.maxHp);
            }
        } catch (e) {}
    }
}

function animarTambaleoKnockback(unidad) {
    if (!unidad) return;
    try {
        let elemento = null;
        if (typeof obtenerPosicionUnidadActual === 'function') {
            const pos = obtenerPosicionUnidadActual(unidad);
            elemento = pos && pos.elemento;
        }
        if (!elemento) return;
        const sprite = elemento.querySelector('.unit-sprite');
        if (sprite && sprite.style) {
            sprite.style.animation = 'knockbackStagger 0.6s ease';
            setTimeout(() => { if (sprite && sprite.style) sprite.style.animation = ''; }, 600);
        }
    } catch (e) {}
}

// ============================================================
// ===== SUBIDA DE ESTRELLA / MEJORA =====
// ============================================================

function mostrarAnimacionSubidaEstrella(cellElement, tipo) {
    if (!cellElement || typeof cellElement.getBoundingClientRect !== 'function') return;
    try {
        const rect = cellElement.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const flash = document.createElement('div');
        flash.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:90px;height:90px;margin-left:-45px;margin-top:-45px;border-radius:50%;background:radial-gradient(circle,#ffffff,rgba(220,230,245,0.95),transparent 72%);pointer-events:none;z-index:3000;animation:evolFlashRadial 0.9s ease-out forwards;`;
        document.body.appendChild(flash);
        setTimeout(() => { if (flash.parentNode) flash.remove(); }, 900);
        const sprite = cellElement.querySelector('.unit-sprite');
        if (sprite && sprite.style) {
            sprite.style.animation = 'evolRevealPop 0.9s ease';
            setTimeout(() => { if (sprite && sprite.style) sprite.style.animation = ''; }, 900);
        }
    } catch (e) {}
}

// ============================================================
// 🔧 HELPERS INTERNOS PARA LIMPIAR ESTILOS DE CELDAS
// ============================================================

function _limpiarEstilosCeldasTablero() {
    try {
        const celdas = document.querySelectorAll(
            '#playerBoard .board-cell, #enemigoBoard .board-cell, ' +
            '#banquilloGrid .bank-cell, #enemyBanquilloGrid .bank-cell'
        );
        celdas.forEach(cell => {
            cell.classList.remove(
                'muerto',
                'restaurando',
                'evolucionando',
                'mejora',
                'evolucion',
                'evolving',
                'evolving-gold',
                'drag-dropping',
                'drag-origen',
                'drag-over',
                'drag-over-valida',
                'drag-over-invalida',
                'selected',
                'casilla-veneno',
                'casilla-quemadura'
            );
            cell.style.opacity = '';
            cell.style.transform = '';
            cell.style.filter = '';
            cell.style.pointerEvents = '';
            cell.style.transition = '';
            cell.style.animationDelay = '';
            cell.style.animation = '';
            cell.style.visibility = '';
            cell.style.boxShadow = '';
            cell.style.background = '';
            cell.style.zIndex = '';
        });
    } catch (e) {
        console.warn('⚠️ _limpiarEstilosCeldasTablero:', e);
    }
}

function _restaurarContenedoresVisibles(containerVis, juegoVis, menuVis) {
    try {
        const contenedores = [
            { el: document.querySelector('.container'), vis: containerVis },
            { el: document.getElementById('juegoContainer'), vis: juegoVis },
            { el: document.getElementById('menuPrincipal'), vis: menuVis }
        ];
        contenedores.forEach(({ el, vis }) => {
            if (!el) return;
            const valorFinal = (vis === 'hidden') ? '' : (vis || '');
            if (el.style.visibility === 'hidden' || el.style.visibility !== valorFinal) {
                el.style.visibility = valorFinal;
            }
        });
    } catch (e) {
        console.warn('⚠️ _restaurarContenedoresVisibles:', e);
    }
}

// ============================================================
// 🎬 ANIMACIÓN DE EVOLUCIÓN - OVERLAY NEGRO + CARTA CENTRAL
// v17.6
// ============================================================

function animarEvolucionPokemon(datosPokemon) {
    return new Promise((resolve) => {
        const pokemon = datosPokemon && datosPokemon.pokemon ? datosPokemon.pokemon : null;
        // 🎬 Nivel final robusto: si el dato y la unidad discrepan, nos
        // quedamos con el MAYOR (el resultado de la fusión), y lo limitamos
        // a 1-3 para que el icono de estrellas siempre sea el correcto.
        let nivelFinal = Number(datosPokemon && datosPokemon.nivel);
        const nivelUnidad = Number(pokemon && pokemon.nivel);
        if (!Number.isFinite(nivelFinal)) nivelFinal = nivelUnidad;
        if (Number.isFinite(nivelUnidad) && nivelUnidad > nivelFinal) nivelFinal = nivelUnidad;
        if (!Number.isFinite(nivelFinal)) nivelFinal = 2;
        nivelFinal = Math.max(1, Math.min(3, Math.round(nivelFinal)));
        const spriteIdFinal = (datosPokemon && datosPokemon.spriteId)
            ? datosPokemon.spriteId
            : (pokemon && (pokemon.spriteId || pokemon.id) ? (pokemon.spriteId || pokemon.id) : 0);
        const nombreFinal = (pokemon && pokemon.nombre) ? pokemon.nombre : '???';

        let nombreOriginal = (datosPokemon && datosPokemon.nombreOriginal)
            ? datosPokemon.nombreOriginal
            : null;
        let spriteIdOriginal = (datosPokemon && datosPokemon.spriteIdOriginal)
            ? datosPokemon.spriteIdOriginal
            : null;

        // ⏭ Timers controlados: al pulsar SALTAR se cancelan todos para que
        // la animación no siga sonando/renderizando por detrás.
        const _timers = new Set();
        const _later = (fn, ms) => {
            const id = setTimeout(() => {
                _timers.delete(id);
                try { fn(); } catch (e) { console.warn('⚠️ animarEvolucionPokemon timer:', e); }
            }, ms);
            _timers.add(id);
            return id;
        };
        const _every = (fn, ms) => {
            const id = setInterval(fn, ms);
            _timers.add(id);
            return id;
        };
        const _clearTimers = () => {
            _timers.forEach(id => { clearTimeout(id); clearInterval(id); });
            _timers.clear();
        };
        let _finalizado = false;

        if (!nombreOriginal || !spriteIdOriginal) {
            try {
                const todasLasUnidades = [
                    ...(typeof tablero !== 'undefined' ? tablero : []),
                    ...(typeof banquillo !== 'undefined' ? banquillo : []),
                    ...(typeof enemyBoard !== 'undefined' ? enemyBoard : []),
                    ...(typeof enemyBanquillo !== 'undefined' ? enemyBanquillo : [])
                ];
                for (let u of todasLasUnidades) {
                    if (!u || !u.pokemon) continue;
                    const uNombre = u.pokemon.nombre;
                    const uSprite = u.spriteIdAlternativo || u.pokemon.spriteId || u.pokemon.id;
                    if (uNombre === nombreFinal && uSprite === spriteIdFinal) continue;
                    let familia = null;
                    let familiaNueva = null;
                    try {
                        if (typeof getFamiliaEvolutiva === 'function') {
                            familia = getFamiliaEvolutiva(u.pokemon);
                            if (pokemon) familiaNueva = getFamiliaEvolutiva(pokemon);
                        }
                    } catch (_) {}
                    if (familia && familiaNueva && familia === familiaNueva) {
                        nombreOriginal = uNombre;
                        spriteIdOriginal = uSprite;
                        break;
                    }
                }
            } catch (e) {
                console.warn('🎬 No se pudo resolver sprite original:', e);
            }
        }

        if (!nombreOriginal) nombreOriginal = nombreFinal;
        if (!spriteIdOriginal) spriteIdOriginal = spriteIdFinal;

        try {
            if (typeof pausarFondoPreparacion === 'function') {
                pausarFondoPreparacion();
            }
        } catch (e) {}

        const juegoContainer = document.getElementById('juegoContainer');
        const containerEl = document.querySelector('.container');
        const menuPrincipalEl = document.getElementById('menuPrincipal');

        const containerDisplayAntes = containerEl ? (containerEl.style.visibility || '') : '';
        const juegoVisibilityAntes  = juegoContainer ? (juegoContainer.style.visibility || '') : '';
        const menuVisibilityAntes   = menuPrincipalEl ? (menuPrincipalEl.style.visibility || '') : '';

        _limpiarEstilosCeldasTablero();
        try {
            if (typeof renderizar === 'function') {
                renderizar();
            }
        } catch (e) {
            console.warn('⚠️ renderizar() pre-overlay falló:', e);
        }

                // ✨ SHINY: leer esShiny del datosPokemon
        const esShinyAnim = (datosPokemon && datosPokemon.esShiny === true);

        // 🃏 Sprites estáticos tipo TIENDA (WebP, como las cartas de la
        //    tienda/colección). Si alguno faltara, se cae al GIF animado.
        const _gifFallback = (id, nombre) => {
            try {
                if (typeof getSpriteUrl === 'function') return getSpriteUrl(id, nombre, esShinyAnim);
            } catch (e) {}
            return `assets/sprites/pokemon/${esShinyAnim ? 'shiny/' : ''}${id}.gif`;
        };
        const _webpTienda = (id, nombre) => {
            try {
                if (typeof getSpriteUrlWebp === 'function') return getSpriteUrlWebp(id, nombre, esShinyAnim);
            } catch (e) {}
            return _gifFallback(id, nombre);
        };

        const spriteUrl = _webpTienda(spriteIdFinal, nombreFinal);
        const spriteUrlFallback = _gifFallback(spriteIdFinal, nombreFinal);

        let spriteUrlOriginal = null;
        let spriteUrlOriginalFallback = null;
        if (spriteIdOriginal && spriteIdOriginal !== spriteIdFinal) {
            spriteUrlOriginal = _webpTienda(spriteIdOriginal, nombreOriginal);
            spriteUrlOriginalFallback = _gifFallback(spriteIdOriginal, nombreOriginal);
        }

        const tieneSpriteOriginalValido = !!spriteUrlOriginal;
        if (!tieneSpriteOriginalValido) {
            spriteUrlOriginal = spriteUrl;
            spriteUrlOriginalFallback = spriteUrlFallback;
            console.warn('⚠️ animarEvolucionPokemon: sin sprite original distinto, flicker no visible');
        }

        const esNivel3 = (nivelFinal >= 3);

        // Marco: PLATA en 2 estrellas y DORADO BRILLANTE en 3 estrellas.
        const COLOR_MARCO_SUAVE = esNivel3
            ? '#ffe27a'
            : 'rgba(203, 213, 225, 0.95)';
        const COLOR_GLOW_1 = esNivel3
            ? 'rgba(255, 215, 64, 0.95)'
            : 'rgba(220, 230, 245, 0.9)';
        const COLOR_GLOW_2 = esNivel3
            ? 'rgba(255, 233, 140, 0.6)'
            : 'rgba(180, 200, 235, 0.5)';
        const COLOR_GLOW_3 = esNivel3
            ? 'rgba(255, 215, 64, 0.35)'
            : 'rgba(200, 220, 245, 0.35)';
        const COLOR_GLOW_BOX_INICIAL = esNivel3
            ? 'rgba(255, 215, 64, 0.65)'
            : 'rgba(220, 230, 245, 0.6)';
        const COLOR_SPRITE_GLOW_1 = esNivel3
            ? 'rgba(255, 215, 64, 1)'
            : 'rgba(220, 230, 245, 1)';
        const COLOR_SPRITE_GLOW_2 = esNivel3
            ? 'rgba(255, 233, 140, 0.6)'
            : 'rgba(200, 220, 245, 0.6)';
        const COLOR_GLOW_HALO_FONDO = esNivel3
            ? 'rgba(255, 215, 64, 0.25)'
            : 'rgba(180, 200, 235, 0.25)';
        const COLOR_ESTRELLAS = esNivel3
            ? 'rgba(255, 215, 64, 1)'
            : 'rgba(220, 230, 245, 1)';

        // 🎨 Fondo de la carta con el color del coste (igual que la tienda)
        const COSTES_EVOL_CARD = {
            1: { luz: 'rgba(200, 240, 246, 0.24)', a: '#4f6e76', b: '#354d55', c: '#1a282e' },
            2: { luz: 'rgba(160, 215, 255, 0.28)', a: '#3f78b5', b: '#2a5588', c: '#132842' },
            3: { luz: 'rgba(228, 178, 255, 0.30)', a: '#8f52b8', b: '#643689', c: '#2c173f' },
            4: { luz: 'rgba(255, 214, 176, 0.32)', a: '#d67c46', b: '#a5552c', c: '#48210f' },
            5: { luz: 'rgba(255, 242, 186, 0.38)', a: '#e3ae40', b: '#b8842a', c: '#553a0e' }
        };
        const costeEvol = Math.max(1, Math.min(5, Math.round(Number((pokemon && pokemon.coste) || (datosPokemon && datosPokemon.coste) || 1)) || 1));
        const estiloCosteEvol = COSTES_EVOL_CARD[costeEvol] || COSTES_EVOL_CARD[1];
        const fondoShopEvol = `radial-gradient(100% 70% at 50% 0%, ${estiloCosteEvol.luz}, rgba(0, 0, 0, 0) 64%), radial-gradient(95% 55% at 50% 100%, rgba(0, 0, 0, 0.38), rgba(0, 0, 0, 0) 72%), linear-gradient(168deg, ${estiloCosteEvol.a} 0%, ${estiloCosteEvol.b} 48%, ${estiloCosteEvol.c} 100%)`;

                try {
            if (typeof playSonidoEvolucionCompleta === 'function') {
                playSonidoEvolucionCompleta();
            }
        } catch (e) {}

        // 🆕 FIX: grito del Pokémon ORIGINAL al empezar la animación
        // (antes de la evolución). Suena una sola vez, junto con
        // evolution.mp3. El grito del Pokémon NUEVO suena más tarde,
        // cuando se revela (~5.6s).
        if (spriteIdOriginal && typeof playPokemonCry === 'function') {
            _later(() => {
                try {
                    playPokemonCry(spriteIdOriginal);
                } catch (e) {
                    console.warn('⚠️ No se pudo reproducir grito original:', e);
                }
            }, 500);
        }

        const overlay = document.createElement('div');
        overlay.id = 'evolucionOverlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            width: 100vw;
            height: 100vh;
            z-index: 9999999;
            display: flex;
            align-items: center;
            justify-content: center;
            /* Solo se atenua un poco el centro: el tablero sigue viendose */
            background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.15) 45%, rgba(0, 0, 0, 0) 70%);
            opacity: 0;
            pointer-events: none;
            animation: evolOverlayFadeIn 0.35s ease-out forwards;
            font-family: 'Inter', 'Segoe UI', Arial, sans-serif;
            isolation: isolate;
        `;
        document.body.appendChild(overlay);

        // 🃏 Carta con el estilo de la TIENDA: fondo del color del coste,
        //    marco plata (2★) / dorado brillante (3★), iconos de tipo/clase
        //    en círculos arriba a la izquierda, sprite estático de la tienda
        //    y banda inferior oscura con nombre + coste + ¡EVOLUCIÓN!.
        const carta = document.createElement('div');
        carta.style.cssText = `
            position: relative;
            /* Tamano FIJO y proporcional; en movil se reduce con zoom
               desde css/mobile.css para que quepa sin descuadrarse. */
            width: 280px;
            height: 350px;
            max-width: 76vw;
            box-sizing: border-box;
            padding: 0;
            border-radius: 18px;
            border: 3px solid ${COLOR_MARCO_SUAVE};
            background: ${fondoShopEvol};
            box-shadow:
                0 0 40px ${COLOR_GLOW_BOX_INICIAL},
                0 0 80px ${COLOR_GLOW_2},
                0 30px 80px rgba(0, 0, 0, 0.9),
                inset 0 0 40px rgba(0, 0, 0, 0.25);
            display: block;
            opacity: 0;
            transform: scale(0.3);
            animation: evolCardPop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s forwards;
            overflow: visible;
        `;
        overlay.appendChild(carta);

        const glowCarta = document.createElement('div');
        glowCarta.style.cssText = `
            position: absolute;
            inset: -10px;
            border-radius: 27px;
            /* Marco exterior del mismo color que el borde de la carta:
               plata en 2 estrellas y dorado en 3 estrellas. */
            border: 3px solid ${COLOR_MARCO_SUAVE};
            box-sizing: border-box;
            /* Relleno opaco con el mismo fondo de coste que la carta. */
            background: ${fondoShopEvol};
            box-shadow:
                0 0 60px ${COLOR_GLOW_1},
                0 0 120px ${COLOR_GLOW_2};
            animation: evolGlowPulse 1.2s ease-in-out infinite;
            z-index: 0;
            pointer-events: none;
        `;
        carta.appendChild(glowCarta);

        // Iconos de tipo y clase: círculos oscuros arriba a la izquierda
        // (igual que las cartas de la tienda).
        const traitsEvol = document.createElement('div');
        traitsEvol.style.cssText = `
            position: absolute;
            top: 10px;
            left: 10px;
            display: flex;
            gap: 5px;
            z-index: 6;
            pointer-events: none;
        `;
        try {
            const ponerIconoEvol = (htmlIcono) => {
                if (!htmlIcono) return;
                const circulo = document.createElement('span');
                circulo.style.cssText = 'width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:rgba(4,10,22,0.85);border:1px solid rgba(255,255,255,0.28);box-shadow:0 2px 6px rgba(0,0,0,0.5);overflow:hidden;box-sizing:border-box;flex-shrink:0;';
                circulo.innerHTML = htmlIcono;
                const im = circulo.querySelector('img');
                if (im) {
                    im.style.width = '20px';
                    im.style.height = '20px';
                    im.style.objectFit = 'contain';
                    im.style.display = 'block';
                }
                traitsEvol.appendChild(circulo);
            };
            const tiposEvol = Array.isArray(pokemon && pokemon.tipos) ? pokemon.tipos : [];
            tiposEvol.forEach(t => { try { ponerIconoEvol(getIconoTipo(t)); } catch (e) {} });
            if (pokemon && pokemon.clase) { try { ponerIconoEvol(getIconoClase(pokemon.clase)); } catch (e) {} }
        } catch (e) {}
        if (traitsEvol.childNodes.length > 0) carta.appendChild(traitsEvol);

        // Zona del sprite (parte alta de la carta, igual que en la tienda)
        const spriteWrap = document.createElement('div');
        spriteWrap.style.cssText = `
            position: absolute;
            left: 26px;
            right: 26px;
            top: 30px;
            bottom: 118px;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 3;
        `;

        const SPRITE_EVOL_ESTILO = `
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            object-fit: contain;
            filter: brightness(0) drop-shadow(0 0 18px ${COLOR_SPRITE_GLOW_1}) drop-shadow(0 0 35px ${COLOR_SPRITE_GLOW_2});
            animation: evolSiluetaTemblor 0.25s ease-in-out infinite;
            transition: opacity 0.05s ease, filter 0.4s ease;
            z-index: 10;
        `;

        const spriteOriginal = document.createElement('img');
        spriteOriginal.src = spriteUrlOriginal;
        spriteOriginal.alt = nombreOriginal || nombreFinal;
        spriteOriginal.draggable = false;
        spriteOriginal.style.cssText = SPRITE_EVOL_ESTILO + '\n            opacity: 1;';
        spriteOriginal.onerror = function() {
            if (!this.dataset.fb && spriteUrlOriginalFallback && spriteUrlOriginalFallback !== this.src) {
                this.dataset.fb = '1';
                this.src = spriteUrlOriginalFallback;
                return;
            }
            console.warn('⚠️ No se pudo cargar sprite ORIGINAL:', this.src);
            this.style.opacity = '0';
        };
        spriteWrap.appendChild(spriteOriginal);

        const spriteNuevo = document.createElement('img');
        spriteNuevo.src = spriteUrl;
        spriteNuevo.alt = nombreFinal;
        spriteNuevo.draggable = false;
        spriteNuevo.style.cssText = SPRITE_EVOL_ESTILO + '\n            opacity: 0;';
        spriteNuevo.onerror = function() {
            if (!this.dataset.fb && spriteUrlFallback && spriteUrlFallback !== this.src) {
                this.dataset.fb = '1';
                this.src = spriteUrlFallback;
                return;
            }
            console.warn('⚠️ No se pudo cargar sprite NUEVO:', this.src);
            this.style.opacity = '0';
        };
        spriteWrap.appendChild(spriteNuevo);

        carta.appendChild(spriteWrap);

        // Banda inferior oscura, como .card-pie de las cartas de la tienda
        const bandaEvol = document.createElement('div');
        bandaEvol.style.cssText = `
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            height: 104px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 8px 12px 10px;
            box-sizing: border-box;
            background: linear-gradient(180deg, rgba(6, 12, 24, 0.55), rgba(6, 12, 24, 0.94) 42%, rgba(6, 12, 24, 0.98));
            border-top: 1px solid rgba(160, 200, 255, 0.16);
            border-radius: 0 0 15px 15px;
            z-index: 5;
        `;
        carta.appendChild(bandaEvol);

        let flickerActivo = true;
        let flickerInterval = null;
        let mostrandoOriginal = true;

        function aplicarFlicker() {
            if (!spriteOriginal || !spriteNuevo) return;
            if (mostrandoOriginal) {
                spriteOriginal.style.opacity = '1';
                spriteNuevo.style.opacity = '0';
            } else {
                spriteOriginal.style.opacity = '0';
                spriteNuevo.style.opacity = '1';
            }
            const offsetX = (Math.random() - 0.5) * 6;
            const offsetY = (Math.random() - 0.5) * 6;
            spriteOriginal.style.marginLeft = offsetX + 'px';
            spriteOriginal.style.marginTop = offsetY + 'px';
            spriteNuevo.style.marginLeft = offsetX + 'px';
            spriteNuevo.style.marginTop = offsetY + 'px';
        }

        mostrandoOriginal = true;
        aplicarFlicker();

        flickerInterval = _every(() => {
            if (!flickerActivo || !spriteOriginal || !spriteNuevo || !spriteOriginal.parentNode) {
                clearInterval(flickerInterval);
                return;
            }
            mostrandoOriginal = !mostrandoOriginal;
            aplicarFlicker();
        }, 250);

        // ⏭ Saltar animación: la fusión/evolución YA está hecha; esto solo
        // acelera la parte visual. Limpia timers y sonidos pendientes.
        // Si queda poco tiempo de la cuenta atras de preparacion, no se
        // reproduce la animacion (la fusion ya esta hecha): se salta sola.
        try {
            const _prep = (typeof _raPrepFin !== 'undefined' && _raPrepFin > 0)
                ? Math.ceil((_raPrepFin - performance.now()) / 1000) : null;
            if (_prep !== null && _prep <= 3) {
                _finalizarAnimacion();
                return;
            }
        } catch (e) { }

        function _finalizarAnimacion() {
            if (_finalizado) return;
            _finalizado = true;
            flickerActivo = false;
            _clearTimers();
            try { if (typeof pararSonidoEvolucionCompleta === 'function') pararSonidoEvolucionCompleta(); } catch (e) { }
            try { if (typeof pararGritoPokemon === 'function') pararGritoPokemon(); } catch (e) { }
            _limpiarEstilosCeldasTablero();
            try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
            _restaurarContenedoresVisibles('', '', '');

            overlay.style.animation = 'evolOverlayFadeOut 0.2s ease-out forwards';
            setTimeout(() => {
                if (overlay.parentNode) overlay.remove();
                _restaurarContenedoresVisibles('', '', '');
                try { if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion(); } catch (e) { }
                resolve();
            }, 220);
        }


        // Nombre dentro de la banda inferior
        const nombreEl = document.createElement('div');
        nombreEl.textContent = nombreFinal;
        nombreEl.style.cssText = `
            font-family: 'Inter', 'Segoe UI', 'Arial Black', sans-serif;
            font-size: 1.45rem;
            font-weight: 900;
            line-height: 1.1;
            color: #ffffff;
            text-shadow:
                0 0 18px ${COLOR_ESTRELLAS.replace('1)', '0.85)')},
                0 2px 8px rgba(0, 0, 0, 0.9);
            letter-spacing: 0.5px;
            opacity: 0;
            transform: scale(0.5);
            transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            z-index: 20;
            text-align: center;
            max-width: 100%;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        `;
        bandaEvol.appendChild(nombreEl);

        // Coste con moneda (como en la tienda)
        const costeEl = document.createElement('div');
        costeEl.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            height: 24px;
            padding: 0 11px 0 5px;
            border-radius: 999px;
            background: rgba(0, 0, 0, 0.55);
            border: 1px solid rgba(251, 191, 36, 0.35);
            box-shadow: 0 0 10px rgba(251, 191, 36, 0.12);
            opacity: 0;
            transform: scale(0.5);
            transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            z-index: 20;
        `;
        costeEl.innerHTML = `<img src="assets/icons/moneda.webp" alt="💰" draggable="false" style="width:20px;height:20px;object-fit:contain;filter:drop-shadow(0 0 4px rgba(251,191,36,0.3));display:block;flex-shrink:0;"><span style="font-size:0.95rem;font-weight:900;color:#ffffff;line-height:1;">${costeEvol}</span>`;
        bandaEvol.appendChild(costeEl);

        // Estrellas arriba a la derecha (en el mismo sitio que en la tienda)
        const estrellasEl = document.createElement('div');
        estrellasEl.style.cssText = `
            position: absolute;
            top: 10px;
            right: 12px;
            display: flex;
            justify-content: center;
            align-items: center;
            opacity: 0;
            transform: scale(0.3);
            transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            z-index: 7;
            min-height: 34px;
        `;
        const estrellaImg = document.createElement('img');
        estrellaImg.src = typeof getEstrellasUrl === 'function' ? getEstrellasUrl(nivelFinal) : '';
        estrellaImg.alt = `${nivelFinal}★`;
        estrellaImg.draggable = false;
        estrellaImg.style.cssText = `
            height: 34px;
            width: auto;
            max-width: 110px;
            object-fit: contain;
            display: block;
            filter: drop-shadow(0 0 10px ${COLOR_ESTRELLAS});
            animation: evolStarPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        `;
        estrellaImg.onerror = function() { this.style.display = 'none'; };
        estrellasEl.appendChild(estrellaImg);
        carta.appendChild(estrellasEl);

        const bannerEvol = document.createElement('div');
        // La carta mantiene siempre el texto "¡EVOLUCIÓN!"; lo único
        // que cambia entre niveles es el número de estrellas.
        bannerEvol.textContent = '✨ ¡EVOLUCIÓN! ✨';
        bannerEvol.style.cssText = `
            font-family: 'Inter', 'Segoe UI', 'Arial Black', sans-serif;
            font-size: 0.7rem;
            font-weight: 900;
            color: #fbbf24;
            letter-spacing: 2px;
            line-height: 1;
            text-shadow:
                0 0 12px rgba(251, 191, 36, 0.95),
                0 2px 6px rgba(0, 0, 0, 0.9);
            opacity: 0;
            transform: translateY(8px);
            transition: opacity 0.4s ease, transform 0.4s ease;
            z-index: 20;
        `;
        bandaEvol.appendChild(bannerEvol);

        _later(() => {
            flickerActivo = false;
            clearInterval(flickerInterval);

            if (spriteOriginal) {
                spriteOriginal.style.opacity = '0';
                spriteOriginal.style.marginLeft = '0px';
                spriteOriginal.style.marginTop = '0px';
            }
            if (spriteNuevo) {
                spriteNuevo.style.opacity = '1';
                spriteNuevo.style.marginLeft = '0px';
                spriteNuevo.style.marginTop = '0px';
                spriteNuevo.style.filter = 'brightness(3) saturate(0) drop-shadow(0 0 30px rgba(255, 255, 255, 1)) drop-shadow(0 0 60px rgba(255, 255, 255, 0.7))';
                spriteNuevo.style.animation = 'evolSiluetaTemblor 0.15s ease-in-out infinite';
            }

            // Estilo evolución de Pokémon: el Pokémon se envuelve en una luz
            // blanca (sin humo).
            const humoWrap = document.createElement('div');
            humoWrap.style.cssText = `
                position: absolute;
                left: 50%;
                top: 37%;
                width: 0;
                height: 0;
                pointer-events: none;
                z-index: 26;
            `;

            // Halo blanco que envuelve al Pokémon
            const halo = document.createElement('div');
            halo.style.cssText = `
                position: absolute;
                left: -130px;
                top: -130px;
                width: 260px;
                height: 260px;
                border-radius: 50%;
                background: radial-gradient(circle,
                    rgba(255, 255, 255, 0.95) 0%,
                    rgba(255, 255, 255, 0.55) 35%,
                    rgba(255, 255, 255, 0.18) 60%,
                    transparent 78%);
                filter: blur(6px);
                animation: evolHalo 0.9s ease-out forwards;
            `;
            humoWrap.appendChild(halo);


            carta.appendChild(humoWrap);

            _later(() => {
                if (humoWrap.parentNode) humoWrap.remove();
            }, 1200);
        }, 800);

                _later(() => {
            try {
                if (typeof pararSonidoEvolucionCompleta === 'function') {
                    pararSonidoEvolucionCompleta();
                }
            } catch (e) {}

            // 🆕 FIX doble grito: aquí suena el grito del Pokémon NUEVO
            // (el evolucionado). El grito del Pokémon ORIGINAL ya sonó
            // al principio de la animación (ver más abajo, ~1.5s).
            try {
                if (typeof playGritoEvolucion === 'function') {
                    playGritoEvolucion(spriteIdFinal);
                }
            } catch (e) {
                console.error('❌ Error al reproducir grito:', e);
            }

            _later(() => {
                try {
                    if (typeof pararGritoPokemon === 'function') {
                        pararGritoPokemon();
                    }
                } catch (e) {}
                // (el sonido "evolve-completed" ya no se reproduce)
            }, 1200);

            if (spriteNuevo) {
                spriteNuevo.style.filter = `drop-shadow(0 0 25px ${COLOR_SPRITE_GLOW_1}) drop-shadow(0 0 50px ${COLOR_SPRITE_GLOW_2})`;
                spriteNuevo.style.animation = 'evolRevealPop 1s cubic-bezier(0.34, 1.56, 0.64, 1) forwards';
            }

            nombreEl.style.opacity = '1';
            nombreEl.style.transform = 'scale(1)';

            if (costeEl) {
                costeEl.style.opacity = '1';
                costeEl.style.transform = 'scale(1)';
            }

            estrellasEl.style.opacity = '1';
            estrellasEl.style.transform = 'scale(1)';

            bannerEvol.style.opacity = '1';
            bannerEvol.style.transform = 'translateY(0)';
        }, 1500);

        _later(() => {
            carta.style.transition = 'box-shadow 0.8s ease';
            carta.style.boxShadow =
                `0 0 60px ${COLOR_GLOW_1}, ` +
                `0 0 120px rgba(139, 92, 246, 0.6), ` +
                `0 30px 80px rgba(0, 0, 0, 0.9), ` +
                `inset 0 0 80px ${COLOR_GLOW_3}`;

            if (glowCarta) {
                glowCarta.style.transition = 'opacity 0.6s ease';
                glowCarta.style.opacity = '1';
            }

            if (spriteNuevo) spriteNuevo.style.transition = 'transform 0.6s ease';
            let bounce = 0;
            const bounceInterval = _every(() => {
                if (!spriteNuevo || !spriteNuevo.parentNode) {
                    clearInterval(bounceInterval);
                    return;
                }
                bounce++;
                if (bounce % 2 === 1) {
                    spriteNuevo.style.transform = 'scale(1.06)';
                } else {
                    spriteNuevo.style.transform = 'scale(1)';
                }
                if (bounce >= 4) {
                    clearInterval(bounceInterval);
                    if (spriteNuevo) spriteNuevo.style.transform = 'scale(1)';
                }
            }, 1200);
        }, 1900);

        _later(() => {
            _finalizarAnimacion();
        }, 3300);

    });
}

// ============================================================
// ===== ZACIAN =====
// ============================================================

function crearContenedoresEspeciales() {
    zacianContainer = document.getElementById('zacianContainer');
    articunoContainer = document.getElementById('articunoContainer');
}

function invocarZacian() {
    const sinergias = getSinergiasActivas();
    const hadaSinergia = sinergias.types["Hada"];
    if (!hadaSinergia) {
        zacianUnidad = null; zacianNivel = 0;
        if (zacianContainer) zacianContainer.style.display = 'none';
        return;
    }
    const bonus = hadaSinergia.bonus;
    const starLevel = bonus.zacianStar || 0;
    if (starLevel === 0) {
        zacianUnidad = null; zacianNivel = 0;
        if (zacianContainer) zacianContainer.style.display = 'none';
        return;
    }
    const ZACIAN_STATS = {
        1: { hp: 600, ataque: 80, spAttack: 30, defense: 225, spDefense: 220, attackSpeed: 0.7 },
        2: { hp: 1400, ataque: 115, spAttack: 45, defense: 225, spDefense: 220, attackSpeed: 0.85 },
        3: { hp: 3500, ataque: 185, spAttack: 70, defense: 280, spDefense: 280, attackSpeed: 1.0 }
    };
    const stats = ZACIAN_STATS[starLevel];
    const hadaCount = contarHadasEnTablero();
    const zacianPokemon = {
        id: 999, nombre: "Zacian", spriteId: 888, tipos: ["Hada"], clase: "Atacante",
        hp: stats.hp, ataque: stats.ataque, spAttack: stats.spAttack,
        defense: stats.defense, spDefense: stats.spDefense, attackSpeed: stats.attackSpeed,
        critRate: 0, critDamage: 2.0, startingEnergy: 0, energyGauge: 50, coste: 0, evolucion: null
    };
    zacianUnidad = new Unidad(zacianPokemon, starLevel, 999, 0);
    zacianUnidad.esZacian = true;
    zacianUnidad.metalClaw = bonus.metalClaw || false;
    zacianUnidad.crowned = bonus.crowned || false;
    zacianUnidad.drainCrown = bonus.drainCrown || false;
    zacianUnidad.behemothBlade = bonus.behemothBlade || false;
    zacianNivel = starLevel;
    zacianUnidad.energy = zacianUnidad.pokemon.startingEnergy || 0;
    const hadaBonus = 1 + (hadaCount * 0.05);
    zacianUnidad.bonusAttack *= hadaBonus;
    zacianUnidad.bonusSpAttack *= hadaBonus;
    zacianUnidad.bonusHp *= hadaBonus;
    zacianUnidad.actualizarStats();
    zacianUnidad.hp = zacianUnidad.maxHp;
    mostrarZacianUI();
    addConsoleMessage(`🎀 ¡Zacian ${starLevel}★ invocado!`, 'fusion');
    if (typeof playPokemonCry === 'function') playPokemonCry(888);
}

function mostrarZacianUI() {
    if (!zacianContainer || !zacianUnidad) return;
    zacianContainer.innerHTML = '';
    zacianContainer.style.display = 'none';
}

function actualizarBarrasZacian() {}

// ============================================================
// ===== ARTICUNO =====
// ============================================================

function initUnidadesVirtuales() {
    if (!window.unidadesVirtuales) window.unidadesVirtuales = [];
}

initUnidadesVirtuales();

let _articunoTiempoRealInicio = null;
let _articunoEsperandoCombate = true;
let _articunoYaUsoVentisca = false;
let _articunoPendiente = false;

function debeAparecerArticuno() {
    const sinergias = getSinergiasActivas();
    const hieloSinergia = sinergias.types["Hielo"];
    return hieloSinergia && hieloSinergia.bonus && hieloSinergia.bonus.articunoBlizzard;
}

function quitarArticunoDelTablero() {
    if (!window.unidadesVirtuales) return;
    const idx = window.unidadesVirtuales.findIndex(u => u && u.esArticuno);
    if (idx !== -1) window.unidadesVirtuales.splice(idx, 1);
}

function invocarArticuno() {
    const sinergias = getSinergiasActivas();
    const hieloSinergia = sinergias.types["Hielo"];
    if (!hieloSinergia || !hieloSinergia.bonus.articunoBlizzard) {
        quitarArticunoDelTablero();
        articunoUnidad = null; articunoVisible = false;
        if (articunoContainer) articunoContainer.style.display = 'none';
        return;
    }
    if (articunoUnidad && articunoVisible) return;
    if (window.unidadesVirtuales && window.unidadesVirtuales.some(u => u && u.esArticuno)) return;
    if (_articunoYaUsoVentisca) return;
    const articunoPokemon = {
        id: 144, nombre: "Articuno", spriteId: 144, tipos: ["Hielo", "Volador"], clase: "At. Especial",
        rol: "backline", hp: 1, ataque: 1, spAttack: 1, defense: 1, spDefense: 1, attackSpeed: 0,
        critRate: 0, critDamage: 1.0, startingEnergy: 0, energyGauge: 100000, coste: 0, evolucion: null, esEspecial: true
    };
    articunoUnidad = new Unidad(articunoPokemon, 1, 144, 0);
    articunoUnidad.esArticuno = true;
    articunoUnidad.esVirtual = true;
    articunoUnidad.noRecibirDaño = true;
    articunoUnidad.noAtacar = true;
    articunoUnidad.equipo = 'player';
    articunoUnidad.hp = 1; articunoUnidad.maxHp = 1;
    if (!window.unidadesVirtuales) window.unidadesVirtuales = [];
    window.unidadesVirtuales.push(articunoUnidad);
    articunoVisible = true; articunoTimer = 0; articunoActivado = false;
    _articunoTiempoRealInicio = null; _articunoEsperandoCombate = true;
    addConsoleMessage(`❄️ ¡Articuno aparece!`, 'fusion');
    if (typeof playPokemonCry === 'function') playPokemonCry(144);
    // ❄️ Ventisca CONTINUA mientras Articuno esté en combate.
    if (typeof mostrarVentiscaHieloPersistente === 'function') mostrarVentiscaHieloPersistente();
    // Durante el combate NO repintamos la preparación: se coloca una carta
    // flotante de Articuno sobre la casilla donde aparecía antes.
    if (typeof combatiendo !== 'undefined' && combatiendo) {
        if (typeof mostrarArticunoEnCasilla === 'function') mostrarArticunoEnCasilla();
    } else if (typeof renderizar === 'function') {
        renderizar();
    }
    mostrarArticunoUI();
}

function mostrarArticunoUI() {
    if (!articunoContainer || !articunoUnidad) return;
    try {
        const tiempoRestante = Math.max(0, 10 - articunoTimer);
        const porcentaje = Math.min(100, Math.floor((articunoTimer / 10) * 100));
        let textoEstado = '', textoBadge = '';
        if (articunoActivado) { textoEstado = '✅ ¡VENTISCA LANZADA!'; textoBadge = '✅ LISTO'; }
        else if (_articunoEsperandoCombate) { textoEstado = '⚔️ Esperando al combate...'; textoBadge = '⏳ 0%'; }
        else { textoEstado = `⏳ Preparando... ${tiempoRestante.toFixed(1)}s`; textoBadge = `${porcentaje}%`; }
        articunoContainer.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:4px 0;"><div style="text-align:left;"><strong style="color:#00ccff;font-size:0.75rem;">❄️ Articuno</strong><div style="font-size:0.55rem;color:#93c5fd;">${textoEstado}</div></div><div style="font-size:0.5rem;color:#00ccff;background:rgba(0,200,255,0.15);padding:2px 10px;border-radius:10px;border:1px solid rgba(0,200,255,0.2);">${textoBadge}</div></div>`;
        articunoContainer.style.display = 'block';
    } catch (e) {}
}

function iniciarTimerArticuno() {
    // ❄️ Articuno ya NO aparece en preparación: se invoca a los 10s de combate.
    if (typeof debeAparecerArticuno === 'function' && !debeAparecerArticuno()) return;
    if (_articunoYaUsoVentisca) return;
    // Por si quedara una invocación de una ronda anterior
    if (articunoUnidad && articunoVisible) {
        quitarArticunoDelTablero();
        articunoUnidad = null;
        articunoVisible = false;
    }
    _articunoTiempoRealInicio = performance.now();
    _articunoEsperandoCombate = false;
    articunoTimer = 0;
    _articunoPendiente = true;
}

function actualizarArticunoTimer() {
    if (!_articunoPendiente || _articunoYaUsoVentisca) return;
    if (_articunoEsperandoCombate || _articunoTiempoRealInicio === null) return;
    const ahora = performance.now();
    articunoTimer = (ahora - _articunoTiempoRealInicio) / 1000;
    if (articunoTimer >= 10) {
        _articunoPendiente = false;
        aparecerArticunoYVentisca();
    }
}

// A los 10s: aparece Articuno (con su ventisca de aparición), usa Blizzard
// y se marcha. El daño de Blizzard se resuelve en lanzarVentisca().
function aparecerArticunoYVentisca() {
    if (_articunoYaUsoVentisca) return;
    invocarArticuno();
    if (!articunoUnidad) return; // por si se perdió la sinergia
    _articunoEsperandoCombate = false;
    if (typeof mostrarArticunoUI === 'function') mostrarArticunoUI();
    setTimeout(() => { lanzarVentisca(); }, 750);
}

function lanzarVentisca() {
    if (articunoActivado) return;
    articunoActivado = true; _articunoYaUsoVentisca = true;
    if (typeof mostrarArticunoUI === 'function') mostrarArticunoUI();
    addConsoleMessage(`❄️ ¡ARTICUNO usa VENTISCA!`, 'battle');
    if (typeof mostrarVentiscaHielo === 'function') mostrarVentiscaHielo({ intensidad: 'ataque' });
    // 🆕 En combate hay que golpear a los clones vivos (window.rivales),
    // no a las unidades de preparación de enemyBoard.
    const objetivosVentisca = (window.rivales && window.rivales.length) ? window.rivales : enemyBoard;
    for (const enemy of objetivosVentisca) {
        if (enemy && !enemy.muerto && enemy.hp > 0) {
            let damage = Math.floor(enemy.maxHp * 0.25) + Math.floor(enemy.hp * 0.08);
            enemy.hp = Math.max(0, enemy.hp - damage);
            enemy.damageTaken = (enemy.damageTaken || 0) + damage;
            enemy.frozen = true;
            enemy.frozenRealInicio = performance.now();
            enemy.frozenDuracion = 3; enemy.frozenTimer = 3;
            if (typeof actualizarCopiaEstadisticas === 'function') actualizarCopiaEstadisticas(enemy, 'damageTaken', damage);
            let pos = (typeof obtenerPosicionUnidadActual === 'function')
                ? obtenerPosicionUnidadActual(enemy)
                : obtenerPosicionUnidad('enemy', 0);
            if (pos && pos.elemento) {
                mostrarEfectoImpacto(pos.x, pos.y, false, true);
                mostrarNumeroDaño(pos.x, pos.y, damage, false);
                actualizarBarraVida(pos.elemento, enemy.hp, enemy.maxHp);
            }
            if (enemy.hp <= 0) {
                enemy.muerto = true;
                if (pos && pos.elemento && typeof ocultarUnidadMuerta === 'function') ocultarUnidadMuerta(pos.elemento);
            }
        }
    }
    setTimeout(() => {
        quitarArticunoDelTablero();
        articunoUnidad = null; articunoVisible = false; articunoActivado = false;
        articunoTimer = 0; _articunoTiempoRealInicio = null; _articunoEsperandoCombate = true;
        if (articunoContainer) articunoContainer.style.display = 'none';
        // La carta de Articuno se queda hasta el final del combate/celebración.
        if (typeof combatiendo !== 'undefined' && combatiendo) {
            // No repintar la preparación durante el combate
            if (typeof renderizarCombate === 'function') renderizarCombate();
        } else if (typeof renderizar === 'function') {
            renderizar();
        }
    }, 2000);
}

function resetArticunoAlTerminarCombate() {
    // Reset COMPLETO: se llama al empezar cada combate y al reiniciar partida.
    // Antes solo limpiaba la unidad si no había lanzado Ventisca, pero
    // `_articunoYaUsoVentisca` se quedaba en true para siempre y Articuno
    // no volvía a aparecer en combates/partidas siguientes.
    quitarArticunoDelTablero();
    articunoUnidad = null;
    articunoVisible = false;
    articunoTimer = 0;
    articunoActivado = false;
    _articunoTiempoRealInicio = null;
    _articunoEsperandoCombate = true;
    _articunoYaUsoVentisca = false;
    _articunoPendiente = false;
    if (articunoContainer) articunoContainer.style.display = 'none';
    if (typeof ocultarArticunoEnCasilla === 'function') ocultarArticunoEnCasilla();
    if (typeof ocultarVentiscaHieloPersistente === 'function') ocultarVentiscaHieloPersistente();
}

// ============================================================
// 🛡️ EXPONER GLOBALMENTE
// ============================================================

window.invocarArticuno = invocarArticuno;
window.quitarArticunoDelTablero = quitarArticunoDelTablero;
window.actualizarArticunoTimer = actualizarArticunoTimer;
window.lanzarVentisca = lanzarVentisca;
window.aparecerArticunoYVentisca = aparecerArticunoYVentisca;
window.mostrarVentiscaHielo = mostrarVentiscaHielo;
window.mostrarVentiscaHieloPersistente = mostrarVentiscaHieloPersistente;
window.ocultarVentiscaHieloPersistente = ocultarVentiscaHieloPersistente;
window.resetArticunoAlTerminarCombate = resetArticunoAlTerminarCombate;
window.iniciarTimerArticuno = iniciarTimerArticuno;
window.COLOR_DANO_FISICO = COLOR_DANO_FISICO;
window.COLOR_DANO_FISICO_CRIT = COLOR_DANO_FISICO_CRIT;
window.COLOR_DANO_FISICO_TITULO = COLOR_DANO_FISICO_TITULO;
window.COLOR_DANO_ESPECIAL = COLOR_DANO_ESPECIAL;
window.COLOR_DANO_ESPECIAL_CLARO = COLOR_DANO_ESPECIAL_CLARO;
window.COLOR_DANO_ESCUDO = COLOR_DANO_ESCUDO;
window.mostrarProyectilBasico = mostrarProyectilBasico;
window.CONFIGURACION_PROYECTILES = CONFIGURACION_PROYECTILES;
window.SVG_PROYECTILES = SVG_PROYECTILES;
window.playSonidoProyectilBasico = playSonidoProyectilBasico;
window.playSonidoGolpeMelee = playSonidoGolpeMelee;
window.mostrarNumeroDaño = mostrarNumeroDaño;
window.mostrarNumeroCuracion = mostrarNumeroCuracion;
window.crearFlashImpacto = crearFlashImpacto;
// 🌪️ VFX del Remolino de Volador 4: giro de viento sobre la casilla golpeada.
function mostrarRemolinoVolador(elemento) {
    if (!elemento) return;
    try {
        const vfx = document.createElement('div');
        vfx.className = 'vfx-remolino';
        elemento.appendChild(vfx);
        setTimeout(() => { if (vfx.parentNode) vfx.remove(); }, 900);
    } catch (e) { }
}
window.mostrarRemolinoVolador = mostrarRemolinoVolador;
window.mostrarAnimacionSubidaEstrella = mostrarAnimacionSubidaEstrella;
window.animarEvolucionPokemon = animarEvolucionPokemon;
window.animarKnockbackGolpe = animarKnockbackGolpe;
window.screenShake = screenShake;
window.efectoFaintDesaparicion = efectoFaintDesaparicion;
window.efectoRecogidaPokeball = efectoRecogidaPokeball;

// ============================================================
// 🪙 MONEDA CAYENDO AL CONTADOR DE ORO DEL BOTÓN DE LA TIENDA
// ------------------------------------------------------------
// Al terminar la ronda y ganar oro, una o varias monedas del juego
// caen desde arriba sobre el número de oro del botón TIENDA y el
// número da un pequeño pulso. Solo en PC (>= 1101 px de ancho).
// ============================================================
function animarMonedaTienda(cantidad) {
    try {
        // Solo escritorio: en móvil el botón es un círculo en la esquina.
        if (!(window.innerWidth >= 1101)) return;
        const btn = document.getElementById('btnAbrirTiendaAccion');
        const oroEl = document.getElementById('tiendaOroBtn');
        if (!btn || !oroEl) return;
        if (getComputedStyle(btn).display === 'none') return;
        // 🎯 La moneda cae sobre el SÍMBOLO del oro (la moneda del botón),
        //    no sobre el número.
        const objetivo = btn.querySelector('.btn-tienda-gem') || oroEl;
        const r = objetivo.getBoundingClientRect();
        if (!r || r.width <= 0 || r.height <= 0) return;

        // 🪙 Siempre caen varias monedas (mínimo 2), hasta 5 si el oro es alto
        const n = Number(cantidad) || 1;
        const cuantas = Math.max(2, Math.min(5, Math.round(n / 3) || 2));
        for (let i = 0; i < cuantas; i++) {
            const moneda = document.createElement('img');
            moneda.src = 'assets/icons/moneda.webp';
            moneda.alt = '';
            moneda.draggable = false;
            moneda.className = 'moneda-cae-tienda';
            // Un pelín de abanico para que se vean las monedas al caer
            const desvio = (i - (cuantas - 1) / 2) * 3;
            moneda.style.left = (r.left + r.width / 2 + desvio).toFixed(1) + 'px';
            moneda.style.top = (r.top + r.height / 2).toFixed(1) + 'px';
            moneda.style.animationDelay = (i * 0.11).toFixed(2) + 's';
            document.body.appendChild(moneda);
            const vida = 1000 + i * 140;
            setTimeout(() => { if (moneda.parentNode) moneda.remove(); }, vida);
        }

        // El número del oro da un pulso al recibir la moneda
        oroEl.classList.remove('oro-tienda-pulso');
        void oroEl.offsetWidth;
        oroEl.classList.add('oro-tienda-pulso');
        setTimeout(() => oroEl.classList.remove('oro-tienda-pulso'), 850);
    } catch (e) { }
}
window.animarMonedaTienda = animarMonedaTienda;
