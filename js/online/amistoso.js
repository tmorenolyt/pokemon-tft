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
    let jugadoresOnline = [];
    let rondaEnCombate = null;
    let inicioHistorialRegistrado = false;
    let vistaEspectador = null, replayEspectador = null, firmaVistaEspectador = '', idEspectado = null;
    let rondaResultadoEspectador = null, encolarEstadoOnline = null;
    let iniciando = false;
    function jugadorOnline(id) { return jugadoresOnline.find(p => p.pid === id) || null; }
    function elegirHumanoRival(id) {
        amigo = jugadorOnline(id);
        window._amigo = amigo;
        return amigo;
    }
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
            movSecundarioDesbloqueado: !!u.movSecundarioDesbloqueado,
            movimientoActivo: u.movimientoActivo,
            objetos: (u.objetos || []).slice()
        };
    }

    function serializarTablero(unidades = (typeof tablero !== 'undefined' ? tablero : [])) {
        const out = [];
        if (!Array.isArray(unidades)) return out;
        for (let i = 0; i < unidades.length; i++) {
            const u = unidades[i];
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

    function _crearUnidadEnemiga(item, nivelEquipo, lado = 'enemy') {
        if (!item) return null;
        const esZacian = (item.nombre === 'Zacian');
        const data = esZacian
            ? _pokemonZacian()
            : ((typeof getPokemonPorNombre === 'function') ? getPokemonPorNombre(item.nombre) : null);
        if (!data) return null;
        let u;
        try { u = new Unidad(data, item.nivel || 1, item.baseId || data.id, item.costeOriginal || data.coste); } catch (e) { return null; }
        u.equipo = lado;
        if (esZacian) {
            u.esZacian = true;
            u.noEquiparObjetos = true;
        }
        if (item.shiny === true) {
            u.esShiny = true;
            u.pokemon.shiny = true;
        }
        try { if (u.actualizarStats) u.actualizarStats(); } catch (e) { }
        if (typeof nivelEquipo === 'number') u._nivelEquipoRival = nivelEquipo;
        if (item.movSecundarioDesbloqueado || u.nivel >= 2) u.movSecundarioDesbloqueado = true;
        if (item.movimientoActivo) u.movimientoActivo = item.movimientoActivo;
        if (Array.isArray(item.objetos) && typeof aplicarObjeto === 'function') item.objetos.forEach(o => { try { aplicarObjeto(u, o); } catch (e) { } });
        return u;
    }

    // snap = tablero · bench = banquillo · baul = objetos.
    // yaEsEnemigo = las posiciones ya están en coordenadas del tablero enemigo
    // (equipos de IA); si es false, se espejan las columnas (tablero del amigo).
    function cargarEnemigo(snap, bench, baul, yaEsEnemigo, nivelEquipo) {
        if (typeof enemyBoard === 'undefined' || !enemyBoard) return false;
        for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
        if (typeof enemyBanquillo !== 'undefined' && Array.isArray(enemyBanquillo)) enemyBanquillo.fill(null);
        for (const item of (snap || [])) {
            const u = _crearUnidadEnemiga(item, nivelEquipo);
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
                    const u = _crearUnidadEnemiga(item, nivelEquipo);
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
    function mapaActualOnline() {
        const m = typeof Logros !== 'undefined' && Logros.mapaActual ? Logros.mapaActual() : null;
        return m && m.id ? m.id : 'auto';
    }
    function hpActual() { return (typeof vidaJugador !== 'undefined') ? vidaJugador : null; }
    function esPvERonda() { return (typeof esRondaPvE === 'function' && typeof fase !== 'undefined') ? esRondaPvE(fase) : false; }

    // Avisos de evolución: envío en el mismo instante en que termina la
    // fusión, independiente del heartbeat y de la animación de la carta.
    const evolucionesPendientes = new Map();
    let enviandoEvoluciones = false;
    let contadorEvoluciones = 0;
    async function enviarEvolucionesPendientes() {
        if (enviandoEvoluciones || !window._modoOnline || !sala || !evolucionesPendientes.size) return;
        const salaEnvio = sala;
        const eventos = [...evolucionesPendientes.values()].slice(0, 30);
        enviandoEvoluciones = true;
        try {
            const r = await fetch('/api/evolution', {method:'POST', headers:{'Content-Type':'application/json'},
                body:JSON.stringify({room:sala, pid, eventos})});
            if (r.ok && sala === salaEnvio) {
                const d = await r.json();
                for (const id of d.recibidos || []) evolucionesPendientes.delete(id);
                for (const ev of eventos) if (Number(d.ronda) > ev.ronda) evolucionesPendientes.delete(ev.id);
            }
        } catch (e) { /* El heartbeat reintenta sin duplicar la notificación. */ }
        finally { enviandoEvoluciones = false; }
    }
    window.notificarEvolucionOnline = function(data, nivel, shiny) {
        if (!window._modoOnline || window._modoSpectador || !data || typeof fase !== 'number') return;
        const id = Date.now().toString(36) + '-' + (++contadorEvoluciones).toString(36) + '-' + Math.random().toString(36).slice(2,8);
        const ev = {id, ronda:fase, nombre:data.nombre, spriteId:Number(data.spriteId || data.id), nivel:Number(nivel), shiny:!!shiny};
        evolucionesPendientes.set(id, ev);
        enviarEvolucionesPendientes();
    };

    // Replica la colocación inicial del servidor usando la unidad REAL del
    // banco (con sus objetos y variante). Si el primer snapshot aún no
    // llegó, se aplica la misma regla local como respaldo.
    function colocarInicialOnline(msg) {
        if (!msg || msg.round !== 1 || window._modoSpectador ||
            typeof tablero === 'undefined' || typeof banquillo === 'undefined' ||
            !Array.isArray(tablero) || !Array.isArray(banquillo) || tablero.some(Boolean)) return false;
        const auto = msg.jugadores?.[pid]?.colocacionInicial;
        let desde = auto && Number.isInteger(auto.desde) && banquillo[auto.desde]?.pokemon?.nombre === auto.nombre
            ? auto.desde : banquillo.findIndex(u => !!u);
        if (desde < 0 || !banquillo[desde]) return false;
        const unidad = banquillo[desde];
        const alcance = Number(unidad.pokemon?.rangoAtaque);
        const rol = alcance > 0 ? (alcance > 1 ? 'backline' : 'melee')
            : (typeof rolColocacionDesdePokemonData === 'function' ? rolColocacionDesdePokemonData(unidad.pokemon) : 'melee');
        let hasta = auto && auto.nombre === unidad.pokemon?.nombre ? auto.hasta
            : (typeof obtenerIndiceColocacionInicial === 'function' ? obtenerIndiceColocacionInicial('player', rol, 0) : (rol === 'backline' ? 8 : 11));
        if (!Number.isInteger(hasta) || hasta < 0 || hasta >= tablero.length || tablero[hasta]) hasta = tablero.findIndex(u => !u);
        if (hasta < 0) return false;
        tablero[hasta] = unidad;
        banquillo[desde] = null;
        if (typeof renderizar === 'function') renderizar();
        if (typeof actualizarInfoJugador === 'function') actualizarInfoJugador();
        if (typeof addConsoleMessage === 'function') addConsoleMessage('⚔️ ' + unidad.pokemon.nombre + ' colocado automáticamente', 'move');
        return true;
    }

    // ---------- Sync ----------
    function enviarEstado() {
        enviarEvolucionesPendientes();
        try {
            fetch('/api/board', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(window._modoSpectador ? {room: sala, pid} : { room: sala, pid, name: nombreActual(), avatar: avatarActual(), mapa: mapaActualOnline(), hp: hpActual(), nivel: (typeof nivelJugador !== 'undefined' ? nivelJugador : null), xp: (typeof experiencia !== 'undefined' ? experiencia : null), racha: (typeof racha !== 'undefined' ? racha : null), oro: (typeof oro !== 'undefined' ? oro : null), round: (typeof fase !== 'undefined' ? fase : null), board: serializarTablero(), bench: serializarBanquillo(), baul: serializarBaul() }) });
        } catch (e) { }
    }
    function iniciarSync() { if (syncTimer) clearInterval(syncTimer); enviarEstado(); syncTimer = setInterval(enviarEstado, 1000); }

    function enviarReady() {
        try { fetch('/api/ready', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: sala, pid, round: (typeof fase !== 'undefined' ? fase : null), team: serializarTablero(), bench: serializarBanquillo(), baul: serializarBaul(), nivel: nivelJugador }) }); } catch (e) { }
    }

    // ---------- COMBATIR = Listo ----------
    function hookCombatir() {
        if (window._amistosoCombatirWrapped) return;
        if (typeof window.combatir !== 'function') return;
        window._amistosoCombatirWrapped = true;
        origCombatir = window.combatir;
        window.combatir = function () {
            if (!window._modoOnline) return origCombatir.apply(this, arguments);
            if (window._modoSpectador) return;
            if (estadoOnline === 'combat') {
                // Ya se está resolviendo la ronda: ignorar clics extra del botón.
                if (_combateEnCursoLocal) return;
                return origCombatir.apply(this, arguments); // combatir de verdad
            }
            if (estadoOnline === 'ended') { setStatus('La partida ha terminado.'); return; }
            // estado prep/waiting -> mandar "Listo", no pelear
            estadoOnline = 'waiting';
            enviarReady();
            setStatus('✅ Listo. Esperando a los demás jugadores…');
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

    function finalizarRonda(rondaResuelta) {
        if (rondaEnCombate !== rondaResuelta || estadoOnline !== 'combat') return;
        estadoOnline = 'waiting';
        _combateEnCursoLocal = false;
        const hp = (typeof vidaJugador !== 'undefined') ? vidaJugador : null;
        const resultado = window._onlineResultadoRonda;
        const exacto = resultado && resultado.ronda === rondaResuelta;
        const vivas = exacto ? resultado.vivas : 0;
        // La siguiente preparación comienza cuando el SERVIDOR cierra la ronda de todos.
        try { fetch('/api/roundEnd', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: sala, pid, round: rondaResuelta, hp, won: exacto ? resultado.victoria : (window._ultimaVictoriaJugador === true), vivas }) }); } catch (e) { }
        setStatus('⌛ Esperando a que terminen los demás combates…');
    }

    // ============================================================
    // CPU: el servidor conserva el equipo real entre rondas.
    function equipoCPUOnline(p) {
        const real = p && Array.isArray(p.board) ? p : (p && _participanteTorneo(p.rivalId || p.id));
        return real && Array.isArray(real.board) ? real : { board: [], bench: [], baul: [] };
    }
    function cargarCPUOnline(p) {
        const eq = equipoCPUOnline(p);
        return cargarEnemigo(eq.board, eq.bench || [], eq.baul || [], true, eq.nivel || (p && p.nivel) || 1);
    }


    // ============================================================
    // ESPECTAR EL COMBATE DEL AMIGO (solo si estas eliminado y el sigue vivo)
    // Se monta su tablero como "jugador" y el de su rival como "enemigo" y se
    // reproduce el combate. Tu estado se guarda y se restaura despues.
    // ============================================================
    function _crearUnidadObservada(item) {
        return _crearUnidadEnemiga(item, undefined, 'player');
    }

    // La identidad del observado es visual: nunca se cambia el perfil local.
    function guardarVistaEspectador() {
        if (vistaEspectador) return;
        vistaEspectador = {
            tablero, banquillo, baul: baulObjetos,
            enemyBoard: enemyBoard.slice(), enemyBanquillo: enemyBanquillo.slice(), enemyBaul: enemyBaulObjetos.slice(),
            hp: vidaJugador, oro, nivel: nivelJugador, xp: experiencia, racha, victorias,
            enemyHealth, enemyLevel, enemyGold, enemyWinStreak, enemyLossStreak,
            rival: window.rivalActual, monstruo: window.monstruoActual, pve: window.enRondaPvE
        };
    }
    function restaurarVistaEspectador() {
        const g = vistaEspectador;
        vistaEspectador = null; firmaVistaEspectador = '';
        window._onlineJugadorObservado = null;
        window._onlineRivalObservado = null;
        window._modoSpectadorCombate = false;
        window._observandoCombateAmigo = false;
        if (!g) return;
        tablero = g.tablero; banquillo = g.banquillo; baulObjetos = g.baul;
        enemyBoard = g.enemyBoard; enemyBanquillo = g.enemyBanquillo; enemyBaulObjetos = g.enemyBaul;
        vidaJugador = g.hp; oro = g.oro; nivelJugador = g.nivel; experiencia = g.xp;
        racha = g.racha; victorias = g.victorias;
        enemyHealth = g.enemyHealth; enemyLevel = g.enemyLevel; enemyGold = g.enemyGold;
        enemyWinStreak = g.enemyWinStreak; enemyLossStreak = g.enemyLossStreak;
        window.rivalActual = g.rival; window.monstruoActual = g.monstruo; window.enRondaPvE = g.pve;
    }
    function datosObservado(id, msg) {
        const snapshot = msg && msg.jugadores && msg.jugadores[id];
        const live = jugadorOnline(id) || {};
        const p = _participanteTorneo(id) || {};
        const d = snapshot || live;
        return { id, nombre: d.nombre || d.name || p.nombre || 'Entrenador',
            avatar: d.avatar || p.avatar || 'rojo', mapa: d.mapa || live.mapa || p.mapa || 'auto',
            hp: d.hp ?? p.hp ?? 50, oro: d.oro ?? p.oro ?? 0,
            nivel: d.nivel ?? p.nivel ?? 1, xp: d.xp ?? 0,
            racha: d.racha ?? p.racha ?? 0, victorias: p.victorias ?? 0,
            board: (msg && msg.boards && msg.boards[id]) || d.board || [],
            bench: d.bench || [], baul: d.baul || [] };
    }
    function elegirObservado(msg) {
        const disponibles = (window._torneoOnline && window._torneoOnline.participantes || [])
            .filter(p => p.tipo === 'humano' && p.id !== pid && !p.eliminado);
        const anterior = idEspectado;
        const elegible = p => !msg || (msg.players || []).includes(p.id);
        return (disponibles.find(p => p.id === anterior && elegible(p)) || disponibles.find(elegible) || {}).id;
    }
    function cargarLadoObservado(d) {
        guardarVistaEspectador();
        window._onlineJugadorObservado = d;
        idEspectado = d.id;
        const crearLista = (datos, longitud) => {
            const lista = Array(longitud).fill(null);
            for (const item of datos || []) {
                const u = _crearUnidadObservada(item);
                if (!u) continue;
                const idx = Math.max(0, Math.min(longitud - 1, item.pos | 0));
                if (!lista[idx]) lista[idx] = u;
            }
            return lista;
        };
        tablero = crearLista(d.board, vistaEspectador.tablero.length);
        banquillo = crearLista(d.bench, vistaEspectador.banquillo.length);
        baulObjetos = d.baul.slice();
        vidaJugador = d.hp; oro = d.oro; nivelJugador = d.nivel;
        experiencia = d.xp; racha = d.racha; victorias = d.victorias;
        firmaVistaEspectador = JSON.stringify(d);
    }
    function pintarPreparacionObservada() {
        if (!window._modoSpectador || window._onlineEspiando || !window._modoOnline || replayEspectador || estadoOnline !== 'prep') return;
        const id = elegirObservado();
        if (!id) return;
        const d = datosObservado(id);
        if (JSON.stringify(d) === firmaVistaEspectador) return;
        cargarLadoObservado(d);
        window._onlineRivalObservado = null;
        if (esPvERonda()) {
            if (typeof spawnearMonstruoPvE === 'function') spawnearMonstruoPvE(fase);
        } else {
            window.enRondaPvE = false; window.monstruoActual = null; window.rivalActual = null;
            cargarEnemigo([], [], []);
        }
        try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
        try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual, { observado: d }); } catch (e) { }
    }
    async function detenerReplayEspectador() {
        if (!replayEspectador) return;
        window._cancelarEspectadorCombate = true;
        try { await replayEspectador; } catch (e) { }
        window._cancelarEspectadorCombate = false;
    }
    // El replay local no decide el resultado ni modifica la economía.
    // Presentar las vidas reales del servidor y no perder el panel al cambiar de ronda.
    async function mostrarResultadoEspectador(msg) {
        const d = window._onlineJugadorObservado;
        const res = d && msg?.resultadosCombate?.[d.id];
        if (!window._modoSpectador || !res || res.ronda !== rondaEnCombate || res.ronda === rondaResultadoEspectador) {
            if (replayEspectador) await detenerReplayEspectador();
            return;
        }
        rondaResultadoEspectador = res.ronda;
        const salaResultado = sala;
        await detenerReplayEspectador();
        if (!window._modoOnline || !window._modoSpectador || sala !== salaResultado) return;
        estadoOnline = 'waiting';
        window.enRondaPvE = !!res.pve;
        if (typeof mostrarResultadoCombate === 'function') {
            const dano = Math.max(0, res.victoria
                ? (res.rivalAntes ?? 0) - (res.rivalDespues ?? 0)
                : res.jugadorAntes - res.jugadorDespues);
            await new Promise(resolve => {
                const fin = () => { clearTimeout(seguridad); resolve(); };
                const seguridad = setTimeout(fin, 7200);
                try {
                    mostrarResultadoCombate(res.victoria, 0, dano, 0, fin, false,
                        { duracionMs: 5900, vidasServidor: res });
                } catch (e) { console.warn('[ONLINE] Resultado espectador:', e); fin(); }
            });
        }
        if (!window._modoOnline || !window._modoSpectador || sala !== salaResultado) return;
        vidaJugador = d.hp = res.jugadorDespues;
        if (window._onlineRivalObservado && res.rivalDespues != null) {
            window._onlineRivalObservado.hp = res.rivalDespues;
        }
        try { actualizarPanel(); } catch (e) { }
    }

    async function _espectarCombateAmigo(msg) {
        const id = elegirObservado(msg);
        if (!id) { setStatus('👁️ Eliminado · no hay compañero al que espectar'); return; }
        const d = datosObservado(id, msg);
        // Incluso un tablero vacío conserva la identidad y el baúl observados.
        const asig = (msg.asignaciones && msg.asignaciones[id]) || null;
        if (!asig && msg.roundType !== 'pve') return;
        cerrarEspiaOnline(true);
        estadoOnline = 'combat';
        window._onlineCombateVisible = true;
        try { if (typeof pararPrepAuto === 'function') pararPrepAuto(); } catch (e) { }
        window._cancelarEspectadorCombate = false;
        window._modoSpectadorCombate = true;
        window._observandoCombateAmigo = true;
        const permiso = window.puedeCombatir;
        try {
            cargarLadoObservado(d);
            fase = ronda = msg.round;
            if (msg.roundType === 'pve') {
                window._onlineRivalObservado = null;
                if (typeof spawnearMonstruoPvE === 'function') spawnearMonstruoPvE(msg.round);
            } else {
                window.enRondaPvE = false; window.monstruoActual = null;
                const pt = _participanteTorneo(asig.rivalId) || {};
                const humano = asig.tipo === 'humano' ? datosObservado(asig.rivalId, msg) : null;
                const rv = { id: asig.rivalId, tipo: asig.tipo, nombre: asig.nombre || pt.nombre || 'Rival',
                    avatar: asig.avatar || pt.avatar || 'rojo', hp: asig.hp ?? (humano && humano.hp) ?? pt.hp ?? 50,
                    nivel: asig.nivel || pt.nivel || 1, oro: asig.oro ?? pt.oro ?? 0, racha: asig.racha ?? pt.racha ?? 0,
                    estrategia: asig.estrategia || pt.estrategia, mapa: humano?.mapa || asig.mapa || pt.mapa, fantasma: !!asig.fantasma, esMonstruo: false };
                window._onlineRivalObservado = rv;
                window.rivalActual = rv;
                enemyLevel = rv.nivel;
                enemyHealth = 50;
                if (asig.tipo === 'ia') cargarCPUOnline(asig);
                else cargarEnemigo(humano.board, humano.bench, humano.baul, false, rv.nivel);
            }
            try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
            try { actualizarPanel(); } catch (e) { }
            try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual, { observado: d }); } catch (e) { }
            setStatus('👁️ Espectando a ' + d.nombre);
            window.puedeCombatir = function () { return true; };
            if (origCombatir && d.board.length) await origCombatir();
        } catch (e) { console.warn('[ONLINE] Vista espectador:', e); }
        finally {
            if (window._modoOnline && window._modoSpectador) {
                window.puedeCombatir = permiso;
                window._observandoCombateAmigo = false;
                window._modoSpectadorCombate = false;
                window._cancelarEspectadorCombate = false;
                estadoOnline = 'waiting';
                try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
                setStatus('👁️ Espectando a ' + d.nombre + ' · esperando siguiente ronda');
            }
        }
    }

    function resolverRonda(msg) {
        if (rondaEnCombate === msg.round) return;
        rondaEnCombate = msg.round;
        // Una partida, una entrada de historial. No cerrar y abrir una por ronda.
        if (!inicioHistorialRegistrado) {
            inicioHistorialRegistrado = true;
            try { if (typeof window.upRegistrarInicio === 'function') window.upRegistrarInicio(nombreActual()); } catch (e) { }
        }
        // Al empezar el combate: si el baul estaba abierto, pasar a sinergias
        try { if (typeof window.cerrarBaulAlEmpezarCombate === 'function') window.cerrarBaulAlEmpezarCombate(); } catch (e) { }
        // Si es ronda de objetos y no te dio tiempo a comprar, se compra uno al azar
        try {
            if (!window._modoSpectador && typeof debeAparecerTiendaObjetos === 'function' && debeAparecerTiendaObjetos(msg && msg.round)) {
                if (typeof _autoComprarObjetoSiToca === 'function') _autoComprarObjetoSiToca();
            }
        } catch (e) { }
        // ✅ Ya ha empezado la partida online (permite el diálogo de ronda)
        window._rondaOnlineEmpezada = true;

        // 👁️ Espectador: no juega, solo espera (el ranking se va actualizando)
        if (window._modoSpectador) {
            _combateEnCursoLocal = false;
            // Espectar el combate del amigo (si sigue vivo)
            replayEspectador = _espectarCombateAmigo(msg).finally(() => { replayEspectador = null; });
            return;
        }

        try { cerrarEspiaOnline(true); } catch (e) { }
        window._rivalEspectado = null;
        window._onlineEspiando = false;
        estadoOnline = 'combat';
        window._onlineCombateVisible = true;
        try { if (typeof pararPrepAuto === 'function') pararPrepAuto(); } catch (e) { }
        _combateEnCursoLocal = true;
        try { const b = document.getElementById('btnCombatirFijo'); if (b) b.disabled = true; } catch (e) { }
        window._ultimoAmigoBoardStr = null;
        if (colocarInicialOnline(msg)) enviarEstado();
        const asig = (msg.asignaciones && msg.asignaciones[pid]) || null;
        const otro = asig && asig.tipo === 'humano' ? asig.rivalId : null;
        elegirHumanoRival(otro);
        try { if (typeof cerrarTienda === 'function') cerrarTienda(); } catch (e) { }
        // (En online no forzamos los candados de compra: dejamos que la tienda
        //  se abra normal en ronda 2/objetos. puedeCombatir ya está anulado.)
        if (msg.roundType !== 'pve') { window.enRondaPvE = false; window.monstruoActual = null; }
        window._onlineResultadoRonda = null;
        // 🏆 ¿Contra quién juegas esta ronda? (torneo de 8)

        if (msg.roundType !== 'pve' && asig && asig.tipo === 'ia') {
            // 🤖 Contra una IA del torneo: carga su equipo y pelea en vivo
            const rvTorneo = (window._torneoOnline && (window._torneoOnline.participantes || []).find(p => p.id === asig.rivalId)) || null;
            window._rivalOnlineActual = {
                id: asig.rivalId || ('ia-ronda-' + (msg.round || fase)), tipo: 'ia', fantasma: !!asig.fantasma,
                nombre: asig.nombre, avatar: asig.avatar, nivel: asig.nivel || 2, seed: asig.seed || 0,
                hp: asig.hp ?? (rvTorneo && rvTorneo.hp) ?? null,
                estrategia: asig.estrategia || (rvTorneo && rvTorneo.estrategia),
                racha: (rvTorneo && typeof rvTorneo.racha === 'number') ? rvTorneo.racha : 0,
                oro: (rvTorneo && typeof rvTorneo.oro === 'number') ? rvTorneo.oro : null
            };
            try {
                window.rivalActual = { ...window._rivalOnlineActual, esMonstruo: false };
                cargarCPUOnline(asig);
            } catch (e) { }
            setStatus('⚔️ Combate contra ' + asig.nombre + ' (IA)');
        } else if (msg.roundType === 'pvp') {
            try {
                const t = window._torneoOnline;
                const rv = t && (t.participantes || []).find(p => p.id === otro);
                const snap = datosObservado(otro, msg);
                window._rivalOnlineActual = {
                    id: otro, tipo: 'humano', fantasma: !!(asig && asig.fantasma), nombre: snap.nombre,
                    avatar: snap.avatar, mapa: snap.mapa,
                    nivel: snap.nivel,
                    hp: (asig && asig.hp) ?? snap.hp,
                    racha: snap.racha, oro: snap.oro
                };
                window.rivalActual = { ...window._rivalOnlineActual, esMonstruo: false };
                cargarEnemigo(
                    (msg.boards && msg.boards[otro]) || [],
                    snap.bench,
                    snap.baul,
                    false, window._rivalOnlineActual.nivel
                );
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
        try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
        setTimeout(async () => {
            if (!window._modoOnline || rondaEnCombate !== msg.round || estadoOnline !== 'combat') return;
            try {
                if (typeof window.mostrarPanelFaseCombate === 'function') await window.mostrarPanelFaseCombate(undefined, 2200);
            } catch (e) { console.warn('[ONLINE] Presentación de combate:', e); }
            if (!window._modoOnline || rondaEnCombate !== msg.round || estadoOnline !== 'combat') return;
            try { if (origCombatir) origCombatir(); } catch (e) { }
            const iv = setInterval(() => {
                const sigue = (typeof combatiendo !== 'undefined' && combatiendo) || window._finRondaEnCurso || window._celebrandoFinRonda;
                if (!sigue || rondaEnCombate !== msg.round || estadoOnline !== 'combat') { clearInterval(iv); if (!sigue) finalizarRonda(msg.round); }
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
        if (!rv) { window._rivalOnlineActual = null; elegirHumanoRival(null); return; }
        const esHumano = (rv.tipo === 'humano');
        const a = elegirHumanoRival(esHumano ? rv.id : null);
        const nivelRival = (esHumano && a && typeof a.nivel === 'number') ? a.nivel : (rv.nivel || 2);
        window._rivalOnlineActual = {
            id: rv.id, tipo: rv.tipo, nombre: rv.nombre, avatar: rv.avatar,
            estrategia: rv.estrategia, mapa: a?.mapa || rv.mapa,
            nivel: nivelRival, seed: _seedRivalOnline(rv),
            hp: (rv.hp != null ? rv.hp : (a ? a.hp : null)),
            racha: (typeof rv.racha === 'number') ? rv.racha : (a && typeof a.racha === 'number' ? a.racha : 0),
            oro: (rv.oro != null) ? rv.oro : (a ? a.oro : null),
            fantasma: false
        };
    }

    // En preparación solo se conserva la asignación; los equipos se cargan
    // al recibir resolve del servidor, o si el usuario elige espiar.
    function _mostrarRivalOnline() {
        if (window._onlineCombateVisible || window._modoSpectador || window._onlineEspiando || esPvERonda()) return;
        const rv = window._rivalOnlineActual;
        if (!rv) return;
        window.rivalActual = { ...rv, esMonstruo: false };
        // Evita recrear objetos y unidades en cada SSE. El render de casillas
        // vacías se realiza al cambiar fase o al salir de espionaje.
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
                firmaVistaEspectador = '';
                pintarPreparacionObservada();
            } else if (esPvERonda()) {
                if (typeof spawnearMonstruoPvE === 'function') spawnearMonstruoPvE(fase);
            } else {
                cargarEnemigo([], [], []);
                _mostrarRivalOnline();
            }
        } catch (e) { }
        // Si no se pudo recargar (p. ej. ronda PvE), volver al rival anterior.
        if (!window._modoSpectador && (!window.rivalActual || (nombreEspiado && window.rivalActual.nombre === nombreEspiado))) {
            window.rivalActual = window._espiaRivalAnterior || null;
        }
        // Último respaldo: usar el rival real de la ronda (si no es PvE).
        if (!window._modoSpectador && !window.rivalActual && !esPvERonda() && window._rivalOnlineActual) {
            const rvReal = window._rivalOnlineActual;
            window.rivalActual = { ...rvReal, esMonstruo: false };
        }
        window._espiaNombre = null;
        window._espiaRivalAnterior = null;
        try { if (typeof renderizar === 'function') renderizar(); } catch (e) { }
        try { actualizarPanel(); } catch (e) { }
        try { aplicarTerrenoActual(window.rivalActual, window._modoSpectador ? { observado: window._onlineJugadorObservado } : undefined); pintarRankingTorneoOnline(window._torneoOnline); } catch (e) { }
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
        if (estadoOnline === 'combat' || window._onlineCombateVisible) return;
        const observado = p.tipo === 'humano' ? jugadorOnline(p.id) : null;
        if (p.tipo === 'humano' && (!observado || !Array.isArray(observado.board))) {
            setStatus('👁️ Aún no hay datos del equipo de ' + p.nombre);
            return;
        }
        if (!window._onlineEspiando) window._espiaRivalAnterior = window.rivalActual ? { ...window.rivalActual } : null;
        window._rivalEspectado = {
            id: p.id, tipo: p.tipo, nombre: p.nombre, avatar: p.avatar,
            nivel: p.nivel || 2, seed: _seedRivalOnline(p), hp: p.hp,
            estrategia: p.estrategia, mapa: observado?.mapa || p.mapa,
            racha: (typeof p.racha === 'number') ? p.racha : 0,
            oro: (typeof p.oro === 'number') ? p.oro : null
        };
        window._espiaNombre = p.nombre;
        window._onlineEspiando = true;
        window.rivalActual = { ...window._rivalEspectado, esMonstruo: false };
        _mostrarAvisoEspia(p.nombre);
        if (observado) cargarEnemigo(observado.board, observado.bench, observado.baul, false, p.nivel);
        else cargarCPUOnline(p);
        try { aplicarTerrenoActual(window.rivalActual); pintarRankingTorneoOnline(window._torneoOnline); } catch (e) { }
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

        // La entrada HTTP ya fue confirmada antes de abrir el canal SSE.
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
        const conexion = es;
        let colaMensajes = Promise.resolve();
        const procesarMensaje = async (msg) => {
            if (es !== conexion || !window._modoOnline) return;
            if (msg.type === 'state') {
                // Recuperar transiciones perdidas por una desconexión SSE.
                if (window._modoSpectador && typeof msg.round === 'number' && msg.round < fase) return;
                if (window._modoSpectador && msg.phase === 'prep' && msg.round > fase && rondaEnCombate !== null) {
                    await procesarMensaje({ ...msg, type: 'nextRound',
                        hp: (msg.players || []).map(p => ({ pid: p.pid, hp: p.hp })) });
                }
                jugadoresOnline = (msg.players || []).filter(p => p && p.pid);
                window._jugadoresOnline = jugadoresOnline;
                const otros = jugadoresOnline.filter(p => p.pid !== pid);
                const rivalId = msg.torneo && msg.torneo.rivales && msg.torneo.rivales[pid];
                if (estadoOnline !== 'combat') elegirHumanoRival(rivalId);
                else if (amigo) elegirHumanoRival(amigo.pid);
                // 🌐 Refrescar el lobby del menú de selección (avatar del amigo)
                try {
                    if (typeof window.actualizarLobbyOnlineMenu === 'function') {
                        window.actualizarLobbyOnlineMenu({ amigo: amigo || otros[0] || null, players: msg.players || [] });
                    }
                } catch (e) { }

                // 🏆 Torneo online (2 humanos + 6 IA): pintar ranking de 8
                window._torneoOnline = msg.torneo || null;
                try { pintarRankingTorneoOnline(msg.torneo); } catch (e) { }
                if (!window._onlineCombateVisible) { try { _actualizarRivalOnline(); } catch (e) { } }

                // 👁️ ¿Estoy eliminado? → modo espectador
                try {
                    const yo = msg.torneo && (msg.torneo.participantes || []).find(p => p.id === pid);
                    const eliminado = !!(yo && yo.eliminado);
                    window._modoSpectador = eliminado;
                    if (eliminado && !window._modoEspectadorActivo) {
                        try { if (typeof cerrarTienda === 'function') cerrarTienda(); } catch (e) { }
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

                // Actualizar solamente los datos del próximo rival, sin revelar su equipo.
                try { _mostrarRivalOnline(); pintarPreparacionObservada(); } catch (e) { }
                actualizarPanel();
                if (window._modoSpectador && msg.phase === 'combat' && msg.resolucion && rondaEnCombate !== msg.round) {
                    resolverRonda(msg.resolucion);
                }
            } else if (msg.type === 'torneoFin') {
                if (estadoOnline === 'ended') return;
                await mostrarResultadoEspectador(msg);
                if (!window._modoOnline) return;
                estadoOnline = 'ended';
                restaurarVistaEspectador();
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
                    _registrarHistorialOnline({ victoria: puesto === 1, puesto: puesto, total: total, ronda: msg.round || (typeof fase !== 'undefined' ? fase : 1), posiciones: msg.posiciones });
                } catch (e) { }
                try { mostrarFinTorneoOnline(msg.posiciones); } catch (e) { }
            } else if (msg.type === 'torneoReset') {
                // 🔄 El rival (o tú) ha pedido revancha → recargar y volver a la sala
                try { location.reload(); } catch (e) { }
            } else if (msg.type === 'resolve') {
                resolverRonda(msg);
            } else if (msg.type === 'nextRound') {
                if (window._modoSpectador && msg.round <= fase && estadoOnline === 'prep') return;
                await mostrarResultadoEspectador(msg);
                if (!window._modoOnline) return;
                restaurarVistaEspectador();
                // 🎉 Nueva ronda del servidor: se corta cualquier celebración pendiente.
                try { if (window.CelebracionCombate && typeof window.CelebracionCombate.cancelar === 'function') window.CelebracionCombate.cancelar('siguiente ronda (online)'); } catch (e) { }
                try { cerrarEspiaOnline(true); } catch (e) { }
                estadoOnline = 'prep';
                window._onlineCombateVisible = false;
                _combateEnCursoLocal = false;
                window._ultimoAmigoBoardStr = null;
                window._ultimaFirmaRivalIA = null;
                window._rivalEspectado = null;
                window._onlineEspiando = false;
                window._ultimaVictoriaJugador = undefined;
                window._onlineResultadoRonda = null;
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
                    if (!esPvERonda()) {
                        window.enRondaPvE = false;
                        window.monstruoActual = null;
                        if (window.rivalActual && window.rivalActual.esMonstruo) window.rivalActual = null;
                        _mostrarRivalOnline();
                        cargarEnemigo([], [], []);
                    } else if (typeof spawnearMonstruoPvE === 'function' && !enemyBoard.some(u => u && u.esMonstruo)) {
                        spawnearMonstruoPvE(fase);
                    }
                    if (typeof renderizar === 'function') renderizar();
                } catch (e) { }
                try { if (typeof window.aplicarTerrenoActual === 'function') window.aplicarTerrenoActual(window.rivalActual); } catch (e) { }
                try { if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion(); } catch (e) { }
                if (window._modoSpectador) {
                    try { pintarPreparacionObservada(); } catch (e) { }
                    setStatus('👁️ Eliminado · espectando la partida');
                } else if (typeof msg.round === 'number') {
                    setStatus('Ronda ' + msg.round + ': prepara y pulsa COMBATIR (Listo).');
                    try {
                        if (typeof iniciarPrepAuto === 'function') {
                            const rest = (msg.prepUntil && msg.prepUntil > Date.now())
                                ? Math.max(3, Math.round((msg.prepUntil - Date.now()) / 1000)) : null;
                            if (rest) iniciarPrepAuto(rest); else iniciarPrepAuto();
                            if (typeof window.mostrarPanelFasePreparacion === 'function') window.mostrarPanelFasePreparacion();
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
        encolarEstadoOnline = msg => {
            // Las transiciones no deben cortar el panel de resultado.
            colaMensajes = colaMensajes.then(() => procesarMensaje(msg))
                .catch(e => console.warn('[ONLINE] Evento:', e));
        };
        es.onmessage = ev => {
            if (es !== conexion) return;
            try { encolarEstadoOnline(JSON.parse(ev.data)); } catch (e) { }
        };
    }


    // ---------- Historial + ultimas partidas (tambien en online) ----------
    // Los datos de historial nunca dependen del tablero visible.
    // Una fila final con board: [] es válida: no se rellena con otro equipo.
    function _equipoHistorialOnline(board) {
        return (Array.isArray(board) ? board : []).filter(it => it && it.nombre).map(it => {
            const d = typeof getPokemonPorNombre === 'function' ? getPokemonPorNombre(it.nombre) : null;
            return {
                nombre: it.nombre, spriteId: it.spriteId || (d && d.spriteId) || it.baseId || (d && d.id),
                nivel: it.nivel || 1, esShiny: it.shiny === true || it.esShiny === true,
                objetos: Array.isArray(it.objetos) ? it.objetos.slice() : []
            };
        });
    }

    function _resultadoPropioOnline(posiciones) {
        const miId = pid || window._onlinePid;
        const fila = (Array.isArray(posiciones) ? posiciones : []).find(p => p && p.id === miId);
        const remoto = jugadorOnline(miId);
        const pt = _participanteTorneo(miId);
        let board;
        if (fila && Array.isArray(fila.board)) board = fila.board;
        else if (remoto && Array.isArray(remoto.board)) board = remoto.board;
        else if (vistaEspectador) board = serializarTablero(vistaEspectador.tablero);
        else if (!window._onlineJugadorObservado && !window._modoSpectador) board = serializarTablero();
        else board = []; // No atribuir el equipo observado al propietario local.
        const equipo = _equipoHistorialOnline(board);
        const sinergias = _sinergiasDeEquipo(equipo);
        return {
            id: miId, fila, equipo, sinergias,
            nivel: (fila && fila.nivel) ?? (remoto && remoto.nivel) ?? (vistaEspectador && vistaEspectador.nivel)
                ?? (pt && pt.nivel) ?? (!window._onlineJugadorObservado && !window._modoSpectador && typeof nivelJugador !== 'undefined' ? nivelJugador : 0)
        };
    }

    function _listaSinergiasHistorialOnline(mapa) {
        return Object.keys(mapa || {}).map(nombre => ({
            nombre, nivel: mapa[nombre].nivel, esClase: !!mapa[nombre].esClase
        }));
    }

    function _registrarHistorialOnline(opts) {
        opts = opts || {};
        try {
            const propio = _resultadoPropioOnline(opts.posiciones);
            const puestoReal = propio.fila && Number(propio.fila.pos);
            const gane = puestoReal > 0 ? puestoReal === 1 : opts.victoria === true;
            if (typeof window.upRegistrarFin === 'function') window.upRegistrarFin(gane ? 'victoria' : 'derrota');
            if (!window.HistorialPartidas || typeof window.HistorialPartidas.registrar !== 'function') return;
            const posFinales = Array.isArray(opts.posiciones) ? opts.posiciones : null;
            const tor = window._torneoOnline || null;
            const parts = (posFinales || (tor && tor.participantes) || []).filter(Boolean).slice();
            if (posFinales) {
                if (parts.every(p => Number(p.pos) > 0)) parts.sort((a,b) => a.pos - b.pos);
            } else {
                parts.sort((a,b) => (Number(!!a.eliminado) - Number(!!b.eliminado)) ||
                    (a.eliminado && b.eliminado ? (b.orden || 0) - (a.orden || 0) : (b.hp || 0) - (a.hp || 0)));
            }
            const jugadoresSnap = parts.map(p => {
                const esYo = p.id === propio.id;
                const remoto = p.tipo === 'humano' ? jugadorOnline(p.id) : null;
                const board = Array.isArray(p.board) ? p.board
                    : (p.tipo === 'humano' ? (remoto && remoto.board) : equipoCPUOnline(p).board);
                const equipo = esYo ? propio.equipo : _equipoHistorialOnline(board);
                return {
                    id: p.id, esJugador: esYo, nombre: p.nombre || '?', avatar: p.avatar || 'rojo',
                    carpeta: p.tipo === 'humano' ? 'jugador' : 'rivales',
                    vida: typeof p.hp === 'number' ? p.hp : null,
                    equipo, sinergias: esYo ? propio.sinergias : _sinergiasDeEquipo(equipo)
                };
            });
            window.HistorialPartidas.registrar({
                puesto: puestoReal || opts.puesto || 1, total: opts.total || 2,
                ronda: opts.ronda || (typeof fase !== 'undefined' ? fase : 1),
                modo: 'online', victoria: gane, nivel: propio.nivel,
                equipo: propio.equipo,
                sinergias: _listaSinergiasHistorialOnline(propio.sinergias),
                jugadores: jugadoresSnap
            });
        } catch (e) { console.warn('[ONLINE] Historial:', e); }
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
                yo: pid, espia: window._rivalEspectado?.id || null,
                p: (torneo.participantes || []).map(p => [p.id, p.tipo, p.nombre, p.avatar, p.hp, p.nivel, p.racha, p.eliminado, p.orden, p.danoRonda, p.estadoRonda])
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

    const evolucionesVistasCPU = new Set();
    const colasEvolCPU = new Map();
    const popupsEvolCPU = new Map();

    function mostrarColaEvolCPU(id) {
        if (popupsEvolCPU.has(id)) return;
        const cola = colasEvolCPU.get(id);
        if (!cola || !cola.length) return;
        const fila = Array.from(document.querySelectorAll('#rankingTorneo [data-online-pid]'))
            .find(el => el.dataset.onlinePid === id && !el.classList.contains('eliminado'));
        if (!fila) return;
        const slot = fila.querySelector('.evolution-slot');
        if (!slot) return;
        const ev = cola.shift();
        const popup = document.createElement('div');
        const stars = Math.max(1, Math.min(3, Number(ev.nivel) || 1));
        popup.className = 'evolution-popup stars-' + stars;
        popup.title = ev.nombre;
        const estrellas = document.createElement('div');
        estrellas.className = 'evolution-stars';
        estrellas.textContent = '★'.repeat(stars);
        const criatura = document.createElement('div');
        criatura.className = 'evolution-creature';
        const img = document.createElement('img');
        img.alt = ev.nombre;
        img.draggable = false;
        img.src = typeof getSpriteUrlWebp === 'function' ? getSpriteUrlWebp(ev.spriteId, ev.nombre, ev.shiny) : getSpriteUrl(ev.spriteId, ev.nombre, ev.shiny);
        criatura.appendChild(img); popup.appendChild(estrellas); popup.appendChild(criatura);
        slot.appendChild(popup);
        popupsEvolCPU.set(id, popup);
        setTimeout(() => {
            if (popupsEvolCPU.get(id) !== popup) return;
            popup.classList.add('is-leaving');
            setTimeout(() => {
                if (popupsEvolCPU.get(id) !== popup) return;
                popup.remove(); popupsEvolCPU.delete(id); mostrarColaEvolCPU(id);
            }, 250);
        }, 1550);
    }
    function recogerEvolucionesCPU(torneo) {
        for (const p of torneo.participantes || []) {
            if (p.eliminado || (p.tipo === 'ia' && p.equipoRonda !== torneo.ronda)) continue;
            for (const ev of p.evoluciones || []) {
                if (p.tipo === 'humano' && ev.ronda !== torneo.ronda) continue;
                const clave = p.id + ':' + ev.id;
                if (evolucionesVistasCPU.has(clave)) continue;
                evolucionesVistasCPU.add(clave);
                if (!colasEvolCPU.has(p.id)) colasEvolCPU.set(p.id, []);
                colasEvolCPU.get(p.id).push(ev);
            }
            mostrarColaEvolCPU(p.id);
        }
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
        if (firma === window._ultimaFirmaRankingOnline && panel.style.display !== 'none') {
            recogerEvolucionesCPU(torneo);
            return;
        }

        const vivos = torneo.participantes.filter(p => !p.eliminado).sort((a, b) => b.hp - a.hp);
        // El servidor ya registra `orden` en cada eliminación (igual que el resumen final).
        // No ordenar los eliminados por HP: todos tienen 0, pero puestos distintos.
        const muertos = torneo.participantes.filter(p => p.eliminado).sort((a, b) => (b.orden || 0) - (a.orden || 0));
        const lista = vivos.concat(muertos);
        const maxHp = torneo.maxHp || 50;

        const miPar = (torneo.parejas || []).find(par => Array.isArray(par) && par.includes(pid));
        const rivalId = (torneo.rivales && torneo.rivales[pid]) || (miPar ? miPar.find(x => x !== pid) : null);

        // Mismo componente visual que partida rápida (filas estables, barra
        // roja de daño y animación de reordenación). PID, no nombre, como clave.
        if (!window.HudPartida || typeof window.HudPartida.actualizarRanking !== 'function') return;
        window._ultimaFirmaRankingOnline = firma;
        panel.style.display = '';
        const datos = lista.map(p => ({
            id: 'online:' + p.id, onlinePid: p.id, tipo: p.tipo,
            nombre: p.nombre, avatar: p.avatar || 'rojo',
            esJugador: p.id === pid, nivel: p.nivel || 1,
            vida: p.eliminado ? 0 : (p.hp ?? maxHp),
            eliminado: !!p.eliminado, racha: p.racha,
            esRivalActivo: p.id === rivalId && p.id !== pid,
            esEspiado: p.id === window._rivalEspectado?.id,
            estadoRonda: ocultarTicks ? null : p.estadoRonda,
            danoRonda: ocultarTicks ? 0 : p.danoRonda
        }));
        window.HudPartida.actualizarRanking(panel, datos, { vidaMax: maxHp, resultadosListos: true });
        for (const fila of (popupsEvolCPU.size ? panel.querySelectorAll('[data-online-pid]') : [])) {
            const popup = popupsEvolCPU.get(fila.dataset.onlinePid);
            const slot = fila.querySelector('.evolution-slot');
            if (popup && slot && !fila.classList.contains('eliminado') && popup.parentNode !== slot) slot.appendChild(popup);
        }
        recogerEvolucionesCPU(torneo);
    }
    window.pintarRankingTorneoOnline = pintarRankingTorneoOnline;

    // ============================================================
    // 👁️ MODO ESPECTADOR + FIN DE TORNEO (opción A)
    // ============================================================
    function aplicarModoEspectador(on) {
        try {
            document.body.classList.toggle('modo-espectador-online', !!on);
            if (on && typeof cerrarTienda === 'function') cerrarTienda();
            if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();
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
        // Reconstrucción de solo datos: ni crear unidades de combate ni tocar el tablero.
        if (typeof getSinergiasActivas === 'function' && typeof getPokemonPorNombre === 'function') {
            try {
                const unidades = (equipo || []).filter(Boolean).map(it => {
                    const d = getPokemonPorNombre(it.nombre);
                    return d ? { pokemon: d, objetos: it.objetos || [], esZacian: it.nombre === 'Zacian', esArticuno: it.nombre === 'Articuno' } : null;
                }).filter(Boolean);
                const activas = getSinergiasActivas(unidades);
                const out = {};
                for (const [nombre, v] of Object.entries(activas.types || {})) {
                    if (v.nivel >= 2) out[nombre] = { nivel: v.nivel, esClase: false };
                }
                for (const [nombre, v] of Object.entries(activas.classes || {})) {
                    if (v.nivel >= 2) out[nombre] = { nivel: v.nivel, esClase: true };
                }
                return out;
            } catch (e) { }
        }
        // Compatibilidad si falta el catálogo completo.
        const tipos = {}, clases = {};
        (equipo || []).filter(Boolean).forEach(it => {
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
                const t = _resultadoPropioOnline(posiciones).equipo;
                t.slice(0, 10).forEach(function (u) {
                    const poke = u;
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
                const sin = _listaSinergiasHistorialOnline(_resultadoPropioOnline(posiciones).sinergias)
                    .filter(function (x) { return x.nivel >= 2; })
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

                // Equipo: instantánea final real de cada participante.
                const equipo = ((p.tipo === 'humano')
                    ? (Array.isArray(p.board) ? p.board : [])
                    : equipoCPUOnline(p).board).filter(Boolean);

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
                ? posiciones.findIndex(function (x) { return x && (x.id === miId); })
                : -1;
            const puesto = mia >= 0 ? (Number(posiciones[mia].pos) || mia + 1) : ((posiciones && posiciones.length) || 1);
            const total = (Array.isArray(posiciones) ? posiciones.length : 8) || 8;
            const propio = _resultadoPropioOnline(posiciones);
            const equipoResumen = propio.equipo.map(it => ({
                pokemon: { nombre: it.nombre, spriteId: it.spriteId },
                nivel: it.nivel, esShiny: it.esShiny, objetos: it.objetos.slice()
            }));
            const sinResumen = _listaSinergiasHistorialOnline(propio.sinergias);

            window._resumenDatos = {
                historialGestionadoOnline: true,
                puesto: propio.fila && propio.fila.pos || puesto,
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
        if (window._onlineEspiando || window._onlineCombateVisible || window._modoSpectador) return;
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
        // 🗡️ Sprite del entrenador y retrato de su carpeta real.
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
        if (estadoOnline === 'ended') return;
        if (window._modoSpectador && typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();
        // 🏆 El ranking del torneo online se pinta desde el estado del servidor
        const rk = document.getElementById('rankingTorneo');
        if (rk && !window._torneoOnline) rk.style.display = 'none';
        refrescarBaulPropio();

        const rondaEl = document.getElementById('amistosoRonda'); if (rondaEl && typeof fase !== 'undefined') rondaEl.textContent = fase;
        const miHp = document.getElementById('amistosoMiHp'); if (miHp) miHp.textContent = (typeof vidaJugador !== 'undefined' ? vidaJugador : '—') + ' HP';
        const nomEl = document.getElementById('amistosoAmigoNombre'); if (nomEl) nomEl.textContent = amigo ? ((amigo.name || 'Amigo')).toUpperCase() : 'AMIGO';
        const hpEl = document.getElementById('amistosoAmigoHp'); if (hpEl) hpEl.textContent = (amigo && typeof amigo.hp === 'number') ? (amigo.hp + ' HP') : '—';

        // Rival que se está mostrando: el espiado o el de esta ronda.
        const rv = window._rivalEspectado || window._onlineRivalObservado || window._rivalOnlineActual || null;

        // Nivel real: para un humano usar el suyo (en vivo), no el del torneo
        // (que hasta el cambio de ronda podía seguir en 1 → banco "3/1").
        const rivalPanel = rv && rv.tipo === 'humano' ? jugadorOnline(rv.id) : null;
        const nivelMostrado = rivalPanel && typeof rivalPanel.nivel === 'number' ? rivalPanel.nivel : (rv ? rv.nivel : null);

        // Nombre + avatar REAL del rival mostrado (amigo o IA del torneo)
        if ((!esPvERonda() || window._onlineEspiando) && rv && !rv.esMonstruo) {
            const en = document.getElementById('enemyName');
            if (en) en.textContent = (rv.nombre || 'Rival') + (window._onlineEspiando ? ' (ESPÍA)' : '');
            if (rv.avatar) pintarAvatarEnemigo(rv.avatar, rv.tipo);
            if (typeof nivelMostrado === 'number') { const lv = document.getElementById('enemyLevelInfo'); if (lv) lv.textContent = nivelMostrado; }
            const g = document.getElementById('enemyGoldInfo');
            if (g) g.textContent = (rv.oro != null) ? rv.oro : '—';
        } else if (esPvERonda() && !window._onlineEspiando && typeof actualizarInfoEnemigo === 'function') {
            // PvE: mostrar el nombre/foto del monstruo (no el jugador)
            try { actualizarInfoEnemigo(); } catch (e) { }
        }

        // Contador del banco rival según el rival mostrado
        if ((!esPvERonda() || window._onlineEspiando) && rv && !rv.esMonstruo && typeof nivelMostrado === 'number') {
            try { if (typeof enemyLevel !== 'undefined') enemyLevel = nivelMostrado; } catch (e) { }
            const maxU = (typeof maxEnemyUnits === 'function') ? maxEnemyUnits() : nivelMostrado;
            const oculto = typeof equipoRivalOcultoEnPreparacion === 'function' && equipoRivalOcultoEnPreparacion();
            const cnt = !oculto && (typeof enemyBoard !== 'undefined' && enemyBoard) ? enemyBoard.filter(Boolean).length : 0;
            const ebMax = document.getElementById('enemyBoardMax'); if (ebMax) ebMax.textContent = maxU;
            const ebCount = document.getElementById('enemyBoardCount'); if (ebCount) ebCount.textContent = oculto ? '—' : cnt;
            const hdr = document.getElementById('bankHeaderEnemy'); if (hdr) { if (cnt >= maxU) hdr.classList.add('is-full'); else hdr.classList.remove('is-full'); }
        }

        // Racha: también para las IA del torneo (el servidor la actualiza)
        const rEl = document.getElementById('enemyStreakInfo');
        if (rEl) {
            if ((!esPvERonda() || window._onlineEspiando) && rv && typeof rv.racha === 'number') {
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
            if ((!esPvERonda() || window._onlineEspiando) && rv && !rv.esMonstruo && typeof rv.hp === 'number') {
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
                const activos = jugadoresOnline.filter(p => {
                    const t = _participanteTorneo(p.pid);
                    return !t || !t.eliminado;
                });
                const listos = activos.filter(p => p.ready).length;
                readyEl.textContent = 'TÚ: ' + (yoListo ? '✅ Listo' : '⏳ Preparando')
                    + ' · ' + listos + '/' + activos.length + ' jugadores listos';
                readyEl.style.color = activos.length && listos === activos.length ? '#4ade80' : '#8fb0d6';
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
            if (!window._modoSpectador && estadoOnline === 'prep' && typeof fase !== 'undefined' && fase > 1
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
                if (window._modoSpectador && encolarEstadoOnline) {
                    if ((d.phase === 'prep' && d.round > fase) ||
                        (d.phase === 'combat' && d.resolucion && d.round !== rondaEnCombate)) {
                        encolarEstadoOnline({ ...d, type: 'state' });
                    } else if (d.phase === 'ended' && d.torneo?.finalizado && estadoOnline !== 'ended') {
                        encolarEstadoOnline({ ...d, type: 'torneoFin', posiciones: d.torneo.posiciones });
                    }
                    return;
                }
                if (!window._modoSpectador && typeof d.round === 'number' && d.round > (typeof fase !== 'undefined' ? fase : 1)) {
                    fase = d.round;
                    ronda = d.round;
                    if (d.phase === 'prep') {
                        estadoOnline = 'prep';
                        window._onlineCombateVisible = false;
                        if (!esPvERonda()) {
                            window.enRondaPvE = false;
                            _mostrarRivalOnline();
                            cargarEnemigo([], [], []);
                        } else {
                            asegurarMonstruoPve();
                        }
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

    async function iniciar(salaArg) {
        if (iniciando) return { ok: false, error: 'Conexión en curso' };
        const siguienteSala = (salaArg || '').trim().toUpperCase();
        if (!siguienteSala) return { ok: false, error: 'Código de sala vacío' };
        if (sala && sala !== siguienteSala) pid = '';
        sala = siguienteSala;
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
        iniciando = true;
        try {
            const response = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: sala, pid, name: nombreActual(), avatar: avatarActual(), mapa: mapaActualOnline() }) });
            const data = await response.json();
            if (!response.ok || !data.ok) return { ok: false, error: data.error || 'No se pudo entrar en la sala' };
            jugadoresOnline = data.players || [];
            window._jugadoresOnline = jugadoresOnline;
            window._salaMaxHumanos = data.maxHumanos || 4;
        } catch (e) {
            return { ok: false, error: 'No se puede conectar al servidor de salas' };
        } finally { iniciando = false; }
        window.HistorialPartidas?.reiniciarCombates?.();
        window._modoOnline = true;
        window._cancelarEspectadorCombate = false;
        window._onlineCombateVisible = false;
        window._onlinePid = pid;
        rondaEnCombate = null;
        inicioHistorialRegistrado = false;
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
        return { ok: true };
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
        if (_syncSondeoTimer) { clearInterval(_syncSondeoTimer); _syncSondeoTimer = null; }
        if (panelTimer) { clearInterval(panelTimer); panelTimer = null; }
        window._cancelarEspectadorCombate = !!replayEspectador;
        if (replayEspectador) {
            window._generacionTransicionPartida = (window._generacionTransicionPartida || 0) + 1;
            try { liberarEstadoCombate(); } catch (e) { }
        }
        restaurarVistaEspectador();
        sala = '';
        idEspectado = null;
        estadoOnline = 'prep';
        window._modoOnline = false;
        window._resumenDatos = null;
        window._resumenSiguiente = null;
        window._onlineCombateVisible = false;
        window._onlineSala = null;
        window._modoSpectador = false;
        window._modoEspectadorActivo = false;
        rondaResultadoEspectador = null;
        encolarEstadoOnline = null;
        aplicarModoEspectador(false);
        try { cerrarEspiaOnline(true); } catch (e) { }
        evolucionesVistasCPU.clear(); colasEvolCPU.clear(); evolucionesPendientes.clear();
        for (const popup of popupsEvolCPU.values()) popup.remove();
        popupsEvolCPU.clear();
        window._torneoOnline = null;
        window._rivalOnlineActual = null;
        window._amigo = null;
        amigo = null; jugadoresOnline = []; window._jugadoresOnline = []; rondaEnCombate = null; inicioHistorialRegistrado = false;
        window._rondaOnlineEmpezada = false;
        window._dialogoIntroOnlineMostrado = false;
        window._ultimoAmigoBoardStr = null;
        window._ultimaFirmaRivalIA = null;
        window._ultimaFirmaRankingOnline = '';
        window._hpRankingOnline = {};
        if (window.HudPartida) window.HudPartida.reiniciarRanking();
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
            if (typeof window._iniciarSalaOnline === 'function') window._iniciarSalaOnline(code);
        };
    };

    window.amistoso = { iniciar, salir, serializarTablero, serializarBanquillo, serializarBaul, cargarEnemigo };

    if (sala) {
        const go = () => { if (typeof window._iniciarSalaOnline === 'function') window._iniciarSalaOnline(sala); else iniciar(sala); };
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', go);
    }
})();
