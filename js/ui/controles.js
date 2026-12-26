// ============================================================
// CONTROLES / ATAJOS DE TECLADO (configurables)
// ============================================================
// Cada accion tiene una tecla por defecto y el jugador puede
// cambiarla desde Ajustes > Controles. Se guarda en localStorage.
// ============================================================

const ATAJOS_DEFECTO = {
    xp: 'e',        // comprar +4 XP
    tienda: 'b',    // abrir/cerrar tienda
    reroll: 'r',    // refrescar tienda
    datos: 'd',     // panel de datos
    combatir: 'c',  // combatir (creativo/historia)
    ajustes: 'escape' // abrir / cerrar Ajustes
};

const ATAJOS_INFO = [
    {
        id: 'xp', icono: '⬆️',
        es: { nombre: 'Añadir +4 XP', desc: 'Sube de nivel al instante' },
        en: { nombre: 'Add +4 XP', desc: 'Level up instantly' }
    },
    {
        id: 'tienda', icono: '🛒',
        es: { nombre: 'Abrir / cerrar tienda', desc: 'También con la tecla T' },
        en: { nombre: 'Open / close shop', desc: 'Also with the T key' }
    },
    {
        id: 'reroll', icono: '🔄',
        es: { nombre: 'Refrescar tienda', desc: 'Solo con la tienda abierta' },
        en: { nombre: 'Reroll shop', desc: 'Only with the shop open' }
    },
    {
        id: 'datos', icono: '📊',
        es: { nombre: 'Panel de datos', desc: 'Estadísticas de la partida' },
        en: { nombre: 'Stats panel', desc: 'Match statistics' }
    },
    {
        id: 'combatir', icono: '⚔️',
        es: { nombre: 'Combatir', desc: 'Modo creativo' },
        en: { nombre: 'Fight', desc: 'Creative mode' }
    },
    {
        id: 'ajustes', icono: '⚙️',
        es: { nombre: 'Abrir / cerrar ajustes', desc: 'Pausa la partida al abrirse' },
        en: { nombre: 'Open / close settings', desc: 'Pauses the match when opened' }
    }
];

const ATAJOS_KEY_STORE = 'pktft_atajos';

// Teclas que NO se pueden asignar (navegacion del navegador etc.)
const ATAJOS_RESERVADAS = ['tab', 'f5', 'f11', 'f12', 'contextmenu'];

function _atajosCargar() {
    const out = Object.assign({}, ATAJOS_DEFECTO);
    try {
        const raw = localStorage.getItem(ATAJOS_KEY_STORE);
        if (raw) {
            const obj = JSON.parse(raw);
            Object.keys(out).forEach(k => {
                if (obj && typeof obj[k] === 'string' && obj[k]) out[k] = obj[k];
            });
            // Migración: el antiguo atajo 'cerrar' pasa a ser 'ajustes'
            if (obj && !obj.ajustes && typeof obj.cerrar === 'string' && obj.cerrar) {
                out.ajustes = obj.cerrar;
            }
        }
    } catch (e) { }
    return out;
}

function _atajosGuardar(obj) {
    try { localStorage.setItem(ATAJOS_KEY_STORE, JSON.stringify(obj)); } catch (e) { }
}

window.atajos = _atajosCargar();

// Devuelve la tecla asignada a una accion
window.teclaAtajo = function (accion) {
    return (window.atajos && window.atajos[accion]) || ATAJOS_DEFECTO[accion] || '';
};

// Comprueba si el evento corresponde a la accion
window.atajoCoincide = function (e, accion) {
    const t = window.teclaAtajo(accion);
    if (!t) return false;
    const key = (e.key || '').toLowerCase();
    if (key === t) return true;
    // la tienda mantiene el atajo extra T
    if (accion === 'tienda' && key === 't') return true;
    return false;
};

// Cambia la tecla de una accion. Devuelve true si se aplicó.
window.cambiarAtajo = function (accion, tecla) {
    if (!accion || !tecla) return false;
    const t = String(tecla).toLowerCase();
    if (ATAJOS_RESERVADAS.includes(t)) return false;
    // no permitir repetir tecla en otra accion
    const repetida = Object.keys(window.atajos || {}).find(k => k !== accion && window.atajos[k] === t);
    if (repetida) return false;
    window.atajos[accion] = t;
    _atajosGuardar(window.atajos);
    if (typeof window.actualizarTeclasEnPantalla === 'function') window.actualizarTeclasEnPantalla();
    return true;
};

window.restablecerAtajos = function () {
    window.atajos = Object.assign({}, ATAJOS_DEFECTO);
    _atajosGuardar(window.atajos);
    if (typeof window.actualizarTeclasEnPantalla === 'function') window.actualizarTeclasEnPantalla();
};

// Tecla legible ("escape" -> "ESC", " " -> "ESPACIO")
window.teclaBonita = function (t) {
    if (!t) return '—';
    const mapa = { escape: 'ESC', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', ' ': 'ESPACIO' };
    if (mapa[t]) return mapa[t];
    return t.length === 1 ? t.toUpperCase() : t.toUpperCase();
};

// ============================================================
// ACTUALIZAR LAS PISTAS DE TECLA EN LOS BOTONES DE PARTIDA
// ============================================================
// Los botones del HUD y la tienda muestran la tecla en .key-hint
// y en su title. Al cambiar un atajo en Ajustes se refrescan aquí.
window.actualizarTeclasEnPantalla = function () {
    const esEn = (window.idiomaJuego === 'en');

    // 1) Pistas visibles (.key-hint con data-atajo)
    document.querySelectorAll('.key-hint[data-atajo]').forEach(function (el) {
        const accion = el.getAttribute('data-atajo');
        const bonita = window.teclaBonita(window.teclaAtajo(accion));
        el.textContent = bonita;
        el.title = (esEn ? 'Shortcut: ' : 'Atajo: ') + bonita;
    });

    // 2) Títulos de los botones que mencionan la tecla
    const tkXp = window.teclaBonita(window.teclaAtajo('xp'));
    const tkTienda = window.teclaBonita(window.teclaAtajo('tienda'));
    const tkReroll = window.teclaBonita(window.teclaAtajo('reroll'));
    const tkDatos = window.teclaBonita(window.teclaAtajo('datos'));
    const tkCombatir = window.teclaBonita(window.teclaAtajo('combatir'));

    const btnExp = document.getElementById('btnAdelantarNivel');
    if (btnExp) {
        btnExp.title = esEn
            ? ('Add +4 EXP for 4 gold (' + tkXp + ')')
            : ('Añadir +4 EXP por 4 de oro (' + tkXp + ')');
    }
    // El tooltip del botón de XP lo gestiona previewSubirNivel.js: refrescarlo
    // para que su texto use la tecla nueva.
    if (typeof window.actualizarBotonExpNivelMaximo === 'function') {
        try { window.actualizarBotonExpNivelMaximo(); } catch (e) { }
    }

    const btnTienda = document.getElementById('btnAbrirTiendaAccion');
    if (btnTienda) {
        const tituloTienda = esEn
            ? ('Open/close shop (' + tkTienda + ')')
            : ('Abrir/cerrar tienda (' + tkTienda + ')');
        btnTienda.dataset.titleBase = tituloTienda;
        // Si está en modo objetos o espía, su título lo gestiona tiendaOverlay.js;
        // actualizamos la base para que al volver a la tienda normal use la tecla nueva.
        if (!btnTienda.classList.contains('btn-modo-objetos') && !document.body.classList.contains('modo-espia')) {
            btnTienda.title = tituloTienda;
        }
    }

    const btnCombatir = document.getElementById('btnCombatirFijo');
    if (btnCombatir) {
        btnCombatir.title = esEn
            ? ('Fight (' + tkCombatir + ')')
            : ('Combatir (' + tkCombatir + ')');
    }

    const btnReroll = document.getElementById('btnRefrescarTienda');
    if (btnReroll) {
        const esTitulo = 'Cambiar la tienda (' + tkReroll + ') - 2 oro';
        const enTitulo = 'Reroll shop (' + tkReroll + ') - 2 gold';
        btnReroll.setAttribute('data-es-titulo', esTitulo);
        btnReroll.setAttribute('data-en-titulo', enTitulo);
        btnReroll.title = esEn ? enTitulo : esTitulo;
    }

    const btnDatos = document.getElementById('btnPostCombate');
    if (btnDatos) {
        btnDatos.title = esEn
            ? ('Combat data (' + tkDatos + ')')
            : ('Datos de combate (' + tkDatos + ')');
    }

    // 🟡 Refrescar la etiqueta/chevrón del botón de tienda (CERRAR/TIENDA)
    //    tras aplicar un cambio de idioma o teclas.
    if (typeof window.actualizarEstadoBotonTienda === 'function') {
        try { window.actualizarEstadoBotonTienda(); } catch (e) { }
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
        if (typeof window.actualizarTeclasEnPantalla === 'function') window.actualizarTeclasEnPantalla();
    });
} else {
    setTimeout(function () {
        if (typeof window.actualizarTeclasEnPantalla === 'function') window.actualizarTeclasEnPantalla();
    }, 0);
}

// ============================================================
// PINTAR LA LISTA DE CONTROLES EN AJUSTES
// ============================================================
window.renderizarControlesAjustes = function () {
    const cont = document.getElementById('ajListaControles');
    if (!cont) return;
    const esIngles = (window.idiomaJuego === 'en');
    cont.innerHTML = ATAJOS_INFO.map(a => {
        const t = window.teclaAtajo(a.id);
        const info = esIngles ? a.en : a.es;
        return '<div class="aj-ctrl" data-accion="' + a.id + '">' +
            '<span class="aj-ctrl-ico">' + a.icono + '</span>' +
            '<span class="aj-ctrl-txt"><b>' + info.nombre + '</b><small>' + info.desc + '</small></span>' +
            '<button type="button" class="aj-tecla" data-accion="' + a.id + '">' + window.teclaBonita(t) + '</button>' +
            '</div>';
    }).join('');

    cont.querySelectorAll('.aj-tecla').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            _escucharTecla(btn);
        });
    });
};

let _teclaEsperando = null;

function _escucharTecla(boton) {
    if (_teclaEsperando) {
        _teclaEsperando.classList.remove('esperando');
        _teclaEsperando.textContent = window.teclaBonita(window.teclaAtajo(_teclaEsperando.getAttribute('data-accion')));
    }
    _teclaEsperando = boton;
    boton.classList.add('esperando');
    boton.textContent = '…';
}

document.addEventListener('keydown', function (e) {
    if (!_teclaEsperando) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const accion = _teclaEsperando.getAttribute('data-accion');
    const tecla = (e.key || '').toLowerCase();
    if (tecla === 'escape') {
        // Escape cancela la captura (no la asigna)
        _teclaEsperando.classList.remove('esperando');
        _teclaEsperando.textContent = window.teclaBonita(window.teclaAtajo(accion));
        _teclaEsperando = null;
        return;
    }
    const ok = window.cambiarAtajo(accion, tecla);
    _teclaEsperando.classList.remove('esperando');
    if (ok) {
        _teclaEsperando.textContent = window.teclaBonita(window.teclaAtajo(accion));
        if (typeof addConsoleMessage === 'function') {
            addConsoleMessage('⌨️ Tecla cambiada: ' + window.teclaBonita(window.teclaAtajo(accion)), 'info');
        }
    } else {
        _teclaEsperando.textContent = '…';
        _teclaEsperando.classList.add('error');
        setTimeout(() => { if (_teclaEsperando) _teclaEsperando.classList.remove('error'); }, 700);
    }
    _teclaEsperando = null;
}, true);


// ============================================================
// IDIOMA GLOBAL (es / en) - se aplica a todo el documento
// ============================================================
window.idiomaJuego = (function () {
    try { return localStorage.getItem('pktft_idioma') || 'es'; } catch (e) { return 'es'; }
})();

window.aplicarIdiomaGlobal = function () {
    const lang = (window.idiomaJuego === 'en') ? 'en' : 'es';
    try { document.documentElement.setAttribute('lang', lang); } catch (e) { }
    document.querySelectorAll('[data-es][data-en]').forEach(function (el) {
        const txt = el.getAttribute(lang === 'en' ? 'data-en' : 'data-es');
        if (txt !== null && txt !== undefined) el.innerHTML = txt;
    });
    // Titulos (atributo title) traducibles
    document.querySelectorAll('[data-es-titulo][data-en-titulo]').forEach(function (el) {
        const txt = el.getAttribute(lang === 'en' ? 'data-en-titulo' : 'data-es-titulo');
        if (txt !== null && txt !== undefined) el.setAttribute('title', txt);
    });
    // Placeholders traducibles
    document.querySelectorAll('[data-es-placeholder][data-en-placeholder]').forEach(function (el) {
        const txt = el.getAttribute(lang === 'en' ? 'data-en-placeholder' : 'data-es-placeholder');
        if (txt !== null && txt !== undefined) el.setAttribute('placeholder', txt);
    });
    // Etiquetas de <optgroup> traducibles
    document.querySelectorAll('[data-es-label][data-en-label]').forEach(function (el) {
        const txt = el.getAttribute(lang === 'en' ? 'data-en-label' : 'data-es-label');
        if (txt !== null && txt !== undefined) el.setAttribute('label', txt);
    });
    const sel = document.getElementById('ajIdioma');
    if (sel && sel.value !== lang) sel.value = lang;
    if (typeof renderizarControlesAjustes === 'function') renderizarControlesAjustes();
    if (typeof window.actualizarTeclasEnPantalla === 'function') window.actualizarTeclasEnPantalla();
    // Textos dinamicos del menu (vista de seleccion de modo) y aviso de rotacion
    if (typeof window._refrescarTextosMenu === 'function') {
        try { window._refrescarTextosMenu(); } catch (e) { }
    }
    if (typeof window._refrescarTextosRotacion === 'function') {
        try { window._refrescarTextosRotacion(); } catch (e) { }
    }

    // Titulos dinamicos de resultado
    try {
        const r = document.getElementById('resultText');
        if (r) {
            const esVic = (r.textContent || '').toUpperCase().indexOf('VICTORIA') >= 0 || (r.textContent || '').toUpperCase().indexOf('VICTORY') >= 0;
            r.textContent = esVic
                ? ((window.idiomaJuego === 'en') ? 'VICTORY!' : '¡VICTORIA!')
                : ((window.idiomaJuego === 'en') ? 'DEFEAT!' : '¡DERROTA!');
        }
        const go = document.getElementById('gameOverTitulo');
        if (go) {
            const t = (go.textContent || '').toUpperCase();
            if (t.indexOf('VICTORIA') >= 0 || t.indexOf('VICTORY') >= 0) {
                go.textContent = (window.idiomaJuego === 'en') ? '🏆 TOTAL VICTORY!' : '🏆 ¡VICTORIA TOTAL!';
            }
        }
    } catch (e) { }

    // Si estamos dentro de la partida, repintar para que los textos
    // generados por JS (sinergias, tablero, etc.) salgan en el idioma nuevo
    try {
        const juego = document.getElementById('juegoContainer');
        if (juego && juego.style.display !== 'none') {
            if (typeof renderizar === 'function') renderizar();
            if (typeof actualizarSinergiasUI === 'function') actualizarSinergiasUI();
            if (typeof renderizarLinajeJugador === 'function') renderizarLinajeJugador();
        }
    } catch (e) { }
};

window.definirIdioma = function (lang) {
    window.idiomaJuego = (lang === 'en') ? 'en' : 'es';
    try { localStorage.setItem('pktft_idioma', window.idiomaJuego); } catch (e) { }
    window.aplicarIdiomaGlobal();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { window.aplicarIdiomaGlobal(); });
} else {
    window.aplicarIdiomaGlobal();
}


// Devuelve el texto segun el idioma activo: tJuego('Hola', 'Hello')
window.tJuego = function (es, en) {
    return (window.idiomaJuego === 'en') ? (en || es) : es;
};

window.esIngles = function () { return window.idiomaJuego === 'en'; };


// ============================================================
// TRADUCCION DE TIPOS Y CLASES (cartas y panel de sinergias)
// ============================================================
const TIPOS_EN = {
    'Acero': 'Steel', 'Agua': 'Water', 'Dragón': 'Dragon', 'Eevee': 'Eevee',
    'Eléctrico': 'Electric', 'Fantasma': 'Ghost', 'Fuego': 'Fire', 'Hada': 'Fairy',
    'Hielo': 'Ice', 'Lucha': 'Fighting', 'Normal': 'Normal', 'Planta': 'Grass',
    'Psíquico': 'Psychic', 'Roca': 'Rock', 'Siniestro': 'Dark', 'Veneno': 'Poison',
    'Volador': 'Flying'
};

const CLASES_EN = {
    'At. Especial': 'Sp. Attacker', 'Ofensivo': 'Attacker', 'Auxiliar': 'Support',
    'Defensor': 'Defender', 'Equilibrado': 'Balanced', 'Movimiento': 'Mobility', 'Ágil': 'Agile'
};

window.tTipo = function (n) {
    if (window.idiomaJuego !== 'en') return n;
    return TIPOS_EN[n] || n;
};

window.tClase = function (n) {
    if (window.idiomaJuego !== 'en') return n;
    return CLASES_EN[n] || n;
};

// Traduce el nombre de una sinergia, sea tipo o clase
window.tSinergia = function (n) {
    if (window.idiomaJuego !== 'en') return n;
    return TIPOS_EN[n] || CLASES_EN[n] || n;
};

