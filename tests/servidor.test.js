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
        env: Object.assign({}, process.env, { PORT: String(PORT), ACCESS_KEY: '' }),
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

    // Entra el primero → es el anfitrión
    let r = await post('/api/join', { room, pid: p1, name: 'Uno', avatar: 'rojo' });
    assert.equal(r.status, 200);
    let s = await state(room);
    assert.equal(s.host, p1);
    assert.equal(Object.keys(s.players).length, 1);

    // Entra el segundo
    r = await post('/api/join', { room, pid: p2, name: 'Dos', avatar: 'azul' });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(Object.keys(s.players).length, 2);
    assert.equal(s.allReady, false);

    // Tercero rechazado (sala de 2)
    r = await post('/api/join', { room, pid: p3, name: 'Tres' });
    assert.equal(r.status, 409);
    assert.match(String(r.json.error || ''), /llena/i);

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
