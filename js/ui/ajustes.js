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

    // ESC cierra
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && ajustesAbiertos) {
            cerrarAjustes();
            e.preventDefault();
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
    // Volver al menú principal
    // ============================================================
    if (btnVolverMenu) {
        btnVolverMenu.addEventListener('click', function (e) {
            e.stopPropagation();
            volverAlMenuDesdeAjustes();
        });
    }

    console.log('✅ Ajustes inicializados');
}

// ============================================================
// ABRIR / CERRAR
// ============================================================
function abrirAjustes() {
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
    if (!confirm('¿Seguro que quieres volver al menú principal? Perderás el progreso de la partida actual.')) {
        return;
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
