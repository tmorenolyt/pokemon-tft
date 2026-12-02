// ============================================================
// ÚLTIMAS PARTIDAS (registro local de quién ha jugado en este PC)
// Archivo: js/systems/ultimasPartidas.js
// ------------------------------------------------------------
// Guarda en localStorage las últimas partidas empezadas en este
// navegador: nick, hora de inicio, si terminó y cómo.
// No hay servidor: solo registra lo que ocurre en este equipo.
// ============================================================

(function () {
    const CLAVE = 'tft_ultimas_partidas_v1';
    const MAX = 12;

    let partidaAbierta = null;

    function leerTodas() {
        try {
            const raw = localStorage.getItem(CLAVE);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function guardarTodas(lista) {
        try {
            localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, MAX)));
        } catch (e) { }
    }

    function dosDigitos(n) {
        return String(n).padStart(2, '0');
    }

    function horaCorta(ts) {
        const d = new Date(ts);
        return dosDigitos(d.getHours()) + ':' + dosDigitos(d.getMinutes());
    }

    function diaCorto(ts) {
        const d = new Date(ts);
        const hoy = new Date();
        if (d.toDateString() === hoy.toDateString()) return 'hoy';
        const ayer = new Date(hoy.getTime() - 86400000);
        if (d.toDateString() === ayer.toDateString()) return 'ayer';
        return dosDigitos(d.getDate()) + '/' + dosDigitos(d.getMonth() + 1);
    }

    function duracion(ms) {
        if (!ms || ms < 0) return '';
        const min = Math.round(ms / 60000);
        if (min < 1) return '<1 min';
        if (min < 60) return min + ' min';
        const h = Math.floor(min / 60);
        return h + ' h ' + (min % 60) + ' min';
    }

    // Cierra la partida abierta (si la hay) con el resultado indicado.
    function cerrarAbierta(resultado) {
        if (!partidaAbierta) return;
        const lista = leerTodas();
        const e = lista.find(function (x) { return x && x.inicio === partidaAbierta.inicio; });
        if (e) {
            e.fin = Date.now();
            e.resultado = resultado;
            e.ronda = (typeof fase === 'number' && fase > 0) ? fase : e.ronda;
            guardarTodas(lista);
        }
        partidaAbierta = null;
        actualizarBoton();
    }

    function actualizarBoton() {
        const btn = document.getElementById('btnUltimasPartidas');
        if (!btn) return;
        const total = leerTodas().length;
        const cont = btn.querySelector('.up-count');
        if (cont) cont.textContent = total > 0 ? '(' + total + ')' : '';
    }

    // ---- API pública ----
    function upRegistrarInicio(nick) {
        cerrarAbierta('interrumpida');
        const lista = leerTodas();
        const entrada = {
            nick: (nick || 'Entrenador').toString().slice(0, 16),
            inicio: Date.now(),
            fin: null,
            resultado: null,
            ronda: 1
        };
        lista.unshift(entrada);
        partidaAbierta = entrada;
        guardarTodas(lista);
        actualizarBoton();
    }

    function upRegistrarFin(resultado) {
        cerrarAbierta(resultado === 'victoria' ? 'victoria' : 'derrota');
    }

    function upMarcarAbandonada() {
        cerrarAbierta('interrumpida');
    }

    function upRenderLista() {
        const cont = document.getElementById('ultimasPartidasLista');
        if (!cont) return;

        const lista = leerTodas();
        if (!lista.length) {
            cont.innerHTML = '<div class="up-vacio">Todavía no hay partidas registradas en este equipo.</div>';
            actualizarBoton();
            return;
        }

        let html = '';
        lista.forEach(function (p) {
            if (!p || !p.inicio) return;
            let estado = 'Sin terminar';
            let clase = 'up-estado up-interrumpida';
            if (p.resultado === 'victoria') { estado = 'Terminada · victoria'; clase = 'up-estado up-ok'; }
            else if (p.resultado === 'derrota') { estado = 'Terminada · derrota'; clase = 'up-estado up-mal'; }
            else if (p.resultado === 'interrumpida') { estado = 'Sin terminar'; clase = 'up-estado up-interrumpida'; }
            else { estado = 'En curso'; clase = 'up-estado up-curso'; }

            const dur = p.fin ? duracion(p.fin - p.inicio) : '';
            const ronda = (typeof p.ronda === 'number' && p.ronda > 0) ? 'R' + p.ronda : '';

            html += '<div class="up-fila">' +
                '<span class="up-cuando" title="' + new Date(p.inicio).toLocaleString('es-ES') + '">' +
                '<b>' + horaCorta(p.inicio) + '</b><small>' + diaCorto(p.inicio) + '</small></span>' +
                '<span class="up-nick">' + (p.nick || 'Entrenador') + '</span>' +
                '<span class="' + clase + '">' + estado + '</span>' +
                '<span class="up-meta">' + (ronda ? ronda + ' · ' : '') + (dur || '—') + '</span>' +
                '</div>';
        });
        cont.innerHTML = html;
        actualizarBoton();
    }

    function upAbrirPanel() {
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (!ov) return;
        upRenderLista();
        ov.classList.add('abierto');
    }

    function upCerrarPanel() {
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (ov) ov.classList.remove('abierto');
    }

    window.upRegistrarInicio = upRegistrarInicio;
    window.upRegistrarFin = upRegistrarFin;
    window.upMarcarAbandonada = upMarcarAbandonada;
    window.upRenderLista = upRenderLista;
    window.upAbrirPanel = upAbrirPanel;
    window.upCerrarPanel = upCerrarPanel;

    // Al cerrar o recargar la pestaña, la partida en curso queda "sin terminar".
    window.addEventListener('beforeunload', function () {
        cerrarAbierta('interrumpida');
    });

    document.addEventListener('DOMContentLoaded', function () {
        const btn = document.getElementById('btnUltimasPartidas');
        if (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                upAbrirPanel();
            });
        }
        const ov = document.getElementById('ultimasPartidasOverlay');
        if (ov) {
            ov.addEventListener('click', function (e) {
                if (e.target === ov) upCerrarPanel();
                if (e.target && e.target.id === 'btnCerrarUltimas') upCerrarPanel();
            });
        }
        actualizarBoton();
    });
})();
