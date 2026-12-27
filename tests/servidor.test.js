// ============================================================
// TESTS DEL SERVIDOR ONLINE (rutas de sala)
// Arranca servidor-online.js en un puerto de prueba y habla con
// su API real mediante fetch.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PORT = 8131;
const BASE = `http://127.0.0.1:${PORT}`;

let servidor = null;

function dormir(ms) { return new Promise(r => setTimeout(r, ms)); }

async function arrancarServidor() {
    if (servidor) return;
    servidor = spawn(process.execPath, ['servidor-online.js'], {
        cwd: ROOT,
        env: Object.assign({}, process.env, { PORT: String(PORT), ACCESS_KEY: '', RENDER_GIT_COMMIT: '4a24dd2a1234567890' }),
        stdio: 'ignore'
    });

    const limite = Date.now() + 45000;
    while (Date.now() < limite) {
        try {
            const r = await fetch(BASE + '/api/version');
            if (r.ok) return;
        } catch (e) { }
        await dormir(400);
    }
    throw new Error('El servidor de prueba no arrancó');
}

function pararServidor() {
    if (!servidor) return;
    try { servidor.kill(); } catch (e) { }
    servidor = null;
}

async function post(ruta, cuerpo) {
    const r = await fetch(BASE + ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo || {})
    });
    let json = null;
    try { json = await r.json(); } catch (e) { }
    return { status: r.status, json };
}

async function state(room) {
    const r = await fetch(BASE + '/api/state?room=' + encodeURIComponent(room));
    return r.json();
}

test('API del servidor online: sala, listos, inicio, tablero y salida', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'test-' + Date.now();
    const p1 = 'p1-' + Date.now();
    const p2 = 'p2-' + Date.now();
    const p3 = 'p3-' + Date.now();

    // Versión
    const ver = await fetch(BASE + '/api/version').then(r => r.json());
    assert.ok(ver.ok);
    assert.ok(ver.version);
    assert.equal(ver.terrenos, require('../tools/version-terrenos').versionTerrenos(ROOT));
    const arena = await fetch(BASE + '/assets/backgrounds/terreno-agua.webp?v=' + ver.terrenos);
    assert.equal(arena.status,200);
    assert.equal(arena.headers.get('cache-control'),'no-cache');
    assert.deepEqual(Buffer.from(await arena.arrayBuffer()),require('fs').readFileSync(path.join(ROOT,'assets/backgrounds/terreno-agua.webp')));

    const html = require('fs').readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.equal(ver.build, html.match(/src="js\/bundle\.js\?v=([a-f0-9]{10})"/)[1]);
    // Probar el HTML después de la transformación HTTP, no solo el fichero.
    // Reproduce un despliegue Render con un commit de 7 caracteres diferente al build.
    assert.equal(ver.commit, '4a24dd2');
    assert.notEqual(ver.commit, ver.build);
    for (const ruta of ['/', '/index.html']) {
        const respuesta = await fetch(BASE + ruta);
        assert.equal(respuesta.status, 200);
        const entregado = await respuesta.text();
        assert.equal(entregado.match(/<meta name="arena-revision" content="([a-f0-9]{16})"/)?.[1], ver.terrenos);
        assert.equal(entregado.match(/src="js\/bundle\.js\?v=([a-f0-9]{10})"/)?.[1], ver.build);
        assert.equal(entregado.match(/href="css\/bundle\.css\?v=([a-f0-9]{10})"/)?.[1], ver.build);
    }
    const audio = await fetch(BASE + '/assets/sounds/ui/teleport-room.mp3');
    assert.equal(audio.status, 200);
    assert.ok((await audio.arrayBuffer()).byteLength > 0);

    // Entra el primero → es el anfitrión
    let r = await post('/api/join', { room, pid: p1, name: 'Uno', avatar: 'rojo', mapa: 'fuego' });
    assert.equal(r.status, 200);
    let s = await state(room);
    assert.equal(s.host, p1);
    assert.equal(Object.keys(s.players).length, 1);

    // Entra el segundo
    r = await post('/api/join', { room, pid: p2, name: 'Dos', avatar: 'azul', mapa: 'agua' });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(Object.keys(s.players).length, 2);
    assert.equal(s.allReady, false);
    assert.equal(s.players.find(p=>p.pid===p1).mapa,'fuego');
    assert.equal(s.torneo.participantes.find(p=>p.id===p2).mapa,'agua');
    const invalidMap = await post('/api/board',{room,pid:p2,mapa:'../../no-valido'});
    assert.equal(invalidMap.status,200);
    s=await state(room);
    assert.equal(s.players.find(p=>p.pid===p2).mapa,'auto');

    // Tercero y cuarto admitidos: se reduce el número de IA.
    const p4 = 'p4-' + Date.now();
    const p5 = 'p5-' + Date.now();
    r = await post('/api/join', { room, pid: p3, name: 'Tres' });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.torneo.participantes.length, 8);
    assert.equal(s.torneo.participantes.filter(p => p.tipo === 'ia').length, 5);
    r = await post('/api/join', { room, pid: p4, name: 'Cuatro' });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.torneo.participantes.filter(p => p.tipo === 'ia').length, 4);
    r = await post('/api/join', { room, pid: p5, name: 'Cinco' });
    assert.equal(r.status, 409);
    assert.match(String(r.json.error || ''), /llena/i);
    assert.equal((await post('/api/board', { room, pid: p5, board: [] })).status, 403);
    // Volver a dos humanos para comprobar el flujo anterior.
    await post('/api/leave', { room, pid: p4 });
    await post('/api/leave', { room, pid: p3 });

    // Marcar listos con equipos
    await post('/api/ready', { room, pid: p1, team: [1, null, null], bench: [], baul: [] });
    await post('/api/ready', { room, pid: p2, team: [null, 2, null], bench: [], baul: [] });
    s = await state(room);
    assert.equal(s.allReady, true);
    assert.equal(s.players.find(x => x.pid === p1).ready, true);
    assert.deepEqual(s.players.find(x => x.pid === p1).board, [1, null, null]);

    // Solo el anfitrión puede empezar
    r = await post('/api/start', { room, pid: p2 });
    assert.equal(r.status, 403);
    r = await post('/api/start', { room, pid: p1 });
    assert.equal(r.status, 200);

    s = await state(room);
    assert.equal(s.started, true);
    assert.equal(s.phase, 'prep');
    assert.ok(s.prepUntil > Date.now());

    // Actualizar tablero
    r = await post('/api/board', { room, pid: p2, board: [9, 8], bench: [7] });
    assert.equal(r.status, 200);
    s = await state(room);
    const j2 = s.players.find(x => x.pid === p2);
    assert.deepEqual(j2.board, [9, 8]);
    assert.deepEqual(j2.bench, [7]);

    // Salir el segundo
    r = await post('/api/leave', { room, pid: p2 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(Object.keys(s.players).length, 1);
    assert.ok(!s.players.some(x => x.pid === p2));

    // Reset de la sala
    r = await post('/api/reset', { room, pid: p1 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.round, 1);
    assert.equal(s.started, false);
});

test('API: rechaza peticiones sin pid o de salas inexistentes', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'test-bad-' + Date.now();

    let r = await post('/api/join', { room, name: 'SinPid' });
    assert.equal(r.status, 400);

    r = await post('/api/ready', { room, pid: 'fantasma' });
    assert.equal(r.status, 400);

    r = await post('/api/start', { room, pid: 'fantasma' });
    assert.equal(r.status, 400);

    const s = await state(room);
    assert.equal(Object.keys(s.players).length, 0);
});

// ------------------------------------------------------------
// Ciclo de ronda online: prep -> combate -> roundEnd -> ronda 2
// ------------------------------------------------------------
async function crearSalaEnCombate(room, p1, p2) {
    await post('/api/join', { room, pid: p1, name: 'Uno', avatar: 'rojo' });
    await post('/api/join', { room, pid: p2, name: 'Dos', avatar: 'azul' });
    await post('/api/ready', { room, pid: p1, team: [1, 2, null], bench: [], baul: [] });
    await post('/api/ready', { room, pid: p2, team: [3, null, null], bench: [], baul: [] });
    await post('/api/start', { room, pid: p1 });
    // El "Listo" de la sala no cuenta para la ronda: cada jugador vuelve a
    // marcar listo desde el tablero y entonces empieza el combate.
    await post('/api/ready', { room, pid: p1 });
    await post('/api/ready', { room, pid: p2 });
}

async function primerEventoSSE(room, pid) {
    const ctrl = new AbortController();
    try {
        const r = await fetch(BASE + '/api/events?room=' + encodeURIComponent(room) + '&pid=' + encodeURIComponent(pid), { signal: ctrl.signal });
        assert.equal(r.status, 200);
        assert.match(String(r.headers.get('content-type') || ''), /text\/event-stream/);
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        const limite = Date.now() + 5000;
        while (Date.now() < limite) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const m = buf.match(/^data: (.+)$/m);
            if (m) return JSON.parse(m[1]);
        }
        throw new Error('sin evento SSE');
    } finally {
        try { ctrl.abort(); } catch (e) { }
    }
}

test('API: ronda online, chat, resultado y eventos SSE', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'round-' + Date.now();
    const p1 = 'r1-' + Date.now();
    const p2 = 'r2-' + Date.now();

    await crearSalaEnCombate(room, p1, p2);

    let s = await state(room);
    assert.equal(s.started, true);
    assert.equal(s.phase, 'combat');
    assert.equal(s.round, 1);
    assert.equal(s.resolucion.round,1);
    assert.equal(s.resolucion.jugadores[p1].mapa,'auto');

    // Reporta solo uno: la ronda sigue abierta esperando al otro
    let r = await post('/api/roundEnd', { room, pid: p1, hp: 45, won: true, vivas: 3 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.phase, 'combat');
    assert.equal(s.round, 1);
    assert.equal(s.players.find(x => x.pid === p1).hp, 45);

    // Reporta el segundo: se cierra la ronda y empieza la 2
    r = await post('/api/roundEnd', { room, pid: p2, hp: 40, won: false, vivas: 1 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.round, 2);
    assert.equal(s.phase, 'prep');
    assert.equal(s.players.find(x => x.pid === p1).hp, 45);
    assert.equal(s.players.find(x => x.pid === p2).hp, 40);
    assert.equal(s.resultadosCombate[p1].ronda,1);
    assert.equal(s.resultadosCombate[p1].jugadorAntes,50);
    assert.equal(s.resultadosCombate[p1].jugadorDespues,45);
    assert.equal(s.resultadosCombate[p2].victoria,false);

    // Chat: se recorta y queda en el estado de la sala
    r = await post('/api/chat', { room, pid: p1, texto: '  hola equipo  ' });
    assert.equal(r.status, 200);
    assert.equal(r.json.msg.texto, 'hola equipo');
    s = await state(room);
    assert.equal(s.chat[s.chat.length - 1].texto, 'hola equipo');

    // Chat vacío → 400
    r = await post('/api/chat', { room, pid: p1, texto: '   ' });
    assert.equal(r.status, 400);

    // Resultado por jugador
    r = await post('/api/result', { room, pid: p1, result: { posicion: 2, hp: 45 } });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.deepEqual(s.results[p1], { posicion: 2, hp: 45 });

    // SSE: al conectar llega el estado actual de la sala
    const ev = await primerEventoSSE(room, p1);
    assert.equal(ev.type, 'state');
    assert.equal(ev.round, 2);
    assert.equal(ev.phase, 'prep');
    assert.ok(Array.isArray(ev.players));

    // roundEnd de un jugador inexistente → 400
    r = await post('/api/roundEnd', { room, pid: 'fantasma', hp: 1 });
    assert.equal(r.status, 400);
});

test('API social: presencia y solicitud entre dos jugadores', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    let r = await post('/api/social/presence', {
        nick: 'SocialA', avatar: 'rojo', enPartida: false,
        nivel: 6, victorias: 6, partidas: 7, ratio: 85.7,
        titulo: 'Campeón', frase: 'Hola a todos',
        insignias: ['campeon', 'racha_5'], emote: '😎'
    });
    assert.equal(r.status, 200);
    r = await post('/api/social/presence', { nick: 'SocialB', avatar: 'azul', enPartida: true });
    assert.equal(r.status, 200);

    const players = await fetch(BASE + '/api/social/players').then(x => x.json());
    const socialA = players.players.find(p => p.nick === 'SocialA');
    assert.ok(socialA);
    assert.equal(socialA.nivel, 6);
    assert.equal(socialA.victorias, 6);
    assert.equal(socialA.partidas, 7);
    assert.equal(socialA.ratio, 85.7);
    assert.equal(socialA.titulo, 'Campeón');
    assert.deepEqual(socialA.insignias, ['campeon', 'racha_5']);
    assert.equal(socialA.emote, '😎');
    assert.ok(players.players.some(p => p.nick === 'SocialB' && p.enPartida === true));

    // Solicitud de A para B
    r = await post('/api/social/request', { id: 'req-social-1', de: 'SocialA', para: 'SocialB', ts: Date.now() });
    assert.equal(r.status, 200);

    const evB = await fetch(BASE + '/api/social/events?pid=SocialB').then(x => x.json());
    const presA = evB.events.find(e => e.tipo === 'presencia' && e.nick === 'SocialA');
    assert.ok(presA);
    assert.equal(presA.victorias, 6);
    assert.equal(presA.partidas, 7);
    assert.equal(presA.titulo, 'Campeón');
    assert.deepEqual(presA.insignias, ['campeon', 'racha_5']);
    assert.equal(presA.emote, '😎');
    assert.ok(evB.events.some(e => e.tipo === 'solicitud' && e.de === 'SocialA'));

    // Mensaje privado de A para B
    r = await post('/api/social/message', { id: 'msg-social-1', de: 'SocialA', para: 'SocialB', texto: 'hola privado', avatar: 'rojo' });
    assert.equal(r.status, 200);
    const evMsg = await fetch(BASE + '/api/social/events?pid=SocialB').then(x => x.json());
    const msgEv = evMsg.events.find(e => e.tipo === 'mensaje' && e.id === 'msg-social-1');
    assert.ok(msgEv);
    assert.equal(msgEv.texto, 'hola privado');
    assert.equal(msgEv.avatar, 'rojo');

    // B acepta
    r = await post('/api/social/response', { id: 'req-social-1', de: 'SocialB', para: 'SocialA', ok: true });
    assert.equal(r.status, 200);
    const evA = await fetch(BASE + '/api/social/events?pid=SocialA').then(x => x.json());
    assert.ok(evA.events.some(e => e.tipo === 'respuesta' && e.id === 'req-social-1' && e.ok === true));
});

test('API: panel de administración con y sin clave', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'admin-' + Date.now();
    const pid = 'a1-' + Date.now();
    await post('/api/join', { room, pid, name: 'AdminTest', avatar: 'verde' });

    // Sin ADMIN_KEY configurada, /api/admin es accesible y lista la sala
    const r = await fetch(BASE + '/api/admin');
    assert.equal(r.status, 200);
    const st = await r.json();
    assert.equal(st.ok, true);
    assert.ok(st.activos >= 1);
    // El servidor normaliza el código de sala a mayúsculas
    assert.ok(st.rooms.some(x => x.code === room.toUpperCase()));

    // La página /admin devuelve HTML
    const pagina = await fetch(BASE + '/admin');
    assert.equal(pagina.status, 200);
    assert.match(String(pagina.headers.get('content-type') || ''), /text\/html/);
});

test('Torneos de 2, 3 y 4 humanos: preparación, rondas PvE/PvP, reconexión y eliminación', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);
    for (const n of [2, 3, 4]) {
        const room = 'MULTI-' + n + '-' + Date.now();
        const pids = Array.from({length:n}, (_, i) => 'humano-' + i);
        const join = pid => post('/api/join', {room, pid, name: pid});
        const ready = pid => post('/api/ready', {room, pid, team: [{nombre:pid}]});
        const fin = (pid, round, hp=50) => post('/api/roundEnd', {room, pid, round, hp, won:true, vivas:1});
        await join(pids[0]);
        await ready(pids[0]);
        assert.equal((await state(room)).allReady, false);
        assert.equal((await post('/api/start', {room, pid:pids[0]})).status, 409);
        for (const pid of pids.slice(1)) await join(pid);
        let s = await state(room);
        assert.equal(s.maxHumanos, 4);
        assert.equal(s.cpuPrevistas, 8-n);
        assert.equal(s.torneo.participantes.length, 8);
        assert.equal(s.torneo.participantes.filter(p=>p.tipo==='humano').length, n);
        assert.equal(s.players.find(p=>p.pid===pids[0]).ready,true);
        for (const pid of pids.slice(1,-1)) await ready(pid);
        assert.equal((await post('/api/start', {room,pid:pids[0]})).status,409);
        await ready(pids[n-1]);
        assert.equal((await post('/api/start', {room,pid:pids[0]})).status,200);
        s = await state(room);
        const iniciales = s.torneo.participantes.filter(p=>p.tipo==='ia');
        const seeds = iniciales.map(p=>p.seed);
        assert.equal(iniciales.length,8-n);
        assert.ok(iniciales.every(p=>p.board.length===1 && p.equipoRonda===1));
        const starters = new Map(iniciales.map(p=>[p.id,p.board[0].uid]));
        const until = s.prepUntil;
        assert.equal((await join(pids[n-1])).status,200);
        assert.equal((await join('nuevo')).status,409);
        s = await state(room);
        assert.equal(s.prepUntil,until);
        assert.deepEqual(s.torneo.participantes.filter(p=>p.tipo==='ia').map(p=>p.seed),seeds);
        for (const pid of pids.slice(0,-1)) await ready(pid);
        assert.equal((await state(room)).phase,'prep');
        await ready(pids[n-1]);
        for (const pid of pids.slice(0,-1)) await fin(pid,1);
        assert.equal((await state(room)).phase,'combat');
        await fin(pids[n-1],1);
        s = await state(room);
        assert.equal(s.round,2);
        assert.equal(s.phase,'prep');
        assert.equal(s.torneo.parejas.length,4);
        for (const cpu of s.torneo.participantes.filter(p=>p.tipo==='ia')) {
            assert.equal(cpu.equipoRonda,2);
            assert.equal(cpu.nivel,2);
            assert.equal(cpu.victorias,1);
            assert.equal(cpu.board.length,2);
            assert.ok(cpu.board.some(u=>u.uid===starters.get(cpu.id)));
            assert.ok(cpu.oro===8 || cpu.oro===9);
        }
        assert.equal(new Set(s.torneo.parejas.flat()).size,8);
        for (const pid of pids) {
            assert.ok(s.torneo.rivales[pid] && s.torneo.rivales[pid]!==pid);
            assert.equal(s.torneo.rivales[s.torneo.rivales[pid]],pid);
        }
        // Un reenvío de fin de la ronda anterior no altera la siguiente.
        await fin(pids[0],1,0);
        assert.equal((await state(room)).players.find(p=>p.pid===pids[0]).hp,50);
        for (const pid of pids.slice(1)) await ready(pid);
        const equipoEliminado = [{nombre:'Equipo propio', nivel:2, shiny:true, objetos:['Objeto propio'], pos:1}];
        await post('/api/ready',{room,pid:pids[0],team:equipoEliminado,bench:[{nombre:'Reserva propia'}],baul:['Baúl propio'],nivel:3});
        // Un tablero temporal durante el combate no altera la formación inicial guardada.
        await post('/api/board',{room,pid:pids[0],board:[{nombre:'Temporal de combate'}],nivel:5});
        // Terminar una ronda PvP con eliminación del primer humano.
        await fin(pids[0],2,0);
        for (const pid of pids.slice(1)) await fin(pid,2);
        s = await state(room);
        assert.equal(s.round,3);
        assert.equal(s.torneo.participantes.find(p=>p.id===pids[0]).eliminado,true);
        assert.equal(s.torneo.participantes.length,8);
        // Los datos visuales observados jamás sustituyen al perfil eliminado.
        const muerto = s.players.find(p=>p.pid===pids[0]);
        const respuesta = await post('/api/board',{room,pid:pids[0],hp:50,name:'Otro nombre',baul:['Otro objeto']});
        assert.equal(respuesta.status,200);
        const guardado = (await state(room)).players.find(p=>p.pid===pids[0]);
        assert.equal(guardado.hp,0);
        assert.equal(guardado.name,muerto.name);
        assert.deepEqual(guardado.baul,muerto.baul);
        // El espectador no bloquea la siguiente ronda.
        for (const pid of pids.slice(1)) await ready(pid);
        assert.equal((await state(room)).phase,'combat');
        for (const pid of pids.slice(1)) await fin(pid,3);
        assert.equal((await state(room)).round,4);
        // La salida explícita de un jugador tampoco reinicia a los demás.
        await post('/api/leave',{room,pid:pids[0]});
        s = await state(room);
        assert.equal(s.round,4);
        assert.equal(s.torneo.participantes.length,8);
        assert.equal(s.players.length,n-1);
        assert.equal(s.started,true);
        // Terminar con los humanos restantes: la formación del eliminado se conserva aun tras salir.
        for (const pid of pids.slice(1)) await ready(pid);
        for (const pid of pids.slice(1)) await fin(pid,4,0);
        const final = await state(room);
        assert.equal(final.torneo.finalizado,true);
        const filaEliminado = final.torneo.posiciones.find(p=>p.id===pids[0]);
        assert.deepEqual(filaEliminado.board,equipoEliminado);
        assert.deepEqual(filaEliminado.bench,[{nombre:'Reserva propia'}]);
        assert.deepEqual(filaEliminado.baul,['Baúl propio']);
        assert.equal(filaEliminado.nivel,3);
        assert.equal(filaEliminado.equipoRonda,2);
        for (const pid of pids.slice(1)) {
            const fila = final.torneo.posiciones.find(p=>p.id===pid);
            assert.equal(fila.board[0].nombre,pid);
            assert.equal(fila.equipoRonda,4);
        }
        for (const pid of pids.slice(1)) await post('/api/leave',{room,pid});
    }
});

test('online: al expirar preparación 1 se coloca el inicial según alcance; evoluciones inmediatas idempotentes', async t => {
    await arrancarServidor();
    t.after(pararServidor);
    const room='AUTO-INICIAL-'+Date.now();
    const pids=['rango','melee','manual'];
    for (const pid of pids) await post('/api/join',{room,pid,name:pid});
    for (const pid of pids) await post('/api/ready',{room,pid});
    assert.equal((await post('/api/start',{room,pid:pids[0]})).status,200);
    const starters=[
        {nombre:'Pikachu',nivel:1,pos:5,shiny:true,objetos:[]},
        {nombre:'Charmander',nivel:1,pos:3,objetos:[]},
        {nombre:'Bulbasaur',nivel:1,pos:2,objetos:[]}
    ];
    for (let i=0;i<3;i++) {
        await post('/api/board',{room,pid:pids[i],round:1,board:i===2?[starters[i]]:[],bench:i===2?[]:[starters[i]],nivel:1});
    }
    const limite=Date.now()+14000;
    let s=await state(room);
    while(s.phase==='prep' && Date.now()<limite){await dormir(200);s=await state(room);}
    assert.equal(s.phase,'combat');
    assert.deepEqual(s.players.find(p=>p.pid==='rango').board,[{...starters[0],pos:8}]);
    assert.deepEqual(s.players.find(p=>p.pid==='melee').board,[{...starters[1],pos:11}]);
    assert.deepEqual(s.players.find(p=>p.pid==='manual').board,[starters[2]]);
    assert.deepEqual(s.players.find(p=>p.pid==='rango').bench,[]);
    await post('/api/board',{room,pid:'rango',round:1,board:[],bench:[starters[0]]});
    assert.equal((await state(room)).players.find(p=>p.pid==='rango').board.length,1);
    for(const pid of pids) await post('/api/roundEnd',{room,pid,round:1,won:true,vivas:1,hp:50});
    assert.equal((await state(room)).round,2);
    const ev={id:'fusion-1',ronda:2,nombre:'Charmeleon',nivel:2,spriteId:5,shiny:false};
    for(let i=0;i<2;i++) {
        const r=await post('/api/evolution',{room,pid:'melee',eventos:[ev]});
        assert.deepEqual(r.json.recibidos,['fusion-1']);
    }
    await post('/api/evolution',{room,pid:'melee',eventos:[{...ev,id:'pasada',ronda:1}]});
    s=await state(room);
    const avisos=s.torneo.participantes.find(p=>p.id==='melee').evoluciones;
    assert.equal(avisos.length,1);assert.equal(avisos[0].nombre,'Charmeleon');
    assert.equal((await post('/api/evolution',{room,pid:'intruso',eventos:[ev]})).status,403);
    const fondo=await fetch(BASE+'/assets/backgrounds/terreno-agua.webp?v=prueba',{method:'HEAD'});
    assert.equal(fondo.status,200);assert.equal(fondo.headers.get('cache-control'),'no-cache');
});
