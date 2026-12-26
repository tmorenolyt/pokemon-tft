// ============================================================
// AMISTOSO ONLINE 1v1 (Fase 2) - rondas sincronizadas con "ambos Listo"
// - Empiezas con 1 y juegas normal (tienda, oro, niveles, PvE).
// - COMBATIR = "Listo": cuando AMBOS estáis listos, se resuelve la ronda.
// - Rondas PvP: peleas contra el tablero de tu amigo.
// - Rondas PvE: contra el monstruo (como siempre).
// Entrada: menú -> 2 JUGADORES -> Online (por código).
// ============================================================
(function () {
    const params = new URLSearchParams(location.search);
    let sala = (params.get('amistoso') || '').trim().toUpperCase();
    // 🔁 El pid se guarda por pestaña (sessionStorage): así al recargar
    //    (p. ej. tras la revancha) se mantiene el mismo jugador y no da
    //    "sala llena". Cada pestaña nueva genera uno distinto.
    let pid = (params.get('pid') || '').trim();
    if (!pid && sala) {
        try { pid = (sessionStorage.getItem('pktft_pid_' + sala) || '').trim(); } catch (e) { }
    }
    let es = null, amigo = null, syncTimer = null, panelTimer = null;
    let estadoOnline = 'prep'; // prep | waiting | combat | ended
    let origCombatir = null;
    let _rondaPveAsegurada = -1;
    let _combateEnCursoLocal = false; // evita lanzar 2 combates en la misma ronda

    // 🧩 Serializa una unidad para enviarla por la red.
    //    Incluye shiny para que el amigo vea su variante real.
    function _serializarUnidad(u, pos) {
        if (!u || !u.pokemon) return null;
        const esShiny = (u.esShiny === true) || (u.pokemon.shiny === true);
        return {
            pos: (typeof pos === 'number') ? pos : undefined,
            nombre: u.pokemon.nombre,
            nivel: u.nivel || 1,
            baseId: u.baseId,
            costeOriginal: u.costeOriginal,
            spriteId: u.pokemon.spriteId,
            shiny: esShiny,
            objetos: (u.objetos || []).slice()
        };
    }

    function serializarTablero() {
        const out = [];
        if (typeof tablero === 'undefined' || !tablero) return out;
        for (let i = 0; i < tablero.length; i++) {
            const u = tablero[i];
            if (!u || u.esArticuno) continue;
            out.push(_serializarUnidad(u, i));
        }
        return out;
    }

    function serializarBanquillo() {
        const out = [];
        if (typeof banquillo === 'undefined' || !banquillo) return out;
        for (let i = 0; i < banquillo.length; i++) {
            const u = banquillo[i];
            if (!u) continue;
            const s = _serializarUnidad(u, i);
            if (s) out.push(s);
        }
        return out;
    }

    function serializarBaul() {
        try { return (typeof baulObjetos !== 'undefined' && Array.isArray(baulObjetos)) ? baulObjetos.slice() : []; }
        catch (e) { return []; }
    }

    // Zacian no esta en el catalogo de Pokemon (es una unidad especial de la
    // sinergia Hada), asi que se reconstruye a mano al ver el tablero rival.
    function _pokemonZacian() {
        return {
            id: 999, nombre: 'Zacian', spriteId: 888, tipos: ['Hada', 'Acero'],
            clase: '', rol: 'frontline',
            hp: 1000, ataque: 90, spAttack: 90, defense: 60, spDefense: 60,
            attackSpeed: 0.85, critRate: 0, critDamage: 2.0,
            startingEnergy: 0, energyGauge: 50, coste: 5, evolucion: null,
            esEspecial: true, noEquiparObjetos: true
        };
    }

    function _crearUnidadEnemiga(item) {
        if (!item) return null;
        const esZacian = (item.nombre === 'Zacian');
        const data = esZacian
            ? _pokemonZacian()
            : ((typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(item.nombre) : null);
        if (!data) return null;
        let u;
        try { u = new Unidad(data, item.nivel || 1, item.baseId || data.id, item.costeOriginal || data.coste); } catch (e) { return null; }
        u.equipo = 'enemy';
        if (esZacian) {
            u.esZacian = true;
            u.noEquiparObjetos = true;
        }
        if (item.shiny === true) {
            u.esShiny = true;
            u.pokemon.shiny = true;
        }
        try { if (u.actualizarStats) u.actualizarStats(); } catch (e) { }
        if (Array.isArray(item.objetos) && typeof aplicarObjeto === 'function') item.objetos.forEach(o => { try { aplicarObjeto(u, o); } catch (e) { } });
        return u;
    }

    // snap = tablero · bench = banquillo · baul = objetos.
    // yaEsEnemigo = las posiciones ya están en coordenadas del tablero enemigo
    // (equipos de IA); si es false, se espejan las columnas (tablero del amigo).
    function cargarEnemigo(snap, bench, baul, yaEsEnemigo) {
        if (typeof enemyBoard === 'undefined' || !enemyBoard) return false;
        for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
        for (const item of (snap || [])) {
            const u = _crearUnidadEnemiga(item);
            if (!u) continue;
            // 🪞 Espejar columnas: el tablero del amigo está en A-D (col 0-3);
            // como enemigo debe verse reflejado (su col 0 -> H, su col 3 -> E).
            // Los equipos de IA ya vienen en coordenadas enemigas (no espejar).
            const rawPos = Math.max(0, Math.min(19, item.pos | 0));
            const _fila = Math.floor(rawPos / 4), _colLocal = rawPos % 4;
            const pos = yaEsEnemigo ? rawPos : (_fila * 4 + (3 - _colLocal));
            if (enemyBoard[pos]) { const libre = enemyBoard.findIndex(x => !x); if (libre >= 0) enemyBoard[libre] = u; else break; }
            else enemyBoard[pos] = u;
        }

        // 🎒 Banquillo del amigo (así se ve igual que en su pantalla)
        if (typeof enemyBanquillo !== 'undefined' && Array.isArray(enemyBanquillo)) {
            for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;
            if (Array.isArray(bench)) {
                bench.forEach(item => {
                    const u = _crearUnidadEnemiga(item);
                    if (!u) return;
                    const idx = Math.max(0, Math.min(enemyBanquillo.length - 1, (item.pos | 0)));
                    if (!enemyBanquillo[idx]) enemyBanquillo[idx] = u;
                    else { const libre = enemyBanquillo.findIndex(x => !x); if (libre >= 0) enemyBanquillo[libre] = u; }
                });
            }
        }

        // 📦 Baúl de objetos del rival
        if (typeof enemyBaulObjetos !== 'undefined') {
            if (Array.isArray(baul)) {
                const maxB = (typeof CONFIG !== 'undefined' && CONFIG.MAX_BAUL) ? CONFIG.MAX_BAUL : 8;
                enemyBaulObjetos = baul.slice(0, maxB);
            } else if (baul === null) {
                enemyBaulObjetos = [];
            }
        }

        try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
        return true;
    }

    function nombreActual() { return (window.nombreJugador || 'Jugador'); }
    function avatarActual() { return (window.avatarJugador || 'rojo'); }
    function hpActual() { return (typeof vidaJugador !== 'undefined') ? vidaJugador : null; }
    function esPvERonda() { return (typeof esRondaPvE === 'function' && typeof fase !== 'undefined') ? esRondaPvE(fase) : false; }

    // ---------- Sync ----------
    function enviarEstado() {
        try {
            fetch('/api/board', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: sala, pid, name: nombreActual(), avatar: avatarActual(), hp: hpActual(), nivel: (typeof nivelJugador !== 'undefined' ? nivelJugador : null), racha: (typeof racha !== 'undefined' ? racha : null), oro: (typeof oro !== 'undefined' ? oro : null), round: (typeof fase !== 'undefined' ? fase : null), board: serializarTablero(), bench: serializarBanquillo(), baul: serializarBaul() }) });
        } catch (e) { }
    }
    function iniciarSync() { if (syncTimer) clearInterval(syncTimer); enviarEstado(); syncTimer = setInterval(enviarEstado, 1000); }

    function enviarReady() {
        try { fetch('/api/ready', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: sala, pid, team: serializarTablero(), bench: serializarBanquillo(), baul: serializarBaul() }) }); } catch (e) { }
    }

    // ---------- COMBATIR = Listo ----------
    function hookCombatir() {
        if (window._amistosoCombatirWrapped) return;
        if (typeof window.combatir !== 'function') return;
        window._amistosoCombatirWrapped = true;
        origCombatir = window.combatir;
        window.combatir = function () {
            if (!window._modoOnline) return origCombatir.apply(this, arguments);
            if (estadoOnline === 'combat') {
                // Ya se está resolviendo la ronda: ignorar clics extra del botón.
                if (_combateEnCursoLocal) return;
                return origCombatir.apply(this, arguments); // combatir de verdad
            }
            if (estadoOnline === 'ended') { setStatus('La partida ha terminado.'); return; }
            // estado prep/waiting -> mandar "Listo", no pelear
            estadoOnline = 'waiting';
            enviarReady();
            setStatus('✅ Listo. Esperando a que tu amigo también esté listo…');
        };
    }

    // Al repintar el panel enemigo (comprar/rerollear), re-aplicar al instante los datos del amigo
    function hookInfoEnemigo() {
        if (window._amistosoInfoWrapped) return;
        if (typeof window.actualizarInfoEnemigo !== 'function') return;
        window._amistosoInfoWrapped = true;
        const orig = window.actualizarInfoEnemigo;
        window.actualizarInfoEnemigo = function () {
            try { orig.apply(this, arguments); } catch (e) { }
            if (window._modoOnline && !esPvERonda() && amigo) { try { actualizarPanel(); } catch (e) { } }
        };
    }

    function finalizarRonda() {
        estadoOnline = 'waiting';
        _combateEnCursoLocal = false;
        const hp = (typeof vidaJugador !== 'undefined') ? vidaJugador : null;
        let vivas = 0;
        try { vivas = (typeof tablero !== 'undefined' ? tablero : []).filter(u => u && !u.muerto).length; } catch (e) { }
        // Siguiente ronda: nueva cuenta atras de preparacion (igual que en 1J).
        try { if (typeof iniciarPrepAuto === 'function') iniciarPrepAuto(); } catch (e) { }
        // Registro local de la partida (ultimas partidas)
        try { if (typeof window.upRegistrarInicio === 'function') window.upRegistrarInicio(nombreActual()); } catch (e) { }
        try { fetch('/api/roundEnd', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: sala, pid, hp, won: (window._ultimaVictoriaJugador === true), vivas }) }); } catch (e) { }
        setStatus('⌛ Esperando a que el rival termine la ronda…');
    }

    // ============================================================
    // 🤖 EQUIPO DE UNA IA EN EL TORNEO ONLINE (determinista por semilla)
    // ============================================================
    function _rng(seed) {
        let a = (seed || 1) >>> 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Estrategia del rival IA (tipos/clases/prioridad), igual que en 1J.
    function _estrategiaRivalIA(nombre) {
        try {
            const info = (window.RIVALES_INFO || []).find(r => r && r.nombre === nombre);
            return (info && info.estrategia) ? info.estrategia : null;
        } catch (e) { return null; }
    }

    function _pesoPokemonIA(p, est) {
        let w = 1;
        if (!est || !p) return w;
        const tipos = Array.isArray(est.tipos) ? est.tipos : [];
        const clases = Array.isArray(est.clases) ? est.clases : [];
        const prioridad = Array.isArray(est.prioridad) ? est.prioridad : [];
        let encaja = false;
        const idx = prioridad.indexOf(p.nombre);
        if (idx >= 0) { w += Math.max(6, 40 - idx * 3); encaja = true; }
        (p.tipos || []).forEach(t => { if (tipos.includes(t)) { w += 14; encaja = true; } });
        if (p.clase && clases.includes(p.clase)) { w += 7; encaja = true; }
        // El estilo solo desempata entre los que YA encajan; si no, cualquier
        // frontline tendría peso extra y se colarían Pokémon sin sinergia.
        if (encaja && est.estilo === 'defensivo' && p.rol === 'frontline') w += 2;
        if (encaja && est.estilo === 'agresivo' && p.rol === 'backline') w += 2;
        return Math.max(1, w);
    }

    // Forma evolutiva según las estrellas (como las fusiones del 1J):
    // 2★ = primera evolución, 3★ = forma final (si existe).
    function _formaIA(p, nivel) {
        let actual = p;
        for (let i = 1; i < (nivel || 1); i++) {
            if (!actual || !actual.evolucion) break;
            const next = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(actual.evolucion) : null;
            if (!next) break;
            actual = next;
        }
        return actual || p;
    }

    // Coste según las probabilidades reales de tienda del nivel (SHOP_ODDS).
    function _costeSegunOdds(odds, rnd) {
        const rand = rnd();
        let acum = 0;
        for (let c = 1; c <= 5; c++) {
            acum += (odds && odds[c]) ? odds[c] : 0;
            if (rand <= acum) return c;
        }
        return 1;
    }

    function _elegirPokemonIA(pool, usados, est, rnd, costeExacto, odds) {
        let cands = pool.filter(p => p && !usados.has(p.nombre));
        if (costeExacto) {
            const exactos = cands.filter(p => (p.coste || 1) === costeExacto);
            if (exactos.length) cands = exactos;
        } else {
            const coste = _costeSegunOdds(odds, rnd);
            let exactos = cands.filter(p => (p.coste || 1) === coste);
            if (!exactos.length) {
                const disponibles = [1, 2, 3, 4, 5].filter(c => cands.some(p => (p.coste || 1) === c));
                exactos = disponibles.length ? cands.filter(p => disponibles.includes(p.coste || 1)) : [];
            }
            if (exactos.length) cands = exactos;
        }
        if (!cands.length) return null;
        // Primero los que SÍ encajan con la estrategia (tipo/clase/prioridad).
        // Si no quedan suficientes, se completa con el resto.
        const conSinergia = cands.filter(p => _pesoPokemonIA(p, est) > 1);
        const lista = conSinergia.length ? conSinergia : cands;
        const pesos = lista.map(p => _pesoPokemonIA(p, est));
        const total = pesos.reduce((a, b) => a + b, 0);
        let r = rnd() * total;
        for (let i = 0; i < lista.length; i++) {
            r -= pesos[i];
            if (r <= 0) return lista[i];
        }
        return lista[lista.length - 1];
    }

    // Objeto acorde a la estrategia (chip del tipo) o uno genérico.
    function _objetoIA(est, rnd) {
        try {
            if (typeof OBJETOS === 'undefined' || !OBJETOS) return null;
            const nombres = Object.keys(OBJETOS).filter(n => {
                const o = OBJETOS[n];
                return o && !(o.efecto && o.efecto.esDiscoUlti);
            });
            if (!nombres.length) return null;
            const tipos = (est && Array.isArray(est.tipos)) ? est.tipos : [];
            const chips = nombres.filter(n => {
                const o = OBJETOS[n];
                return o.efecto && o.efecto.tipoBonus && tipos.includes(o.efecto.tipoBonus);
            });
            const normales = nombres.filter(n => {
                const o = OBJETOS[n];
                return !(o.efecto && o.efecto.tipoBonus);
            });
            const lista = (chips.length && rnd() < 0.7) ? chips : (normales.length ? normales : nombres);
            return lista[Math.floor(rnd() * lista.length)];
        } catch (e) { return null; }
    }

    // ============================================================
    // EQUIPO DE UNA IA DEL TORNEO ONLINE (simulando a un jugador real)
    // No se inventa nada: la IA juega "por dentro" todas las rondas
    // (oro, nivel, tienda con sus probabilidades, compras y fusiones)
    // y el equipo que sale es lo que tendria de verdad en el tablero.
    // Todo es determinista con la semilla, asi ambos clientes ven lo mismo.
    // ============================================================
    function _iaCosteNivel(l) {
        try {
            if (typeof CONFIG !== 'undefined' && CONFIG.COSTES_NIVEL && CONFIG.COSTES_NIVEL[l - 1]) {
                return Number(CONFIG.COSTES_NIVEL[l - 1]);
            }
        } catch (e) { }
        return 4 * Math.max(1, l);
    }

    function construirEquipoIA(nivel, seed, nombreRival, ronda) {
        const rondaActual = (typeof ronda === 'number' && ronda > 0) ? ronda : 1;
        const rnd = _rng(seed || 1);
        const pool = (typeof POKEMONS !== 'undefined' && Array.isArray(POKEMONS))
            ? POKEMONS.filter(p => p && p.base !== false) : [];
        if (!pool.length) return [];

        const est = _estrategiaRivalIA(nombreRival);
        const maxNivel = Math.min(8, Math.max(1, Number(nivel) || 1));

        // --- Estado del jugador IA ---
        let oro = 10;
        let level = 1;
        let xp = 0;
        const copias = new Map();   // "nombre|estrella" -> numero de copias

        // Ronda minima para cada nivel de estrellas segun el coste.
        // (en el juego real un 3★ de coste 1 no sale antes de la ronda 5)
        function _minRondaEstrella(estrella, coste) {
            const c = Math.max(1, Math.min(5, coste || 1));
            if (estrella <= 1) return 1;
            if (estrella === 2) return (c <= 1) ? 2 : (c === 2 ? 3 : 4);
            return (c <= 1) ? 5 : (c === 2 ? 7 : (c === 3 ? 9 : 11));
        }

        function fusionar() {
            let otra = true;
            while (otra) {
                otra = false;
                for (const [k, n] of Array.from(copias.entries())) {
                    if (n < 3) continue;
                    const partes = k.split('|');
                    const nombre = partes[0];
                    const estrella = Number(partes[1]) || 1;
                    if (estrella >= 3) continue;    // 3 estrellas es el maximo
                    // No se sube de estrellas antes de la ronda que toca
                    const _pk = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombre) : null;
                    const _costePk = (_pk && _pk.coste) ? _pk.coste : 1;
                    if (rondaActual < _minRondaEstrella(estrella + 1, _costePk)) continue;
                    copias.set(k, n - 3);
                    if (copias.get(k) <= 0) copias.delete(k);
                    const k2 = nombre + '|' + (estrella + 1);
                    copias.set(k2, (copias.get(k2) || 0) + 1);
                    otra = true;
                    break;
                }
            }
        }

        function totalCopias() {
            let t = 0;
            copias.forEach(n => { t += n; });
            return t;
        }

        function comprar(p) {
            const k = p.nombre + '|1';
            copias.set(k, (copias.get(k) || 0) + 1);
            fusionar();
        }

        const rondas = Math.max(1, Math.min(rondaActual, 24));
        for (let r = 1; r <= rondas; r++) {
            // Ingresos de ronda (igual que el juego: 5 + interes, +1 si gana)
            const interes = Math.min(3, Math.floor(oro / 10));
            oro += 5 + interes + ((r > 1 && rnd() < 0.55) ? 1 : 0);

            // Experiencia de ronda (4 por combate, como el jugador)
            xp += 4;
            while (level < maxNivel && xp >= _iaCosteNivel(level)) {
                xp -= _iaCosteNivel(level);
                level++;
            }

            const odds = (typeof getShopOdds === 'function')
                ? getShopOdds(Math.min(8, Math.max(1, level)))
                : (typeof SHOP_ODDS !== 'undefined' ? (SHOP_ODDS[Math.min(8, level)] || SHOP_ODDS[8]) : { 1: 100 });

            const maxTotal = 9 + ((typeof TABLA_MAX_UNIDADES !== 'undefined' && TABLA_MAX_UNIDADES[level]) || 1);
            // En la ronda 1 solo hay una tienda (como el jugador)
        const tiendas = (r <= 1) ? 1 : (2 + (rnd() < 0.5 ? 1 : 0));

            for (let t = 0; t < tiendas; t++) {
                for (let s = 0; s < 5; s++) {
                    const p = _elegirPokemonIA(pool, new Set(), est, rnd, null, odds);
                    if (!p) continue;
                    const coste = p.coste || 1;
                    if (oro < coste) continue;
                    if (totalCopias() >= maxTotal) {
                        // Sitio lleno: si el nuevo es mejor, se vende el mas flojo
                        let peor = null;
                        copias.forEach((n, k) => {
                            const partes = k.split('|');
                            const est2 = Number(partes[1]) || 1;
                            const d2 = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(partes[0]) : null;
                            const c2 = d2 ? (d2.coste || 1) : 1;
                            if (est2 >= 2) return;               // no vender fusionados
                            if (!peor || c2 < peor.coste) peor = { k: k, coste: c2 };
                        });
                        if (!peor || coste <= peor.coste) continue;   // no mejora: no comprar
                        copias.set(peor.k, copias.get(peor.k) - 1);
                        if (copias.get(peor.k) <= 0) copias.delete(peor.k);
                        oro += peor.coste;                   // devolver el oro de la venta
                    }
                    if (oro < coste) continue;
                    oro -= coste;
                    comprar(p);
                }
            }
            // Subir de nivel si sobra oro (como el jugador con "comprar XP")
            let guardia = 0;
            while (level < maxNivel && oro >= 4 && guardia++ < 12) {
                oro -= 4;
                xp += 4;
                while (level < maxNivel && xp >= _iaCosteNivel(level)) {
                    xp -= _iaCosteNivel(level);
                    level++;
                }
            }
        }

        // --- Equipo final: solo unidades que la IA tendria de verdad ---
        const unidades = [];
        copias.forEach((n, k) => {
            const partes = k.split('|');
            const nombre = partes[0];
            const estrella = Number(partes[1]) || 1;
            const data = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(nombre) : null;
            if (!data) return;
            for (let i = 0; i < n; i++) unidades.push({ p: data, estrella });
        });

        // Al tablero suben las mejores (mas estrellas y mas coste)
        const maxTablero = (typeof TABLA_MAX_UNIDADES !== 'undefined' && TABLA_MAX_UNIDADES[level])
            ? TABLA_MAX_UNIDADES[level]
            : Math.max(1, Math.min(6, level));
        unidades.sort((a, b) => (b.estrella - a.estrella) || ((b.p.coste || 1) - (a.p.coste || 1)));
        const elegidos = unidades.slice(0, maxTablero);

        // Objetos: uno por ronda de objetos, como al jugador
        let numObjetosEquipo = 0;
        for (let rr = 3; rr <= rondaActual; rr++) {
            if (((rr - 3) % 6 === 0) || ((rr - 7) % 6 === 0)) numObjetosEquipo++;
        }
        numObjetosEquipo = Math.min(elegidos.length, numObjetosEquipo);

        // --- Colocacion (mismo patron que la IA de 1 jugador) ---
        const patronMelee = (window._PATRONES_COLOCACION && _PATRONES_COLOCACION.enemy && _PATRONES_COLOCACION.enemy.melee) || [];
        const patronBack = (window._PATRONES_COLOCACION && _PATRONES_COLOCACION.enemy && _PATRONES_COLOCACION.enemy.backline) || [];
        let iM = 0, iB = 0;
        const snap = [];
        elegidos.forEach((it, idxUnidad) => {
            const p = it.p;
            const rol = (typeof rolColocacionDesdePokemonData === 'function')
                ? rolColocacionDesdePokemonData(p)
                : ((p.rol === 'frontline') ? 'melee' : 'backline');
            const lista = (rol === 'backline') ? patronBack : patronMelee;
            const coord = lista[(rol === 'backline') ? iB++ : iM++];
            let pos = -1;
            try {
                if (coord && typeof getIndiceDesdeCoordenada === 'function') {
                    const r = getIndiceDesdeCoordenada(coord);
                    if (r && r.indice >= 0) pos = r.indice;
                }
            } catch (e) { }
            if (pos < 0) {
                const base = (rol === 'backline') ? 0 : 8;
                const usados = new Set(snap.map(s => s.pos));
                for (let k = 0; k < 20; k++) {
                    const cand = (base + k) % 20;
                    if (!usados.has(cand)) { pos = cand; break; }
                }
            }
            const objs = [];
            if (idxUnidad < numObjetosEquipo) {
                const obj = _objetoIA(est, rnd);
                if (obj) objs.push(obj);
            }
            // FIX: la unidad se muestra con la FORMA que le toca por estrellas.
            // Antes se mandaba el nombre base, asi que un 3* salia como
            // "Charmander ***" en vez de "Charizard ***" (y Kubfu en vez de Urshifu).
            const _formaFinal = _formaIA(p, it.estrella || 1);
            snap.push({
                nombre: _formaFinal.nombre, nivel: it.estrella || 1, baseId: p.id,
                spriteId: _formaFinal.spriteId,
                costeOriginal: p.coste, objetos: objs, pos, lado: 'enemy'
            });
        });
        return snap;
    }

    window.construirEquipoIA = construirEquipoIA;

    // ============================================================
    // ESPECTAR EL COMBATE DEL AMIGO (solo si estas eliminado y el sigue vivo)
    // Se monta su tablero como "jugador" y el de su rival como "enemigo" y se
    // reproduce el combate. Tu estado se guarda y se restaura despues.
    // ============================================================
    function _crearUnidadObservada(item) {
        const u = _crearUnidadEnemiga(item);
        if (u) u.equipo = 'player';
        return u;
    }

    async function _espectarCombateAmigo(msg) {
        const pids = (msg && msg.players) || [];
        const amigoPid = pids.find(function (x) { return x !== pid; });
        if (!amigoPid) { setStatus('\uD83D\uDC41\uFE0F Eliminado \u00b7 no hay compa\u00f1ero al que espectar'); return; }

        // Solo si tu amigo sigue vivo
        const tor = window._torneoOnline || null;
        const pAmigo = tor && (tor.participantes || []).find(function (p) { return p.id === amigoPid; });
        if (pAmigo && pAmigo.eliminado) {
            setStatus('\uD83D\uDC41\uFE0F Eliminado \u00b7 tu amigo tambi\u00e9n ha ca\u00eddo');
            return;
        }

        const boards = (msg && msg.boards) || {};
        const boardAmigo = Array.isArray(boards[amigoPid]) ? boards[amigoPid] : [];
        if (!boardAmigo.length) { setStatus('\uD83D\uDC41\uFE0F Eliminado \u00b7 esperando el equipo de tu amigo'); return; }

        const asig = (msg.asignaciones && msg.asignaciones[amigoPid]) || null;
        if (!asig) { setStatus('\uD83D\uDC41\uFE0F Eliminado \u00b7 tu amigo no combate esta ronda'); return; }

        const nombreAmigo = (pAmigo && pAmigo.nombre) || (asig.nombre === undefined ? 'tu amigo' : 'tu amigo');
        setStatus('\uD83D\uDC41\uFE0F Espectando el combate de ' + nombreAmigo + '\u2026');

        // --- Guardar tu estado ---
        const guardado = {
            tablero: (typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero.slice() : [],
            banquillo: (typeof banquillo !== 'undefined' && Array.isArray(banquillo)) ? banquillo.slice() : [],
            baul: (typeof baulObjetos !== 'undefined' && Array.isArray(baulObjetos)) ? baulObjetos.slice() : [],
            hp: vidaJugador, oro: oro, nivel: nivelJugador, xp: experiencia,
            racha: racha, victorias: victorias, fase: fase, ronda: ronda,
            puedeCombatir: window.puedeCombatir, gameOver: window.gameOver
        };

        try {
            // Tu amigo ocupa el lado "jugador"
            for (let i = 0; i < tablero.length; i++) tablero[i] = null;
            boardAmigo.forEach(function (item) {
                const u = _crearUnidadObservada(item);
                if (!u) return;
                const pos = Math.max(0, Math.min(tablero.length - 1, item.pos | 0));
                if (!tablero[pos]) tablero[pos] = u;
                else { const libre = tablero.findIndex(function (x) { return !x; }); if (libre >= 0) tablero[libre] = u; }
            });

            // Rival del amigo en el lado "enemigo"
            if (asig.tipo === 'ia') {
                const eq = construirEquipoIA(asig.nivel || 2, asig.seed || 1, asig.nombre, (msg && msg.round) || fase);
                cargarEnemigo(eq, [], [], true);
            } else if (asig.rivalId && boards[asig.rivalId]) {
                cargarEnemigo(boards[asig.rivalId], [], []);
            } else {
                cargarEnemigo([], [], []);
            }

            try { window.rivalActual = { nombre: asig.nombre || 'Rival', avatar: asig.avatar || 'rojo', esMonstruo: false }; } catch (e) { }
            try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }

            // Ver el combate sin que te afecte
            window.puedeCombatir = function () { return true; };
            window.gameOver = function () { };
            window._observandoCombateAmigo = true;
            window._modoSpectadorCombate = true;
            vidaJugador = Math.max(1, (pAmigo && typeof pAmigo.hp === 'number') ? pAmigo.hp : 50);

            await origCombatir();
        } catch (e) { }
        finally {
            window._observandoCombateAmigo = false;
            window._modoSpectadorCombate = false;
            window.puedeCombatir = guardado.puedeCombatir;
            window.gameOver = guardado.gameOver;
            try {
                if (typeof tablero !== 'undefined' && Array.isArray(tablero)) tablero = guardado.tablero;
                if (typeof banquillo !== 'undefined' && Array.isArray(banquillo)) banquillo = guardado.banquillo;
                if (typeof baulObjetos !== 'undefined') baulObjetos = guardado.baul;
                vidaJugador = guardado.hp; oro = guardado.oro; nivelJugador = guardado.nivel;
                experiencia = guardado.xp; racha = guardado.racha; victorias = guardado.victorias;
                fase = guardado.fase; ronda = guardado.ronda;
                if (typeof renderizar === 'function') renderizar();
                if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
            } catch (e) { }
            setStatus('\uD83D\uDC41\uFE0F Eliminado \u00b7 has visto el combate de ' + nombreAmigo);
        }
    }

    function resolverRonda(msg) {
        // Al empezar el combate: si el baul estaba abierto, pasar a sinergias
        try { if (typeof window.cerrarBaulAlEmpezarCombate === 'function') window.cerrarBaulAlEmpezarCombate(); } catch (e) { }
        // Si es ronda de objetos y no te dio tiempo a comprar, se compra uno al azar
        try {
            if (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(msg && msg.round)) {
                if (typeof _autoComprarObjetoSiToca === 'function') _autoComprarObjetoSiToca();
            }
        } catch (e) { }
        // ✅ Ya ha empezado la partida online (permite el diálogo de ronda)
        window._rondaOnlineEmpezada = true;

        // 👁️ Espectador: no juega, solo espera (el ranking se va actualizando)
        if (window._modoSpectador) {
            _combateEnCursoLocal = false;
            // Espectar el combate del amigo (si sigue vivo)
            try { _espectarCombateAmigo(msg); } catch (e) { setStatus('👁️ Eliminado · espectando la partida'); }
            return;
        }

        try { cerrarEspiaOnline(true); } catch (e) { }
        window._rivalEspectado = null;
        window._onlineEspiando = false;
        estadoOnline = 'combat';
        try { if (typeof pararPrepAuto === 'function') pararPrepAuto(); } catch (e) { }
        _combateEnCursoLocal = true;
        try { const b = document.getElementById('btnCombatirFijo'); if (b) b.disabled = true; } catch (e) { }
        window._ultimoAmigoBoardStr = null;
        const pids = msg.players || [];
        const otro = pids.find(x => x !== pid);
        try { if (typeof cerrarTienda === 'function') cerrarTienda(); } catch (e) { }
        // (En online no forzamos los candados de compra: dejamos que la tienda
        //  se abra normal en ronda 2/objetos. puedeCombatir ya está anulado.)
        // 🏆 ¿Contra quién juegas esta ronda? (torneo de 8)
        const asig = (msg.asignaciones && msg.asignaciones[pid]) ? msg.asignaciones[pid] : null;

        if (msg.roundType !== 'pve' && asig && asig.tipo === 'ia') {
            // 🤖 Contra una IA del torneo: carga su equipo y pelea en vivo
            const equipoIA = construirEquipoIA(asig.nivel || 2, asig.seed || 1, asig.nombre, msg.round || fase);
            cargarEnemigo(equipoIA, [], [], true);
            const rvTorneo = (window._torneoOnline && (window._torneoOnline.participantes || []).find(p => p.id === asig.rivalId)) || null;
            window._rivalOnlineActual = {
                id: asig.rivalId || ('ia-ronda-' + (msg.round || fase)), tipo: 'ia', fantasma: !!asig.fantasma,
                nombre: asig.nombre, avatar: asig.avatar, nivel: asig.nivel || 2, seed: asig.seed || 0,
                hp: (rvTorneo && typeof rvTorneo.hp === 'number') ? rvTorneo.hp : null,
                racha: (rvTorneo && typeof rvTorneo.racha === 'number') ? rvTorneo.racha : 0,
                oro: (rvTorneo && typeof rvTorneo.oro === 'number') ? rvTorneo.oro : null
            };
            try {
                window.rivalActual = { nombre: asig.nombre, avatar: asig.avatar, esMonstruo: false };
                if (typeof renderizar === 'function') renderizar();
            } catch (e) { }
            setStatus('⚔️ Combate contra ' + asig.nombre + ' (IA)');
        } else if (msg.roundType === 'pvp') {
            cargarEnemigo(
                (msg.boards && msg.boards[otro]) || [],
                (amigo && Array.isArray(amigo.bench)) ? amigo.bench : [],
                (amigo && Array.isArray(amigo.baul)) ? amigo.baul : []
            );
            try {
                const t = window._torneoOnline;
                const rv = t && (t.participantes || []).find(p => p.id === otro);
                window._rivalOnlineActual = {
                    id: otro, tipo: 'humano', nombre: (rv && rv.nombre) || (amigo && amigo.name) || 'Tu amigo',
                    avatar: (rv && rv.avatar) || (amigo && amigo.avatar) || 'rojo',
                    nivel: (rv && rv.nivel) || (amigo && amigo.nivel) || 1,
                    hp: (rv && rv.hp != null ? rv.hp : (amigo ? amigo.hp : null)),
                    racha: amigo ? amigo.racha : 0, oro: amigo ? amigo.oro : null
                };
                window.rivalActual = { nombre: window._rivalOnlineActual.nombre, avatar: window._rivalOnlineActual.avatar, esMonstruo: false };
                if (typeof renderizar === 'function') renderizar();
            } catch (e) { }
            setStatus('⚔️ Combate contra ' + ((amigo && amigo.name) || 'tu amigo'));
        } else {
            // PvE: el monstruo ya lo pone el juego para la ronda; solo spawnear si falta
            try {
                const hayMonstruo = (typeof enemyBoard !== 'undefined' && enemyBoard) ? enemyBoard.some(u => u && u.esMonstruo) : false;
                if (!hayMonstruo && typeof spawnearMonstruoPvE === 'function') spawnearMonstruoPvE(msg.round);
            } catch (e) { }
            window._rivalOnlineActual = { tipo: 'monstruo', nombre: 'Monstruo', esMonstruo: true };
            setStatus('👾 Ronda PvE: combate contra el monstruo');
        }
        try { actualizarPanel(); } catch (e) { }
        setTimeout(() => {
            try { if (origCombatir) origCombatir(); } catch (e) { }
            const iv = setInterval(() => {
                const sigue = (typeof combatiendo !== 'undefined' && combatiendo) || window._finRondaEnCurso || window._celebrandoFinRonda;
                if (!sigue) { clearInterval(iv); finalizarRonda(); }
            }, 600);
        }, 350);
    }

    // ============================================================
    // 🏆 RIVAL DE LA RONDA (participante del torneo online)
    // ============================================================
    function _participanteTorneo(id) {
        const t = window._torneoOnline;
        if (!t || !Array.isArray(t.participantes)) return null;
        return t.participantes.find(p => p.id === id) || null;
    }

    function _miRivalTorneo() {
        const t = window._torneoOnline;
        if (!t || !t.rivales) return null;
        const rid = t.rivales[pid];
        return rid ? _participanteTorneo(rid) : null;
    }

    // Semilla de la pareja actual: el servidor usa esta misma al resolver
    // la ronda, así el equipo IA de preparación y el del combate coinciden.
    function _seedRivalOnline(rv) {
        if (!rv) return 1;
        // Semilla PROPIA del participante: mismo equipo en todas las rondas
        // y en ambos clientes (y coincide con el coste que cobra el servidor).
        return rv.seed || 1;
    }

    // Mantiene actualizado a quién te enfrentas (humano o IA) según el torneo.
    function _actualizarRivalOnline() {
        if (window._modoSpectador) return;
        const rv = _miRivalTorneo();
        if (!rv) { window._rivalOnlineActual = null; return; }
        const esHumano = (rv.tipo === 'humano');
        const a = (esHumano && amigo && amigo.pid === rv.id) ? amigo : null;
        const nivelRival = (esHumano && a && typeof a.nivel === 'number') ? a.nivel : (rv.nivel || 2);
        window._rivalOnlineActual = {
            id: rv.id, tipo: rv.tipo, nombre: rv.nombre, avatar: rv.avatar,
            nivel: nivelRival, seed: _seedRivalOnline(rv),
            hp: (rv.hp != null ? rv.hp : (a ? a.hp : null)),
            racha: (typeof rv.racha === 'number') ? rv.racha : (a && typeof a.racha === 'number' ? a.racha : 0),
            oro: (rv.oro != null) ? rv.oro : (a ? a.oro : null),
            fantasma: false
        };
    }

    // Pinta el equipo del rival de esta ronda (tablero + banco + baúl).
    function _mostrarRivalOnline() {
        // No recargar en pleno combate (rompería las unidades que pelean);
        // sí se puede restaurar en prep/waiting tras salir del espía.
        if (estadoOnline === 'combat') return;
        if (window._modoSpectador || window._onlineEspiando) return;
        if (esPvERonda()) return;
        const rv = window._rivalOnlineActual;
        if (!rv) return;

        if (rv.tipo === 'humano') {
            if (!amigo || !Array.isArray(amigo.board)) return;
            const sig = JSON.stringify([amigo.board, amigo.bench || [], amigo.baul || []]);
            if (sig === window._ultimoAmigoBoardStr) return;
            window._ultimoAmigoBoardStr = sig;
            cargarEnemigo(amigo.board, amigo.bench, amigo.baul);
        } else {
            const sig = 'ia|' + rv.id + '|' + rv.nivel + '|' + rv.seed;
            if (sig === window._ultimaFirmaRivalIA) return;
            window._ultimaFirmaRivalIA = sig;
            const rondaActual = (window._torneoOnline && window._torneoOnline.ronda) || (typeof fase !== 'undefined' ? fase : 99);
            cargarEnemigo(construirEquipoIA(rv.nivel || 2, rv.seed || 1, rv.nombre, rondaActual), [], [], true);
        }
        try {
            window.rivalActual = { nombre: rv.nombre, avatar: rv.avatar, esMonstruo: false };
            if (typeof renderizar === 'function') renderizar();
        } catch (e) { }
    }

    // 🏷️ Aviso superior de espía (mismo estilo que el modo 1J)
    function _mostrarAvisoEspia(nombre) {
        let aviso = document.getElementById('avisoEspia');
        if (!aviso) {
            aviso = document.createElement('div');
            aviso.id = 'avisoEspia';
            aviso.className = 'aviso-espia';
            document.body.appendChild(aviso);
        }
        aviso.innerHTML = '<span>👀 <strong>' + _esc(nombre) + '</strong></span>';
        document.body.classList.add('modo-espia');
        // 👀 La TIENDA pasa a ser "MI EQUIPO" y COMPRAR XP se oculta
        try { if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda(); } catch (e) { }
    }

    // Salir del espía: quita el aviso y vuelve al rival real de la ronda.
    function cerrarEspiaOnline(silencioso) {
        const estaba = !!window._onlineEspiando;
        // 🎉 Cambia el tablero observado (se sale del espía online): se corta
        //    cualquier celebración de fin de combate pendiente.
        if (estaba) {
            try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('cambio de tablero observado (espía online)'); } catch (e) { }
        }
        const nombreEspiado = window._espiaNombre || null;
        window._onlineEspiando = false;
        window._rivalEspectado = null;
        const aviso = document.getElementById('avisoEspia');
        if (aviso) aviso.remove();
        document.body.classList.remove('modo-espia');
        try { if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda(); } catch (e) { }
        if (!estaba || silencioso) {
            window._espiaNombre = null;
            window._espiaRivalAnterior = null;
            return;
        }

        window._ultimoAmigoBoardStr = null;
        window._ultimaFirmaRivalIA = null;
        try {
            if (window._modoSpectador) {
                if (amigo && Array.isArray(amigo.board)) {
                    cargarEnemigo(amigo.board, amigo.bench, amigo.baul);
                    window.rivalActual = { nombre: amigo.name || 'Amigo', avatar: amigo.avatar || 'rojo', esMonstruo: false };
                }
            } else {
                _mostrarRivalOnline();
            }
        } catch (e) { }
        // Si no se pudo recargar (p. ej. ronda PvE), volver al rival anterior.
        if (!window.rivalActual || (nombreEspiado && window.rivalActual.nombre === nombreEspiado)) {
            window.rivalActual = window._espiaRivalAnterior || null;
        }
        // Último respaldo: usar el rival real de la ronda (si no es PvE).
        if (!window.rivalActual && !esPvERonda() && window._rivalOnlineActual) {
            const rvReal = window._rivalOnlineActual;
            window.rivalActual = { nombre: rvReal.nombre, avatar: rvReal.avatar, esMonstruo: false };
        }
        window._espiaNombre = null;
        window._espiaRivalAnterior = null;
        try { actualizarPanel(); } catch (e) { }
    }
    window.cerrarEspiaOnline = cerrarEspiaOnline;

    // 👁️ Espiar cualquier participante desde el ranking (incluido espectador)
    function espiarParticipanteOnline(p) {
        if (!p) return;
        // 👤 Pulsar sobre tu propia fila vuelve a tu equipo (sale del espía).
        if (p.id === pid) {
            if (window._onlineEspiando) cerrarEspiaOnline();
            return;
        }
        // 🔊 Sonido al pulsar un rival en el ranking
        if (typeof playSonidoRankingRival === 'function') playSonidoRankingRival();
        // No cambiar el tablero en mitad de un combate en vivo.
        if (estadoOnline === 'combat' && !window._modoSpectador) return;
        if (p.tipo === 'humano') {
            if (!amigo || amigo.pid !== p.id || !Array.isArray(amigo.board)) {
                setStatus('👁️ Aún no hay datos del equipo de ' + p.nombre);
                return;
            }
            cargarEnemigo(amigo.board, amigo.bench, amigo.baul);
        } else {
            // Si es el rival de esta ronda, usa la semilla de la pareja
            // (así el espionaje coincide con el equipo que pelea).
            const rondaEspia = (window._torneoOnline && window._torneoOnline.ronda) || (typeof fase !== 'undefined' ? fase : 99);
            cargarEnemigo(construirEquipoIA(p.nivel || 2, _seedRivalOnline(p), p.nombre, rondaEspia), [], [], true);
        }
        window._rivalEspectado = {
            id: p.id, tipo: p.tipo, nombre: p.nombre, avatar: p.avatar,
            nivel: p.nivel || 2, seed: _seedRivalOnline(p), hp: p.hp,
            racha: (typeof p.racha === 'number') ? p.racha : 0,
            oro: (typeof p.oro === 'number') ? p.oro : null
        };
        window._espiaNombre = p.nombre;
        window._espiaRivalAnterior = window.rivalActual ? { ...window.rivalActual } : null;
        window._onlineEspiando = true;
        window.rivalActual = { nombre: p.nombre, avatar: p.avatar, esMonstruo: false };
        _mostrarAvisoEspia(p.nombre);
        setStatus('👁️ Viendo el equipo de ' + p.nombre + (window._modoSpectador ? ' · espectador' : ''));
    }
    window.espiarParticipanteOnline = espiarParticipanteOnline;

    // El pintor local de torneo (torneo.js) escribe onclick en las filas;
    // en online usamos un listener delegado en captura para espiar.
    function _hookRankingOnline() {
        const panel = document.getElementById('rankingTorneo');
        if (!panel || panel.__onlineClickHook) return;
        panel.__onlineClickHook = true;
        panel.addEventListener('click', function (e) {
            if (!window._modoOnline) return;
            const row = e.target && e.target.closest ? e.target.closest('.ranking-item[data-online-pid]') : null;
            if (!row) return;
            const id = row.getAttribute('data-online-pid');
            if (!id) return;
            if (id === pid) {
                if (window._onlineEspiando) {
                    e.preventDefault();
                    e.stopPropagation();
                    cerrarEspiaOnline();
                }
                return;
            }
            const p = _participanteTorneo(id);
            if (!p) return;
            e.preventDefault();
            e.stopPropagation();
            espiarParticipanteOnline(p);
        }, true);
    }

    // ---------- SSE ----------
    function conectar() {
        // Partida online nueva: hasta que se resuelva la 1ª ronda no hay diálogos
        window._rondaOnlineEmpezada = false;

        // Entrar a la sala (dispara el reinicio de marcador de partida en el servidor)
        try { fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: sala, pid, name: nombreActual() }) }); } catch (e) { }
        if (es) es.close();

        // 🎬 Al entrar en la partida online: mensaje de la ronda 1 al segundo
        try {
            setTimeout(() => {
                try {
                    if (window._dialogoIntroOnlineMostrado) return;
                    window._dialogoIntroOnlineMostrado = true;
                    const cfg = (typeof MONSTRUOS_PVE !== 'undefined') ? MONSTRUOS_PVE[1] : null;
                    if (cfg && cfg.descripcion && typeof mostrarConsejoJugadorPvE === 'function') {
                        window._rondaOnlineEmpezada = true;   // ya se está jugando
                        mostrarConsejoJugadorPvE(cfg.descripcion, 6000);
                    }
                } catch (e) { }
            }, 1000);
        } catch (e) { }

        es = new EventSource('/api/events?room=' + encodeURIComponent(sala) + '&pid=' + encodeURIComponent(pid));
        es.onmessage = (ev) => {
            let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
            if (msg.type === 'state') {
                const otros = (msg.players || []).filter(p => p.pid !== pid);
                amigo = otros[0] || null; window._amigo = amigo;
                // 🌐 Refrescar el lobby del menú de selección (avatar del amigo)
                try {
                    if (typeof window.actualizarLobbyOnlineMenu === 'function') {
                        window.actualizarLobbyOnlineMenu({ amigo, players: msg.players || [] });
                    }
                } catch (e) { }

                // 🏆 Torneo online (2 humanos + 6 IA): pintar ranking de 8
                window._torneoOnline = msg.torneo || null;
                try { pintarRankingTorneoOnline(msg.torneo); } catch (e) { }
                try { _actualizarRivalOnline(); } catch (e) { }

                // 👁️ ¿Estoy eliminado? → modo espectador
                try {
                    const yo = msg.torneo && (msg.torneo.participantes || []).find(p => p.id === pid);
                    const eliminado = !!(yo && yo.eliminado);
                    window._modoSpectador = eliminado;
                    if (eliminado) {
                        try { cerrarEspiaOnline(true); } catch (e) { }
                        window._rivalOnlineActual = null;
                        window._onlineEspiando = false;
                        window._rivalEspectado = null;
                    }
                    if (eliminado !== window._modoEspectadorActivo) {
                        window._modoEspectadorActivo = eliminado;
                        aplicarModoEspectador(eliminado);
                    }
                } catch (e) { }

                // Durante la preparación se ve el equipo del PRÓXIMO rival
                // (humano o IA), no siempre el del amigo.
                try { _mostrarRivalOnline(); } catch (e) { }
                actualizarPanel();
            } else if (msg.type === 'torneoFin') {
                try { cerrarEspiaOnline(true); } catch (e) { }
                try { clearTimeout(window._timerTicksOnline); } catch (e) { }
                try {
                    let puesto = 8;
                    let total = 8;
                    if (Array.isArray(msg.posiciones)) {
                        total = msg.posiciones.length || 8;
                        const mia = msg.posiciones.findIndex(function (x) { return x && x.id === pid; });
                        puesto = mia >= 0 ? (mia + 1) : total;
                    }
                    _registrarHistorialOnline({ victoria: puesto === 1, puesto: puesto, total: total, ronda: (typeof fase !== 'undefined' ? fase : 1), posiciones: msg.posiciones });
                } catch (e) { }
                try { mostrarFinTorneoOnline(msg.posiciones); } catch (e) { }
            } else if (msg.type === 'torneoReset') {
                // 🔄 El rival (o tú) ha pedido revancha → recargar y volver a la sala
                try { location.reload(); } catch (e) { }
            } else if (msg.type === 'resolve') {
                resolverRonda(msg);
            } else if (msg.type === 'nextRound') {
                // 🎉 Nueva ronda del servidor: se corta cualquier celebración pendiente.
                try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('siguiente ronda (online)'); } catch (e) { }
                try { cerrarEspiaOnline(true); } catch (e) { }
                estadoOnline = 'prep';
                _combateEnCursoLocal = false;
                window._ultimoAmigoBoardStr = null;
                window._ultimaFirmaRivalIA = null;
                window._rivalEspectado = null;
                window._onlineEspiando = false;
                window._ultimaVictoriaJugador = undefined;
                window._ultimoDanoRecibidoJugador = 0;
                window._ticksOnlineOcultos = false;
                window._ultimaFirmaRankingOnline = '';
                // Sincronizar la ronda del cliente con la del servidor (PvE/PvP bien)
                try { if (typeof msg.round === 'number') { fase = msg.round; ronda = msg.round; } } catch (e) { }
                // HP autoritativa del servidor (la misma en ambos clientes)
                try {
                    if (Array.isArray(msg.hp)) {
                        const mio = msg.hp.find(h => h && h.pid === pid);
                        if (mio && typeof mio.hp === 'number') { vidaJugador = mio.hp; }
                    }
                } catch (e) { }
                // Ranking/parejas de la ronda nueva
                try {
                    if (msg.torneo) {
                        window._torneoOnline = msg.torneo;
                        pintarRankingTorneoOnline(msg.torneo);
                        _programarOcultarTicksOnline();
                        const yoT = (msg.torneo.participantes || []).find(p => p.id === pid);
                        if (yoT && yoT.eliminado && !window._modoSpectador) {
                            window._modoSpectador = true;
                            aplicarModoEspectador(true);
                        }
                    }
                    _actualizarRivalOnline();
                } catch (e) { }
                if (window._modoSpectador) {
                    setStatus('👁️ Eliminado · espectando la partida');
                } else if (typeof msg.round === 'number') {
                    setStatus('Ronda ' + msg.round + ': prepara y pulsa COMBATIR (Listo).');
                    try {
                        if (typeof iniciarPrepAuto === 'function') {
                            const rest = (msg.prepUntil && msg.prepUntil > Date.now())
                                ? Math.max(3, Math.round((msg.prepUntil - Date.now()) / 1000)) : null;
                            if (rest) iniciarPrepAuto(rest); else iniciarPrepAuto();
                        }
                    } catch (e) { }
                } else {
                    setStatus('Prepara y pulsa COMBATIR (Listo).');
                }
                // Abrir la tienda de la ronda nueva UNA sola vez por ronda.
                try {
                    window._tiendaRondaOnline = window._tiendaRondaOnline || {};
                    const r = (typeof msg.round === 'number') ? msg.round : (typeof fase !== 'undefined' ? fase : 0);
                    if (!window._modoSpectador && r && !window._tiendaRondaOnline[r]) {
                        window._tiendaRondaOnline[r] = true;
                        setTimeout(() => {
                            try {
                                if (window._modoSpectador) return;
                                const yoT = window._torneoOnline && (window._torneoOnline.participantes || []).find(p => p.id === pid);
                                if (yoT && yoT.eliminado) { window._modoSpectador = true; return; }
                                if (typeof mostrarTiendaPostRonda === 'function') mostrarTiendaPostRonda();
                                else if (typeof asegurarTiendaDeRonda === 'function') asegurarTiendaDeRonda();
                            } catch (e) { }
                        }, 700);
                    }
                } catch (e) { }
            } else if (msg.type === 'matchEnd') {
                try { cerrarEspiaOnline(true); } catch (e) { }
                estadoOnline = 'ended';
                _combateEnCursoLocal = false;
                const empate = (msg.winner == null);
                const gane = (msg.winner === pid);
                setStatus(empate ? '🤝 Empate / fin de partida' : (gane ? '🏆 ¡GANASTE la partida!' : '💀 Has perdido la partida.'));

                // 🏆 Logro online (una vez por partida)
                if (typeof Logros !== 'undefined') {
                    Logros.evento('online_fin', {
                        gane: gane === true,
                        empate: empate,
                        partida: (sala || '') + ':' + Date.now()
                    });
                }
                try { _registrarHistorialOnline({ victoria: gane === true, puesto: gane ? 1 : 2, total: 2, ronda: msg.round }); } catch (e) { }
                try { if (window.recOnline && window.recOnline.limpiar) window.recOnline.limpiar(); } catch (e) { }
                mostrarResultadosFinalesOnline(msg.hp, { empate: empate, ronda: msg.round, gane: gane });
            }
        };
    }


    // ---------- Historial + ultimas partidas (tambien en online) ----------
    function _registrarHistorialOnline(opts) {
        opts = opts || {};
        try {
            const gane = (opts.victoria === true);
            // Panel "Ultimas partidas"
            if (typeof window.upRegistrarFin === 'function') {
                window.upRegistrarFin(gane ? 'victoria' : 'derrota');
            }
            // Historial del Panel de Usuario
            if (window.HistorialPartidas && typeof window.HistorialPartidas.registrar === 'function') {
                const unidadAJson = function (u) {
                    const poke = (u && u.pokemon) ? u.pokemon : {};
                    return {
                        nombre: poke.nombre || '',
                        spriteId: poke.spriteId || poke.id,
                        nivel: u ? u.nivel : 1,
                        esShiny: (u && u.esShiny === true) || poke.shiny === true,
                        objetos: (u && Array.isArray(u.objetos)) ? u.objetos.slice() : []
                    };
                };
                const equipo = (typeof tablero !== 'undefined' && Array.isArray(tablero))
                    ? tablero.filter(Boolean).map(unidadAJson) : [];
                // Solo sinergias realmente activas (nivel 2 o más)
                const sinergias = ((window.sinergiasActuales && window.sinergiasActuales.player) || [])
                    .map(function (x) {
                        return { nombre: x.nombre, nivel: x.nivelActual || 1, esClase: (x.tipo === 'clase') };
                    })
                    .filter(function (x) { return (Number(x.nivel) || 0) >= 2; });
                // Snapshot del ranking COMPLETO (los 8 participantes) para que
                // la lupa del historial muestre todos los equipos de la partida.
                let jugadoresSnap = [];
                try {
                    const tor = window._torneoOnline || null;
                    // El servidor manda el ranking final con el tablero real de cada humano
                    const posFinales = Array.isArray(opts.posiciones) ? opts.posiciones.slice() : null;
                    const parts = posFinales
                        ? posFinales.map(function (p3) {
                            return { id: p3.id, pos: p3.pos, tipo: p3.tipo, nombre: p3.nombre, avatar: p3.avatar,
                                     hp: p3.hp, nivel: p3.nivel, seed: p3.seed, board: p3.board, eliminado: false };
                          })
                        : ((tor && Array.isArray(tor.participantes)) ? tor.participantes.slice() : []);
                    const rondaFin = (typeof fase !== 'undefined') ? fase : (opts.ronda || 1);
                    // 🏅 El servidor manda `posiciones` YA ordenadas por puesto.
                    // Antes se reordenaba por HP y el historial podía mostrar
                    // a los rivales (y a ti) en un orden incorrecto.
                    let orden;
                    if (posFinales) {
                        const tienenPos = parts.length > 0 && parts.every(function (p) { return Number(p.pos) > 0; });
                        orden = tienenPos
                            ? parts.slice().sort(function (a, b) { return (Number(a.pos) || 0) - (Number(b.pos) || 0); })
                            : parts.slice(); // ya vienen en orden de posición
                    } else {
                        orden = parts.slice().sort(function (a, b) {
                            const ea = a.eliminado ? 1 : 0, eb = b.eliminado ? 1 : 0;
                            if (ea !== eb) return ea - eb;
                            return (b.hp || 0) - (a.hp || 0);
                        });
                    }
                    jugadoresSnap = orden.map(function (p2) {
                        // Cada participante va protegido: si uno falla (p. ej. un
                        // tablero humano antiguo con huecos) no se pierden los demas.
                        try {
                            const esYo = (p2.id === pid);
                            let equipoJ = [];
                            if (esYo) {
                                equipoJ = equipo;
                            } else if (p2.tipo === 'humano') {
                                const amigoObj = amigo || window._amigo || null;
                                const boardJ = (Array.isArray(p2.board) && p2.board.length)
                                    ? p2.board
                                    : ((amigoObj && Array.isArray(amigoObj.board)) ? amigoObj.board : []);
                                equipoJ = boardJ.filter(Boolean).map(function (it) {
                                    const d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(it.nombre) : null;
                                    return {
                                        nombre: it.nombre, spriteId: (it.spriteId || (d && d.spriteId) || it.baseId),
                                        nivel: it.nivel || 1, esShiny: it.shiny === true,
                                        objetos: Array.isArray(it.objetos) ? it.objetos.slice() : []
                                    };
                                }).filter(function (u) { return u && u.nombre; });
                            } else {
                                try {
                                    const eq = construirEquipoIA(p2.nivel || 2, p2.seed || 1, p2.nombre, rondaFin);
                                    equipoJ = (eq || []).map(function (u) {
                                        const d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(u.nombre) : null;
                                        return {
                                            nombre: u.nombre, spriteId: u.spriteId || (d && d.spriteId) || u.baseId || 0,
                                            nivel: u.nivel || 1, esShiny: u.shiny === true,
                                            objetos: Array.isArray(u.objetos) ? u.objetos.slice() : []
                                        };
                                    }).filter(function (u) { return u && u.nombre; });
                                } catch (e) { equipoJ = []; }
                            }
                            const sinMap = {};
                            // Solo las sinergias ACTIVAS de cada equipo (tambien las de los rivales)
                            if (esYo && Array.isArray(sinergias) && sinergias.length) {
                                sinergias.forEach(function (x) {
                                    if (x && x.nombre) sinMap[x.nombre] = { nivel: x.nivel || 1, esClase: !!x.esClase };
                                });
                            } else {
                                const mapaSin = _sinergiasDeEquipo(equipoJ) || {};
                                Object.keys(mapaSin).forEach(function (k) {
                                    if (!k) return;
                                    sinMap[k] = { nivel: (mapaSin[k] && mapaSin[k].nivel) || 1, esClase: !!(mapaSin[k] && mapaSin[k].esClase) };
                                });
                            }
                            return {
                                esJugador: esYo,
                                nombre: p2.nombre || '?',
                                avatar: p2.avatar || 'rojo',
                                carpeta: esYo ? 'jugador' : 'rivales',
                                vida: (typeof p2.hp === 'number') ? p2.hp : null,
                                equipo: equipoJ,
                                sinergias: sinMap
                            };
                        } catch (err) {
                            try { window._histSnapshotErr = (err && err.message) || String(err); } catch (e2) { }
                            return {
                                esJugador: p2.id === pid,
                                nombre: p2.nombre || '?',
                                avatar: p2.avatar || 'rojo',
                                carpeta: p2.id === pid ? 'jugador' : 'rivales',
                                vida: (typeof p2.hp === 'number') ? p2.hp : null,
                                equipo: [],
                                sinergias: {}
                            };
                        }
                    });
                } catch (e) { window._histSnapshotErr = (e && e.message) || String(e); }

                window.HistorialPartidas.registrar({
                    puesto: opts.puesto || 1,
                    total: opts.total || 2,
                    ronda: (typeof fase !== 'undefined') ? fase : (opts.ronda || 1),
                    modo: 'online',
                    victoria: gane,
                    nivel: (typeof nivelJugador !== 'undefined') ? nivelJugador : 0,
                    equipo: equipo,
                    sinergias: sinergias,
                    jugadores: jugadoresSnap
                });
            }
        } catch (e) { }
    }

    // ---------- UI ----------
    function panel() {
        let el = document.getElementById('amistosoPanel');
        if (!el) {
            el = document.createElement('div');
            el.id = 'amistosoPanel';
            el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99998;background:rgba(15,23,42,.96);border:1px solid #2a4066;border-radius:12px;padding:12px;color:#e6eefc;font-family:Inter,system-ui,sans-serif;font-size:13px;max-width:260px;box-shadow:0 8px 30px rgba(0,0,0,.4);';
            document.body.appendChild(el);
        }
        el.innerHTML = `
            <div style="font-weight:800;color:#7fd4ff;margin-bottom:6px;">🌐 Amistoso 1v1</div>
            <div style="margin-bottom:4px;">Ronda <b id="amistosoRonda">1</b> · Sala <b style="letter-spacing:1px">${sala}</b></div>
            <div style="display:flex;gap:10px;margin:6px 0;">
                <div style="flex:1;text-align:center;"><div style="font-size:.72rem;color:#8fb0d6;">TÚ</div><div id="amistosoMiHp" style="font-weight:800;color:#4ade80;">—</div></div>
                <div style="flex:1;text-align:center;"><div style="font-size:.72rem;color:#8fb0d6;">VS</div></div>
                <div style="flex:1;text-align:center;"><div id="amistosoAmigoNombre" style="font-size:.72rem;color:#8fb0d6;">AMIGO</div><div id="amistosoAmigoHp" style="font-weight:800;color:#f87171;">—</div></div>
            </div>
            <div id="amistosoStatus" style="color:#8fb0d6;margin:6px 0;font-size:.78rem;">Conectando…</div>
            <div id="amistosoReady" style="font-size:.72rem;font-weight:700;color:#8fb0d6;border-top:1px solid #2a4066;padding-top:6px;">TÚ: ⏳ Preparando · AMIGO: ⏳ Preparando</div>
        `;
        if (panelTimer) clearInterval(panelTimer);
        panelTimer = setInterval(actualizarPanel, 1200);
    }
    function setStatus(t) { const s = document.getElementById('amistosoStatus'); if (s) s.textContent = t; }

    // ============================================================
    // 🏆 RANKING DEL TORNEO ONLINE (2 humanos + 6 IA = 8)
    // ============================================================
    // Firma del ranking: evita repintarlo cada segundo (el `-X` parpadeaba
    // porque se reiniciaba su animación con cada mensaje 'state').
    function _firmaRankingOnline(torneo, ocultarTicks) {
        if (!torneo) return 'none';
        try {
            return JSON.stringify({
                r: torneo.ronda, m: torneo.maxHp, v: torneo.rivales, o: !!ocultarTicks,
                p: (torneo.participantes || []).map(p => [p.id, p.tipo, p.nombre, p.avatar, p.hp, p.nivel, p.racha, p.eliminado, p.danoRonda, p.estadoRonda])
            });
        } catch (e) { return '' + Math.random(); }
    }

    function _programarOcultarTicksOnline() {
        try { clearTimeout(window._timerTicksOnline); } catch (e) { }
        window._timerTicksOnline = setTimeout(function () {
            window._ticksOnlineOcultos = true;
            try { if (window._torneoOnline) pintarRankingTorneoOnline(window._torneoOnline); } catch (e) { }
        }, 5000);
    }

    function pintarRankingTorneoOnline(torneo) {
        const panel = document.getElementById('rankingTorneo');
        if (!panel) return;

        // Si el servidor no manda el daño de la ronda, se calcula con la
        // diferencia de HP respecto al ultimo pintado (asi siempre se ve -X).
        try {
            if (torneo && Array.isArray(torneo.participantes)) {
                const prev = window._hpRankingOnline || {};
                torneo.participantes.forEach(function (p) {
                    const antes = prev[p.id];
                    const ahora = (typeof p.hp === 'number') ? p.hp : null;
                    if ((typeof p.danoRonda !== 'number' || p.danoRonda <= 0) &&
                        typeof antes === 'number' && typeof ahora === 'number' && antes > ahora) {
                        p.danoRonda = antes - ahora;
                    }
                    if (typeof ahora === 'number') prev[p.id] = ahora;
                });
                window._hpRankingOnline = prev;
            }
        } catch (e) { }
        if (!torneo || !Array.isArray(torneo.participantes)) {
            panel.style.display = 'none';
            window._ultimaFirmaRankingOnline = 'none';
            return;
        }

        const ocultarTicks = !!window._ticksOnlineOcultos;
        const firma = _firmaRankingOnline(torneo, ocultarTicks);
        if (firma === window._ultimaFirmaRankingOnline && panel.style.display !== 'none') return;
        window._ultimaFirmaRankingOnline = firma;

        const vivos = torneo.participantes.filter(p => !p.eliminado).sort((a, b) => b.hp - a.hp);
        const muertos = torneo.participantes.filter(p => p.eliminado).sort((a, b) => b.hp - a.hp);
        const lista = vivos.concat(muertos);
        const maxHp = torneo.maxHp || 50;

        const miPar = (torneo.parejas || []).find(par => Array.isArray(par) && par.includes(pid));
        const rivalId = (torneo.rivales && torneo.rivales[pid]) || (miPar ? miPar.find(x => x !== pid) : null);

        let html = '<div class="ranking-header">🏆 RANKING <span style="font-size:.6rem;color:#8fb0d6;">R' + (torneo.ronda || 1) + '</span></div>';

        lista.forEach((p, i) => {
            const esYo = p.id === pid;
            const esRival = (p.id === rivalId) && !esYo;
            const claseRacha = (typeof p.racha === 'number' && p.racha >= 3) ? 'racha-alta' : '';
            const clases = ['ranking-item', esYo ? 'jugador' : '', p.eliminado ? 'eliminado' : '', claseRacha, esRival ? 'pareja-activa' : ''].join(' ');
            const pct = Math.max(0, Math.min(100, (Math.max(0, p.hp) / maxHp) * 100));
            const carpeta = (p.tipo === 'humano') ? 'jugador' : 'rivales';
            const estrellita = (p.tipo === 'ia') ? ' 🤖' : '';
            const danoHtml = (!ocultarTicks && typeof p.danoRonda === 'number' && p.danoRonda > 0)
                ? `<div class="ranking-dano">-${p.danoRonda}</div>` : '';
            let estadoHtml = '';
            if (!ocultarTicks) {
                if (p.estadoRonda === 'win') estadoHtml = '<span class="ranking-estado win">✔</span>';
                else if (p.estadoRonda === 'loss') estadoHtml = '<span class="ranking-estado loss">✖</span>';
                else if (p.estadoRonda === 'bye') estadoHtml = '<span class="ranking-estado bye">–</span>';
            }
            html += `
                <div class="${clases}" data-online-pid="${_esc(p.id)}" title="${_esc(p.nombre)}${estrellita}${p.eliminado ? ' · eliminado' : ''}">
                    ${danoHtml}
                    <div class="ranking-pos">${i + 1}</div>
                    <div class="ranking-avatar-wrap">
                        <img class="ranking-avatar" src="assets/avatars/${carpeta}/${p.avatar}.webp" onerror="this.style.display='none'">
                        <span class="ranking-nivel">${p.nivel || 1}</span>
                    </div>
                    <div class="ranking-info">
                        <div class="ranking-nombre">${_esc(p.nombre)}${estrellita}</div>
                        <div class="ranking-hp-row">
                            <span class="ranking-hp-valor">${Math.max(0, p.hp)}</span>
                            <div class="ranking-hp-bar"><div class="ranking-hp-fill" style="width:${pct}%"></div></div>
                        </div>
                    </div>
                    ${estadoHtml}
                </div>`;
        });

        panel.innerHTML = html;
        panel.style.display = '';
    }
    window.pintarRankingTorneoOnline = pintarRankingTorneoOnline;

    // ============================================================
    // 👁️ MODO ESPECTADOR + FIN DE TORNEO (opción A)
    // ============================================================
    function aplicarModoEspectador(on) {
        try {
            let b = document.getElementById('spectatorBanner');
            if (on) {
                if (!b) {
                    b = document.createElement('div');
                    b.id = 'spectatorBanner';
                    b.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:100400;background:rgba(80,10,20,.95);border:1px solid #ef4444;border-radius:12px;padding:8px 16px;color:#ffe3e6;font-weight:800;font-family:Inter,system-ui,sans-serif;font-size:.8rem;box-shadow:0 8px 24px rgba(0,0,0,.5);';
                    b.textContent = '💀 Eliminado · modo espectador';
                    document.body.appendChild(b);
                }
                const btn = document.getElementById('btnCombatirFijo');
                if (btn) { btn.disabled = true; btn.style.opacity = '.45'; }
                window.puedeCombatir = function () { return false; };

                // 📱 En móvil, abrir el ranking desplegable para poder seguirlo
                try {
                    if (window.matchMedia('(max-height: 700px) and (max-width: 1100px)').matches) {
                        document.body.classList.add('mob-ranking-open');
                    }
                } catch (e) { }
            } else {
                if (b) b.remove();
            }
        } catch (e) { }
    }

    // Sinergias (tipos + clases) a partir de un equipo del resumen
    function _sinergiasDeEquipo(equipo) {
        const tipos = {}, clases = {};
        (equipo || []).forEach(it => {
            const d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(it.nombre) : null;
            (it.tipos || (d && d.tipos) || []).forEach(t => tipos[t] = (tipos[t] || 0) + 1);
            const cl = it.clase || (d && d.clase) || '';
            if (cl) clases[cl] = (clases[cl] || 0) + 1;
        });
        const out = {};
        Object.keys(tipos).forEach(t => { if (tipos[t] >= 2) out[t] = { nivel: tipos[t], esClase: false }; });
        Object.keys(clases).forEach(c => { if (clases[c] >= 2) out[c] = { nivel: clases[c], esClase: true }; });
        return out;
    }

    // 🏆 Pantalla final del torneo online: igual que la del 1J
    //    (posición · entrenador · equipo con estrellas y objetos · sinergias)
    // ------------------------------------------------------------
    // FIN DE TORNEO: 1) resumen con TU puesto, equipo y sinergias
    //                2) ranking completo con el resto de rivales
    // ------------------------------------------------------------
    function _mostrarResumenPuesto(posiciones, siguiente) {
        try {
            const lista = Array.isArray(posiciones) ? posiciones : [];
            const mia = lista.findIndex(function (x) { return x && x.id === pid; });
            const puesto = (mia >= 0) ? (mia + 1) : (lista.length || 8);
            const total = lista.length || 8;

            // 🏅 Mismo texto que en 1 jugador: "Primera Posición", etc.
            const _nombresPuesto = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
            const _nombrePuesto = _nombresPuesto[puesto - 1];
            const tituloP = _nombrePuesto ? (_nombrePuesto + ' Posición') : 'Torneo Finalizado';

            // Tu equipo
            let equipoHtml = '';
            try {
                const t = (typeof tablero !== 'undefined' && Array.isArray(tablero)) ? tablero.filter(Boolean) : [];
                t.slice(0, 10).forEach(function (u) {
                    const poke = (u && u.pokemon) ? u.pokemon : {};
                    const nombre = poke.nombre || '';
                    const spr = (typeof getSpriteUrl === 'function') ? getSpriteUrl(poke.spriteId || poke.id, nombre, u.esShiny === true || poke.shiny === true) : '';
                    let est = '';
                    for (let k = 0; k < Math.max(1, Math.min(3, u.nivel || 1)); k++) est += '\u2605';
                    equipoHtml += '<div style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;margin:3px;">' +
                        (spr ? '<img src="' + spr + '" alt="" style="width:46px;height:46px;object-fit:contain;" onerror="this.style.display=\'none\'">' : '') +
                        '<span style="font-size:.62rem;color:#fbbf24;font-weight:800;">' + est + '</span></div>';
                });
            } catch (e) { }

            // Tus sinergias
            let sinHtml = '';
            try {
                const sin = ((window.sinergiasActuales && window.sinergiasActuales.player) || [])
                    .filter(function (x) { return (Number(x.nivelActual || x.nivel) || 0) >= 2; })
                    .slice(0, 8);
                sin.forEach(function (x) {
                    let ico = '';
                    if (x.esClase || x.tipo === 'clase') {
                        if (typeof getIconoClase === 'function') ico = getIconoClase(x.nombre);
                    } else if (typeof getIconoTipo === 'function') {
                        ico = getIconoTipo(x.nombre);
                    }
                    sinHtml += '<span style="display:inline-flex;align-items:center;gap:4px;background:#12233c;border:1px solid #2a4066;border-radius:999px;padding:4px 10px;margin:3px;">' +
                        '<span>' + ico + '</span><b style="color:#e2e8f0;font-size:.78rem;">' + (x.nivelActual || x.nivel || 1) + '</b></span>';
                });
            } catch (e) { }

            const medalla = (puesto === 1) ? '\uD83E\uDD47' : ((puesto === 2) ? '\uD83E\uDD48' : ((puesto === 3) ? '\uD83E\uDD49' : (puesto + '\u00ba')));

            let ov = document.getElementById('finTorneoResumen');
            if (ov) ov.remove();
            ov = document.createElement('div');
            ov.id = 'finTorneoResumen';
            ov.style.cssText = 'position:fixed;inset:0;z-index:130500;background:rgba(4,10,22,.96);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Inter,system-ui,sans-serif;';
            ov.innerHTML =
                '<div style="max-width:720px;width:100%;background:linear-gradient(180deg,#0e1c30,#0a1424);border:2px solid #2a4066;' +
                'border-radius:22px;padding:26px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.6);">' +
                '<div style="font-size:1.5rem;font-weight:900;color:#fbbf24;letter-spacing:.02em;">' + tituloP + '</div>' +
                '<div style="margin:14px 0 6px;font-size:3.2rem;font-weight:900;color:#fff;line-height:1;">' + medalla + '</div>' +
                '<div style="font-size:1.05rem;font-weight:800;color:#cfe4ff;">Has quedado <b style="color:#fbbf24;">' + puesto + '\u00ba</b> de ' + total + '</div>' +
                (equipoHtml ? ('<div style="margin:18px 0 6px;font-size:.72rem;letter-spacing:.14em;color:#8fb0d6;font-weight:800;">TU EQUIPO</div>' +
                    '<div>' + equipoHtml + '</div>') : '') +
                (sinHtml ? ('<div style="margin:14px 0 4px;font-size:.72rem;letter-spacing:.14em;color:#8fb0d6;font-weight:800;">TUS SINERGIAS</div>' +
                    '<div>' + sinHtml + '</div>') : '') +
                '<button id="finTorneoVerRanking" style="margin-top:22px;background:linear-gradient(180deg,#fbbf24,#f59e0b);border:none;' +
                'color:#1a1305;font-weight:900;border-radius:12px;padding:14px 26px;font-size:.95rem;cursor:pointer;width:100%;">' +
                '\uD83C\uDFC6 VER RANKING COMPLETO</button>' +
                '</div>';
            document.body.appendChild(ov);
            try { if (typeof window.ocultarPanelesFinPartida === 'function') window.ocultarPanelesFinPartida(); } catch (e) { }

            const b = document.getElementById('finTorneoVerRanking');
            if (b) b.onclick = function () {
                try { ov.remove(); } catch (e) { }
                try { siguiente(); } catch (e) { }
            };
        } catch (e) {
            try { siguiente(); } catch (e2) { }
        }
    }

    function _pintarRankingFinalOnline(posiciones) {
        try {
            const overlay = document.getElementById('pantallaResultadosFinales');
            const lista = document.getElementById('resultadosLista');
            const titulo = document.getElementById('resultadosTitulo');
            const tiempoEl = document.getElementById('resultadosTiempo');
            if (!overlay || !lista) return;

            try {
                if (typeof window.ocultarPanelesFinPartida === 'function') window.ocultarPanelesFinPartida();
            } catch (e) { }

            if (titulo) {
                // 🏅 Puesto del jugador en palabras, igual que en 1 jugador.
                const _posJugador = (posiciones || []).findIndex(function (x) { return x && x.id === pid; });
                const _puestoJugador = _posJugador >= 0 ? (_posJugador + 1) : 0;
                const _nombresPuesto = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava'];
                const _nombrePuesto = _nombresPuesto[_puestoJugador - 1];
                titulo.textContent = _nombrePuesto ? (_nombrePuesto + ' Posición') :
                    ((typeof tJuego === 'function') ? tJuego('🏆 TORNEO FINALIZADO', '🏆 TOURNAMENT OVER') : '🏆 TORNEO FINALIZADO');
                titulo.style.color = (_puestoJugador === 1) ? '#fbbf24' : '#e2e8f0';
            }

            // Puesto conseguido, destacado antes del ranking completo
            try {
                const elP = document.getElementById('resultadosPuesto');
                if (elP) {
                    const mia = (posiciones || []).findIndex(function (x) { return x && x.id === pid; });
                    const total = (posiciones || []).length || 8;
                    if (mia >= 0) {
                        const puesto = mia + 1;
                        const txt = (puesto === 1) ? '🥇 Has quedado 1º' :
                            (puesto === 2) ? '🥈 Has quedado 2º' :
                                (puesto === 3) ? '🥉 Has quedado 3º' :
                                    ('Has quedado <b>' + puesto + 'º</b>');
                        elP.innerHTML = txt + ' <b>de ' + total + '</b>';
                        elP.classList.add('visible');
                        elP.style.display = 'inline-block';
                    } else {
                        elP.classList.remove('visible');
                        elP.style.display = 'none';
                    }
                }
            } catch (e) { }
            if (tiempoEl) tiempoEl.textContent = '';

            // Limpiar cosas que molestarían encima del resumen
            try { const b = document.getElementById('spectatorBanner'); if (b) b.remove(); } catch (e) { }
            try { document.body.classList.remove('mob-ranking-open'); } catch (e) { }
            try { if (typeof cerrarComicBubble === 'function') cerrarComicBubble(true); } catch (e) { }
            try { document.querySelectorAll('.comic-bubble').forEach(el => el.remove()); } catch (e) { }

            lista.innerHTML = '';

            (posiciones || []).forEach(p => {
                const fila = document.createElement('div');
                fila.className = `fila-resultado pos-${p.pos} ${p.id === pid ? 'es-jugador' : ''}`;

                let rango = String(p.pos);
                if (p.pos === 1) rango = '🥇';
                else if (p.pos === 2) rango = '🥈';
                else if (p.pos === 3) rango = '🥉';

                // Equipo: los humanos mandan su tablero; las IA se generan con su semilla
                const equipo = (p.tipo === 'humano')
                    ? (Array.isArray(p.board) ? p.board : [])
                    : construirEquipoIA(p.nivel || 2, p.seed || 1, p.nombre, (window._torneoOnline && window._torneoOnline.ronda) || 99);

                let equipoHtml = '';
                equipo.forEach(it => {
                    const d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(it.nombre) : null;
                    if (!d) return;
                    const sprite = (typeof getSpriteUrl === 'function') ? getSpriteUrl(it.spriteId || d.spriteId, it.nombre, it.shiny === true) : '';
                    const estrellas = (typeof getEstrellasUrl === 'function') ? getEstrellasUrl(it.nivel || 1) : '';

                    const objetos = Array.isArray(it.objetos) ? it.objetos : [];
                    let objetosHtml = '';
                    if (objetos.length) {
                        const iconos = objetos.map(nombreObj => {
                            const od = (typeof OBJETOS !== 'undefined') ? OBJETOS[nombreObj] : null;
                            const src = (od && od.emoji && String(od.emoji).includes('.webp')) ? od.emoji : null;
                            return src
                                ? `<img class="objeto-final-icon" src="${src}" alt="${_esc(nombreObj)}" title="${_esc(nombreObj)}" draggable="false" onerror="this.style.display='none'">`
                                : `<span class="objeto-final-emoji" title="${_esc(nombreObj)}">📦</span>`;
                        }).join('');
                        objetosHtml = `<div class="objetos-final">${iconos}</div>`;
                    }

                    equipoHtml += `<div class="unidad-final" title="${_esc(it.nombre)}">
                        <img src="${sprite}" onerror="this.style.display='none'">
                        ${estrellas ? `<img class="estrellas-final" src="${estrellas}">` : ''}
                        ${objetosHtml}
                    </div>`;
                });
                if (!equipoHtml) equipoHtml = `<span style="font-size:.7rem;color:#6b8aaa;font-style:italic;">Sin equipo</span>`;

                // Sinergias (todas)
                const sin = _sinergiasDeEquipo(equipo);
                let sinergiasHtml = '';
                Object.keys(sin).map(k => ({ nombre: k, nivel: sin[k].nivel, esClase: sin[k].esClase }))
                    .sort((a, b) => b.nivel - a.nivel)
                    .forEach(s => {
                        let icono = '';
                        try { icono = s.esClase ? getIconoClase(s.nombre) : getIconoTipo(s.nombre); } catch (e) { icono = ''; }
                        sinergiasHtml += `<div class="sinergia-icono-final" title="${_esc(s.nombre)}">${icono}<span class="lvl">${s.nivel}</span></div>`;
                    });

                fila.innerHTML = `
                    <div class="rango-badge pos-${p.pos}">${rango}</div>
                    <div class="info-entrenador">
                        <img src="assets/avatars/${p.tipo === 'humano' ? 'jugador' : 'rivales'}/${p.avatar}.webp" onerror="this.style.display='none'">
                        <div style="display:flex; flex-direction:column;">
                            <span class="nombre">${_esc(p.nombre)}${p.tipo === 'ia' ? ' 🤖' : ''}</span>
                        </div>
                    </div>
                    <div class="equipo-final">${equipoHtml}</div>
                    <div class="sinergias-final">${sinergiasHtml}</div>
                `;
                lista.appendChild(fila);
            });


            // Solo "VOLVER AL MENÚ": recarga limpia y sin partida pendiente
            try {
                const btnVolver = document.getElementById('btnResultadosVolverMenu');
                if (btnVolver) {
                    const nuevoBtn = btnVolver.cloneNode(true);
                    btnVolver.parentNode.replaceChild(nuevoBtn, btnVolver);
                    nuevoBtn.addEventListener('click', function () {
                        try { if (window.recOnline && window.recOnline.limpiar) window.recOnline.limpiar(); } catch (e) { }
                        try { if (typeof _salirSalaOnline === 'function') _salirSalaOnline(); } catch (e) { }
                        try { overlay.style.display = 'none'; } catch (e) { }
                        location.reload();
                    });
                }
            } catch (e) { }
            try { if (window.recOnline && window.recOnline.limpiar) window.recOnline.limpiar(); } catch (e) { }

            overlay.style.display = 'flex';
        } catch (e) { }
    }

    window._registrarHistorialOnline = _registrarHistorialOnline;
    window.aplicarModoEspectador = aplicarModoEspectador;
    window.espectarCombateAmigo = _espectarCombateAmigo;
    // Fin de torneo: ranking final directo (igual que en 1 jugador)
    function mostrarFinTorneoOnline(posiciones) {
        // Igual que en 1 jugador: primero el resumen (puesto + tu equipo)
        // y al pulsar SIGUIENTE, el ranking final con todos los equipos.
        try {
            const miId = (typeof pid !== 'undefined' && pid) ? pid : (window._onlinePid || '');
            const mia = Array.isArray(posiciones)
                ? posiciones.findIndex(function (x) { return x && (x.id === miId || x.id === window._onlinePid); })
                : -1;
            const puesto = mia >= 0 ? (mia + 1) : ((posiciones && posiciones.length) || 1);
            const total = (Array.isArray(posiciones) ? posiciones.length : 8) || 8;
            const miFila = (mia >= 0) ? posiciones[mia] : null;
            const equipoResumen = (miFila && Array.isArray(miFila.board)) ? miFila.board.map(function (it) {
                const d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(it.nombre) : null;
                return {
                    pokemon: { nombre: it.nombre, spriteId: it.spriteId || (d && d.spriteId) || it.baseId },
                    nivel: it.nivel || 1,
                    esShiny: it.shiny === true,
                    objetos: Array.isArray(it.objetos) ? it.objetos.slice() : []
                };
            }) : null;
    
            // Sinergias del equipo online (para la seccion COMBINACION)
            let sinResumen = null;
            try {
                const sinAct = (window.sinergiasActuales && window.sinergiasActuales.player) || null;
                if (Array.isArray(sinAct) && sinAct.length) {
                    sinResumen = sinAct.map(function (x) {
                        return { nombre: x.nombre, nivel: x.nivelActual || 1, esClase: (x.tipo === 'clase') };
                    }).filter(function (x) { return (Number(x.nivel) || 0) >= 2; });
                }
            } catch (e) { }

            window._resumenDatos = {
                puesto: puesto,
                total: total,
                sinergias: sinResumen,
                sub: (puesto === 1)
                    ? ((typeof tJuego === 'function') ? tJuego('¡Has ganado el torneo!', 'You won the tournament!') : '¡Has ganado el torneo!')
                    : (((typeof tJuego === 'function') ? tJuego('Ronda', 'Round') : 'Ronda') + ' ' + ((typeof fase !== 'undefined') ? fase : '-') + ' · ' + puesto + 'º de ' + total),
                equipo: equipoResumen
            };
            window._resumenSiguiente = function () {
                window._resumenDatos = null;
                _pintarRankingFinalOnline(posiciones);
            };
            if (typeof mostrarResumenPartida === 'function') {
                mostrarResumenPartida(puesto === 1 ? 'victoria' : 'derrota');
                return;
            }
        } catch (e) { }
        window._resumenDatos = null;
        _pintarRankingFinalOnline(posiciones);
    }

    window.mostrarFinTorneoOnline = mostrarFinTorneoOnline;

    function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    function mostrarFinPartida(gane, hpArr, opts) {
        try {
            opts = opts || {};
            const empate = (opts.empate === true);
            let m = document.getElementById('finPartidaOverlay'); if (m) m.remove();
            m = document.createElement('div'); m.id = 'finPartidaOverlay';
            m.style.cssText = 'position:fixed;inset:0;z-index:120000;background:rgba(5,10,20,.94);display:flex;align-items:center;justify-content:center;';
            const mio = (Array.isArray(hpArr) ? hpArr : []).find(h => h && h.pid === pid) || {};
            const otro = (Array.isArray(hpArr) ? hpArr : []).find(h => h && h.pid !== pid) || {};
            const miNombre = (window.nombreJugador || 'Tú');
            const suNombre = (amigo && amigo.name) || 'Tu amigo';
            const miHp = (mio.hp != null ? mio.hp : '-');
            const suHp = (otro.hp != null ? otro.hp : '-');
            const titulo = empate ? '🤝 EMPATE' : (gane ? '🏆 ¡VICTORIA!' : '💀 DERROTA');
            const color = empate ? '#fbbf24' : (gane ? '#4ade80' : '#f87171');
            const miPuesto = empate ? '—' : (gane ? '🥇 1º' : '🥈 2º');
            const suPuesto = empate ? '—' : (gane ? '🥈 2º' : '🥇 1º');
            const rondaTxt = (typeof opts.ronda === 'number') ? ` · Ronda ${opts.ronda}` : '';
            m.innerHTML = `
              <div style="background:#0f172a;border:1px solid #2a4066;border-radius:18px;padding:28px;max-width:520px;width:92%;color:#e6eefc;font-family:Inter,system-ui,sans-serif;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6);">
                <h2 style="margin:0 0 4px;font-size:1.9rem;color:${color};">${titulo}</h2>
                <p style="color:#8fb0d6;margin:0 0 18px;">Fin de la partida${rondaTxt}</p>
                <div style="display:flex;justify-content:space-around;gap:12px;margin-bottom:20px;">
                  <div style="flex:1;background:#0b1626;border:1px solid #2a4066;border-radius:12px;padding:12px;">
                    <div style="font-size:.78rem;color:#8fb0d6;">${miPuesto}</div>
                    <div style="font-weight:800;margin:2px 0;">${_esc(miNombre)}</div>
                    <div style="color:#4ade80;font-weight:700;">${miHp} HP</div>
                  </div>
                  <div style="flex:1;background:#0b1626;border:1px solid #2a4066;border-radius:12px;padding:12px;">
                    <div style="font-size:.78rem;color:#8fb0d6;">${suPuesto}</div>
                    <div style="font-weight:800;margin:2px 0;">${_esc(suNombre)}</div>
                    <div style="color:#f87171;font-weight:700;">${suHp} HP</div>
                  </div>
                </div>
                <button id="finVolver" style="background:linear-gradient(180deg,#2f6bd8,#1f4fa8);border:none;color:#fff;border-radius:10px;padding:12px 22px;font-weight:700;cursor:pointer;">🏠 Volver al menú</button>
              </div>`;
            document.body.appendChild(m);
            const b = document.getElementById('finVolver');
            if (b) b.onclick = function () {
                try { if (window.recOnline && window.recOnline.limpiar) window.recOnline.limpiar(); } catch (e) { }
                try { if (typeof _salirSalaOnline === 'function') _salirSalaOnline(); } catch (e) { }
                location.reload();
            };
        } catch (e) { }
    }
    // 🏆 Pantalla de RESULTADOS FINALES (posiciones 1º/2º) al terminar la partida online.
    // Reutiliza el overlay clásico (pantallaResultadosFinales) con los 2 jugadores reales.
    function mostrarResultadosFinalesOnline(hpArr, opts) {
        opts = opts || {};
        try {
            const overlay = document.getElementById('pantallaResultadosFinales');
            const lista = document.getElementById('resultadosLista');
            const titulo = document.getElementById('resultadosTitulo');
            const tiempoEl = document.getElementById('resultadosTiempo');
            if (!overlay || !lista) { mostrarFinPartida(opts.gane === true, hpArr, opts); return; }

            try {
                if (typeof window.ocultarPanelesFinPartida === 'function') window.ocultarPanelesFinPartida();
            } catch (e) { }

            try { if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta && typeof cerrarTienda === 'function') cerrarTienda(); } catch (e) { }
            try { const ap = document.getElementById('amistosoPanel'); if (ap) ap.style.display = 'none'; } catch (e) { }

            const hpDe = function (p) {
                const x = (Array.isArray(hpArr) ? hpArr : []).find(h => h && h.pid === p);
                return (x && typeof x.hp === 'number') ? x.hp : null;
            };

            const equipoLocal = (typeof tablero !== 'undefined' && tablero ? tablero : [])
                .filter(u => u && !u.esArticuno)
                .map(u => ({ nombre: u.pokemon.nombre, nivel: u.nivel || 1, spriteId: u.pokemon.spriteId, shiny: u.esShiny === true, tipos: u.pokemon.tipos || [], clase: u.pokemon.clase || '' }));

            const equipoAmigo = (amigo && Array.isArray(amigo.board) ? amigo.board : []).map(function (it) {
                let d = null; try { d = (typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(it.nombre) : null; } catch (e) { }
                return { nombre: it.nombre, nivel: it.nivel || 1, spriteId: it.spriteId || (d && d.spriteId), shiny: it.shiny === true, tipos: (d && d.tipos) || [], clase: (d && d.clase) || '' };
            });

            const jugadores = [
                { yo: true, nombre: (window.nombreJugador || 'Tú'), avatar: (window.avatarJugador || 'rojo'), hp: hpDe(pid), equipo: equipoLocal },
                { yo: false, nombre: (amigo && amigo.name) || 'Tu amigo', avatar: (amigo && amigo.avatar) || 'rojo', hp: hpDe(amigo ? amigo.pid : null), equipo: equipoAmigo }
            ];

            jugadores.sort(function (a, b) {
                const ha = (typeof a.hp === 'number') ? a.hp : -1;
                const hb = (typeof b.hp === 'number') ? b.hp : -1;
                if (ha !== hb) return hb - ha;
                return a.yo ? -1 : 1;
            });

            const miPos = jugadores.findIndex(j => j.yo) + 1;
            if (titulo) {
                if (opts.empate) { titulo.textContent = '🤝 EMPATE'; titulo.style.color = '#fbbf24'; }
                else if (miPos === 1) { titulo.textContent = (typeof tJuego === 'function') ? tJuego('🏆 ¡VICTORIA TOTAL!', '🏆 TOTAL VICTORY!') : '🏆 ¡VICTORIA TOTAL!'; titulo.style.color = '#fbbf24'; }
                else { titulo.textContent = `#${miPos} Lugar`; titulo.style.color = '#e2e8f0'; }
            }
            if (tiempoEl) tiempoEl.textContent = (typeof opts.ronda === 'number') ? `⏱️ Ronda ${opts.ronda}` : 'Fin de partida';

            function sinergiasDe(equipo) {
                const tipos = {}, clases = {};
                (equipo || []).forEach(u => {
                    (u.tipos || []).forEach(t => tipos[t] = (tipos[t] || 0) + 1);
                    if (u.clase) clases[u.clase] = (clases[u.clase] || 0) + 1;
                });
                const out = {};
                Object.keys(tipos).forEach(t => { if (tipos[t] >= 2) out[t] = { nivel: tipos[t], esClase: false }; });
                Object.keys(clases).forEach(c => { if (clases[c] >= 2) out[c] = { nivel: clases[c], esClase: true }; });
                return out;
            }

            lista.innerHTML = '';
            jugadores.forEach(function (jugador, index) {
                const pos = index + 1;
                const fila = document.createElement('div');
                fila.className = `fila-resultado pos-${pos} ${jugador.yo ? 'es-jugador' : ''}`;

                let rangoHtml = pos.toString();
                if (opts.empate) rangoHtml = '—';
                else if (pos === 1) rangoHtml = '🥇';
                else if (pos === 2) rangoHtml = '🥈';
                else if (pos === 3) rangoHtml = '🥉';

                let equipoHtml = '';
                (jugador.equipo || []).forEach(function (u) {
                    const spriteUrl = (typeof getSpriteUrl === 'function') ? getSpriteUrl(u.spriteId, u.nombre, u.shiny === true) : '';
                    const estrellas = (typeof getEstrellasUrl === 'function') ? `<img class="estrellas-final" src="${getEstrellasUrl(u.nivel || 1)}">` : '';
                    equipoHtml += `<div class="unidad-final" title="${u.nombre}"><img src="${spriteUrl}" onerror="this.style.display='none'">${estrellas}</div>`;
                });
                if (!equipoHtml) equipoHtml = `<span style="font-size:0.7rem;color:#6b8aaa;font-style:italic;">Sin equipo</span>`;

                let sinergiasHtml = '';
                const sin = sinergiasDe(jugador.equipo);
                Object.keys(sin).map(key => ({ nombre: key, nivel: sin[key].nivel, esClase: sin[key].esClase }))
                    .sort((a, b) => b.nivel - a.nivel)
                    .forEach(function (s) {
                        let icono = '';
                        try { icono = s.esClase ? getIconoClase(s.nombre) : getIconoTipo(s.nombre); } catch (e) { icono = ''; }
                        sinergiasHtml += `<div class="sinergia-icono-final" title="${s.nombre}">${icono}<span class="lvl">${s.nivel}</span></div>`;
                    });

                fila.innerHTML = `
                    <div class="rango-badge pos-${pos}">${rangoHtml}</div>
                    <div class="info-entrenador">
                        <img src="assets/avatars/jugador/${jugador.avatar}.webp" onerror="this.style.display='none'">
                        <div style="display:flex; flex-direction:column;">
                            <span class="nombre">${_esc(jugador.nombre)}</span>
                        </div>
                    </div>
                    <div class="equipo-final">${equipoHtml}</div>
                    <div class="sinergias-final">${sinergiasHtml}</div>
                `;
                lista.appendChild(fila);
            });

            overlay.style.display = 'flex';

            const btnVolver = document.getElementById('btnResultadosVolverMenu');
            if (btnVolver) {
                const nuevoBtn = btnVolver.cloneNode(true);
                btnVolver.parentNode.replaceChild(nuevoBtn, btnVolver);
                nuevoBtn.addEventListener('click', () => { overlay.style.display = 'none'; location.reload(); });
            }
        } catch (e) {
            try { mostrarFinPartida(opts.gane === true, hpArr, opts); } catch (e2) { }
        }
    }

    // Abre la tienda que toca en la ronda actual (objetos o Pokémon) si el
    // flujo normal no la ha abierto. Se llama al recibir 'nextRound'.
    function asegurarTiendaDeRonda() {
        try {
            if (typeof fase === 'undefined' || fase <= 1) return;
            if (typeof combatiendo !== 'undefined' && combatiendo) return;
            if (typeof _finRondaEnCurso !== 'undefined' && window._finRondaEnCurso) return;
            if (typeof _celebrandoFinRonda !== 'undefined' && window._celebrandoFinRonda) return;

            if (window._tiendaForzadaRonda === fase) return;

            const esRondaObjetos = (typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase));
            const yaCompro = (typeof objetoCompradoEstaRonda !== 'undefined' && objetoCompradoEstaRonda);
            let mostrarObjetos = false;

            if (esRondaObjetos && !yaCompro) {
                // Regenerar los objetos si son de otra ronda o no hay
                const tocaRegenerar = (typeof objetosEnTienda === 'undefined' || !Array.isArray(objetosEnTienda) || objetosEnTienda.length === 0 || window._rondaObjetosGenerada !== fase);
                if (tocaRegenerar && typeof generarObjetosTienda === 'function') {
                    objetosEnTienda = generarObjetosTienda();
                    window._rondaObjetosGenerada = fase;
                    if (typeof rerollObjetosRonda3Usado !== 'undefined') rerollObjetosRonda3Usado = false;
                }
                mostrarObjetos = Array.isArray(objetosEnTienda) && objetosEnTienda.length > 0;
                if (mostrarObjetos && window._avisoObjetosRonda !== fase) {
                    window._avisoObjetosRonda = fase;
                    try { if (typeof addConsoleMessage === 'function') addConsoleMessage(`🎁 ¡Ronda ${fase} de OBJETOS! Elige 1 objeto GRATIS`, 'shop-objetos'); } catch (e) { }
                }
            }

            // Si ya está abierta: dejarla solo si está en el modo correcto.
            if (typeof tiendaAbierta !== 'undefined' && tiendaAbierta) {
                if (!!modoTiendaObjetos === !!mostrarObjetos) { window._tiendaForzadaRonda = fase; return; }
                try { if (typeof cerrarTienda === 'function') cerrarTienda(); } catch (e) { }
            }

            if (typeof abrirTienda === 'function') {
                abrirTienda(mostrarObjetos);
                window._tiendaForzadaRonda = fase;
            }
        } catch (e) { }
    }

    // En PvE se debe ver el MONSTRUO, no el tablero del rival
    function asegurarMonstruoPve() {
        if (!esPvERonda()) { _rondaPveAsegurada = -1; return; }
        if (typeof fase === 'undefined') return;
        if (_rondaPveAsegurada === fase) return;
        let hay = false;
        try { hay = (typeof enemyBoard !== 'undefined' && enemyBoard) ? enemyBoard.some(u => u && u.esMonstruo) : false; } catch (e) { }
        if (!hay) {
            try { for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null; } catch (e) { }
            try { if (typeof spawnearMonstruoPvE === 'function') spawnearMonstruoPvE(fase); } catch (e) { }
            try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
        }
        _rondaPveAsegurada = fase;
    }

    function pintarAvatarEnemigo(av, tipo) {
        // 🗡️ En online no se muestra el sprite de entrenador rival (el rival es otro jugador)
        try { if (typeof window.actualizarSpriteRival === 'function') window.actualizarSpriteRival(); } catch (e) { }
        const ea = document.getElementById('enemyAvatar');
        if (!ea || !av) return;
        const carpeta = (tipo === 'ia') ? 'rivales' : 'jugador';
        const src = 'assets/avatars/' + carpeta + '/' + av + '.webp';
        const img = ea.querySelector('img');
        if (img && img.getAttribute('src') === src) return;
        ea.innerHTML = '';
        const im = document.createElement('img');
        im.src = src; im.alt = 'Amigo';
        im.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
        im.onerror = function () { this.style.display = 'none'; ea.textContent = '🧢'; };
        ea.appendChild(im);
    }

    let _ultimaFirmaBaul = null;
    function refrescarBaulPropio() {
        try {
            const firma = (typeof baulObjetos !== 'undefined' && Array.isArray(baulObjetos)) ? baulObjetos.join('|') : '';
            if (firma === _ultimaFirmaBaul) return;
            _ultimaFirmaBaul = firma;
            if (typeof actualizarObjetosVerticales === 'function') actualizarObjetosVerticales('jugador');
        } catch (e) { }
    }

    function actualizarPanel() {
        // 🏆 El ranking del torneo online se pinta desde el estado del servidor
        const rk = document.getElementById('rankingTorneo');
        if (rk && !window._torneoOnline) rk.style.display = 'none';
        refrescarBaulPropio();

        const rondaEl = document.getElementById('amistosoRonda'); if (rondaEl && typeof fase !== 'undefined') rondaEl.textContent = fase;
        const miHp = document.getElementById('amistosoMiHp'); if (miHp) miHp.textContent = (typeof vidaJugador !== 'undefined' ? vidaJugador : '—') + ' HP';
        const nomEl = document.getElementById('amistosoAmigoNombre'); if (nomEl) nomEl.textContent = amigo ? ((amigo.name || 'Amigo')).toUpperCase() : 'AMIGO';
        const hpEl = document.getElementById('amistosoAmigoHp'); if (hpEl) hpEl.textContent = (amigo && typeof amigo.hp === 'number') ? (amigo.hp + ' HP') : '—';

        // Rival que se está mostrando: el espiado o el de esta ronda.
        const rv = window._rivalEspectado || window._rivalOnlineActual || null;

        // Nivel real: para un humano usar el suyo (en vivo), no el del torneo
        // (que hasta el cambio de ronda podía seguir en 1 → banco "3/1").
        const nivelMostrado = (rv && rv.tipo === 'humano' && amigo && typeof amigo.nivel === 'number')
            ? amigo.nivel : (rv ? rv.nivel : null);

        // Nombre + avatar REAL del rival mostrado (amigo o IA del torneo)
        if (!esPvERonda() && rv && !rv.esMonstruo) {
            const en = document.getElementById('enemyName');
            if (en) en.textContent = (rv.nombre || 'Rival') + (window._onlineEspiando ? ' (ESPÍA)' : '');
            if (rv.avatar) pintarAvatarEnemigo(rv.avatar, rv.tipo);
            if (typeof nivelMostrado === 'number') { const lv = document.getElementById('enemyLevelInfo'); if (lv) lv.textContent = nivelMostrado; }
            const g = document.getElementById('enemyGoldInfo');
            if (g) g.textContent = (rv.oro != null) ? rv.oro : '—';
        } else if (esPvERonda() && typeof actualizarInfoEnemigo === 'function') {
            // PvE: mostrar el nombre/foto del monstruo (no el jugador)
            try { actualizarInfoEnemigo(); } catch (e) { }
        }

        // Contador del banco rival según el rival mostrado
        if (!esPvERonda() && rv && !rv.esMonstruo && typeof nivelMostrado === 'number') {
            try { if (typeof enemyLevel !== 'undefined') enemyLevel = nivelMostrado; } catch (e) { }
            const maxU = (typeof maxEnemyUnits === 'function') ? maxEnemyUnits() : nivelMostrado;
            const cnt = (typeof enemyBoard !== 'undefined' && enemyBoard) ? enemyBoard.filter(Boolean).length : 0;
            const ebMax = document.getElementById('enemyBoardMax'); if (ebMax) ebMax.textContent = maxU;
            const ebCount = document.getElementById('enemyBoardCount'); if (ebCount) ebCount.textContent = cnt;
            const hdr = document.getElementById('bankHeaderEnemy'); if (hdr) { if (cnt >= maxU) hdr.classList.add('is-full'); else hdr.classList.remove('is-full'); }
        }

        // Racha: también para las IA del torneo (el servidor la actualiza)
        const rEl = document.getElementById('enemyStreakInfo');
        if (rEl) {
            if (!esPvERonda() && rv && typeof rv.racha === 'number') {
                const r = rv.racha;
                const rIcon = document.getElementById('enemyStreakIcon');
                const rVal = document.getElementById('enemyStreakValueInfo');
                rEl.style.display = '';
                let ic = '🤝', cl = 'racha-cero', tx = '0';
                if (r > 0) { ic = '🏆'; cl = 'racha-positiva'; tx = '+' + r; }
                else if (r < 0) { ic = '💀'; cl = 'racha-negativa'; tx = '' + r; }
                if (rIcon) rIcon.textContent = ic;
                if (rVal) rVal.textContent = tx;
                rEl.classList.remove('racha-positiva', 'racha-negativa', 'racha-cero'); rEl.classList.add(cl);
            } else {
                rEl.style.display = 'none';
            }
        }

        // ❤️ HP de PARTIDA del rival mostrado
        try {
            if (typeof vidaJugador !== 'undefined') {
                const ph = document.getElementById('playerHealthDisplayInfo'); if (ph) ph.textContent = vidaJugador;
                const pb = document.getElementById('playerHealthBarInfo'); if (pb) pb.style.width = Math.max(0, Math.min(100, (vidaJugador / 50) * 100)) + '%';
            }
            if (typeof oro !== 'undefined') { const pg = document.getElementById('playerGoldInfo'); if (pg) pg.textContent = oro; }
            if (!esPvERonda() && rv && !rv.esMonstruo && typeof rv.hp === 'number') {
                const eh = document.getElementById('enemyHealthDisplayInfo'); if (eh) eh.textContent = rv.hp;
                const eb = document.getElementById('enemyHealthBarInfo'); if (eb) eb.style.width = Math.max(0, Math.min(100, (rv.hp / 50) * 100)) + '%';
            }
            // Evitar 'victoria' falsa por enemyHealth de la IA
            if (typeof enemyHealth !== 'undefined') enemyHealth = 50;
        } catch (e) { }

        // 🟢 ¿Está listo el amigo?
        const readyEl = document.getElementById('amistosoReady');
        if (readyEl) {
            if (window._modoSpectador) {
                readyEl.innerHTML = '👁️ <b style="color:#fbbf24;">ESPECTANDO</b> · ranking en vivo';
            } else {
                const yoListo = (estadoOnline === 'waiting' || estadoOnline === 'combat');
                const elListo = !!(amigo && amigo.ready);
                readyEl.innerHTML = 'TÚ: ' + (yoListo ? '✅ Listo' : '⏳ Preparando')
                    + ' · ' + (amigo ? _esc(amigo.name || 'AMIGO') : 'AMIGO') + ': ' + (elListo ? '✅ Listo' : '⏳ Preparando');
                readyEl.style.color = elListo ? '#4ade80' : '#8fb0d6';
            }
        }

        // Botón COMBATIR -> LISTO en online
        const btn = document.getElementById('btnCombatirFijo');
        if (btn) {
            const spans = btn.querySelectorAll('span');
            let label;
            if (window._modoSpectador) { label = 'ESPECTANDO'; btn.disabled = true; btn.style.opacity = '.45'; }
            else {
                label = (estadoOnline === 'waiting') ? 'ESPERANDO…' : (estadoOnline === 'combat' ? 'COMBATE…' : (estadoOnline === 'ended' ? 'FIN' : 'LISTO'));
            }
            if (spans[1]) spans[1].textContent = label;
        }
        // Aviso persistente si toca comprar objeto y no se ha comprado
        try {
            if (estadoOnline === 'prep' && typeof fase !== 'undefined' && fase > 1
                && typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(fase)
                && !objetoCompradoEstaRonda && !tiendaAbierta) {
                setStatus(`🎁 Ronda ${fase}: te falta comprar tu OBJETO gratis (botón Tienda)`);
            }
        } catch (e) { }
        // En PvE: monstruo (no tablero del rival)
        asegurarMonstruoPve();
    }

    // ---------- Entrada ----------

    // ---------- Respaldo por sondeo ----------
    // Si por lo que sea se pierde un evento SSE (nextRound), el estado del
    // servidor manda: si va por delante en la ronda, el cliente se pone al dia.
    let _syncSondeoTimer = null;

    function iniciarSondeoRonda() {
        if (_syncSondeoTimer) clearInterval(_syncSondeoTimer);
        _syncSondeoTimer = setInterval(async function () {
            if (!window._modoOnline || !sala) return;
            try {
                const r = await fetch('/api/state?room=' + encodeURIComponent(sala) + '&pid=' + encodeURIComponent(pid), { cache: 'no-store' });
                const d = await r.json();
                if (!d) return;
                if (typeof d.round === 'number' && d.round > (typeof fase !== 'undefined' ? fase : 1)) {
                    fase = d.round;
                    ronda = d.round;
                    if (d.phase === 'prep') {
                        const rest = (d.prepUntil && d.prepUntil > Date.now())
                            ? Math.max(3, Math.round((d.prepUntil - Date.now()) / 1000)) : null;
                        if (typeof iniciarPrepAuto === 'function') {
                            if (rest) iniciarPrepAuto(rest); else iniciarPrepAuto();
                        }
                    }
                    try { if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador(); } catch (e) { }
                }
            } catch (e) { }
        }, 2500);
    }

    function iniciar(salaArg) {
        sala = (salaArg || '').trim().toUpperCase();
        if (!sala) return;
        // Recuperar el pid de esta sala (recarga de pagina / reconexion)
        if (!pid) {
            try { pid = (sessionStorage.getItem('pktft_pid_' + sala) || '').trim(); } catch (e) { }
        }
        if (!pid) {
            try {
                const rec = JSON.parse(localStorage.getItem('tft_online_reconectar_v1') || 'null');
                if (rec && String(rec.room || '').toUpperCase() === sala && rec.pid) pid = String(rec.pid);
            } catch (e) { }
        }
        if (!pid) pid = 'p' + Math.random().toString(36).slice(2, 8);
        try { sessionStorage.setItem('pktft_pid_' + sala, pid); } catch (e) { }
        window._modoOnline = true;
        window._onlinePid = pid;
        // En online el "combate" lo gobierna el handshake (ambos Listo),
        // así que no necesitamos los candados de puedeCombatir (ronda 2 / objetos).
        try { window.puedeCombatir = function () { return true; }; } catch (e) { }
        estadoOnline = 'prep';
        panel(); conectar(); iniciarSync(); hookCombatir(); hookInfoEnemigo(); _hookRankingOnline();
        iniciarSondeoRonda();
        // (La cuenta atras de preparacion arranca al entrar en el tablero,
        //  no en la sala de espera: la partida empieza cuando los dos estan listos.)
        const rk = document.getElementById('rankingTorneo'); if (rk) rk.style.display = 'none';
        setStatus('Conectado. Prepara tu tablero y pulsa COMBATIR (Listo).');
    }

    // 🚪 Salir de la sala online (volver al lobby local sin recargar)
    function salir() {
        // Avisar al servidor para que el otro jugador no te siga viendo.
        try {
            if (sala && pid) {
                fetch('/api/leave', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ room: sala, pid }),
                    keepalive: true
                });
            }
        } catch (e) { }
        try { if (es) es.close(); } catch (e) { }
        es = null;
        if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
        if (panelTimer) { clearInterval(panelTimer); panelTimer = null; }
        sala = '';
        estadoOnline = 'prep';
        window._modoOnline = false;
        window._onlineSala = null;
        window._modoSpectador = false;
        window._modoEspectadorActivo = false;
        try { cerrarEspiaOnline(true); } catch (e) { }
        window._torneoOnline = null;
        window._rivalOnlineActual = null;
        window._amigo = null;
        amigo = null;
        window._rondaOnlineEmpezada = false;
        window._dialogoIntroOnlineMostrado = false;
        window._ultimoAmigoBoardStr = null;
        window._ultimaFirmaRivalIA = null;
        window._ultimaFirmaRankingOnline = '';
        window._ticksOnlineOcultos = false;
        const p = document.getElementById('amistosoPanel'); if (p) p.remove();
        const b = document.getElementById('spectatorBanner'); if (b) b.remove();
        const rkT = document.getElementById('rankingTorneo'); if (rkT) rkT.style.display = 'none';
        document.body.classList.remove('modo-espia', 'mob-ranking-open');
        try { window.puedeCombatir = function () { return true; }; } catch (e) { }
        window._tiendaRondaOnline = {};
        window._ultimaVictoriaJugador = undefined;
        window._ultimoDanoRecibidoJugador = 0;
    }

    window.mostrarEleccion2J = function () {
        let m = document.getElementById('eleccion2j'); if (m) m.remove();
        m = document.createElement('div'); m.id = 'eleccion2j';
        m.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,10,20,.72);display:flex;align-items:center;justify-content:center;';
        m.innerHTML = `<div style="background:#0f172a;border:1px solid #2a4066;border-radius:16px;padding:22px;max-width:420px;width:90%;color:#e6eefc;font-family:Inter,system-ui,sans-serif;">
            <h3 style="margin:0 0 6px;">⚔️ 2 JUGADORES</h3>
            <p style="color:#8fb0d6;font-size:.85rem;margin:0 0 16px;">¿Cómo queréis jugar?</p>
            <button id="e2jLocal" style="width:100%;margin-bottom:10px;background:linear-gradient(180deg,#2f6bd8,#1f4fa8);border:none;color:#fff;border-radius:10px;padding:12px;font-weight:700;cursor:pointer;">🖥️ Local (misma pantalla)</button>
            <button id="e2jOnline" style="width:100%;background:linear-gradient(180deg,#16a34a,#15803d);border:none;color:#fff;border-radius:10px;padding:12px;font-weight:700;cursor:pointer;">🌐 Online (por código)</button>
            <div id="e2jCodeWrap" style="display:none;margin-top:12px;">
                <input id="e2jCode" placeholder="Código de sala (ej. PATO)" style="width:100%;padding:10px;border-radius:8px;border:1px solid #2a4066;background:#0b1626;color:#fff;margin-bottom:8px;" />
                <button id="e2jGo" style="width:100%;background:#2f6bd8;border:none;color:#fff;border-radius:8px;padding:10px;font-weight:700;cursor:pointer;">Entrar a la sala</button>
            </div>
            <button id="e2jCancel" style="width:100%;margin-top:10px;background:transparent;border:1px solid #2a4066;color:#9fb6d4;border-radius:8px;padding:8px;cursor:pointer;">Cancelar</button>
        </div>`;
        document.body.appendChild(m);
        document.getElementById('e2jCancel').onclick = () => m.remove();
        document.getElementById('e2jLocal').onclick = () => { m.remove(); if (typeof abrirSeleccion === 'function') abrirSeleccion('2j'); };
        document.getElementById('e2jOnline').onclick = () => { document.getElementById('e2jCodeWrap').style.display = 'block'; };
        document.getElementById('e2jGo').onclick = () => {
            const code = (document.getElementById('e2jCode').value || '').trim().toUpperCase() || 'SALA';
            m.remove();
            window.amistoso.iniciar(code);
            if (typeof abrirSeleccion === 'function') abrirSeleccion('1j');
        };
    };

    window.amistoso = { iniciar, salir, serializarTablero, serializarBanquillo, serializarBaul, cargarEnemigo };

    if (sala) {
        const go = () => iniciar(sala);
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', go);
    }
})();
