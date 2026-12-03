// ============================================================
// RECONEXION AL MODO ONLINE
// Guarda la sala actual y, si recargas la pagina, te devuelve a
// ella (sala de espera o partida en curso) restaurando tu tablero.
// ============================================================
(function () {
    'use strict';

    const CLAVE = 'tft_online_reconectar_v1';
    const VIDA_MS = 30 * 60 * 1000;   // 30 min

    function guardar(room, pid) {
        try {
            if (!room) return;
            localStorage.setItem(CLAVE, JSON.stringify({
                room: String(room).toUpperCase(),
                pid: pid || window._onlinePid || '',
                nombre: window.nombreJugador || '',
                ts: Date.now()
            }));
        } catch (e) { }
    }

    function limpiar() {
        try { localStorage.removeItem(CLAVE); } catch (e) { }
    }

    function leer() {
        try {
            const raw = localStorage.getItem(CLAVE);
            if (!raw) return null;
            const d = JSON.parse(raw);
            if (!d || !d.room) return null;
            if (Date.now() - (Number(d.ts) || 0) > VIDA_MS) { limpiar(); return null; }
            return d;
        } catch (e) { return null; }
    }

    function buscarPokemon(item) {
        try {
            if (typeof getPokemonPorNombre === 'function') {
                const p = getPokemonPorNombre(item.nombre);
                if (p) return p;
            }
        } catch (e) { }
        try {
            if (typeof POKEMON_DATA !== 'undefined' && Array.isArray(POKEMON_DATA)) {
                return POKEMON_DATA.find(function (p) { return p && (p.nombre === item.nombre); }) || null;
            }
        } catch (e) { }
        return null;
    }

    function crearUnidad(item) {
        try {
            const data = buscarPokemon(item);
            if (!data || typeof Unidad !== 'function') return null;
            const u = new Unidad(data, item.nivel || 1, item.baseId || data.id, item.costeOriginal || data.coste);
            if (item.shiny === true) { u.esShiny = true; u.pokemon.shiny = true; }
            try { if (u.actualizarStats) u.actualizarStats(); } catch (e) { }
            if (Array.isArray(item.objetos) && typeof aplicarObjeto === 'function') {
                item.objetos.forEach(function (o) { try { aplicarObjeto(u, o); } catch (e) { } });
            }
            return u;
        } catch (e) { return null; }
    }

    function restaurarEstado(st, miPid) {
        if (!st || !Array.isArray(st.players)) return false;
        const yo = st.players.find(function (p) { return p.pid === miPid; });
        if (!yo) return false;

        // Tablero (solo si esta vacio, para no pisar nada)
        try {
            const hayTablero = (typeof tablero !== 'undefined') && Array.isArray(tablero) && tablero.some(function (u) { return !!u; });
            if (!hayTablero && Array.isArray(yo.board) && yo.board.length && typeof tablero !== 'undefined') {
                for (let i = 0; i < tablero.length; i++) tablero[i] = null;
                yo.board.forEach(function (item) {
                    const u = crearUnidad(item);
                    if (!u) return;
                    const pos = Math.max(0, Math.min(tablero.length - 1, item.pos | 0));
                    if (!tablero[pos]) tablero[pos] = u;
                    else {
                        const libre = tablero.findIndex(function (x) { return !x; });
                        if (libre >= 0) tablero[libre] = u;
                    }
                });
            }
        } catch (e) { }

        // Banquillo
        try {
            const hayBanco = (typeof banquillo !== 'undefined') && Array.isArray(banquillo) && banquillo.some(function (u) { return !!u; });
            if (!hayBanco && Array.isArray(yo.bench) && yo.bench.length && typeof banquillo !== 'undefined') {
                for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
                yo.bench.forEach(function (item) {
                    const u = crearUnidad(item);
                    if (!u) return;
                    const idx = Math.max(0, Math.min(banquillo.length - 1, item.pos | 0));
                    if (!banquillo[idx]) banquillo[idx] = u;
                    else {
                        const libre = banquillo.findIndex(function (x) { return !x; });
                        if (libre >= 0) banquillo[libre] = u;
                    }
                });
            }
        } catch (e) { }

        // Objetos del baul
        try {
            if (typeof baulObjetos !== 'undefined' && Array.isArray(yo.baul) && yo.baul.length) {
                if (!Array.isArray(baulObjetos) || !baulObjetos.length) baulObjetos = yo.baul.slice();
            }
        } catch (e) { }

        // Oro, nivel, vida y ronda
        try { if (typeof yo.oro === 'number' && typeof oro !== 'undefined') oro = yo.oro; } catch (e) { }
        try { if (typeof yo.nivel === 'number' && typeof nivelJugador !== 'undefined') nivelJugador = yo.nivel; } catch (e) { }
        try { if (typeof yo.hp === 'number' && typeof vidaJugador !== 'undefined') vidaJugador = yo.hp; } catch (e) { }
        try { if (typeof st.round === 'number' && typeof fase !== 'undefined') fase = st.round; } catch (e) { }

        try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
        try { if (typeof actualizarInterfaz === 'function') actualizarInterfaz(); } catch (e) { }
        return true;
    }

    async function intentar() {
        const d = leer();
        if (!d) return;
        // No reconectar si ya estamos dentro de una partida/sala
        if (window._modoOnline === true) return;
        if (document.getElementById('vistaSalaEspera') &&
            document.getElementById('vistaSalaEspera').classList.contains('activa')) return;

        let st = null;
        try {
            const r = await fetch('/api/state?room=' + encodeURIComponent(d.room) + '&pid=' + encodeURIComponent(d.pid), { cache: 'no-store' });
            st = await r.json();
        } catch (e) { return; }

        const dentro = st && Array.isArray(st.players) && st.players.some(function (p) { return p.pid === d.pid; });
        if (!dentro) { limpiar(); return; }

        if (typeof window._iniciarSalaOnline === 'function') {
            try { window._iniciarSalaOnline(d.room); } catch (e) { }
        }
        // Esperar a que el cliente online termine de montar el tablero
        setTimeout(function () {
            try { restaurarEstado(st, d.pid); } catch (e) { }
        }, 2600);
    }

    window.recOnline = { guardar: guardar, limpiar: limpiar, leer: leer, intentar: intentar, restaurar: restaurarEstado };

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(intentar, 1500);
    });
})();
