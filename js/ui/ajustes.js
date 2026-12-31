// ============================================================
// UI - AJUSTES (⚙️)
// ============================================================
// Modal de ajustes con:
//   - Slider de volumen de música
//   - Slider de volumen de efectos
//   - Botón "Volver al menú principal"
//
// Los volúmenes se aplican en tiempo real y se guardan en
// localStorage para que persistan entre partidas.
// ============================================================

// ============================================================
// ESTADO
// ============================================================
let ajustesAbiertos = false;

// Valores por defecto
const VOLUMEN_MUSICA_DEFAULT = 50;
const VOLUMEN_EFECTOS_DEFAULT = 50;
const VOLUMEN_POKEMON_DEFAULT = 50;

// ============================================================
// PREFERENCIAS DE LA PESTAÑA JUEGO
// ============================================================
const AJ_PREF_PAUSAR = 'pktft_pausarAjustes';
const AJ_PREF_COORDENADAS = 'pktft_mostrarCoordenadas';
const AJ_PREF_NOMBRES_TABLERO = 'pktft_mostrarNombresTablero';
const AJ_PREF_LINEAS_TABLERO = 'pktft_mostrarCasillasTablero';
const AJ_PREF_CONFIRMAR = 'pktft_confirmarAbandonar';
const AJ_PREF_CALIDAD = 'pktft_calidadGrafica';
const AJ_PREF_RESOLUCION = 'pktft_resolucion';
const AJ_PREF_FPS = 'pktft_mostrarFps';
const AJ_PREF_PARTICULAS = 'pktft_efectosParticulas';

function _ajLeerBool(key, def) {
    try {
        const v = localStorage.getItem(key);
        return v === null ? def : v === '1';
    } catch (e) { return def; }
}
function _ajGuardarBool(key, on) {
    try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) { }
}
function _ajLeerTexto(key, def) {
    try {
        const v = localStorage.getItem(key);
        return v === null ? def : v;
    } catch (e) { return def; }
}
function _ajGuardarTexto(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { }
}

// Estado global de pausa (lo consultan rondaAuto.js y combatir.js)
window._pausaJuego = window._pausaJuego || { activa: false, inicio: 0, total: 0 };
window.pausaJuegoTotal = function () {
    const p = window._pausaJuego;
    if (!p) return 0;
    return (p.total || 0) + (p.activa ? (performance.now() - p.inicio) : 0);
};
function activarPausaJuego() {
    if (window._ajustesPausarPartida === false) return;
    // 🌐 En partidas online no es posible pausar (el rival sigue jugando)
    if (window._modoOnline === true) return;
    const p = window._pausaJuego;
    if (!p || p.activa) return;
    p.activa = true;
    p.inicio = performance.now();
    try { if (typeof window.pausarPrepAuto === 'function') window.pausarPrepAuto(); } catch (e) { }
}
function desactivarPausaJuego() {
    const p = window._pausaJuego;
    if (!p || !p.activa) return;
    p.total = (p.total || 0) + (performance.now() - p.inicio);
    p.activa = false;
    p.inicio = 0;
    try { if (typeof window.reanudarPrepAuto === 'function') window.reanudarPrepAuto(); } catch (e) { }
}
window.activarPausaJuego = activarPausaJuego;
window.desactivarPausaJuego = desactivarPausaJuego;

function _ajAplicarCoordenadas(mostrar) {
    try { document.body.classList.toggle('sin-coordenadas', !mostrar); } catch (e) { }
}

function _ajAplicarNombresTablero(mostrar) {
    try { document.body.classList.toggle('sin-nombres-tablero', !mostrar); } catch (e) { }
}
function _ajAplicarLineasTablero(mostrar) {
    try { document.body.classList.toggle('sin-lineas-tablero', !mostrar); } catch (e) { }
}

// 🎨 Gráficos: calidad (Alta / Media / Baja) — Baja equivale a Modo rendimiento
function _ajAplicarCalidad(nivel, guardar) {
    nivel = (nivel === 'media' || nivel === 'baja') ? nivel : 'alta';
    const bajarRendimiento = (nivel === 'baja');
    try {
        if (window.modoRendimiento && typeof window.modoRendimiento.activar === 'function' && typeof window.modoRendimiento.estado === 'function') {
            if (window.modoRendimiento.estado() !== bajarRendimiento) {
                window.modoRendimiento.activar(bajarRendimiento);
            }
        }
    } catch (e) { }
    try { document.body.classList.toggle('calidad-media', nivel === 'media'); } catch (e) { }
    try {
        const sel = document.getElementById('ajCalidadGrafica');
        if (sel && sel.value !== nivel) sel.value = nivel;
    } catch (e) { }
    if (guardar !== false) _ajGuardarTexto(AJ_PREF_CALIDAD, nivel);
    window._ajCalidadGrafica = nivel;
}

// 🖥️ Resolución: escala el renderizado de los efectos (canvas) a la resolución
//    elegida, sin cambiar el tamaño de la interfaz (evita romper el layout).
function _ajAplicarResolucion(valor) {
    let factor = 1;
    try {
        if (valor && valor !== 'auto') {
            const w = parseFloat(String(valor).split('x')[0]);
            const nativa = (window.screen && window.screen.width) || window.innerWidth || 1920;
            if (w && nativa) factor = Math.max(0.5, Math.min(1, w / nativa));
        }
    } catch (e) { factor = 1; }
    window._resolucionRenderFactor = factor;
    // Avisar a los canvas de efectos para que recalculen su tamaño interno
    try { window.dispatchEvent(new Event('resize')); } catch (e) { }
}

// 📈 Contador de FPS
function _ajAplicarFps(mostrar) {
    let el = document.getElementById('ajFpsContador');
    if (!mostrar) {
        if (window._ajFpsRaf) {
            try { cancelAnimationFrame(window._ajFpsRaf); } catch (e) { }
            window._ajFpsRaf = 0;
        }
        if (el) el.remove();
        return;
    }
    if (!el) {
        el = document.createElement('div');
        el.id = 'ajFpsContador';
        el.setAttribute('aria-hidden', 'true');
        el.textContent = '-- FPS';
        document.body.appendChild(el);
    }
    if (window._ajFpsRaf) return;
    let frames = 0;
    let ultimo = performance.now();
    const loop = function (now) {
        frames++;
        if (now - ultimo >= 500) {
            const fps = Math.round(frames * 1000 / (now - ultimo));
            const e = document.getElementById('ajFpsContador');
            if (e) {
                e.textContent = fps + ' FPS';
                e.style.color = fps >= 50 ? '#4ade80' : (fps >= 30 ? '#fbbf24' : '#f87171');
            }
            frames = 0;
            ultimo = now;
        }
        if (document.getElementById('ajFpsContador')) {
            window._ajFpsRaf = requestAnimationFrame(loop);
        } else {
            window._ajFpsRaf = 0;
        }
    };
    window._ajFpsRaf = requestAnimationFrame(loop);
}

// ✨ Efectos de partículas
function _ajAplicarParticulas(activar) {
    try { document.body.classList.toggle('sin-particulas', !activar); } catch (e) { }
}

// 🌐 En partidas online el interruptor de pausa queda deshabilitado
function _ajActualizarPausaOnlineUI() {
    const enOnline = (window._modoOnline === true);
    const esEn = (window.idiomaJuego === 'en');
    const btn = document.getElementById('btnPausarAjustes');
    const desc = document.getElementById('ajPausarDesc');
    if (btn) {
        btn.disabled = enOnline;
        btn.classList.toggle('aj-switch-disabled', enOnline);
        btn.title = enOnline
            ? (esEn ? 'Not available in online matches' : 'No disponible en partidas online')
            : (esEn ? 'Pause when opening settings' : 'Pausar al abrir ajustes');
    }
    if (desc) {
        if (enOnline) {
            desc.setAttribute('data-es', 'No disponible en partidas online.');
            desc.setAttribute('data-en', 'Not available in online matches.');
            desc.textContent = esEn ? 'Not available in online matches.' : 'No disponible en partidas online.';
        } else {
            desc.setAttribute('data-es', 'Pausa la partida automáticamente al abrir este menú.');
            desc.setAttribute('data-en', 'Automatically pauses the match when opening this menu.');
            desc.textContent = esEn ? 'Automatically pauses the match when opening this menu.' : 'Pausa la partida automáticamente al abrir este menú.';
        }
    }
}
window._ajActualizarPausaOnlineUI = _ajActualizarPausaOnlineUI;

if (typeof window._ajustesPausarPartida === 'undefined') {
    window._ajustesPausarPartida = _ajLeerBool(AJ_PREF_PAUSAR, true);
}
if (typeof window._ajustesConfirmarAbandonar === 'undefined') {
    window._ajustesConfirmarAbandonar = _ajLeerBool(AJ_PREF_CONFIRMAR, true);
}
_ajAplicarCoordenadas(_ajLeerBool(AJ_PREF_COORDENADAS, false));
_ajAplicarNombresTablero(_ajLeerBool(AJ_PREF_NOMBRES_TABLERO, true));
_ajAplicarLineasTablero(_ajLeerBool(AJ_PREF_LINEAS_TABLERO, true));
_ajAplicarParticulas(_ajLeerBool(AJ_PREF_PARTICULAS, true));
_ajAplicarResolucion(_ajLeerTexto(AJ_PREF_RESOLUCION, 'auto'));

// ============================================================
// INICIALIZAR
// ============================================================
function initAjustes() {
    console.log('⚙️ Inicializando ajustes...');

    const overlay = document.getElementById('ajustesOverlay');
    const btnAjustes = document.getElementById('btnAjustes');
    const btnCerrar = document.getElementById('btnCerrarAjustes');
    const btnVolverMenu = document.getElementById('btnVolverMenuAjustes');
    const sliderMusica = document.getElementById('sliderVolumenMusica');
    const sliderEfectos = document.getElementById('sliderVolumenEfectos');
    const sliderPokemon = document.getElementById('sliderVolumenPokemon');
    const valorMusica = document.getElementById('valorVolumenMusica');
    const valorEfectos = document.getElementById('valorVolumenEfectos');
    const valorPokemon = document.getElementById('valorVolumenPokemon');

    if (!overlay || !btnAjustes || !sliderMusica || !sliderEfectos) {
        console.warn('⚠️ ajustes.js: faltan elementos en el DOM');
        return;
    }

    // ============================================================
    // Cargar volúmenes guardados
    // ============================================================
    let volMusica = VOLUMEN_MUSICA_DEFAULT;
    let volEfectos = VOLUMEN_EFECTOS_DEFAULT;
    let volPokemon = VOLUMEN_POKEMON_DEFAULT;

    try {
        const m = localStorage.getItem('volumenMusica');
        if (m !== null && !isNaN(parseFloat(m))) volMusica = parseFloat(m);
        const e = localStorage.getItem('volumenEfectos');
        if (e !== null && !isNaN(parseFloat(e))) volEfectos = parseFloat(e);
        const p = localStorage.getItem('volumenPokemon');
        if (p !== null && !isNaN(parseFloat(p))) volPokemon = parseFloat(p);
    } catch (err) {}

    sliderMusica.value = volMusica;
    sliderEfectos.value = volEfectos;
    valorMusica.textContent = volMusica + '%';
    valorEfectos.textContent = volEfectos + '%';
    if (sliderPokemon) sliderPokemon.value = volPokemon;
    if (valorPokemon) valorPokemon.textContent = volPokemon + '%';

    // Aplicar al audio
    aplicarVolumenMusica(volMusica);
    aplicarVolumenEfectos(volEfectos);
    aplicarVolumenPokemon(volPokemon);

    // ============================================================
    // Abrir / cerrar
    // ============================================================
    btnAjustes.addEventListener('click', function (e) {
        e.stopPropagation();
        abrirAjustes();
    });

    if (btnCerrar) {
        btnCerrar.addEventListener('click', function (e) {
            e.stopPropagation();
            cerrarAjustes();
        });
    }

    // Click fuera del modal cierra
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
            cerrarAjustes();
        }
    });

    // Atajo configurable: abrir / cerrar Ajustes (Escape por defecto)
    document.addEventListener('keydown', function (e) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        // No interferir mientras se está capturando una tecla en Controles
        if (document.querySelector('#ajListaControles .aj-tecla.esperando')) return;
        // Tampoco durante la pantalla de bienvenida
        if (document.querySelector('.bienvenida-overlay')) return;
        const coincide = (typeof window.atajoCoincide === 'function')
            ? window.atajoCoincide(e, 'ajustes')
            : (e.key === 'Escape');
        if (!coincide) return;
        if (ajustesAbiertos) {
            e.preventDefault();
            cerrarAjustes();
        } else {
            e.preventDefault();
            abrirAjustes();
        }
    });

    // ============================================================
    // Sliders
    // ============================================================
    sliderMusica.addEventListener('input', function () {
        const val = parseInt(this.value, 10);
        valorMusica.textContent = val + '%';
        aplicarVolumenMusica(val);
        try { localStorage.setItem('volumenMusica', val); } catch (err) {}
    });

    sliderEfectos.addEventListener('input', function () {
        const val = parseInt(this.value, 10);
        valorEfectos.textContent = val + '%';
        aplicarVolumenEfectos(val);
        try { localStorage.setItem('volumenEfectos', val); } catch (err) {}
    });

    if (sliderPokemon) {
        sliderPokemon.addEventListener('input', function () {
            const val = parseInt(this.value, 10);
            if (valorPokemon) valorPokemon.textContent = val + '%';
            aplicarVolumenPokemon(val);
            try { localStorage.setItem('volumenPokemon', val); } catch (err) {}
        });
    }

    // ============================================================
    // Sliders: relleno dorado + botones - / +
    // ============================================================
    const paresSlider = [
        { slider: sliderMusica, valor: valorMusica },
        { slider: sliderEfectos, valor: valorEfectos },
        { slider: sliderPokemon, valor: valorPokemon }
    ].filter(function (p) { return !!p.slider; });

    function sincronizarSlider(slider) {
        const val = Math.max(0, Math.min(100, parseInt(slider.value, 10) || 0));
        slider.style.setProperty('--aj-pct', val + '%');
        const ctrl = slider.closest('.aj-slider-ctrl');
        if (!ctrl) return;
        ctrl.querySelectorAll('.aj-step-btn').forEach(function (b) {
            const step = parseInt(b.getAttribute('data-step'), 10) || 0;
            b.disabled = (step < 0 && val <= 0) || (step > 0 && val >= 100);
        });
    }

    paresSlider.forEach(function (par) {
        par.slider.addEventListener('input', function () { sincronizarSlider(par.slider); });
        sincronizarSlider(par.slider);
    });

    document.querySelectorAll('#ajustesOverlay .aj-step-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            const slider = document.getElementById(btn.getAttribute('data-slider'));
            if (!slider) return;
            const step = parseInt(btn.getAttribute('data-step'), 10) || 0;
            const actual = parseInt(slider.value, 10) || 0;
            const nuevo = Math.max(0, Math.min(100, actual + step));
            if (nuevo === actual) return;
            slider.value = nuevo;
            // Reutiliza los listeners de 'input' para aplicar y guardar el volumen
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            if (typeof playButtonSound === 'function') playButtonSound();
        });
    });

    // ============================================================
    // Interruptores de la pestaña Juego
    // ============================================================
    function conectarSwitchJuego(id, valorInicial, alCambiar) {
        const btn = document.getElementById(id);
        if (!btn) return;
        const pintar = function (on) {
            btn.classList.toggle('on', !!on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
        };
        pintar(valorInicial);
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            const on = !btn.classList.contains('on');
            pintar(on);
            if (typeof playButtonSound === 'function') playButtonSound();
            try { alCambiar(on); } catch (err) { }
        });
    }

    conectarSwitchJuego('btnPausarAjustes', _ajLeerBool(AJ_PREF_PAUSAR, true), function (on) {
        _ajGuardarBool(AJ_PREF_PAUSAR, on);
        window._ajustesPausarPartida = on;
        if (!on) desactivarPausaJuego();
    });

    const mostrarCoordInicial = _ajLeerBool(AJ_PREF_COORDENADAS, false);
    _ajAplicarCoordenadas(mostrarCoordInicial);
    conectarSwitchJuego('btnMostrarCoordenadas', mostrarCoordInicial, function (on) {
        _ajGuardarBool(AJ_PREF_COORDENADAS, on);
        _ajAplicarCoordenadas(on);
    });

    const nombresInicial = _ajLeerBool(AJ_PREF_NOMBRES_TABLERO, true);
    _ajAplicarNombresTablero(nombresInicial);
    conectarSwitchJuego('btnMostrarNombresTablero', nombresInicial, function (on) {
        _ajGuardarBool(AJ_PREF_NOMBRES_TABLERO, on);
        _ajAplicarNombresTablero(on);
    });
    const lineasInicial = _ajLeerBool(AJ_PREF_LINEAS_TABLERO, true);
    _ajAplicarLineasTablero(lineasInicial);
    conectarSwitchJuego('btnMostrarCasillasTablero', lineasInicial, function (on) {
        _ajGuardarBool(AJ_PREF_LINEAS_TABLERO, on);
        _ajAplicarLineasTablero(on);
    });

    conectarSwitchJuego('btnConfirmarAbandonar', _ajLeerBool(AJ_PREF_CONFIRMAR, true), function (on) {
        _ajGuardarBool(AJ_PREF_CONFIRMAR, on);
        window._ajustesConfirmarAbandonar = on;
    });

    // ============================================================
    // Gráficos: calidad, resolución, FPS y partículas
    // ============================================================
    const selCalidad = document.getElementById('ajCalidadGrafica');
    const selResolucion = document.getElementById('ajResolucion');

    let calidadInicial = _ajLeerTexto(AJ_PREF_CALIDAD, null);
    if (!calidadInicial) {
        calidadInicial = (window.modoRendimiento && typeof window.modoRendimiento.estado === 'function' && window.modoRendimiento.estado()) ? 'baja' : 'alta';
    }
    if (selCalidad) {
        selCalidad.value = calidadInicial;
        selCalidad.addEventListener('change', function () {
            _ajAplicarCalidad(selCalidad.value, true);
            if (typeof playButtonSound === 'function') playButtonSound();
        });
    }
    _ajAplicarCalidad(calidadInicial, false);

    // Mantener sincronizados Calidad gráfica y Modo rendimiento
    const btnRendimiento = document.getElementById('btnGraficosLigeros');
    if (btnRendimiento) {
        btnRendimiento.addEventListener('click', function () {
            setTimeout(function () {
                const on = document.body.classList.contains('graficos-ligeros');
                if (on) {
                    _ajAplicarCalidad('baja', true);
                } else if (window._ajCalidadGrafica === 'baja') {
                    _ajAplicarCalidad('alta', true);
                }
            }, 0);
        });
    }

    if (selResolucion) {
        const resInicial = _ajLeerTexto(AJ_PREF_RESOLUCION, 'auto');
        selResolucion.value = resInicial;
        _ajAplicarResolucion(resInicial);
        selResolucion.addEventListener('change', function () {
            _ajGuardarTexto(AJ_PREF_RESOLUCION, selResolucion.value);
            _ajAplicarResolucion(selResolucion.value);
            if (typeof playButtonSound === 'function') playButtonSound();
        });
    }

    const fpsInicial = _ajLeerBool(AJ_PREF_FPS, false);
    _ajAplicarFps(fpsInicial);
    conectarSwitchJuego('btnMostrarFps', fpsInicial, function (on) {
        _ajGuardarBool(AJ_PREF_FPS, on);
        _ajAplicarFps(on);
    });

    const selAreas = document.getElementById('ajAreasMovimientos');
    if (selAreas && window.movAreas) {
        selAreas.value = window.movAreas.modo();
        selAreas.addEventListener('change', function () {
            window.movAreas.cambiar(selAreas.value);
            if (typeof playButtonSound === 'function') playButtonSound();
        });
    }

    const particulasInicial = _ajLeerBool(AJ_PREF_PARTICULAS, true);
    _ajAplicarParticulas(particulasInicial);
    conectarSwitchJuego('btnEfectosParticulas', particulasInicial, function (on) {
        _ajGuardarBool(AJ_PREF_PARTICULAS, on);
        _ajAplicarParticulas(on);
    });

    // Versión real del servidor si está disponible (si no, queda la del HTML)
    const ajVersion = document.getElementById('ajVersion');
    if (ajVersion && location.protocol !== 'file:') {
        try {
            fetch('/api/version', { cache: 'no-store' })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d && d.version) ajVersion.textContent = 'Versión ' + d.version + ' · ALPHA';
                })
                .catch(function () { });
        } catch (e) { }
    }

    // ============================================================
    // Volver al menú principal
    // ============================================================
    if (btnVolverMenu) {
        btnVolverMenu.addEventListener('click', function (e) {
            e.stopPropagation();
            volverAlMenuDesdeAjustes();
        });
    }

    _ajActualizarPausaOnlineUI();

    console.log('✅ Ajustes inicializados');
}

// ============================================================
// ABRIR / CERRAR
// ============================================================
function abrirAjustes() {
    const selAreas = document.getElementById('ajAreasMovimientos');
    if (selAreas && window.movAreas) selAreas.value = window.movAreas.modo();
    const overlay = document.getElementById('ajustesOverlay');
    if (!overlay) return;

    // Cerrar otros modales si están abiertos
    if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta) {
        if (typeof cerrarTienda === 'function') cerrarTienda();
    }
    if (typeof cartaAbierta !== 'undefined' && cartaAbierta) {
        if (typeof cerrarCarta === 'function') cerrarCarta();
    }
    if (typeof panelDatosCombateAbierto !== 'undefined' && panelDatosCombateAbierto) {
        if (typeof cerrarPanelDatosCombate === 'function') cerrarPanelDatosCombate();
    }
    if (typeof cartaSinergiaAbierta !== 'undefined' && cartaSinergiaAbierta) {
        if (typeof cerrarCartaSinergia === 'function') cerrarCartaSinergia();
    }

    ajustesAbiertos = true;
    overlay.style.display = 'flex';

    // ⏸️ Pausar la partida mientras Ajustes está abierto (si está activado)
    //    (en online no se pausa y el interruptor se muestra deshabilitado)
    _ajActualizarPausaOnlineUI();
    activarPausaJuego();

    // 🔊 Al abrir Ajustes se muestra primero la pestaña de Sonido
    if (typeof window.ajustesActivarPestana === 'function') {
        window.ajustesActivarPestana('sonido');
    }

    if (typeof playButtonSound === 'function') playButtonSound();
}

function cerrarAjustes() {
    const overlay = document.getElementById('ajustesOverlay');
    if (!overlay) return;
    ajustesAbiertos = false;
    overlay.style.display = 'none';
    // ▶️ Reanudar la partida si estaba pausada por Ajustes
    desactivarPausaJuego();
}

// ============================================================
// APLICAR VOLÚMENES
// ============================================================
// La música de preparación (fondoPreparacionAudio) está en main.js
// Los efectos (uiAudioCache, combateAudioActual, etc.) también.
// Aquí tocamos las variables globales que existan.

function aplicarVolumenMusica(porcentaje) {
    // Factor de escala: el slider marca más de lo que suena.
    //   Slider 50% → volumen real 0.05 (el slider sigue en 50)
    //   Slider 100% → volumen real 0.10
    // 🎚️ Bajado a la mitad (antes 0.20): la música sonaba demasiado alta.
    const FACTOR_MUSICA = 0.10;
    const volSlider = Math.max(0, Math.min(1, porcentaje / 100));
    const vol = volSlider * FACTOR_MUSICA;

    // Música de preparación
    if (typeof fondoPreparacionAudio !== 'undefined' && fondoPreparacionAudio) {
        fondoPreparacionAudio.volume = vol;
    }

    // Música de evolución (si suena)
    if (typeof _evolucionAudioActual !== 'undefined' && _evolucionAudioActual) {
        _evolucionAudioActual.volume = vol * 0.9;
    }

    // Música de VICTORIA / DERROTA (también es música de ronda)
    const volResultado = Math.min(1, vol * 1.5);
    if (typeof _victoriaAudioActual !== 'undefined' && _victoriaAudioActual) {
        _victoriaAudioActual.volume = volResultado;
    }
    if (typeof _derrotaAudioActual !== 'undefined' && _derrotaAudioActual) {
        _derrotaAudioActual.volume = volResultado;
    }

    // 🆕 Música de combate (combate.mp3)
    //    Aquí el factor 0.18 ya está incluido en el volumen base
    if (typeof combateAudioActual !== 'undefined' && combateAudioActual) {
        combateAudioActual.volume = vol * 0.9;
    }

    // 🆕 También el audio cacheado de combate (normal y FINAL)
    if (typeof uiAudioCache !== 'undefined' && uiAudioCache && typeof CONFIG !== 'undefined' && CONFIG.UI_SOUND_URL) {
        ['combate.mp3', 'combate-final.mp3'].forEach(function (nombre) {
            const urlCombate = CONFIG.UI_SOUND_URL + nombre;
            if (uiAudioCache[urlCombate]) uiAudioCache[urlCombate].volume = vol * 0.9;
        });
    }

    // Guardar el volumen real (no el del slider) para futuros audios
    window._volumenMusicaActual = vol;
    window._volumenMusicaSlider = volSlider;
}

// 🐾 Sonidos de Pokémon (cries): slider propio e independiente de efectos.
function aplicarVolumenPokemon(porcentaje) {
    const volSlider = Math.max(0, Math.min(1, porcentaje / 100));
    // Mismo criterio que la música: el slider marca más de lo que suena.
    //   Slider 50% → volumen real 0.10 (el slider sigue mostrando 50)
    //   Slider 100% → volumen real 0.20
    const vol = volSlider * 0.20;
    window._volumenPokemonActual = vol;
    window._volumenPokemonSlider = volSlider;

    // Actualizar en vivo los cries ya cacheados
    try {
        if (typeof audioCache !== 'undefined' && audioCache && typeof CONFIG !== 'undefined') {
            const base = CONFIG.CRY_BASE_URL || '';
            for (const url in audioCache) {
                if (base && url.indexOf(base) === 0 && audioCache[url] && audioCache[url].volume !== undefined) {
                    audioCache[url].volume = vol;
                }
            }
        }
    } catch (e) { }
}

function aplicarVolumenEfectos(porcentaje) {
    // Mismo criterio que la música y los cries: 50% → 0.10 real
    // (el slider sigue mostrando 50) y 100% → 0.20.
    const vol = Math.max(0, Math.min(1, porcentaje / 100)) * 0.20;

        // Audios de UI ya cacheados
    if (typeof uiAudioCache !== 'undefined' && uiAudioCache) {
        // 🆕 Excluir las músicas de combate (las controla el slider de música)
        const urlsCombate = (typeof CONFIG !== 'undefined' && CONFIG.UI_SOUND_URL)
            ? [CONFIG.UI_SOUND_URL + 'combate.mp3', CONFIG.UI_SOUND_URL + 'combate-final.mp3']
            : [];

        for (let url in uiAudioCache) {
            if (urlsCombate.indexOf(url) !== -1) continue;  // 🆕 saltar la música de combate

            if (uiAudioCache[url] && uiAudioCache[url].volume !== undefined) {
                if (uiAudioCache[url].volume > 0) {
                    uiAudioCache[url].volume = vol;
                }
            }
        }
    }

        // Audios de movimientos cacheados
    if (typeof movimientoAudioCache !== 'undefined' && movimientoAudioCache) {
        for (let url in movimientoAudioCache) {
            if (movimientoAudioCache[url] && movimientoAudioCache[url].volume !== undefined) {
                if (movimientoAudioCache[url].volume > 0) {
                    movimientoAudioCache[url].volume = vol * 0.4;
                }
            }
        }
    }

    // Guardar el volumen para futuros audios de efectos
    window._volumenEfectosActual = vol;
}

// ============================================================
// VOLVER AL MENÚ PRINCIPAL (Vista de Tarjetas)
// ============================================================
function volverAlMenuDesdeAjustes() {
    if (window._ajustesConfirmarAbandonar !== false) {
        if (!confirm('¿Seguro que quieres volver al menú principal? Perderás el progreso de la partida actual.')) {
            return;
        }
    }

    cerrarAjustes();
    window._pantallaFinalAbierta = false;

    const menu = document.getElementById('menuPrincipal');
    const juego = document.getElementById('juegoContainer');

    if (menu) menu.style.display = 'flex';
    if (juego) juego.style.display = 'none';

    // Cerrar el Perfil si estaba abierto (para que no restaure su vista encima)
    try {
        if (window.PerfilUsuario && document.getElementById('vistaPerfil') &&
            document.getElementById('vistaPerfil').classList.contains('activa')) {
            window.PerfilUsuario.cerrar();
        }
    } catch (e) { }

    // 🆕 Forzar la vista de MENÚ PRINCIPAL (portada), dejando una sola vista activa
    document.querySelectorAll('#menuPrincipal .menu-vista').forEach(function (v) { v.classList.remove('activa'); });
    const vistaMenu = document.getElementById('vistaMenu');
    if (vistaMenu) vistaMenu.classList.add('activa');
    document.body.classList.remove('mi-modos', 'modo-1j', 'pr-modo', 'cs-modo', 'us-modo', 'se-modo', 'se-espera');

    if (typeof detenerCronometroPartida === 'function') {
        detenerCronometroPartida();
    }

    // 🛑 Terminar la partida en curso: parar la cuenta atrás de preparación
    // (para que no siga en segundo plano ni lance combates) y registrarla
    // como abandonada antes de reiniciar el estado.
    try { if (typeof window.pararPrepAuto === 'function') window.pararPrepAuto(); } catch (e) { }
    try { if (typeof window.upMarcarAbandonada === 'function') window.upMarcarAbandonada(); } catch (e) { }

    if (typeof reiniciarJuego === 'function') {
        // Solo limpiar estado: no preparar una partida nueva al salir al menú.
        reiniciarJuego({ soloLimpiar: true });
    }

    // 🗺️ Restaurar el fondo del menú a un mapa desbloqueado
    if (window.LogrosUI && typeof LogrosUI.actualizarMapSelector === 'function') {
        LogrosUI.actualizarMapSelector();
    }

    if (typeof resetMusicaPreparacion === 'function') {
    resetMusicaPreparacion();
} else if (typeof pausarFondoPreparacion === 'function') {
    pausarFondoPreparacion();
}
}

// ============================================================
// EXPONER GLOBALMENTE
// ============================================================
window.initAjustes = initAjustes;
window.abrirAjustes = abrirAjustes;
window.cerrarAjustes = cerrarAjustes;
window.aplicarVolumenMusica = aplicarVolumenMusica;
window.aplicarVolumenEfectos = aplicarVolumenEfectos;

// ============================================================
// AUTO-INIT
// ============================================================
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(initAjustes, 100);
} else {
    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(initAjustes, 100);
    });
}

    // ============================================================
    // PESTANAS DEL PANEL (Juego / Graficos / Sonido)
    // ============================================================
    (function conectarPestanasAjustes() {
        try {
            const tabs = document.querySelectorAll('#ajustesOverlay .aj-tab');
            const paneles = document.querySelectorAll('#ajustesOverlay .aj-panel');
            if (!tabs.length || !paneles.length) return;
            const activar = function (id) {
                tabs.forEach(t => t.classList.toggle('activo', t.getAttribute('data-aj') === id));
                paneles.forEach(p => p.classList.toggle('activo', p.getAttribute('data-aj-panel') === id));
                // El botón de restablecer controles solo se muestra en la pestaña Controles
                const btnReset = document.getElementById('btnResetAtajos');
                if (btnReset) btnReset.style.display = (id === 'controles') ? '' : 'none';
            };
            // Exponer para poder abrir siempre en Sonido
            window.ajustesActivarPestana = activar;
            tabs.forEach(t => {
                t.addEventListener('click', function (e) {
                    e.preventDefault();
                    activar(t.getAttribute('data-aj'));
                });
            });
            activar('sonido');
        } catch (e) { }
    })();

    // Botones espejo de la pestana Graficos
    (function espejosAjustes() {
        try {
            const bGraficos2 = document.getElementById('btnGraficosLigeros2');
            if (bGraficos2) {
                bGraficos2.addEventListener('click', function (e) {
                    e.preventDefault();
                    const b1 = document.getElementById('btnGraficosLigeros');
                    if (b1) b1.click();
                });
            }
            const bFull2 = document.getElementById('btnPantallaCompleta2');
            if (bFull2) {
                bFull2.addEventListener('click', function (e) {
                    e.preventDefault();
                    const b1 = document.getElementById('btnPantallaCompleta');
                    if (b1) b1.click();
                });
            }
        } catch (e) { }
    })();

    // ============================================================
    // IDIOMA (es / en) + CONTROLES
    // ============================================================
    (function idiomaYControles() {
        const KEY_IDIOMA = 'pktft_idioma';

        function leerIdioma() {
            try { return localStorage.getItem(KEY_IDIOMA) || 'es'; } catch (e) { return 'es'; }
        }

        window.idiomaJuego = leerIdioma();

        function aplicarIdioma() {
            if (typeof aplicarIdiomaGlobal === 'function') {
                aplicarIdiomaGlobal();
                return;
            }
            const lang = window.idiomaJuego || 'es';
            try { document.documentElement.setAttribute('lang', lang); } catch (e) { }
        }

        const sel = document.getElementById('ajIdioma');
        if (sel) {
            sel.addEventListener('change', function () {
                if (typeof definirIdioma === 'function') {
                    definirIdioma(sel.value);
                } else {
                    window.idiomaJuego = sel.value === 'en' ? 'en' : 'es';
                    try { localStorage.setItem(KEY_IDIOMA, window.idiomaJuego); } catch (e) { }
                    aplicarIdioma();
                }
            });
        }

        const btnReset = document.getElementById('btnResetAtajos');
        if (btnReset) {
            btnReset.addEventListener('click', function (e) {
                e.preventDefault();
                if (typeof restablecerAtajos === 'function') restablecerAtajos();
                if (typeof renderizarControlesAjustes === 'function') renderizarControlesAjustes();
                if (typeof addConsoleMessage === 'function') {
                    addConsoleMessage('⌨️ Controles restablecidos', 'info');
                }
            });
        }

        // al abrir ajustes se repinta todo con el idioma actual
        document.querySelectorAll('#btnAjustesMenu, #btnAjustesMenuSeleccion, #btnAjustesMenuPerfil, #btnAjustesMenuPokedex, #btnAjustesMenuDetalle, #btnAjustes, #miBtnAjustesInicio').forEach(b => {
            b.addEventListener('click', function () { setTimeout(aplicarIdioma, 30); });
        });

        setTimeout(aplicarIdioma, 0);
    })();
