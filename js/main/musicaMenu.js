// ============================================================
// 🎵 MÚSICA DEL MENÚ PRINCIPAL
// ------------------------------------------------------------
// Pista instrumental en bucle para la portada. El archivo se busca
// en assets/sounds/ui/menu.ogg y, si no existe, menu.mp3.
// (Si no hay archivo, no pasa nada: el juego funciona igual, en silencio.)
//
// · Respeta el slider de volumen de música (Ajustes → Música).
// · Fade-in suave al empezar y al volver al menú.
// · Se pausa al entrar en una partida y se reanuda al volver.
// ============================================================
(function () {
    'use strict';

    const ARCHIVOS = ['menu.ogg', 'menu.mp3', 'menu.m4a'];
    const FACTOR_VOLUMEN = 0.18;   // igual que el resto de músicas del juego
    const FADE_MS = 1200;

    let audio = null;
    let indiceArchivo = 0;
    let activo = false;            // pista cargada y sonando (o intentándolo)
    let enPartida = false;
    let fadeTimer = null;
    let intentadoArrancar = false;

    function baseUrl() {
        try {
            if (typeof CONFIG !== 'undefined' && CONFIG.UI_SOUND_URL) return CONFIG.UI_SOUND_URL;
        } catch (e) { }
        return 'assets/sounds/ui/';
    }

    // Volumen real (0..1) según el slider guardado
    function volumenObjetivo() {
        let pct = 50;
        try {
            const g = localStorage.getItem('volumenMusica');
            if (g !== null && g !== undefined && g !== '') pct = Number(g);
        } catch (e) { }
        if (typeof window._volumenMusicaSlider === 'number') pct = window._volumenMusicaSlider;
        if (isNaN(pct)) pct = 50;
        return Math.max(0, Math.min(1, pct / 100)) * FACTOR_VOLUMEN;
    }

    function limpiarFade() {
        if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    }

    function fadeA(destino, ms) {
        if (!audio) return;
        limpiarFade();
        const desde = audio.volume;
        const pasos = Math.max(1, Math.round((ms || FADE_MS) / 40));
        let i = 0;
        fadeTimer = setInterval(function () {
            i++;
            const v = desde + (destino - desde) * (i / pasos);
            try { audio.volume = Math.max(0, Math.min(1, v)); } catch (e) { }
            if (i >= pasos) limpiarFade();
        }, 40);
    }

    function crearAudio() {
        if (audio) return audio;
        try {
            const src = baseUrl() + ARCHIVOS[indiceArchivo];
            audio = new Audio(src);
            audio.loop = true;
            audio.preload = 'auto';
            audio.volume = 0;
            audio.addEventListener('error', function () {
                // Probar el siguiente formato; si no hay ninguno, silencio
                indiceArchivo++;
                audio = null;
                if (indiceArchivo < ARCHIVOS.length) crearAudio();
            });
        } catch (e) {
            audio = null;
        }
        return audio;
    }

    function debeSonar() {
        if (enPartida) return false;
        try {
            const juego = document.getElementById('juegoContainer');
            if (juego && getComputedStyle(juego).display !== 'none') return false;
        } catch (e) { }
        return true;
    }

    function arrancar() {
        if (!debeSonar()) return;
        const a = crearAudio();
        if (!a) return;
        if (!a.paused) { actualizarVolumen(); return; }
        try { a.volume = 0; } catch (e) { }
        a.play().then(function () {
            activo = true;
            fadeA(volumenObjetivo(), FADE_MS);
        }).catch(function () {
            // Autoplay bloqueado: se reintenta en el primer clic/tecla
            activo = false;
        });
    }

    function pausar() {
        if (!audio) return;
        try { audio.pause(); } catch (e) { }
        activo = false;
    }

    function actualizarVolumen() {
        if (!audio) return;
        const v = volumenObjetivo();
        if (audio.paused) return;
        try { audio.volume = v; } catch (e) { }
    }

    // Al volver al menú desde una partida
    function reanudar() {
        enPartida = false;
        arrancar();
    }

    function entrarPartida() {
        enPartida = true;
        pausar();
    }

    // Primer gesto del usuario (los navegadores no dejan sonar solos)
    function primerGesto() {
        if (intentadoArrancar) return;
        intentadoArrancar = true;
        arrancar();
    }

    function init() {
        ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
            window.addEventListener(ev, primerGesto, { once: false, passive: true });
        });

        // Slider de volumen de música (Ajustes)
        try {
            const slider = document.getElementById('sliderVolumenMusica');
            if (slider) {
                slider.addEventListener('input', function () { actualizarVolumen(); });
                slider.addEventListener('change', function () { actualizarVolumen(); });
            }
        } catch (e) { }

        // Pausar al entrar en partida y reanudar al salir (observando el contenedor)
        try {
            const juego = document.getElementById('juegoContainer');
            if (juego && !juego.__musicObs) {
                juego.__musicObs = true;
                new MutationObserver(function () {
                    const visible = getComputedStyle(juego).display !== 'none';
                    if (visible) entrarPartida(); else reanudar();
                }).observe(juego, { attributes: true, attributeFilter: ['style', 'class'] });
            }
        } catch (e) { }

        // Intentar arrancar al cargar (por si el navegador lo permite)
        setTimeout(arrancar, 800);
    }

    window.musicaMenu = {
        iniciar: arrancar,
        pausar: pausar,
        reanudar: reanudar,
        entrarPartida: entrarPartida,
        actualizarVolumen: actualizarVolumen,
        activo: function () { return activo; }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
