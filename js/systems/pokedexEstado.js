// ============================================================
// POKÉDEX · ESTADO (REGISTRADO / VISTO / NO VISTO)
// ------------------------------------------------------------
// - Se guarda en localStorage por navegador.
// - "Registrado" = lo has comprado/obtenido en una partida.
// - "Visto" = ha aparecido en el equipo rival (sin datos).
// - Se agrupa por FAMILIA EVOLUTIVA: si ves un Ivysaur, la ficha
//   base (Bulbasaur) queda como vista. Así la Pokédex mantiene las
//   fichas base y su detalle por estrellas.
// - "Shiny": si compras/obtienes una unidad shiny, la familia queda
//   marcada como shiny y la Pokédex usa su sprite shiny.
// ============================================================
(function () {
    'use strict';

    const CLAVE = 'pktft_pokedex_v1';

    let estado = { v: 2, comprados: {}, vistos: {}, shinies: {} };

    function cargar() {
        try {
            const raw = localStorage.getItem(CLAVE);
            if (!raw) return;
            const data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return;
            estado.v = 2;
            estado.comprados = (data.comprados && typeof data.comprados === 'object') ? data.comprados : {};
            estado.vistos = (data.vistos && typeof data.vistos === 'object') ? data.vistos : {};
            estado.shinies = (data.shinies && typeof data.shinies === 'object') ? data.shinies : {};
        } catch (e) { }
    }

    function guardar() {
        try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { }
        avisarLogros();
    }

    // Los logros de la categoría 📖 Pokédex leen el progreso directamente
    // de aquí, así que basta con avisar al sistema de logros tras cada
    // cambio (compra o avistamiento).
    function avisarLogros() {
        try {
            if (window.Logros && typeof window.Logros.comprobar === 'function') {
                window.Logros.comprobar();
            }
        } catch (e) { }
    }

    cargar();

    // Devuelve el nombre de la forma base de una familia.
    // Ivysaur → Bulbasaur, Venusaur → Bulbasaur, Bulbasaur → Bulbasaur.
    function nombreBase(nombre) {
        if (!nombre) return null;
        var p = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombre) : null;
        if (!p) return null;

        let actual = p;
        let iter = 0;
        while (actual && iter < 12) {
            iter++;
            const padre = (typeof TODOS_POKEMONS !== 'undefined')
                ? TODOS_POKEMONS.find(x => x.evolucion === actual.nombre)
                : null;
            if (!padre) break;
            actual = padre;
        }
        return actual ? actual.nombre : null;
    }

    // 🎯 Estado por FORMA EXACTA (no por familia): comprar Charmander no
    // registra Charmeleon/Charizard. Cada evolución se registra al obtenerla.
    function _nombreValido(nombre) {
        if (!nombre) return null;
        const p = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombre) : null;
        return p ? p.nombre : null;
    }

    function registrarVisto(nombre) {
        if (window.modoCreativo === true) return false;
        const n = _nombreValido(nombre);
        if (!n || estado.vistos[n]) return false;
        estado.vistos[n] = true;
        guardar();
        return true;
    }

    function registrarCompra(nombre, esShiny) {
        if (window.modoCreativo === true) return false;
        const n = _nombreValido(nombre);
        if (!n) return false;

        let cambiado = false;
        if (!estado.comprados[n]) { estado.comprados[n] = true; cambiado = true; }
        if (!estado.vistos[n]) { estado.vistos[n] = true; cambiado = true; }
        if (esShiny === true && !estado.shinies[n]) {
            estado.shinies[n] = true;
            cambiado = true;
        }
        if (cambiado) guardar();
        return true;
    }

    function estaComprado(nombre) {
        return !!(nombre && estado.comprados[nombre]);
    }

    function estaVisto(nombre) {
        return !!(nombre && estado.vistos[nombre]);
    }

    function tieneShiny(nombre) {
        return !!(nombre && estado.shinies[nombre]);
    }

    function estadoDe(nombre) {
        if (!nombre) return 'no-visto';
        if (estado.comprados[nombre]) return 'comprado';
        if (estado.vistos[nombre]) return 'visto';
        return 'no-visto';
    }

    function registrarEquipoVisto(unidades) {
        if (window.modoCreativo === true) return;
        let cambiado = false;
        for (const u of (unidades || [])) {
            if (!u || !u.pokemon || !u.pokemon.nombre) continue;
            const n = _nombreValido(u.pokemon.nombre);
            if (!n || estado.vistos[n]) continue;
            estado.vistos[n] = true;
            cambiado = true;
        }
        if (cambiado) guardar();
    }

    function sincronizarEquipoJugador() {
        if (window.modoCreativo === true) return;
        let cambiado = false;
        const unidades = [
            ...(typeof tablero !== 'undefined' ? tablero : []),
            ...(typeof banquillo !== 'undefined' ? banquillo : [])
        ];
        for (const u of unidades) {
            if (!u || !u.pokemon || !u.pokemon.nombre) continue;
            const n = _nombreValido(u.pokemon.nombre);
            if (!n) continue;
            if (!estado.comprados[n]) { estado.comprados[n] = true; cambiado = true; }
            if (!estado.vistos[n]) { estado.vistos[n] = true; cambiado = true; }
            const esShinyUnidad = (u.esShiny === true) || (u.pokemon && u.pokemon.shiny === true);
            if (esShinyUnidad && !estado.shinies[n]) {
                estado.shinies[n] = true;
                cambiado = true;
            }
        }
        if (cambiado) guardar();
    }

    function contar() {
        const lista = (typeof TODOS_POKEMONS !== 'undefined') ? TODOS_POKEMONS : ((typeof POKEMONS !== 'undefined') ? POKEMONS : []);
        let comprados = 0, vistos = 0, vistosTotal = 0, shinies = 0;
        for (const p of lista) {
            const comprado = !!estado.comprados[p.nombre];
            const visto = !!estado.vistos[p.nombre];
            if (comprado) comprados++;
            if (visto) vistosTotal++;
            if (visto && !comprado) vistos++;
            if (estado.shinies[p.nombre]) shinies++;
        }
        return { total: lista.length, comprados, vistos, vistosTotal, shinies };
    }

    function reiniciar() {
        estado = { v: 2, comprados: {}, vistos: {}, shinies: {} };
        guardar();
    }

    window.Pokedex = {
        registrarVisto,
        registrarCompra,
        estaComprado,
        estaVisto,
        tieneShiny,
        estadoDe,
        registrarEquipoVisto,
        sincronizarEquipoJugador,
        contar,
        reiniciar,
        nombreBase
    };

    // 🧪 TEMPORAL (prueba visual): Gengar aparece como NO VISTO (silueta),
    // aunque estuviera comprado o visto. Se quitará en el siguiente paso.
    try {
        // Guardar una copia del estado previo para poder restaurarlo luego
        if (!localStorage.getItem('pktft_gengar_backup_v1')) {
            localStorage.setItem('pktft_gengar_backup_v1', localStorage.getItem(CLAVE) || '{}');
        }
        if (estado.comprados) delete estado.comprados.Gengar;
        if (estado.vistos) delete estado.vistos.Gengar;
        guardar();
    } catch (e) { }
})();
