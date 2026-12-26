// ============================================================
// 📜 HISTORIAL DE PARTIDAS (localStorage)
// ------------------------------------------------------------
// Guarda un resumen de cada partida terminada (puesto, ronda,
// equipo con estrellas/objetos y sinergias) para mostrarlo en el
// Panel de Usuario → Historial.
// ============================================================
(function () {
    'use strict';

    const CLAVE = 'pktft_historial_v1';
    const MAX = 30;

    // 🆕 Entrada corrupta por el bug de "victoria falsa": decía 1º pero el
    //    snapshot tenía rivales con vida. Se descarta al leer el historial
    //    (el bug ya está arreglado para las partidas nuevas).
    function _entradaValida(e) {
        try {
            if (!e || Number(e.puesto) !== 1) return true;
            const jug = Array.isArray(e.jugadores) ? e.jugadores : [];
            if (jug.length <= 1) return true;
            const yo = jug.filter(function (j) { return j && j.esJugador === true; })[0];
            if (!yo) return true;
            const vivos = jug.filter(function (j) {
                return j && !j.esJugador && Number(j.vida) > 0;
            }).length;
            return vivos === 0;
        } catch (err) {
            return true;
        }
    }

    function _leer() {
        try {
            const raw = localStorage.getItem(CLAVE);
            const arr = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(arr)) return [];
            const limpio = arr.filter(_entradaValida);
            if (limpio.length !== arr.length) {
                // Se borran del almacenamiento las entradas inválidas.
                _escribir(limpio);
            }
            return limpio;
        } catch (e) {
            return [];
        }
    }

    function _escribir(arr) {
        try {
            localStorage.setItem(CLAVE, JSON.stringify(arr.slice(0, MAX)));
        } catch (e) { }
    }

    function _fechaTexto() {
        try {
            return new Date().toLocaleString('es-ES', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
        } catch (e) {
            return '';
        }
    }

    function registrar(datos) {
        if (!datos) return false;

        const equipo = Array.isArray(datos.equipo) ? datos.equipo.slice(0, 10).map(function (u) {
            return {
                nombre: u.nombre || '',
                spriteId: u.spriteId,
                nivel: Math.max(1, Math.min(3, u.nivel || 1)),
                esShiny: u.esShiny === true,
                objetos: Array.isArray(u.objetos) ? u.objetos.slice(0, 3) : []
            };
        }) : [];

        const sinergias = Array.isArray(datos.sinergias) ? datos.sinergias.slice(0, 10).map(function (s) {
            return { nombre: s.nombre || '', nivel: s.nivel || 1, esClase: !!s.esClase };
        }) : [];

        // 🧑‍🤝‍🧑 Equipos de todos los participantes de esa partida (para la
        // pantalla de resultados finales al pulsar 🔍 en el historial).
        const jugadores = Array.isArray(datos.jugadores) ? datos.jugadores.slice(0, 10).map(function (j) {
            return {
                id: j.id || '',
                esJugador: !!j.esJugador,
                nombre: j.nombre || '',
                avatar: j.avatar || '',
                carpeta: j.carpeta || '',
                vida: (typeof j.vida === 'number') ? j.vida : null,
                sinergias: j.sinergias || {},
                equipo: Array.isArray(j.equipo) ? j.equipo.slice(0, 10).map(function (u) {
                    return {
                        nombre: u.nombre || '',
                        spriteId: u.spriteId,
                        nivel: u.nivel || 1,
                        esShiny: u.esShiny === true,
                        objetos: Array.isArray(u.objetos) ? u.objetos.slice(0, 3) : []
                    };
                }) : []
            };
        }) : [];

        const entrada = {
            ts: Date.now(),
            fecha: datos.fecha || _fechaTexto(),
            puesto: Math.max(1, Math.min(8, Number(datos.puesto) || 8)),
            total: Number(datos.total) || 8,
            ronda: Number(datos.ronda) || 0,
            modo: datos.modo || '1 jugador',
            victoria: !!datos.victoria,
            nivel: Number(datos.nivel) || 0,
            equipo: equipo,
            sinergias: sinergias,
            jugadores: jugadores
        };

        const lista = _leer();
        const ult = lista[0];
        // Evitar registrar dos veces la misma partida (victoria + derrota)
        if (ult && Math.abs(ult.ts - entrada.ts) < 15000 &&
            ult.puesto === entrada.puesto && ult.ronda === entrada.ronda) {
            return false;
        }

        lista.unshift(entrada);
        _escribir(lista);
        return true;
    }

    function stats() {
        const lista = _leer();
        const total = lista.length;
        const victorias = lista.filter(function (e) { return e.puesto === 1; }).length;
        const top4 = lista.filter(function (e) { return e.puesto <= 4; }).length;
        return {
            total: total,
            victorias: victorias,
            top4: top4,
            pctVictorias: total ? Math.round((victorias * 1000) / total) / 10 : 0,
            pctTop4: total ? Math.round((top4 * 1000) / total) / 10 : 0
        };
    }

    function limpiar() {
        try { localStorage.removeItem(CLAVE); } catch (e) { }
    }

    // Borra una entrada concreta (por indice, en el orden que devuelve listar())
    function eliminar(indice) {
        try {
            const arr = _leer();
            const i = Number(indice);
            if (!Array.isArray(arr) || isNaN(i) || i < 0 || i >= arr.length) return false;
            arr.splice(i, 1);
            localStorage.setItem(CLAVE, JSON.stringify(arr));
            return true;
        } catch (e) { return false; }
    }

    window.HistorialPartidas = {
        registrar: registrar,
        listar: _leer,
        stats: stats,
        limpiar: limpiar,
        eliminar: eliminar
    };
})();
