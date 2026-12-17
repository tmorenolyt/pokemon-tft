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

    // 🎵 Música del menú activada: ya existe assets/sounds/ui/menu.mp3.
    const HABILITADA = true;

    // Se prueba primero el MP3 (el archivo actual) para no generar un 404
    // intentando menu.ogg; luego quedan los otros formatos como respaldo.
    const ARCHIVOS = ['menu.mp3', 'menu.ogg', 'menu.m4a'];
    const FACTOR_VOLUMEN = 0.10;   // igual que el resto de músicas del juego (bajado a la mitad)
    const FADE_MS = 1200;

    let audio = null;
    let indiceArchivo = 0;
    let activo = false;            // pista cargada y sonando (o intentándolo)
    let enPartida = false;
    let fadeTimer = null;
    let avisoAutoplayMostrado = false;

    function baseUrl() {
        try {
            if (typeof CONFIG !== 'undefined' && CONFIG.UI_SOUND_URL) return CONFIG.UI_SOUND_URL;
        } catch (e) { }
        return 'assets/sounds/ui/';
    }

    // Volumen real (0..1) según el slider guardado.
    // ⚠️ `_volumenMusicaActual` YA es el volumen real (0..1) que calcula
    // Ajustes (50% → 0.10). Antes se usaba `_volumenMusicaSlider`, que ya
    // viene normalizado (0.5), y se dividía otra vez entre 100: el menú
    // quedaba a 0.0009 (inaudible) aunque el log dijera "reproduciendo".
    function volumenObjetivo() {
        if (typeof window._volumenMusicaActual === 'number' && isFinite(window._volumenMusicaActual)) {
            return Math.max(0, Math.min(1, window._volumenMusicaActual));
        }
        let pct = 50;
        try {
            const g = localStorage.getItem('volumenMusica');
            if (g !== null && g !== undefined && g !== '' && !isNaN(Number(g))) pct = Number(g);
        } catch (e) { }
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
        if (!HABILITADA) return;
        if (!debeSonar()) return;
        const a = crearAudio();
        if (!a) return;
        if (!a.paused) { actualizarVolumen(); return; }
        // 🎚️ Poner el volumen objetivo ANTES de reproducir: si se empieza en 0
        // y el fade no llega a ejecutarse (pestaña en segundo plano, etc.),
        // el usuario no oye nada aunque el log diga "reproduciendo".
        const volObjetivo = volumenObjetivo();
        try { a.volume = volObjetivo; } catch (e) { }
        a.play().then(function () {
            activo = true;
            console.log('🎵 Música de menú: reproduciendo (' + a.src + ') · volumen=' + a.volume);
            // Diagnóstico útil si no se escucha (pégalo en consola: musicaMenu.estado())
            setTimeout(function () {
                try {
                    console.log('🎵 Menú diagnóstico:', JSON.stringify(window.musicaMenu.estado()));
                } catch (e) { }
            }, 1500);
        }).catch(function () {
            // Autoplay bloqueado: se reintenta en el primer clic/tecla
            activo = false;
            if (!avisoAutoplayMostrado) {
                avisoAutoplayMostrado = true;
                console.warn('🎵 Música de menú: el navegador pide un clic para reproducir (norma de autoplay).');
            }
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

    // Primer gesto del usuario (los navegadores no dejan sonar solos).
    // No se marca como "intentado" para siempre: si el primer gesto llega
    // antes de que el menú esté listo (o el navegador rechaza el play),
    // se reintenta en el siguiente clic/tecla.
    function primerGesto() {
        arrancar();
    }

    function init() {
        if (!HABILITADA) return; // sin pista: ni listas de espera ni peticiones
        // Capture: se ejecuta antes de que cualquier botón pueda hacer
        // stopPropagation(), así la música arranca con el primer gesto
        // aunque sea sobre un botón del menú.
        ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(function (ev) {
            window.addEventListener(ev, primerGesto, { once: false, passive: true, capture: true });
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

        // Intentar arrancar al cargar y en varios eventos por si el navegador
        // lo permite (MEI, pestaña enfocada, etc.). Si no, arrancará solo con
        // el primer clic/tecla en cualquier parte de la página.
        setTimeout(arrancar, 600);
        setTimeout(arrancar, 2000);
        window.addEventListener('pageshow', arrancar);
        window.addEventListener('focus', arrancar);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') arrancar();
        });
    }

    function estado() {
        let guardado = null;
        try { guardado = localStorage.getItem('volumenMusica'); } catch (e) { guardado = 'ERROR'; }
        return {
            activo: activo,
            enPartida: enPartida,
            volume: audio ? audio.volume : null,
            muted: audio ? audio.muted : null,
            paused: audio ? audio.paused : null,
            currentTime: audio ? Math.round(audio.currentTime * 100) / 100 : null,
            objetivo: volumenObjetivo(),
            slider: (typeof window._volumenMusicaSlider === 'number') ? window._volumenMusicaSlider : null,
            guardado: guardado,
            debeSonar: debeSonar(),
            src: audio ? audio.src : null
        };
    }

    window.musicaMenu = {
        iniciar: arrancar,
        pausar: pausar,
        reanudar: reanudar,
        entrarPartida: entrarPartida,
        actualizarVolumen: actualizarVolumen,
        activo: function () { return activo; },
        estado: estado
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
